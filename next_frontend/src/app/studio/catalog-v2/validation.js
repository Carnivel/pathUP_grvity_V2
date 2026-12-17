import { MAX_COLLEGE_COURSES } from './collegeLimits';
import {
  FIELDS,
  fieldLabel,
  givenFields,
  isValidIsoDate,
  label,
  parseDateTimeLocalParts,
} from './forms';
import { calculateFeeTargetPlan, detectDuplicateFeeComponents } from './feeModel';
import { parseCurrencyInput } from './currency';

export const slugField = { name: 'slug', label: 'Page URL', type: 'text', pattern: '[a-z0-9]+(?:-[a-z0-9]+)*', required: true };
export const optionalSlugField = { ...slugField, required: false };
export const streamField = { name: 'stream', label: 'Stream', kind: 'stream' };

const FIELD_MAX_LENGTHS = {
  campus_code: 64,
  delivery_variant_code: 64,
  language_code: 16,
  postal_code: 16,
  public_phone: 40,
  affiliation_code: 64,
  study_year_scope: 24,
  tariff_code: 64,
  component_code: 64,
  variant_code: 64,
  pathway_code: 64,
  official_program_code: 96,
  stage_code: 64,
  group_code: 64,
  requirement_code: 64,
  milestone_code: 64,
  locale: 16,
  content_code: 64,
  award_key: 96,
  grade_code: 32,
  slug: 160,
};

const BACKEND_FIELD_ALIASES = {
  organization: 'organization_id',
  country: 'country_id',
  state: 'state_id',
  district: 'district_id',
  city: 'city_id',
  awarding_org: 'awarding_org_id',
  degree: 'degree_id',
  discipline: 'discipline_id',
  campus: 'campus_id',
  course: 'course_id',
  first_year: 'first_year_id',
  last_year: 'last_year_id',
  offering: 'offering_id',
  academic_year: 'academic_year_id',
  cohort_year: 'cohort_year_id',
  fee_audience: 'fee_audience_id',
  schedule: 'schedule_id',
  counselling_cycle: 'counselling_cycle_id',
  seat_scheme: 'seat_scheme_id',
  seat_class: 'seat_class_id',
  scope: 'scope_id',
  admission_scope: 'admission_scope_id',
  subject: 'subject_id',
  scheme: 'scheme_id',
  facility: 'facility_id',
  object: 'object_id',
  normalized_name: 'legal_name',
  normalized_label: 'label',
  normalized_path: 'slug',
  path_hash: 'slug',
};

const TECHNICAL_PATTERNS = [
  /traceback/i,
  /file\s+"[^"]+"/i,
  /sqlstate/i,
  /integrityerror/i,
  /operationalerror/i,
  /cv2_[a-z0-9_]+/i,
  /at\s+0x[0-9a-f]+/i,
  /exception\s+in/i,
];

export function sanitizeDomToken(value) {
  return String(value ?? 'field').replace(/[^a-zA-Z0-9_-]+/g, '-');
}

export function makeFieldKey(slot, fieldName) {
  return `${slot}.${fieldName}`;
}

export function makeFieldDomId(formId, slot, fieldName) {
  return `${sanitizeDomToken(formId)}-${sanitizeDomToken(slot)}-${sanitizeDomToken(fieldName)}`;
}

function isEmpty(val) {
  return val === '' || val == null || (typeof val === 'string' && val.trim() === '');
}

function parseStartYearFromLabel(text) {
  if (!text) return null;
  const match = String(text).match(/\b(1\d{3}|2\d{3}|[3-9]\d{3})\b/);
  return match ? Number(match[1]) : null;
}

function toComparableDateTimeMs(value) {
  if (!value) return NaN;
  const str = String(value).trim();
  const local = parseDateTimeLocalParts(str);
  if (local) {
    return Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
  }
  return Date.parse(str);
}

