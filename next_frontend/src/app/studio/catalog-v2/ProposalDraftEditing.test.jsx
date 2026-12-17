import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import ProposalDetail from './ProposalDetail';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));
vi.mock('@/lib/studioApi', () => ({ studioApi: { catalogV2: vi.fn() } }));

const ORG_KEY = '11111111-1111-4111-8111-111111111111';
const CAMPUS_KEY = '22222222-2222-4222-8222-222222222222';
const ROUTE_KEY = '33333333-3333-4333-8333-333333333333';
const OFF1_KEY = '44444444-4444-4444-8444-444444444444';
const OFF2_KEY = '55555555-5555-4555-8555-555555555555';
const COURSE1_KEY = '66666666-6666-4666-8666-666666666666';
const COURSE2_KEY = '77777777-7777-4777-8777-777777777777';
const COUNTRY_KEY = '88888888-8888-4888-8888-888888888888';
const STATE_KEY = '99999999-9999-4999-8999-999999999999';

function makeProposal(overrides = {}) {
  return {
    id: 777,
    title: 'Add college — Kochi Campus',
    status: 'DRAFT',
    origin: 'studio',
    summary_note: 'Two offerings draft',
    review_note: '',
    created_by: 'editor',
    created_at: '2026-12-10T09:00:00Z',
    updated_at: '2026-12-10T09:00:00Z',
    payload_hash: 'h'.repeat(64),
    capabilities: { edit: true, review: false, publish: false, advanced: true },
    reference_labels: {
      [COUNTRY_KEY]: 'India',
      [STATE_KEY]: 'Kerala',
      [COURSE1_KEY]: 'BCA',
      [COURSE2_KEY]: 'BTech CS',
      [ORG_KEY]: 'Sample Trust',
      [CAMPUS_KEY]: 'Kochi Campus',
    },
    differences: {
      [ORG_KEY]: { legal_name: { before: null, after: 'Sample Educational Trust' } },
      [CAMPUS_KEY]: { display_name: { before: null, after: 'Kochi Campus' } },
      [ROUTE_KEY]: { normalized_path: { before: null, after: '/colleges/kochi-campus' } },
      [OFF1_KEY]: { course_id: { before: null, after: COURSE1_KEY } },
      [OFF2_KEY]: { course_id: { before: null, after: COURSE2_KEY } },
    },
    payload: {
      targets: [
        {
          object_key: ORG_KEY,
          kind: 'organization',
          action: 'create',
          base_version_id: null,
          fields: {
            legal_name: 'Sample Educational Trust',
            display_name: 'Sample Trust',
            normalized_name: 'sample educational trust',
            organization_kind: 'institution',
            country_code: 'IN',
          },
          claims: {
            legal_name: { value_digest: 'd-legal', links: [{ locator_id: 7, role: 'supports' }] },
          },
        },
        {
          object_key: CAMPUS_KEY,
          kind: 'campus',
          action: 'create',
          base_version_id: null,
          fields: {
            organization_id: ORG_KEY,
            display_name: 'Kochi Campus',
            campus_code: 'kochi-campus',
            ownership_type: 'private',
            country_id: COUNTRY_KEY,
            state_id: STATE_KEY,
          },
          claims: {
            display_name: { value_digest: 'd-campus', links: [{ locator_id: 8, role: 'supports' }] },
          },
        },
        {
          object_key: ROUTE_KEY,
          kind: 'public_route',
          action: 'create',
          base_version_id: null,
          fields: {
            site: 'main',
            normalized_path: '/colleges/kochi-campus',
            path_hash: 'b'.repeat(64),
            object_id: CAMPUS_KEY,
            route_state: 'serve',
            effective_at: '2026-12-10T09:00:00.000Z',
            canonical_group: CAMPUS_KEY,
            is_canonical: true,
          },
          claims: {},
        },
        {
          object_key: OFF1_KEY,
          kind: 'offering',
          action: 'create',
          base_version_id: null,
          fields: {
            campus_id: CAMPUS_KEY,
            course_id: COURSE1_KEY,
            mode_code: 'full_time',
            delivery_variant_code: 'main',
            offering_status: 'active',
          },
          claims: {
            course_id: { value_digest: 'd-off1', links: [{ locator_id: 11, role: 'supports' }] },
          },
        },
        {
          object_key: OFF2_KEY,
          kind: 'offering',
          action: 'create',
          base_version_id: null,
          fields: {
            campus_id: CAMPUS_KEY,
            course_id: COURSE2_KEY,
            mode_code: 'full_time',
            delivery_variant_code: 'main',
            offering_status: 'active',
          },
          claims: {
            course_id: { value_digest: 'd-off2-course', links: [{ locator_id: 12, role: 'supports' }] },
            mode_code: { value_digest: 'd-off2-mode', links: [{ locator_id: 12, role: 'supports' }] },
          },
        },
      ],
    },
    ...overrides,
  };
}

