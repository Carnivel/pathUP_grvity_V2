import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import CurrencyInput from './CurrencyInput';
import FeeBreakdownEditor, { FeeBreakdownTableReview, FeeSummaryPanel } from './FeeBreakdownEditor';
import GuidedForm from './GuidedForm';
import {
  decimalToMinorUnits,
  formatCurrencyAmount,
  minorUnitsToDecimalString,
  parseCurrencyInput,
} from './currency';
import { computeFeeSummary, createEmptyFeeComponent } from './feeModel';
import { formatDurationReview, formatReadableDate, reviewValue } from './forms';
import { validateSingleField, validateSlotCrossFields } from './validation';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace, push: vi.fn() }),
}));
vi.mock('@/lib/studioApi', () => ({ studioApi: { catalogV2: vi.fn() } }));

const IDS = {
  countryIndia: '11111111-1111-4111-8111-111111111111',
  countryUK: '22222222-2222-4222-8222-222222222222',
  state: '33333333-3333-4333-8333-333333333333',
  offering: '44444444-4444-4444-8444-444444444444',
  year: '55555555-5555-4555-8555-555555555555',
  audience: '66666666-6666-4666-8666-666666666666',
  course: '77777777-7777-4777-8777-777777777777',
  campus: '88888888-8888-4888-8888-888888888888',
  org: '99999999-9999-4999-8999-999999999999',
};

function setupDefaultApi() {
  studioApi.catalogV2.mockReset().mockImplementation(async (path, body) => {
    if (body) return { id: 456, status: 'DRAFT', ...body };
    if (path.includes('capabilities')) return { edit: true };
    const params = new URLSearchParams(path.replace(/^\?/, ''));
    const kind = params.get('geography_kind') || params.get('kind');
    if (kind === 'country') {
      return {
        results: [
          { public_key: IDS.countryIndia, fields: { label: 'India' } },
          { public_key: IDS.countryUK, fields: { label: 'United Kingdom' } },
        ],
        count: 2,
      };
    }
    if (kind === 'state') {
      return { results: [{ public_key: IDS.state, fields: { label: 'Kerala' } }], count: 1 };
    }
    if (kind === 'offering') {
      return { results: [{ public_key: IDS.offering, fields: { official_title: 'BTech CSE · Main' } }], count: 1 };
    }
    if (kind === 'academic_year') {
      return { results: [{ public_key: IDS.year, fields: { start_year: 2026, end_year: 2027 } }], count: 1 };
    }
    if (kind === 'fee_audience') {
      return { results: [{ public_key: IDS.audience, fields: { label: 'General Merit' } }], count: 1 };
    }
    if (kind === 'course') {
      return { results: [{ public_key: IDS.course, fields: { title: 'BTech Computer Science' } }], count: 1 };
    }
    if (kind === 'campus') {
      return { results: [{ public_key: IDS.campus, fields: { display_name: 'Kochi Campus' } }], count: 1 };
    }
    if (kind === 'organization') {
      return { results: [{ public_key: IDS.org, fields: { display_name: 'Kerala University' } }], count: 1 };
    }
    return { results: [], count: 0 };
  });
}

beforeEach(() => {
  sessionStorage.clear();
  replace.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollBy = vi.fn();
  setupDefaultApi();
});

