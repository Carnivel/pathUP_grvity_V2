import { OWNERSHIP_OPTIONS } from '@/lib/catalogMode';
import {
  decimalToMinorUnits,
  formatCurrencyAmount,
  minorUnitsToDecimalString,
  parseCurrencyInput,
} from './currency';
import {
  AFFILIATION_ROLE_LABELS,
  COUNTRY_OPTIONS,
  EXTRA_FIELD_LABELS,
  LANGUAGE_OPTIONS,
  MODE_LABELS,
  OFFERING_STATUS_LABELS,
  ORGANIZATION_KIND_LABELS,
  ROUTE_STATE_LABELS,
  STUDY_YEAR_OPTIONS,
  formatCountryLabel,
  formatDeliveryVariantLabel,
  formatFeeVariantLabel,
  formatLanguageLabel,
  formatStudyYearLabel,
  formatTariffCodeLabel,
  recordLabel,
} from './presentation';

export const ROOT = '/studio/catalog-v2';
const values = (...keys) => keys.map(key => [key, key.replaceAll('_', ' ')]);
const text = (name, label, required = false, type = 'text') => ({ name, label, required, type });
const pick = (name, label, options, required = true) => ({ name, label, options, required });
const ref = (name, label, kind, required = true, filters = {}) => ({ name, label, kind, required, filters });
const area = (name, label) => text(name, label, false, 'textarea');
const number = (name, label) => ({ ...text(name, label, false, 'number'), inputMode: 'numeric' });
const date = (name, label, required = false) => text(name, label, required, 'date');
const bool = [['true', 'Yes'], ['false', 'No']];

export function parseIsoDateParts(textValue) {
  if (typeof textValue !== 'string') return null;
  const trimmed = textValue.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const [year, month, day] = trimmed.split('-').map(Number);
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

export function isValidIsoDate(textValue) {
  return Boolean(parseIsoDateParts(textValue));
}

export function addDaysIso(textValue, days) {
  const parts = parseIsoDateParts(textValue);
  if (!parts) return undefined;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  if (dt.getUTCFullYear() < 1 || dt.getUTCFullYear() > 9999) return undefined;
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateTimeLocalParts(textValue) {
  if (typeof textValue !== 'string') return null;
  const trimmed = textValue.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/);
  if (!match) return null;
  const dateParts = parseIsoDateParts(match[1]);
  if (!dateParts) return null;
  const hour = Number(match[2]);
  const minute = Number(match[3]);
  const second = match[4] != null ? Number(match[4]) : 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return null;
  return { ...dateParts, hour, minute, second };
}

export function addMinutesDateTimeLocal(textValue, minutes) {
  const parts = parseDateTimeLocalParts(textValue);
  if (!parts) return undefined;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute + minutes));
  if (dt.getUTCFullYear() < 1 || dt.getUTCFullYear() > 9999) return undefined;
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mm = String(dt.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function formatReadableDate(value) {
  if (!value) return '—';
  const str = String(value).trim();
  const parts = parseIsoDateParts(str);
  if (parts) {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day)));
  }
  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return str;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(dt);
}

export function formatReadableDateTime(value) {
  if (!value) return '—';
  const str = String(value).trim();
  const localParts = parseDateTimeLocalParts(str);
  const dt = localParts
    ? new Date(localParts.year, localParts.month - 1, localParts.day, localParts.hour, localParts.minute, localParts.second)
    : new Date(str);
  if (Number.isNaN(dt.getTime())) return str;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: localParts ? undefined : 'Asia/Kolkata',
  }).format(dt);
}

export function formatDurationReview(months) {
  if (months == null || months === '') return '—';
  const num = Number(months);
  if (!Number.isInteger(num) || num <= 0) return String(months);
  const years = Math.floor(num / 12);
  const remMonths = num % 12;
  if (years === 0) {
    return `${num} ${num === 1 ? 'month' : 'months'}`;
  }
  const yearPart = `${years} ${years === 1 ? 'year' : 'years'}`;
  const monthPart = remMonths > 0 ? ` ${remMonths} ${remMonths === 1 ? 'month' : 'months'}` : '';
  return `${yearPart}${monthPart} (${num} ${num === 1 ? 'month' : 'months'})`;
}

