import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import GuidedForm from './GuidedForm';
import ProposalDetail from './ProposalDetail';
import {
  explainCollegeTargetGuidance,
  mapDependencyStatus,
  validatePublishedCourseMatch,
} from './dependencyModel';
import {
  readDependencyScope,
  writeDependencyScope,
} from './dependencyStorage';

const push = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
const searchParamsState = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsState.current,
  useRouter: () => ({ push, replace }),
}));
vi.mock('@/lib/studioApi', () => ({ studioApi: { catalogV2: vi.fn() } }));

const UUIDS = {
  country: '11111111-1111-4111-8111-111111111111',
  state: '22222222-2222-4222-8222-222222222222',
  degree: '33333333-3333-4333-8333-333333333333',
  stream: '44444444-4444-4444-8444-444444444444',
  discipline: '55555555-5555-4555-8555-555555555555',
  bcaCourse: '66666666-6666-4666-8666-666666666666',
  bscCourse: '77777777-7777-4777-8777-777777777777',
  baCourse: '88888888-8888-4888-8888-888888888888',
  org: '99999999-9999-4999-8999-999999999999',
  campus: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  route: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  year: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  audience: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
};

function setupBaseCollegeCatalog({
  publishedCourses = [{ public_key: UUIDS.bcaCourse, fields: { title: 'BCA Cyber Security' } }],
  pendingProposals = [],
  onPost = null,
  capabilities = { edit: true, review: false, publish: false, advanced: true },
} = {}) {
  studioApi.catalogV2.mockImplementation(async (path, body) => {
    if (body) {
      if (onPost) return onPost(path, body);
      return { id: 900, status: 'DRAFT', title: body.title, targets: body.payload?.targets || [] };
    }
    if (path.includes('capabilities')) return capabilities;
    if (path.includes('resource=entities')) {
      const params = new URLSearchParams(path);
      const kind = params.get('geography_kind') || params.get('kind');
      const key = params.get('key');
      const q = (params.get('q') || '').trim().toLowerCase();
      if (kind === 'course') {
        const filtered = publishedCourses.filter(c => {
          if (key) return c.public_key === key;
          if (q) return (c.fields?.title || '').toLowerCase().includes(q);
          return true;
        });
        return { results: filtered, count: filtered.length };
      }
      const defaults = {
        country: [{ public_key: UUIDS.country, fields: { label: 'India' } }],
        state: [{ public_key: UUIDS.state, fields: { label: 'Kerala' } }],
        degree: [{ public_key: UUIDS.degree, fields: { name: 'B.Sc' } }],
        stream: [{ public_key: UUIDS.stream, fields: { name: 'Science' } }],
        discipline: [{ public_key: UUIDS.discipline, fields: { name: 'Computer Science' } }],
        academic_year: [{ public_key: UUIDS.year, fields: { label: '2026–27' } }],
        fee_audience: [{ public_key: UUIDS.audience, fields: { label: 'General' } }],
      }[kind] || [];
      return { results: defaults, count: defaults.length };
    }
    if (path.includes('resource=locators')) return { results: [], count: 0 };
    // Proposals list endpoint
    if (path.startsWith('?')) {
      const params = new URLSearchParams(path);
      const objKey = params.get('object_key');
      if (objKey) {
        const matched = pendingProposals.filter(p =>
          (p.targets || []).some(t => t.object_key === objKey)
        );
        return { results: matched, count: matched.length, counts: {}, capabilities };
      }
      return { results: pendingProposals, count: pendingProposals.length, counts: {}, capabilities };
    }
    const proposalMatch = path.match(/^\/(\d+)$/);
    if (proposalMatch) {
      const pid = Number(proposalMatch[1]);
      const found = pendingProposals.find(p => p.id === pid);
      if (!found) {
        const err = new Error('Not found');
        err.status = 404;
        throw err;
      }
      return found;
    }
    return { results: [], count: 0 };
  });
}

