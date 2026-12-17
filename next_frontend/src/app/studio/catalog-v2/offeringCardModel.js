import { computeFeeSummary, formatMoneyAmount } from './feeModel';
import { label } from './forms';
import { MODE_LABELS, formatActionRecordLabel, formatLanguageLabel } from './presentation';

export const CORE_OFFERING_FIELD_NAMES = [
  'course_id',
  'mode_code',
  'offering_status',
  'duration_months',
  'language_code',
  'first_year_id',
];

export const ADVANCED_OFFERING_FIELD_NAMES = [
  'delivery_variant_code',
  'official_title',
  'last_year_id',
];

export function formatOfferingDuration(months) {
  if (months == null || months === '') return null;
  const num = Number(months);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num % 12 === 0) {
    const years = num / 12;
    return years === 1 ? '1 year' : `${years} years`;
  }
  return num === 1 ? '1 month' : `${num} months`;
}

export function formatOfferingCourseName(fields = {}, displayNames = {}, referenceLabels = {}) {
  const courseName =
    fields.official_title?.trim()
    || referenceLabels?.[fields.course_id]
    || displayNames?.[fields.course_id]
    || '';
  return courseName || 'Untitled course';
}

export function formatOfferingReviewHeading(record, names = {}) {
  const fields = record?.fields || {};
  const related = record?.reference_labels || {};
  const courseName =
    fields.official_title?.trim()
    || related.course_id
    || names?.[fields.course_id]
    || (record?.object_key ? names?.[record.object_key] : '')
    || '';
  const modeLabel = fields.mode_code ? (MODE_LABELS[fields.mode_code] || label(fields.mode_code)) : '';
  const variant = fields.delivery_variant_code && fields.delivery_variant_code !== 'main'
    ? fields.delivery_variant_code
    : '';
  const parts = [courseName, modeLabel, variant].filter(Boolean);
  if (!parts.length) {
    return formatActionRecordLabel(record?.action || 'create', 'offering');
  }
  if (record?.action && record.action !== 'create') {
    return formatActionRecordLabel(record.action, 'offering', parts.join(' · '));
  }
  return parts.join(' · ');
}

export function getOfferingDuplicateConflict(slot, slots = [], values = {}, displayNames = {}) {
  const current = values?.[slot] || {};
  if (!current.course_id || !current.mode_code) return null;
  const currentVariant = String(current.delivery_variant_code || 'main').trim() || 'main';
  const currentIdx = slots.indexOf(slot);

  for (let i = 0; i < slots.length; i += 1) {
    const otherSlot = slots[i];
    if (otherSlot === slot) continue;
    const other = values?.[otherSlot] || {};
    if (!other.course_id || !other.mode_code) continue;
    const otherVariant = String(other.delivery_variant_code || 'main').trim() || 'main';
    if (
      other.course_id === current.course_id
      && other.mode_code === current.mode_code
      && otherVariant === currentVariant
    ) {
      const courseName = displayNames?.[current.course_id] || 'Selected course';
      const modeLabel = label(current.mode_code);
      return {
        conflictingSlot: otherSlot,
        conflictingIndex: i,
        currentIndex: currentIdx,
        message: `Duplicates Course ${i + 1} (${courseName} · ${modeLabel}${currentVariant !== 'main' ? ` · ${currentVariant}` : ''}). Choose a different course, study mode, or delivery variant.`,
      };
    }
  }
  return null;
}

export function getSlotObjectKey(slot, keysMap = {}) {
  if (!slot) return null;
  return keysMap?.[slot] || (slot === 'offering' ? null : slot);
}

export function findSlotByObjectKey(objectKey, slots = [], keysMap = {}) {
  if (!objectKey) return slots[0] || null;
  for (const slot of slots) {
    if (slot === objectKey || keysMap?.[slot] === objectKey) {
      return slot;
    }
  }
  return null;
}

export function isOfferingCardPopulated(fields = {}) {
  const variant = String(fields.delivery_variant_code || 'main').trim();
  return Boolean(
    fields.course_id
    || fields.official_title?.trim()
    || (fields.duration_months != null && String(fields.duration_months).trim() !== '')
    || fields.language_code?.trim()
    || fields.first_year_id
    || fields.last_year_id
    || (variant && variant !== 'main')
  );
}

export function countPopulatedAdvancedFields(fields = {}) {
  let count = 0;
  const variant = String(fields.delivery_variant_code || 'main').trim();
  if (variant && variant !== 'main') count += 1;
  if (fields.official_title?.trim()) count += 1;
  if (fields.language_code?.trim()) count += 1;
  if (fields.last_year_id) count += 1;
  return count;
}

