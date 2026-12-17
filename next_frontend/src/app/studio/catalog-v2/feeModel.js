import { FIELDS, givenFields, label, stableKey, stripTariffUnit, target } from './forms';
import {
  formatCurrencyAmount,
  minorUnitsToDecimalString,
  minorUnitsToNumber,
  multiplyMinorUnits,
  parseCurrencyInput,
  sumMinorUnits,
} from './currency';

export const FEE_TYPE_PRESETS = [
  { code: 'tuition', label: 'Tuition', defaultRequired: true, defaultRefundable: false },
  { code: 'admission', label: 'Admission', defaultRequired: true, defaultRefundable: false, defaultUnit: 'one_time' },
  { code: 'registration', label: 'Registration', defaultRequired: true, defaultRefundable: false, defaultUnit: 'one_time' },
  { code: 'exam', label: 'Examination', defaultRequired: true, defaultRefundable: false },
  { code: 'laboratory', label: 'Laboratory', defaultRequired: true, defaultRefundable: false },
  { code: 'library', label: 'Library', defaultRequired: true, defaultRefundable: false },
  { code: 'hostel', label: 'Hostel', defaultRequired: false, defaultRefundable: false },
  { code: 'transport', label: 'Transport', defaultRequired: false, defaultRefundable: false, defaultUnit: 'month' },
  { code: 'caution_deposit', label: 'Caution deposit', defaultRequired: true, defaultRefundable: true, defaultUnit: 'one_time' },
  { code: 'development', label: 'Development fee', defaultRequired: true, defaultRefundable: false },
];

export const CUSTOM_FEE_TYPE_KEY = '__custom__';

const PRESET_ALIASES = {
  deposit: 'Caution deposit',
  exam_fee: 'Examination',
};

export const RECURRING_UNITS = new Set(['year', 'semester', 'term', 'month']);
export const CADENCE_UNITS = new Set(['semester', 'term', 'month']);

export const BILLING_UNIT_OPTIONS = FIELDS.fee_component.find(f => f.name === 'billing_unit').options;
export const AMOUNT_STATUS_OPTIONS = FIELDS.fee_component.find(f => f.name === 'status').options;

export function feeTypeLabel(code) {
  if (!code) return 'Fee';
  const preset = FEE_TYPE_PRESETS.find(item => item.code === code);
  if (preset) return preset.label;
  if (PRESET_ALIASES[code]) return PRESET_ALIASES[code];
  return label(code);
}

export function billingUnitLabel(unit) {
  return BILLING_UNIT_OPTIONS.find(([key]) => key === unit)?.[1] || label(unit);
}

export function amountStatusLabel(status) {
  return AMOUNT_STATUS_OPTIONS.find(([key]) => key === status)?.[1] || label(status);
}

export function createEmptyFeeComponent(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    component_code: 'tuition',
    variant_code: 'main',
    billing_unit: 'year',
    status: 'known',
    amount: '',
    cadence_count: '',
    required_flag: 'true',
    refundable_flag: 'false',
    description: '',
    ...overrides,
  };
}

export function isTruthyFlag(val) {
  return val === true || String(val) === 'true';
}

function isFullProgramRequired(row) {
  return row.billing_unit === 'full_program' && isTruthyFlag(row.required_flag) && !isTruthyFlag(row.refundable_flag);
}

function isRecurringRequired(row) {
  return RECURRING_UNITS.has(row.billing_unit) && isTruthyFlag(row.required_flag) && !isTruthyFlag(row.refundable_flag);
}

/**
 * Group fee component rows into the minimum set of compatible FeeSchedule targets
 * permitted by Core V2 (academic.py, facts.py, fee_math.py, releases.py).
 *
 * - Components with distinct component_code/billing_unit/variant_code can share ONE
 *   primary FeeSchedule across year/semester/month/term/one_time/optional/refundable.
 * - Required non-refundable `full_program` rows are placed on a separate schedule ONLY
 *   when mixed with recurring required non-refundable rows (prevents comparable_fee()
 *   basis collision in releases.py).
 * - Multiple required non-refundable recurring rows sharing the SAME `component_code`
 *   (e.g. alternative tuition tracks) are separated into an alternate schedule so
 *   comparable_fee() remains deterministic.
 */
