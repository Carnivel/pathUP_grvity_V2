'use client';

import { useEffect, useId, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Copy, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  AMOUNT_STATUS_OPTIONS,
  BILLING_UNIT_OPTIONS,
  CADENCE_UNITS,
  CUSTOM_FEE_TYPE_KEY,
  FEE_TYPE_PRESETS,
  amountStatusLabel,
  billingUnitLabel,
  calculateFeeTargetPlan,
  computeFeeSummary,
  createEmptyFeeComponent,
  feeTypeLabel,
  formatMoneyAmount,
  isTruthyFlag,
} from './feeModel';
import { makeFieldDomId, makeFieldKey } from './validation';
import { DOMAIN_HELP_TEXT } from './presentation';
import CurrencyInput from './CurrencyInput';
import { button, input } from './shared';

function useIsDesktop() {
  const [desktop, setDesktop] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    // Default to true if matchMedia returns a stub in tests without a matching width
    const mql = window.matchMedia('(min-width: 768px)');
    return typeof mql.matches === 'boolean' ? (window.innerWidth >= 768 || mql.matches) : true;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia('(min-width: 768px)');
    const update = () => setDesktop(window.innerWidth ? window.innerWidth >= 768 : mql.matches);
    update();
    mql.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      mql.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return desktop;
}

const FOLLOWUP_PREFIX = 'pathup_fee_followup_v1:';

export function buildFeeFollowupKey(username, offeringId) {
  if (!username || !offeringId) return null;
  return `${FOLLOWUP_PREFIX}${username}:${offeringId}`;
}