export function validateSingleField(
  kind,
  field,
  rawValue,
  slotValues = {},
  { checkRequired = true, billingUnit = '', currency = 'INR', displayNames = {}, countryName = '' } = {},
) {
  if (!field) return null;
  if (field.show && !field.show(slotValues)) return null;

  const empty = isEmpty(rawValue);
  if (empty) {
    if (!checkRequired || !field.required) return null;
    if (field.kind || field.options) return `Choose ${field.label.toLowerCase()}.`;
    return `Enter ${field.label.toLowerCase()}.`;
  }

  const str = typeof rawValue === 'string' ? rawValue.trim() : String(rawValue);

  if (field.name === 'slug') {
    if (str.length > 160) return 'Page URL must be 160 characters or fewer.';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(str)) {
      return 'Use lowercase letters, numbers, and hyphens only (for example, kochi-campus).';
    }
    return null;
  }

  if (field.name === 'country_code') {
    if (!/^[A-Za-z]{2}$/.test(str)) return 'Choose a country or enter a valid two-letter country code (for example, IN).';
    return null;
  }

  if (field.name === 'currency') {
    if (!/^[A-Za-z]{3}$/.test(str)) return 'Enter a three-letter currency code (for example, INR).';
    return null;
  }

  if (field.name === 'study_year_scope') {
    if (str !== 'all' && !/^year-[1-9][0-9]*$/.test(str)) {
      return 'Choose a year of study, "all", or a value like year-1.';
    }
    return null;
  }

  if (field.name === 'postal_code') {
    const resolvedCountry = String(countryName || displayNames?.[slotValues.country_id] || '').trim().toLowerCase();
    const isIndia = resolvedCountry === 'india' || resolvedCountry === 'in';
    if (isIndia) {
      if (!/^[1-9][0-9]{5}$/.test(str)) {
        return 'Enter a valid 6-digit Indian PIN code (for example, 682001).';
      }
      return null;
    }
    if (str.length > 16 || !/^[A-Za-z0-9](?:[A-Za-z0-9 -]{0,14}[A-Za-z0-9])?$/.test(str)) {
      return 'Enter a valid postal code (letters, numbers, spaces, or hyphens, up to 16 characters).';
    }
    return null;
  }

  if (kind === 'fee_component' && field.name === 'amount' && slotValues.status === 'known') {
    const parsed = parseCurrencyInput(rawValue, currency || 'INR', { allowZero: false });
    if (!parsed.valid) {
      return parsed.error || 'Enter a positive amount with up to two decimal places (or choose Confirmed zero).';
    }
    return null;
  }

  if (field.name === 'cadence_count') {
    if (!/^-?\d+$/.test(str)) {
      return `${field.label} must be a whole number.`;
    }
    const num = Number(str);
    const unit = slotValues.billing_unit;
    const maxPeriods = unit === 'month' ? 12 : (unit === 'semester' || unit === 'term' ? 12 : 32767);
    if (!Number.isSafeInteger(num) || num < 1 || num > maxPeriods) {
      if (unit === 'month') {
        return 'Number of payments for monthly billing must be between 1 and 12.';
      }
      return `${field.label} must be between 1 and ${maxPeriods}.`;
    }
    return null;
  }

  if (field.name === 'tariff_code' && billingUnit) {
    if ((str + '-' + billingUnit).length > 64) {
      return 'Shorten the fee plan ID so it fits within 64 characters with the payment frequency.';
    }
  }

  if (field.type === 'url') {
    if (str.length > 2048) return `${field.label} must be 2048 characters or fewer.`;
    try {
      const parsed = new URL(str);
      if (field.name === 'maps_url' && !/^https:\/\/(?:(?:maps\.app\.goo\.gl|maps\.google\.(?:com|co\.in))\/.+|(?:(?:www\.)?google\.(?:com|co\.in)|goo\.gl)\/maps(?:[/?]|$))/i.test(str)) {
        return 'Paste a Google Maps location or share link.';
      }
      if (field.name === 'youtube_url') {
        const video = parsed.pathname === '/watch' ? parsed.searchParams.get('v') : parsed.pathname.split('/').filter(Boolean).pop();
        if (!/^https:\/\/(?:(?:www\.|m\.)?youtube\.com|youtu\.be)\//i.test(str) || !/^[\w-]{11}$/.test(video || '')) return 'Paste a YouTube video or Shorts link.';
      }
      if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || !parsed.hostname.includes('.')) {
        return `Enter a valid ${field.label.toLowerCase()} starting with https:// or http://.`;
      }
    } catch {
      return `Enter a valid ${field.label.toLowerCase()} starting with https:// or http://.`;
    }
    return null;
  }

  if (field.type === 'email') {
    if (str.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
      return 'Enter a valid email address (for example, admissions@college.edu).';
    }
    return null;
  }

  if (field.name === 'latitude' || field.name === 'longitude') {
    const num = Number(str);
    if (!/^-?\d{1,3}(?:\.\d{1,6})?$/.test(str) || Number.isNaN(num)) {
      return `Enter a valid ${field.label.toLowerCase()} coordinate (up to 6 decimal places).`;
    }
    if (field.name === 'latitude' && (num < -90 || num > 90)) {
      return 'Latitude must be between -90 and 90.';
    }
    if (field.name === 'longitude' && (num < -180 || num > 180)) {
      return 'Longitude must be between -180 and 180.';
    }
    return null;
  }

  if (field.type === 'number') {
    if (!/^-?\d+$/.test(str)) {
      return `${field.label} must be a whole number.`;
    }
    const num = Number(str);
    const min = field.min ?? 1;
    const max = field.max ?? (field.name === 'established_year' ? 9999 : 32767);
    if (!Number.isSafeInteger(num) || num < min || num > max) {
      return `${field.label} must be between ${min} and ${max}.`;
    }
    return null;
  }

  if (field.type === 'date') {
    if (!isValidIsoDate(str)) return `Enter a valid ${field.label.toLowerCase()}.`;
    return null;
  }

  if (field.type === 'datetime-local') {
    const local = parseDateTimeLocalParts(str);
    if (!local) {
      const hasOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(str);
      if (!hasOffset || Number.isNaN(Date.parse(str))) {
        return `Enter a valid ${field.label.toLowerCase()}.`;
      }
      const dateSegment = str.slice(0, 10);
      if (!isValidIsoDate(dateSegment)) {
        return `Enter a valid ${field.label.toLowerCase()}.`;
      }
    }
    return null;
  }

  if (field.pattern && !new RegExp(`^(?:${field.pattern})$`).test(str)) {
    return `Check the format for ${field.label.toLowerCase()}.`;
  }

  const maxLen = FIELD_MAX_LENGTHS[field.name] ?? (field.type === 'textarea' ? 10000 : 255);
  if (str.length > maxLen) {
    return `${field.label} must be ${maxLen} characters or fewer.`;
  }

  return null;
}

