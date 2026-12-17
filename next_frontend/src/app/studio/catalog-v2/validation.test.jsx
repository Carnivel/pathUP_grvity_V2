import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import GuidedForm from './GuidedForm';
import {
  mapBackendError,
  sanitizeApiMessage,
  scrollFieldIntoSafeView,
  validateSingleField,
  validateSlotCrossFields,
} from './validation';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace }),
}));
vi.mock('@/lib/studioApi', () => ({ studioApi: { catalogV2: vi.fn() } }));

const open = workflow => render(
  <StudioUserContext.Provider value="editor">
    <GuidedForm workflow={workflow} />
  </StudioUserContext.Provider>
);
const change = (name, value) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const click = name => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollBy = vi.fn();
  studioApi.catalogV2.mockReset().mockImplementation(async (path, body) => {
    if (body) return { id: 321 };
    if (path.includes('capabilities')) return { edit: true };
    const params = new URLSearchParams(path);
    const kind = params.get('geography_kind') || params.get('kind');
    const title = {
      course: 'BCA Cyber Security',
      campus: 'Kochi Campus',
      country: 'India',
      academic_year: '2026–27',
    }[kind] || kind;
    return { results: [{ public_key: kind + '-id', fields: { title } }], count: 1 };
  });
});

describe('validation.js rules and backend error mapping', () => {
  it('validates URLs, emails, currency codes, numeric ranges, and fee amounts', () => {
    expect(validateSingleField('campus', { name: 'website_url', label: 'Campus website', type: 'url' }, 'not-a-url'))
      .toMatch(/starting with https:\/\//);
    expect(validateSingleField('campus', { name: 'website_url', label: 'Campus website', type: 'url' }, 'https://example.edu'))
      .toBeNull();

    expect(validateSingleField('campus', { name: 'public_email', label: 'Public contact email', type: 'email' }, 'bad-email'))
      .toMatch(/valid email address/);
    expect(validateSingleField('campus', { name: 'public_email', label: 'Public contact email', type: 'email' }, 'info@example.edu'))
      .toBeNull();

    expect(validateSingleField('organization', { name: 'established_year', label: 'Established year', type: 'number' }, '12000'))
      .toMatch(/between 1 and 9999/);

    expect(validateSingleField('fee_component', { name: 'amount', label: 'Amount', required: true }, '0', { status: 'known' }))
      .toMatch(/positive amount/);
    expect(validateSingleField('fee_component', { name: 'amount', label: 'Amount', required: true }, '45000.50', { status: 'known' }))
      .toBeNull();
  });

  it('validates date intervals, coordinate pairs, and academic year ordering', () => {
    const dateErrors = validateSlotCrossFields('fee_schedule', 'fee_schedule', {
      effective_from: '2026-06-15',
      effective_to: '2026-06-01',
    });
    expect(dateErrors).toEqual([
      { slot: 'fee_schedule', field: 'effective_to', message: 'Valid until date must be after Valid from.' },
    ]);

    const coordErrors = validateSlotCrossFields('campus', 'campus', { latitude: '10.0', longitude: '' });
    expect(coordErrors[0].field).toBe('longitude');

    const yearErrors = validateSlotCrossFields('offering', 'offering', {
      first_year_id: 'y2',
      last_year_id: 'y1',
    }, { displayNames: { y2: '2027–28', y1: '2025–26' } });
    expect(yearErrors[0].field).toBe('last_year_id');
  });

  it('sanitizes technical API strings and distinguishes network, permission, and field validation errors', () => {
    expect(sanitizeApiMessage('Traceback (most recent call last): IntegrityError cv2_campus_owner_ck')).not.toMatch(/Traceback|IntegrityError|cv2_/);

    const networkMapped = mapBackendError(new TypeError('Failed to fetch'), { workflow: 'college', step: 0 });
    expect(networkMapped.category).toBe('network');
    expect(networkMapped.canRetry).toBe(true);

    const permMapped = mapBackendError({ status: 403, message: 'Permission denied' }, { workflow: 'college', step: 0 });
    expect(permMapped.category).toBe('permission');

    const fieldMapped = mapBackendError({
      status: 400,
      message: 'Invalid data',
      details: { effective_to: ['End date must be after start date.'] },
    }, { workflow: 'fees', step: 0 });
    expect(fieldMapped.category).toBe('validation');
    expect(fieldMapped.fieldErrors['fee_schedule.effective_to']).toBeTruthy();

    const evidenceMapped = mapBackendError({
      status: 400,
      message: 'Choose registered evidence',
      details: { locator_id: ['Locator is not approved.'] },
    }, { workflow: 'college', step: 4 });
    expect(evidenceMapped.expandEvidence).toBe(true);
  });
});

describe('Guided forms validation, error summary, live clearing, and focus management', () => {
  it('blocks Continue when required fields are empty, moves focus to the first missing field, shows summary, and clears on fix', async () => {
    open('college');
    const legalInput = await screen.findByLabelText(/Official institution name/);

    // Typing and blurring for the first time does NOT aggressively show required error
    fireEvent.focus(legalInput);
    fireEvent.blur(legalInput);
    expect(screen.queryByText(/Enter official institution name/i)).toBeNull();

    // Click Continue with empty required fields
    click('Continue');

    // Focus moves to the first invalid field, aria-invalid & aria-describedby are wired
    await screen.findByText(/3 fields need attention/i);
    expect(document.activeElement).toBe(legalInput);
    expect(legalInput.getAttribute('aria-invalid')).toBe('true');
    const describedBy = legalInput.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const describedText = describedBy.split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ');
    expect(describedText).toMatch(/Enter official institution name/i);

    // Validation summary allows reviewing and cycling between errors
    click('Review errors');
    expect(screen.getByRole('button', { name: /Institution · Display name/i })).toBeTruthy();
    click('Next error');
    expect(document.activeElement).toBe(screen.getByLabelText(/Display name/));

    // Correcting fields clears their errors immediately without clicking Continue
    change(/Official institution name/, 'Sample Institute');
    expect(legalInput.getAttribute('aria-invalid')).toBeNull();
    expect(screen.queryByText(/Enter official institution name/i)).toBeNull();

    change(/Institution type/, 'institution');
    await waitFor(() => expect(screen.queryByText(/fields? needs? attention/i)).toBeNull());

    // Preserved values allow progressing now
    click('Continue');
    await screen.findByLabelText(/Campus name/);
  });

  it('identifies the exact conflicting course offering and clears immediately when study mode changes', async () => {
    open('college');
    await screen.findByLabelText(/Official institution name/);
    change(/Official institution name/, 'Sample College');
    change(/Institution type/, 'institution');
    click('Continue');

    await screen.findByDisplayValue('India');
    await screen.findByRole('option', { name: 'state' });
    change(/Campus name/, 'Kochi Campus');
    change(/Ownership/, 'private');
    change(/^State \*/, 'state-id');
    click('Continue');

    await screen.findByLabelText(/Page URL/);
    click('Continue');

    fireEvent.click(screen.getByLabelText(/Add courses offered/));
    await screen.findByRole('option', { name: 'BCA Cyber Security' });
    change(/^Course \*/, 'course-id');
    change(/Study mode/, 'full_time');
    change(/Offering status/, 'active');

    click('+ Add another course');
    const secondCourseSelect = await screen.findByLabelText(/^Course \*/);
    expect(document.activeElement).toBe(secondCourseSelect);
    fireEvent.change(secondCourseSelect, { target: { value: 'course-id' } });

    click('Continue');

    // Error appears inline next to Course 2's Study mode and names Course 1 & Course 2
    const errNode = await screen.findByText(/Course 2 duplicates Course 1: BCA Cyber Security, Full time/i);
    const secondModeSelect = screen.getByLabelText(/Study mode/);
    expect(secondModeSelect.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(secondModeSelect);
    expect(secondModeSelect.getAttribute('aria-describedby')).toContain(errNode.closest('p').id);

    // Fix study mode -> error disappears immediately without another submission
    fireEvent.change(secondModeSelect, { target: { value: 'part_time' } });
    expect(screen.queryByText(/Course 2 duplicates Course 1/i)).toBeNull();
    expect(secondModeSelect.getAttribute('aria-invalid')).toBeNull();
  });

  it('validates invalid fee amounts and date ranges inline and clears on correction', async () => {
    open('fees');
    await screen.findByRole('option', { name: 'offering' });
    change(/Course at this campus/, 'offering-id');
    change(/Academic year/, 'academic_year-id');
    change(/Admission category/, 'fee_audience-id');
    change(/Year of study/, 'year-1');
    change(/Valid from/, '2026-06-15');
    change(/Valid until/, '2026-06-01');

    click('Continue');

    await screen.findByText(/Valid until date must be after Valid from/i);
    const effectiveTo = screen.getByLabelText(/Valid until/);
    expect(effectiveTo.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(effectiveTo);

    // Fix date -> clears immediately
    change(/Valid until/, '2026-12-31');
    expect(screen.queryByText(/Valid until date must be after Valid from/i)).toBeNull();

    click('Continue');
    await screen.findByLabelText(/Payment frequency/);
    change(/Payment frequency/, 'year');
    change(/Amount status/, 'known');
    change(/^Amount \*/, '-50');
    change(/Mandatory fee/, 'true');
    change(/Refundable/, 'false');

    click('Continue');
    await screen.findByText(/Enter a positive amount with up to two decimal places/i);
    const amountInput = screen.getByLabelText(/^Amount \*/);
    expect(amountInput.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(amountInput);

    change(/^Amount \*/, '55000');
    expect(screen.queryByText(/Enter a positive amount/i)).toBeNull();
  });

  it('maps simulated backend field validation errors back to the matching step and input', async () => {
    studioApi.catalogV2.mockImplementation(async (path, body) => {
      if (body) {
        const err = new Error('Validation failed');
        err.status = 400;
        err.details = { campus_code: ['This campus code already exists under this institution.'] };
        throw err;
      }
      if (path.includes('capabilities')) return { edit: true };
      const params = new URLSearchParams(path);
      const kind = params.get('geography_kind') || params.get('kind');
      return { results: [{ public_key: kind + '-id', fields: { title: kind === 'country' ? 'India' : kind } }], count: 1 };
    });

    open('college');
    await screen.findByLabelText(/Official institution name/);
    change(/Official institution name/, 'Sample College');
    change(/Institution type/, 'institution');
    click('Continue');
    await screen.findByDisplayValue('India');
    await screen.findByRole('option', { name: 'state' });
    change(/Campus name/, 'Kochi Campus');
    change(/Ownership/, 'private');
    change(/^State \*/, 'state-id');
    click('Continue');
    await screen.findByLabelText(/Page URL/);
    click('Continue');
    await screen.findByLabelText(/Add courses offered/);
    click('Continue');
    await screen.findByText(/Attach supporting documents/i);
    click('Review draft');
    click('Save draft');

    // Jumps back to Campus step (step 2), auto-expands Advanced settings, and shows inline server error on Campus code
    await screen.findByText(/This campus code already exists under this institution/i);
    const codeInput = screen.getByLabelText(/Campus code/);
    expect(codeInput.getAttribute('aria-invalid')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(codeInput));

    // Editing campus code clears the backend error
    change(/Campus code/, 'kochi-main-2');
    expect(screen.queryByText(/This campus code already exists/i)).toBeNull();
  });
});

describe('Responsive viewport scroll clearance and reduced-motion behavior', () => {
  it.each([
    [1366, 768],
    [1280, 720],
    [768, 1024],
    [390, 844],
  ])('scrolls focused invalid fields clear of sticky header and sticky footer at %dx%d', (width, height) => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });

    document.body.innerHTML = `
      <header class="cms-topbar" id="hdr"></header>
      <div data-field-wrapper="true" id="wrap">
        <input data-field-key="campus.display_name" id="inp" />
      </div>
      <div data-sticky-actions="true" id="ftr"></div>
    `;

    const hdr = document.getElementById('hdr');
    const wrap = document.getElementById('wrap');
    const inp = document.getElementById('inp');
    const ftr = document.getElementById('ftr');

    hdr.getBoundingClientRect = () => ({ top: 0, bottom: 64, height: 64, width });
    ftr.getBoundingClientRect = () => ({ top: height - 92, bottom: height, height: 92, width });
    // Simulate field obscured behind sticky footer (e.g., 1,127px down on a 720px viewport)
    wrap.getBoundingClientRect = () => ({ top: height + 300, bottom: height + 380, height: 80, width: width - 32 });

    const scrollByMock = vi.fn();
    window.scrollBy = scrollByMock;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    const focusSpy = vi.spyOn(inp, 'focus');

    const ok = scrollFieldIntoSafeView('campus.display_name');
    expect(ok).toBe(true);
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    expect(scrollByMock).toHaveBeenCalledTimes(1);
    const arg = scrollByMock.mock.calls[0][0];
    expect(arg.top).toBeGreaterThan(0);
    expect(arg.behavior).toBe('auto'); // respects prefers-reduced-motion: reduce
  });
});
