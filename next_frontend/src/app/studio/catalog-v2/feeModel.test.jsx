import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  buildFeeTargetsFromRows,
  calculateFeeTargetPlan,
  computeFeeSummary,
  createEmptyFeeComponent,
  detectDuplicateFeeComponents,
  groupFeeComponentsIntoSchedules,
  partitionRowsForTargetBudget,
} from './feeModel';
import FeeBreakdownEditor, {
  FeeBreakdownTableReview,
  readFeeFollowupQueue,
} from './FeeBreakdownEditor';
import {
  assembleWithEvidence,
  detectProposalWorkflow,
  hydrateProposalState,
} from './proposalHydration';
import GuidedForm, { ProposalEditor } from './GuidedForm';
import { StudioUserContext } from '../StudioShell';
import { studioApi } from '@/lib/studioApi';

const push = vi.fn();
const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/studioApi', () => ({
  studioApi: {
    catalogV2: vi.fn(),
  },
}));

const UUIDS = {
  offering: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  year: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  audience: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
  schedule1: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
  tuition: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  hostel: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
  locator1: 42,
};

function setupDefaultApi() {
  studioApi.catalogV2.mockImplementation(async (path, body) => {
    if (body) {
      return { id: '99999999-9999-9999-9999-999999999999', status: 'DRAFT', ...body };
    }
    if (path.includes('capabilities')) return { edit: true };
    const params = new URLSearchParams(path.replace(/^\?/, ''));
    const kind = params.get('kind');
    if (kind === 'offering') {
      return { results: [{ public_key: UUIDS.offering, fields: { official_title: 'BSc Computer Science · Main' } }] };
    }
    if (kind === 'academic_year') {
      return { results: [{ public_key: UUIDS.year, fields: { code: '2026-27', start_year: 2026 } }] };
    }
    if (kind === 'fee_audience') {
      return { results: [{ public_key: UUIDS.audience, fields: { label: 'General Merit' } }] };
    }
    if (kind === 'fee_schedule') {
      return {
        results: [{
          public_key: UUIDS.schedule1,
          label: '2026-27 · General Merit · INR',
          reference_labels: {
            offering_id: 'BSc Computer Science · Main',
            academic_year_id: '2026-27',
            fee_audience_id: 'General Merit',
          },
          fields: {
            offering_id: UUIDS.offering,
            academic_year_id: UUIDS.year,
            cohort_year_id: UUIDS.year,
            fee_audience_id: UUIDS.audience,
            study_year_scope: 'year-1',
            tariff_code: 'standard',
            currency: 'INR',
            effective_from: '2026-06-01',
          },
        }],
      };
    }
    return { results: [] };
  });
}

function setViewportWidth(width) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: query.includes('768px') ? width >= 768 : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
}

beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
  sessionStorage.clear();
  setViewportWidth(1280);
  setupDefaultApi();
});

