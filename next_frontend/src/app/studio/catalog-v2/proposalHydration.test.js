import { describe, expect, it } from 'vitest';
import {
  assembleWithEvidence,
  detectProposalWorkflow,
  hydrateProposalState,
} from './proposalHydration';

const ORG_KEY = '11111111-1111-4111-8111-111111111111';
const CAMPUS_KEY = '22222222-2222-4222-8222-222222222222';
const ROUTE_KEY = '33333333-3333-4333-8333-333333333333';
const OFF1_KEY = '44444444-4444-4444-8444-444444444444';
const OFF2_KEY = '55555555-5555-4555-8555-555555555555';
const COURSE1_KEY = '66666666-6666-4666-8666-666666666666';
const COURSE2_KEY = '77777777-7777-4777-8777-777777777777';
const COUNTRY_KEY = '88888888-8888-4888-8888-888888888888';
const STATE_KEY = '99999999-9999-4999-8999-999999999999';

function makeCollegeProposal() {
  return {
    id: 404,
    status: 'DRAFT',
    title: 'Add college — Kochi Campus',
    summary_note: 'Initial draft note',
    payload_hash: 'a'.repeat(64),
    created_at: '2026-12-10T09:00:00Z',
    reference_labels: {
      [COUNTRY_KEY]: 'India',
      [STATE_KEY]: 'Kerala',
      [COURSE1_KEY]: 'BCA',
      [COURSE2_KEY]: 'BTech CS',
      [ORG_KEY]: 'Sample Trust',
      [CAMPUS_KEY]: 'Kochi Campus',
    },
    payload: {
      correction_id: 91,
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
          claims: {
            normalized_path: { value_digest: 'd-route', links: [{ locator_id: 8, role: 'supports' }] },
          },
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
            course_id: { value_digest: 'd-off1-course', links: [{ locator_id: 11, role: 'supports' }] },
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
  };
}

describe('proposalHydration', () => {
  it('hydrates a college draft with two offerings and preserves keys, optional fields, metadata, and claims on round-trip', async () => {
    const proposal = makeCollegeProposal();
    const hydrated = hydrateProposalState(proposal);

    expect(hydrated.supported).toBe(true);
    expect(hydrated.workflow).toBe('college');
    expect(hydrated.existingOrg).toBe(false);
    expect(hydrated.includeOffering).toBe(true);
    expect(hydrated.extras).toEqual([OFF2_KEY]);
    expect(hydrated.keys).toEqual({
      organization: ORG_KEY,
      campus: CAMPUS_KEY,
      route: ROUTE_KEY,
      offering: OFF1_KEY,
      [OFF2_KEY]: OFF2_KEY,
    });
    expect(hydrated.values.campus.slug).toBe('kochi-campus');
    expect(hydrated.values.campus).toHaveProperty('public_phone', '');
    expect(hydrated.values.campus).toHaveProperty('website_url', '');
    expect(hydrated.title).toBe('Add college — Kochi Campus');
    expect(hydrated.note).toBe('Initial draft note');

    const assembled = await assembleWithEvidence({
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
    }, hydrated.locators, hydrated.baselineClaims, hydrated.baselineFieldsByKey);

    expect(assembled.targets.map(t => t.object_key)).toEqual([ORG_KEY, CAMPUS_KEY, ROUTE_KEY, OFF1_KEY, OFF2_KEY]);
    expect(assembled.targets[1].claims).toEqual(proposal.payload.targets[1].claims);
    expect(assembled.targets[2].fields.path_hash).toBe('b'.repeat(64));
    expect(assembled.targets[2].claims).toEqual(proposal.payload.targets[2].claims);
    expect(assembled.targets[3].claims).toEqual(proposal.payload.targets[3].claims);
    expect(assembled.targets[4].claims).toEqual(proposal.payload.targets[4].claims);
    expect(hydrated.preservedPayloadMeta).toEqual({ correction_id: 91 });
  });

  it('invalidates only changed-field claims while keeping unchanged offerings, keys, and evidence intact', async () => {
    const proposal = makeCollegeProposal();
    const hydrated = hydrateProposalState(proposal);

    const updatedValues = {
      ...hydrated.values,
      campus: { ...hydrated.values.campus, public_phone: '+91 484 2223344' },
      [OFF2_KEY]: { ...hydrated.values[OFF2_KEY], mode_code: 'part_time' },
    };

    const assembled = await assembleWithEvidence({
      workflow: hydrated.workflow,
      kind: hydrated.kind,
      record: hydrated.record,
      existingOrg: hydrated.existingOrg,
      includeAffiliation: hydrated.includeAffiliation,
      includeOffering: hydrated.includeOffering,
      includeCampusFee: hydrated.includeCampusFee,
      includeSecondBasis: hydrated.includeSecondBasis,
      values: updatedValues,
      extras: hydrated.extras,
      keys: { current: hydrated.keys },
      time: hydrated.time,
      preservedTargetMeta: hydrated.preservedTargetMeta,
    }, hydrated.locators, hydrated.baselineClaims, hydrated.baselineFieldsByKey);

    expect(assembled.targets.map(t => t.object_key)).toEqual([ORG_KEY, CAMPUS_KEY, ROUTE_KEY, OFF1_KEY, OFF2_KEY]);
    // Newly added optional field on campus
    expect(assembled.targets[1].fields.public_phone).toBe('+91 484 2223344');
    // Unchanged campus display_name claim preserved
    expect(assembled.targets[1].claims.display_name).toEqual({ value_digest: 'd-campus', links: [{ locator_id: 8, role: 'supports' }] });
    // First offering completely intact
    expect(assembled.targets[3].claims).toEqual(proposal.payload.targets[3].claims);
    // Second offering: course_id claim preserved, mode_code claim invalidated because mode_code changed
    expect(assembled.targets[4].fields.mode_code).toBe('part_time');
    expect(assembled.targets[4].claims.course_id).toEqual({ value_digest: 'd-off2-course', links: [{ locator_id: 12, role: 'supports' }] });
    expect(assembled.targets[4].claims.mode_code).toBeUndefined();
  });

  it('round-trips fees proposals without duplicating tariff billing unit suffixes', async () => {
    const sched1 = 'aaaa1111-1111-4111-8111-111111111111';
    const comp1 = 'bbbb2222-2222-4222-8222-222222222222';
    const sched2 = 'cccc3333-3333-4333-8333-333333333333';
    const comp2 = 'dddd4444-4444-4444-8444-444444444444';
    const proposal = {
      id: 505,
      status: 'DRAFT',
      title: 'Add fees',
      summary_note: '',
      payload: {
        targets: [
          {
            object_key: sched1,
            kind: 'fee_schedule',
            action: 'create',
            base_version_id: null,
            fields: {
              offering_id: OFF1_KEY,
              academic_year_id: STATE_KEY,
              cohort_year_id: STATE_KEY,
              fee_audience_id: COUNTRY_KEY,
              study_year_scope: 'year-1',
              tariff_code: 'standard-year',
              currency: 'INR',
              effective_from: '2026-06-01',
            },
            claims: {},
          },
          {
            object_key: comp1,
            kind: 'fee_component',
            action: 'create',
            base_version_id: null,
            fields: {
              schedule_id: sched1,
              component_code: 'tuition',
              variant_code: 'main',
              billing_unit: 'year',
              status: 'known',
              amount: '45000.00',
              required_flag: true,
              refundable_flag: false,
            },
            claims: {},
          },
          {
            object_key: sched2,
            kind: 'fee_schedule',
            action: 'create',
            base_version_id: null,
            fields: {
              offering_id: OFF1_KEY,
              academic_year_id: STATE_KEY,
              cohort_year_id: STATE_KEY,
              fee_audience_id: COUNTRY_KEY,
              study_year_scope: 'year-1',
              tariff_code: 'standard-full_program',
              currency: 'INR',
              effective_from: '2026-06-01',
            },
            claims: {},
          },
          {
            object_key: comp2,
            kind: 'fee_component',
            action: 'create',
            base_version_id: null,
            fields: {
              schedule_id: sched2,
              component_code: 'tuition',
              variant_code: 'main',
              billing_unit: 'full_program',
              status: 'known',
              amount: '180000.00',
              required_flag: true,
              refundable_flag: false,
            },
            claims: {},
          },
        ],
      },
    };
    const hydrated = hydrateProposalState(proposal);
    expect(hydrated.supported).toBe(true);
    expect(hydrated.workflow).toBe('fees');
    expect(hydrated.includeSecondBasis).toBe(true);
    expect(hydrated.values.fee_schedule.tariff_code).toBe('standard');

    const assembled = await assembleWithEvidence({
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
    }, hydrated.locators, hydrated.baselineClaims, hydrated.baselineFieldsByKey);

    expect(assembled.targets.map(t => t.object_key)).toEqual([sched1, comp1, sched2, comp2]);
    expect(assembled.targets[0].fields.tariff_code).toBe('standard-year');
    expect(assembled.targets[2].fields.tariff_code).toBe('standard-full_program');
  });

  it('routes unsupported or multi-update proposals to the structured fallback editor without losing data', () => {
    const advanced = {
      id: 606,
      status: 'DRAFT',
      title: 'Advanced multi-update',
      summary_note: 'Bulk edit',
      payload: {
        reverts_publication_id: 12,
        targets: [
          {
            object_key: CAMPUS_KEY,
            kind: 'campus',
            action: 'update',
            base_version_id: 10,
            fields: { public_phone: '123456' },
            claims: {},
          },
        ],
      },
    };
    const detected = detectProposalWorkflow(advanced);
    expect(detected.supported).toBe(false);
    const hydrated = hydrateProposalState(advanced);
    expect(hydrated.supported).toBe(false);
    expect(hydrated.preservedPayloadMeta).toEqual({ reverts_publication_id: 12 });
    expect(hydrated.fallbackTargets).toHaveLength(1);
    expect(hydrated.fallbackTargets[0].base_version_id).toBe(10);
  });
});