describe('Part A — Indian & international currency parsing, precision, and CurrencyInput', () => {
  it('accepts all supported Indian currency input formats and produces canonical decimal strings', () => {
    const cases = [
      ['45000', '45000'],
      ['45,000', '45000'],
      ['₹45,000', '45000'],
      ['₹ 45,000', '45000'],
      ['1,25,000', '125000'],
      ['125000.50', '125000.50'],
      ['1,25,000.50', '125000.50'],
      ['  ₹ 1,25,000.50  ', '125000.50'],
      ['125000.5', '125000.50'],
      ['10,00,000', '1000000'],
    ];
    for (const [raw, expected] of cases) {
      const res = parseCurrencyInput(raw, 'INR');
      expect(res.valid, `Expected "${raw}" to be valid`).toBe(true);
      expect(res.canonical).toBe(expected);
    }
  });

  it('rejects negative values, alphabetic text, multiple decimal points, invalid comma grouping, excess decimals, and invalid symbols', () => {
    const invalidCases = [
      '-45000',
      '-45,000',
      '0',
      '0.00',
      '45000abc',
      'forty five',
      '1e5',
      '12.34.56',
      '100..50',
      '12,34',
      '1,2345',
      '1,23,45',
      '125,000',
      '1,234,567',
      ',45,000',
      '45,000,',
      '45,,000',
      '1,000.5,0',
      '45000.123',
      '45000.',
      '.50',
      '$45,000',
      '€45,000',
      '£45,000',
      '123456789012345', // > 14 integer digits
    ];
    for (const raw of invalidCases) {
      const res = parseCurrencyInput(raw, 'INR');
      expect(res.valid, `Expected "${raw}" to be rejected`).toBe(false);
      expect(res.error).toBeTruthy();
    }
  });

  it('respects selected non-INR currency for grouping, symbol validation, and formatting', () => {
    expect(parseCurrencyInput('$125,000.50', 'USD').canonical).toBe('125000.50');
    expect(parseCurrencyInput('USD 1,250.50', 'USD').canonical).toBe('1250.50');
    expect(parseCurrencyInput('₹45,000', 'USD').valid).toBe(false);
    expect(parseCurrencyInput('1,25,000', 'USD').valid).toBe(false);
    expect(formatCurrencyAmount('125000.50', 'USD')).toBe('$125,000.50');
    expect(formatCurrencyAmount('125000.50', 'INR')).toBe('₹1,25,000.50');
    expect(formatCurrencyAmount('45000', 'INR')).toBe('₹45,000');
  });

  it('avoids floating-point precision errors using integer minor units', () => {
    expect(decimalToMinorUnits('0.10') + decimalToMinorUnits('0.20')).toBe(30n);
    expect(minorUnitsToDecimalString(30n)).toBe('0.30');

    const rows = [
      createEmptyFeeComponent({ id: 'a', component_code: 'tuition', amount: '125000.10', billing_unit: 'year', required_flag: 'true' }),
      createEmptyFeeComponent({ id: 'b', component_code: 'exam', amount: '25000.20', billing_unit: 'year', required_flag: 'true' }),
      createEmptyFeeComponent({ id: 'c', component_code: 'laboratory', amount: '22500.33', billing_unit: 'semester', cadence_count: '2', required_flag: 'true' }),
    ];
    const summary = computeFeeSummary(rows, 'INR');
    expect(summary.annualMandatory.totalMinor).toBe(19500096n);
    expect(summary.annualMandatory.totalDecimal).toBe('195000.96');
    expect(summary.annualMandatory.total).toBe(195000.96);
    expect(summary.firstYearMandatoryDecimal).toBe('195000.96');

    render(<FeeSummaryPanel rows={rows} currency="INR" />);
    expect(screen.getAllByText('₹1,95,000.96').length).toBeGreaterThanOrEqual(1);
  });

  it('preserves unknown, on_enquiry, confirmed_zero, and known amounts distinctly without converting unknown to zero', () => {
    const rows = [
      createEmptyFeeComponent({ id: 'k', component_code: 'tuition', status: 'known', amount: '45,000', billing_unit: 'year', required_flag: 'true' }),
      createEmptyFeeComponent({ id: 'z', component_code: 'exam', status: 'confirmed_zero', amount: '0.00', billing_unit: 'year', required_flag: 'true' }),
      createEmptyFeeComponent({ id: 'u', component_code: 'hostel', status: 'unknown', amount: '', billing_unit: 'year', required_flag: 'false' }),
      createEmptyFeeComponent({ id: 'e', component_code: 'transport', status: 'on_enquiry', amount: '', billing_unit: 'month', required_flag: 'false' }),
    ];
    const summary = computeFeeSummary(rows, 'INR');
    expect(summary.annualMandatory.total).toBe(45000);
    expect(summary.firstYearMandatory).toBe(45000);
    expect(summary.unknownItems).toHaveLength(2);
    expect(summary.firstYearWithOptional).toBeNull();

    render(<FeeBreakdownTableReview rows={rows} currency="INR" />);
    expect(screen.getAllByText('₹45,000').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Confirmed zero')).toBeTruthy();
    expect(screen.getByText('Unknown')).toBeTruthy();
    expect(screen.getByText('On enquiry')).toBeTruthy();
  });

  it('supports typing without mid-keystroke reformatting, preserves cursor position, pasted currency values, preview, and blur formatting in CurrencyInput', () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    function ControlledHarness() {
      const [val, setVal] = useState('');
      return (
        <CurrencyInput
          ariaLabel="Amount"
          value={val}
          currency="INR"
          onChange={(nextVal) => {
            onChange(nextVal);
            setVal(nextVal);
          }}
          onBlur={onBlur}
        />
      );
    }
    render(<ControlledHarness />);
    const input = screen.getByLabelText('Amount');

    // Focus and type without aggressive reformatting while typing; cursor position stays intact
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '1,25,000.50' } });
    input.setSelectionRange(4, 4);
    fireEvent.change(input, { target: { value: '1,250,000.50', selectionStart: 5, selectionEnd: 5 } });
    expect(input.value).toBe('1,250,000.50');
    fireEvent.change(input, { target: { value: '1,25,000.50' } });
    input.setSelectionRange(4, 4);
    expect(input.selectionStart).toBe(4);
    expect(input.value).toBe('1,25,000.50');
    expect(onChange).toHaveBeenLastCalledWith('125000.50');
    expect(screen.getByText('Formatted: ₹1,25,000.50')).toBeTruthy();

    // Blur formats safely via Intl.NumberFormat
    fireEvent.blur(input);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('₹1,25,000.50');

    // Pasted value with currency symbol and spaces
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '  ₹ 45,000  ' } });
    expect(onChange).toHaveBeenLastCalledWith('45000');
    fireEvent.blur(input);
    expect(input.value).toBe('₹45,000');

    // Invalid grouping stays visible on blur and emits raw invalid value for validation
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '12,34' } });
    expect(onChange).toHaveBeenLastCalledWith('12,34');
    fireEvent.blur(input);
    expect(input.value).toBe('12,34');
  });
});

