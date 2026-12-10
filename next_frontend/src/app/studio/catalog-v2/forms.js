import { OWNERSHIP_OPTIONS } from '@/lib/catalogMode';

export const ROOT = '/studio/catalog-v2';
const values = (...keys) => keys.map(key => [key, key.replaceAll('_', ' ')]);
const text = (name, label, required = false, type = 'text') => ({ name, label, required, type });
const pick = (name, label, options, required = true) => ({ name, label, options, required });
const ref = (name, label, kind, required = true, filters = {}) => ({ name, label, kind, required, filters });
const area = (name, label) => text(name, label, false, 'textarea');
const number = (name, label) => text(name, label, false, 'number');
const date = (name, label, required = false) => text(name, label, required, 'date');
const bool = values('true', 'false');

export const FIELDS = {
  organization: [
    text('legal_name', 'Official institution name', true),
    text('display_name', 'Display name', true),
    pick('organization_kind', 'Institution classification', values('institution', 'university', 'awarding_body')),
    text('country_code', 'Country code (two letters)', true),
    number('established_year', 'Established year'),
    text('website_url', 'Official website', false, 'url'),
  ],
  campus: [
    ref('organization_id', 'Institution', 'organization'),
    text('display_name', 'Campus name', true),
    text('campus_code', 'Campus code', true),
    pick('ownership_type', 'Ownership', OWNERSHIP_OPTIONS),
    ref('country_id', 'Country', 'geography', true, { kind: 'country' }),
    ref('state_id', 'State', 'geography', true, { kind: 'state', parent_id: '@country_id' }),
    ref('district_id', 'District', 'geography', false, { kind: 'district', parent_id: '@state_id' }),
    ref('city_id', 'City', 'geography', false, { kind: 'city', parent_id: '@district_id' }),
    text('address_line1', 'Address'),
    text('address_line2', 'Address line 2'),
    text('postal_code', 'Postal code'),
    text('latitude', 'Latitude'),
    text('longitude', 'Longitude'),
    number('established_year', 'Campus established year'),
    text('website_url', 'Campus website', false, 'url'),
    text('public_email', 'Public contact email', false, 'email'),
    text('public_phone', 'Public contact phone'),
  ],
  affiliation: [
    ref('campus_id', 'Campus', 'campus'),
    ref('awarding_org_id', 'Affiliating or awarding institution', 'organization'),
    pick('role', 'Affiliation role', values('affiliating', 'awarding')),
    date('start_on', 'Start date', true), date('end_on', 'End date'),
    text('affiliation_code', 'Affiliation code'),
  ],
  course: [
    text('title', 'Course title', true),
    ref('degree_id', 'Degree', 'degree'),
    ref('discipline_id', 'Discipline', 'discipline', true, { stream_id: '@stream' }),
    number('standard_duration_months', 'Standard duration in months'),
    area('overview', 'Course overview'),
  ],
  offering: [
    ref('campus_id', 'Campus', 'campus'), ref('course_id', 'Course definition', 'course'),
    pick('mode_code', 'Study mode', values('full_time', 'part_time', 'distance', 'online', 'hybrid')),
    text('delivery_variant_code', 'Delivery variant code', true),
    pick('offering_status', 'Offering status', values('active', 'suspended', 'withdrawn')),
    text('official_title', 'Campus-specific course title'),
    number('duration_months', 'Duration in months'),
    text('language_code', 'Language code'),
    ref('first_year_id', 'First academic year', 'academic_year', false),
    ref('last_year_id', 'Last academic year', 'academic_year', false),
  ],
  fee_schedule: [
    ref('offering_id', 'Course offering', 'offering'),
    ref('academic_year_id', 'Academic year', 'academic_year'),
    ref('cohort_year_id', 'Cohort year', 'academic_year'),
    ref('fee_audience_id', 'Fee audience and quota', 'fee_audience'),
    text('study_year_scope', 'Study year scope', true),
    text('tariff_code', 'Tariff code', true),
    text('currency', 'Currency (three letters)', true),
    date('effective_from', 'Effective from', true), date('effective_to', 'Effective until'),
  ],
  fee_component: [
    ref('schedule_id', 'Fee schedule', 'fee_schedule'),
    text('component_code', 'Component code', true),
    text('variant_code', 'Component variant code', true),
    pick('billing_unit', 'Billing basis', [
      ['year', 'Annual'], ['semester', 'Semester'], ['full_program', 'Full program'], ['one_time', 'One-time'],
      ['term', 'Per term'], ['month', 'Monthly'],
    ]),
    pick('status', 'Amount status', [
      ['known', 'Verified amount'], ['confirmed_zero', 'Confirmed zero'], ['unknown', 'Unknown'], ['on_enquiry', 'On enquiry'],
    ]),
    { ...text('amount', 'Amount', true), show: fields => fields.status === 'known', inputMode: 'decimal' },
    number('cadence_count', 'Number of billing periods'),
    pick('required_flag', 'Required charge', bool),
    pick('refundable_flag', 'Refundable', bool),
    area('description', 'Description'),
  ],
  admission_scope: [
    ref('offering_id', 'Course offering', 'offering'),
    ref('counselling_cycle_id', 'Counselling cycle', 'counselling_cycle'),
    ref('seat_scheme_id', 'Seat scheme', 'seat_scheme'), ref('seat_class_id', 'Seat class', 'seat_class'),
    text('pathway_code', 'Admission pathway code', true),
    text('official_program_code', 'Official program code'),
  ],
  admission_window: [
    ref('scope_id', 'Admission scope', 'admission_scope'),
    text('stage_code', 'Admission stage code', true),
    { ...number('occurrence', 'Occurrence'), required: true },
    text('opens_at', 'Opens', false, 'datetime-local'),
    text('closes_at', 'Closes', false, 'datetime-local'),
    text('official_application_url', 'Official application URL', false, 'url'),
    area('details', 'Admission details'),
  ],
  admission_requirement: [
    ref('scope_id', 'Admission scope', 'admission_scope'),
    text('group_code', 'Eligibility group code', true), text('requirement_code', 'Requirement code', true),
    pick('operator_code', 'Requirement type', [['source_text', 'Official eligibility text']]),
    { ...area('source_text', 'Eligibility from the source'), required: true },
  ],
  intake: [
    ref('admission_scope_id', 'Admission scope', 'admission_scope'),
    pick('intake_type', 'Intake type', values('sanctioned', 'announced', 'available')),
    text('milestone_code', 'Reporting milestone code', true),
    { ...number('seats', 'Seats'), min: 0, max: 2147483647, required: true },
    date('as_of_date', 'Reported as of', true),
  ],
  campus_content: [
    ref('campus_id', 'Campus', 'campus'),
    text('locale', 'Language tag', true),
    text('content_code', 'Content section code', true),
    text('title', 'Section heading'),
    { ...area('body', 'Public campus content'), required: true },
  ],
  campus_facility: [
    ref('campus_id', 'Campus', 'campus'), ref('facility_id', 'Facility', 'facility'),
    pick('availability', 'Availability', values('available', 'limited', 'unavailable')),
    date('verified_on', 'Verified on', true),
  ],
  accreditation_award: [
    ref('subject_id', 'Campus', 'campus'),
    ref('scheme_id', 'Accreditation scheme', 'accreditation_scheme', true, { scope_kind: 'campus' }),
    text('award_key', 'Award reference', true),
    pick('award_status', 'Award status', values('active', 'expired', 'revoked', 'suspended')),
    text('grade_code', 'Grade'), text('score', 'Score'), text('certificate_ref', 'Certificate reference'),
    date('valid_from', 'Valid from', true), date('valid_to', 'Valid until'),
  ],
  entity_alias: [
    ref('object_id', 'Institution', 'organization'),
    pick('alias_type', 'Name type', values('alternative_name', 'former_name', 'abbreviation', 'transliteration')),
    text('label', 'Alternate name', true), text('locale', 'Language tag', true),
    date('valid_from', 'Valid from', true), date('valid_to', 'Valid until'),
  ],
};

