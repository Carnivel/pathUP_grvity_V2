/**
 * Centralised presentation layer for PathUp Studio Catalog V2.
 *
 * Maps backend field names, record kinds, enumeration values, and workflow metadata
 * to plain, brochure-friendly language for non-technical staff while keeping all
 * backend JSON keys, payload shapes, and API values unchanged.
 */

export const RECORD_LABELS = {
  organization: {
    singular: 'Institution',
    plural: 'Institutions',
    create: 'Institution details',
  },
  campus: {
    singular: 'Campus',
    plural: 'Campuses',
    create: 'Campus details',
  },
  course: {
    singular: 'Course',
    plural: 'Courses',
    create: 'Course details',
  },
  offering: {
    singular: 'Course at this campus',
    plural: 'Courses at this campus',
    create: 'Course details',
  },
  fee_schedule: {
    singular: 'Fee schedule',
    plural: 'Fee schedules',
    create: 'Fee applicability',
  },
  fee_component: {
    singular: 'Fee item',
    plural: 'Fee items',
    create: 'Fee details',
  },
  public_route: {
    singular: 'Public page URL',
    plural: 'Public page URLs',
    create: 'Public page URL',
  },
  affiliation: {
    singular: 'Affiliation',
    plural: 'Affiliations',
    create: 'Affiliation details',
  },
  admission_scope: {
    singular: 'Admission scope',
    plural: 'Admission scopes',
    create: 'Admission scope details',
  },
  admission_window: {
    singular: 'Application window',
    plural: 'Application windows',
    create: 'Application window details',
  },
  admission_requirement: {
    singular: 'Eligibility requirement',
    plural: 'Eligibility requirements',
    create: 'Eligibility requirement details',
  },
  intake: {
    singular: 'Seat intake',
    plural: 'Seat intakes',
    create: 'Seat intake details',
  },
  campus_content: {
    singular: 'Campus content',
    plural: 'Campus content',
    create: 'Campus content details',
  },
  campus_facility: {
    singular: 'Campus facility',
    plural: 'Campus facilities',
    create: 'Campus facility details',
  },
  accreditation_award: {
    singular: 'Accreditation',
    plural: 'Accreditations',
    create: 'Accreditation details',
  },
  entity_alias: {
    singular: 'Alternative institution name',
    plural: 'Alternative institution names',
    create: 'Alternative name details',
  },
  degree: {
    singular: 'Degree',
    plural: 'Degrees',
  },
  stream: {
    singular: 'Stream',
    plural: 'Streams',
  },
  discipline: {
    singular: 'Discipline',
    plural: 'Disciplines',
  },
  geography: {
    singular: 'Location',
    plural: 'Locations',
  },
  academic_year: {
    singular: 'Academic year',
    plural: 'Academic years',
  },
  fee_audience: {
    singular: 'Admission category',
    plural: 'Admission categories',
  },
};

export function recordLabel(kind, variant = 'singular') {
  const entry = RECORD_LABELS[kind];
  if (entry?.[variant]) return entry[variant];
  if (entry?.singular) return entry.singular;
  const text = String(kind ?? '').replace(/_/g, ' ');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Record';
}

export function formatActionRecordLabel(action, kind, itemLabel = '') {
  const cleanLabel = itemLabel && itemLabel !== 'Catalog record' && itemLabel !== 'Selected record'
    ? itemLabel
    : '';
  let prefix;
  if (action === 'create') {
    prefix = RECORD_LABELS[kind]?.create || `Add ${recordLabel(kind).toLowerCase()}`;
  } else if (action === 'update') {
    prefix = `Update ${recordLabel(kind).toLowerCase()}`;
  } else if (action === 'withdraw') {
    prefix = `Withdraw ${recordLabel(kind).toLowerCase()}`;
  } else {
    const cleanAction = String(action || '').replace(/_/g, ' ');
    prefix = `${cleanAction.charAt(0).toUpperCase() + cleanAction.slice(1)} ${recordLabel(kind).toLowerCase()}`;
  }
  return cleanLabel ? `${prefix} · ${cleanLabel}` : prefix;
}

export const LANGUAGE_OPTIONS = [
  ['en', 'English'],
  ['ml', 'Malayalam'],
  ['hi', 'Hindi'],
  ['ta', 'Tamil'],
  ['kn', 'Kannada'],
];

export const EXTRA_LANGUAGE_NAMES = {
  en: 'English',
  ml: 'Malayalam',
  hi: 'Hindi',
  ta: 'Tamil',
  kn: 'Kannada',
  te: 'Telugu',
  bn: 'Bengali',
  mr: 'Marathi',
  gu: 'Gujarati',
  pa: 'Punjabi',
  or: 'Odia',
  as: 'Assamese',
  ur: 'Urdu',
  sa: 'Sanskrit',
  ar: 'Arabic',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  ja: 'Japanese',
  zh: 'Chinese',
};