export function validateSlotCrossFields(kind, slot, slotValues = {}, { displayNames = {}, billingUnit = '' } = {}) {
  const errors = [];

  if (kind === 'campus') {
    const hasLat = !isEmpty(slotValues.latitude);
    const hasLon = !isEmpty(slotValues.longitude);
    if (hasLat && !hasLon) {
      errors.push({ slot, field: 'longitude', message: 'Enter longitude alongside latitude, or leave both blank.' });
    } else if (!hasLat && hasLon) {
      errors.push({ slot, field: 'latitude', message: 'Enter latitude alongside longitude, or leave both blank.' });
    }
    if (!isEmpty(slotValues.district_id) && isEmpty(slotValues.state_id)) {
      errors.push({ slot, field: 'state_id', message: 'Choose a state before choosing a district.' });
    }
    if (!isEmpty(slotValues.city_id) && isEmpty(slotValues.state_id)) {
      errors.push({ slot, field: 'state_id', message: 'Choose a state before choosing a city.' });
    }
  }

  if (kind === 'affiliation' && isValidIsoDate(String(slotValues.start_on || '').trim()) && isValidIsoDate(String(slotValues.end_on || '').trim())) {
    if (String(slotValues.end_on).trim() <= String(slotValues.start_on).trim()) {
      errors.push({ slot, field: 'end_on', message: 'End date must be after the start date.' });
    }
  }

  if (kind === 'fee_schedule') {
    const fromStr = String(slotValues.effective_from || '').trim();
    const toStr = String(slotValues.effective_to || '').trim();
    if (isValidIsoDate(fromStr) && isValidIsoDate(toStr)) {
      if (toStr <= fromStr) {
        errors.push({ slot, field: 'effective_to', message: 'Valid until date must be after Valid from.' });
      }
    }
    const acadStart = parseStartYearFromLabel(displayNames[slotValues.academic_year_id]);
    const cohortStart = parseStartYearFromLabel(displayNames[slotValues.cohort_year_id]);
    if (acadStart && cohortStart && cohortStart > acadStart) {
      errors.push({ slot, field: 'cohort_year_id', message: 'Admission year cannot start after the academic year.' });
    }
    if (!isEmpty(slotValues.tariff_code) && billingUnit && (slotValues.tariff_code.trim() + '-' + billingUnit).length > 64) {
      errors.push({
        slot,
        field: 'tariff_code',
        message: 'Shorten the fee plan ID so it fits within 64 characters with the payment frequency.',
      });
    }
  }

  if (kind === 'offering') {
    const firstStart = parseStartYearFromLabel(displayNames[slotValues.first_year_id]);
    const lastStart = parseStartYearFromLabel(displayNames[slotValues.last_year_id]);
    if (firstStart && lastStart && lastStart < firstStart) {
      errors.push({ slot, field: 'last_year_id', message: 'Last academic year cannot precede the first academic year.' });
    }
  }

  if ((kind === 'accreditation_award' || kind === 'entity_alias')) {
    const fromStr = String(slotValues.valid_from || '').trim();
    const toStr = String(slotValues.valid_to || '').trim();
    if (isValidIsoDate(fromStr) && isValidIsoDate(toStr) && toStr <= fromStr) {
      errors.push({ slot, field: 'valid_to', message: 'Valid until date must be after Valid from.' });
    }
  }

  if (kind === 'admission_window' && !isEmpty(slotValues.opens_at) && !isEmpty(slotValues.closes_at)) {
    const openMs = toComparableDateTimeMs(slotValues.opens_at);
    const closeMs = toComparableDateTimeMs(slotValues.closes_at);
    if (!Number.isNaN(openMs) && !Number.isNaN(closeMs) && closeMs <= openMs) {
      errors.push({ slot, field: 'closes_at', message: 'Closing time must be after opening time.' });
    }
  }

  return errors;
}