export const WORKFLOWS = {
  college: ['Add college', 'Create a campus under an existing institution or propose both records together.'],
  course: ['Add course', 'Create a reusable course definition for one degree and discipline.'],
  offering: ['Add course offering', 'Link an effective campus and course definition.'],
  fees: ['Add fee schedules', 'Create a separate schedule for each billing basis using verified amounts.'],
  affiliation: ['Add affiliation', 'Link a campus to an affiliated or awarding institution.'],
  admission_scope: ['Add admission scope', 'Specify the approved offering, cycle, and seat scope.'],
  admission_window: ['Add admission window', 'Record an application stage and its official dates.'],
  admission_requirement: ['Add eligibility requirement', 'Record the eligibility language in the official source.'],
  intake: ['Add seat intake', 'Record sanctioned, announced, or available seats for an admissions scope.'],
  campus_content: ['Add campus content', 'Propose a public campus overview or content section.'],
  campus_facility: ['Add campus facility', 'Record verified availability of an existing facility classification.'],
  accreditation_award: ['Add accreditation', 'Record an award, its status and its validity dates.'],
  entity_alias: ['Add institution name', 'Record an alternative or former institutional name.'],
};

export const EDITABLE = new Set(Object.keys(FIELDS));
export const label = value => String(value ?? '').replace(/_/g, ' ').replace(/^./, character => character.toUpperCase());
export const fieldLabel = (kind, name) => FIELDS[kind]?.find(field => field.name === name)?.label || ({
  normalized_name: 'Standardized institution name', normalized_path: 'Public address',
  object_id: 'Linked record', effective_at: 'Route effective time', is_canonical: 'Primary public address',
})[name] || label(name.replace(/_id$/, ''));

