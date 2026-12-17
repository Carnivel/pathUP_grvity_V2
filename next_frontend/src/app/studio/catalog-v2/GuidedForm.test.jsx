import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import GuidedForm, { academicDates } from './GuidedForm';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace }),
}));
vi.mock('@/lib/studioApi', () => ({ studioApi: { catalogV2: vi.fn(), uploadAsset: vi.fn() } }));

const open = workflow => render(<StudioUserContext.Provider value="editor">
  <GuidedForm workflow={workflow} />
</StudioUserContext.Provider>);
const change = (name, value) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const click = name => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  studioApi.catalogV2.mockReset().mockImplementation(async (path, body) => {
    if (body) return { id: 123 };
    if (path.includes('capabilities')) return { edit: true };
    const params = new URLSearchParams(path);
    const kind = params.get('geography_kind') || params.get('kind');
    const title = { course: 'BCA', campus: 'Kochi', country: 'India', academic_year: '2026–27' }[kind] || kind;
    return { results: [{ public_key: kind + '-id', fields: { title } }], count: 1 };
  });
});

describe('Studio entry', () => {
  it('recovers a campus after refresh and preserves campus links and image', async () => {
    const first = open('college');
    await screen.findByLabelText(/Official institution name/);
    change(/Official institution name/, 'Sample College');
    expect(screen.getByLabelText(/Display name/).value).toBe('Sample College');
    change(/Institution type/, 'institution');
    click('Continue');
    await screen.findByDisplayValue('India');
    change(/Campus name/, 'Main Campus');
    expect(screen.queryByLabelText(/Latitude|Longitude|Campus code/)).toBeNull();
    change(/Google Maps location link/, 'https://maps.app.goo.gl/example');
    change(/YouTube video link/, 'https://youtu.be/abcdefghijk');
    studioApi.uploadAsset.mockResolvedValueOnce({ url: '/v2-media/cms/assets/2026/12/campus.jpg' });
    fireEvent.change(screen.getByLabelText(/Campus photo/), { target: { files: [new File(['photo'], 'test.jpg', { type: 'image/jpeg' })] } });
    await screen.findByAltText('Campus preview');
    change(/Campus name/, 'Kochi Campus');
    first.unmount();
    open('college');
    await screen.findByDisplayValue('https://maps.app.goo.gl/example');
    expect(screen.getByLabelText(/YouTube video link/).value).toBe('https://youtu.be/abcdefghijk');
    expect(screen.getByAltText('Campus preview').getAttribute('src')).toMatch(/campus.jpg$/);
    expect(screen.getByLabelText(/Campus name/).value).toBe('Kochi Campus');
    expect(studioApi.catalogV2.mock.calls.every(([, body]) => !body)).toBe(true);
  });

  it('fits three offerings into a new college draft and rejects duplicate variants', async () => {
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
    expect((await screen.findByLabelText(/Page URL/)).value).toBe('kochi-campus');
    click('Continue');
    fireEvent.click(screen.getByLabelText(/Add courses offered/));
    await screen.findByRole('option', { name: 'BCA' });
    change(/^Course \*/, 'course-id');
    change(/Study mode/, 'full_time');
    change(/Offering status/, 'active');
    click('+ Add another course');
    await waitFor(() => expect(screen.getByText('Complete')).toBeTruthy());
    expect(screen.getByText('+ Add another course')).toBeTruthy();
    const courseSelect = screen.getByLabelText(/^Course \*/);
    expect(document.activeElement).toBe(courseSelect);
    fireEvent.change(courseSelect, { target: { value: 'course-id' } });
    click('Continue');
    await screen.findByText(/Course 2 duplicates Course 1/i);
    expect(screen.getByLabelText(/Study mode/).getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(screen.getByLabelText(/Study mode/), { target: { value: 'part_time' } });
    expect(screen.queryByText(/Course 2 duplicates Course 1/i)).toBeNull();
    click('+ Add another course');
    await screen.findByRole('option', { name: 'BCA' });
    change(/^Course \*/, 'course-id');
    change(/Study mode/, 'online');
    click('Continue');
    await screen.findByText(/Attach supporting documents/i);
    click('Review draft');
    click('Save draft');
    await waitFor(() => expect(studioApi.catalogV2.mock.calls.some(([, body]) => body)).toBe(true));
    const records = studioApi.catalogV2.mock.calls.find(([, body]) => body)[1].payload.targets;
    expect(records.map(item => item.kind)).toEqual(['organization', 'campus', 'public_route', 'offering', 'offering', 'offering']);
    expect(records.slice(3).every(item => item.fields.campus_id === records[1].object_key)).toBe(true);
  });

  it('links fees to the new offering and creates only a guided draft', async () => {
    open('offering');
    await screen.findByRole('option', { name: 'BCA' });
    change(/^Campus \*/, 'campus-id');
    change(/^Course \*/, 'course-id');
    change(/Study mode/, 'full_time');
    change(/Offering status/, 'active');
    click('3 yr');
    click('Continue');
    fireEvent.click(screen.getByLabelText('Add fees for this course'));
    await screen.findByRole('option', { name: 'fee_audience' });
    change(/Academic year/, 'academic_year-id');
    expect(screen.getByLabelText(/Admission year/).value).toBe('academic_year-id');
    change(/Admission category/, 'fee_audience-id');
    change(/Year of study/, 'year-1');
    expect(screen.getByLabelText(/Valid from/).value).toBe('2026-06-01');
    expect(screen.getByLabelText(/Valid until/).value).toBe('2027-06-01');
    change(/Valid from/, '2026-06-15');
    change(/Payment frequency/, 'year');
    change(/Amount status/, 'known');
    change(/^Amount \*/, '45000');
    change(/Mandatory fee/, 'true');
    change(/Refundable/, 'false');
    click('Continue');
    await screen.findByText(/Attach supporting documents/i);
    click('Review draft');
    expect(screen.getAllByText('BCA').length).toBeGreaterThan(0);
    click('Save draft');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/studio/catalog-v2/123'));
    const writes = studioApi.catalogV2.mock.calls.filter(([, body]) => body);
    expect(writes).toHaveLength(1);
    const [, body] = writes[0];
    expect(body).toMatchObject({ operation: 'create', guided: true });
    const [offering, schedule, component] = body.payload.targets;
    expect(offering.fields).toMatchObject({ course_id: 'course-id', duration_months: 36 });
    expect(schedule.fields.offering_id).toBe(offering.object_key);
    expect(component.fields).toMatchObject({ schedule_id: schedule.object_key, amount: '45000', refundable_flag: false });
    expect(sessionStorage.length).toBe(0);
  });
});

it('defaults fees across the June academic year boundary', () => {
  expect(academicDates('', new Date(2026, 4, 31))).toEqual({ effective_from: '2025-06-01', effective_to: '2026-06-01' });
  expect(academicDates('', new Date(2026, 5, 1))).toEqual({ effective_from: '2026-06-01', effective_to: '2027-06-01' });
  expect(academicDates('2028–2029').effective_from).toBe('2028-06-01');
});