export function getStepDefinitions({
  workflow,
  kind,
  record,
  existingOrg,
  includeAffiliation,
  includeOffering,
  includeCampusFee,
  includeSecondBasis,
  hasRoute,
  isProposalMode,
  extras = [],
  feeComponents = null,
  existingScheduleId = null,
}) {
  const activeSlugField = isProposalMode && !hasRoute ? optionalSlugField : slugField;
  const route = !record && (workflow === 'college' || workflow === 'course');
  const useBreakdown = Array.isArray(feeComponents);

  let steps;
  if (workflow === 'college') {
    const step3Groups = [];
    if (includeOffering) {
      step3Groups.push({ slot: 'offering', kind: 'offering', fields: FIELDS.offering, hidden: ['campus_id'] });
      extras.forEach((slot) => {
        step3Groups.push({ slot, kind: 'offering', fields: FIELDS.offering, hidden: ['campus_id'] });
      });
      if (includeCampusFee) {
        step3Groups.push({ slot: 'fee_schedule', kind: 'fee_schedule', fields: FIELDS.fee_schedule, hidden: ['offering_id'] });
        if (!useBreakdown) {
          step3Groups.push({ slot: 'fee_component', kind: 'fee_component', fields: FIELDS.fee_component, hidden: ['schedule_id'] });
        }
      }
    }
    steps = [
      {
        name: 'Institution',
        groups: existingOrg
          ? [{ slot: 'campus', kind: 'campus', fields: FIELDS.campus.slice(0, 1), hidden: [] }]
          : [{ slot: 'organization', kind: 'organization', fields: FIELDS.organization, hidden: [] }],
      },
      {
        name: 'Campus',
        groups: [
          { slot: 'campus', kind: 'campus', fields: [...FIELDS.campus.slice(1, 13), ...FIELDS.campus.slice(17)], hidden: [] },
          ...(includeAffiliation ? [{ slot: 'affiliation', kind: 'affiliation', fields: FIELDS.affiliation, hidden: ['campus_id'] }] : []),
        ],
      },
      {
        name: 'Contact & URL',
        groups: [
          { slot: 'campus', kind: 'campus', fields: [...FIELDS.campus.slice(13, 17), activeSlugField], hidden: [] },
        ],
      },
      {
        name: 'Courses & fees',
        groups: step3Groups,
      },
    ];
  } else if (workflow === 'offering') {
    steps = [
      {
        name: 'Campus & course',
        groups: [{ slot: 'offering', kind: 'offering', fields: FIELDS.offering, hidden: [] }],
      },
      {
        name: 'Fees',
        groups: includeCampusFee
          ? [
              { slot: 'fee_schedule', kind: 'fee_schedule', fields: FIELDS.fee_schedule, hidden: ['offering_id'] },
              ...(!useBreakdown ? [{ slot: 'fee_component', kind: 'fee_component', fields: FIELDS.fee_component, hidden: ['schedule_id'] }] : []),
            ]
          : [],
      },
    ];
  } else if (workflow === 'fees') {
    steps = [
      {
        name: 'Course & intake',
        groups: existingScheduleId
          ? []
          : [{ slot: 'fee_schedule', kind: 'fee_schedule', fields: FIELDS.fee_schedule, hidden: [] }],
      },
      {
        name: 'Charges',
        groups: useBreakdown
          ? []
          : [
              { slot: 'fee_component', kind: 'fee_component', fields: FIELDS.fee_component, hidden: ['schedule_id'] },
              ...(includeSecondBasis ? [{ slot: 'additional_fee', kind: 'fee_component', fields: FIELDS.fee_component, hidden: ['schedule_id'] }] : []),
            ],
      },
    ];
  } else {
    steps = [
      {
        name: workflow === 'withdraw' ? 'Confirm record' : 'Record details',
        groups: workflow === 'withdraw'
          ? []
          : [{
              slot: kind,
              kind,
              fields: [...(workflow === 'course' ? [streamField] : []), ...(FIELDS[kind] || []), ...(route ? [activeSlugField] : [])],
              hidden: [],
            }],
      },
    ];
  }

  steps.push({ name: 'Sources', groups: [] });
  steps.push({ name: 'Review and save', groups: [] });
  return steps;
}