describe('Part B — Date validation, leap years, optional dates, and same-day backend boundaries', () => {
  it('rejects reversed and same-day date boundaries across fee_schedule, affiliation, admission_window, accreditation_award, and entity_alias', () => {
    // Fee schedule: effective_to <= effective_from (strictly > required by cv2_schedule_effective_to_ck)
    expect(validateSlotCrossFields('fee_schedule', 'fee_schedule', {
      effective_from: '2026-06-01',
      effective_to: '2026-05-31',
    })).toEqual([
      { slot: 'fee_schedule', field: 'effective_to', message: 'Valid until date must be after Valid from.' },
    ]);
    expect(validateSlotCrossFields('fee_schedule', 'fee_schedule', {
      effective_from: '2026-06-01',
      effective_to: '2026-06-01',
    })).toHaveLength(1);
    expect(validateSlotCrossFields('fee_schedule', 'fee_schedule', {
      effective_from: '2026-06-01',
      effective_to: '2026-06-02',
    })).toEqual([]);
    // Optional end date allowed
    expect(validateSlotCrossFields('fee_schedule', 'fee_schedule', {
      effective_from: '2026-06-01',
      effective_to: '',
    })).toEqual([]);

    // Affiliation: end_on <= start_on (cv2_affiliation_interval_ck)
    expect(validateSlotCrossFields('affiliation', 'affiliation', {
      start_on: '2026-06-01',
      end_on: '2026-05-31',
    })).toHaveLength(1);
    expect(validateSlotCrossFields('affiliation', 'affiliation', {
      start_on: '2026-06-01',
      end_on: '2026-06-01',
    })).toHaveLength(1);
    expect(validateSlotCrossFields('affiliation', 'affiliation', {
      start_on: '2026-06-01',
      end_on: '',
    })).toEqual([]);

    // Admission window: closes_at <= opens_at (cv2_window_closes_at_ck)
    expect(validateSlotCrossFields('admission_window', 'admission_window', {
      opens_at: '2026-06-01T10:00',
      closes_at: '2026-06-01T09:59',
    })).toHaveLength(1);
    expect(validateSlotCrossFields('admission_window', 'admission_window', {
      opens_at: '2026-06-01T10:00',
      closes_at: '2026-06-01T10:00',
    })).toHaveLength(1);
    expect(validateSlotCrossFields('admission_window', 'admission_window', {
      opens_at: '2026-06-01T10:00',
      closes_at: '2026-06-01T10:01',
    })).toEqual([]);

    // Accreditation & Entity alias
    expect(validateSlotCrossFields('accreditation_award', 'accreditation_award', {
      valid_from: '2026-06-01',
      valid_to: '2026-06-01',
    })).toHaveLength(1);
    expect(validateSlotCrossFields('entity_alias', 'entity_alias', {
      valid_from: '2026-06-01',
      valid_to: '2026-05-31',
    })).toHaveLength(1);
  });

  it('validates leap years strictly for both date and datetime-local fields', () => {
    const dateField = { name: 'effective_from', label: 'Effective from', type: 'date', required: true };
    expect(validateSingleField('fee_schedule', dateField, '2024-02-29')).toBeNull();
    expect(validateSingleField('fee_schedule', dateField, '2000-02-29')).toBeNull();
    expect(validateSingleField('fee_schedule', dateField, '2026-02-29')).toMatch(/valid effective from/i);
    expect(validateSingleField('fee_schedule', dateField, '2100-02-29')).toMatch(/valid effective from/i);

    const dtField = { name: 'opens_at', label: 'Opens', type: 'datetime-local', required: false };
    expect(validateSingleField('admission_window', dtField, '2024-02-29T09:30')).toBeNull();
    expect(validateSingleField('admission_window', dtField, '2026-02-29T09:30')).toMatch(/valid opens/i);
  });

  it('treats date-only strings as calendar dates regardless of timezone when formatting', () => {
    expect(formatReadableDate('2026-06-01')).toBe('1 June 2026');
    expect(formatReadableDate('2024-02-29')).toBe('29 February 2024');
  });
});

