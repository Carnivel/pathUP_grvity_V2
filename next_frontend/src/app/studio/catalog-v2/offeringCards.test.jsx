import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import GuidedForm, { ProposalEditor } from './GuidedForm';
import {
  buildDuplicatedOfferingValues,
  evaluateOfferingCardStatus,
  findSlotByObjectKey,
  formatOfferingReviewHeading,
  getOfferingDuplicateConflict,
  summarizeOfferingSection,
} from './offeringCardModel';

const push = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push, replace }),
}));
vi.mock('@/lib/studioApi', () => ({ studioApi: { catalogV2: vi.fn() } }));

const IDS = {
  country: '11111111-1111-4111-8111-111111111111',
  state: '22222222-2222-4222-8222-222222222222',
  org: '33333333-3333-4333-8333-333333333333',
  campus: '44444444-4444-4444-8444-444444444444',
  route: '55555555-5555-4555-8555-555555555555',
  course1: '66666666-6666-4666-8666-666666666666',
  course2: '77777777-7777-4777-8777-777777777777',
  course3: '88888888-8888-4888-8888-888888888888',
  year1: '99999999-9999-4999-8999-999999999999',
  year2: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  off1: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  off2: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  off3: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
};

function setupCatalogMocks() {
  studioApi.catalogV2.mockReset().mockImplementation(async (path, body) => {
    if (body) return { id: 901, status: 'DRAFT', ...body };
    if (path.includes('capabilities')) return { edit: true };
    if (path.includes('resource=locators')) return { results: [], count: 0 };
    if (path.includes('resource=entities')) {
      const params = new URLSearchParams(path);
      const kind = params.get('geography_kind') || params.get('kind');
      if (kind === 'course') {
        return {
          results: [
            { public_key: IDS.course1, fields: { title: 'BCA Cyber Security' } },
            { public_key: IDS.course2, fields: { title: 'BTech CS' } },
            { public_key: IDS.course3, fields: { title: 'MBA Finance' } },
          ],
          count: 3,
        };
      }
      if (kind === 'academic_year') {
        return {
          results: [
            { public_key: IDS.year1, fields: { label: '2026–27' } },
            { public_key: IDS.year2, fields: { label: '2027–28' } },
          ],
          count: 2,
        };
      }
      if (kind === 'organization') {
        return { results: [{ public_key: IDS.org, fields: { display_name: 'Sample Trust' } }], count: 1 };
      }
      if (kind === 'country') {
        return { results: [{ public_key: IDS.country, fields: { label: 'India' } }], count: 1 };
      }
      if (kind === 'state') {
        return { results: [{ public_key: IDS.state, fields: { label: 'Kerala' } }], count: 1 };
      }
      return { results: [], count: 0 };
    }
    return { results: [], count: 0 };
  });
}