export const FIELDS = {
  organization: [
    text('legal_name', 'Official institution name', true),
    text('display_name', 'Display name', true),
    pick('organization_kind', 'Institution type', [
      ['institution', ORGANIZATION_KIND_LABELS.institution],
      ['university', ORGANIZATION_KIND_LABELS.university],
      ['awarding_body', ORGANIZATION_KIND_LABELS.awarding_body],
    ]),
    { name: 'country_code', label: 'Country', required: true, type: 'country_select', options: COUNTRY_OPTIONS },
    { ...number('established_year', 'Established year'), min: 1, max: 9999, placeholder: 'e.g. 1995' },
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
    { ...text('postal_code', 'Postal code'), maxLength: 16, placeholder: 'e.g. 682001' },
    { ...text('latitude', 'Latitude'), inputMode: 'decimal', placeholder: 'e.g. 9.931233' },
    { ...text('longitude', 'Longitude'), inputMode: 'decimal', placeholder: 'e.g. 76.267304' },
    { ...number('established_year', 'Campus established year'), min: 1, max: 9999, placeholder: 'e.g. 2005' },
    text('website_url', 'Campus website', false, 'url'),
    text('public_email', 'Public contact email', false, 'email'),
    text('public_phone', 'Public contact phone'),
    text('maps_url', 'Google Maps location link', false, 'url'),
    text('campus_image', 'Campus photo'),
    text('youtube_url', 'YouTube video link', false, 'url'),
  ],
  affiliation: [
    ref('campus_id', 'Campus', 'campus'),
    ref('awarding_org_id', 'Affiliating or awarding institution', 'organization'),
    pick('role', 'Affiliation role', [
      ['affiliating', AFFILIATION_ROLE_LABELS.affiliating],
      ['awarding', AFFILIATION_ROLE_LABELS.awarding],
    ]),
    date('start_on', 'Start date', true), date('end_on', 'End date'),
    text('affiliation_code', 'Affiliation code'),
  ],
  course: [
    text('title', 'Course title', true),
    ref('degree_id', 'Degree', 'degree'),
    ref('discipline_id', 'Discipline', 'discipline', true, { stream_id: '@stream' }),
    { ...number('standard_duration_months', 'Standard duration in months'), min: 1, max: 600, placeholder: 'e.g. 36' },
    area('overview', 'Course overview'),
  ],
  offering: [
    ref('campus_id', 'Campus', 'campus'),
    ref('course_id', 'Course', 'course'),
    pick('mode_code', 'Study mode', [
      ['full_time', MODE_LABELS.full_time],
      ['part_time', MODE_LABELS.part_time],
      ['distance', MODE_LABELS.distance],
      ['online', MODE_LABELS.online],
      ['hybrid', MODE_LABELS.hybrid],
    ]),
    text('delivery_variant_code', 'Delivery variant (Advanced)', true),
    pick('offering_status', 'Offering status', [
      ['active', OFFERING_STATUS_LABELS.active],
      ['suspended', OFFERING_STATUS_LABELS.suspended],
      ['withdrawn', OFFERING_STATUS_LABELS.withdrawn],
    ]),
    text('official_title', 'Campus-specific course title'),
    { ...number('duration_months', 'Duration in months'), min: 1, max: 600, placeholder: 'e.g. 36' },
    { name: 'language_code', label: 'Medium of instruction', required: false, type: 'language_select', options: LANGUAGE_OPTIONS },
    ref('first_year_id', 'First academic year', 'academic_year', false),
    ref('last_year_id', 'Last academic year', 'academic_year', false),
  ],
  fee_schedule: [
    ref('offering_id', 'Course at this campus', 'offering'),
    ref('academic_year_id', 'Academic year', 'academic_year'),
    ref('cohort_year_id', 'Admission year', 'academic_year'),
    ref('fee_audience_id', 'Admission category / quota', 'fee_audience'),
    { name: 'study_year_scope', label: 'Year of study', required: true, type: 'study_year_select', options: STUDY_YEAR_OPTIONS },
    text('tariff_code', 'Fee plan ID (Advanced)', true),
    text('currency', 'Currency', true),
    date('effective_from', 'Valid from', true), date('effective_to', 'Valid until'),
  ],
  fee_component: [
    ref('schedule_id', 'Fee schedule', 'fee_schedule'),
    text('component_code', 'Fee type', true),
    text('variant_code', 'Fee variant (Advanced)', true),
    pick('billing_unit', 'Payment frequency', [
      ['year', 'Annual'], ['semester', 'Semester'], ['full_program', 'Full program'], ['one_time', 'One-time'],
      ['term', 'Per term'], ['month', 'Monthly'],
    ]),
    pick('status', 'Amount status', [
      ['known', 'Exact amount known'], ['confirmed_zero', 'Confirmed zero'], ['unknown', 'Unknown'], ['on_enquiry', 'On enquiry'],
    ]),
    { ...text('amount', 'Amount', true), show: fields => fields.status === 'known', inputMode: 'decimal', isCurrency: true },
    { ...number('cadence_count', 'Number of payments'), min: 1, max: 32767, show: fields => ['semester', 'term', 'month'].includes(fields.billing_unit) },
    pick('required_flag', 'Mandatory fee', bool),
    pick('refundable_flag', 'Refundable', bool),
    area('description', 'Description'),
  ],
  admission_scope: [
    ref('offering_id', 'Course at this campus', 'offering'),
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
  college: ['Add college', 'Create a campus under an existing institution or register both together.'],
  course: ['Add course', 'Create a general course template for one degree and discipline.'],
  offering: ['Add course at this campus', 'Choose a published campus and course, then add study details and optional fees.'],
  fees: ['Add fee schedule', 'Choose a course at a campus, then enter the fees and payment frequency.'],
  affiliation: ['Add affiliation', 'Link a campus to an affiliating university or awarding body.'],
  admission_scope: ['Add admission scope', 'Specify the campus course, counselling cycle, and seat scheme.'],
  admission_window: ['Add admission window', 'Record an application stage and its official dates.'],
  admission_requirement: ['Add eligibility requirement', 'Record the eligibility rules from the official brochure.'],
  intake: ['Add seat intake', 'Record sanctioned, announced, or available seats for an admission scope.'],
  campus_content: ['Add campus content', 'Add a public campus overview or content section.'],
  campus_facility: ['Add campus facility', 'Record verified availability of a campus facility.'],
  accreditation_award: ['Add accreditation', 'Record an accreditation award, its status, and validity dates.'],
  entity_alias: ['Add institution name', 'Record an alternative or former institutional name.'],
};

export const EDITABLE = new Set(Object.keys(FIELDS));
export const label = value => String(value ?? '').replace(/_/g, ' ').replace(/^./, character => character.toUpperCase());
export const fieldLabel = (kind, name) => FIELDS[kind]?.find(field => field.name === name)?.label || EXTRA_FIELD_LABELS[name] || label(name.replace(/_id$/, ''));

const FEE_COMPONENT_FRIENDLY_NAMES = {
  tuition: 'Tuition',
  admission: 'Admission fee',
  registration: 'Registration fee',
  exam: 'Examination fee',
  laboratory: 'Laboratory fee',
  library: 'Library fee',
  hostel: 'Hostel fee',
  transport: 'Transport fee',
  caution_deposit: 'Caution deposit',
  deposit: 'Caution deposit',
  development: 'Development fee',
};

export function rowLabel(row, referenceLabels = {}) {
  const fields = row?.fields || {};
  const related = row?.reference_labels || {};
  const courseName = related.course_id || referenceLabels[fields.course_id];
  const campusName = related.campus_id || referenceLabels[fields.campus_id];
  const offeringName = related.offering_id || referenceLabels[fields.offering_id];
  const yearName = related.academic_year_id || referenceLabels[fields.academic_year_id];
  const audienceName = related.fee_audience_id || referenceLabels[fields.fee_audience_id];
  const facilityName = related.facility_id || referenceLabels[fields.facility_id];
  const selfLabel = row?.object_key ? referenceLabels[row.object_key] : null;
  const direct = fields.display_name || fields.title || fields.legal_name || fields.label || fields.name || fields.official_title ||
    [courseName, campusName].filter(Boolean).join(' at ') ||
    selfLabel ||
    (fields.start_year && fields.end_year ? [fields.start_year, fields.end_year].join('–') : null);
  if (direct) return direct;

  if (row?.kind === 'fee_schedule' || fields.offering_id || fields.study_year_scope) {
    const studyYear = fields.study_year_scope ? formatStudyYearLabel(fields.study_year_scope) : '';
    const schedLabel = [offeringName, yearName, audienceName, studyYear].filter(Boolean).join(' · ');
    if (schedLabel) return schedLabel;
  }
  if (fields.component_code) {
    return FEE_COMPONENT_FRIENDLY_NAMES[fields.component_code] || label(fields.component_code);
  }
  return fields.pathway_code || fields.stage_code || fields.requirement_code || fields.normalized_path ||
    (fields.tariff_code ? formatTariffCodeLabel(fields.tariff_code) : null) ||
    fields.award_key || fields.milestone_code || facilityName || fields.content_code ||
    fields.code || fields.scheme_code || (row?.kind ? recordLabel(row.kind) : 'Catalog record');
}

export function pageSlug(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 160).replace(/^-|-$/g, '');
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function reviewValue(kind, name, value, names = {}, context = {}) {
  if (name === 'campus_gallery' && value) return String(value.photos.length) + ' photos · ' + value.videos.length + ' videos';
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (['required_flag', 'refundable_flag', 'is_canonical'].includes(name)) {
    if (String(value).toLowerCase() === 'true') return 'Yes';
    if (String(value).toLowerCase() === 'false') return 'No';
  }
  const field = FIELDS[kind]?.find(item => item.name === name);
  if (field?.kind || ['object_id', 'canonical_group'].includes(name)) {
    if (names[value]) return names[value];
    if (context.technical && UUID_REGEX.test(String(value))) return String(value);
    return 'Linked ' + recordLabel(field?.kind || 'record').toLowerCase();
  }
  if (name === 'language_code') return formatLanguageLabel(value);
  if (name === 'study_year_scope') return formatStudyYearLabel(value);
  if (name === 'country_code') return formatCountryLabel(value);
  if (name === 'delivery_variant_code') return formatDeliveryVariantLabel(value);
  if (name === 'variant_code') return formatFeeVariantLabel(value);
  if (name === 'tariff_code') return formatTariffCodeLabel(value);
  if (name === 'route_state') return ROUTE_STATE_LABELS[value] || label(value);
  if (name === 'component_code') return FEE_COMPONENT_FRIENDLY_NAMES[value] || label(value);

  const choice = field?.options?.find(([key]) => key === value);
  if (choice) return label(choice[1]);
  if (kind === 'fee_component' && name === 'amount') {
    return formatCurrencyAmount(value, context.currency || 'INR');
  }
  if (name.endsWith('duration_months')) {
    return formatDurationReview(value);
  }
  if (field?.type === 'date' || isValidIsoDate(String(value))) {
    return formatReadableDate(value);
  }
  if (field?.type === 'datetime-local' || name === 'effective_at') {
    return formatReadableDateTime(value);
  }
  if (!context.technical && UUID_REGEX.test(String(value))) {
    return names[value] || 'Linked record';
  }
  return String(value);
}

export function formValue(field, raw, context = {}) {
  if (raw === '' || raw == null) return null;
  if (field.type === 'number') return Number(raw);
  if (field.type === 'datetime-local') return new Date(raw).toISOString();
  if (['required_flag', 'refundable_flag'].includes(field.name)) return String(raw) === 'true';
  if (['country_code', 'currency'].includes(field.name)) return raw.trim().toUpperCase();
  if (field.isCurrency || field.name === 'amount') {
    const parsed = parseCurrencyInput(raw, context.currency || 'INR', { allowZero: true });
    if (parsed.valid) return parsed.canonical;
  }
  return typeof raw === 'string' ? raw.trim() : raw;
}

export function normalizeDateInputs(kind, fields = {}) {
  return Object.fromEntries(Object.entries(fields || {}).map(([name, value]) => {
    if (value && FIELDS[kind]?.find(field => field.name === name)?.type === 'datetime-local') {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
        return [name, date.toISOString().slice(0, 16)];
      }
    }
    return [name, value];
  }));
}