describe('Part C — Coordinates, international postal codes, duration, billing periods, and seats', () => {
  it('validates latitude (-90..90), longitude (-180..180), and both-or-neither rule', () => {
    const lat = { name: 'latitude', label: 'Latitude', type: 'text' };
    const lon = { name: 'longitude', label: 'Longitude', type: 'text' };

    expect(validateSingleField('campus', lat, '-90')).toBeNull();
    expect(validateSingleField('campus', lat, '90')).toBeNull();
    expect(validateSingleField('campus', lat, '9.931233')).toBeNull();
    expect(validateSingleField('campus', lat, '-90.000001')).toMatch(/between -90 and 90/);
    expect(validateSingleField('campus', lat, '90.000001')).toMatch(/between -90 and 90/);
    expect(validateSingleField('campus', lat, '9.1234567')).toMatch(/up to 6 decimal places/);

    expect(validateSingleField('campus', lon, '-180')).toBeNull();
    expect(validateSingleField('campus', lon, '180')).toBeNull();
    expect(validateSingleField('campus', lon, '-180.000001')).toMatch(/between -180 and 180/);
    expect(validateSingleField('campus', lon, '180.000001')).toMatch(/between -180 and 180/);

    expect(validateSlotCrossFields('campus', 'campus', { latitude: '9.931233', longitude: '' })).toHaveLength(1);
  });

  it('enforces 6-digit Indian PIN format only when India is selected and allows international postal codes otherwise', () => {
    const postalField = { name: 'postal_code', label: 'Postal code', type: 'text' };
    const displayNames = {
      [IDS.countryIndia]: 'India',
      [IDS.countryUK]: 'United Kingdom',
    };

    // India
    expect(validateSingleField('campus', postalField, '682001', { country_id: IDS.countryIndia }, { displayNames })).toBeNull();
    expect(validateSingleField('campus', postalField, '012345', { country_id: IDS.countryIndia }, { displayNames })).toMatch(/6-digit Indian PIN/i);
    expect(validateSingleField('campus', postalField, '68200', { country_id: IDS.countryIndia }, { displayNames })).toMatch(/6-digit Indian PIN/i);
    expect(validateSingleField('campus', postalField, 'SW1A 1AA', { country_id: IDS.countryIndia }, { displayNames })).toMatch(/6-digit Indian PIN/i);

    // United Kingdom / International
    expect(validateSingleField('campus', postalField, 'SW1A 1AA', { country_id: IDS.countryUK }, { displayNames })).toBeNull();
    expect(validateSingleField('campus', postalField, '02138', { country_id: IDS.countryUK }, { displayNames })).toBeNull();
    expect(validateSingleField('campus', postalField, '94105-1234', { country_id: IDS.countryUK }, { displayNames })).toBeNull();
    expect(validateSingleField('campus', postalField, 'K1A 0B1', { country_id: IDS.countryUK }, { displayNames })).toBeNull();
  });

  it('validates course duration, billing periods, and seat intake strictly as whole numbers', () => {
    const durationField = { name: 'duration_months', label: 'Duration in months', type: 'number', min: 1, max: 600 };
    expect(validateSingleField('offering', durationField, '36')).toBeNull();
    expect(validateSingleField('offering', durationField, '36.5')).toMatch(/whole number/i);
    expect(validateSingleField('offering', durationField, '0')).toMatch(/between 1 and 600/i);

    const cadenceField = { name: 'cadence_count', label: 'Number of billing periods', type: 'number', min: 1, max: 32767 };
    expect(validateSingleField('fee_component', cadenceField, '12', { billing_unit: 'month' })).toBeNull();
    expect(validateSingleField('fee_component', cadenceField, '13', { billing_unit: 'month' })).toMatch(/between 1 and 12/i);
    expect(validateSingleField('fee_component', cadenceField, '2', { billing_unit: 'semester' })).toBeNull();

    const seatsField = { name: 'seats', label: 'Seats', type: 'number', min: 0, max: 2147483647, required: true };
    expect(validateSingleField('intake', seatsField, '0')).toBeNull();
    expect(validateSingleField('intake', seatsField, '60')).toBeNull();
    expect(validateSingleField('intake', seatsField, '-1')).toMatch(/between 0 and 2147483647/i);
    expect(validateSingleField('intake', seatsField, '60.5')).toMatch(/whole number/i);
  });
});