export const STUDY_YEAR_OPTIONS = [
  ['year-1', 'First year'],
  ['year-2', 'Second year'],
  ['year-3', 'Third year'],
  ['year-4', 'Fourth year'],
  ['year-5', 'Fifth year'],
  ['year-6', 'Sixth year'],
];

export const COUNTRY_OPTIONS = [
  ['IN', 'India'],
  ['AE', 'United Arab Emirates'],
  ['AU', 'Australia'],
  ['BD', 'Bangladesh'],
  ['BH', 'Bahrain'],
  ['BT', 'Bhutan'],
  ['CA', 'Canada'],
  ['CH', 'Switzerland'],
  ['CN', 'China'],
  ['DE', 'Germany'],
  ['ES', 'Spain'],
  ['FR', 'France'],
  ['GB', 'United Kingdom'],
  ['ID', 'Indonesia'],
  ['IE', 'Ireland'],
  ['IT', 'Italy'],
  ['JP', 'Japan'],
  ['KR', 'South Korea'],
  ['KW', 'Kuwait'],
  ['LK', 'Sri Lanka'],
  ['MV', 'Maldives'],
  ['MY', 'Malaysia'],
  ['NL', 'Netherlands'],
  ['NP', 'Nepal'],
  ['NZ', 'New Zealand'],
  ['OM', 'Oman'],
  ['PH', 'Philippines'],
  ['PK', 'Pakistan'],
  ['QA', 'Qatar'],
  ['RU', 'Russia'],
  ['SA', 'Saudi Arabia'],
  ['SE', 'Sweden'],
  ['SG', 'Singapore'],
  ['TH', 'Thailand'],
  ['US', 'United States'],
  ['ZA', 'South Africa'],
];

export const PROPOSAL_STATUS_LABELS = {
  DRAFT: 'Draft',
  IN_REVIEW: 'In review',
  CHANGES_REQUESTED: 'Changes requested',
  APPROVED: 'Approved',
  PUBLISHED: 'Published',
  CONFLICT: 'Conflict',
  REJECTED: 'Rejected',
  SUPERSEDED: 'Superseded',
};

export const PROPOSAL_ORIGIN_LABELS = {
  studio: 'PathUp Studio',
  import: 'Bulk import',
  api: 'External sync',
  correction: 'Correction report',
};

export const MODE_LABELS = {
  full_time: 'Full time',
  part_time: 'Part time',
  distance: 'Distance',
  online: 'Online',
  hybrid: 'Hybrid',
};

export const OFFERING_STATUS_LABELS = {
  active: 'Active',
  suspended: 'Suspended',
  withdrawn: 'Withdrawn',
};

export const ORGANIZATION_KIND_LABELS = {
  institution: 'Institution',
  university: 'University',
  awarding_body: 'Awarding body',
};

export const AFFILIATION_ROLE_LABELS = {
  affiliating: 'Affiliating university',
  awarding: 'Awarding body',
};

export const ROUTE_STATE_LABELS = {
  serve: 'Active public page',
  redirect: 'Redirect',
  retired: 'Retired',
};

export const OTHER_LANGUAGE_KEY = '__other__';
export const OTHER_STUDY_YEAR_KEY = '__other__';
export const OTHER_COUNTRY_KEY = '__other__';

export function formatLanguageLabel(code) {
  if (code == null || code === '') return '—';
  const trimmed = String(code).trim();
  const normalized = trimmed.toLowerCase();
  return EXTRA_LANGUAGE_NAMES[normalized] || EXTRA_LANGUAGE_NAMES[normalized.split('-')[0]] || trimmed;
}

export function formatStudyYearLabel(scope) {
  if (scope == null || scope === '') return '—';
  const trimmed = String(scope).trim();
  const preset = STUDY_YEAR_OPTIONS.find(([key]) => key === trimmed);
  if (preset) return preset[1];
  if (trimmed === 'all') return 'All years';
  const match = trimmed.match(/^year-(\d+)$/);
  if (match) return `Year ${match[1]}`;
  return trimmed;
}

export function formatCountryLabel(code) {
  if (code == null || code === '') return '—';
  const trimmed = String(code).trim().toUpperCase();
  const preset = COUNTRY_OPTIONS.find(([key]) => key === trimmed);
  if (preset) return preset[1];
  try {
    if (/^[A-Z]{2}$/.test(trimmed) && typeof Intl !== 'undefined' && Intl.DisplayNames) {
      const dn = new Intl.DisplayNames(['en'], { type: 'region' });
      const resolved = dn.of(trimmed);
      if (resolved && resolved !== trimmed) return resolved;
    }
  } catch {
    // Fallback to code when Intl.DisplayNames is unavailable
  }
  return trimmed;
}