function makeThreeOfferingProposal(overrides = {}) {
  return {
    id: 700,
    title: 'Add college — Kochi Campus',
    status: 'DRAFT',
    origin: 'studio',
    summary_note: '',
    payload_hash: 'p'.repeat(64),
    capabilities: { edit: true, review: false, publish: false, advanced: true },
    reference_labels: {
      [IDS.org]: 'Sample Trust',
      [IDS.campus]: 'Kochi Campus',
      [IDS.country]: 'India',
      [IDS.state]: 'Kerala',
      [IDS.course1]: 'BCA Cyber Security',
      [IDS.course2]: 'BTech CS',
      [IDS.course3]: 'MBA Finance',
      [IDS.year1]: '2026–27',
      [IDS.year2]: '2027–28',
    },
    payload: {
      targets: [
        {
          object_key: IDS.campus,
          kind: 'campus',
          action: 'create',
          base_version_id: null,
          fields: {
            organization_id: IDS.org,
            display_name: 'Kochi Campus',
            campus_code: 'kochi-campus',
            ownership_type: 'private',
            country_id: IDS.country,
            state_id: IDS.state,
          },
          claims: {
            display_name: { value_digest: 'd-campus', links: [{ locator_id: 5, role: 'supports' }] },
          },
        },
        {
          object_key: IDS.route,
          kind: 'public_route',
          action: 'create',
          base_version_id: null,
          fields: {
            site: 'main',
            normalized_path: '/colleges/kochi-campus',
            path_hash: 'h'.repeat(64),
            object_id: IDS.campus,
            route_state: 'serve',
            effective_at: '2026-12-10T09:00:00.000Z',
            canonical_group: IDS.campus,
            is_canonical: true,
          },
          claims: {},
        },
        {
          object_key: IDS.off1,
          kind: 'offering',
          action: 'create',
          base_version_id: null,
          fields: {
            campus_id: IDS.campus,
            course_id: IDS.course1,
            mode_code: 'full_time',
            delivery_variant_code: 'main',
            offering_status: 'active',
            duration_months: 36,
            first_year_id: IDS.year1,
          },
          claims: {
            course_id: { value_digest: 'd-off1', links: [{ locator_id: 11, role: 'supports' }] },
          },
        },
        {
          object_key: IDS.off2,
          kind: 'offering',
          action: 'create',
          base_version_id: null,
          fields: {
            campus_id: IDS.campus,
            course_id: IDS.course2,
            mode_code: 'part_time',
            delivery_variant_code: 'main',
            offering_status: 'active',
            duration_months: 48,
            first_year_id: IDS.year1,
          },
          claims: {
            course_id: { value_digest: 'd-off2-c', links: [{ locator_id: 12, role: 'supports' }] },
            mode_code: { value_digest: 'd-off2-m', links: [{ locator_id: 12, role: 'supports' }] },
          },
        },
        {
          object_key: IDS.off3,
          kind: 'offering',
          action: 'create',
          base_version_id: null,
          fields: {
            campus_id: IDS.campus,
            course_id: IDS.course3,
            mode_code: 'online',
            delivery_variant_code: 'main',
            offering_status: 'active',
            duration_months: 24,
            first_year_id: IDS.year2,
          },
          claims: {
            course_id: { value_digest: 'd-off3', links: [{ locator_id: 13, role: 'supports' }] },
          },
        },
      ],
    },
    ...overrides,
  };
}

