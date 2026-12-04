import { expect, test } from '@playwright/test';

test.describe('Isolated governed catalog', () => {
    test.skip(process.env.NEXT_PUBLIC_PATHUP_CORE_V2 !== '1', 'Requires governed Phase 3A fixtures');

    test('homepage, Finder, college detail and reviewed course routes render', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('h1').first()).toBeVisible();
        await page.goto('/colleges');
        await expect(page.getByRole('heading', { name: 'North Synthetic Campus', exact: true })).toBeVisible();
        await page.locator('a[aria-label="View details for North Synthetic Campus"]').click();
        await expect(page.getByRole('heading', { name: 'North Synthetic Campus', exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Courses & Fees' }).click();
        await expect(page.getByText('Computing', { exact: true }).first()).toBeVisible();
        await page.goto('/courses/synthetic-computing');
        await expect(page.getByRole('heading', { name: 'Computing', exact: true })).toBeVisible();
        const stateLink = page.locator('a[href*="/courses/synthetic-computing/karnataka"]').first();
        await expect(stateLink).toHaveAttribute('href', /\?release=[a-f0-9-]+$/);
        await stateLink.click();
        await expect(page.getByText('South Synthetic Campus', { exact: true }).first()).toBeVisible();
    });

    test('editorial course state pages never list unrelated verified colleges', async ({ page }) => {
        await page.goto('/courses/2/karnataka');
        await expect(page.getByRole('heading', { name: /No Direct .* Offerings Verified/ })).toBeVisible();
        await expect(page.getByText('South Synthetic Campus', { exact: true })).toHaveCount(0);
        await page.goto('/courses/synthetic-computing/karnataka?release=00000000-0000-0000-0000-000000000000');
        await page.getByRole('link', { name: 'Load the current release' }).click();
        await expect(page.getByText('South Synthetic Campus', { exact: true }).first()).toBeVisible();
    });

    test('scoped Fee Atlas and insufficient predictor coverage stay factual', async ({ page }, testInfo) => {
        await page.goto('/fee-atlas');
        await page.getByRole('button', { name: 'Per Year', exact: true }).click();
        const selector = page.getByLabel('Verified fee scope');
        await expect(selector.locator('option')).toHaveCount(2);
        await selector.selectOption({ index: 1 });
        await expect(page.getByRole('heading', { name: 'North Synthetic Campus', exact: true }).first()).toBeVisible();
        await expect(page.getByText('₹0.00', { exact: true })).toBeVisible();
        await page.screenshot({ path: testInfo.outputPath('verified-fee-atlas.png') });
        await page.goto('/predictor');
        await page.locator('form button[type="submit"]').click();
        await expect(page.getByText('Insufficient verified cutoff data')).toBeVisible();
        await page.screenshot({ path: testInfo.outputPath('predictor-insufficient-coverage.png') });
        await expect(page.getByText(/Sample reference cutoffs/i)).toHaveCount(0);
    });

    test('public catalog contracts and Campus access remain scoped', async ({ request }) => {
        const api = process.env.NEXT_PUBLIC_API_URL;
        const results = await request.get(`${api}/colleges/search/?q=north`);
        expect(results.ok()).toBeTruthy();
        expect((await results.json()).results.map(row => row.name)).toEqual(['North Synthetic Campus']);
        const compare = await request.get(`${api}/colleges/compare/?slugs=synthetic-south,synthetic-north`);
        expect((await compare.json()).colleges.map(row => row.slug)).toEqual(['synthetic-south', 'synthetic-north']);
        const first = await request.get(`${api}/colleges/?state=Karnataka&course_slug=synthetic-computing&limit=1`);
        const firstPage = await first.json();
        expect(firstPage.count).toBe(2);
        const continuation = new URL(firstPage.next);
        expect(continuation.searchParams.get('state')).toBe('Karnataka');
        expect(continuation.searchParams.get('course_slug')).toBe('synthetic-computing');
        expect(continuation.searchParams.get('release')).toBe(firstPage.release);
        const nextPage = await (await request.get(firstPage.next)).json();
        expect(nextPage.results.map(row => row.slug)).toEqual(['synthetic-south']);
        expect(nextPage.release).toBe(firstPage.release);
        const sitemap = await request.get(`${api}/sitemap/?type=colleges`);
        expect((await sitemap.json()).urls.map(row => row.loc)).toContain('/colleges/synthetic-south');
        const campus = await request.get('/api/campus/overview/');
        expect(campus.status()).toBe(401);
        const privateStudio = await request.get(`${api}/cms/studio/catalog-v2/?resource=locators`);
        expect(privateStudio.status()).toBe(401);
    });

    test('scholarships and entrance exams show explicit verified-data states', async ({ page }) => {
        await page.goto('/scholarships/');
        await expect(page.getByRole('heading', { name: 'Verified Scholarships' })).toBeVisible();
        await expect(page.getByText('No verified scholarships are available.')).toBeVisible();
        await page.goto('/exams/');
        await expect(page.getByRole('heading', { name: 'Verified Entrance Exams' })).toBeVisible();
        await expect(page.getByText('No verified exams are available.')).toBeVisible();
    });
});