export function groupFeeComponentsIntoSchedules(rows, baseTariffCode = 'standard', existingSchedules = []) {
  const cleanBase = (baseTariffCode || 'standard').trim() || 'standard';
  const activeRows = (rows || []).filter(Boolean);
  if (!activeRows.length) return [];

  const hasRecurringReq = activeRows.some(isRecurringRequired);
  const buckets = [];
  const primarySeenRequiredCodes = new Set();

  const findOrCreateBucket = (bucketKey, preferredTariff, existingSchedule) => {
    let bucket = buckets.find(b => b.bucketKey === bucketKey);
    if (!bucket) {
      bucket = {
        bucketKey,
        tariffCode: (existingSchedule?.tariffCode && cleanBase === existingSchedule?.baseTariff)
          ? existingSchedule.tariffCode
          : preferredTariff,
        scheduleKey: existingSchedule?.object_key || null,
        existingScheduleMeta: existingSchedule?.meta || null,
        rows: [],
      };
      buckets.push(bucket);
    }
    return bucket;
  };

  for (const row of activeRows) {
    const code = (row.component_code || '').trim();
    const variant = (row.variant_code || 'main').trim() || 'main';

    // If this row was hydrated from an existing schedule and stays compatible, keep its schedule bucket
    if (isFullProgramRequired(row) && hasRecurringReq) {
      const suffix = `${cleanBase}-full_program`.slice(0, 64);
      const existing = existingSchedules.find(s => s.object_key === row._scheduleKey && s.bucketType === 'full_program')
        || existingSchedules.find(s => s.tariffCode?.endsWith('-full_program'));
      const bucket = findOrCreateBucket('full_program', suffix, existing);
      bucket.rows.push(row);
      continue;
    }

    if (isRecurringRequired(row) && code && primarySeenRequiredCodes.has(code)) {
      const altKey = `alt:${code}:${variant}:${row.billing_unit}`;
      const suffix = `${cleanBase}-${variant}-${row.billing_unit}`.slice(0, 64);
      const existing = existingSchedules.find(s => s.object_key === row._scheduleKey && s.bucketType === 'alt');
      const bucket = findOrCreateBucket(altKey, suffix, existing);
      bucket.rows.push(row);
      continue;
    }

    if (isRecurringRequired(row) && code) {
      primarySeenRequiredCodes.add(code);
    }

    const existing = existingSchedules.find(s => s.object_key === row._scheduleKey && s.bucketType !== 'full_program')
      || existingSchedules[0];
    const bucket = findOrCreateBucket('primary', cleanBase.slice(0, 64), existing);
    bucket.rows.push(row);
  }

  return buckets;
}

export function detectDuplicateFeeComponents(rows, scheduleInputs = {}) {
  const buckets = groupFeeComponentsIntoSchedules(rows, scheduleInputs.tariff_code);
  const duplicates = [];
  const rowIndexById = new Map(rows.map((r, idx) => [r.id, idx]));

  for (const bucket of buckets) {
    const seen = new Map();
    for (const row of bucket.rows) {
      const code = (row.component_code || '').trim();
      const variant = (row.variant_code || 'main').trim() || 'main';
      const unit = row.billing_unit || '';
      if (!code || !unit) continue;
      const sig = `${code}\0${variant}\0${unit}`;
      const rowIdx = rowIndexById.get(row.id) ?? 0;
      if (seen.has(sig)) {
        const firstIdx = seen.get(sig);
        duplicates.push({
          rowId: row.id,
          rowIndex: rowIdx,
          firstIndex: firstIdx,
          code,
          variant,
          unit,
          message: `Fee item ${rowIdx + 1} duplicates item ${firstIdx + 1} (${feeTypeLabel(code)} · ${billingUnitLabel(unit)} · ${variant}). Change the fee type, payment frequency, or Fee variant (Advanced).`,
        });
      } else {
        seen.set(sig, rowIdx);
      }
    }
  }
  return duplicates;
}

export function calculateFeeTargetPlan({
  rows,
  scheduleInputs = {},
  existingSchedules = [],
  existingScheduleId = null,
  nonFeeTargetCount = 0,
  maxTargets = 5,
}) {
  const buckets = groupFeeComponentsIntoSchedules(rows, scheduleInputs.tariff_code, existingSchedules);
  const newScheduleCount = existingScheduleId ? 0 : buckets.length;
  const componentCount = rows.length;
  const feeTargetsCount = newScheduleCount + componentCount;
  const totalTargets = nonFeeTargetCount + feeTargetsCount;
  const remainingBudget = Math.max(0, maxTargets - nonFeeTargetCount);

  return {
    buckets,
    newScheduleCount,
    componentCount,
    feeTargetsCount,
    totalTargets,
    maxTargets,
    remainingBudget,
    exceedsLimit: totalTargets > maxTargets,
    excessCount: Math.max(0, totalTargets - maxTargets),
  };
}