export function saveFeeFollowupQueue(username, offeringId, payload) {
  const key = buildFeeFollowupKey(username, offeringId);
  if (!key || typeof window === 'undefined') return false;
  try {
    window.sessionStorage.setItem(key, JSON.stringify({ ...payload, savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function readFeeFollowupQueue(username, offeringId) {
  const key = buildFeeFollowupKey(username, offeringId);
  if (!key || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearFeeFollowupQueue(username, offeringId) {
  const key = buildFeeFollowupKey(username, offeringId);
  if (!key || typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function feeRowSlot(rowId) {
  return `fee_comp:${rowId}`;
}

function getPresetValue(componentCode) {
  if (!componentCode) return '';
  return FEE_TYPE_PRESETS.some(p => p.code === componentCode) ? componentCode : CUSTOM_FEE_TYPE_KEY;
}

function FieldErrorText({ error, id }) {
  if (!error) return null;
  return (
    <p id={id} aria-live="polite" className="mt-0.5 flex items-start gap-1 text-xs font-medium text-[var(--cms-error-text)]">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{error}</span>
    </p>
  );
}

export function FeeSummaryPanel({ rows = [], currency = 'INR', compact = false }) {
  const summary = computeFeeSummary(rows, currency);
  const hasAnyRows = rows.length > 0;
  if (!hasAnyRows) return null;

  const hasContent =
    summary.annualMandatory.count > 0 ||
    summary.oneTimeMandatory.count > 0 ||
    summary.optionalBreakdown.length > 0 ||
    summary.refundableDeposits.count > 0 ||
    summary.fullProgramMandatory.count > 0 ||
    summary.fullProgramOptional.count > 0 ||
    summary.unknownItems.length > 0 ||
    summary.missingPeriodItems.length > 0;

  if (!hasContent) return null;

  const fmt = val => formatMoneyAmount(val, currency);

  return (
    <section
      aria-label="Fee summary"
      className="rounded-xl border border-[var(--cms-border-strong)] bg-[var(--cms-surface-subtle)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Live fee summary</h3>
        <span className="text-xs text-[var(--cms-text-muted)]">
          {rows.length} component{rows.length === 1 ? '' : 's'} · {currency?.toUpperCase() || 'INR'}
        </span>
      </div>

      <dl className={`grid gap-2.5 text-sm ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {summary.annualMandatory.count > 0 && (
          <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] p-3">
            <dt className="text-xs text-[var(--cms-text-secondary)]">Annual mandatory fees</dt>
            <dd className="mt-0.5 text-base font-bold cms-tabular text-[var(--cms-text-primary)]">
              {summary.annualMandatory.complete
                ? fmt(summary.annualMandatory.totalDecimal ?? summary.annualMandatory.total)
                : `${fmt(summary.annualMandatory.totalDecimal ?? summary.annualMandatory.total)} (partial)`}
            </dd>
          </div>
        )}

        {summary.oneTimeMandatory.count > 0 && (
          <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] p-3">
            <dt className="text-xs text-[var(--cms-text-secondary)]">One-time mandatory fees</dt>
            <dd className="mt-0.5 text-base font-bold cms-tabular text-[var(--cms-text-primary)]">
              {summary.oneTimeMandatory.complete
                ? fmt(summary.oneTimeMandatory.totalDecimal ?? summary.oneTimeMandatory.total)
                : `${fmt(summary.oneTimeMandatory.totalDecimal ?? summary.oneTimeMandatory.total)} (partial)`}
            </dd>
          </div>
        )}

        {summary.optionalBreakdown.map(opt => (
          <div key={opt.id} className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] p-3">
            <dt className="text-xs text-[var(--cms-text-secondary)]">
              Optional {opt.label.toLowerCase()} fees ({opt.periodLabel.toLowerCase()})
            </dt>
            <dd className="mt-0.5 text-base font-bold cms-tabular text-[var(--cms-text-primary)]">
              {fmt(opt.amountDecimal ?? opt.amount)}
            </dd>
          </div>
        ))}

        {summary.refundableDeposits.count > 0 && (
          <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] p-3">
            <dt className="text-xs text-[var(--cms-text-secondary)]">Refundable deposits</dt>
            <dd className="mt-0.5 text-base font-bold cms-tabular text-[var(--cms-text-primary)]">
              {summary.refundableDeposits.complete ? fmt(summary.refundableDeposits.totalDecimal ?? summary.refundableDeposits.total) : 'Pending amount'}
            </dd>
          </div>
        )}

        {summary.fullProgramMandatory.count > 0 && (
          <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] p-3">
            <dt className="text-xs text-[var(--cms-text-secondary)]">Full-program mandatory total</dt>
            <dd className="mt-0.5 text-base font-bold cms-tabular text-[var(--cms-text-primary)]">
              {summary.fullProgramMandatory.complete ? fmt(summary.fullProgramMandatory.totalDecimal ?? summary.fullProgramMandatory.total) : 'Pending amount'}
            </dd>
            <p className="mt-0.5 text-[11px] text-[var(--cms-text-muted)]">Shown separately from annual totals</p>
          </div>
        )}

        {summary.firstYearMandatory != null && (
          <div className="rounded-lg border border-[var(--cms-action-green)]/40 bg-[var(--cms-active-surface)] p-3">
            <dt className="text-xs font-medium text-[var(--cms-active-text)]">First-year mandatory cost</dt>
            <dd className="mt-0.5 text-base font-bold cms-tabular text-[var(--cms-active-text)]">
              {fmt(summary.firstYearMandatoryDecimal ?? summary.firstYearMandatory)}
            </dd>
          </div>
        )}

        {summary.firstYearWithOptional != null && (
          <div className="rounded-lg border border-[var(--cms-action-green)]/40 bg-[var(--cms-active-surface)] p-3">
            <dt className="text-xs font-medium text-[var(--cms-active-text)]">
              {summary.optionalBreakdown.length === 1
                ? `First-year cost with ${summary.optionalBreakdown[0].label.toLowerCase()}`
                : 'First-year cost with optional charges'}
            </dt>
            <dd className="mt-0.5 text-base font-bold cms-tabular text-[var(--cms-active-text)]">
              {fmt(summary.firstYearWithOptionalDecimal ?? summary.firstYearWithOptional)}
            </dd>
          </div>
        )}
      </dl>

      {(summary.unknownItems.length > 0 || summary.missingPeriodItems.length > 0 || summary.hasFullProgramAndRecurring) && (
        <div className="space-y-1 text-xs text-[var(--cms-text-secondary)]">
          {summary.unknownItems.length > 0 && (
            <p>
              Excluded from totals (amount not confirmed):{' '}
              {summary.unknownItems.map(i => `${i.label} (${amountStatusLabel(i.status).toLowerCase()})`).join(', ')}.
            </p>
          )}
          {summary.missingPeriodItems.length > 0 && (
            <p>
              Enter number of payments per year to annualize:{' '}
              {summary.missingPeriodItems.map(i => `${i.label} (${billingUnitLabel(i.unit).toLowerCase()})`).join(', ')}.
            </p>
          )}
          {summary.hasFullProgramAndRecurring && (
            <p>
              Annual and full-program charges are kept in separate schedules and never double-counted.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function FeeBreakdownTableReview({ rows = [], currency = 'INR' }) {
  if (!rows.length) return null;
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border border-[var(--cms-border)]">
        <table className="w-full border-collapse text-left text-sm [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-[var(--cms-text-secondary)] [&_tr]:border-b [&_tr]:border-[var(--cms-border)] [&_tbody_tr:last-child]:border-b-0">
          <thead className="bg-[var(--cms-surface-subtle)]">
            <tr>
              <th scope="col">Fee type</th>
              <th scope="col">Amount</th>
              <th scope="col">Frequency</th>
              <th scope="col">Mandatory</th>
              <th scope="col">Refundable</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const amountText = row.status === 'known'
                ? formatMoneyAmount(row.amount, currency)
                : amountStatusLabel(row.status);
              const freqText = CADENCE_UNITS.has(row.billing_unit) && row.cadence_count
                ? `${billingUnitLabel(row.billing_unit)} (${row.cadence_count}×/yr)`
                : billingUnitLabel(row.billing_unit);
              return (
                <tr key={row.id || idx}>
                  <td className="font-medium">
                    {feeTypeLabel(row.component_code)}
                    {row.variant_code && row.variant_code !== 'main' && (
                      <span className="ml-1.5 text-xs text-[var(--cms-text-muted)]">({row.variant_code})</span>
                    )}
                  </td>
                  <td className="cms-tabular">{amountText}</td>
                  <td>{freqText}</td>
                  <td>{isTruthyFlag(row.required_flag) ? 'Yes' : 'No'}</td>
                  <td>{isTruthyFlag(row.refundable_flag) ? 'Yes' : 'No'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <FeeSummaryPanel rows={rows} currency={currency} compact />
    </div>
  );
}

export default function FeeBreakdownEditor({
  rows = [],
  scheduleValues = {},
  existingSchedules = [],
  existingScheduleId = null,
  nonFeeTargetCount = 0,
  maxTargets = 5,
  fieldErrors = {},
  onChangeRows,
  onBlurRowField,
  onSaveSplitBatch = null,
  queuedBatch = null,
  onLoadQueuedBatch = null,
  onDismissQueuedBatch = null,
  readOnly = false,
}) {
  const formGroup = useId();
  const isDesktop = useIsDesktop();
  const [expandedCards, setExpandedCards] = useState(() => new Set(rows[0] ? [rows[0].id] : []));
  const [expandedAdvanced, setExpandedAdvanced] = useState(() => new Set());
  const [customActiveIds, setCustomActiveIds] = useState(() => new Set(
    rows.filter(r => r.component_code && getPresetValue(r.component_code) === CUSTOM_FEE_TYPE_KEY).map(r => r.id)
  ));

  const targetPlan = calculateFeeTargetPlan({
    rows,
    scheduleInputs: scheduleValues,
    existingSchedules,
    existingScheduleId,
    nonFeeTargetCount,
    maxTargets,
  });

  const getErr = (rowId, fieldName) => {
    const fKey = makeFieldKey(feeRowSlot(rowId), fieldName);
    return fieldErrors[fKey]?.message || (typeof fieldErrors[fKey] === 'string' ? fieldErrors[fKey] : null);
  };

  const handleRowChange = (rowId, patch) => {
    const nextRows = rows.map(r => (r.id === rowId ? { ...r, ...patch } : r));
    onChangeRows(nextRows, rowId, Object.keys(patch));
  };

  const handlePresetChange = (row, nextPreset) => {
    if (nextPreset === CUSTOM_FEE_TYPE_KEY) {
      setCustomActiveIds(prev => new Set(prev).add(row.id));
      handleRowChange(row.id, {
        component_code: FEE_TYPE_PRESETS.some(p => p.code === row.component_code) ? '' : row.component_code,
      });
      return;
    }
    setCustomActiveIds(prev => {
      const next = new Set(prev);
      next.delete(row.id);
      return next;
    });
    const preset = FEE_TYPE_PRESETS.find(p => p.code === nextPreset);
    const patch = { component_code: nextPreset };
    if (preset && !row._flagsTouched) {
      patch.required_flag = String(preset.defaultRequired);
      patch.refundable_flag = String(preset.defaultRefundable);
    }
    if (preset?.defaultUnit && !row._unitTouched) {
      patch.billing_unit = preset.defaultUnit;
    }
    handleRowChange(row.id, patch);
  };

  const handleAddRow = () => {
    const usedCodes = new Set(rows.map(r => r.component_code));
    const nextPreset = FEE_TYPE_PRESETS.find(p => !usedCodes.has(p.code)) || FEE_TYPE_PRESETS[0];
    const nextRow = createEmptyFeeComponent({
      component_code: nextPreset.code,
      billing_unit: nextPreset.defaultUnit || 'year',
      required_flag: String(nextPreset.defaultRequired),
      refundable_flag: String(nextPreset.defaultRefundable),
    });
    onChangeRows([...rows, nextRow], nextRow.id, ['add']);
    setExpandedCards(prev => new Set(prev).add(nextRow.id));
  };

  const handleDuplicateRow = (row) => {
    const existingVariants = new Set(
      rows
        .filter(r => r.component_code === row.component_code && r.billing_unit === row.billing_unit)
        .map(r => (r.variant_code || 'main').trim())
    );
    let candidateVariant = row.variant_code || 'main';
    if (existingVariants.has(candidateVariant)) {
      let n = 2;
      while (existingVariants.has(`alt-${n}`)) n += 1;
      candidateVariant = `alt-${n}`;
    }
    const copy = {
      ...row,
      id: crypto.randomUUID(),
      _objectKey: undefined,
      _scheduleKey: undefined,
      variant_code: candidateVariant,
    };
    const idx = rows.findIndex(r => r.id === row.id);
    const nextRows = [...rows.slice(0, idx + 1), copy, ...rows.slice(idx + 1)];
    onChangeRows(nextRows, copy.id, ['duplicate']);
    setExpandedCards(prev => new Set(prev).add(copy.id));
    setExpandedAdvanced(prev => new Set(prev).add(copy.id));
  };

  const handleRemoveRow = (rowId) => {
    if (rows.length <= 1) return;
    onChangeRows(rows.filter(r => r.id !== rowId), rowId, ['remove']);
  };

  const toggleCard = (rowId) => {
    setExpandedCards(prev => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const toggleAdvanced = (rowId) => {
    setExpandedAdvanced(prev => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const renderComponentTypeControl = (row, compact = false) => {
    const slot = feeRowSlot(row.id);
    const isCustom = customActiveIds.has(row.id) || (row.component_code && getPresetValue(row.component_code) === CUSTOM_FEE_TYPE_KEY);
    const selectValue = isCustom ? CUSTOM_FEE_TYPE_KEY : getPresetValue(row.component_code);
    const err = getErr(row.id, 'component_code');
    const domId = makeFieldDomId(formGroup, slot, 'component_code');
    const customDomId = domId + '-custom';
    const errId = domId + '-error';

    return (
      <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 gap-1">
        <label htmlFor={isCustom ? customDomId : domId} className={compact ? 'sr-only' : 'text-xs font-medium'}>
          Fee type *
        </label>
        <select
          id={isCustom ? domId + '-preset' : domId}
          data-field-key={isCustom ? undefined : makeFieldKey(slot, 'component_code')}
          aria-invalid={!isCustom && err ? 'true' : undefined}
          aria-describedby={!isCustom && err ? errId : undefined}
          className={input + (!isCustom && err ? ' cms-input-error' : '')}
          value={selectValue}
          disabled={readOnly}
          onChange={e => handlePresetChange(row, e.target.value)}
        >
          <option value="">Choose fee type…</option>
          {FEE_TYPE_PRESETS.map(p => <option key={p.code} value={p.code}>{p.label}</option>)}
          <option value={CUSTOM_FEE_TYPE_KEY}>Other (custom)</option>
        </select>
        {isCustom && (
          <input
            id={customDomId}
            data-field-key={makeFieldKey(slot, 'component_code')}
            type="text"
            aria-label="Custom fee type code"
            aria-invalid={err ? 'true' : undefined}
            aria-describedby={err ? errId : undefined}
            className={input + (err ? ' cms-input-error' : '')}
            placeholder="e.g. uniform_fee"
            maxLength={64}
            value={row.component_code || ''}
            disabled={readOnly}
            onChange={e => handleRowChange(row.id, { component_code: e.target.value })}
            onBlur={() => onBlurRowField?.(slot, 'component_code')}
          />
        )}
        <FieldErrorText error={err} id={errId} />
      </div>
    );
  };

  const renderAmountControl = (row, compact = false) => {
    const slot = feeRowSlot(row.id);
    const statusErr = getErr(row.id, 'status');
    const amountErr = getErr(row.id, 'amount');
    const statusId = makeFieldDomId(formGroup, slot, 'status');
    const amountId = makeFieldDomId(formGroup, slot, 'amount');
    const statusErrId = statusId + '-error';
    const amountErrId = amountId + '-error';

    return (
      <div className="grid min-w-0 gap-1.5">
        <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 gap-1">
          <label htmlFor={statusId} className={compact ? 'sr-only' : 'text-xs font-medium'}>Amount status *</label>
          <select
            id={statusId}
            data-field-key={makeFieldKey(slot, 'status')}
            aria-invalid={statusErr ? 'true' : undefined}
            aria-describedby={statusErr ? statusErrId : undefined}
            className={input + (statusErr ? ' cms-input-error' : '')}
            value={row.status || 'known'}
            disabled={readOnly}
            onChange={e => {
              const nextStatus = e.target.value;
              const patch = { status: nextStatus };
              if (nextStatus === 'confirmed_zero') patch.amount = '0.00';
              else if (nextStatus === 'unknown' || nextStatus === 'on_enquiry') patch.amount = '';
              handleRowChange(row.id, patch);
            }}
            onBlur={() => onBlurRowField?.(slot, 'status')}
          >
            {AMOUNT_STATUS_OPTIONS.map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select>
          <FieldErrorText error={statusErr} id={statusErrId} />
        </div>
        {row.status === 'known' && (
          <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 gap-1">
            <label htmlFor={amountId} className={compact ? 'sr-only' : 'text-xs font-medium'}>
              Amount * <span className="text-[var(--cms-text-muted)]">({scheduleValues.currency?.toUpperCase() || 'INR'})</span>
            </label>
            <CurrencyInput
              id={amountId}
              fieldKey={makeFieldKey(slot, 'amount')}
              value={row.amount ?? ''}
              currency={scheduleValues.currency || 'INR'}
              error={amountErr}
              errorId={amountErrId}
              disabled={readOnly}
              required
              onChange={val => handleRowChange(row.id, { amount: val })}
              onBlur={() => onBlurRowField?.(slot, 'amount')}
            />
            <FieldErrorText error={amountErr} id={amountErrId} />
          </div>
        )}
      </div>
    );
  };

  const renderFrequencyControl = (row, compact = false) => {
    const slot = feeRowSlot(row.id);
    const unitErr = getErr(row.id, 'billing_unit');
    const cadenceErr = getErr(row.id, 'cadence_count');
    const unitId = makeFieldDomId(formGroup, slot, 'billing_unit');
    const cadenceId = makeFieldDomId(formGroup, slot, 'cadence_count');
    const unitErrId = unitId + '-error';
    const cadenceErrId = cadenceId + '-error';
    const needsCadence = CADENCE_UNITS.has(row.billing_unit);

    return (
      <div className="grid min-w-0 gap-1.5">
        <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 gap-1">
          <label htmlFor={unitId} className={compact ? 'sr-only' : 'text-xs font-medium'}>Payment frequency *</label>
          <select
            id={unitId}
            data-field-key={makeFieldKey(slot, 'billing_unit')}
            aria-invalid={unitErr ? 'true' : undefined}
            aria-describedby={unitErr ? unitErrId : undefined}
            className={input + (unitErr ? ' cms-input-error' : '')}
            value={row.billing_unit || ''}
            disabled={readOnly}
            onChange={e => handleRowChange(row.id, {
              billing_unit: e.target.value,
              _unitTouched: true,
              ...(CADENCE_UNITS.has(e.target.value) ? {} : { cadence_count: '' }),
            })}
            onBlur={() => onBlurRowField?.(slot, 'billing_unit')}
          >
            <option value="">Choose…</option>
            {BILLING_UNIT_OPTIONS.map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select>
          <FieldErrorText error={unitErr} id={unitErrId} />
        </div>
        {needsCadence && (
          <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 gap-1">
            <label htmlFor={cadenceId} className="text-[11px] font-medium text-[var(--cms-text-secondary)]">
              Number of payments
            </label>
            <input
              id={cadenceId}
              data-field-key={makeFieldKey(slot, 'cadence_count')}
              aria-invalid={cadenceErr ? 'true' : undefined}
              aria-describedby={cadenceErr ? cadenceErrId : undefined}
              type="number"
              inputMode="numeric"
              min={1}
              max={12}
              step={1}
              placeholder={row.billing_unit === 'semester' ? 'e.g. 2 per yr' : row.billing_unit === 'month' ? 'e.g. 12 per yr' : 'e.g. 3 per yr'}
              className={input + ' cms-tabular' + (cadenceErr ? ' cms-input-error' : '')}
              value={row.cadence_count ?? ''}
              disabled={readOnly}
              onChange={e => handleRowChange(row.id, { cadence_count: e.target.value })}
              onBlur={() => onBlurRowField?.(slot, 'cadence_count')}
            />
            <FieldErrorText error={cadenceErr} id={cadenceErrId} />
          </div>
        )}
      </div>
    );
  };

  const renderAdvancedRowFields = (row) => {
    const slot = feeRowSlot(row.id);
    const variantErr = getErr(row.id, 'variant_code');
    const descErr = getErr(row.id, 'description');
    const variantId = makeFieldDomId(formGroup, slot, 'variant_code');
    const descId = makeFieldDomId(formGroup, slot, 'description');
    return (
      <div className="grid gap-3 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3 md:grid-cols-2">
        <div data-field-wrapper="true" className="cms-field-scroll-target grid gap-1 text-xs font-medium">
          <label htmlFor={variantId}>Fee variant (Advanced)</label>
          <input
            id={variantId}
            data-field-key={makeFieldKey(slot, 'variant_code')}
            type="text"
            maxLength={64}
            className={input + (variantErr ? ' cms-input-error' : '')}
            value={row.variant_code ?? 'main'}
            disabled={readOnly}
            onChange={e => handleRowChange(row.id, { variant_code: e.target.value })}
            onBlur={() => onBlurRowField?.(slot, 'variant_code')}
          />
          <small className="font-normal text-[var(--cms-text-secondary)]">Keep &ldquo;main&rdquo; unless the same fee has multiple tiers (e.g. nri).</small>
          <FieldErrorText error={variantErr} id={variantId + '-error'} />
        </div>
        <div data-field-wrapper="true" className="cms-field-scroll-target grid gap-1 text-xs font-medium">
          <label htmlFor={descId}>Description / notes (optional)</label>
          <input
            id={descId}
            data-field-key={makeFieldKey(slot, 'description')}
            type="text"
            maxLength={500}
            className={input + (descErr ? ' cms-input-error' : '')}
            value={row.description ?? ''}
            disabled={readOnly}
            onChange={e => handleRowChange(row.id, { description: e.target.value })}
            onBlur={() => onBlurRowField?.(slot, 'description')}
          />
          <FieldErrorText error={descErr} id={descId + '-error'} />
        </div>
      </div>
    );
  };

  const renderFlagSelect = (row, fieldName, labelText, compact = false) => {
    const slot = feeRowSlot(row.id);
    const domId = makeFieldDomId(formGroup, slot, fieldName);
    const err = getErr(row.id, fieldName);
    const errId = domId + '-error';
    return (
      <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 gap-1">
        <label htmlFor={domId} className={compact ? 'sr-only' : 'text-xs font-medium'}>{labelText}</label>
        <select
          id={domId}
          data-field-key={makeFieldKey(slot, fieldName)}
          aria-invalid={err ? 'true' : undefined}
          aria-describedby={err ? errId : undefined}
          className={input + (err ? ' cms-input-error' : '')}
          value={isTruthyFlag(row[fieldName]) ? 'true' : 'false'}
          disabled={readOnly}
          onChange={e => handleRowChange(row.id, { [fieldName]: e.target.value, _flagsTouched: true })}
        >
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
        <FieldErrorText error={err} id={errId} />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {queuedBatch?.rows?.length > 0 && onLoadQueuedBatch && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--cms-action-green)]/40 bg-[var(--cms-active-surface)] p-3 text-xs text-[var(--cms-active-text)]">
          <div>
            <p className="font-semibold">
              {queuedBatch.rows.length} remaining fee component{queuedBatch.rows.length === 1 ? '' : 's'} saved from an earlier split
            </p>
            <p className="mt-0.5">Load these remaining charges into this form so nothing is lost.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button + ' !py-1 !text-xs'} onClick={onLoadQueuedBatch}>
              Load remaining charges
            </button>
            {onDismissQueuedBatch && (
              <button type="button" className="underline text-xs cursor-pointer" onClick={onDismissQueuedBatch}>
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--cms-text-primary)]">Fee breakdown</h3>
          <p className="text-xs text-[var(--cms-text-secondary)]">
            {DOMAIN_HELP_TEXT.mandatoryVsOptionalFees} {DOMAIN_HELP_TEXT.refundableDeposits}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium cms-tabular ${
            targetPlan.exceedsLimit
              ? 'border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] text-[var(--cms-error-text)]'
              : 'border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] text-[var(--cms-text-secondary)]'
          }`}
        >
          {targetPlan.totalTargets} / {targetPlan.maxTargets} proposal targets
          ({targetPlan.newScheduleCount > 0 ? `${targetPlan.newScheduleCount} schedule + ` : ''}{targetPlan.componentCount} item{targetPlan.componentCount === 1 ? '' : 's'})
        </span>
      </div>

      {isDesktop ? (
        <div className="overflow-x-auto rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)]">
          <table className="w-full border-collapse text-left text-sm [&_td]:align-top [&_td]:px-2.5 [&_td]:py-2.5 [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-[var(--cms-text-secondary)] [&_tr]:border-b [&_tr]:border-[var(--cms-border)] [&_tbody_tr:last-child]:border-b-0">
            <thead className="bg-[var(--cms-surface-subtle)]">
              <tr>
                <th scope="col" className="min-w-[160px]">Fee type</th>
                <th scope="col" className="min-w-[175px]">Amount</th>
                <th scope="col" className="min-w-[140px]">Payment frequency</th>
                <th scope="col" className="w-24">Mandatory</th>
                <th scope="col" className="w-24">Refundable</th>
                <th scope="col" className="w-28 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const advOpen = expandedAdvanced.has(row.id) || Boolean(getErr(row.id, 'variant_code') || getErr(row.id, 'description'));
                return (
                  <tr key={row.id}>
                    <td colSpan={6} className="!p-0">
                      <div className="grid grid-cols-[minmax(160px,1.2fr)_minmax(175px,1.3fr)_minmax(140px,1.1fr)_96px_96px_112px] items-start gap-2 px-2.5 py-2.5">
                        <div>{renderComponentTypeControl(row, true)}</div>
                        <div>{renderAmountControl(row, true)}</div>
                        <div>{renderFrequencyControl(row, true)}</div>
                        <div>{renderFlagSelect(row, 'required_flag', 'Mandatory fee', true)}</div>
                        <div>{renderFlagSelect(row, 'refundable_flag', 'Refundable', true)}</div>
                        <div className="flex items-center justify-end gap-1 pt-0.5">
                          <button
                            type="button"
                            className="rounded-md border border-[var(--cms-border)] p-1.5 text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                            aria-expanded={advOpen}
                            aria-label={`Advanced settings for fee item ${index + 1}`}
                            title="Variant & notes"
                            onClick={() => toggleAdvanced(row.id)}
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="rounded-md border border-[var(--cms-border)] p-1.5 text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                            aria-label={`Duplicate fee item ${index + 1}`}
                            title="Duplicate fee component"
                            disabled={readOnly}
                            onClick={() => handleDuplicateRow(row)}
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="rounded-md border border-[var(--cms-border)] p-1.5 text-[var(--cms-text-secondary)] hover:bg-rose-50 hover:text-rose-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            aria-label={`Remove fee item ${index + 1}`}
                            title="Remove fee component"
                            disabled={readOnly || rows.length <= 1}
                            onClick={() => handleRemoveRow(row.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {advOpen && <div className="px-2.5 pb-3">{renderAdvancedRowFields(row)}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row, index) => {
            const hasRowError = Boolean(
              getErr(row.id, 'component_code') || getErr(row.id, 'status') || getErr(row.id, 'amount') ||
              getErr(row.id, 'billing_unit') || getErr(row.id, 'cadence_count') || getErr(row.id, 'variant_code')
            );
            const open = expandedCards.has(row.id) || hasRowError;
            const advOpen = expandedAdvanced.has(row.id) || Boolean(getErr(row.id, 'variant_code') || getErr(row.id, 'description'));
            const amountSummary = row.status === 'known' && row.amount
              ? formatMoneyAmount(row.amount, scheduleValues.currency)
              : amountStatusLabel(row.status);
            return (
              <section
                key={row.id}
                className={`rounded-xl border bg-[var(--cms-surface)] p-3.5 space-y-3 ${
                  hasRowError ? 'border-[var(--cms-error-border)]' : 'border-[var(--cms-border)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={open}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left cursor-pointer"
                    onClick={() => toggleCard(row.id)}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--cms-text-primary)]">
                        {index + 1}. {feeTypeLabel(row.component_code)} · {amountSummary}
                      </p>
                      <p className="text-xs text-[var(--cms-text-muted)]">
                        {billingUnitLabel(row.billing_unit)} · {isTruthyFlag(row.required_flag) ? 'Mandatory' : 'Optional'}
                        {isTruthyFlag(row.refundable_flag) ? ' · Refundable' : ''}
                      </p>
                    </div>
                    {open ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded-md border border-[var(--cms-border)] p-1.5 text-[var(--cms-text-secondary)] cursor-pointer"
                      aria-label={`Duplicate fee item ${index + 1}`}
                      disabled={readOnly}
                      onClick={() => handleDuplicateRow(row)}
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-[var(--cms-border)] p-1.5 text-[var(--cms-text-secondary)] cursor-pointer disabled:opacity-40"
                      aria-label={`Remove fee item ${index + 1}`}
                      disabled={readOnly || rows.length <= 1}
                      onClick={() => handleRemoveRow(row.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {open && (
                  <div className="space-y-3 border-t border-[var(--cms-border)] pt-3">
                    {renderComponentTypeControl(row, false)}
                    {renderAmountControl(row, false)}
                    {renderFrequencyControl(row, false)}
                    <div className="grid grid-cols-2 gap-3">
                      {renderFlagSelect(row, 'required_flag', 'Mandatory fee', false)}
                      {renderFlagSelect(row, 'refundable_flag', 'Refundable', false)}
                    </div>
                    <button
                      type="button"
                      className="text-xs font-medium underline text-[var(--cms-text-secondary)] cursor-pointer"
                      aria-expanded={advOpen}
                      onClick={() => toggleAdvanced(row.id)}
                    >
                      {advOpen ? 'Hide variant & notes' : 'Variant & notes (advanced)'}
                    </button>
                    {advOpen && renderAdvancedRowFields(row)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={button} onClick={handleAddRow}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add fee component
          </button>
        </div>
      )}

      {targetPlan.exceedsLimit && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-2"
        >
          <p className="font-semibold">
            Exceeds the 5-target guided proposal limit ({targetPlan.totalTargets} targets needed, maximum {targetPlan.maxTargets})
          </p>
          <p className="text-xs leading-relaxed">
            Core V2 guided proposals can contain up to 5 targets ({targetPlan.newScheduleCount} schedule + {targetPlan.componentCount} fee component{targetPlan.componentCount === 1 ? '' : 's'} = {targetPlan.totalTargets}). All {rows.length} entered charges are preserved here.
          </p>
          {onSaveSplitBatch && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button type="button" className={button + ' !text-xs'} onClick={onSaveSplitBatch}>
                Save first batch (up to 5 targets) &amp; queue remaining items
              </button>
              <span className="text-xs">
                After Batch 1 is approved &amp; published, add the remaining queued charges to the published fee schedule.
              </span>
            </div>
          )}
        </div>
      )}

      <FeeSummaryPanel rows={rows} currency={scheduleValues.currency} />
    </div>
  );
}