export function rowLabel(row) {
  const fields = row?.fields || {};
  const { reference_labels: related = {} } = row || {};
  return fields.display_name || fields.title || fields.legal_name || fields.label || fields.name || fields.official_title ||
    [related.course_id, related.campus_id].filter(Boolean).join(' at ') ||
    (fields.start_year && fields.end_year ? [fields.start_year, fields.end_year].join('–') : null) ||
    fields.pathway_code || fields.stage_code || fields.requirement_code || fields.normalized_path || fields.tariff_code ||
    fields.component_code || fields.award_key || fields.milestone_code || related.facility_id || fields.content_code ||
    fields.code || fields.scheme_code || 'Catalog record';
}

export function formValue(field, raw) {
  if (raw === '' || raw == null) return null;
  if (field.type === 'number') return Number(raw);
  if (field.type === 'datetime-local') return new Date(raw).toISOString();
  if (['required_flag', 'refundable_flag'].includes(field.name)) return String(raw) === 'true';
  if (['country_code', 'currency'].includes(field.name)) return raw.trim().toUpperCase();
  return typeof raw === 'string' ? raw.trim() : raw;
}

export function givenFields(kind, fields, base) {
  const values = {};
  for (const field of FIELDS[kind] || []) {
    if (field.show && !field.show(fields)) continue;
    if (!Object.hasOwn(fields, field.name)) continue;
    const value = formValue(field, fields[field.name]);
    if (base ? value !== (base[field.name] ?? null) : value !== null) values[field.name] = value;
  }
  if (kind === 'organization' && values.legal_name) values.normalized_name = values.legal_name;
  if (kind === 'entity_alias' && values.label) values.normalized_label = values.label;
  if (kind === 'fee_component' && fields.status === 'confirmed_zero' && (!base || base.amount !== '0.00')) values.amount = '0.00';
  if (kind === 'fee_component' && ['unknown', 'on_enquiry'].includes(fields.status) && base?.amount != null) values.amount = null;
  return values;
}

export function stableKey(group, slot) {
  if (!group.current[slot]) group.current[slot] = crypto.randomUUID();
  return group.current[slot];
}

export function target(kind, key, fields, baseVersion = null, action = baseVersion ? 'update' : 'create') {
  return { kind, object_key: key, action, base_version_id: baseVersion, fields, claims: {} };
}

export function newFeeTargets({ scheduleKey, componentKey, offeringKey, scheduleInputs, componentInputs }) {
  const schedule = givenFields('fee_schedule', scheduleInputs);
  const component = givenFields('fee_component', componentInputs);
  if (!schedule.tariff_code?.trim() || !component.billing_unit) throw new Error('Enter a tariff code and choose a billing basis.');
  const tariff = schedule.tariff_code + '-' + component.billing_unit;
  if (tariff.length > 64) throw new Error('Shorten the tariff code so the billing basis fits within 64 characters.');
  if (component.status === 'known' && (!/^\d+(?:\.\d{1,2})?$/.test(component.amount) || Number(component.amount) <= 0)) {
    throw new Error('Enter a positive amount with up to two decimal places, or choose Confirmed zero.');
  }
  return [
    target('fee_schedule', scheduleKey, { ...schedule, offering_id: offeringKey || schedule.offering_id, tariff_code: tariff }),
    target('fee_component', componentKey, { ...component, schedule_id: scheduleKey }),
  ];
}

export async function routeTarget(key, kind, owner, slug, at) {
  const path = '/' + (kind === 'campus' ? 'colleges' : 'courses') + '/' + slug;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(path));
  const pathHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return target('public_route', key, {
    site: 'main', normalized_path: path, path_hash: pathHash, object_id: owner, route_state: 'serve',
    effective_at: at, canonical_group: owner, is_canonical: true,
  });
}

export function applyEvidence(targets, locators) {
  return targets.map(record => ({
    ...record,
    claims: Object.fromEntries(Object.keys(record.fields).flatMap(name => {
      const selection = locators[record.object_key + '/' + name];
      return selection ? [[name, typeof selection === 'object' ? selection : { locator_id: Number(selection) }]] : [];
    })),
  }));
}