export function validateStepState(stepIndex, state) {
  const {
    workflow,
    kind,
    record,
    existingOrg,
    includeAffiliation,
    includeOffering,
    includeCampusFee,
    includeSecondBasis,
    values,
    extras = [],
    displayNames = {},
    title = '',
    feeComponents = null,
    existingSchedules = [],
    existingScheduleId = null,
  } = state;

  const stepDefs = getStepDefinitions(state);
  const stepDef = stepDefs[stepIndex];
  const fieldErrors = {};
  const sectionErrors = [];

  if (!stepDef || workflow === 'withdraw') {
    return { valid: true, fieldErrors, sectionErrors, orderedErrors: [] };
  }

  const addFieldError = (slot, fieldObj, message, customLabel = null) => {
    const key = makeFieldKey(slot, fieldObj.name);
    if (!fieldErrors[key]) {
      fieldErrors[key] = {
        key,
        slot,
        field: fieldObj.name,
        label: customLabel || fieldObj.label || fieldLabel(kind, fieldObj.name),
        step: stepIndex,
        sectionTitle: stepDef.name,
        message,
      };
    }
  };

  const billingUnit = Array.isArray(feeComponents) && feeComponents.length
    ? feeComponents[0]?.billing_unit
    : ((workflow === 'college' || workflow === 'offering') && includeCampusFee
      ? values.fee_component?.billing_unit
      : (workflow === 'fees' ? values.fee_component?.billing_unit : ''));

  const currency = values.fee_schedule?.currency || 'INR';

  for (const grp of stepDef.groups) {
    const slotValues = values[grp.slot] || {};
    for (const fieldObj of grp.fields) {
      if (grp.hidden.includes(fieldObj.name)) continue;
      const errMsg = validateSingleField(grp.kind, fieldObj, slotValues[fieldObj.name], slotValues, {
        checkRequired: true,
        billingUnit: grp.kind === 'fee_schedule' ? billingUnit : '',
        currency,
        displayNames,
      });
      if (errMsg) addFieldError(grp.slot, fieldObj, errMsg);
    }
    const cross = validateSlotCrossFields(grp.kind, grp.slot, slotValues, {
      displayNames,
      billingUnit: grp.kind === 'fee_schedule' ? billingUnit : '',
    });
    for (const item of cross) {
      const fieldObj = grp.fields.find(f => f.name === item.field) || FIELDS[grp.kind]?.find(f => f.name === item.field);
      if (fieldObj) addFieldError(item.slot, fieldObj, item.message);
    }
  }

  // Dynamic multi-component fee breakdown validation
  const isFeeBreakdownStep = Array.isArray(feeComponents) && (
    (workflow === 'fees' && stepDef.name === 'Charges')
    || (workflow === 'offering' && stepDef.name === 'Fees' && includeCampusFee)
    || (workflow === 'college' && stepDef.name === 'Courses & fees' && includeOffering && includeCampusFee && !extras.length)
  );
  if (isFeeBreakdownStep) {
    feeComponents.forEach((row, idx) => {
      const rowSlot = 'fee_comp:' + row.id;
      for (const fieldObj of FIELDS.fee_component) {
        if (fieldObj.name === 'schedule_id') continue;
        const errMsg = validateSingleField('fee_component', fieldObj, row[fieldObj.name], row, {
          checkRequired: true,
          currency,
          displayNames,
        });
        if (errMsg) {
          addFieldError(rowSlot, fieldObj, errMsg, `Fee item ${idx + 1} · ${fieldObj.label}`);
        }
      }
    });
    const duplicates = detectDuplicateFeeComponents(feeComponents, values.fee_schedule);
    const unitField = FIELDS.fee_component.find(f => f.name === 'billing_unit');
    for (const dup of duplicates) {
      addFieldError('fee_comp:' + dup.rowId, unitField, dup.message, `Fee item ${dup.rowIndex + 1} · ${unitField.label}`);
    }
    const nonFeeTargetCount = workflow === 'fees'
      ? 0
      : (workflow === 'offering'
          ? 1
          : (Number(!existingOrg) + 1 + (values.campus?.slug ? 1 : 0) + Number(Boolean(includeAffiliation)) + 1 + extras.length));
    const plan = calculateFeeTargetPlan({
      rows: feeComponents,
      scheduleInputs: values.fee_schedule,
      existingSchedules,
      existingScheduleId,
      nonFeeTargetCount,
      maxTargets: 5,
    });
    if (plan.exceedsLimit) {
      sectionErrors.push({
        step: stepIndex,
        sectionTitle: stepDef.name,
        message: `Exceeds the 5-target guided proposal limit (${plan.totalTargets} of ${plan.maxTargets} targets needed). Use "Save first batch & queue remaining items" or remove ${plan.excessCount} item${plan.excessCount === 1 ? '' : 's'}.`,
      });
    }
  }

  // Step-specific business rules
  if (workflow === 'college' && stepDef.name === 'Courses & fees' && includeOffering) {
    const courseLimit = MAX_COLLEGE_COURSES;
    if (extras.length + 1 > courseLimit) {
      sectionErrors.push({
        step: stepIndex,
        sectionTitle: stepDef.name,
        message: `Remove ${extras.length + 1 - courseLimit} course${extras.length + 1 - courseLimit === 1 ? '' : 's'} to stay within the course limit.`,
      });
    }
    if (includeCampusFee && extras.length > 0) {
      sectionErrors.push({
        step: stepIndex,
        sectionTitle: stepDef.name,
        message: 'Remove additional courses before adding fee entries in the same college draft.',
      });
    }
    const slots = ['offering', ...extras];
    for (let j = 1; j < slots.length; j += 1) {
      const slotJ = slots[j];
      const valJ = values[slotJ] || {};
      if (!valJ.course_id || !valJ.mode_code) continue;
      const variantJ = (valJ.delivery_variant_code || 'main').trim();
      for (let i = 0; i < j; i += 1) {
        const slotI = slots[i];
        const valI = values[slotI] || {};
        const variantI = (valI.delivery_variant_code || 'main').trim();
        if (valI.course_id === valJ.course_id && valI.mode_code === valJ.mode_code && variantI === variantJ) {
          const courseName = displayNames[valJ.course_id] || 'Selected course';
          const modeLabel = label(valJ.mode_code);
          const modeLower = modeLabel.toLowerCase();
          const msg = `Course ${j + 1} duplicates Course ${i + 1}: ${courseName}, ${modeLabel}. This course is already offered ${modeLower}. Choose another study mode or delivery variant.`;
          const modeField = FIELDS.offering.find(f => f.name === 'mode_code');
          addFieldError(slotJ, modeField, msg);
          break;
        }
      }
    }
  }

  if (workflow === 'fees' && stepDef.name === 'Charges' && !Array.isArray(feeComponents) && includeSecondBasis) {
    const primaryUnit = values.fee_component?.billing_unit;
    const secondUnit = values.additional_fee?.billing_unit;
    if (primaryUnit && secondUnit && primaryUnit === secondUnit) {
      const unitField = FIELDS.fee_component.find(f => f.name === 'billing_unit');
      addFieldError('additional_fee', unitField, 'Second payment frequency duplicates the primary schedule. Choose a different payment frequency.');
    }
  }

  if (record && stepIndex === 0) {
    const changed = givenFields(kind, values[kind] || {}, record.fields || {});
    if (!Object.keys(changed).length && !Object.keys(fieldErrors).length) {
      sectionErrors.push({
        step: stepIndex,
        sectionTitle: stepDef.name,
        message: 'Change at least one field before continuing.',
      });
    }
  }

  if (stepDef.name === 'Review and save' && isEmpty(title)) {
    addFieldError('review', { name: 'title', label: 'Proposal title' }, 'Enter a proposal title before saving.');
  }

  const orderedErrors = Object.values(fieldErrors);
  return {
    valid: orderedErrors.length === 0 && sectionErrors.length === 0,
    fieldErrors,
    sectionErrors,
    orderedErrors,
  };
}

