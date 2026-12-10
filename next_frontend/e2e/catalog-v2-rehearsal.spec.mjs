import { expect, test } from '@playwright/test';

const accounts = JSON.parse(process.env.PATHUP_CATALOG_E2E_ACCOUNTS || '{}');
const gateway = 'http://localhost:3200';
const studio = '/api/studio/proxy/catalog-v2';
const backend = '/pilot-backend/api';

test.skip(!accounts.rehearsal_editor, 'Requires the isolated rehearsal account vault.');
test.use({ baseURL: gateway, trace: 'off', screenshot: 'off', video: 'off' });

async function signIn(page, name) {
  let response;
  try {
    response = await page.request.post('/api/studio/auth/login/', {
      data: { username: name, password: accounts[name].password },
      timeout: 45000,
    });
  } catch {
    throw new Error('Studio authentication request could not reach the local gateway.');
  }
  expect(response.status()).toBe(200);
}

async function catalog(request, suffix = '') {
  const response = await request.get(studio + '/' + suffix);
  expect(response.status()).toBe(200);
  expect(response.headers()['x-pathup-process-role']).toBe('editor');
  return response.json();
}

async function chooseFirst(page, label) {
  const select = page.getByLabel(label, { exact: false }).filter({ has: page.locator('option') });
  await expect(select.locator('option').nth(1)).toBeAttached();
  await select.selectOption({ index: 1 });
}