async function advanceCollegeToCoursesStep() {
  await screen.findByLabelText(/Official institution name/);
  fireEvent.change(screen.getByLabelText(/Official institution name/), { target: { value: 'Malabar College' } });
  fireEvent.change(screen.getByLabelText(/Institution type/), { target: { value: 'institution' } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

  await screen.findByDisplayValue('India');
  await screen.findByRole('option', { name: 'Kerala' });
  fireEvent.change(screen.getByLabelText(/Campus name/), { target: { value: 'Kozhikode Campus' } });
  fireEvent.change(screen.getByLabelText(/Ownership/), { target: { value: 'private' } });
  fireEvent.change(screen.getByLabelText(/^State \*/), { target: { value: UUIDS.state } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

  await screen.findByLabelText(/Page URL/);
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByLabelText(/Add courses offered at this campus/);
}

function makeCollegeProposal(overrides = {}) {
  return {
    id: 500,
    title: 'Add college — Kozhikode Campus',
    status: 'DRAFT',
    origin: 'studio',
    summary_note: '',
    review_note: '',
    created_by: 'editor1',
    created_at: '2026-12-10T09:00:00Z',
    updated_at: '2026-12-10T09:00:00Z',
    payload_hash: 'h'.repeat(64),
    capabilities: { edit: true, review: false, publish: false, advanced: true },
    reference_labels: {
      [UUIDS.country]: 'India',
      [UUIDS.state]: 'Kerala',
      [UUIDS.org]: 'Malabar College',
      [UUIDS.campus]: 'Kozhikode Campus',
    },
    differences: {
      [UUIDS.org]: { legal_name: { before: null, after: 'Malabar College' } },
      [UUIDS.campus]: { display_name: { before: null, after: 'Kozhikode Campus' } },
      [UUIDS.route]: { normalized_path: { before: null, after: '/colleges/kozikode-campus' } },
    },
    payload: {
      targets: [
        {
          object_key: UUIDS.org,
          kind: 'organization',
          action: 'create',
          base_version_id: null,
          fields: {
            legal_name: 'Malabar College',
            display_name: 'Malabar College',
            normalized_name: 'malabar college',
            organization_kind: 'institution',
            country_code: 'IN',
          },
          claims: {},
        },
        {
          object_key: UUIDS.campus,
          kind: 'campus',
          action: 'create',
          base_version_id: null,
          fields: {
            organization_id: UUIDS.org,
            display_name: 'Kozhikode Campus',
            campus_code: 'kozhikode-campus',
            ownership_type: 'private',
            country_id: UUIDS.country,
            state_id: UUIDS.state,
          },
          claims: {},
        },
        {
          object_key: UUIDS.route,
          kind: 'public_route',
          action: 'create',
          base_version_id: null,
          fields: {
            site: 'main',
            normalized_path: '/colleges/kozhikode-campus',
            path_hash: 'a'.repeat(64),
            object_id: UUIDS.campus,
            route_state: 'serve',
            effective_at: '2026-12-10T09:00:00.000Z',
            canonical_group: UUIDS.campus,
            is_canonical: true,
          },
          claims: {},
        },
      ],
    },
    ...overrides,
  };
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  push.mockReset();
  replace.mockReset();
  searchParamsState.current = new URLSearchParams();
  Element.prototype.scrollIntoView = vi.fn();
  studioApi.catalogV2.mockReset();
});

describe('Dependency-aware college & course workflow', () => {
  it('1. handles a new college with a missing course via contextual drawer, preserves college details, and omits unpublished references from server payload', async () => {
    const postCalls = [];
    setupBaseCollegeCatalog({
      onPost: (_path, body) => {
        postCalls.push(body);
        const courseTarget = body.payload?.targets?.find(t => t.kind === 'course');
        if (courseTarget) {
          return {
            id: 301,
            title: body.title,
            status: 'DRAFT',
            targets: [{ kind: 'course', action: 'create', object_key: courseTarget.object_key, label: courseTarget.fields.title }],
          };
        }
        return {
          id: 500,
          title: body.title,
          status: 'DRAFT',
          targets: body.payload?.targets || [],
        };
      },
    });

    render(
      <StudioUserContext.Provider value="editor1">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await advanceCollegeToCoursesStep();
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    // Search for missing course
    const searchBox = screen.getByLabelText(/Find course/i);
    fireEvent.change(searchBox, { target: { value: 'B.Sc Computer Science' } });
    await screen.findByText(/No published course matched/i);

    // Pre-fill offering mode before realizing course is missing
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'full_time' } });

    // Open contextual drawer
    fireEvent.click(screen.getByRole('button', { name: /Create .*B\.Sc Computer Science/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText(/Course title/i).value).toBe('B.Sc Computer Science');

    await within(dialog).findByRole('option', { name: 'B.Sc' });
    fireEvent.change(within(dialog).getByLabelText(/^Degree \*/), { target: { value: UUIDS.degree } });
    fireEvent.change(within(dialog).getByLabelText(/^Discipline \*/), { target: { value: UUIDS.discipline } });

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save course draft' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // Course draft was created ONLY as a draft (no auto-submit/approve/publish calls)
    expect(postCalls).toHaveLength(1);
    expect(postCalls[0].operation).toBe('create');

    // Dependency summary appears with college details + pending course + locally prepared offering + proposal link
    await screen.findByLabelText(/College setup dependency summary/i);
    expect(screen.getByText('Kozhikode Campus')).toBeTruthy();
    expect(screen.getByText('B.Sc Computer Science')).toBeTruthy();
    expect(screen.getAllByText(/Course proposal #301/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/B\.Sc Computer Science: Status: Draft/i)).toBeTruthy();
    expect(screen.getByLabelText(/Offering details: Prepared locally/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: /View proposal/i }).getAttribute('href')).toBe('/studio/catalog-v2/301');

    // Proceed to save college draft without invalid course references
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText(/Attach supporting documents/i);
    fireEvent.click(screen.getByRole('button', { name: 'Review draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/studio/catalog-v2/500'));
    expect(postCalls).toHaveLength(2);
    const collegePayload = postCalls[1].payload;
    // Must not inject unsupported properties or fake course_id references
    expect(Object.keys(collegePayload)).toEqual(['targets']);
    expect(collegePayload.targets.some(t => t.kind === 'offering')).toBe(false);
    expect(collegePayload.targets.map(t => t.kind)).toEqual(['organization', 'campus', 'public_route']);

    // Local dependency scope migrated to proposal:500
    const persisted = readDependencyScope('editor1', 'proposal:500');
    expect(persisted.dependencies).toHaveLength(1);
    expect(persisted.dependencies[0].courseProposalId).toBe(301);
    expect(persisted.dependencies[0].preparedOffering).toMatchObject({ mode_code: 'full_time' });
  });

  it('2 & 3. picks up a course created in a separate tab when returning to the original college and tracks it', async () => {
    let pendingList = [];
    setupBaseCollegeCatalog({
      pendingProposals: pendingList,
    });
    // Override implementation to read dynamic pendingList
    studioApi.catalogV2.mockImplementation(async (path, body) => {
      if (body) return { id: 500 };
      if (path.includes('capabilities')) return { edit: true };
      if (path.includes('resource=entities')) {
        const params = new URLSearchParams(path);
        const kind = params.get('geography_kind') || params.get('kind');
        if (kind === 'course') return { results: [{ public_key: UUIDS.bcaCourse, fields: { title: 'BCA Cyber Security' } }], count: 1 };
        if (kind === 'country') return { results: [{ public_key: UUIDS.country, fields: { label: 'India' } }], count: 1 };
        if (kind === 'state') return { results: [{ public_key: UUIDS.state, fields: { label: 'Kerala' } }], count: 1 };
        return { results: [], count: 0 };
      }
      if (path.startsWith('?')) return { results: pendingList, count: pendingList.length, counts: {}, capabilities: { edit: true } };
      return { results: [], count: 0 };
    });

    render(
      <StudioUserContext.Provider value="editor1">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await advanceCollegeToCoursesStep();
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    // Simulate editor saving B.Sc Computer Science in a separate tab and returning focus
    pendingList = [
      {
        id: 302,
        title: 'Add course — B.Sc Computer Science',
        status: 'DRAFT',
        targets: [{ kind: 'course', action: 'create', object_key: UUIDS.bscCourse, label: 'B.Sc Computer Science' }],
      },
    ];
    fireEvent(window, new Event('focus'));

    await screen.findByText(/Pending course proposals \(1\)/i);
    expect(screen.getByText('B.Sc Computer Science')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Track dependency' }));
    await screen.findByText(/Course proposal #302/i);
    expect(screen.getByLabelText(/B\.Sc Computer Science: Status: Draft/i)).toBeTruthy();
  });

  it('4 & 5. preserves pending information across refresh and transitions from awaiting approval to published and ready to link', async () => {
    const courseObjectKey = UUIDS.bscCourse;
    writeDependencyScope('editor1', 'proposal:500', [
      {
        localId: 'dep-bsc',
        courseProposalId: 301,
        courseObjectKey,
        courseTitle: 'B.Sc Computer Science',
        lastKnownStatus: 'IN_REVIEW',
        preparedOffering: { mode_code: 'full_time', delivery_variant_code: 'main', offering_status: 'active', duration_months: '36' },
        preparedFees: {
          schedule: {
            currency: 'INR',
            tariff_code: 'standard',
            study_year_scope: 'year-1',
            academic_year_id: UUIDS.year,
            cohort_year_id: UUIDS.year,
            fee_audience_id: UUIDS.audience,
            effective_from: '2026-06-01',
          },
          rows: [{ component_code: 'tuition', variant_code: 'main', billing_unit: 'year', status: 'known', amount: '45000', required_flag: 'true', refundable_flag: 'false' }],
        },
      },
    ], { collegeTitle: 'Kozhikode Campus', proposalId: 500, campusKey: UUIDS.campus });

    let courseServerState = {
      id: 301,
      title: 'Add course — B.Sc Computer Science',
      status: 'APPROVED',
      review_note: '',
      payload: { targets: [{ object_key: courseObjectKey, kind: 'course', action: 'create', fields: { title: 'B.Sc Computer Science' } }] },
    };
    let coursePublished = false;

    // Existing-institution college draft (campus + route = 2 targets), leaving room for 1 offering + 1 fee schedule + 1 fee component (= 5 targets)
    const existingOrgCampusOnly = makeCollegeProposal({
      reference_labels: {
        [UUIDS.country]: 'India',
        [UUIDS.state]: 'Kerala',
        [UUIDS.org]: 'Malabar Trust',
        [UUIDS.campus]: 'Kozhikode Campus',
      },
      payload: {
        targets: makeCollegeProposal().payload.targets.slice(1),
      },
    });
    const collegeProposal = existingOrgCampusOnly;
    studioApi.catalogV2.mockImplementation(async (path, body) => {
      if (body) return { id: 500 };
      if (path === '/500') return collegeProposal;
      if (path === '/301') return courseServerState;
      if (path.includes('resource=entities')) {
        const params = new URLSearchParams(path);
        const kind = params.get('geography_kind') || params.get('kind');
        if (kind === 'course') {
          if (!coursePublished) return { results: [], count: 0 };
          return { results: [{ public_key: courseObjectKey, fields: { title: 'B.Sc Computer Science' }, action: 'create' }], count: 1 };
        }
        if (kind === 'country') return { results: [{ public_key: UUIDS.country, fields: { label: 'India' } }], count: 1 };
        if (kind === 'state') return { results: [{ public_key: UUIDS.state, fields: { label: 'Kerala' } }], count: 1 };
        if (kind === 'academic_year') return { results: [{ public_key: UUIDS.year, fields: { label: '2026–27' } }], count: 1 };
        if (kind === 'fee_audience') return { results: [{ public_key: UUIDS.audience, fields: { label: 'General' } }], count: 1 };
        return { results: [], count: 0 };
      }
      return { results: [], count: 0 };
    });

    // Simulate reload / revisit of Proposal #500
    const firstRender = render(
      <StudioUserContext.Provider value="editor1">
        <ProposalDetail id="500" />
      </StudioUserContext.Provider>
    );
    await screen.findByText('B.Sc Computer Science');
    expect(screen.getByLabelText(/Offering details: Prepared locally/i)).toBeTruthy();
    expect(screen.getByLabelText(/Fee information: Prepared locally/i)).toBeTruthy();
    firstRender.unmount();

    // Re-mount after simulated browser refresh
    render(
      <StudioUserContext.Provider value="editor1">
        <ProposalDetail id="500" />
      </StudioUserContext.Provider>
    );
    await screen.findByText('B.Sc Computer Science');

    // Step A: Approved but awaiting publication -> still NOT linkable
    fireEvent.click(screen.getByRole('button', { name: 'Refresh availability' }));
    await screen.findByText('Approved · awaiting publication');
    expect(screen.queryByRole('button', { name: /Resume pending work/i })).toBeNull();

    // Step B: Published -> verified in entities -> becomes Available & resumable
    coursePublished = true;
    courseServerState = { ...courseServerState, status: 'PUBLISHED' };
    fireEvent.click(screen.getByRole('button', { name: 'Refresh availability' }));
    await screen.findByLabelText(/B\.Sc Computer Science: Status: Available to link/i);

    const resumeBtn = screen.getByRole('button', { name: /Resume pending work/i });
    fireEvent.click(resumeBtn);

    // Opens draft editor with published course linked and offering/fee info restored
    await screen.findByRole('button', { name: /Courses & fees/i });
    fireEvent.click(screen.getByRole('button', { name: /Courses & fees/i }));
    await screen.findByRole('option', { name: 'B.Sc Computer Science' });
    expect(screen.getByLabelText(/^Course \*/).value).toBe(courseObjectKey);
    expect(screen.getByLabelText(/Study mode/).value).toBe('full_time');
    expect(screen.getByLabelText(/Duration in months/).value).toBe('36');
    expect(screen.getByLabelText(/^Amount \*/).value).toBe('₹45,000');
  });

  it('6 & 7. handles returned/rejected prerequisites and tracks multiple pending courses independently', async () => {
    writeDependencyScope('editor1', 'proposal:500', [
      {
        localId: 'dep-1',
        courseProposalId: 301,
        courseObjectKey: UUIDS.bscCourse,
        courseTitle: 'B.Sc Computer Science',
        lastKnownStatus: 'IN_REVIEW',
      },
      {
        localId: 'dep-2',
        courseProposalId: 302,
        courseObjectKey: UUIDS.baCourse,
        courseTitle: 'B.A. Economics',
        lastKnownStatus: 'IN_REVIEW',
      },
    ], { collegeTitle: 'Kozhikode Campus', proposalId: 500 });

    // Existing-institution college draft (campus + route = 2 targets), leaving room for 1 offering + 1 fee schedule + 1 fee component (= 5 targets)
    const existingOrgCampusOnly = makeCollegeProposal({
      reference_labels: {
        [UUIDS.country]: 'India',
        [UUIDS.state]: 'Kerala',
        [UUIDS.org]: 'Malabar Trust',
        [UUIDS.campus]: 'Kozhikode Campus',
      },
      payload: {
        targets: makeCollegeProposal().payload.targets.slice(1),
      },
    });
    const collegeProposal = existingOrgCampusOnly;
    studioApi.catalogV2.mockImplementation(async (path) => {
      if (path === '/500') return collegeProposal;
      if (path === '/301') {
        return {
          id: 301,
          title: 'Add course — B.Sc Computer Science',
          status: 'CHANGES_REQUESTED',
          review_note: 'Attach official syllabus PDF.',
          payload: { targets: [{ object_key: UUIDS.bscCourse, kind: 'course', fields: { title: 'B.Sc Computer Science' } }] },
        };
      }
      if (path === '/302') {
        return {
          id: 302,
          title: 'Add course — B.A. Economics',
          status: 'REJECTED',
          review_note: 'Duplicate of existing BA Economics.',
          payload: { targets: [{ object_key: UUIDS.baCourse, kind: 'course', fields: { title: 'B.A. Economics' } }] },
        };
      }
      return { results: [], count: 0 };
    });

    render(
      <StudioUserContext.Provider value="editor1">
        <ProposalDetail id="500" />
      </StudioUserContext.Provider>
    );

    await screen.findByText('B.Sc Computer Science');
    expect(screen.getByText('B.A. Economics')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh availability' }));

    await screen.findByText('Returned');
    expect(screen.getByText('Rejected')).toBeTruthy();
    expect(screen.getByText(/Attach official syllabus PDF\./)).toBeTruthy();
    expect(screen.getByText(/Duplicate of existing BA Economics\./)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Resolve issue' })).toHaveLength(2);
  });

  it('8. enforces user-scoped local storage isolation and respects 403 permission restrictions', async () => {
    // editorA prepared a local dependency on proposal 500
    writeDependencyScope('editorA', 'proposal:500', [
      {
        localId: 'dep-secret',
        courseProposalId: 701,
        courseObjectKey: UUIDS.bscCourse,
        courseTitle: 'Private Course Prep',
        lastKnownStatus: 'DRAFT',
      },
    ]);

    // editorB must NOT see editorA's local prep
    expect(readDependencyScope('editorB', 'proposal:500').dependencies).toEqual([]);

    // Now test 403 when refreshing an inaccessible proposal
    writeDependencyScope('editorB', 'proposal:500', [
      {
        localId: 'dep-restricted',
        courseProposalId: 702,
        courseObjectKey: UUIDS.baCourse,
        courseTitle: 'Restricted Course',
        lastKnownStatus: 'IN_REVIEW',
      },
    ]);

    const collegeProposal = makeCollegeProposal({
      capabilities: { edit: false, review: false, publish: false, advanced: false },
    });
    studioApi.catalogV2.mockImplementation(async (path) => {
      if (path === '/500') return collegeProposal;
      if (path === '/702') {
        const err = new Error('Forbidden');
        err.status = 403;
        throw err;
      }
      return { results: [], count: 0 };
    });

    render(
      <StudioUserContext.Provider value="editorB">
        <ProposalDetail id="500" />
      </StudioUserContext.Provider>
    );

    await screen.findByText('Restricted Course');
    expect(screen.queryByText('Private Course Prep')).toBeNull();
    expect(screen.queryByRole('button', { name: '+ Create missing course' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh availability' }));
    await screen.findByText('Access restricted');
    expect(screen.getByText(/You do not have permission to view this course proposal/i)).toBeTruthy();
  });

  it('9 & 10. recovers cleanly from network failure during course creation and prevents duplicate proposals on retry', async () => {
    let postAttempts = 0;
    let createdDraft = null;
    setupBaseCollegeCatalog({
      onPost: (_path, body) => {
        postAttempts += 1;
        const courseTarget = body.payload?.targets?.find(t => t.kind === 'course');
        // Simulate server committing the draft on attempt 1, while response fails on the wire
        createdDraft = {
          id: 410,
          title: body.title,
          status: 'DRAFT',
          targets: [{ kind: 'course', action: 'create', object_key: courseTarget.object_key, label: courseTarget.fields.title }],
        };
        throw new TypeError('Failed to fetch');
      },
    });

    // Override GET ?object_key=... to return createdDraft once committed
    const baseImpl = studioApi.catalogV2.getMockImplementation();
    studioApi.catalogV2.mockImplementation(async (path, body) => {
      if (!body && path.includes('object_key=') && createdDraft) {
        return { results: [createdDraft], count: 1 };
      }
      return baseImpl(path, body);
    });

    render(
      <StudioUserContext.Provider value="editor1">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await advanceCollegeToCoursesStep();
    fireEvent.click(screen.getByLabelText(/Add courses offered at this campus/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });

    fireEvent.click(screen.getByRole('button', { name: 'Create missing course' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Course title/i), { target: { value: 'B.Sc AI & ML' } });
    fireEvent.change(within(dialog).getByLabelText(/^Degree \*/), { target: { value: UUIDS.degree } });
    fireEvent.change(within(dialog).getByLabelText(/^Discipline \*/), { target: { value: UUIDS.discipline } });

    // First attempt -> network failure
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save course draft' }));
    await within(dialog).findByText('Connection problem');
    // Inputs remain preserved
    expect(within(dialog).getByLabelText(/Course title/i).value).toBe('B.Sc AI & ML');

    // Retry -> recovers already-created proposal #410 without issuing a duplicate POST create!
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(postAttempts).toBe(1);
    expect(screen.getAllByText(/Course proposal #410/).length).toBeGreaterThan(0);
  });

  it('maps all required backend statuses and validates target guidance & entity matching', () => {
    const statuses = [
      ['DRAFT', 'neutral', 'Draft'],
      ['SUBMITTED', 'amber', 'Submitted'],
      ['IN_REVIEW', 'amber', 'Under review'],
      ['APPROVED', 'amber', 'Approved · awaiting publication'],
      ['CHANGES_REQUESTED', 'red', 'Returned'],
      ['REJECTED', 'red', 'Rejected'],
      ['CONFLICT', 'red', 'Conflict'],
      ['WITHDRAWN', 'red', 'Withdrawn'],
      ['SUPERSEDED', 'neutral', 'Superseded'],
      ['MISSING', 'red', 'Missing proposal'],
      ['INACCESSIBLE', 'red', 'Access restricted'],
    ];
    for (const [status, tone, text] of statuses) {
      const mapped = mapDependencyStatus({ lastKnownStatus: status });
      expect(mapped.tone).toBe(tone);
      expect(mapped.badgeText).toBe(text);
    }

    const published = mapDependencyStatus({
      lastKnownStatus: 'PUBLISHED',
      publishedCourseKey: UUIDS.bscCourse,
      verifiedActive: true,
    });
    expect(published.tone).toBe('green');
    expect(published.canLink).toBe(true);

    // Rejects mismatched or withdrawn published entity
    expect(validatePublishedCourseMatch({ courseObjectKey: UUIDS.bscCourse }, { public_key: UUIDS.baCourse }).valid).toBe(false);
    expect(validatePublishedCourseMatch({ courseObjectKey: UUIDS.bscCourse }, { public_key: UUIDS.bscCourse, action: 'withdraw' }).valid).toBe(false);

    // Actionable plain-language guidance for 5-target limit
    const guidance = explainCollegeTargetGuidance({ existingOrg: false, includeAffiliation: false, hasSlug: true });
    expect(guidance.maxCoursesWithoutFees).toBe(50);
    expect(guidance.capacitySummary).toMatch(/up to 50 courses/i);
    expect(guidance.capacitySummary).not.toMatch(/catalogobject|target budget/i);
  });
});