describe('feeModel grouping, target budgeting, duplicates, and financial summary', () => {
  const baseScheduleInputs = {
    offering_id: UUIDS.offering,
    academic_year_id: UUIDS.year,
    cohort_year_id: UUIDS.year,
    fee_audience_id: UUIDS.audience,
    study_year_scope: 'year-1',
    tariff_code: 'standard',
    currency: 'INR',
    effective_from: '2026-06-01',
  };

  it('groups Annual tuition (₹45,000) and Annual hostel (₹24,000) on ONE schedule (3 targets)', () => {
    const rows = [
      createEmptyFeeComponent({ id: 'r1', component_code: 'tuition', amount: '45000', billing_unit: 'year', required_flag: 'true', refundable_flag: 'false' }),
      createEmptyFeeComponent({ id: 'r2', component_code: 'hostel', amount: '24000', billing_unit: 'year', required_flag: 'false', refundable_flag: 'false' }),
    ];
    const buckets = groupFeeComponentsIntoSchedules(rows, 'standard');
    expect(buckets).toHaveLength(1);
    expect(buckets[0].rows).toHaveLength(2);

    const targets = buildFeeTargetsFromRows({
      rows,
      scheduleInputs: baseScheduleInputs,
      keysRef: { current: {} },
    });
    expect(targets).toHaveLength(3);
    expect(targets[0].kind).toBe('fee_schedule');
    expect(targets[1].fields.schedule_id).toBe(targets[0].object_key);
    expect(targets[2].fields.schedule_id).toBe(targets[0].object_key);
    expect(detectDuplicateFeeComponents(rows, baseScheduleInputs)).toEqual([]);

    const summary = computeFeeSummary(rows, 'INR');
    expect(summary.annualMandatory.total).toBe(45000);
    expect(summary.firstYearMandatory).toBe(45000);
    expect(summary.optionalBreakdown).toHaveLength(1);
    expect(summary.optionalBreakdown[0].amount).toBe(24000);
    expect(summary.firstYearWithOptional).toBe(69000);
  });

  it('combines annual tuition, annual exam, one-time admission, and refundable caution deposit cleanly', () => {
    const rows = [
      createEmptyFeeComponent({ id: 't', component_code: 'tuition', amount: '45000', billing_unit: 'year', required_flag: 'true', refundable_flag: 'false' }),
      createEmptyFeeComponent({ id: 'e', component_code: 'exam', amount: '1500', billing_unit: 'year', required_flag: 'true', refundable_flag: 'false' }),
      createEmptyFeeComponent({ id: 'a', component_code: 'admission', amount: '2500', billing_unit: 'one_time', required_flag: 'true', refundable_flag: 'false' }),
      createEmptyFeeComponent({ id: 'd', component_code: 'deposit', amount: '5000', billing_unit: 'one_time', required_flag: 'true', refundable_flag: 'true' }),
      createEmptyFeeComponent({ id: 'h', component_code: 'hostel', amount: '24000', billing_unit: 'year', required_flag: 'false', refundable_flag: 'false' }),
    ];
    expect(groupFeeComponentsIntoSchedules(rows, 'standard')).toHaveLength(1);

    const summary = computeFeeSummary(rows, 'INR');
    expect(summary.annualMandatory.total).toBe(46500);
    expect(summary.oneTimeMandatory.total).toBe(2500);
    expect(summary.refundableDeposits.total).toBe(5000);
    expect(summary.firstYearMandatory).toBe(49000);
    expect(summary.firstYearWithOptional).toBe(73000);
  });

  it('handles monthly transport, semester known vs unknown billing periods, unknown tuition, and confirmed zero tuition', () => {
    const monthlyTransport = createEmptyFeeComponent({
      id: 'm1', component_code: 'transport', amount: '1500', billing_unit: 'month', cadence_count: '12', required_flag: 'false', refundable_flag: 'false',
    });
    const semWithPeriods = createEmptyFeeComponent({
      id: 's1', component_code: 'tuition', amount: '22000', billing_unit: 'semester', cadence_count: '2', required_flag: 'true', refundable_flag: 'false',
    });
    const summaryKnown = computeFeeSummary([semWithPeriods, monthlyTransport], 'INR');
    expect(summaryKnown.annualMandatory.total).toBe(44000);
    expect(summaryKnown.annualMandatory.complete).toBe(true);
    expect(summaryKnown.optionalBreakdown[0].amount).toBe(18000);
    expect(summaryKnown.firstYearWithOptional).toBe(62000);

    const semWithoutPeriods = createEmptyFeeComponent({
      id: 's2', component_code: 'tuition', amount: '22000', billing_unit: 'semester', cadence_count: '', required_flag: 'true', refundable_flag: 'false',
    });
    const summaryMissingPeriod = computeFeeSummary([semWithoutPeriods], 'INR');
    expect(summaryMissingPeriod.missingPeriodItems).toHaveLength(1);
    expect(summaryMissingPeriod.firstYearMandatory).toBeNull();

    const unknownTuition = createEmptyFeeComponent({
      id: 'u1', component_code: 'tuition', status: 'unknown', amount: '', billing_unit: 'year', required_flag: 'true',
    });
    const summaryUnknown = computeFeeSummary([unknownTuition], 'INR');
    expect(summaryUnknown.unknownItems).toHaveLength(1);
    expect(summaryUnknown.firstYearMandatory).toBeNull();

    const zeroTuition = createEmptyFeeComponent({
      id: 'z1', component_code: 'tuition', status: 'confirmed_zero', amount: '0.00', billing_unit: 'year', required_flag: 'true',
    });
    const summaryZero = computeFeeSummary([zeroTuition], 'INR');
    expect(summaryZero.unknownItems).toHaveLength(0);
    expect(summaryZero.firstYearMandatory).toBe(0);
  });

  it('prevents double-counting annual and full-program tuition by separating schedules and totals', () => {
    const rows = [
      createEmptyFeeComponent({ id: 'y1', component_code: 'tuition', amount: '45000', billing_unit: 'year', required_flag: 'true', refundable_flag: 'false' }),
      createEmptyFeeComponent({ id: 'f1', component_code: 'tuition', amount: '180000', billing_unit: 'full_program', required_flag: 'true', refundable_flag: 'false' }),
    ];
    const buckets = groupFeeComponentsIntoSchedules(rows, 'standard');
    expect(buckets).toHaveLength(2);
    expect(buckets[0].tariffCode).toBe('standard');
    expect(buckets[1].tariffCode).toBe('standard-full_program');

    const summary = computeFeeSummary(rows, 'INR');
    expect(summary.hasFullProgramAndRecurring).toBe(true);
    expect(summary.annualMandatory.total).toBe(45000);
    expect(summary.fullProgramMandatory.total).toBe(180000);
    expect(summary.firstYearMandatory).toBe(45000);
  });

  it('detects duplicate (component_code, variant_code, billing_unit) within a schedule', () => {
    const rows = [
      createEmptyFeeComponent({ id: 'r1', component_code: 'tuition', variant_code: 'main', billing_unit: 'one_time', required_flag: 'false' }),
      createEmptyFeeComponent({ id: 'r2', component_code: 'tuition', variant_code: 'main', billing_unit: 'one_time', required_flag: 'false' }),
    ];
    const dups = detectDuplicateFeeComponents(rows, baseScheduleInputs);
    expect(dups).toHaveLength(1);
    expect(dups[0].rowId).toBe('r2');

    // Different variant_code makes it valid
    rows[1].variant_code = 'nri';
    expect(detectDuplicateFeeComponents(rows, baseScheduleInputs)).toEqual([]);
  });

  it('calculates 5-target budget accurately and partitions excess rows without discarding any', () => {
    const rows = ['tuition', 'hostel', 'admission', 'exam', 'lab'].map((code, idx) =>
      createEmptyFeeComponent({ id: `r${idx}`, component_code: code, amount: String(1000 * (idx + 1)), billing_unit: 'year', required_flag: code !== 'hostel' ? 'true' : 'false' })
    );
    const plan = calculateFeeTargetPlan({ rows, scheduleInputs: baseScheduleInputs, nonFeeTargetCount: 0, maxTargets: 5 });
    expect(plan.exceedsLimit).toBe(true);
    expect(plan.totalTargets).toBe(6);

    const { included, deferred } = partitionRowsForTargetBudget({
      rows, scheduleInputs: baseScheduleInputs, nonFeeTargetCount: 0, maxTargets: 5,
    });
    expect(included).toHaveLength(4); // 1 schedule + 4 components = 5
    expect(deferred).toHaveLength(1);

    // When attaching to an existing published schedule_id, 5 components fit in 1 proposal!
    const existingPlan = calculateFeeTargetPlan({
      rows, scheduleInputs: baseScheduleInputs, existingScheduleId: UUIDS.schedule1, nonFeeTargetCount: 0, maxTargets: 5,
    });
    expect(existingPlan.exceedsLimit).toBe(false);
    expect(existingPlan.totalTargets).toBe(5);
  });
});