export function evaluateOfferingCardStatus({
  slot,
  index = 0,
  slots = ['offering'],
  values = {},
  displayNames = {},
  referenceLabels = {},
  fieldErrors = {},
  feeContext = {},
}) {
  const data = values?.[slot] || {};
  const slotErrors = Object.values(fieldErrors || {}).filter(err => err?.slot === slot);
  const duplicateConflict = getOfferingDuplicateConflict(slot, slots, values, displayNames);
  const hasAdvancedError = slotErrors.some(err => ADVANCED_OFFERING_FIELD_NAMES.includes(err.field));

  const missingRequired =
    !data.course_id
    || !data.mode_code
    || !String(data.delivery_variant_code || '').trim()
    || !data.offering_status;

  const hasSlotErrors = slotErrors.length > 0 || Boolean(duplicateConflict);
  const isComplete = !hasSlotErrors && !missingRequired;
  const statusTone = hasSlotErrors ? 'error' : isComplete ? 'complete' : 'attention';
  const statusLabel = isComplete ? 'Complete' : 'Needs attention';

  const courseTitle = data.course_id || data.official_title?.trim()
    ? formatOfferingCourseName(data, displayNames, referenceLabels)
    : `Course ${index + 1} · Select a course`;

  const modeText = data.mode_code ? label(data.mode_code) : 'Study mode not set';
  const variantText = data.delivery_variant_code && data.delivery_variant_code !== 'main'
    ? data.delivery_variant_code
    : null;
  const durationText = formatOfferingDuration(data.duration_months);
  const languageText = data.language_code ? formatLanguageLabel(data.language_code) : null;
  const firstYearText = data.first_year_id ? (displayNames?.[data.first_year_id] || 'Academic year set') : null;
  const lastYearText = data.last_year_id ? (displayNames?.[data.last_year_id] || '') : '';
  const yearText = firstYearText && lastYearText && lastYearText !== firstYearText
    ? `${firstYearText} – ${lastYearText}`
    : firstYearText;
  const statusNote = data.offering_status && data.offering_status !== 'active'
    ? label(data.offering_status)
    : null;

  const summaryLine = [modeText, variantText, durationText, languageText, yearText, statusNote]
    .filter(Boolean)
    .join(' · ');

  let feeLine = 'Fees pending publication';
  let awaitingFees = true;
  if (feeContext.hasInlineFeesForSlot) {
    awaitingFees = false;
    const currency = feeContext.currency || 'INR';
    const summary = computeFeeSummary(feeContext.feeComponents || [], currency);
    if (summary.annualMandatory.count > 0 && summary.annualMandatory.complete) {
      feeLine = `${formatMoneyAmount(summary.annualMandatory.total, currency)}/year`;
    } else if (summary.fullProgramMandatory.count > 0 && summary.fullProgramMandatory.complete) {
      feeLine = `${formatMoneyAmount(summary.fullProgramMandatory.total, currency)} full program`;
    } else if (summary.oneTimeMandatory.count > 0 && summary.oneTimeMandatory.complete) {
      feeLine = `${formatMoneyAmount(summary.oneTimeMandatory.total, currency)} one-time`;
    } else if ((feeContext.feeComponents || []).some(r => r.status === 'unknown' || r.status === 'on_enquiry')) {
      feeLine = 'Fees on enquiry / unconfirmed';
    } else {
      feeLine = 'Fees incomplete';
    }
  } else if (feeContext.localPreparedFeesCount > 0) {
    feeLine = `Fees prepared locally (${feeContext.localPreparedFeesCount} item${feeContext.localPreparedFeesCount === 1 ? '' : 's'})`;
  }

  return {
    slot,
    index,
    courseTitle,
    summaryLine,
    feeLine,
    awaitingFees,
    isComplete,
    hasSlotErrors,
    hasAdvancedError,
    missingRequired,
    duplicateConflict,
    slotErrors,
    statusTone,
    statusLabel,
    isPopulated: isOfferingCardPopulated(data),
    advancedFieldCount: countPopulatedAdvancedFields(data),
  };
}

export function summarizeOfferingSection({
  slots = [],
  values = {},
  displayNames = {},
  referenceLabels = {},
  fieldErrors = {},
  includeCampusFee = false,
  feeComponents = [],
  currency = 'INR',
  dependencies = [],
}) {
  const cards = slots.map((slot, index) => {
    const courseId = values?.[slot]?.course_id;
    const matchingDep = courseId
      ? dependencies.find(d => d.publishedCourseKey === courseId || d.courseObjectKey === courseId)
      : null;
    const hasInlineFeesForSlot = Boolean(includeCampusFee && slots.length === 1 && slot === 'offering');
    return evaluateOfferingCardStatus({
      slot,
      index,
      slots,
      values,
      displayNames,
      referenceLabels,
      fieldErrors,
      feeContext: {
        hasInlineFeesForSlot,
        feeComponents,
        currency,
        localPreparedFeesCount: matchingDep?.preparedFees?.rows?.length || 0,
      },
    });
  });

  const totalCount = cards.length;
  const completeCount = cards.filter(c => c.isComplete).length;
  const needsAttentionCount = totalCount - completeCount;
  const awaitingFeesCount = cards.filter(c => c.awaitingFees).length;
  const firstIncompleteSlot = cards.find(c => !c.isComplete)?.slot || null;

  const parts = [`${totalCount} ${totalCount === 1 ? 'course' : 'courses'} prepared`];
  if (needsAttentionCount > 0) {
    parts.push(`${needsAttentionCount} needs attention`);
  }
  if (awaitingFeesCount > 0) {
    parts.push(`${awaitingFeesCount} awaiting fees`);
  } else if (totalCount === 1 && cards[0]?.feeLine) {
    parts.push(cards[0].feeLine);
  }

  return {
    cards,
    totalCount,
    completeCount,
    needsAttentionCount,
    awaitingFeesCount,
    firstIncompleteSlot,
    summaryText: parts.join(' · '),
  };
}

export function buildDuplicatedOfferingValues(sourceValues = {}) {
  return {
    course_id: sourceValues.course_id || '',
    mode_code: sourceValues.mode_code || '',
    delivery_variant_code: sourceValues.delivery_variant_code || 'main',
    offering_status: sourceValues.offering_status || 'active',
    official_title: '',
    duration_months: sourceValues.duration_months ?? '',
    language_code: sourceValues.language_code ?? '',
    first_year_id: sourceValues.first_year_id || '',
    last_year_id: sourceValues.last_year_id || '',
  };
}