export function validateAllWizardSteps(state, { throughStep = null } = {}) {
  const stepDefs = getStepDefinitions(state);
  const limit = throughStep != null ? Math.min(throughStep, stepDefs.length - 1) : stepDefs.length - 1;
  const fieldErrors = {};
  const sectionErrors = [];
  const orderedErrors = [];

  for (let idx = 0; idx <= limit; idx += 1) {
    const res = validateStepState(idx, state);
    Object.assign(fieldErrors, res.fieldErrors);
    sectionErrors.push(...res.sectionErrors);
    orderedErrors.push(...res.orderedErrors);
  }

  return {
    valid: orderedErrors.length === 0 && sectionErrors.length === 0,
    fieldErrors,
    sectionErrors,
    orderedErrors,
  };
}

export function sanitizeApiMessage(rawText, fallback = 'We could not complete your request. Please check your entries and try again.') {
  if (!rawText || typeof rawText !== 'string') return fallback;
  const trimmed = rawText.trim();
  if (!trimmed) return fallback;
  if (TECHNICAL_PATTERNS.some(rx => rx.test(trimmed))) return fallback;
  // Strip raw UUIDs inside brackets/quotes if any leaked
  const cleaned = trimmed.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, 'linked record');
  return cleaned;
}

function flattenBackendErrors(node, prefix = '') {
  const pairs = [];
  if (typeof node === 'string') {
    pairs.push([prefix, node]);
    return pairs;
  }
  if (Array.isArray(node)) {
    node.forEach((item) => {
      pairs.push(...flattenBackendErrors(item, prefix));
    });
    return pairs;
  }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (['code', 'status', 'message'].includes(k)) continue;
      if (k === 'detail' || k === 'details' || k === 'non_field_errors') {
        pairs.push(...flattenBackendErrors(v, prefix));
      } else {
        pairs.push(...flattenBackendErrors(v, k));
      }
    }
  }
  return pairs;
}

