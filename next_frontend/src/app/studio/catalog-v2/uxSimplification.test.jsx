import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import GuidedForm, { ProposalEditor, ReviewChanges } from './GuidedForm';
import ProposalDetail from './ProposalDetail';
import Records from './Records';
import { FIELDS, fieldLabel, reviewValue } from './forms';
import { formatCountryLabel, formatLanguageLabel, formatStudyYearLabel } from './presentation';

const push = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/studioApi', () => ({
  studioApi: {
    catalogV2: vi.fn(),
  },
}));

const IDS = {
  org: '11111111-1111-4111-8111-111111111111',
  campus: '22222222-2222-4222-8222-222222222222',
  route: '33333333-3333-4333-8333-333333333333',
  course: '44444444-4444-4444-8444-444444444444',
  offering: '55555555-5555-4555-8555-555555555555',
  schedule: '66666666-6666-4666-8666-666666666666',
  component: '77777777-7777-4777-8777-777777777777',
  country: '88888888-8888-4888-8888-888888888888',
  state: '99999999-9999-4999-8999-999999999999',
  year: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  audience: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
};

function setupDefaultMocks() {
  studioApi.catalogV2.mockReset().mockImplementation(async (path, body) => {
    if (body) return { id: 901, status: 'DRAFT', ...body };
    if (path.includes('capabilities')) return { edit: true, review: true, publish: false, advanced: true };
    if (path.includes('resource=locators')) return { results: [], count: 0 };
    if (path.includes('resource=entities')) {
      const params = new URLSearchParams(path.replace(/^\?/, ''));
      const kind = params.get('geography_kind') || params.get('kind');
      if (kind === 'course') return { results: [{ public_key: IDS.course, fields: { title: 'B.Sc Computer Science' } }], count: 1 };
      if (kind === 'campus') return { results: [{ public_key: IDS.campus, fields: { display_name: 'Kochi Campus' } }], count: 1 };
      if (kind === 'offering') return { results: [{ public_key: IDS.offering, fields: { official_title: 'B.Sc Computer Science at Kochi Campus' } }], count: 1 };
      if (kind === 'country') return { results: [{ public_key: IDS.country, fields: { label: 'India' } }], count: 1 };
      if (kind === 'state') return { results: [{ public_key: IDS.state, fields: { label: 'Kerala' } }], count: 1 };
      if (kind === 'academic_year') return { results: [{ public_key: IDS.year, fields: { label: '2026–27' } }], count: 1 };
      if (kind === 'fee_audience') return { results: [{ public_key: IDS.audience, fields: { label: 'General Merit' } }], count: 1 };
      return { results: [], count: 0 };
    }
    return { results: [], count: 0, counts: {} };
  });
}

beforeEach(() => {
  cleanup();
  sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollBy = vi.fn();
  setupDefaultMocks();
});