async function advanceNewCollegeToCoursesStep({ existingOrg = false } = {}) {
  await screen.findByLabelText(/Use an existing institution/);
  if (existingOrg) {
    fireEvent.click(screen.getByLabelText(/Use an existing institution/));
    await screen.findByRole('option', { name: 'Sample Trust' });
    fireEvent.change(screen.getByLabelText(/^Institution \*/), { target: { value: IDS.org } });
  } else {
    fireEvent.change(screen.getByLabelText(/Official institution name/), { target: { value: 'Sample Trust' } });
    fireEvent.change(screen.getByLabelText(/Institution type/), { target: { value: 'institution' } });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

  await screen.findByRole('option', { name: 'India' });
  if (existingOrg) {
    fireEvent.change(screen.getByLabelText(/^Country \*/), { target: { value: IDS.country } });
  } else {
    await screen.findByDisplayValue('India');
  }
  await screen.findByRole('option', { name: 'Kerala' });
  fireEvent.change(screen.getByLabelText(/Campus name/), { target: { value: 'Kochi Campus' } });
  fireEvent.change(screen.getByLabelText(/Ownership/), { target: { value: 'private' } });
  fireEvent.change(screen.getByLabelText(/^State \*/), { target: { value: IDS.state } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

  await screen.findByLabelText(/Page URL/);
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByLabelText(/Add courses offered at this campus/);
}

beforeEach(() => {
  sessionStorage.clear();
  push.mockReset();
  replace.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollBy = vi.fn();
  setupCatalogMocks();
});

describe('offeringCardModel unit helpers', () => {
  it('formats review headings, card summaries, duplicate checks, and stable key resolution', () => {
    const names = {
      [IDS.course1]: 'BCA Cyber Security',
      [IDS.year1]: '2026–27',
    };
    expect(formatOfferingReviewHeading({
      kind: 'offering',
      action: 'create',
      fields: { course_id: IDS.course1, mode_code: 'full_time', delivery_variant_code: 'main' },
    }, names)).toBe('BCA Cyber Security · Full time');

    expect(formatOfferingReviewHeading({
      kind: 'offering',
      action: 'create',
      fields: { course_id: IDS.course1, mode_code: 'full_time', delivery_variant_code: 'evening' },
    }, names)).toBe('BCA Cyber Security · Full time · evening');

    const statusComplete = evaluateOfferingCardStatus({
      slot: 'offering',
      index: 0,
      slots: ['offering'],
      values: {
        offering: {
          course_id: IDS.course1,
          mode_code: 'full_time',
          delivery_variant_code: 'main',
          offering_status: 'active',
          duration_months: 36,
          first_year_id: IDS.year1,
        },
      },
      displayNames: names,
      feeContext: {
        hasInlineFeesForSlot: true,
        currency: 'INR',
        feeComponents: [{ component_code: 'tuition', billing_unit: 'year', status: 'known', amount: '45000', required_flag: 'true', refundable_flag: 'false' }],
      },
    });
    expect(statusComplete.isComplete).toBe(true);
    expect(statusComplete.statusLabel).toBe('Complete');
    expect(statusComplete.summaryLine).toBe('Full time · 3 years · 2026–27');
    expect(statusComplete.feeLine).toBe('₹45,000/year');

    const sectionSummary = summarizeOfferingSection({
      slots: ['offering', 'slot-2'],
      values: {
        offering: { course_id: IDS.course1, mode_code: 'full_time', delivery_variant_code: 'main', offering_status: 'active', duration_months: 36 },
        'slot-2': { course_id: IDS.course1, mode_code: '', delivery_variant_code: 'main', offering_status: 'active' },
      },
      displayNames: names,
    });
    expect(sectionSummary.firstIncompleteSlot).toBe('slot-2');
    expect(sectionSummary.summaryText).toBe('2 courses prepared · 1 needs attention · 2 awaiting fees');

    const dup = getOfferingDuplicateConflict('slot-2', ['offering', 'slot-2'], {
      offering: { course_id: IDS.course1, mode_code: 'full_time', delivery_variant_code: 'main' },
      'slot-2': { course_id: IDS.course1, mode_code: 'full_time', delivery_variant_code: 'main' },
    }, names);
    expect(dup).toBeTruthy();

    const copied = buildDuplicatedOfferingValues({
      course_id: IDS.course1,
      mode_code: 'full_time',
      delivery_variant_code: 'main',
      offering_status: 'active',
      official_title: 'Special Title',
      duration_months: '36',
      language_code: 'en',
      first_year_id: IDS.year1,
      last_year_id: IDS.year2,
    });
    expect(copied).toEqual({
      course_id: IDS.course1,
      mode_code: 'full_time',
      delivery_variant_code: 'main',
      offering_status: 'active',
      official_title: '',
      duration_months: '36',
      language_code: 'en',
      first_year_id: IDS.year1,
      last_year_id: IDS.year2,
    });

    expect(findSlotByObjectKey(IDS.off2, ['offering', IDS.off2, IDS.off3], {
      offering: IDS.off1,
      [IDS.off2]: IDS.off2,
      [IDS.off3]: IDS.off3,
    })).toBe(IDS.off2);
  });
});

describe('Multiple course offerings UX & regression suite', () => {
  it('auto-expands the first incomplete course while keeping completed courses collapsed', async () => {
    const proposal = makeThreeOfferingProposal();
    // Make offering #2 incomplete (missing mode_code)
    proposal.payload.targets[3].fields.mode_code = '';

    render(
      <StudioUserContext.Provider value="editor">
        <ProposalEditor proposal={proposal} onSave={vi.fn()} onCancel={vi.fn()} />
      </StudioUserContext.Provider>
    );

    fireEvent.click(await screen.findByRole('button', { name: /Courses & fees/ }));

    // Section summary and capacity visible
    await screen.findByText(/3 courses prepared · 1 needs attention · 3 awaiting fees/);
    expect(screen.getByText(/3 of 50 courses · 47 slots remaining/)).toBeTruthy();

    // Card 1 and Card 3 are collapsed; Card 2 (incomplete) is automatically expanded
    const card1 = document.querySelector(`[data-offering-card-key="${IDS.off1}"]`);
    const card2 = document.querySelector(`[data-offering-card-key="${IDS.off2}"]`);
    const card3 = document.querySelector(`[data-offering-card-key="${IDS.off3}"]`);
    expect(within(card1).getByText('Complete')).toBeTruthy();
    expect(within(card1).queryByLabelText(/Study mode/)).toBeNull();
    expect(within(card2).getByText('Needs attention')).toBeTruthy();
    expect(within(card2).getByLabelText(/Study mode/)).toBeTruthy();
    expect(within(card3).getByText('Complete')).toBeTruthy();
    expect(within(card3).queryByLabelText(/Study mode/)).toBeNull();
  });

  it('validates previous course before adding another, then collapses complete cards and focuses the new course selector', async () => {
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await advanceNewCollegeToCoursesStep();
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    // Try adding another course while Course 1 is incomplete -> blocked with inline errors
    fireEvent.click(screen.getByRole('button', { name: '+ Add another course' }));
    await screen.findByText('Choose course.');
    expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(1);

    // Fill Course 1 completely with duration & year
    fireEvent.change(screen.getByLabelText(/^Course \*/), { target: { value: IDS.course1 } });
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'full_time' } });
    fireEvent.change(screen.getByLabelText(/Offering status/), { target: { value: 'active' } });
    fireEvent.click(screen.getByRole('button', { name: '3 yr' }));
    fireEvent.change(screen.getByLabelText(/First academic year/), { target: { value: IDS.year1 } });

    // Now click + Add another course -> Course 1 collapses, Course 2 expands & focuses course selector
    fireEvent.click(screen.getByRole('button', { name: '+ Add another course' }));
    await waitFor(() => expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(2));

    const cards = document.querySelectorAll('[data-offering-card-key]');
    expect(within(cards[0]).getByText('Full time · 3 years · 2026–27')).toBeTruthy();
    expect(within(cards[0]).queryByLabelText(/^Course \*/)).toBeNull();

    const newCourseSelect = within(cards[1]).getByLabelText(/^Course \*/);
    await waitFor(() => expect(document.activeElement).toBe(newCourseSelect));
  });

  it('duplicates shared values with a distinct identity, blocks silent duplicates, and differentiates via delivery variant in Advanced settings', async () => {
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await advanceNewCollegeToCoursesStep();
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    // Configure Course 1 including Medium of instruction (now in main core fields)
    fireEvent.change(screen.getByLabelText(/^Course \*/), { target: { value: IDS.course1 } });
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'full_time' } });
    fireEvent.change(screen.getByLabelText(/Offering status/), { target: { value: 'active' } });
    fireEvent.click(screen.getByRole('button', { name: '3 yr' }));
    fireEvent.change(screen.getByLabelText(/First academic year/), { target: { value: IDS.year1 } });
    fireEvent.change(screen.getByLabelText(/Medium of instruction/), { target: { value: 'en' } });

    // Click Duplicate
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate BCA Cyber Security' }));
    await waitFor(() => expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(2));

    const [card1, card2] = document.querySelectorAll('[data-offering-card-key]');
    expect(card1.getAttribute('data-offering-card-key')).not.toBe(card2.getAttribute('data-offering-card-key'));

    // Non-silent duplicate warning shown immediately on Card 2
    expect(within(card2).getByText('Differentiation required')).toBeTruthy();
    // Shared values copied
    expect(within(card2).getByLabelText(/Study mode/).value).toBe('full_time');
    expect(within(card2).getByLabelText(/Duration in months/).value).toBe('36');
    expect(within(card2).getByLabelText(/First academic year/).value).toBe(IDS.year1);

    // Cannot continue without differentiating
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText(/Course 2 duplicates Course 1/i);

    // Differentiate using Advanced settings -> Delivery variant (Advanced) ('evening')
    fireEvent.click(within(card2).getByRole('button', { name: /Advanced settings/i }));
    expect(within(card2).getByLabelText(/Medium of instruction/).value).toBe('en');
    fireEvent.change(within(card2).getByLabelText(/Delivery variant/), { target: { value: 'evening' } });
    expect(within(card2).queryByText('Differentiation required')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText(/Attach supporting documents/i);
    fireEvent.click(screen.getByRole('button', { name: 'Review draft' }));

    // Review shows both differentiated offerings with distinct headings & labels
    expect(screen.getByRole('heading', { name: 'BCA Cyber Security · Full time' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'BCA Cyber Security · Full time · evening' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit BCA Cyber Security · Full time' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit BCA Cyber Security · Full time · evening' })).toBeTruthy();
  });

  it('navigates directly to the 2nd or 3rd offering from Review, preserves other cards/claims, and supports Return to review', async () => {
    const onSave = vi.fn().mockResolvedValue({ id: 700 });
    const proposal = makeThreeOfferingProposal();

    render(
      <StudioUserContext.Provider value="editor">
        <ProposalEditor proposal={proposal} onSave={onSave} onCancel={vi.fn()} />
      </StudioUserContext.Provider>
    );

    // Jump to Review and save (step 5)
    fireEvent.click(await screen.findByRole('button', { name: /Review and save/ }));
    await screen.findByRole('heading', { name: 'BCA Cyber Security · Full time' });
    expect(screen.getByRole('heading', { name: 'BTech CS · Part time' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'MBA Finance · Online' })).toBeTruthy();

    // Edit the 2nd offering from Review
    fireEvent.click(screen.getByRole('button', { name: 'Edit BTech CS · Part time' }));
    await screen.findByText(/Editing from review: BTech CS · Part time/);

    const card1 = document.querySelector(`[data-offering-card-key="${IDS.off1}"]`);
    const card2 = document.querySelector(`[data-offering-card-key="${IDS.off2}"]`);
    const card3 = document.querySelector(`[data-offering-card-key="${IDS.off3}"]`);

    // Card 2 expanded & highlighted; Card 1 & Card 3 remain collapsed & preserved
    expect(within(card1).queryByLabelText(/Study mode/)).toBeNull();
    expect(within(card2).getByLabelText(/Study mode/)).toBeTruthy();
    expect(within(card3).queryByLabelText(/Study mode/)).toBeNull();
    expect(card2.className).toContain('ring-2');

    await waitFor(() => expect(document.activeElement).toBe(within(card2).getByLabelText(/^Course \*/)));

    // Make an invalid edit (clear Study mode) and test Return to review validation
    fireEvent.change(within(card2).getByLabelText(/Study mode/), { target: { value: '' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Return to review' })[0]);
    await screen.findByText(/Choose study mode/i);

    // Fix Study mode to 'hybrid' and click Return to review
    fireEvent.change(within(card2).getByLabelText(/Study mode/), { target: { value: 'hybrid' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Return to review' })[0]);

    // Returned directly to Review and save with updated heading
    await screen.findByRole('heading', { name: 'BTech CS · Hybrid' });
    expect(screen.getByRole('button', { name: 'Edit BTech CS · Hybrid' })).toBeTruthy();

    // Now test navigating to the 3rd offering too
    fireEvent.click(screen.getByRole('button', { name: 'Edit MBA Finance · Online' }));
    await screen.findByText(/Editing from review: MBA Finance · Online/);
    const card3After = document.querySelector(`[data-offering-card-key="${IDS.off3}"]`);
    expect(within(card3After).getByLabelText(/Study mode/).value).toBe('online');
    fireEvent.change(within(card3After).getByLabelText(/Study mode/), { target: { value: 'distance' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Return to review' })[0]);
    await screen.findByRole('heading', { name: 'MBA Finance · Distance' });

    // Save and verify exact object keys + evidence preservation rules
    fireEvent.click(screen.getByRole('button', { name: 'Save draft changes' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));

    const savedTargets = onSave.mock.calls[0][0].payload.targets;
    expect(savedTargets.map(t => t.object_key)).toEqual([IDS.campus, IDS.route, IDS.off1, IDS.off2, IDS.off3]);
    // Card 1 untouched -> claim intact
    expect(savedTargets[2].claims.course_id).toEqual({ value_digest: 'd-off1', links: [{ locator_id: 11, role: 'supports' }] });
    // Card 2 course_id unchanged -> claim intact; mode_code changed -> claim invalidated
    expect(savedTargets[3].fields.mode_code).toBe('hybrid');
    expect(savedTargets[3].claims.course_id).toEqual({ value_digest: 'd-off2-c', links: [{ locator_id: 12, role: 'supports' }] });
    expect(savedTargets[3].claims.mode_code).toBeUndefined();
    // Card 3 course_id unchanged -> claim intact
    expect(savedTargets[4].fields.mode_code).toBe('distance');
    expect(savedTargets[4].claims.course_id).toEqual({ value_digest: 'd-off3', links: [{ locator_id: 13, role: 'supports' }] });
  });

  it('requires confirmation before removing populated cards and offers Undo restoring the exact key and values', async () => {
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await advanceNewCollegeToCoursesStep();
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    fireEvent.change(screen.getByLabelText(/^Course \*/), { target: { value: IDS.course1 } });
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'full_time' } });
    fireEvent.change(screen.getByLabelText(/Offering status/), { target: { value: 'active' } });

    fireEvent.click(screen.getByRole('button', { name: '+ Add another course' }));
    await waitFor(() => expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(2));

    // Empty Card 2 removes immediately without confirmation
    let card2 = document.querySelectorAll('[data-offering-card-key]')[1];
    fireEvent.click(within(card2).getByRole('button', { name: /More actions/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove course' }));
    expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(1);

    // Undo restores Card 2
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(2);

    // Populate Card 2 and capture its stable key
    card2 = document.querySelectorAll('[data-offering-card-key]')[1];
    const card2Key = card2.getAttribute('data-offering-card-key');
    await within(card2).findByRole('option', { name: 'BTech CS' });
    fireEvent.change(within(card2).getByLabelText(/^Course \*/), { target: { value: IDS.course2 } });
    fireEvent.change(within(card2).getByLabelText(/Study mode/), { target: { value: 'part_time' } });

    // Populated Card 2 requires confirmation
    fireEvent.click(within(card2).getByRole('button', { name: /More actions/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove course' }));
    expect(screen.getByRole('alertdialog', { name: /Confirm removing BTech CS/ })).toBeTruthy();
    expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm remove' }));
    expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(1);

    // Undo restores Card 2 with the same stable key and values
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    const restored = document.querySelector(`[data-offering-card-key="${card2Key}"]`);
    expect(restored).toBeTruthy();
    expect(within(restored).getByLabelText(/^Course \*/).value).toBe(IDS.course2);
    expect(within(restored).getByLabelText(/Study mode/).value).toBe('part_time');
  });

  it('does not discard courses when switching institutions', async () => {
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    // Start with existing org -> 3-course capacity
    await advanceNewCollegeToCoursesStep({ existingOrg: true });
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    // Fill 3 courses
    fireEvent.change(screen.getByLabelText(/^Course \*/), { target: { value: IDS.course1 } });
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'full_time' } });
    fireEvent.change(screen.getByLabelText(/Offering status/), { target: { value: 'active' } });

    fireEvent.click(screen.getByRole('button', { name: '+ Add another course' }));
    await waitFor(() => expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(2));
    let card2 = document.querySelectorAll('[data-offering-card-key]')[1];
    fireEvent.change(within(card2).getByLabelText(/^Course \*/), { target: { value: IDS.course2 } });

    fireEvent.click(screen.getByRole('button', { name: '+ Add another course' }));
    await waitFor(() => expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(3));
    const card3 = document.querySelectorAll('[data-offering-card-key]')[2];
    fireEvent.change(within(card3).getByLabelText(/^Course \*/), { target: { value: IDS.course3 } });

    // Go back to Institution and uncheck "Use an existing institution"
    fireEvent.click(screen.getByRole('button', { name: /Institution/ }));
    fireEvent.click(screen.getByLabelText(/Use an existing institution/));
    fireEvent.change(screen.getByLabelText(/Official institution name/), { target: { value: 'New Trust' } });
    fireEvent.change(screen.getByLabelText(/Institution type/), { target: { value: 'institution' } });

    // Return to Courses & fees -> all 3 courses are STILL preserved
    fireEvent.click(screen.getByRole('button', { name: /Courses & fees/ }));
    expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(3);
    expect(screen.getByText(/3 of 50 courses · 47 slots remaining/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '+ Add another course' })).toBeTruthy();
  });

  it('preserves course expansion state and editor progress across refresh, and supports keyboard Escape & mobile viewports', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });

    const first = render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await advanceNewCollegeToCoursesStep();
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    fireEvent.change(screen.getByLabelText(/^Course \*/), { target: { value: IDS.course1 } });
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'full_time' } });
    fireEvent.change(screen.getByLabelText(/Offering status/), { target: { value: 'active' } });

    // Test keyboard Escape on overflow menu
    const moreBtn = screen.getByRole('button', { name: 'More actions for BCA Cyber Security' });
    fireEvent.click(moreBtn);
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(moreBtn);

    // Add 2nd course and keep it expanded
    fireEvent.click(screen.getByRole('button', { name: '+ Add another course' }));
    await waitFor(() => expect(document.querySelectorAll('[data-offering-card-key]')).toHaveLength(2));
    const card2 = document.querySelectorAll('[data-offering-card-key]')[1];
    fireEvent.change(within(card2).getByLabelText(/^Course \*/), { target: { value: IDS.course2 } });

    // Simulate page refresh
    first.unmount();
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    // Restores directly to Courses & fees with Card 1 collapsed and Card 2 expanded & populated
    await screen.findByText(/2 courses prepared/);
    const restoredCards = document.querySelectorAll('[data-offering-card-key]');
    expect(restoredCards).toHaveLength(2);
    expect(within(restoredCards[0]).queryByLabelText(/^Course \*/)).toBeNull();
    expect(within(restoredCards[1]).getByLabelText(/^Course \*/).value).toBe(IDS.course2);
  });
});