describe('Multi-component fee draft hydration, editing, and evidence preservation', () => {
  it('hydrates a multi-component single-schedule fees proposal, edits only one row, and preserves IDs & claims on unchanged rows', async () => {
    const proposal = {
      id: 'prop-123',
      status: 'DRAFT',
      title: 'Fees — BSc Computer Science',
      summary_note: 'Official fee card 2026',
      reference_labels: {
        [UUIDS.offering]: 'BSc Computer Science · Main',
        [UUIDS.year]: '2026-27',
        [UUIDS.audience]: 'General Merit',
      },
      payload: {
        targets: [
          {
            object_key: UUIDS.schedule1,
            kind: 'fee_schedule',
            action: 'create',
            base_version_id: null,
            fields: {
              offering_id: UUIDS.offering,
              academic_year_id: UUIDS.year,
              cohort_year_id: UUIDS.year,
              fee_audience_id: UUIDS.audience,
              study_year_scope: 'year-1',
              tariff_code: 'standard',
              currency: 'INR',
              effective_from: '2026-06-01',
            },
            claims: {
              offering_id: { status: 'reviewed', links: [{ locator_id: UUIDS.locator1, role: 'primary' }] },
            },
          },
          {
            object_key: UUIDS.tuition,
            kind: 'fee_component',
            action: 'create',
            base_version_id: null,
            fields: {
              schedule_id: UUIDS.schedule1,
              component_code: 'tuition',
              variant_code: 'main',
              billing_unit: 'year',
              status: 'known',
              amount: '45000.00',
              required_flag: true,
              refundable_flag: false,
            },
            claims: {
              amount: { status: 'reviewed', links: [{ locator_id: UUIDS.locator1, role: 'primary' }] },
            },
          },
          {
            object_key: UUIDS.hostel,
            kind: 'fee_component',
            action: 'create',
            base_version_id: null,
            fields: {
              schedule_id: UUIDS.schedule1,
              component_code: 'hostel',
              variant_code: 'main',
              billing_unit: 'year',
              status: 'known',
              amount: '24000.00',
              required_flag: false,
              refundable_flag: false,
            },
            claims: {
              amount: { status: 'reviewed', links: [{ locator_id: UUIDS.locator1, role: 'primary' }] },
            },
          },
        ],
      },
    };

    const detection = detectProposalWorkflow(proposal);
    expect(detection.supported).toBe(true);
    expect(detection.workflow).toBe('fees');

    const hydrated = hydrateProposalState(proposal);
    expect(hydrated.feeComponents).toHaveLength(2);
    expect(hydrated.feeComponents[0]._objectKey).toBe(UUIDS.tuition);
    expect(hydrated.feeComponents[1]._objectKey).toBe(UUIDS.hostel);

    const onSave = vi.fn().mockResolvedValue(proposal);
    render(
      <StudioUserContext.Provider value="editor1">
        <ProposalEditor proposal={proposal} onSave={onSave} onCancel={vi.fn()} />
      </StudioUserContext.Provider>
    );

    // Jump straight to Charges step (existing draft unlocks previously completed steps)
    fireEvent.click(screen.getByRole('button', { name: /Charges/i }));
    await screen.findByText(/Live fee summary/i);
    expect(screen.getByText(/Annual mandatory fees/i)).toBeTruthy();

    // Update ONLY hostel amount (2nd row) from 24000 to 26000
    const amountInputs = screen.getAllByLabelText(/^Amount \*/);
    expect(amountInputs).toHaveLength(2);
    fireEvent.change(amountInputs[1], { target: { value: '26000' } });

    fireEvent.click(screen.getByRole('button', { name: /Save draft changes/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));

    const savedTargets = onSave.mock.calls[0][0].payload.targets;
    expect(savedTargets.map(t => t.object_key)).toEqual([UUIDS.schedule1, UUIDS.tuition, UUIDS.hostel]);
    // Unchanged schedule and tuition preserve reviewed claims
    expect(savedTargets[0].claims.offering_id.links[0].locator_id).toBe(UUIDS.locator1);
    expect(savedTargets[1].claims.amount.links[0].locator_id).toBe(UUIDS.locator1);
    // Modified hostel amount drops invalidated baseline claim while updating amount
    expect(savedTargets[2].fields.amount).toBe('26000');
    expect(savedTargets[2].claims.amount).toBeUndefined();

    // Direct assembleWithEvidence check without changes preserves all claims
    const unchanged = await assembleWithEvidence({
      workflow: hydrated.workflow,
      kind: hydrated.kind,
      record: hydrated.record,
      existingOrg: hydrated.existingOrg,
      includeAffiliation: hydrated.includeAffiliation,
      includeOffering: hydrated.includeOffering,
      includeCampusFee: hydrated.includeCampusFee,
      includeSecondBasis: hydrated.includeSecondBasis,
      values: hydrated.values,
      extras: hydrated.extras,
      keys: { current: hydrated.keys },
      time: hydrated.time,
      preservedTargetMeta: hydrated.preservedTargetMeta,
      feeComponents: hydrated.feeComponents,
      existingSchedules: hydrated.existingSchedules,
      existingScheduleId: hydrated.existingScheduleId,
    }, hydrated.locators, hydrated.baselineClaims, hydrated.baselineFieldsByKey);
    expect(unchanged.targets[2].claims.amount.links[0].locator_id).toBe(UUIDS.locator1);
  });

  it('creates an Annual Tuition + Annual Hostel fees draft via GuidedForm without schedule conflict errors', async () => {
    render(
      <StudioUserContext.Provider value="editor1">
        <GuidedForm workflow="fees" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('option', { name: 'BSc Computer Science · Main' });
    fireEvent.change(screen.getByLabelText(/Course at this campus/), { target: { value: UUIDS.offering } });
    fireEvent.change(screen.getByLabelText(/Academic year/), { target: { value: UUIDS.year } });
    fireEvent.change(screen.getByLabelText(/Admission category/), { target: { value: UUIDS.audience } });
    fireEvent.change(screen.getByLabelText(/Year of study/), { target: { value: 'year-1' } });
    fireEvent.change(screen.getByLabelText(/Valid from/), { target: { value: '2026-06-01' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    await screen.findByLabelText(/Fee type/);
    // Row 1: Annual Tuition ₹45,000
    fireEvent.change(screen.getByLabelText(/^Amount \*/), { target: { value: '45000' } });

    // Add Row 2: Annual Hostel ₹24,000
    fireEvent.click(screen.getByRole('button', { name: /Add fee component/i }));
    const types = screen.getAllByLabelText(/Fee type/);
    expect(types).toHaveLength(2);
    fireEvent.change(types[1], { target: { value: 'hostel' } });
    const freqs = screen.getAllByLabelText(/Payment frequency/);
    fireEvent.change(freqs[1], { target: { value: 'year' } });
    const amounts = screen.getAllByLabelText(/^Amount \*/);
    fireEvent.change(amounts[1], { target: { value: '24000' } });

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    await screen.findByText(/Supporting documents and verification/i);
    fireEvent.click(screen.getByRole('button', { name: /Review draft/i }));

    await screen.findByRole('heading', { name: 'Fee breakdown' });
    fireEvent.click(screen.getByRole('button', { name: /Save draft/i }));

    await waitFor(() => expect(replace).toHaveBeenCalled());
    const postCall = studioApi.catalogV2.mock.calls.find(([, body]) => body?.operation === 'create');
    expect(postCall[1].payload.targets).toHaveLength(3);
    expect(postCall[1].payload.targets.filter(t => t.kind === 'fee_schedule')).toHaveLength(1);
    expect(postCall[1].payload.targets.filter(t => t.kind === 'fee_component')).toHaveLength(2);
  });

  it('queues overflow charges when saving Batch 1 under the 5-target limit', async () => {
    render(
      <StudioUserContext.Provider value="editor1">
        <GuidedForm workflow="fees" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('option', { name: 'BSc Computer Science · Main' });
    fireEvent.change(screen.getByLabelText(/Course at this campus/), { target: { value: UUIDS.offering } });
    fireEvent.change(screen.getByLabelText(/Academic year/), { target: { value: UUIDS.year } });
    fireEvent.change(screen.getByLabelText(/Admission category/), { target: { value: UUIDS.audience } });
    fireEvent.change(screen.getByLabelText(/Year of study/), { target: { value: 'year-1' } });
    fireEvent.change(screen.getByLabelText(/Valid from/), { target: { value: '2026-06-01' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    await screen.findByLabelText(/Fee type/);
    // Add 4 more items -> 5 total components + 1 schedule = 6 targets (>5)
    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /Add fee component/i }));
    }
    const amounts = screen.getAllByLabelText(/^Amount \*/);
    expect(amounts).toHaveLength(5);
    amounts.forEach((inp, idx) => fireEvent.change(inp, { target: { value: String(1000 * (idx + 1)) } }));

    await screen.findByText(/Exceeds the 5-target guided proposal limit/i);
    fireEvent.click(screen.getByRole('button', { name: /Save first batch/i }));

    await waitFor(() => expect(replace).toHaveBeenCalled());
    const postCall = studioApi.catalogV2.mock.calls.find(([, body]) => body?.operation === 'create');
    expect(postCall[1].payload.targets).toHaveLength(5); // 1 schedule + 4 items
    const queued = readFeeFollowupQueue('editor1', UUIDS.offering);
    expect(queued?.rows).toHaveLength(1);
    expect(queued.rows[0].amount).toBe('5000');
  });
});

describe('Responsive rendering of FeeBreakdownEditor and Review table', () => {
  it('renders compact table on desktop (1280px) and expandable cards on mobile (390px)', () => {
    const rows = [
      createEmptyFeeComponent({ id: 'm1', component_code: 'tuition', amount: '45000', billing_unit: 'year', required_flag: 'true' }),
      createEmptyFeeComponent({ id: 'm2', component_code: 'hostel', amount: '24000', billing_unit: 'year', required_flag: 'false' }),
    ];

    setViewportWidth(1280);
    const desktop = render(
      <FeeBreakdownEditor rows={rows} scheduleValues={{ currency: 'INR' }} onChangeRows={vi.fn()} />
    );
    expect(desktop.container.querySelector('table')).not.toBeNull();
    desktop.unmount();

    setViewportWidth(390);
    const mobile = render(
      <FeeBreakdownEditor rows={rows} scheduleValues={{ currency: 'INR' }} onChangeRows={vi.fn()} />
    );
    expect(mobile.container.querySelector('table')).toBeNull();
    expect(mobile.getAllByRole('button', { expanded: true }).length).toBeGreaterThan(0);
    mobile.unmount();

    const review = render(<FeeBreakdownTableReview rows={rows} currency="INR" />);
    expect(review.getByText(/First-year mandatory cost/i)).toBeTruthy();
  });
});