export function partitionRowsForTargetBudget({ rows, scheduleInputs = {}, existingSchedules = [], existingScheduleId = null, nonFeeTargetCount = 0, maxTargets = 5 }) {
  const remainingBudget = Math.max(0, maxTargets - nonFeeTargetCount);
  const included = [];
  const deferred = [];

  for (const row of rows) {
    const candidate = [...included, row];
    const plan = calculateFeeTargetPlan({
      rows: candidate,
      scheduleInputs,
      existingSchedules,
      existingScheduleId,
      nonFeeTargetCount,
      maxTargets,
    });
    if (plan.totalTargets <= maxTargets) {
      included.push(row);
    } else {
      deferred.push(row);
    }
  }

  return {
    included,
    deferred,
    remainingBudget,
  };
}

export function buildFeeTargetsFromRows({
  rows,
  scheduleInputs,
  offeringKey,
  existingScheduleId = null,
  keysRef,
  preservedTargetMeta = {},
  existingSchedules = [],
}) {
  const cleanSchedule = givenFields('fee_schedule', scheduleInputs);
  if (!cleanSchedule.tariff_code?.trim()) {
    cleanSchedule.tariff_code = 'standard';
  }
  const buckets = groupFeeComponentsIntoSchedules(rows, cleanSchedule.tariff_code, existingSchedules);
  const targets = [];

  buckets.forEach((bucket, idx) => {
    let scheduleKey = existingScheduleId || bucket.scheduleKey;
    if (!scheduleKey) {
      const slot = idx === 0 ? 'fee_schedule_primary' : `fee_schedule_${bucket.bucketKey}`;
      scheduleKey = stableKey(keysRef, slot);
    }

    if (!existingScheduleId) {
      const schedMeta = preservedTargetMeta[scheduleKey] || {};
      const schedExtra = schedMeta.extraFields || {};
      const tariff = (bucket.tariffCode || cleanSchedule.tariff_code).slice(0, 64);
      targets.push(target(
        'fee_schedule',
        scheduleKey,
        {
          ...schedExtra,
          ...cleanSchedule,
          offering_id: offeringKey || cleanSchedule.offering_id,
          tariff_code: tariff,
        },
        schedMeta.base_version_id ?? null,
        schedMeta.action || 'create',
        schedMeta,
      ));
    }

    for (const row of bucket.rows) {
      const compKey = row._objectKey || stableKey(keysRef, `fee_comp_${row.id}`);
      const compMeta = preservedTargetMeta[compKey] || {};
      const compExtra = compMeta.extraFields || {};
      const currency = cleanSchedule.currency || scheduleInputs?.currency || 'INR';
      const compFields = givenFields('fee_component', {
        ...row,
        variant_code: (row.variant_code || 'main').trim() || 'main',
      }, null, { currency });
      if (compFields.status === 'known') {
        const parsed = parseCurrencyInput(compFields.amount, currency, { allowZero: false });
        if (!parsed.valid) {
          throw new Error(parsed.error || `Enter a positive amount for ${feeTypeLabel(row.component_code)}, or choose Confirmed zero.`);
        }
        compFields.amount = parsed.canonical;
      }
      targets.push(target(
        'fee_component',
        compKey,
        {
          ...compExtra,
          ...compFields,
          schedule_id: scheduleKey,
        },
        compMeta.base_version_id ?? null,
        compMeta.action || 'create',
        compMeta,
      ));
    }
  });

  return targets;
}

function parseKnownMinorAmount(row, currency = 'INR') {
  if (row.status === 'confirmed_zero') return 0n;
  if (row.status === 'known') {
    const parsed = parseCurrencyInput(row.amount, currency, { allowZero: false });
    if (parsed.valid) return parsed.minorUnits;
  }
  return null;
}