export function formatDeliveryVariantLabel(code) {
  if (code == null || code === '') return '—';
  const trimmed = String(code).trim();
  if (trimmed === 'main') return 'Standard offering';
  return trimmed;
}

export function formatFeeVariantLabel(code) {
  if (code == null || code === '') return '—';
  const trimmed = String(code).trim();
  if (trimmed === 'main') return 'Standard fee';
  return trimmed;
}

export function formatTariffCodeLabel(code) {
  if (code == null || code === '') return '—';
  const trimmed = String(code).trim();
  if (trimmed === 'standard') return 'Standard plan';
  if (trimmed.startsWith('standard-')) {
    const suffix = trimmed.slice('standard-'.length).replace(/_/g, ' ');
    return `Standard plan (${suffix})`;
  }
  return trimmed;
}

export function formatProposalOrigin(origin) {
  if (!origin) return 'PathUp Studio';
  return PROPOSAL_ORIGIN_LABELS[origin] || String(origin).replace(/_/g, ' ');
}

export function formatProposalStatus(status) {
  if (!status) return 'Draft';
  return PROPOSAL_STATUS_LABELS[String(status).toUpperCase()] || String(status).replace(/_/g, ' ');
}

export const FIELD_HINTS = {
  legal_name: 'Full registered name from official documents, e.g. St. Xavier’s Educational Trust.',
  display_name: 'Name shown on PathUp pages, e.g. St. Xavier’s College, Kochi.',
  campus_code: 'Auto-generated internal campus identifier. Change only if matching an existing code.',
  slug: 'Lowercase letters, numbers and hyphens only, e.g. kochi-campus.',
  language_code: 'Primary classroom teaching language shown to students.',
  study_year_scope: 'Which year of the course this fee schedule applies to.',
  delivery_variant_code: 'Keep "main" for the standard batch. Change only for separate batches (e.g. evening or shift-2).',
  tariff_code: 'Internal fee plan identifier (default: standard).',
  variant_code: 'Keep "main" unless the same fee has multiple options (e.g. nri or ac-hostel).',
  cadence_count: 'How many payments per year (e.g. 2 for semester, 12 for monthly).',
  established_year: 'Enter a 4-digit founding year (e.g. 1995).',
  latitude: 'Decimal degrees from -90 to 90 (up to 6 decimal places, e.g. 9.931233).',
  longitude: 'Decimal degrees from -180 to 180 (up to 6 decimal places, e.g. 76.267304).',
  academic_year_id: 'The academic year this fee applies to (e.g. 2026–27).',
  cohort_year_id: 'The admission year of the student batch (e.g. 2026–27 for new students).',
  required_flag: 'Select Yes if every student must pay this fee; No for optional items like hostel or bus.',
  refundable_flag: 'Select Yes for security/caution deposits returned when students graduate.',
  official_title: 'Optional local name if this campus lists the course under a different title.',
};

export const DOMAIN_HELP_TEXT = {
  institutionVsCampus: 'An institution is the parent university or trust. A campus is the physical college location students attend.',
  courseVsOffering: 'A course is the general degree template (e.g. B.Sc Computer Science). A course at this campus records how this specific college offers it.',
  academicVsAdmissionYear: 'Academic year is when the fee applies. Admission year is when the student batch joined.',
  mandatoryVsOptionalFees: 'Mandatory fees apply to all students (such as tuition). Optional fees apply only when chosen (such as hostel or transport).',
  refundableDeposits: 'Refundable deposits (like caution money) are shown separately from annual tuition and fees.',
  saveSubmitPublish: 'Saving keeps a draft. Submitting sends it for review. Publishing makes approved changes live on PathUp.',
  supportingEvidence: 'Attach supporting references (from a college brochure or official website) if available. Fields without references stay saved as unverified and can be verified later.',
};

