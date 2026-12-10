import { describe, expect, it } from 'vitest';
import { canonicalOwnership } from '@/lib/catalogMode';
import { applyEvidence, givenFields, newFeeTargets, routeTarget, target } from './forms';

describe('guided catalog payloads', () => {
  it('preserves the base version and emits only changed values', () => {
    const base = { title: 'Before', standard_duration_months: 24, overview: 'Old overview' };
    const fields = givenFields('course', { ...base, title: 'After', standard_duration_months: '24', overview: '' }, base);
    expect(target('course', 'course-key', fields, 27)).toEqual({
      kind: 'course', object_key: 'course-key', base_version_id: 27, action: 'update',
      fields: { title: 'After', overview: null }, claims: {},
    });
  });

  it('distinguishes unknown, confirmed zero, and optional fee charges', () => {
    expect(givenFields('fee_component', { status: 'unknown', amount: '100' })).toEqual({ status: 'unknown' });
    expect(givenFields('fee_component', { status: 'confirmed_zero', required_flag: 'false' }))
      .toEqual({ status: 'confirmed_zero', amount: '0.00', required_flag: false });
    expect(givenFields('fee_component', { status: 'on_enquiry' }, { status: 'known', amount: '100.00' }))
      .toEqual({ status: 'on_enquiry', amount: null });
  });

  it('keeps source locators separate from value digests', () => {
    const current = target('campus', 'campus-key', { display_name: 'Library Campus', public_email: 'info@example.test' });
    const [result] = applyEvidence([current], { 'campus-key/display_name': '7', 'campus-key/ignored': '42' });
    expect(result.claims).toEqual({ display_name: { locator_id: 7 } });
    expect(current.claims).toEqual({});
  });

  it('builds different schedules for annual and full-program charges', () => {
    const scheduleInputs = { tariff_code: 'standard', currency: 'INR' };
    const [annual, tuition] = newFeeTargets({
      scheduleKey: 'annual', componentKey: 'annual-tuition', offeringKey: 'offering',
      scheduleInputs, componentInputs: { status: 'known', billing_unit: 'year', amount: '85000' },
    });
    const [program, total] = newFeeTargets({
      scheduleKey: 'program', componentKey: 'program-tuition', offeringKey: 'offering',
      scheduleInputs, componentInputs: { status: 'unknown', billing_unit: 'full_program' },
    });
    expect(annual.fields).toMatchObject({ offering_id: 'offering', tariff_code: 'standard-year' });
    expect(program.fields).toMatchObject({ offering_id: 'offering', tariff_code: 'standard-full_program' });
    expect(tuition.fields).toMatchObject({ schedule_id: 'annual', amount: '85000' });
    expect(total.fields).toMatchObject({ schedule_id: 'program', status: 'unknown' });
    expect(total.fields).not.toHaveProperty('amount');
  });

  it('makes a route depend on the record in the same proposal', async () => {
    const route = await routeTarget('route-key', 'campus', 'campus-key', 'library-campus', '2026-12-04T12:30:00Z');
    expect(route.fields).toMatchObject({
      normalized_path: '/colleges/library-campus', object_id: 'campus-key', is_canonical: true,
      path_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
  });
});

it('normalizes legacy ownership links and combined filters to canonical identifiers', () => {
  expect(canonicalOwnership(['Government, private', 'Public-private', 'aided', 'government', 'unrecognized']))
    .toEqual(['public', 'private', 'public_private', 'aided']);
});