export function canonicalFieldValue(kind, name, raw, context = {}) {
  const field = FIELDS[kind]?.find(item => item.name === name) || { name };
  if (raw === '' || raw == null) return null;
  const val = formValue(field, raw, context);
  if (val === null) return null;
  if (field.type === 'datetime-local') {
    const ms = Date.parse(val);
    return Number.isNaN(ms) ? String(val) : new Date(ms).toISOString();
  }
  if (kind === 'fee_component' && name === 'amount') {
    const minor = decimalToMinorUnits(val);
    if (minor !== null) return minorUnitsToDecimalString(minor);
  }
  return val;
}

export function stripTariffUnit(tariffCode, billingUnit) {
  if (!tariffCode || !billingUnit) return tariffCode || '';
  const suffix = '-' + billingUnit;
  return tariffCode.endsWith(suffix) ? tariffCode.slice(0, -suffix.length) : tariffCode;
}

export function fieldsEqual(kind, name, a, b, context = {}) {
  return canonicalFieldValue(kind, name, a, context) === canonicalFieldValue(kind, name, b, context);
}

export function givenFields(kind, fields, base, context = {}) {
  const values = {};
  for (const field of FIELDS[kind] || []) {
    if (field.show && !field.show(fields)) continue;
    if (!Object.hasOwn(fields, field.name)) continue;
    const value = formValue(field, fields[field.name], context);
    if (base) {
      const baseValue = base[field.name] ?? null;
      if (!fieldsEqual(kind, field.name, value, baseValue)) values[field.name] = value;
    } else if (value !== null) {
      values[field.name] = value;
    }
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

export function target(kind, key, fields, baseVersion = null, action = baseVersion ? 'update' : 'create', extraMeta = {}) {
  return {
    kind,
    object_key: key,
    action,
    base_version_id: baseVersion,
    fields,
    claims: {},
    ...(extraMeta.effective_from ? { effective_from: extraMeta.effective_from } : {}),
    ...(extraMeta.effective_to ? { effective_to: extraMeta.effective_to } : {}),
    ...(extraMeta.restore_version_id != null ? { restore_version_id: extraMeta.restore_version_id } : {}),
  };
}

export function newFeeTargets({
  scheduleKey,
  componentKey,
  offeringKey,
  scheduleInputs,
  componentInputs,
  scheduleExtra = {},
  componentExtra = {},
  scheduleMeta = {},
  componentMeta = {},
  rawTariffCode = null,
}) {
  const schedule = { ...scheduleExtra, ...givenFields('fee_schedule', scheduleInputs) };
  const currency = schedule.currency || 'INR';
  const component = { ...componentExtra, ...givenFields('fee_component', componentInputs, null, { currency }) };
  if (!schedule.tariff_code?.trim() || !component.billing_unit) throw new Error('Enter a fee plan ID and choose a payment frequency.');
  const tariff = rawTariffCode || (schedule.tariff_code.endsWith('-' + component.billing_unit)
    ? schedule.tariff_code
    : schedule.tariff_code + '-' + component.billing_unit);
  if (tariff.length > 64) throw new Error('Shorten the fee plan ID so the payment frequency fits within 64 characters.');
  if (component.status === 'known') {
    const parsed = parseCurrencyInput(component.amount, currency, { allowZero: false });
    if (!parsed.valid) {
      throw new Error(parsed.error || 'Enter a positive amount with up to two decimal places, or choose Confirmed zero.');
    }
    component.amount = parsed.canonical;
  }
  return [
    target('fee_schedule', scheduleKey, { ...schedule, offering_id: offeringKey || schedule.offering_id, tariff_code: tariff },
      scheduleMeta.base_version_id ?? null, scheduleMeta.action ?? 'create', scheduleMeta),
    target('fee_component', componentKey, { ...component, schedule_id: scheduleKey },
      componentMeta.base_version_id ?? null, componentMeta.action ?? 'create', componentMeta),
  ];
}

export async function routeTarget(key, kind, owner, slug, at, extraMeta = {}, extraFields = {}) {
  const path = '/' + (kind === 'campus' ? 'colleges' : 'courses') + '/' + slug;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(path));
  const pathHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return target('public_route', key, {
    site: 'main',
    ...extraFields,
    normalized_path: path,
    path_hash: pathHash,
    object_id: owner,
    route_state: extraFields.route_state || 'serve',
    effective_at: at,
    canonical_group: owner,
    is_canonical: extraFields.is_canonical ?? true,
  }, extraMeta.base_version_id ?? null, extraMeta.action ?? 'create', extraMeta);
}

export function applyEvidence(targets, locators, baselineClaims = {}, baselineFieldsByKey = {}) {
  return targets.map(record => {
    const baseFields = baselineFieldsByKey[record.object_key];
    return {
      ...record,
      claims: Object.fromEntries(Object.keys(record.fields).flatMap(name => {
        const claimKey = record.object_key + '/' + name;
        const hasExplicit = Object.hasOwn(locators, claimKey);
        const selection = locators[claimKey];
        if (hasExplicit) {
          if (!selection) return [];
          if (typeof selection === 'object' && selection.value_digest && baseFields) {
            if (!fieldsEqual(record.kind, name, record.fields[name], baseFields[name])) return [];
          }
          return [[name, typeof selection === 'object' ? selection : { locator_id: Number(selection) }]];
        }
        const prior = baselineClaims[claimKey];
        if (prior && baseFields && fieldsEqual(record.kind, name, record.fields[name], baseFields[name])) {
          return [[name, prior]];
        }
        return [];
      })),
    };
  });
}
