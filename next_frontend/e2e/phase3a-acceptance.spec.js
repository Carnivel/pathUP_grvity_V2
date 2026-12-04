import { createHash, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const fixture = JSON.parse(process.env.PATHUP_PHASE3A_BROWSER_FIXTURE || 'null');
const origin = process.env.E2E_BASE_URL || 'http://127.0.0.1:3100';
const studioPath = '/api/studio/proxy/catalog-v2/';
const csrf = 'phase3a-disposable-browser';

async function session(browser, role) {
    const context = await browser.newContext();
    await context.addCookies([
        { name: 'pathup_cms_access', value: fixture.sessions[role], url: origin, httpOnly: true },
        { name: 'pathup_cms_csrf', value: csrf, url: origin },
    ]);
    return context;
}

function claim(value, locator) {
    return { value_digest: createHash('sha256').update(JSON.stringify(value)).digest('hex'),
        links: [{ locator_id: locator, role: 'supports' }] };
}

test.describe('Phase 3A final acceptance', () => {
    test.skip(!fixture, 'Requires disposable Phase 3A browser fixtures and local processes');

    test('Studio article cards select and persist separately verified college and course versions', async ({ browser }) => {
        test.setTimeout(90_000);
        const writer = await session(browser, 'writer');
        const page = await writer.newPage();
        const route = '/api/studio/proxy/core-references/';
        const college = await writer.request.get(`${route}colleges/?q=north`);
        const courses = await writer.request.get(`${route}courses/?q=Computing`);
        expect((await college.json()).results[0]).toMatchObject({ name: 'North Synthetic Campus', catalog_version: expect.any(Number) });
        expect((await courses.json()).results[0]).toMatchObject({ name: 'Computing', catalog_version: expect.any(Number) });
        await page.goto(`${origin}/studio/articles/new/`);
        await page.getByPlaceholder('Write your article title...').fill(`Synthetic Verified References ${fixture.stamp}`);
        await page.getByPlaceholder('Add a brief subtitle or introduction...').fill('A disposable article for verified college and course selection.');
        const editor = page.locator('.ProseMirror[role="textbox"]');
        await editor.click();
        await page.keyboard.type('Review these verified educational references.');
        for (const [label, term, exact] of [['College', 'north', 'North Synthetic Campus'], ['Course', 'Computing', 'Computing']]) {
            await page.getByRole('button', { name: 'Insert block (or type / )', exact: true }).click();
            await page.getByRole('listbox', { name: 'Insert block menu' }).getByText(`${label} Card`, { exact: true }).click();
            await page.getByRole('button', { name: `Select ${label}`, exact: true }).click();
            const picker = page.getByRole('dialog');
            await picker.getByRole('textbox').fill(term);
            await picker.getByRole('button', { name: new RegExp(exact) }).click();
            await expect(editor.getByText(exact, { exact: true })).toBeVisible();
        }
        await page.getByRole('button', { name: 'Save Draft', exact: true }).click();
        await page.waitForURL(/\/studio\/articles\/\d+\/edit/);
        await page.reload();
        await expect(editor.getByText('North Synthetic Campus', { exact: true })).toBeVisible();
        await expect(editor.getByText('Computing', { exact: true })).toBeVisible();
        const id = page.url().match(/\/studio\/articles\/(\d+)\/edit/)[1];
        const saved = await writer.request.get(`/api/studio/proxy/articles/${id}/`);
        const article = await saved.json();
        expect(article.working_revision.body_blocks.filter(block => block.catalog_reference)).toHaveLength(2);
        const revision = article.working_revision.id;
        const reviewer = await session(browser, 'reviewer');
        const publisher = await session(browser, 'publisher');
        const headers = { Origin: origin, 'x-pathup-studio-csrf': csrf };
        const root = `/api/studio/proxy/articles/${id}/`;
        const summary = await writer.request.patch(`${root}revisions/${revision}/`, {
            headers, data: { description: 'A disposable article for verified college and course selection.',
                expected_draft_version: article.working_revision.draft_version },
        });
        expect(summary.ok(), await summary.text()).toBe(true);
        for (const [actor, path, data] of [[writer, `revisions/${revision}/submit/`, {}],
            [reviewer, `revisions/${revision}/approve/`, { note: 'Verified catalog cards.' }],
            [publisher, 'publish/', { revision_id: revision, expected_published_revision_id: null }]]) {
            const response = await actor.request.post(root + path, { headers, data });
            expect(response.ok(), `${path} ${await response.text()}`).toBe(true);
        }
        const published = await writer.request.get(`${process.env.NEXT_PUBLIC_API_URL}/cms/public/articles/${article.working_revision.proposed_slug}/`);
        expect(published.ok()).toBe(true);
        const publicCards = (await published.json()).body_blocks.filter(block => block.college || block.course);
        expect(publicCards).toHaveLength(2);
        expect(publicCards.every(block => !block.catalog_reference && (block.college || block.course).catalog_version > 0)).toBe(true);
        await page.goto(`${origin}/guides/${article.working_revision.proposed_slug}/`);
        await expect(page.getByText('North Synthetic Campus', { exact: true })).toBeVisible();
        await expect(page.getByText('Computing', { exact: true })).toBeVisible();
    });

    test('Campus roles, institution scope, same-batch checks and CSRF', async ({ browser }) => {
        const viewer = await session(browser, 'viewer');
        const faculty = await session(browser, 'faculty');
        const manager = await session(browser, 'manager');
        const outsider = await session(browser, 'outsider');
        const overview = '/api/campus/overview/';
        const mark = '/api/campus/attendance/mark/';
        const exportOwn = `/api/campus/attendance/export/?batch_id=${fixture.batch}`;
        const headers = { Origin: origin, 'x-pathup-studio-csrf': csrf };
        const body = { batch_id: fixture.batch, date: '2026-12-01', subject_name: 'Browser Acceptance',
            records: [{ student_id: fixture.student, status: 'Present' }] };
        const allowed = await viewer.request.get(`${overview}?batch_id=${fixture.batch}`);
        expect(allowed.status()).toBe(200);
        expect((await allowed.json()).active_batch.id).toBe(fixture.batch);
        expect((await viewer.request.get(`${overview}?batch_id=${fixture.foreignBatch}`)).status()).toBe(404);
        expect((await viewer.request.get(`${overview}?batch_id=invalid`)).status()).toBe(400);
        expect((await outsider.request.get(`${overview}?batch_id=${fixture.batch}`)).status()).toBe(404);
        expect((await viewer.request.post(mark, { data: body, headers })).status()).toBe(403);
        expect((await faculty.request.post(mark, { data: body })).status()).toBe(403);
        expect((await faculty.request.post(mark, { data: body, headers: { ...headers, Origin: 'https://outside.invalid' } })).status()).toBe(403);
        const invalid = { ...body, records: [{ student_id: fixture.foreignStudent, status: 'Present' }] };
        expect((await faculty.request.post(mark, { data: invalid, headers })).status()).toBe(400);
        const marked = await faculty.request.post(mark, { data: body, headers });
        expect(marked.status()).toBe(201);
        expect((await marked.json()).session.marked_by).toBe(`phase3a-faculty-${fixture.stamp}`);
        expect((await faculty.request.get(exportOwn)).status()).toBe(403);
        const exported = await manager.request.get(exportOwn);
        expect(exported.status()).toBe(200);
        const csv = await exported.text();
        expect(csv).toContain("'=Synthetic Learner");
        expect(csv).not.toContain('Foreign Synthetic Learner');
        const dashboard = await viewer.newPage();
        await dashboard.goto(`${origin}/campus/`);
        await expect(dashboard.getByRole('cell', { name: '=Synthetic Learner', exact: true })).toBeVisible();
    });

    test('Studio proposal evidence, independent approval, publication, conflict and compensation', async ({ browser }) => {
        test.setTimeout(180_000);
        const editor = await session(browser, 'editor');
        const reviewer = await session(browser, 'reviewer');
        const publisher = await session(browser, 'publisher');
        const headers = { Origin: origin, 'x-pathup-studio-csrf': csrf };
        async function post(actor, path, data, status = 200) {
            const response = await actor.request.post(studioPath + path, { headers, data });
            expect(response.status(), `${data.operation} ${await response.text()}`).toBe(status);
            if (process.env.PATHUP_V2_GOVERNANCE_SPLIT === '1' && status < 300) {
                const roles = { create: 'editor', edit: 'editor', submit: 'editor', reconcile: 'editor', review: 'reviewer',
                    publish: 'publisher', activate: 'publisher', prepare: 'prepare', deliver: 'projector',
                    review_source: 'reviewer', register_source: 'publisher' };
                expect(response.headers()['x-pathup-process-role']).toBe(roles[data.operation]);
            }
            return response.json();
        }
        const target = (name, locator = fixture.locators.internal_only) => ({ object_key: fixture.course,
            kind: 'course', action: 'update', base_version_id: fixture.base, fields: { title: name },
            claims: { title: claim(name, locator) } });
        const draft = (targets, extra = {}) => post(editor, '', {
            operation: 'create', title: `Acceptance ${fixture.stamp} ${randomUUID()}`, payload: { targets, ...extra },
        }, 201);
        const approve = (id, expected = 200, actor = reviewer) => post(actor, `${id}/`, {
            operation: 'review', decision: 'APPROVED', review_note: 'Checked synthetic authority and exact locator.',
        }, expected);
        const submit = (id) => post(editor, `${id}/`, { operation: 'submit' });
        const publish = async (id, status = 200, actor = publisher) => {
            const response = await actor.request.get(`${studioPath}${id}/`);
            expect(response.status()).toBe(200);
            const { payload_hash } = await response.json();
            return post(actor, `${id}/`, { operation: 'publish', payload_hash, idempotency_key: `browser-${id}` }, status);
        };
        const activate = async (position) => {
            if (process.env.PATHUP_V2_GOVERNANCE_SPLIT === '1') {
                const sealed = await post(publisher, '', { operation: 'prepare', position });
                await post(publisher, '', { operation: 'activate', release_key: sealed.release }, 400);
                expect((await post(publisher, '', { operation: 'deliver', position, retry: true })).complete).toBe(true);
            }
            const response = await publisher.request.get(`${studioPath}?resource=releases`);
            const release = (await response.json()).results.find(row => row.commit_position === position);
            expect(release).toBeDefined();
            await post(reviewer, '', { operation: 'activate', release_key: release.release_key }, 403);
            await post(publisher, '', { operation: 'activate', release_key: release.release_key });
        };
        const locatorResponse = await reviewer.request.get(`${studioPath}?resource=locators&q=${fixture.stamp}`);
        expect((await locatorResponse.json()).results).toEqual(expect.arrayContaining([
            expect.objectContaining({ id: fixture.locators.internal_only, page: 3, rights: 'internal_only' }),
        ]));
        if (process.env.PATHUP_V2_GOVERNANCE_SPLIT === '1') {
            const wrongProcess = await editor.request.post(`${process.env.NEXT_PUBLIC_API_URL}/cms/studio/catalog-v2/`, {
                headers: { Authorization: `Bearer ${fixture.sessions.editor}`, 'X-PathUp-Process-Role': 'editor' },
                data: { operation: 'create' },
            });
            expect(wrongProcess.status()).toBe(403);
            const source = { issuer: fixture.issuer, source_code: `reviewed-${fixture.stamp}`, source_kind: 'institution',
                review_due_at: new Date(Date.now() + 86400000 * 30).toISOString(), rights_code: 'internal_only',
                trust_scope: { course: ['title'] }, canonical_url: `https://pathup.invalid/${fixture.stamp}`,
                reason: 'Independently reviewed synthetic authority.' };
            await post(editor, '', { operation: 'review_source', source }, 403);
            const reviewed = await post(reviewer, '', { operation: 'review_source', source });
            await post(reviewer, '', { operation: 'register_source', approval: reviewed.approval }, 403);
            await post(publisher, '', { operation: 'register_source', approval: reviewed.approval + 'tampered' }, 400);
            expect((await post(publisher, '', { operation: 'register_source', approval: reviewed.approval }, 201)).status).toBe('approved');
        }
        const stream = { code: `browser-${fixture.stamp}`, title: 'Browser Synthetic Stream' };
        const created = await draft([{ object_key: randomUUID(), kind: 'stream', action: 'create', base_version_id: null,
            fields: stream, claims: Object.fromEntries(Object.entries(stream).map(([key, value]) => [key, claim(value, fixture.locators.internal_only)])) }]);
        await submit(created.id);
        await approve(created.id, 403, editor);
        await approve(created.id);
        await publish(created.id, 403, reviewer);
        await publish(created.id);

        const missing = await draft([{ ...target('Missing evidence'), claims: {} }]);
        await submit(missing.id);
        await approve(missing.id, 400);
        const restricted = await draft([target('Restricted evidence', fixture.locators.restricted)]);
        await submit(restricted.id);
        await approve(restricted.id, 400);

        const changed = `Browser Computing ${fixture.stamp}`;
        const update = await draft([target(changed)]);
        const conflict = await draft([target('Concurrent proposed title')]);
        await submit(update.id);
        await submit(conflict.id);
        await approve(update.id);
        await approve(conflict.id);
        const detail = await reviewer.request.get(`${studioPath}${update.id}/`);
        expect(JSON.stringify((await detail.json()).differences)).toContain(changed);
        const reviewPage = await reviewer.newPage();
        await reviewPage.goto(`${origin}/studio/catalog-v2/`);
        await expect(reviewPage.getByRole('heading', { name: 'Educational Data Proposals' })).toBeVisible();
        await reviewPage.getByRole('button', { name: `${update.title} · APPROVED`, exact: true }).click();
        await reviewPage.getByText('Current and proposed values', { exact: true }).click();
        await expect(reviewPage.locator('details[open] pre')).toContainText(changed);
        const committed = await publish(update.id);
        await publish(conflict.id, 409);
        await activate(committed.position);
        const page = await editor.newPage();
        await page.goto(`${origin}/courses/synthetic-computing/`);
        await expect(page.getByRole('heading', { name: changed, exact: true })).toBeVisible();
        const publicResponse = await editor.request.get(`${process.env.NEXT_PUBLIC_API_URL}/seo/courses/synthetic-computing/`);
        expect(await publicResponse.text()).not.toContain(fixture.stamp + '-internal_only');

        const versions = await reviewer.request.get(`${studioPath}?resource=versions&key=${fixture.course}`);
        const latest = (await versions.json()).results[0].id;
        const previous = await reviewer.request.get(`${studioPath}?resource=versions&key=${fixture.course}&version_id=${fixture.base}`);
        expect(await previous.text()).toContain(fixture.name);
        await post(editor, `${conflict.id}/`, { operation: 'reconcile', payload: {
            targets: [{ ...target('Reconciled synthetic title'), base_version_id: latest }],
        } });
        const compensation = await draft([{ ...target(fixture.name), base_version_id: latest, action: 'restore',
            fields: {}, claims: {}, restore_version_id: fixture.base }], { reverts_publication_id: committed.publication_id });
        await submit(compensation.id);
        await approve(compensation.id);
        await activate((await publish(compensation.id)).position);
        await page.reload();
        await expect(page.getByRole('heading', { name: fixture.name, exact: true })).toBeVisible();
    });
});