test('rehearsal catalog, guided draft, independent review and publication reads', async ({ browser, request }) => {
  test.setTimeout(240000);
  const anonymous = await request.get(studio + '/');
  expect(anonymous.status()).toBe(401);
  const publicList = await request.get(backend + '/colleges/');
  expect(publicList.status()).toBe(200);
  expect(publicList.headers()['x-pathup-catalog']).toBe('core-v2');
  const { results: colleges, release } = await publicList.json();
  expect(colleges.length).toBeGreaterThanOrEqual(3);
  const courses = await request.get(backend + '/seo/courses/');
  expect(courses.status()).toBe(200);
  const courseRows = (await courses.json()).results;
  expect(courseRows.length).toBeGreaterThanOrEqual(5);
  const ownership = await request.get(backend + '/colleges/?ownership_type=Government');
  const government = (await ownership.json()).results;
  expect(government.length).toBeGreaterThan(0);
  expect(government.every(row => row.ownership_type === 'public')).toBeTruthy();
  const comparison = await request.get(backend + '/colleges/compare/', { params: { slugs: colleges.slice(0, 2).map(row => row.slug).join(',') } });
  expect(comparison.status()).toBe(200);
  const detail = await request.get(backend + '/colleges/' + colleges[0].slug + '/');
  expect((await detail.json()).courses.length).toBeGreaterThan(0);
  const course = await request.get(backend + '/seo/courses/' + courseRows[0].slug + '/');
  expect(course.status()).toBe(200);
  expect((await course.json()).canonical_path).toBe(courseRows[0].canonical_path);
  const search = await request.get(backend + '/colleges/search/', { params: { q: colleges[0].name } });
  expect((await search.json()).results.some(row => row.slug === colleges[0].slug)).toBe(true);
  const states = await request.get(backend + '/colleges/', { params: {
    state: colleges[0].state, city: colleges[0].city, ownership_type: colleges[0].ownership_type,
  } });
  expect((await states.json()).results.some(row => row.slug === colleges[0].slug)).toBe(true);
  const { results: scopes } = await (await request.get(backend + '/v2/catalog/scopes/')).json();
  const annual = scopes.find(scope => scope.fee_basis === 'annual');
  expect(annual).toBeTruthy();
  const amountParams = Object.fromEntries(Object.entries(annual).map(([key, value]) => [key, String(value)]));
  const fees = await request.get(backend + '/insights/fee-atlas/', { params: { ...amountParams, mode: 'annual' } });
  expect((await fees.json()).coverage).toBe('verified');
  const feeSort = await request.get(backend + '/colleges/', { params: { ...amountParams, ordering: '-min_fee' } });
  expect(feeSort.status()).toBe(200);
  expect((await request.get(backend + '/colleges/catalog-test-invalid-slug/')).status()).toBe(404);
  expect((await request.get('/colleges/' + colleges[0].slug + '/', { timeout: 60000 })).status()).toBe(200);
  expect((await request.get('/courses/' + courseRows[0].slug + '/', { timeout: 60000 })).status()).toBe(200);

  const editorContext = await browser.newContext({ baseURL: gateway });
  const editor = await editorContext.newPage();
  await signIn(editor, 'rehearsal_editor');
  await editor.goto('/studio/catalog-v2/', { waitUntil: 'domcontentloaded' });
  await expect(editor.getByRole('heading', { name: 'Educational Data', exact: true })).toBeVisible();
  await expect(editor.getByRole('button', { name: 'New Proposal' })).toBeVisible();
  const { results: [campus] } = await catalog(editor.request, '?resource=entities&kind=campus&limit=1');
  expect(campus.fields.display_name).toBeTruthy();
  await editor.goto('/studio/colleges/', { waitUntil: 'domcontentloaded' });
  await editor.getByRole('link', { name: 'Add College', exact: true }).click();
  await expect(editor.getByRole('heading', { name: 'Institution identity' })).toBeVisible();
  await editor.getByLabel('Use an existing institution').check();
  await chooseFirst(editor, 'Institution *');
  await editor.getByRole('button', { name: 'Continue' }).click();
  const token = Date.now().toString(36);
  await editor.getByLabel('Campus name').fill('Synthetic browser draft ' + token);
  await editor.getByLabel('Campus code').fill('browser-' + token);
  await editor.getByLabel('Ownership').selectOption('private');
  await chooseFirst(editor, 'Country *');
  await chooseFirst(editor, 'State *');
  await editor.getByRole('button', { name: 'Continue' }).click();
  await editor.getByRole('button', { name: 'Continue' }).click();
  await editor.getByLabel('Public page slug').fill('catalog-browser-' + token);
  for (let step = 0; step < 4; step++) await editor.getByRole('button', { name: 'Continue' }).click();
  await editor.getByLabel('Proposal title').fill('Rehearsal guided draft ' + token);
  await editor.getByRole('button', { name: 'Save draft', exact: true }).click();
  await editor.waitForURL(/\/studio\/catalog-v2\/\d+/, { timeout: 30000 });
  const draftId = new URL(editor.url()).pathname.split('/').filter(Boolean).at(-1);
  const draft = await catalog(editor.request, draftId + '/');
  expect(draft.status).toBe('DRAFT');
  expect(draft.payload.targets.map(row => row.kind)).toEqual(['campus', 'public_route']);
  await editor.getByRole('button', { name: 'Submit for independent review' }).click();
  await expect(editor.getByRole('alert').filter({ hasText: /evidence/i })).toBeVisible();

  const url = '/studio/catalog-v2/new/withdraw/?' + new URLSearchParams({ kind: 'campus', key: campus.public_key });
  await editor.goto(url, { waitUntil: 'domcontentloaded' });
  await editor.getByRole('button', { name: 'Continue' }).click();
  await editor.getByRole('button', { name: 'Continue' }).click();
  await editor.getByLabel('Proposal title').fill('Rehearsal review exercise ' + token);
  await editor.getByRole('button', { name: 'Save draft' }).click();
  await editor.waitForURL(/\/studio\/catalog-v2\/\d+/, { timeout: 30000 });
  await editor.getByRole('button', { name: 'Submit for independent review' }).click();
  await expect(editor.getByText('This proposal needs a scoped reviewer who did not contribute to it.')).toBeVisible();
  const detailPath = new URL(editor.url()).pathname;

  const reviewerContext = await browser.newContext({ baseURL: gateway });
  const reviewer = await reviewerContext.newPage();
  await signIn(reviewer, 'rehearsal_reviewer');
  await reviewer.goto(detailPath, { waitUntil: 'domcontentloaded' });
  await reviewer.getByLabel('Review note').fill('Rehearsal exercise. Preserve the current catalog.');
  await reviewer.getByRole('button', { name: 'Request changes', exact: true }).click();
  await expect(reviewer.getByText('Changes requested', { exact: true })).toBeVisible();

  const publisherContext = await browser.newContext({ baseURL: gateway });
  const publisher = await publisherContext.newPage();
  await signIn(publisher, 'rehearsal_publisher');
  const publication = await publisher.request.get(studio + '/?resource=publication_status');
  expect(publication.status()).toBe(200);
  expect(publication.headers()['x-pathup-process-role']).toBe('projector');
  expect((await publication.json()).results.find(row => row.release_key === release)?.active).toBe(true);
  const unchanged = await request.get(backend + '/colleges/');
  expect((await unchanged.json()).release).toBe(release);
});