function annualizeRow(row, currency = 'INR') {
  const unit = row.billing_unit;
  const amountMinor = parseKnownMinorAmount(row, currency);
  if (amountMinor === null) {
    return { annualMinor: null, reason: row.status === 'on_enquiry' ? 'on_enquiry' : 'unknown_amount' };
  }
  if (unit === 'year') {
    return { annualMinor: amountMinor, reason: null };
  }
  if (CADENCE_UNITS.has(unit)) {
    if (row.status === 'confirmed_zero') {
      return { annualMinor: 0n, reason: null };
    }
    const cadenceStr = String(row.cadence_count ?? '').trim();
    const cadence = /^\d+$/.test(cadenceStr) ? Number(cadenceStr) : NaN;
    if (Number.isInteger(cadence) && cadence >= 1) {
      return { annualMinor: multiplyMinorUnits(amountMinor, cadence), reason: null };
    }
    return { annualMinor: null, reason: 'missing_periods' };
  }
  return { annualMinor: null, reason: 'not_annual' };
}

export function formatMoneyAmount(amount, currency = 'INR') {
  return formatCurrencyAmount(amount, currency);
}

/**
 * Deterministic financial summary for fee rows:
 * - Uses integer minor units (BigInt paise/cents) to avoid floating-point errors.
 * - Never treats unknown/on_enquiry as zero.
 * - Never assumes billing periods for semester/term/month without cadence_count.
 * - Never double-counts full_program tuition with annual tuition.
 * - Separates mandatory, optional, refundable deposits, one-time, recurring, and unknown items.
 */