function renderProposal(proposal) {
  let serverProposal = proposal;
  studioApi.catalogV2.mockImplementation(async (path, body) => {
    if (body) {
      if (body.operation === 'edit') {
        serverProposal = {
          ...serverProposal,
          title: body.title ?? serverProposal.title,
          summary_note: body.summary_note ?? serverProposal.summary_note,
          payload: body.payload,
          payload_hash: 'next-' + serverProposal.payload_hash.slice(0, 12),
        };
        return { id: serverProposal.id };
      }
      if (body.operation === 'reconcile') {
        return { id: 888 };
      }
      return { id: serverProposal.id };
    }
    if (path === '/777') return serverProposal;
    if (path.includes('resource=locators')) return { results: [], count: 0 };
    if (path.includes('kind=course')) {
      return {
        results: [
          { public_key: COURSE1_KEY, fields: { title: 'BCA' } },
          { public_key: COURSE2_KEY, fields: { title: 'BTech CS' } },
        ],
        count: 2,
      };
    }
    if (path.includes('geography_kind=country')) {
      return { results: [{ public_key: COUNTRY_KEY, fields: { label: 'India' } }], count: 1 };
    }
    if (path.includes('geography_kind=state')) {
      return { results: [{ public_key: STATE_KEY, fields: { label: 'Kerala' } }], count: 1 };
    }
    return { results: [], count: 0 };
  });

  return render(
    <StudioUserContext.Provider value="editor">
      <ProposalDetail id="777" />
    </StudioUserContext.Provider>
  );
}

beforeEach(() => {
  sessionStorage.clear();
  push.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
  studioApi.catalogV2.mockReset();
});