describe('Part D & E — GuidedForm end-to-end flows, date range blocking, Indian currency input, and readable review', () => {
  it('blocks reversed fee date ranges from reaching review, applies native min/max, clears on fix, accepts ₹45,000, and displays readable review values', async () => {
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="fees" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('option', { name: 'BTech CSE · Main' });
    fireEvent.change(screen.getByLabelText(/Course at this campus/), { target: { value: IDS.offering } });
    fireEvent.change(screen.getByLabelText(/Academic year/), { target: { value: IDS.year } });
    fireEvent.change(screen.getByLabelText(/Admission category/), { target: { value: IDS.audience } });
    fireEvent.change(screen.getByLabelText(/Year of study/), { target: { value: 'year-1' } });

    const fromInput = screen.getByLabelText(/Valid from/);
    const toInput = screen.getByLabelText(/Valid until/);
    fireEvent.change(fromInput, { target: { value: '2026-06-01' } });
    expect(toInput.getAttribute('min')).toBe('2026-06-02');

    // Reversed date range: 2026-06-01 .. 2026-05-31
    fireEvent.change(toInput, { target: { value: '2026-05-31' } });
    await screen.findByText(/Valid until date must be after Valid from/i);
    expect(toInput.getAttribute('aria-invalid')).toBe('true');

    // Attempt progression -> must stay on step 1 and not reach Charges or Review
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.queryByLabelText(/Payment frequency/)).toBeNull();
    expect(document.activeElement).toBe(toInput);

    // Fix date -> error clears immediately
    fireEvent.change(toInput, { target: { value: '2027-05-31' } });
    expect(screen.queryByText(/Valid until date must be after Valid from/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByLabelText(/Payment frequency/);

    // Enter "45,000" (previously rejected) and verify it succeeds and displays readable values on review
    const amountInput = screen.getByLabelText(/^Amount \*/);
    fireEvent.focus(amountInput);
    fireEvent.change(amountInput, { target: { value: '45,000' } });
    fireEvent.blur(amountInput);
    expect(amountInput.value).toBe('₹45,000');

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText(/Attach supporting documents/i);
    fireEvent.click(screen.getByRole('button', { name: 'Review draft' }));

    await screen.findByRole('heading', { name: 'Fee breakdown' });
    // Readable review values
    expect(screen.getAllByText('₹45,000').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('1 June 2026').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('31 May 2027').length).toBeGreaterThanOrEqual(1);

    // Canonical API payload on Save draft
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/studio/catalog-v2/456'));
    const postCall = studioApi.catalogV2.mock.calls.find(([, body]) => body?.operation === 'create');
    const [schedTarget, compTarget] = postCall[1].payload.targets;
    expect(schedTarget.fields.effective_from).toBe('2026-06-01');
    expect(schedTarget.fields.effective_to).toBe('2027-05-31');
    expect(compTarget.fields.amount).toBe('45000');
  });

  it('displays "3 years (36 months)" in offering review while preserving duration_months: 36 in payload', async () => {
    expect(formatDurationReview(36)).toBe('3 years (36 months)');
    expect(reviewValue('offering', 'duration_months', 36, {})).toBe('3 years (36 months)');
    expect(reviewValue('offering', 'duration_months', 18, {})).toBe('1 year 6 months (18 months)');

    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="offering" />
      </StudioUserContext.Provider>
    );

    await screen.findByRole('option', { name: 'BTech Computer Science' });
    fireEvent.change(screen.getByLabelText(/^Campus \*/), { target: { value: IDS.campus } });
    fireEvent.change(screen.getByLabelText(/^Course \*/), { target: { value: IDS.course } });
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'full_time' } });
    fireEvent.change(screen.getByLabelText(/Offering status/), { target: { value: 'active' } });
    fireEvent.click(screen.getByRole('button', { name: '3 yr' }));
    expect(screen.getByText('Preview: 3 years (36 months)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText(/Add fees for this course/i);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText(/Attach supporting documents/i);
    fireEvent.click(screen.getByRole('button', { name: 'Review draft' }));

    await screen.findAllByText('3 years (36 months)');
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(replace).toHaveBeenCalled());

    const postCall = studioApi.catalogV2.mock.calls.find(([, body]) => body?.operation === 'create');
    expect(postCall[1].payload.targets[0].fields.duration_months).toBe(36);
  });

  it('prevents invalid affiliation dates in college workflow and allows international postal codes when country is not India', async () => {
    render(
      <StudioUserContext.Provider value="editor">
        <GuidedForm workflow="college" />
      </StudioUserContext.Provider>
    );

    await screen.findByLabelText(/Official institution name/);
    fireEvent.change(screen.getByLabelText(/Official institution name/), { target: { value: 'Global Institute' } });
    fireEvent.change(screen.getByLabelText(/Institution type/), { target: { value: 'institution' } });
    fireEvent.change(screen.getByLabelText(/^Country \*/), { target: { value: 'GB' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    await screen.findByRole('option', { name: 'United Kingdom' });
    fireEvent.change(screen.getByLabelText(/^Country \*/), { target: { value: IDS.countryUK } });
    await screen.findByRole('option', { name: 'Kerala' });
    fireEvent.change(screen.getByLabelText(/Campus name/), { target: { value: 'London Campus' } });
    fireEvent.change(screen.getByLabelText(/Ownership/), { target: { value: 'private' } });
    fireEvent.change(screen.getByLabelText(/^State \*/), { target: { value: IDS.state } });
    fireEvent.change(screen.getByLabelText(/Postal code/), { target: { value: 'SW1A 1AA' } });

    // Toggle affiliation and enter reversed dates
    fireEvent.click(screen.getByLabelText(/Record an affiliation for this campus/));
    await screen.findByLabelText(/Affiliating or awarding institution/);
    fireEvent.change(screen.getByLabelText(/Affiliating or awarding institution/), { target: { value: IDS.org } });
    fireEvent.change(screen.getByLabelText(/Affiliation role/), { target: { value: 'affiliating' } });
    fireEvent.change(screen.getByLabelText(/Start date/), { target: { value: '2026-06-01' } });
    fireEvent.change(screen.getByLabelText(/End date/), { target: { value: '2026-05-31' } });

    await screen.findByText(/End date must be after the start date/i);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    // Still on Campus step; international postal code has NO error
    expect(screen.queryByLabelText(/Page URL/)).toBeNull();
    expect(screen.queryByText(/Indian PIN/i)).toBeNull();

    // Fix affiliation end date and proceed
    fireEvent.change(screen.getByLabelText(/End date/), { target: { value: '2030-06-01' } });
    expect(screen.queryByText(/End date must be after the start date/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByLabelText(/Page URL/);
  });
});