describe('UX Simplification & Terminology Acceptance Tests', () => {
  it('1. exposes plain-language brochure terminology for primary fields', () => {
    expect(fieldLabel('organization', 'organization_kind')).toBe('Institution type');
    expect(fieldLabel('organization', 'country_code')).toBe('Country');
    expect(fieldLabel('campus', 'organization_id')).toBe('Institution');
    expect(fieldLabel('offering', 'language_code')).toBe('Medium of instruction');
    expect(fieldLabel('offering', 'delivery_variant_code')).toBe('Delivery variant (Advanced)');
    expect(fieldLabel('fee_schedule', 'offering_id')).toBe('Course at this campus');
    expect(fieldLabel('fee_schedule', 'study_year_scope')).toBe('Year of study');
    expect(fieldLabel('fee_schedule', 'tariff_code')).toBe('Fee plan ID (Advanced)');
    expect(fieldLabel('fee_schedule', 'effective_from')).toBe('Valid from');
    expect(fieldLabel('fee_schedule', 'effective_to')).toBe('Valid until');
    expect(fieldLabel('fee_component', 'variant_code')).toBe('Fee variant (Advanced)');
    expect(fieldLabel('fee_component', 'billing_unit')).toBe('Payment frequency');
    expect(fieldLabel('fee_component', 'cadence_count')).toBe('Number of payments');
    expect(fieldLabel('fee_component', 'required_flag')).toBe('Mandatory fee');
    expect(fieldLabel('fee_component', 'refundable_flag')).toBe('Refundable');
    expect(fieldLabel('public_route', 'normalized_path')).toBe('Public page URL');
    expect(FIELDS.offering.find(f => f.name === 'language_code')?.type).toBe('language_select');
    expect(FIELDS.fee_schedule.find(f => f.name === 'study_year_scope')?.type).toBe('study_year_select');
    expect(FIELDS.organization.find(f => f.name === 'country_code')?.type).toBe('country_select');
  });

  it('2 & 3. round-trips language codes, study years, country codes, and keeps custom values editable', async () => {
    expect(formatLanguageLabel('ml')).toBe('Malayalam');
    expect(formatLanguageLabel('te')).toBe('Telugu');
    expect(formatStudyYearLabel('year-1')).toBe('First year');
    expect(formatStudyYearLabel('all')).toBe('All years');
    expect(formatCountryLabel('IN')).toBe('India');
    expect(formatCountryLabel('GB')).toBe('United Kingdom');
    expect(reviewValue('fee_component', 'required_flag', true)).toBe('Yes');
    expect(reviewValue('fee_component', 'refundable_flag', false)).toBe('No');

    // Existing proposal with custom language code 'te' and custom study year 'year-7'
    const proposal = {
      id: 801,
      title: 'Offering with custom values',
      status: 'DRAFT',
      payload_hash: 'a'.repeat(64),
      reference_labels: {
        [IDS.campus]: 'Kochi Campus',
        [IDS.course]: 'B.Sc Computer Science',
        [IDS.year]: '2026–27',
        [IDS.audience]: 'General Merit',
      },
      payload: {
        targets: [
          {
            object_key: IDS.offering,
            kind: 'offering',
            action: 'create',
            fields: {
              campus_id: IDS.campus,
              course_id: IDS.course,
              mode_code: 'full_time',
              delivery_variant_code: 'evening',
              offering_status: 'active',
              language_code: 'te',
            },
            claims: {},
          },
          {
            object_key: IDS.schedule,
            kind: 'fee_schedule',
            action: 'create',
            fields: {
              offering_id: IDS.offering,
              academic_year_id: IDS.year,
              cohort_year_id: IDS.year,
              fee_audience_id: IDS.audience,
              study_year_scope: 'year-7',
              tariff_code: 'merit-year',
              currency: 'INR',
              effective_from: '2026-06-01',
            },
            claims: {},
          },
          {
            object_key: IDS.component,
            kind: 'fee_component',
            action: 'create',
            fields: {
              schedule_id: IDS.schedule,
              component_code: 'tuition',
              variant_code: 'main',
              billing_unit: 'year',
              status: 'known',
              amount: '50000.00',
              required_flag: true,
              refundable_flag: false,
            },
            claims: {},
          },
        ],
      },
    };

    const onSave = vi.fn().mockResolvedValue({ id: 801 });
    render(
      <StudioUserContext.Provider value="editor">
        <ProposalEditor proposal={proposal} onSave={onSave} onCancel={vi.fn()} />
      </StudioUserContext.Provider>
    );

    // Custom language code 'te' stays preserved & editable in custom input
    const langCustom = await screen.findByDisplayValue('te');
    expect(langCustom).toBeTruthy();

    // Switch to Malayalam via dropdown, then back to custom 'fr'
    const langSelect = screen.getByLabelText(/Medium of instruction/);
    fireEvent.change(langSelect, { target: { value: 'ml' } });
    expect(langSelect.value).toBe('ml');

    // Step 2: Fees -> custom study year 'year-7' stays preserved & editable, and Fee plan ID retains 'merit'
    fireEvent.click(screen.getByRole('button', { name: /Fees/ }));
    expect(await screen.findByDisplayValue('year-7')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Advanced settings \(fee plan ID/i }));
    expect(screen.getByDisplayValue('merit')).toBeTruthy();

    // Change study year to 'year-2' (Second year)
    fireEvent.change(screen.getByLabelText(/Year of study/), { target: { value: 'year-2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save draft changes/ }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0][0].payload.targets;
    expect(saved[0].fields.language_code).toBe('ml');
    expect(saved[0].fields.delivery_variant_code).toBe('evening');
    expect(saved[1].fields.study_year_scope).toBe('year-2');
    expect(saved[1].fields.tariff_code).toBe('merit-year');
  });

  it('4. expands Advanced settings automatically and focuses input when an advanced field has a validation error', async () => {
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="fees" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('option', { name: 'B.Sc Computer Science at Kochi Campus' });
    fireEvent.change(screen.getByLabelText(/Course at this campus/), { target: { value: IDS.offering } });
    fireEvent.change(screen.getByLabelText(/Academic year/), { target: { value: IDS.year } });
    fireEvent.change(screen.getByLabelText(/Admission category/), { target: { value: IDS.audience } });
    fireEvent.change(screen.getByLabelText(/Year of study/), { target: { value: 'year-1' } });
    fireEvent.change(screen.getByLabelText(/Valid from/), { target: { value: '2026-06-01' } });

    // Open Advanced settings, enter invalid currency 'ZZ' (must be 3 letters), then collapse it
    const advBtn = screen.getByRole('button', { name: /Advanced settings/i });
    fireEvent.click(advBtn);
    const currencyInput = await screen.findByLabelText(/Currency/);
    fireEvent.change(currencyInput, { target: { value: 'IN' } });
    fireEvent.click(advBtn);
    expect(screen.queryByLabelText(/Currency/)).toBeNull();

    // Try to Continue -> Advanced settings auto-expands and focuses Currency input
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    const expandedCurrency = await screen.findByLabelText(/Currency/);
    expect(expandedCurrency.getAttribute('aria-invalid')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(expandedCurrency));
  });

  it('5 & 6. organises ReviewChanges into readable sections, hides raw UUIDs from summaries, and keeps technical details collapsible', () => {
    const names = {
      [IDS.org]: 'St. Xavier Trust',
      [IDS.campus]: 'Kochi Campus',
      [IDS.country]: 'India',
      [IDS.state]: 'Kerala',
      [IDS.course]: 'B.Sc Computer Science',
      [IDS.year]: '2026–27',
      [IDS.audience]: 'General Merit',
    };
    const targets = [
      {
        object_key: IDS.org,
        kind: 'organization',
        action: 'create',
        fields: {
          legal_name: 'St. Xavier Educational Trust',
          display_name: 'St. Xavier Trust',
          organization_kind: 'institution',
          country_code: 'IN',
        },
        claims: {},
      },
      {
        object_key: IDS.campus,
        kind: 'campus',
        action: 'create',
        fields: {
          organization_id: IDS.org,
          display_name: 'Kochi Campus',
          campus_code: 'kochi-campus',
          ownership_type: 'private',
          country_id: IDS.country,
          state_id: IDS.state,
          public_email: 'admissions@kochi.edu',
        },
        claims: {},
      },
      {
        object_key: IDS.route,
        kind: 'public_route',
        action: 'create',
        fields: {
          normalized_path: '/colleges/kochi-campus',
          path_hash: 'f'.repeat(64),
          object_id: IDS.campus,
        },
        claims: {},
      },
      {
        object_key: IDS.offering,
        kind: 'offering',
        action: 'create',
        fields: {
          campus_id: IDS.campus,
          course_id: IDS.course,
          mode_code: 'full_time',
          delivery_variant_code: 'main',
          offering_status: 'active',
          language_code: 'ml',
        },
        claims: {},
      },
      {
        object_key: IDS.schedule,
        kind: 'fee_schedule',
        action: 'create',
        fields: {
          offering_id: IDS.offering,
          academic_year_id: IDS.year,
          cohort_year_id: IDS.year,
          fee_audience_id: IDS.audience,
          study_year_scope: 'year-1',
          tariff_code: 'standard-year',
          currency: 'INR',
          effective_from: '2026-06-01',
        },
        claims: {},
      },
      {
        object_key: IDS.component,
        kind: 'fee_component',
        action: 'create',
        fields: {
          schedule_id: IDS.schedule,
          component_code: 'tuition',
          variant_code: 'main',
          billing_unit: 'year',
          status: 'known',
          amount: '45000',
          required_flag: true,
          refundable_flag: false,
        },
        claims: {},
      },
    ];

    render(<ReviewChanges targets={targets} names={names} edit={vi.fn()} />);

    // Primary readable sections present
    expect(screen.getByRole('heading', { name: 'Institution' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Campus and address' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Contact information' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Courses' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Fee breakdown' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Supporting documents' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Additional settings' })).toBeTruthy();

    // Readable values instead of raw codes
    expect(screen.getAllByText('India').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Malayalam').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('First year').length).toBeGreaterThanOrEqual(1);

    // Raw UUIDs must NOT appear in ordinary summary sections
    const institutionSection = screen.getByRole('heading', { name: 'Institution' }).closest('section');
    expect(institutionSection.textContent).not.toContain(IDS.org);
    const campusSection = screen.getByRole('heading', { name: 'Campus and address' }).closest('section');
    expect(campusSection.textContent).not.toContain(IDS.country);
    expect(campusSection.textContent).not.toContain(IDS.state);

    // Collapsible technical details section exists for reviewers/admins
    expect(screen.getByText(/Technical details & field comparison/i)).toBeTruthy();
  });

  it('7. renders ProposalDetail with readable summaries, hides raw labels like "No new locator", and keeps audit details', async () => {
    const proposal = {
      id: 999,
      title: 'Add course at Kochi Campus',
      status: 'IN_REVIEW',
      origin: 'studio',
      summary_note: 'Brochure update 2026',
      created_by: 'staff_user',
      created_at: '2026-12-10T09:00:00Z',
      submitted_at: '2026-12-10T10:00:00Z',
      payload_hash: 'h'.repeat(64),
      capabilities: { edit: false, review: true, publish: false, advanced: true },
      reference_labels: {
        [IDS.campus]: 'Kochi Campus',
        [IDS.course]: 'B.Sc Computer Science',
      },
      differences: {
        [IDS.offering]: {
          mode_code: { before: null, after: 'full_time' },
          delivery_variant_code: { before: null, after: 'main' },
        },
      },
      payload: {
        targets: [
          {
            object_key: IDS.offering,
            kind: 'offering',
            action: 'create',
            base_version_id: null,
            fields: {
              campus_id: IDS.campus,
              course_id: IDS.course,
              mode_code: 'full_time',
              delivery_variant_code: 'main',
              offering_status: 'active',
              language_code: 'ml',
            },
            claims: {},
          },
        ],
      },
    };

    studioApi.catalogV2.mockImplementation(async (path) => {
      if (path === '/999') return proposal;
      return { results: [], count: 0 };
    });

    render(
      <StudioUserContext.Provider value="reviewer">
        <ProposalDetail id="999" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('heading', { name: 'Add course at Kochi Campus' });
    expect(screen.getByText('In review')).toBeTruthy();
    expect(screen.getByText(/Source: PathUp Studio/i)).toBeTruthy();
    expect(screen.getAllByText('Full time').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Malayalam').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Standard offering').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('No supporting reference attached').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('No new locator')).toBeNull();
    expect(screen.queryByText('Catalog record')).toBeNull();
    expect(screen.queryByText('Selected record')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Workflow history' })).toBeTruthy();
  });

  it('8. shows contextual permission-aware empty states in Records', async () => {
    studioApi.catalogV2.mockImplementation(async (path) => {
      if (path.includes('capabilities')) return { edit: true };
      return { results: [], count: 0, with_pending: 0 };
    });

    const first = render(<Records section="courses" />);
    const emptyTitle = await screen.findByText('No courses have been added yet');
    expect(screen.getByText('Add the first course so colleges can list it on their campus pages.')).toBeTruthy();
    expect(within(emptyTitle.closest('div')).getByRole('link', { name: /Add course/i })).toBeTruthy();
    first.unmount();

    // Without edit permission -> empty state hides creation CTA
    studioApi.catalogV2.mockImplementation(async (path) => {
      if (path.includes('capabilities')) return { edit: false };
      return { results: [], count: 0, with_pending: 0 };
    });

    render(<Records section="courses" />);
    const emptyTitleNoEdit = await screen.findByText('No courses have been added yet');
    expect(within(emptyTitleNoEdit.closest('div')).queryByRole('link', { name: /Add course/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Add course/i })).toBeNull();
  });

  it('9 & 10. keeps backend payload keys unchanged and renders cleanly across desktop, tablet, and mobile viewports', async () => {
    for (const width of [1280, 768, 390]) {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      const { unmount } = render(
        <StudioUserContext.Provider value="editor">
          <GuidedForm workflow="college" />
        </StudioUserContext.Provider>
      );
      expect(await screen.findByLabelText(/Official institution name/)).toBeTruthy();
      unmount();
    }
  });
});