describe('Draft editing and revision guided wizard', () => {
  it('opens Edit draft in the 6-step guided wizard, resolves labels, adds optional info, edits only offering 2, and preserves IDs and evidence', async () => {
    renderProposal(makeProposal());

    await screen.findByRole('button', { name: 'Edit draft' });
    fireEvent.click(screen.getByRole('button', { name: 'Edit draft' }));

    // Stepper has all 6 guided steps and allows direct jump without clicking Continue repeatedly
    await screen.findByLabelText(/Official institution name/);
    expect(screen.getByDisplayValue('Sample Educational Trust')).toBeTruthy();
    for (const stepName of ['Institution', 'Campus', 'Contact & URL', 'Courses & fees', 'Sources', 'Review and save']) {
      const btn = screen.getByRole('button', { name: new RegExp(stepName) });
      expect(btn.disabled).toBe(false);
    }
    expect(screen.queryByText('Selected record')).toBeNull();

    // Jump directly to Contact & URL and add previously empty optional phone
    fireEvent.click(screen.getByRole('button', { name: /Contact & URL/ }));
    const phoneInput = await screen.findByLabelText(/Public contact phone/);
    expect(phoneInput.value).toBe('');
    fireEvent.change(phoneInput, { target: { value: '+91 484 2223344' } });
    expect(screen.getByText(/Unsaved changes · Saved in this tab/)).toBeTruthy();

    // Jump directly to Courses & fees and verify readable course card summaries + expand ONLY offering 2
    fireEvent.click(screen.getByRole('button', { name: /Courses & fees/ }));
    await screen.findByRole('heading', { name: 'BCA' });
    expect(screen.getByRole('heading', { name: 'BTech CS' })).toBeTruthy();
    expect(screen.queryByText('Selected record')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Edit BTech CS' }));
    const modeSelect = await screen.findByLabelText(/Study mode/);
    fireEvent.change(modeSelect, { target: { value: 'part_time' } });

    // Jump directly to Review and save via mobile select as well (verify narrow-screen control works)
    fireEvent.change(screen.getByLabelText('Go to step'), { target: { value: '5' } });
    await screen.findByDisplayValue('Add college — Kochi Campus');
    expect(screen.getByRole('heading', { name: 'BCA · Full time' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'BTech CS · Part time' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit BCA · Full time' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit BTech CS · Part time' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save draft changes' }));

    await waitFor(() => {
      const write = studioApi.catalogV2.mock.calls.find(([, body]) => body?.operation === 'edit');
      expect(write).toBeTruthy();
    });

    const [endpoint, body] = studioApi.catalogV2.mock.calls.find(([, b]) => b?.operation === 'edit');
    expect(endpoint).toBe('/777');
    expect(body.guided).toBe(true);
    expect(body.payload_hash).toBe('h'.repeat(64));

    const targets = body.payload.targets;
    expect(targets.map(t => t.object_key)).toEqual([ORG_KEY, CAMPUS_KEY, ROUTE_KEY, OFF1_KEY, OFF2_KEY]);
    expect(targets[1].fields.public_phone).toBe('+91 484 2223344');
    // Unchanged campus claim preserved
    expect(targets[1].claims.display_name).toEqual({ value_digest: 'd-campus', links: [{ locator_id: 8, role: 'supports' }] });
    // First offering completely unchanged with claim intact
    expect(targets[3].fields.mode_code).toBe('full_time');
    expect(targets[3].claims.course_id).toEqual({ value_digest: 'd-off1', links: [{ locator_id: 11, role: 'supports' }] });
    // Second offering: course_id claim preserved, mode_code claim invalidated
    expect(targets[4].fields.mode_code).toBe('part_time');
    expect(targets[4].claims.course_id).toEqual({ value_digest: 'd-off2-course', links: [{ locator_id: 12, role: 'supports' }] });
    expect(targets[4].claims.mode_code).toBeUndefined();
    expect(sessionStorage.length).toBe(0);

    // Reopen Edit draft after save and confirm changes & original IDs are hydrated
    await screen.findByRole('button', { name: 'Edit draft' });
    fireEvent.click(screen.getByRole('button', { name: 'Edit draft' }));
    fireEvent.click(screen.getByRole('button', { name: /Contact & URL/ }));
    expect((await screen.findByLabelText(/Public contact phone/)).value).toBe('+91 484 2223344');
  });

  it('supports Revise proposal on returned CHANGES_REQUESTED proposals and preserves reviewer feedback', async () => {
    renderProposal(makeProposal({
      status: 'CHANGES_REQUESTED',
      review_note: 'Please update the second course mode.',
    }));

    await screen.findByRole('button', { name: 'Revise proposal' });
    fireEvent.click(screen.getByRole('button', { name: 'Revise proposal' }));

    expect(await screen.findByText('Please update the second course mode.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Courses & fees/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit BTech CS' }));
    const modeSelect = await screen.findByLabelText(/Study mode/);
    fireEvent.change(modeSelect, { target: { value: 'online' } });
    fireEvent.click(screen.getByRole('button', { name: /Review and save/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create revised draft' }));

    await waitFor(() => {
      const write = studioApi.catalogV2.mock.calls.find(([, b]) => b?.operation === 'reconcile');
      expect(write).toBeTruthy();
      expect(push).toHaveBeenCalledWith('/studio/catalog-v2/888');
    });
  });

  it('opens unsupported advanced proposals in a clearly labelled fallback editor without losing targets or metadata', async () => {
    renderProposal(makeProposal({
      title: 'Advanced multi-update',
      payload: {
        reverts_publication_id: 42,
        targets: [
          {
            object_key: CAMPUS_KEY,
            kind: 'campus',
            action: 'update',
            base_version_id: 19,
            fields: { public_phone: '0484-111111' },
            claims: {
              public_phone: { value_digest: 'd-phone', links: [{ locator_id: 5, role: 'supports' }] },
            },
          },
        ],
      },
      base_snapshot: {
        [CAMPUS_KEY]: {
          id: 19,
          fields: {
            organization_id: ORG_KEY,
            display_name: 'Kochi Campus',
            campus_code: 'kochi-campus',
            ownership_type: 'private',
            country_id: COUNTRY_KEY,
            state_id: STATE_KEY,
            public_phone: '0484-000000',
          },
        },
      },
    }));

    await screen.findByRole('button', { name: 'Edit draft' });
    fireEvent.click(screen.getByRole('button', { name: 'Edit draft' }));

    await screen.findByText('Structured fallback editor — Advanced proposal');
    expect(screen.getByText('Base version #19')).toBeTruthy();
    expect((await screen.findByLabelText(/Campus website/)).value).toBe('');

    fireEvent.change(screen.getByLabelText(/Campus website/), { target: { value: 'https://kochi.edu.in' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft changes' }));

    await waitFor(() => {
      const write = studioApi.catalogV2.mock.calls.find(([, b]) => b?.operation === 'edit');
      expect(write).toBeTruthy();
      expect(write[1].payload.reverts_publication_id).toBe(42);
      expect(write[1].payload.targets[0].base_version_id).toBe(19);
      expect(write[1].payload.targets[0].fields).toEqual({
        public_phone: '0484-111111',
        website_url: 'https://kochi.edu.in',
      });
      expect(write[1].payload.targets[0].claims).toEqual({
        public_phone: { value_digest: 'd-phone', links: [{ locator_id: 5, role: 'supports' }] },
      });
    });
  });

  it('shows a 409 conflict reload prompt and preserves tab recovery when saving against a stale server version', async () => {
    studioApi.catalogV2.mockImplementation(async (path, body) => {
      if (body?.operation === 'edit') {
        const err = new Error('This draft changed on the server after you opened it.');
        err.status = 409;
        throw err;
      }
      if (path === '/777') return makeProposal();
      return { results: [], count: 0 };
    });

    render(
      <StudioUserContext.Provider value="editor">
        <ProposalDetail id="777" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('button', { name: 'Edit draft' });
    fireEvent.click(screen.getByRole('button', { name: 'Edit draft' }));
    await screen.findByLabelText(/Official institution name/);
    fireEvent.change(screen.getByLabelText(/Official website/), { target: { value: 'https://sample.edu' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft changes' }));

    await screen.findByText(/Failed to save/);
    expect(screen.getByRole('button', { name: 'Reload latest server version' })).toBeTruthy();
    expect(sessionStorage.length).toBeGreaterThan(0);
  });

  it('shows an actionable warning and retry option for unresolved published references', async () => {
    const missingCourseKey = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const proposal = makeProposal({
      reference_labels: {
        [COUNTRY_KEY]: 'India',
        [STATE_KEY]: 'Kerala',
        [COURSE1_KEY]: 'BCA',
        [ORG_KEY]: 'Sample Trust',
        [CAMPUS_KEY]: 'Kochi Campus',
      },
      payload: {
        targets: [
          ...makeProposal().payload.targets.slice(0, 4),
          {
            object_key: OFF2_KEY,
            kind: 'offering',
            action: 'create',
            base_version_id: null,
            fields: {
              campus_id: CAMPUS_KEY,
              course_id: missingCourseKey,
              mode_code: 'full_time',
              delivery_variant_code: 'main',
              offering_status: 'active',
            },
            claims: {},
          },
        ],
      },
    });

    let retried = false;
    studioApi.catalogV2.mockImplementation(async (path) => {
      if (path === '/777') return proposal;
      if (path.includes(`key=${missingCourseKey}`)) {
        if (!retried) return { results: [], count: 0 };
        return { results: [{ public_key: missingCourseKey, fields: { title: 'Recovered MTech' } }], count: 1 };
      }
      if (path.includes('kind=course')) {
        return { results: [{ public_key: COURSE1_KEY, fields: { title: 'BCA' } }], count: 1 };
      }
      return { results: [], count: 0 };
    });

    render(
      <StudioUserContext.Provider value="editor">
        <ProposalDetail id="777" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('button', { name: 'Edit draft' });
    fireEvent.click(screen.getByRole('button', { name: 'Edit draft' }));
    fireEvent.click(await screen.findByRole('button', { name: /Courses & fees/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Untitled course' }));

    await screen.findByText(/Could not resolve this linked course/i);
    retried = true;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByRole('option', { name: 'Recovered MTech' });
  });
});