export const EMPTY_STATES = {
  campus: {
    title: 'No campuses have been added yet',
    description: 'Add the first college campus from your brochure to get started.',
    actionLabel: 'Add college',
    workflow: 'college',
  },
  organization: {
    title: 'No institutions have been added yet',
    description: 'Add a college to create its parent institution record.',
    actionLabel: 'Add college',
    workflow: 'college',
  },
  course: {
    title: 'No courses have been added yet',
    description: 'Add the first course so colleges can list it on their campus pages.',
    actionLabel: 'Add course',
    workflow: 'course',
  },
  offering: {
    title: 'No courses have been added for this campus',
    description: 'Add the first course offered at this campus to get started.',
    actionLabel: 'Add course at this campus',
    workflow: 'offering',
  },
  fee_schedule: {
    title: 'No fees have been added for this course',
    description: 'Add the first fee schedule to get started.',
    actionLabel: 'Add fee schedule',
    workflow: 'fees',
  },
  fee_component: {
    title: 'No fee items have been added to this schedule yet',
    description: 'Add tuition, exam, or other fee items for this fee schedule.',
    actionLabel: 'Add fee details',
    workflow: 'fees',
  },
  affiliation: {
    title: 'No affiliations have been added for this campus',
    description: 'Link this campus to its affiliating university or awarding body.',
    actionLabel: 'Add affiliation',
    workflow: 'affiliation',
  },
  accreditation_award: {
    title: 'No accreditations have been recorded yet',
    description: 'Add NAAC, NBA, or other accreditations for this campus.',
    actionLabel: 'Add accreditation',
    workflow: 'accreditation_award',
  },
  campus_facility: {
    title: 'No facilities have been recorded for this campus',
    description: 'Record verified campus facilities such as hostel, library, or labs.',
    actionLabel: 'Add campus facility',
    workflow: 'campus_facility',
  },
  campus_content: {
    title: 'No campus overview sections have been added yet',
    description: 'Add descriptive overview content for this campus page.',
    actionLabel: 'Add campus content',
    workflow: 'campus_content',
  },
  admission_scope: {
    title: 'No admission scopes have been configured yet',
    description: 'Define an admission pathway or seat scheme for this course.',
    actionLabel: 'Add admission scope',
    workflow: 'admission_scope',
  },
  admission_window: {
    title: 'No application windows have been added yet',
    description: 'Record application opening and closing dates.',
    actionLabel: 'Add application window',
    workflow: 'admission_window',
  },
  admission_requirement: {
    title: 'No eligibility requirements have been added yet',
    description: 'Record the eligibility rules from the official brochure.',
    actionLabel: 'Add eligibility requirement',
    workflow: 'admission_requirement',
  },
  intake: {
    title: 'No seat intake records have been added yet',
    description: 'Record sanctioned or available seats for this admission scope.',
    actionLabel: 'Add seat intake',
    workflow: 'intake',
  },
  entity_alias: {
    title: 'No alternative names have been recorded yet',
    description: 'Add abbreviations, former names, or alternate spellings for this institution.',
    actionLabel: 'Add institution name',
    workflow: 'entity_alias',
  },
};

export const EXTRA_FIELD_LABELS = {
  normalized_name: 'Standardized institution name',
  normalized_label: 'Standardized alternate name',
  normalized_path: 'Public page URL',
  object_id: 'Linked record',
  effective_at: 'URL active from',
  is_canonical: 'Primary public URL',
  route_state: 'URL status',
  site: 'Site',
  canonical_group: 'Primary record group',
  scope_kind: 'Affiliation level',
  scope_key: 'Scope key',
  stream: 'Stream',
  slug: 'Page URL',
  tariff_code: 'Fee plan ID (Advanced)',
  variant_code: 'Fee variant (Advanced)',
  delivery_variant_code: 'Delivery variant (Advanced)',
};

export const ADVANCED_FIELD_NAMES_BY_KIND = {
  campus: ['campus_code', 'latitude', 'longitude'],
  affiliation: ['affiliation_code'],
  offering: ['delivery_variant_code', 'official_title', 'last_year_id'],
  fee_schedule: ['tariff_code', 'currency'],
  fee_component: ['variant_code', 'description'],
};

export function isAdvancedField(kind, fieldName) {
  return Boolean(ADVANCED_FIELD_NAMES_BY_KIND[kind]?.includes(fieldName));
}

export const CAMPUS_CONTACT_FIELD_NAMES = [
  'established_year',
  'website_url',
  'public_email',
  'public_phone',
];

export const CAMPUS_ADDRESS_FIELD_NAMES = [
  'display_name',
  'ownership_type',
  'country_id',
  'state_id',
  'district_id',
  'city_id',
  'address_line1',
  'address_line2',
  'postal_code',
];

export const HIDDEN_ORDINARY_FIELDS = new Set([
  'normalized_name',
  'normalized_label',
  'path_hash',
  'site',
  'canonical_group',
  'is_canonical',
  'route_state',
  'effective_at',
  'object_id',
  'scope_kind',
  'scope_key',
]);

export function formatFeeTypeName(code) {
  if (!code) return 'Fee';
  const map = {
    tuition: 'Tuition',
    admission: 'Admission',
    registration: 'Registration',
    exam: 'Examination',
    laboratory: 'Laboratory',
    library: 'Library',
    hostel: 'Hostel',
    transport: 'Transport',
    caution_deposit: 'Caution deposit',
    deposit: 'Caution deposit',
    development: 'Development fee',
  };
  if (map[code]) return map[code];
  const text = String(code).replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