export function computeFeeSummary(rows = [], currency = 'INR') {
  const recurringMandatory = [];
  const recurringOptional = [];
  const oneTimeMandatory = [];
  const oneTimeOptional = [];
  const refundableDeposits = [];
  const fullProgramMandatory = [];
  const fullProgramOptional = [];
  const unknownItems = [];
  const missingPeriodItems = [];

  for (const row of rows) {
    const required = isTruthyFlag(row.required_flag);
    const refundable = isTruthyFlag(row.refundable_flag);
    const unit = row.billing_unit;
    const labelText = feeTypeLabel(row.component_code);
    const knownMinor = parseKnownMinorAmount(row, currency);

    if (row.status === 'unknown' || row.status === 'on_enquiry') {
      unknownItems.push({
        id: row.id,
        label: labelText,
        unit,
        status: row.status,
        required,
        refundable,
      });
      continue;
    }

    if (refundable) {
      refundableDeposits.push({
        id: row.id,
        label: labelText,
        unit,
        required,
        amountMinor: knownMinor,
        amount: minorUnitsToNumber(knownMinor),
      });
      continue;
    }

    if (unit === 'full_program') {
      const targetList = required ? fullProgramMandatory : fullProgramOptional;
      targetList.push({
        id: row.id,
        label: labelText,
        amountMinor: knownMinor,
        amount: minorUnitsToNumber(knownMinor),
      });
      continue;
    }

    if (unit === 'one_time') {
      const targetList = required ? oneTimeMandatory : oneTimeOptional;
      targetList.push({
        id: row.id,
        label: labelText,
        amountMinor: knownMinor,
        amount: minorUnitsToNumber(knownMinor),
      });
      continue;
    }

    if (RECURRING_UNITS.has(unit)) {
      const { annualMinor, reason } = annualizeRow(row, currency);
      if (reason === 'missing_periods') {
        missingPeriodItems.push({
          id: row.id,
          label: labelText,
          unit,
          amountMinor: knownMinor,
          amount: minorUnitsToNumber(knownMinor),
          required,
        });
      }
      const targetList = required ? recurringMandatory : recurringOptional;
      targetList.push({
        id: row.id,
        label: labelText,
        unit,
        perPeriodMinor: knownMinor,
        perPeriodAmount: minorUnitsToNumber(knownMinor),
        cadenceCount: row.cadence_count ? Number(row.cadence_count) : null,
        annualMinor,
        annualAmount: minorUnitsToNumber(annualMinor),
      });
    }
  }

  const sumResolved = (items, minorField = 'amountMinor') => {
    const valid = items.filter(item => typeof item[minorField] === 'bigint');
    if (!items.length) {
      return { totalMinor: 0n, totalDecimal: '0.00', total: 0, complete: true, count: 0, resolvedCount: 0 };
    }
    const totalMinor = sumMinorUnits(valid.map(item => item[minorField]));
    return {
      totalMinor,
      totalDecimal: minorUnitsToDecimalString(totalMinor),
      total: minorUnitsToNumber(totalMinor),
      complete: valid.length === items.length,
      count: items.length,
      resolvedCount: valid.length,
    };
  };

  const annualMandatory = sumResolved(recurringMandatory, 'annualMinor');
  const annualOptional = sumResolved(recurringOptional, 'annualMinor');
  const oneTimeMandatorySum = sumResolved(oneTimeMandatory, 'amountMinor');
  const oneTimeOptionalSum = sumResolved(oneTimeOptional, 'amountMinor');
  const refundableSum = sumResolved(refundableDeposits, 'amountMinor');
  const fullProgramMandatorySum = sumResolved(fullProgramMandatory, 'amountMinor');
  const fullProgramOptionalSum = sumResolved(fullProgramOptional, 'amountMinor');

  const hasAnnualMandatoryItems = recurringMandatory.length > 0;
  const hasOneTimeMandatoryItems = oneTimeMandatory.length > 0;
  const hasUnknownMandatory = unknownItems.some(i => i.required && !i.refundable);
  const hasMissingPeriodMandatory = missingPeriodItems.some(i => i.required);

  // First-year mandatory cost excludes full_program rows (never double-counts) and excludes refundable deposits
  const canComputeFirstYearMandatory =
    (hasAnnualMandatoryItems || hasOneTimeMandatoryItems)
    && !hasUnknownMandatory
    && !hasMissingPeriodMandatory
    && annualMandatory.complete
    && oneTimeMandatorySum.complete;

  const firstYearMandatoryMinor = canComputeFirstYearMandatory
    ? annualMandatory.totalMinor + oneTimeMandatorySum.totalMinor
    : null;
  const firstYearMandatory = firstYearMandatoryMinor !== null
    ? minorUnitsToNumber(firstYearMandatoryMinor)
    : null;

  const hasOptionalNonRefundable = recurringOptional.length > 0 || oneTimeOptional.length > 0;
  const hasUnknownOptional = unknownItems.some(i => !i.required && !i.refundable);
  const hasMissingPeriodOptional = missingPeriodItems.some(i => !i.required);

  const canComputeFirstYearWithOptional =
    canComputeFirstYearMandatory
    && hasOptionalNonRefundable
    && !hasUnknownOptional
    && !hasMissingPeriodOptional
    && annualOptional.complete
    && oneTimeOptionalSum.complete;

  const firstYearWithOptionalMinor = canComputeFirstYearWithOptional
    ? firstYearMandatoryMinor + annualOptional.totalMinor + oneTimeOptionalSum.totalMinor
    : null;
  const firstYearWithOptional = firstYearWithOptionalMinor !== null
    ? minorUnitsToNumber(firstYearWithOptionalMinor)
    : null;

  // Group optional breakdown by label for readable summary lines ("Optional hostel fees: ₹24,000")
  const optionalBreakdown = [];
  for (const item of recurringOptional) {
    if (typeof item.annualMinor === 'bigint') {
      optionalBreakdown.push({
        id: item.id,
        label: item.label,
        amountMinor: item.annualMinor,
        amountDecimal: minorUnitsToDecimalString(item.annualMinor),
        amount: item.annualAmount,
        periodLabel: 'Annual',
      });
    }
  }
  for (const item of oneTimeOptional) {
    if (typeof item.amountMinor === 'bigint') {
      optionalBreakdown.push({
        id: item.id,
        label: item.label,
        amountMinor: item.amountMinor,
        amountDecimal: minorUnitsToDecimalString(item.amountMinor),
        amount: item.amount,
        periodLabel: 'One-time',
      });
    }
  }

  return {
    currency,
    annualMandatory,
    annualOptional,
    oneTimeMandatory: oneTimeMandatorySum,
    oneTimeOptional: oneTimeOptionalSum,
    refundableDeposits: { ...refundableSum, items: refundableDeposits },
    fullProgramMandatory: fullProgramMandatorySum,
    fullProgramOptional: fullProgramOptionalSum,
    optionalBreakdown,
    firstYearMandatoryMinor,
    firstYearMandatoryDecimal: firstYearMandatoryMinor !== null ? minorUnitsToDecimalString(firstYearMandatoryMinor) : null,
    firstYearMandatory,
    firstYearWithOptionalMinor,
    firstYearWithOptionalDecimal: firstYearWithOptionalMinor !== null ? minorUnitsToDecimalString(firstYearWithOptionalMinor) : null,
    firstYearWithOptional,
    unknownItems,
    missingPeriodItems,
    hasFullProgramAndRecurring: fullProgramMandatory.length > 0 && recurringMandatory.length > 0,
  };
}