export function mapBackendError(failure, state = {}) {
  const empty = {
    category: 'business',
    title: 'Could not save changes',
    message: 'Something went wrong while saving.',
    fieldErrors: {},
    sectionErrors: [],
    expandEvidence: false,
    canRetry: false,
  };

  if (!failure) return empty;

  const isNetwork = failure instanceof TypeError
    || /failed to fetch|networkerror|load failed|network request failed/i.test(String(failure.message || ''))
    || [0, 502, 503, 504].includes(failure.status);
  if (isNetwork) {
    return {
      ...empty,
      category: 'network',
      title: 'Connection problem',
      message: 'Could not reach PathUp Studio. Check your connection and try again — your edits remain in this tab.',
      canRetry: true,
    };
  }

  if (failure.status === 401 || failure.status === 403) {
    return {
      ...empty,
      category: 'permission',
      title: failure.status === 401 ? 'Session expired' : 'Permission required',
      message: failure.status === 401
        ? 'Your Studio session expired. Sign in again before saving your changes.'
        : sanitizeApiMessage(failure.message, 'Your account does not have permission to save this catalog change.'),
    };
  }

  if (failure.status === 409) {
    return {
      ...empty,
      category: 'conflict',
      title: 'Server version changed',
      message: sanitizeApiMessage(failure.message, 'This draft or catalog record changed on the server after you opened it. Reload the latest version before saving.'),
    };
  }

  const rawDetails = failure.details?.detail ?? failure.details;
  const pairs = flattenBackendErrors(rawDetails);
  const stepDefs = state.workflow ? getStepDefinitions(state) : [];

  const fieldLookup = new Map();
  stepDefs.forEach((stepDef, stepIdx) => {
    for (const grp of stepDef.groups) {
      for (const fieldObj of grp.fields) {
        if (!fieldLookup.has(fieldObj.name)) {
          fieldLookup.set(fieldObj.name, { slot: grp.slot, fieldObj, step: stepIdx, sectionTitle: stepDef.name, kind: grp.kind });
        }
      }
    }
  });
  if (Array.isArray(state.feeComponents) && state.feeComponents[0]) {
    const firstRowSlot = 'fee_comp:' + state.feeComponents[0].id;
    const feeStepIdx = stepDefs.findIndex(s => ['Charges', 'Fees', 'Courses & fees'].includes(s.name));
    const feeStepName = feeStepIdx >= 0 ? stepDefs[feeStepIdx].name : 'Charges';
    for (const fieldObj of FIELDS.fee_component) {
      if (fieldObj.name === 'schedule_id') continue;
      if (!fieldLookup.has(fieldObj.name)) {
        fieldLookup.set(fieldObj.name, {
          slot: firstRowSlot,
          fieldObj,
          step: Math.max(0, feeStepIdx),
          sectionTitle: feeStepName,
          kind: 'fee_component',
        });
      }
    }
  }

  const fieldErrors = {};
  const sectionErrors = [];
  let expandEvidence = false;

  for (const [rawKey, rawMsg] of pairs) {
    const cleanMsg = sanitizeApiMessage(String(rawMsg || ''));
    if (!cleanMsg) continue;
    const normalizedKey = BACKEND_FIELD_ALIASES[rawKey] || rawKey;

    if (normalizedKey === 'locator_id' || normalizedKey === 'claims') {
      expandEvidence = true;
      const sourceStep = Math.max(0, stepDefs.findIndex(s => s.name === 'Sources'));
      sectionErrors.push({ step: sourceStep, sectionTitle: 'Sources', message: cleanMsg });
      continue;
    }

    if (normalizedKey === 'title') {
      const reviewStep = Math.max(0, stepDefs.findIndex(s => s.name === 'Review and save'));
      const key = makeFieldKey('review', 'title');
      fieldErrors[key] = {
        key,
        slot: 'review',
        field: 'title',
        label: 'Proposal title',
        step: reviewStep,
        sectionTitle: 'Review and save',
        message: cleanMsg,
      };
      continue;
    }

    const match = fieldLookup.get(normalizedKey);
    if (match) {
      const key = makeFieldKey(match.slot, match.fieldObj.name);
      fieldErrors[key] = {
        key,
        slot: match.slot,
        field: match.fieldObj.name,
        label: match.fieldObj.label || fieldLabel(match.kind, match.fieldObj.name),
        step: match.step,
        sectionTitle: match.sectionTitle,
        message: cleanMsg,
      };
    } else if (rawKey && rawKey !== 'targets') {
      const readableLabel = fieldLabel(state.kind, normalizedKey);
      const prefixed = cleanMsg.toLowerCase().startsWith(readableLabel.toLowerCase())
        ? cleanMsg
        : `${readableLabel}: ${cleanMsg}`;
      sectionErrors.push({ step: state.step ?? 0, sectionTitle: stepDefs[state.step ?? 0]?.name || 'Details', message: prefixed });
    } else {
      sectionErrors.push({ step: state.step ?? 0, sectionTitle: stepDefs[state.step ?? 0]?.name || 'Details', message: cleanMsg });
    }
  }

  const orderedFields = Object.values(fieldErrors);
  const topMsg = sanitizeApiMessage(failure.message, orderedFields[0]?.message || sectionErrors[0]?.message || 'Please review the highlighted fields.');

  const isTargetLimit = /maximum of five|five targets/i.test(topMsg);
  if (isTargetLimit && orderedFields.length === 0 && sectionErrors.length === 0) {
    const coursesIdx = stepDefs.findIndex(s => s.name === 'Courses & fees');
    sectionErrors.push({
      step: coursesIdx >= 0 ? coursesIdx : 0,
      sectionTitle: coursesIdx >= 0 ? 'Courses & fees' : 'Details',
      message: topMsg,
    });
  }

  const isFieldValidation = orderedFields.length > 0 || failure.status === 400 || failure.status === 422;
  return {
    category: isFieldValidation ? 'validation' : 'business',
    title: orderedFields.length > 0 ? 'Please fix the highlighted fields' : 'Could not save changes',
    message: orderedFields.length > 0 ? `${orderedFields.length} field${orderedFields.length === 1 ? '' : 's'} returned an error from the server.` : topMsg,
    fieldErrors,
    sectionErrors,
    expandEvidence,
    canRetry: false,
  };
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function scrollElementIntoSafeView(wrapper, focusTarget = null) {
  if (!wrapper) return false;
  const behavior = prefersReducedMotion() ? 'auto' : 'smooth';

  if (focusTarget) {
    try {
      focusTarget.focus({ preventScroll: true });
    } catch {
      focusTarget.focus?.();
    }
  }

  if (typeof window !== 'undefined') {
    const rect = wrapper.getBoundingClientRect?.();
    if (rect && (rect.height > 0 || rect.width > 0)) {
      const header = document.querySelector('header.cms-topbar');
      const footer = document.querySelector('[data-sticky-actions="true"]');
      const headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 72;
      const footerTop = footer ? Math.min(window.innerHeight, footer.getBoundingClientRect().top) : window.innerHeight - 96;
      const topPad = headerBottom + 20;
      const bottomPad = footerTop - 20;

      if (rect.top < topPad || rect.bottom > bottomPad) {
        const available = Math.max(120, bottomPad - topPad);
        const targetTop = rect.height < available
          ? topPad + Math.max(0, (available - rect.height) / 3)
          : topPad;
        const delta = rect.top - targetTop;
        if (typeof window.scrollBy === 'function') {
          window.scrollBy({ top: delta, behavior });
        } else if (typeof wrapper.scrollIntoView === 'function') {
          wrapper.scrollIntoView({ block: 'center', behavior });
        }
      }
      return true;
    }
  }

  try {
    wrapper.scrollIntoView?.({ block: 'center', behavior });
  } catch {
    // Ignore in jsdom
  }
  return true;
}

export function scrollFieldIntoSafeView(fieldKey) {
  if (typeof document === 'undefined' || !fieldKey) return false;
  const inputs = Array.from(document.querySelectorAll('[data-field-key]'));
  const targetInput = inputs.find(el => el.getAttribute('data-field-key') === fieldKey);
  if (!targetInput) return false;

  const wrapper = targetInput.closest('[data-field-wrapper="true"]') || targetInput;
  return scrollElementIntoSafeView(wrapper, targetInput);
}
