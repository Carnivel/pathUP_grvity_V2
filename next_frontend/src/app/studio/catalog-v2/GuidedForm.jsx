'use client';

import { MAX_COLLEGE_COURSES } from './collegeLimits';
import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { StudioUserContext } from '../StudioShell';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, ChevronDown, ChevronUp, Plus, ShieldAlert, SlidersHorizontal, Undo2, WifiOff } from 'lucide-react';
import { studioApi } from '@/lib/studioApi';
import {
  FIELDS,
  ROOT,
  WORKFLOWS,
  addDaysIso,
  addMinutesDateTimeLocal,
  applyEvidence,
  fieldLabel,
  fieldsEqual,
  formValue,
  formatDurationReview,
  isValidIsoDate,
  label,
  normalizeDateInputs,
  pageSlug,
  parseDateTimeLocalParts,
  reviewValue,
  rowLabel,
} from './forms';
import {
  COUNTRY_OPTIONS,
  DOMAIN_HELP_TEXT,
  FIELD_HINTS,
  LANGUAGE_OPTIONS,
  OTHER_COUNTRY_KEY,
  OTHER_LANGUAGE_KEY,
  OTHER_STUDY_YEAR_KEY,
  STUDY_YEAR_OPTIONS,
  formatActionRecordLabel,
  formatCountryLabel,
  formatTariffCodeLabel,
  recordLabel,
} from './presentation';
import { buildProposalReviewSections } from './reviewSections';
import {
  assembleWithEvidence,
  buildLocalDisplayNames,
  clearClaimsForChangedField,
  extractProposalBaseFields,
  hydrateProposalState,
} from './proposalHydration';
import {
  getStepDefinitions,
  makeFieldDomId,
  makeFieldKey,
  mapBackendError,
  optionalSlugField,
  scrollElementIntoSafeView,
  scrollFieldIntoSafeView,
  slugField,
  streamField,
  validateAllWizardSteps,
  validateSingleField,
  validateSlotCrossFields,
  validateStepState,
} from './validation';
import FeeBreakdownEditor, {
  FeeBreakdownTableReview,
  clearFeeFollowupQueue,
  feeRowSlot,
  readFeeFollowupQueue,
  saveFeeFollowupQueue,
} from './FeeBreakdownEditor';
import {
  calculateFeeTargetPlan,
  createEmptyFeeComponent,
  detectDuplicateFeeComponents,
  partitionRowsForTargetBudget,
} from './feeModel';
import {
  EntityPicker,
  ErrorMessage,
  Heading,
  Loading,
  button,
  catalogQuery,
  formatValue,
  input,
  panel,
  primary,
  table,
  useCatalog,
  workflowUrl,
} from './shared';
import CoursePicker from './CoursePicker';
import CourseOfferingCard from './CourseOfferingCard';
import CreateCourseDrawer from './CreateCourseDrawer';
import CurrencyInput from './CurrencyInput';
import DependencySummary from './DependencySummary';
import {
  ADVANCED_OFFERING_FIELD_NAMES,
  buildDuplicatedOfferingValues,
  findSlotByObjectKey,
  formatOfferingCourseName,
  formatOfferingReviewHeading,
  isOfferingCardPopulated,
  summarizeOfferingSection,
} from './offeringCardModel';
import { explainCollegeTargetGuidance, validatePublishedCourseMatch } from './dependencyModel';
import { refreshAllDependencies } from './dependencyRefresh';
import {
  clearOfferingResumeHandoff,
  migrateDependencyScope,
  readDependencyScope,
  readOfferingResumeHandoff,
  writeDependencyScope,
} from './dependencyStorage';

const suggestionsFor = {
  component_code: ['tuition', 'admission', 'exam', 'hostel', 'transport', 'deposit'],
};
const hints = FIELD_HINTS;

const DATE_RANGE_PARTNERS = {
  effective_from: { partner: 'effective_to', role: 'start' },
  effective_to: { partner: 'effective_from', role: 'end' },
  start_on: { partner: 'end_on', role: 'start' },
  end_on: { partner: 'start_on', role: 'end' },
  valid_from: { partner: 'valid_to', role: 'start' },
  valid_to: { partner: 'valid_from', role: 'end' },
};

const DATETIME_RANGE_PARTNERS = {
  opens_at: { partner: 'closes_at', role: 'start' },
  closes_at: { partner: 'opens_at', role: 'end' },
};

const SAVE_STATUS_LABELS = {
  saved: { text: 'Saved', cls: 'border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] text-[var(--cms-text-secondary)]' },
  dirty: { text: 'Unsaved changes', cls: 'border-amber-300 bg-amber-50 text-amber-900' },
  saving: { text: 'Saving…', cls: 'border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] text-[var(--cms-text-primary)]' },
  failed: { text: 'Failed to save', cls: 'border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] text-[var(--cms-error-text)]' },
};

export function AdvancedSettingsPanel({
  title = 'Advanced settings',
  summary = '',
  open = false,
  hasError = false,
  onToggle,
  children,
}) {
  const panelId = useId();
  const effectiveOpen = Boolean(open || hasError);
  return (
    <div className={`rounded-lg border p-3.5 ${hasError ? 'border-[var(--cms-error-border)] bg-[var(--cms-error-bg)]/30' : 'border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]'}`}>
      <button
        type="button"
        aria-expanded={effectiveOpen}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex w-full flex-wrap items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--cms-text-primary)] cursor-pointer min-h-[32px]"
      >
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--cms-text-secondary)]" aria-hidden="true" />
          <span>{title}</span>
        </span>
        <span className="inline-flex items-center gap-2 font-normal text-[var(--cms-text-secondary)]">
          {summary && <span>{summary}</span>}
          {effectiveOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </span>
      </button>
      {effectiveOpen && (
        <div id={panelId} className="mt-3 border-t border-[var(--cms-border)] pt-3">
          {children}
        </div>
      )}
    </div>
  );
}

export function academicDates(label, now = new Date()) {
  const start = Number(String(label || '').match(/\b\d{4}\b/)?.[0]) || now.getFullYear() - Number(now.getMonth() < 5);
  return { effective_from: String(start) + '-06-01', effective_to: String(start + 1) + '-06-01' };
}

export function FormFields({
  slot = 'record',
  fields,
  values,
  change,
  onBlurField,
  fieldErrors = {},
  referenceLabels,
  names = {},
  remember,
  defaultIndia,
  hidden = [],
  localKeys = null,
  coursePickerProps = null,
  currency = 'INR',
}) {
  const formGroup = useId();
  const [otherActiveMap, setOtherActiveMap] = useState({});
  const resolvedCountryLabel = String(
    names[values.country_id] || referenceLabels?.country_id || ''
  ).trim().toLowerCase();
  const isIndiaCountry = resolvedCountryLabel === 'india' || resolvedCountryLabel === 'in';

  return <div className="grid gap-4 sm:grid-cols-2">{fields.filter(field => !hidden.includes(field.name) &&
    (!field.show || field.show(values))).map(field => {
    const id = makeFieldDomId(formGroup, slot, field.name);
    const fKey = makeFieldKey(slot, field.name);
    const fieldError = fieldErrors[fKey]?.message || (typeof fieldErrors[fKey] === 'string' ? fieldErrors[fKey] : null);
    const errorId = id + '-error';
    const dynamicHint = field.name === 'postal_code'
      ? (isIndiaCountry ? '6-digit Indian PIN code (e.g. 682001).' : 'Enter the postal or ZIP code for the selected country.')
      : hints[field.name];
    const hintId = dynamicHint ? id + '-hint' : undefined;
    const raw = values[field.name] ?? '';
    if (field.kind) {
      const filters = Object.fromEntries(Object.entries(field.filters || {}).map(([name, value]) =>
        [name, value.startsWith('@') ? values[value.slice(1)] : value]));
      const isLocal = Boolean(raw && localKeys?.has?.(raw));
      if (field.kind === 'course' && coursePickerProps) {
        return <CoursePicker key={field.name} id={id} fieldKey={fKey} name={field.label} value={raw}
          onChange={value => change(field.name, value)}
          onBlur={() => onBlurField?.(field.name)}
          filters={filters}
          remember={remember}
          isLocal={isLocal}
          error={fieldError}
          errorId={errorId}
          initialLabel={names[raw] || referenceLabels?.[field.name]}
          required={field.required}
          onCreateMissingCourse={query => coursePickerProps.onCreateMissingCourse?.(slot, query)}
          onTrackPendingCourse={prop => coursePickerProps.onTrackPendingCourse?.(slot, prop)}
          trackedDependencies={coursePickerProps.trackedDependencies}
          refreshRevision={coursePickerProps.refreshRevision}
          onRefreshAvailability={coursePickerProps.onRefreshAvailability}
          refreshing={coursePickerProps.refreshing}
        />;
      }
      return <EntityPicker key={field.name} id={id} fieldKey={fKey} kind={field.kind} name={field.label} value={raw}
        onChange={(value, yearLabel) => change(field.name, value, yearLabel)}
        onBlur={() => onBlurField?.(field.name)}
        filters={filters}
        remember={remember} defaultIndia={defaultIndia && field.name === 'country_id'}
        isLocal={isLocal}
        error={fieldError}
        errorId={errorId}
        hint={dynamicHint}
        hintId={hintId}
        initialLabel={names[raw] || referenceLabels?.[field.name]} required={field.required} />;
    }

    if (field.isCurrency) {
      const activeCurrency = values.currency || currency || 'INR';
      return (
        <div
          data-field-wrapper="true"
          className="cms-field-scroll-target grid min-w-0 content-start gap-1 text-sm font-medium"
          key={field.name}
        >
          <label htmlFor={id}>
            {field.label}{field.required && ' *'}{' '}
            <span className="text-xs font-normal text-[var(--cms-text-secondary)]">({activeCurrency})</span>
          </label>
          <CurrencyInput
            id={id}
            fieldKey={fKey}
            value={raw}
            currency={activeCurrency}
            error={fieldError}
            errorId={errorId}
            hint={dynamicHint}
            hintId={hintId}
            required={field.required}
            onChange={val => change(field.name, val)}
            onBlur={() => onBlurField?.(field.name)}
          />
          {fieldError && (
            <p id={errorId} aria-live="polite" className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldError}</span>
            </p>
          )}
          {dynamicHint && <small id={hintId} className="font-normal text-[var(--cms-text-secondary)]">{dynamicHint}</small>}
        </div>
      );
    }

    const describedBy = [hintId, fieldError ? errorId : undefined].filter(Boolean).join(' ') || undefined;

    if (field.type === 'language_select') {
      const strVal = String(raw ?? '').trim();
      const isPreset = LANGUAGE_OPTIONS.some(([k]) => k === strVal);
      const isCustomStored = Boolean(strVal && !isPreset);
      const isOtherMode = isCustomStored || Boolean(otherActiveMap[fKey]);
      const selectVal = isOtherMode ? OTHER_LANGUAGE_KEY : strVal;
      return (
        <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 content-start gap-1.5 text-sm font-medium" key={field.name}>
          <label htmlFor={id}>{field.label}{field.required && ' *'}</label>
          <select
            id={id}
            data-field-key={isOtherMode ? undefined : fKey}
            aria-required={field.required ? 'true' : undefined}
            aria-invalid={!isOtherMode && fieldError ? 'true' : undefined}
            aria-describedby={describedBy}
            className={input + (!isOtherMode && fieldError ? ' cms-input-error' : '')}
            value={selectVal}
            onChange={event => {
              const nextVal = event.target.value;
              if (nextVal === OTHER_LANGUAGE_KEY) {
                setOtherActiveMap(prev => ({ ...prev, [fKey]: true }));
                if (isPreset) change(field.name, '');
              } else {
                setOtherActiveMap(prev => ({ ...prev, [fKey]: false }));
                change(field.name, nextVal);
              }
            }}
            onBlur={() => onBlurField?.(field.name)}
          >
            <option value="">Not specified</option>
            {LANGUAGE_OPTIONS.map(([code, title]) => (
              <option key={code} value={code}>{title}</option>
            ))}
            <option value={OTHER_LANGUAGE_KEY}>Other supported languages</option>
          </select>
          {isOtherMode && (
            <div className="grid gap-1">
              <label htmlFor={`${id}-custom`} className="text-xs font-medium text-[var(--cms-text-secondary)]">
                Enter language code (e.g. te, bn, ar, fr)
              </label>
              <input
                id={`${id}-custom`}
                data-field-key={fKey}
                type="text"
                maxLength={16}
                placeholder="e.g. te, bn, fr"
                aria-invalid={fieldError ? 'true' : undefined}
                aria-describedby={describedBy}
                className={input + (fieldError ? ' cms-input-error' : '')}
                value={raw}
                onChange={event => change(field.name, event.target.value)}
                onBlur={() => onBlurField?.(field.name)}
              />
            </div>
          )}
          {fieldError && (
            <p id={errorId} aria-live="polite" className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldError}</span>
            </p>
          )}
          {dynamicHint && <small id={hintId} className="font-normal text-[var(--cms-text-secondary)]">{dynamicHint}</small>}
        </div>
      );
    }

    if (field.type === 'study_year_select') {
      const strVal = String(raw ?? '').trim();
      const isPreset = STUDY_YEAR_OPTIONS.some(([k]) => k === strVal);
      const isCustomStored = Boolean(strVal && !isPreset);
      const isOtherMode = isCustomStored || Boolean(otherActiveMap[fKey]);
      const selectVal = isOtherMode ? OTHER_STUDY_YEAR_KEY : strVal;
      return (
        <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 content-start gap-1.5 text-sm font-medium" key={field.name}>
          <label htmlFor={id}>{field.label}{field.required && ' *'}</label>
          <select
            id={id}
            data-field-key={isOtherMode ? undefined : fKey}
            aria-required={field.required ? 'true' : undefined}
            aria-invalid={!isOtherMode && fieldError ? 'true' : undefined}
            aria-describedby={describedBy}
            className={input + (!isOtherMode && fieldError ? ' cms-input-error' : '')}
            value={selectVal}
            onChange={event => {
              const nextVal = event.target.value;
              if (nextVal === OTHER_STUDY_YEAR_KEY) {
                setOtherActiveMap(prev => ({ ...prev, [fKey]: true }));
                if (isPreset || !strVal) change(field.name, 'all');
              } else {
                setOtherActiveMap(prev => ({ ...prev, [fKey]: false }));
                change(field.name, nextVal);
              }
            }}
            onBlur={() => onBlurField?.(field.name)}
          >
            <option value="">Choose…</option>
            {STUDY_YEAR_OPTIONS.map(([code, title]) => (
              <option key={code} value={code}>{title}</option>
            ))}
            <option value={OTHER_STUDY_YEAR_KEY}>Other supported values</option>
          </select>
          {isOtherMode && (
            <div className="grid gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={`${id}-custom`} className="text-xs font-medium text-[var(--cms-text-secondary)]">
                  Custom study year value (e.g. all or year-7)
                </label>
                <button
                  type="button"
                  aria-pressed={strVal === 'all'}
                  className="rounded-md border border-[var(--cms-border)] px-2 py-0.5 text-xs aria-pressed:bg-[var(--cms-action-green)] aria-pressed:text-white cursor-pointer"
                  onClick={() => change(field.name, 'all')}
                >
                  All years
                </button>
              </div>
              <input
                id={`${id}-custom`}
                data-field-key={fKey}
                type="text"
                maxLength={24}
                placeholder="e.g. all or year-7"
                aria-invalid={fieldError ? 'true' : undefined}
                aria-describedby={describedBy}
                className={input + (fieldError ? ' cms-input-error' : '')}
                value={raw}
                onChange={event => change(field.name, event.target.value)}
                onBlur={() => onBlurField?.(field.name)}
              />
            </div>
          )}
          {fieldError && (
            <p id={errorId} aria-live="polite" className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldError}</span>
            </p>
          )}
          {dynamicHint && <small id={hintId} className="font-normal text-[var(--cms-text-secondary)]">{dynamicHint}</small>}
        </div>
      );
    }

    if (field.type === 'country_select') {
      const strVal = String(raw ?? '').trim().toUpperCase();
      const isPreset = COUNTRY_OPTIONS.some(([k]) => k === strVal);
      const isCustomStored = Boolean(strVal && !isPreset);
      const isOtherMode = Boolean(otherActiveMap[fKey]);
      const selectVal = isOtherMode ? OTHER_COUNTRY_KEY : strVal;
      return (
        <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 content-start gap-1.5 text-sm font-medium" key={field.name}>
          <label htmlFor={id}>{field.label}{field.required && ' *'}</label>
          <select
            id={id}
            data-field-key={isOtherMode ? undefined : fKey}
            aria-required={field.required ? 'true' : undefined}
            aria-invalid={!isOtherMode && fieldError ? 'true' : undefined}
            aria-describedby={describedBy}
            className={input + (!isOtherMode && fieldError ? ' cms-input-error' : '')}
            value={selectVal}
            onChange={event => {
              const nextVal = event.target.value;
              if (nextVal === OTHER_COUNTRY_KEY) {
                setOtherActiveMap(prev => ({ ...prev, [fKey]: true }));
                change(field.name, '');
              } else {
                setOtherActiveMap(prev => ({ ...prev, [fKey]: false }));
                change(field.name, nextVal);
              }
            }}
            onBlur={() => onBlurField?.(field.name)}
          >
            <option value="">Choose country…</option>
            {isCustomStored && (
              <option value={strVal}>{formatCountryLabel(strVal)} ({strVal})</option>
            )}
            {COUNTRY_OPTIONS.map(([code, title]) => (
              <option key={code} value={code}>{title}</option>
            ))}
            <option value={OTHER_COUNTRY_KEY}>Other country code</option>
          </select>
          {isOtherMode && (
            <div className="grid gap-1">
              <label htmlFor={`${id}-custom`} className="text-xs font-medium text-[var(--cms-text-secondary)]">
                Two-letter ISO country code (e.g. BR, SE)
              </label>
              <input
                id={`${id}-custom`}
                data-field-key={fKey}
                type="text"
                maxLength={2}
                placeholder="e.g. IN"
                aria-invalid={fieldError ? 'true' : undefined}
                aria-describedby={describedBy}
                className={input + (fieldError ? ' cms-input-error' : '')}
                value={raw}
                onChange={event => change(field.name, event.target.value)}
                onBlur={() => onBlurField?.(field.name)}
              />
            </div>
          )}
          {fieldError && (
            <p id={errorId} aria-live="polite" className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldError}</span>
            </p>
          )}
          {dynamicHint && <small id={hintId} className="font-normal text-[var(--cms-text-secondary)]">{dynamicHint}</small>}
        </div>
      );
    }

    const options = {
      id,
      'data-field-key': fKey,
      'aria-required': field.required ? 'true' : undefined,
      'aria-invalid': fieldError ? 'true' : undefined,
      'aria-describedby': describedBy,
      className: input + (fieldError ? ' cms-input-error' : ''),
      value: typeof raw === 'boolean' ? String(raw) : raw,
      onChange: event => change(field.name, event.target.value),
      onBlur: () => onBlurField?.(field.name),
      required: field.required,
    };

    let nativeMin = field.type === 'number' ? (field.min ?? 1) : undefined;
    let nativeMax = field.type === 'number' ? (field.max ?? (field.name === 'established_year' ? 9999 : 32767)) : undefined;
    if (field.type === 'date') {
      const pair = DATE_RANGE_PARTNERS[field.name];
      nativeMin = '1000-01-01';
      nativeMax = '9999-12-31';
      if (pair?.role === 'end' && isValidIsoDate(String(values[pair.partner] || '').trim())) {
        nativeMin = addDaysIso(String(values[pair.partner]).trim(), 1) || nativeMin;
      } else if (pair?.role === 'start' && isValidIsoDate(String(values[pair.partner] || '').trim())) {
        nativeMax = addDaysIso(String(values[pair.partner]).trim(), -1) || nativeMax;
      }
    } else if (field.type === 'datetime-local') {
      const pair = DATETIME_RANGE_PARTNERS[field.name];
      if (pair?.role === 'end' && parseDateTimeLocalParts(String(values[pair.partner] || '').trim())) {
        nativeMin = addMinutesDateTimeLocal(String(values[pair.partner]).trim(), 1);
      } else if (pair?.role === 'start' && parseDateTimeLocalParts(String(values[pair.partner] || '').trim())) {
        nativeMax = addMinutesDateTimeLocal(String(values[pair.partner]).trim(), -1);
      }
    }

    const suggestions = suggestionsFor[field.name];
    const isDurationField = field.name.endsWith('duration_months');
    const showDurationPreview = isDurationField && raw !== '' && /^\d+$/.test(String(raw).trim()) && Number(raw) > 0;
    const effectivePlaceholder = field.name === 'postal_code'
      ? (isIndiaCountry ? 'e.g. 682001' : 'e.g. Postal / ZIP code')
      : field.placeholder;

    return <div
      data-field-wrapper="true"
      className={'cms-field-scroll-target grid min-w-0 content-start gap-1 text-sm font-medium' + (field.type === 'textarea' ? ' sm:col-span-2' : '')}
      key={field.name}
    >
      <label htmlFor={id}>{field.label}{field.required && ' *'}</label>
      {field.options ? <select {...options}><option value="">Choose…</option>
        {field.options.map(([key, title]) => <option key={key} value={key}>{label(title)}</option>)}</select>
        : field.type === 'textarea' ? <textarea {...options} className={'cms-input w-full min-h-24 p-3 text-sm' + (fieldError ? ' cms-input-error' : '')} rows={4} maxLength={10000} />
        : <input {...options} list={suggestions ? id + '-choices' : undefined} type={field.type || 'text'} min={nativeMin}
          max={nativeMax} step={field.type === 'number' ? (field.step ?? 1) : undefined}
          maxLength={field.type === 'url' ? 2048 : (field.maxLength ?? 255)}
          placeholder={effectivePlaceholder}
          pattern={field.pattern}
          inputMode={field.name === 'postal_code' ? (isIndiaCountry ? 'numeric' : 'text') : field.inputMode} />}
      {suggestions && <datalist id={id + '-choices'}>{suggestions.map(item => <option key={item} value={item} />)}</datalist>}
      {showDurationPreview && (
        <small className="font-normal text-[var(--cms-text-secondary)]">
          Preview: {formatDurationReview(raw)}
        </small>
      )}
      {fieldError && (
        <p id={errorId} aria-live="polite" className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{fieldError}</span>
        </p>
      )}
      {dynamicHint && <small id={hintId} className="font-normal text-[var(--cms-text-secondary)]">{dynamicHint}</small>}
      {isDurationField && <span className="flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map(year => <button key={year} type="button" aria-pressed={Number(raw) === year * 12}
          className="rounded-md border border-[var(--cms-border)] px-2.5 py-1 text-xs aria-pressed:bg-[var(--cms-action-green)] aria-pressed:text-white cursor-pointer"
          onClick={() => change(field.name, String(year * 12))}>{year} yr</button>)}
      </span>}
    </div>;
  })}</div>;
}

const locatorText = row => [row.document_key, row.page && 'p. ' + row.page, row.section, row.table, row.locator].filter(Boolean).join(' · ');

export function EvidenceFields({ targets, locators, change, names = {}, expanded: controlledExpanded, onExpandedChange }) {
  const [internalExpanded, setInternalExpanded] = useState(false);
  const expanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;
  const setExpanded = (updater) => {
    const nextVal = typeof updater === 'function' ? updater(expanded) : updater;
    if (controlledExpanded === undefined) setInternalExpanded(nextVal);
    onExpandedChange?.(nextVal);
  };
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const id = useId();
  const { data, error, loading } = useCatalog(expanded ? catalogQuery({ resource: 'locators', q: query, limit: 60 }) : null);
  const rows = useMemo(() => data?.results || [], [data]);
  const fields = targets.flatMap(record => Object.keys(record.fields || {}).filter(n => n !== 'path_hash').map(name => [record, name]));
  const existingIds = useMemo(() => [...new Set(fields.flatMap(([record, name]) => {
    const claim = locators[record.object_key + '/' + name];
    if (!claim) return [];
    if (typeof claim === 'object') return (claim.links || []).map(link => link.locator_id).filter(Boolean);
    const num = Number(claim);
    return num > 0 ? [num] : [];
  }))], [fields, locators]);
  const missingExistingIds = existingIds.filter(item => !rows.some(row => row.id === item));
  const existingLookup = useCatalog(expanded && missingExistingIds.length
    ? catalogQuery({ resource: 'locators', ids: missingExistingIds.slice(0, 100).join(','), limit: 100 })
    : null);
  const allRows = useMemo(() => {
    const byId = new Map();
    for (const row of existingLookup.data?.results || []) byId.set(row.id, row);
    for (const row of rows) byId.set(row.id, row);
    return [...byId.values()];
  }, [existingLookup.data, rows]);

  const covered = fields.filter(([record, name]) => locators[record.object_key + '/' + name]).length;
  if (!fields.length) return <p className="text-sm text-[var(--cms-text-secondary)]">No supporting documents are needed for this change.</p>;
  return <div className="space-y-4">
    <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-[var(--cms-text-primary)]">Supporting documents and verification — Optional</p>
          <p className="mt-0.5 text-xs text-[var(--cms-text-secondary)]">
            {DOMAIN_HELP_TEXT.supportingEvidence}
          </p>
        </div>
        <button
          type="button"
          className={button}
          aria-expanded={expanded}
          onClick={() => setExpanded(open => !open)}
        >
          {expanded ? 'Hide supporting document options' : (covered > 0 ? `Edit supporting documents (${covered}/${fields.length})` : 'Attach supporting documents (optional)')}
        </button>
      </div>
    </div>
    {expanded && <>
      <p className="text-sm">{covered} of {fields.length} proposed fields have a supporting reference selected. You may skip any or all fields and verify them later.</p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">Find a supporting document or reference
          <input type="search" className={input} maxLength={100} value={query} onChange={event => setQuery(event.target.value)} placeholder="Search brochure, website, or page…" />
        </label>
        <label className="grid gap-1 text-sm font-medium">Use one supporting reference for remaining fields
          <select className={input} value={selected} onChange={event => setSelected(event.target.value)}>
            <option value="">Choose a supporting reference</option>
            {selected && !allRows.some(row => String(row.id) === selected) && <option value={selected}>Supporting reference #{selected}</option>}
            {allRows.map(row => <option key={row.id} value={row.id} disabled={row.source_status !== 'approved'}>{locatorText(row)}</option>)}
          </select>
        </label>
      </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="cms-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer" onClick={() => setExpanded(false)}>Skip and verify later</button>
            <button type="button" className="cms-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer" disabled={!selected} onClick={() => change(Object.fromEntries(fields.flatMap(([record, name]) => {
              const key = record.object_key + '/' + name;
              return locators[key] ? [] : [[key, selected]];
            })))}>Apply to unlinked fields</button>
          </div>
      {loading && <p role="status">Searching registered supporting documents…</p>}
      {error && <ErrorMessage error={error} />}
      {data?.count === 0 && <p className="text-sm text-[var(--cms-text-secondary)]">No supporting documents matched. You can save and submit without references and verify later.</p>}
      <div className="overflow-x-auto"><table className={table}>
        <thead><tr><th scope="col">Field</th><th scope="col">Proposed value</th><th scope="col">Supporting reference (optional)</th></tr></thead>
        <tbody>{fields.map(([record, name], index) => {
          const key = record.object_key + '/' + name;
          const selectedClaim = locators[key];
          const value = typeof selectedClaim === 'object' ? String(selectedClaim.links?.[0]?.locator_id || '') : selectedClaim || '';
          const matchedLocator = value ? allRows.find(row => String(row.id) === String(value)) : null;
          const recordName = names[record.object_key] || rowLabel(record, names) || recordLabel(record.kind);
          const choiceLabel = recordName + ' · ' + fieldLabel(record.kind, name);
          const schedCurrency = targets.find(t => t.kind === 'fee_schedule' && t.object_key === record.fields?.schedule_id)?.fields?.currency
            || targets.find(t => t.kind === 'fee_schedule')?.fields?.currency
            || 'INR';
          return <tr key={key}>
            <th scope="row"><label htmlFor={id + index}>{choiceLabel}</label></th>
            <td className="max-w-56 break-words">{reviewValue(record.kind, name, record.fields[name], names, { currency: schedCurrency })}</td>
            <td><select id={id + index} value={value} className={input} onChange={event => change({ [key]: event.target.value })}>
              <option value="">Unverified (skip for now)</option>
              {value && !allRows.some(row => String(row.id) === String(value)) && (
                <option value={value}>{matchedLocator ? locatorText(matchedLocator) : `Existing reference #${value}`}</option>
              )}
              {allRows.map(row => <option key={row.id} value={row.id} disabled={row.source_status !== 'approved'}>{locatorText(row)}</option>)}
            </select></td>
          </tr>;
        })}</tbody>
      </table></div>
    </>}
  </div>;
}

function fieldComparison(record, base, names, currency = 'INR') {
  return Object.entries(record.fields || {}).filter(([name]) => name !== 'path_hash').map(([name, value]) =>
    <tr key={record.object_key + name}><th scope="row">{fieldLabel(record.kind, name)}</th>
      <td className="max-w-64 break-words">{base ? reviewValue(record.kind, name, base[name], names, { currency }) : 'New record'}</td>
      <td className="max-w-64 break-words">{reviewValue(record.kind, name, value, names, { currency })}</td>
      <td>{record.claims?.[name] ? 'Supporting reference attached' : 'No supporting reference attached'}</td></tr>);
}

function ReviewSummarySection({ title, editLabel, onEdit, children }) {
  return (
    <section className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cms-border)] pb-2">
        <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">{title}</h3>
        {onEdit && (
          <button
            type="button"
            className={button + ' !py-1 !px-2.5 !text-xs'}
            aria-label={editLabel}
            onClick={onEdit}
          >
            {editLabel}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function ReviewFieldGrid({ items }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map(item => (
        <div key={item.key} className="min-w-0">
          <dt className="text-xs text-[var(--cms-text-secondary)]">{item.label}</dt>
          <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">
            {item.value}
            {item.hasClaim && (
              <span className="ml-1.5 text-xs font-normal text-[var(--cms-text-secondary)]">· Reference attached</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ReviewChanges({ targets, base, names = {}, edit, currency = 'INR' }) {
  const sections = buildProposalReviewSections({ targets, names, currency });
  const isSingleWithdraw = targets.length === 1 && targets[0].action === 'withdraw';
  const isSingleUpdate = targets.length === 1 && targets[0].action === 'update';

  if (isSingleWithdraw) {
    return (
      <div className="space-y-4">
        <section className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)] p-4 space-y-2">
          <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">
            {formatActionRecordLabel('withdraw', targets[0].kind, rowLabel(targets[0], names))}
          </h3>
          <p className="text-sm text-[var(--cms-text-secondary)]">
            This proposal requests withdrawing the active record from the public catalog after review and publication.
          </p>
        </section>
      </div>
    );
  }

  return <div className="space-y-4">
    {sections.institution.hasSection && (
      <ReviewSummarySection
        title="Institution"
        editLabel="Edit institution"
        onEdit={edit ? () => edit('organization') : null}
      >
        <ReviewFieldGrid items={sections.institution.items} />
      </ReviewSummarySection>
    )}

    {sections.campusAddress.hasSection && (
      <ReviewSummarySection
        title="Campus and address"
        editLabel="Edit campus and address"
        onEdit={edit ? () => edit('campus') : null}
      >
        <ReviewFieldGrid items={sections.campusAddress.items} />
      </ReviewSummarySection>
    )}

    {sections.contactInfo.hasSection && (
      <ReviewSummarySection
        title="Contact information"
        editLabel="Edit contact and URL"
        onEdit={edit ? () => edit('public_route') : null}
      >
        <ReviewFieldGrid items={sections.contactInfo.items} />
      </ReviewSummarySection>
    )}

    {sections.courses.hasSection && (
      <ReviewSummarySection
        title="Courses"
        editLabel={sections.courses.items.length === 1 && sections.courses.items[0].kind === 'course'
          ? 'Edit course details'
          : undefined}
        onEdit={edit && sections.courses.items.length === 1 && sections.courses.items[0].kind === 'course'
          ? () => edit('course', sections.courses.items[0].record.object_key, sections.courses.items[0].record)
          : null}
      >
        <div className="space-y-4">
          {sections.courses.items.map(sec => (
            <div key={sec.record.object_key} className="space-y-2 border-b border-[var(--cms-border)] pb-3 last:border-b-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[var(--cms-text-primary)]">{sec.heading}</h4>
                {edit && sec.kind === 'offering' && (
                  <button
                    type="button"
                    className={button + ' !py-1 !px-2.5 !text-xs'}
                    aria-label={`Edit ${sec.heading}`}
                    onClick={() => edit('offering', sec.record.object_key, sec.record)}
                  >
                    Edit {sec.heading}
                  </button>
                )}
              </div>
              <ReviewFieldGrid items={sec.items} />
            </div>
          ))}
        </div>
      </ReviewSummarySection>
    )}

    {sections.fees.hasSection && (
      <ReviewSummarySection
        title="Fee breakdown"
        editLabel={edit ? 'Edit fee items' : undefined}
        onEdit={edit ? () => edit('fee_component') : null}
      >
        <div className="space-y-4">
          {sections.fees.scheduleItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cms-text-secondary)]">
                  Fee applicability
                </h4>
                {edit && (
                  <button
                    type="button"
                    className={button + ' !py-1 !px-2.5 !text-xs'}
                    onClick={() => edit('fee_schedule')}
                  >
                    Edit fee applicability
                  </button>
                )}
              </div>
              <ReviewFieldGrid items={sections.fees.scheduleItems} />
            </div>
          )}
          {sections.fees.rows.length > 0 && (
            <FeeBreakdownTableReview rows={sections.fees.rows} currency={sections.fees.currency} />
          )}
        </div>
      </ReviewSummarySection>
    )}

    {sections.other.map(sec => (
      <ReviewSummarySection
        key={sec.record.object_key}
        title={sec.heading}
        editLabel={edit ? `Edit ${recordLabel(sec.record.kind).toLowerCase()}` : undefined}
        onEdit={edit ? () => edit(sec.record.kind, sec.record.object_key, sec.record) : null}
      >
        <ReviewFieldGrid items={sec.items} />
      </ReviewSummarySection>
    ))}

    <ReviewSummarySection
      title="Supporting documents"
      editLabel={edit ? 'Edit supporting documents' : undefined}
      onEdit={edit ? () => edit('sources') : null}
    >
      <p className="text-sm text-[var(--cms-text-secondary)]">
        {sections.supportingDocs.coveredFields > 0
          ? `${sections.supportingDocs.coveredFields} of ${sections.supportingDocs.totalFields} fields have a supporting reference attached.`
          : 'No supporting references attached yet. Fields will be saved as unverified and can be verified later.'}
      </p>
      {sections.supportingDocs.attachedRecords.length > 0 && (
        <ul className="space-y-1 text-xs text-[var(--cms-text-secondary)]">
          {sections.supportingDocs.attachedRecords.map(item => (
            <li key={item.objectKey}>
              <strong className="text-[var(--cms-text-primary)]">{item.recordTitle}:</strong> {item.fields.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </ReviewSummarySection>

    <ReviewSummarySection title="Additional settings">
      {sections.additionalSettings.hasCustom ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          {sections.additionalSettings.items.map(item => (
            <div key={item.key} className="min-w-0">
              <dt className="text-xs text-[var(--cms-text-secondary)]">{item.section} · {item.label}</dt>
              <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-[var(--cms-text-secondary)]">
          Standard technical defaults applied (no custom internal codes or advanced overrides).
        </p>
      )}
    </ReviewSummarySection>

    <details className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3.5 text-xs">
      <summary className="cursor-pointer font-semibold text-[var(--cms-text-primary)]">
        Technical details &amp; field comparison (for reviewers and administrators)
      </summary>
      <div className="mt-3 space-y-4">
        {targets.map(record => (
          <div key={record.object_key} className="space-y-2">
            <h4 className="font-semibold text-[var(--cms-text-primary)]">
              {formatActionRecordLabel(record.action, record.kind, rowLabel(record, names))}
            </h4>
            {Object.keys(record.fields || {}).length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)]">
                <table className={table}>
                  <thead>
                    <tr>
                      <th scope="col">Field</th>
                      <th scope="col">Current value</th>
                      <th scope="col">Proposed value</th>
                      <th scope="col">Supporting reference</th>
                    </tr>
                  </thead>
                  <tbody>{fieldComparison(record, isSingleUpdate ? base : null, names, sections.fees.currency)}</tbody>
                </table>
              </div>
            )}
            <pre className="overflow-auto rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] p-2.5 text-[11px]">
              {JSON.stringify(record.fields, null, 2)}
            </pre>
          </div>
        ))}
      </div>
    </details>
  </div>;
}

function readProgress(key) {
  try {
    if (!key || typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function SaveStatusPill({ saveStatus, cacheKey, storageFailed }) {
  const meta = SAVE_STATUS_LABELS[saveStatus] || SAVE_STATUS_LABELS.saved;
  const tabSuffix = cacheKey && saveStatus !== 'saving'
    ? (storageFailed ? ' · Tab recovery unavailable' : ' · Saved in this tab')
    : '';
  return (
    <span role="status" aria-live="polite"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.cls}`}>
      <span>{meta.text}{tabSuffix}</span>
    </span>
  );
}

function ValidationSummaryBar({
  orderedFieldErrors,
  sectionErrors,
  bannerError,
  summaryOpen,
  onToggleSummary,
  activeErrorIndex,
  onNavigateError,
  onRetryNetwork,
  onReloadLatest,
}) {
  const totalIssues = orderedFieldErrors.length + sectionErrors.length;
  const hasBanner = Boolean(bannerError && bannerError.category !== 'validation');

  if (!totalIssues && !hasBanner) return null;

  const BannerIcon = bannerError?.category === 'network'
    ? WifiOff
    : bannerError?.category === 'permission'
      ? ShieldAlert
      : AlertCircle;

  const countLabel = orderedFieldErrors.length > 0
    ? `${orderedFieldErrors.length} field${orderedFieldErrors.length === 1 ? '' : 's'} need${orderedFieldErrors.length === 1 ? 's' : ''} attention`
    : `${sectionErrors.length} section issue${sectionErrors.length === 1 ? '' : 's'} need${sectionErrors.length === 1 ? 's' : ''} attention`;

  const allItems = [
    ...orderedFieldErrors.map(item => ({ ...item, kind: 'field' })),
    ...sectionErrors.map((item, idx) => ({ ...item, key: `section-${item.step}-${idx}`, kind: 'section' })),
  ];

  return (
    <div className="space-y-2 pb-2" role="region" aria-label="Validation and save feedback">
      {hasBanner && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] px-3 py-2 text-xs text-[var(--cms-error-text)]"
        >
          <div className="flex min-w-0 items-start gap-2">
            <BannerIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold">{bannerError.title}</p>
              <p>{bannerError.message}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {bannerError.canRetry && onRetryNetwork && (
              <button type="button" className={button + ' !py-1 !px-2.5 !text-xs'} onClick={onRetryNetwork}>
                Retry
              </button>
            )}
            {bannerError.category === 'conflict' && onReloadLatest && (
              <button type="button" className={button + ' !py-1 !px-2.5 !text-xs'} onClick={onReloadLatest}>
                Reload latest server version
              </button>
            )}
          </div>
        </div>
      )}

      {totalIssues > 0 && (
        <div className="rounded-lg border border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] px-3 py-2 text-xs text-[var(--cms-error-text)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold" role="status" aria-live="polite">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{countLabel}</span>
              {sectionErrors.length > 0 && orderedFieldErrors.length > 0 && (
                <span className="font-normal">
                  (+ {sectionErrors.length} section notice{sectionErrors.length === 1 ? '' : 's'})
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {allItems.length > 1 && (
                <>
                  <button
                    type="button"
                    className="rounded-md border border-[var(--cms-error-border)] bg-[var(--cms-surface)] px-2 py-1 text-xs font-medium text-[var(--cms-text-primary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                    onClick={() => onNavigateError((activeErrorIndex - 1 + allItems.length) % allItems.length, allItems)}
                  >
                    Previous error
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-[var(--cms-error-border)] bg-[var(--cms-surface)] px-2 py-1 text-xs font-medium text-[var(--cms-text-primary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                    onClick={() => onNavigateError((activeErrorIndex + 1) % allItems.length, allItems)}
                  >
                    Next error
                  </button>
                </>
              )}
              <button
                type="button"
                aria-expanded={summaryOpen}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--cms-error-border)] bg-[var(--cms-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--cms-text-primary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                onClick={onToggleSummary}
              >
                <span>Review errors</span>
                {summaryOpen ? <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            </div>
          </div>
          {summaryOpen && (
            <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto border-t border-[var(--cms-error-border)]/30 pt-2">
              {allItems.map((item, idx) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onNavigateError(idx, allItems)}
                    className="flex w-full items-start gap-2 rounded px-1.5 py-1 text-left hover:bg-[var(--cms-surface)]/70 cursor-pointer"
                  >
                    <span className="font-semibold shrink-0">{idx + 1}.</span>
                    <span className="min-w-0">
                      <span className="font-semibold">
                        {[item.sectionTitle, item.label].filter(Boolean).join(' · ')}:
                      </span>{' '}
                      <span>{item.message}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function GuidedWizard({
  mode,
  workflow,
  kind,
  record = null,
  proposal = null,
  hydrated = null,
  existingScheduleRecord = null,
  context = {},
  cacheKey = null,
  onSaveProposal = null,
  onCancel = null,
  onReloadLatest = null,
  initialHandoff = null,
  handoffId = null,
  fromCollegeScope = null,
  autoResumeDepId = null,
  onAutoResumeHandled = null,
}) {
  const username = useContext(StudioUserContext);
  const isProposalMode = mode === 'draft_edit' || mode === 'proposal_revise';
  const resume = useMemo(() => readProgress(cacheKey), [cacheKey]);
  const [storageFailed, setStorageFailed] = useState(false);

  const initialData = useMemo(() => {
    if (resume) {
      return {
        collegeDraftId: resume.collegeDraftId || crypto.randomUUID(),
        names: resume.names || hydrated?.names || {},
        extras: resume.extras || hydrated?.extras || [],
        keys: resume.keys || hydrated?.keys || {},
        time: resume.time || hydrated?.time || new Date().toISOString(),
        step: resume.step ?? 0,
        maxStep: resume.maxStep ?? (isProposalMode || record ? 5 : resume.step ?? 0),
        existingOrg: resume.existingOrg ?? hydrated?.existingOrg ?? false,
        includeAffiliation: resume.includeAffiliation ?? hydrated?.includeAffiliation ?? false,
        includeOffering: resume.includeOffering ?? hydrated?.includeOffering ?? false,
        includeCampusFee: resume.includeCampusFee ?? hydrated?.includeCampusFee ?? false,
        includeSecondBasis: resume.includeSecondBasis ?? hydrated?.includeSecondBasis ?? false,
        existingScheduleId: resume.existingScheduleId ?? hydrated?.existingScheduleId ?? (context.schedule_id || existingScheduleRecord?.public_key || null),
        existingSchedules: resume.existingSchedules ?? hydrated?.existingSchedules ?? [],
        feeComponents: resume.feeComponents ?? hydrated?.feeComponents ?? [createEmptyFeeComponent()],
        hasRoute: resume.hasRoute ?? hydrated?.hasRoute ?? false,
        title: resume.title ?? hydrated?.title ?? '',
        note: resume.note ?? hydrated?.note ?? '',
        values: resume.values || hydrated?.values,
        targets: resume.targets ?? (proposal?.payload?.targets || []),
        locators: resume.locators ?? hydrated?.locators ?? {},
        expandedOfferings: Array.isArray(resume.expandedOfferings) ? resume.expandedOfferings : null,
        expandedOfferingAdvanced: Array.isArray(resume.expandedOfferingAdvanced) ? resume.expandedOfferingAdvanced : [],
        reviewReturnContext: resume.reviewReturnContext ?? null,
        dirty: resume.dirty ?? true,
      };
    }
    if (hydrated) {
      return {
        collegeDraftId: proposal?.id ? String(proposal.id) : crypto.randomUUID(),
        names: hydrated.names || {},
        extras: hydrated.extras || [],
        keys: hydrated.keys || {},
        time: hydrated.time || new Date().toISOString(),
        step: 0,
        maxStep: 5,
        existingOrg: hydrated.existingOrg,
        includeAffiliation: hydrated.includeAffiliation,
        includeOffering: hydrated.includeOffering,
        includeCampusFee: hydrated.includeCampusFee,
        includeSecondBasis: hydrated.includeSecondBasis,
        existingScheduleId: hydrated.existingScheduleId ?? null,
        existingSchedules: hydrated.existingSchedules || [],
        feeComponents: hydrated.feeComponents?.length ? hydrated.feeComponents : [createEmptyFeeComponent()],
        hasRoute: hydrated.hasRoute,
        title: hydrated.title,
        note: hydrated.note,
        values: hydrated.values,
        targets: proposal?.payload?.targets || [],
        locators: hydrated.locators || {},
        expandedOfferings: null,
        expandedOfferingAdvanced: [],
        reviewReturnContext: null,
        dirty: false,
      };
    }
    const schedFields = existingScheduleRecord?.fields
      ? normalizeDateInputs('fee_schedule', existingScheduleRecord.fields)
      : {};
    const scheduleKey = context.schedule_id || existingScheduleRecord?.public_key || null;
    const handoffNames = {};
    if (initialHandoff?.courseKey && initialHandoff?.courseLabel) {
      handoffNames[initialHandoff.courseKey] = initialHandoff.courseLabel;
    }
    if (initialHandoff?.campusKey && initialHandoff?.collegeTitle) {
      handoffNames[initialHandoff.campusKey] = initialHandoff.collegeTitle;
    }
    const hasHandoffFees = Boolean(initialHandoff?.preparedFees?.rows?.length);
    return {
      collegeDraftId: crypto.randomUUID(),
      names: {
        ...(existingScheduleRecord?.reference_labels || {}),
        ...handoffNames,
      },
      extras: [],
      keys: {},
      time: new Date().toISOString(),
      step: scheduleKey ? 1 : 0,
      maxStep: record ? 2 : (scheduleKey ? 1 : 0),
      existingOrg: false,
      includeAffiliation: false,
      includeOffering: false,
      includeCampusFee: hasHandoffFees,
      includeSecondBasis: false,
      existingScheduleId: scheduleKey,
      existingSchedules: [],
      feeComponents: hasHandoffFees
        ? initialHandoff.preparedFees.rows.map(r => ({ ...createEmptyFeeComponent(r), id: r.id || crypto.randomUUID() }))
        : [createEmptyFeeComponent()],
      hasRoute: false,
      title: '',
      note: '',
      values: {
        organization: { country_code: 'IN' },
        campus: {},
        affiliation: context,
        course: context.title ? { title: context.title, slug: pageSlug(context.title) } : {},
        offering: {
          ...context,
          delivery_variant_code: 'main',
          ...(initialHandoff?.preparedOffering || {}),
          ...(initialHandoff?.campusKey ? { campus_id: initialHandoff.campusKey } : {}),
          ...(initialHandoff?.courseKey ? { course_id: initialHandoff.courseKey } : {}),
        },
        fee_schedule: {
          ...context,
          currency: 'INR',
          tariff_code: 'standard',
          ...(!existingScheduleRecord ? academicDates() : {}),
          ...schedFields,
          ...(initialHandoff?.preparedFees?.schedule || {}),
        },
        fee_component: { component_code: 'tuition', variant_code: 'main' },
        additional_fee: { component_code: 'tuition', variant_code: 'main' },
        [record ? kind : 'initial']: record ? normalizeDateInputs(kind, record.fields) : context,
      },
      targets: [],
      locators: {},
      expandedOfferings: null,
      expandedOfferingAdvanced: [],
      reviewReturnContext: null,
      dirty: Boolean(initialHandoff),
    };
  }, [resume, hydrated, existingScheduleRecord, isProposalMode, proposal, record, kind, context, initialHandoff]);

  const [names, setNames] = useState(initialData.names);
  const remember = useCallback((id, name) => {
    setNames(old => old[id] === name ? old : { ...old, [id]: name });
  }, []);
  const [extras, setExtras] = useState(initialData.extras);
  const router = useRouter();
  const keys = useRef(initialData.keys);
  const time = useRef(initialData.time);
  const [step, setStep] = useState(initialData.step);
  const [maxStep, setMaxStep] = useState(initialData.maxStep);
  const [existingOrg, setExistingOrg] = useState(initialData.existingOrg);
  const [includeAffiliation, setIncludeAffiliation] = useState(initialData.includeAffiliation);
  const [includeOffering, setIncludeOffering] = useState(initialData.includeOffering);
  const [includeCampusFee, setIncludeCampusFee] = useState(initialData.includeCampusFee);
  const [includeSecondBasis, setIncludeSecondBasis] = useState(initialData.includeSecondBasis);
  const [existingScheduleId] = useState(initialData.existingScheduleId);
  const [existingSchedules, setExistingSchedules] = useState(initialData.existingSchedules);
  const [feeComponents, setFeeComponents] = useState(initialData.feeComponents);
  const [scheduleAdvancedOpen, setScheduleAdvancedOpen] = useState(false);
  const [affiliationAdvancedOpen, setAffiliationAdvancedOpen] = useState(false);
  const [offeringAdvancedOpen, setOfferingAdvancedOpen] = useState(false);
  const [dismissedQueue, setDismissedQueue] = useState(false);
  const [hasRoute] = useState(initialData.hasRoute);
  const [title, setTitle] = useState(initialData.title);
  const [note, setNote] = useState(initialData.note);
  const [values, setValues] = useState(initialData.values);
  const [targets, setTargets] = useState(initialData.targets);
  const [locators, setLocators] = useState(initialData.locators);
  const [isDirty, setIsDirty] = useState(initialData.dirty);
  const [saveStatus, setSaveStatus] = useState(initialData.dirty ? 'dirty' : 'saved');
  const [photoStatus, setPhotoStatus] = useState('');
  const [busy, setBusy] = useState(false);

  // Course offering card UX state
  const [expandedOfferings, setExpandedOfferings] = useState(() => {
    if (initialData.expandedOfferings) {
      return new Set(initialData.expandedOfferings);
    }
    const slots = ['offering', ...(initialData.extras || [])];
    const firstIncomplete = slots.find(s => {
      const d = initialData.values?.[s] || {};
      return !d.course_id || !d.mode_code || !String(d.delivery_variant_code || '').trim() || !d.offering_status;
    });
    return firstIncomplete ? new Set([firstIncomplete]) : new Set();
  });
  const [expandedOfferingAdvanced, setExpandedOfferingAdvanced] = useState(
    () => new Set(initialData.expandedOfferingAdvanced || [])
  );
  const [highlightedOfferingKey, setHighlightedOfferingKey] = useState(null);
  const [confirmRemoveSlot, setConfirmRemoveSlot] = useState(null);
  const [lastRemovedOffering, setLastRemovedOffering] = useState(null);
  const [reviewReturnContext, setReviewReturnContext] = useState(initialData.reviewReturnContext);
  const [cardNavTick, setCardNavTick] = useState(0);

  // Validation & error state
  const [fieldErrors, setFieldErrors] = useState({});
  const [sectionErrors, setSectionErrors] = useState([]);
  const [bannerError, setBannerError] = useState(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [activeErrorIndex, setActiveErrorIndex] = useState(0);
  const [evidenceExpanded, setEvidenceExpanded] = useState(false);

  const focus = useRef(null);
  const pendingFocusKeyRef = useRef(null);
  const pendingCardNavRef = useRef(null);
  const saved = useRef(false);
  const submitInFlightRef = useRef(false);
  const targetsStaleRef = useRef(true);
  const reviewFormId = useId();

  const depScopeId = useMemo(() => {
    if (isProposalMode && proposal?.id) return `proposal:${proposal.id}`;
    if (workflow === 'college' || workflow === 'offering') return `new:${workflow}:${initialData.collegeDraftId}`;
    return null;
  }, [isProposalMode, proposal?.id, workflow, initialData.collegeDraftId]);

  const [dependencies, setDependencies] = useState(() => (
    username && depScopeId ? readDependencyScope(username, depScopeId).dependencies : []
  ));
  const [depStorageUnavailable, setDepStorageUnavailable] = useState(false);
  const [courseRefreshRevision, setCourseRefreshRevision] = useState(0);
  const [refreshingDeps, setRefreshingDeps] = useState(false);
  const [refreshDepError, setRefreshDepError] = useState(null);
  const [courseDrawerState, setCourseDrawerState] = useState({ open: false, initialTitle: '', sourceSlot: null });
  const [depNotice, setDepNotice] = useState('');

  const baselineClaims = hydrated?.baselineClaims || {};
  const baselineFieldsByKey = hydrated?.baselineFieldsByKey || {};
  const preservedTargetMeta = hydrated?.preservedTargetMeta || {};
  const preservedPayloadMeta = hydrated?.preservedPayloadMeta || {};

  useEffect(() => {
    if (!highlightedOfferingKey) return undefined;
    const timer = setTimeout(() => setHighlightedOfferingKey(null), 2200);
    return () => clearTimeout(timer);
  }, [highlightedOfferingKey]);

  useEffect(() => {
    if (pendingCardNavRef.current) {
      const nav = pendingCardNavRef.current;
      pendingCardNavRef.current = null;
      const timer = setTimeout(() => {
        const cardEl =
          (nav.objectKey && document.querySelector(`[data-offering-card-key="${nav.objectKey}"]`))
          || (nav.slot && document.querySelector(`[data-offering-slot="${nav.slot}"]`));
        const focusKey = nav.focusField ? makeFieldKey(nav.slot, nav.focusField) : null;
        const inputEl = focusKey
          ? Array.from(document.querySelectorAll('[data-field-key]')).find(el => el.getAttribute('data-field-key') === focusKey)
          : null;
        if (cardEl || inputEl) {
          scrollElementIntoSafeView(cardEl || inputEl, inputEl || cardEl);
        }
        if (nav.highlight) {
          setHighlightedOfferingKey(nav.objectKey || nav.slot);
        }
      }, 0);
      return () => clearTimeout(timer);
    }
    if (pendingFocusKeyRef.current) {
      const targetKey = pendingFocusKeyRef.current;
      pendingFocusKeyRef.current = null;
      const timer = setTimeout(() => {
        scrollFieldIntoSafeView(targetKey);
      }, 0);
      return () => clearTimeout(timer);
    }
    focus.current?.focus?.({ preventScroll: true });
    focus.current?.scrollIntoView?.({ block: 'nearest' });
  }, [step, cardNavTick]);

  useEffect(() => {
    if (!cacheKey || saved.current) return;
    if (isProposalMode && !isDirty) return;
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({
        collegeDraftId: initialData.collegeDraftId,
        values, targets, locators, step, maxStep, existingOrg, includeAffiliation, includeOffering,
        includeCampusFee, includeSecondBasis, existingScheduleId, existingSchedules, feeComponents,
        hasRoute, extras, title, note, names,
        expandedOfferings: [...expandedOfferings],
        expandedOfferingAdvanced: [...expandedOfferingAdvanced],
        reviewReturnContext,
        keys: keys.current, time: time.current, dirty: isDirty,
      }));
    } catch {
      setStorageFailed(true);
    }
  }, [cacheKey, isProposalMode, isDirty, initialData.collegeDraftId, values, targets, locators, step, maxStep, existingOrg,
    includeAffiliation, includeOffering, includeCampusFee, includeSecondBasis, existingScheduleId,
    existingSchedules, feeComponents, hasRoute, extras, title, note, names,
    expandedOfferings, expandedOfferingAdvanced, reviewReturnContext]);

  useEffect(() => {
    if (!isDirty || busy || saved.current) return;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty, busy]);

  function clearProgress() {
    saved.current = true;
    if (cacheKey) {
      try { sessionStorage.removeItem(cacheKey); } catch { /* Session storage is unavailable. */ }
    }
  }

  function markDirty() {
    saved.current = false;
    targetsStaleRef.current = true;
    setIsDirty(true);
    setSaveStatus('dirty');
  }

  function clearAllErrors() {
    setFieldErrors({});
    setSectionErrors([]);
    setBannerError(null);
    setSummaryOpen(false);
    setActiveErrorIndex(0);
  }

  const displayNames = useMemo(() => buildLocalDisplayNames({
    workflow,
    kind,
    values,
    keys: keys.current,
    names,
    extras,
    targets,
    existingOrg,
  }), [workflow, kind, values, names, extras, targets, existingOrg]);

  const buildWizardState = useCallback((overrides = {}) => ({
    workflow,
    kind,
    record,
    existingOrg,
    includeAffiliation,
    includeOffering,
    includeCampusFee,
    includeSecondBasis,
    existingScheduleId,
    existingSchedules,
    feeComponents,
    hasRoute,
    isProposalMode,
    values,
    extras,
    displayNames,
    title,
    ...overrides,
  }), [workflow, kind, record, existingOrg, includeAffiliation, includeOffering, includeCampusFee,
    includeSecondBasis, existingScheduleId, existingSchedules, feeComponents, hasRoute, isProposalMode,
    values, extras, displayNames, title]);

  function revalidateExistingErrors(nextState) {
    const hasActiveFieldErrors = Object.keys(fieldErrors).length > 0;
    const hasActiveSectionErrors = sectionErrors.length > 0;
    if (!hasActiveFieldErrors && !hasActiveSectionErrors) {
      if (bannerError?.category === 'validation') setBannerError(null);
      return;
    }

    const fresh = validateAllWizardSteps({
      ...nextState,
      title: nextState.title || 'Draft',
    });

    const nextFieldErrors = {};
    for (const [k, existingErr] of Object.entries(fieldErrors)) {
      if (fresh.fieldErrors[k]) {
        nextFieldErrors[k] = fresh.fieldErrors[k];
      } else if (existingErr.fromBackend) {
        // Keep backend-specific error until the user actually edits this field (handled below)
        // or if the field itself was the one edited, caller removes it.
        nextFieldErrors[k] = existingErr;
      }
    }

    // Re-evaluate section errors
    const nextSectionErrors = fresh.sectionErrors.filter(sec =>
      sectionErrors.some(old => old.step === sec.step && old.message === sec.message)
    );

    setFieldErrors(nextFieldErrors);
    setSectionErrors(nextSectionErrors);
    if (!Object.keys(nextFieldErrors).length && !nextSectionErrors.length && bannerError?.category === 'validation') {
      setBannerError(null);
      setSummaryOpen(false);
    }
  }

  function resetToServerProposal() {
    if (!hydrated) return;
    if (cacheKey) {
      try { sessionStorage.removeItem(cacheKey); } catch { /* ignore */ }
    }
    keys.current = { ...hydrated.keys };
    time.current = hydrated.time;
    setValues(hydrated.values);
    setExtras(hydrated.extras || []);
    setExistingOrg(hydrated.existingOrg);
    setIncludeAffiliation(hydrated.includeAffiliation);
    setIncludeOffering(hydrated.includeOffering);
    setIncludeCampusFee(hydrated.includeCampusFee);
    setIncludeSecondBasis(hydrated.includeSecondBasis);
    setExistingSchedules(hydrated.existingSchedules || []);
    setFeeComponents(hydrated.feeComponents?.length ? hydrated.feeComponents : [createEmptyFeeComponent()]);
    setTitle(hydrated.title);
    setNote(hydrated.note);
    setLocators(hydrated.locators || {});
    setNames(hydrated.names || {});
    setTargets(proposal?.payload?.targets || []);
    const resetSlots = ['offering', ...(hydrated.extras || [])];
    const firstInc = resetSlots.find(s => {
      const d = hydrated.values?.[s] || {};
      return !d.course_id || !d.mode_code || !String(d.delivery_variant_code || '').trim() || !d.offering_status;
    });
    setExpandedOfferings(firstInc ? new Set([firstInc]) : new Set());
    setExpandedOfferingAdvanced(new Set());
    setConfirmRemoveSlot(null);
    setLastRemovedOffering(null);
    setReviewReturnContext(null);
    setIsDirty(false);
    setSaveStatus('saved');
    clearAllErrors();
  }

  const slotToTargetKind = (slot) => {
    if (slot === 'additional_fee') return 'fee_component';
    if (extras.includes(slot)) return 'offering';
    if (FIELDS[slot]) return slot;
    return kind;
  };

  const slotToObjectKey = (slot) => {
    if (record) return record.public_key;
    if (slot === 'initial') return keys.current[kind];
    return keys.current[slot] || (extras.includes(slot) ? slot : undefined);
  };

  const computeNextValues = (old, slot, name, value, yearLabel) => {
    const currentSlot = old[slot] || {};
    const next = { ...currentSlot, [name]: value };
    if (slot === 'campus') {
      const geography = ['country_id', 'state_id', 'district_id', 'city_id'];
      if (geography.includes(name)) for (const child of geography.slice(geography.indexOf(name) + 1)) next[child] = '';
    }
    if (slot === 'course' && name === 'stream') next.discipline_id = '';
    const updated = { ...old, [slot]: next };
    if (!record && !isProposalMode) {
      const suggest = (key, previous, proposed) => {
        if (!next[key] || next[key] === previous) next[key] = proposed;
      };
      if (slot === 'organization' && name === 'legal_name') suggest('display_name', currentSlot.legal_name, value);
      if (slot === 'fee_schedule' && name === 'academic_year_id') {
        suggest('cohort_year_id', currentSlot.academic_year_id, value);
        const previous = academicDates(names[currentSlot.academic_year_id]);
        const dates = academicDates(yearLabel || names[value]);
        for (const key of Object.keys(dates)) {
          if (!(key in currentSlot) || currentSlot[key] === previous[key]) next[key] = dates[key];
        }
      }
      if ((slot === 'course' && name === 'title') || (slot === 'campus' && name === 'display_name')) {
        const previous = pageSlug(currentSlot[name] || '');
        suggest('slug', previous, pageSlug(value));
        if (slot === 'campus') suggest('campus_code', previous.slice(0, 64), pageSlug(value).slice(0, 64));
      }
    }
    return updated;
  };

  const change = (slot, name, value, yearLabel) => {
    markDirty();
    const targetKind = slotToTargetKind(slot);
    const objectKey = slotToObjectKey(slot);
    const nextValues = computeNextValues(values, slot, name, value, yearLabel);
    setValues(nextValues);

    if (objectKey) {
      setLocators(old => {
        let next = clearClaimsForChangedField({
          locators: old,
          objectKey,
          kind: targetKind,
          fieldName: name,
          newValue: value,
          baselineClaims,
          baselineFieldsByKey,
        });
        if (name === 'slug' && keys.current.route) {
          const routeKey = keys.current.route;
          const prefix = targetKind === 'campus' ? '/colleges/' : '/courses/';
          const expectedPath = value ? prefix + value : '';
          const origPath = baselineFieldsByKey?.[routeKey]?.normalized_path;
          if (expectedPath === origPath) {
            if (baselineClaims[routeKey + '/normalized_path']) next[routeKey + '/normalized_path'] = baselineClaims[routeKey + '/normalized_path'];
            if (baselineClaims[routeKey + '/path_hash']) next[routeKey + '/path_hash'] = baselineClaims[routeKey + '/path_hash'];
          } else {
            delete next[routeKey + '/normalized_path'];
            delete next[routeKey + '/path_hash'];
          }
        }
        return next;
      });
    }

    // Immediate clearing/revalidation without aggressive required-field errors on untouched fields,
    // while surfacing cross-field date range errors as soon as a date range pair is entered.
    const editedKey = makeFieldKey(slot, name);
    const nextState = buildWizardState({ values: nextValues });
    const fresh = validateAllWizardSteps({ ...nextState, title: nextState.title || 'Draft' });
    const isDateRangeEdit = Boolean(DATE_RANGE_PARTNERS[name] || DATETIME_RANGE_PARTNERS[name]);
    const stepDefsNow = getStepDefinitions(nextState);
    const currentStepDef = stepDefsNow[step];
    const currentBillingUnit = (workflow === 'college' || workflow === 'offering') && includeCampusFee
      ? nextValues.fee_component?.billing_unit
      : (workflow === 'fees' ? nextValues.fee_component?.billing_unit : '');

    setFieldErrors(prev => {
      const hasPrev = Object.keys(prev).length > 0;
      const updated = {};
      if (hasPrev) {
        for (const [k, errObj] of Object.entries(prev)) {
          if (k === editedKey && errObj.fromBackend) {
            if (fresh.fieldErrors[k]) updated[k] = fresh.fieldErrors[k];
            continue;
          }
          if (fresh.fieldErrors[k]) {
            updated[k] = fresh.fieldErrors[k];
          } else if (errObj.fromBackend) {
            updated[k] = errObj;
          }
        }
      }
      if (isDateRangeEdit) {
        const slotVals = nextValues[slot] || {};
        const crossList = validateSlotCrossFields(targetKind, slot, slotVals, {
          displayNames,
          billingUnit: targetKind === 'fee_schedule' ? currentBillingUnit : '',
        });
        for (const item of crossList) {
          if (DATE_RANGE_PARTNERS[item.field] || DATETIME_RANGE_PARTNERS[item.field]) {
            const k = makeFieldKey(item.slot, item.field);
            const fObj = FIELDS[targetKind]?.find(f => f.name === item.field);
            updated[k] = {
              key: k,
              slot: item.slot,
              field: item.field,
              label: fObj?.label || fieldLabel(targetKind, item.field),
              step,
              sectionTitle: currentStepDef?.name || 'Details',
              message: item.message,
            };
          }
        }
      }
      if (slot === 'campus' && name === 'country_id' && nextValues.campus?.postal_code) {
        const postalKey = makeFieldKey('campus', 'postal_code');
        if (fresh.fieldErrors[postalKey]) updated[postalKey] = fresh.fieldErrors[postalKey];
      }
      return hasPrev || Object.keys(updated).length > 0 ? updated : prev;
    });
    if (sectionErrors.length > 0) {
      const nextSec = fresh.sectionErrors.filter(sec =>
        sectionErrors.some(old => old.step === sec.step && old.message === sec.message)
      );
      setSectionErrors(nextSec);
    }
    if (bannerError?.category === 'validation' && Object.keys(fresh.fieldErrors).length === 0 && fresh.sectionErrors.length === 0) {
      setBannerError(null);
    }
  };

  const handleBlurField = (slot, fieldName) => {
    const fKey = makeFieldKey(slot, fieldName);
    const targetKind = slotToTargetKind(slot);
    const stepDefs = getStepDefinitions(buildWizardState());
    const currentStepDef = stepDefs[step];
    const grp = currentStepDef?.groups.find(g => g.slot === slot);
    const fieldObj = grp?.fields.find(f => f.name === fieldName) || FIELDS[targetKind]?.find(f => f.name === fieldName);
    if (!fieldObj) return;

    const slotValues = values[slot] || {};
    const billingUnit = (workflow === 'college' || workflow === 'offering') && includeCampusFee
      ? values.fee_component?.billing_unit
      : (workflow === 'fees' ? values.fee_component?.billing_unit : '');
    const activeCurrency = values.fee_schedule?.currency || 'INR';

    const alreadyHadError = Boolean(fieldErrors[fKey]);
    const msg = validateSingleField(targetKind, fieldObj, slotValues[fieldName], slotValues, {
      checkRequired: alreadyHadError,
      billingUnit: targetKind === 'fee_schedule' ? billingUnit : '',
      currency: activeCurrency,
      displayNames,
    });

    const crossList = validateSlotCrossFields(targetKind, slot, slotValues, {
      displayNames,
      billingUnit: targetKind === 'fee_schedule' ? billingUnit : '',
    });
    const crossForSelf = crossList.find(item => item.field === fieldName);
    const datePair = DATE_RANGE_PARTNERS[fieldName] || DATETIME_RANGE_PARTNERS[fieldName];
    const crossForPartner = datePair ? crossList.find(item => item.field === datePair.partner) : null;

    const errText = msg || crossForSelf?.message || null;
    setFieldErrors(prev => {
      let next = prev;
      const updateKey = (k, s, fName, fLabel, text) => {
        if (!text) {
          if (!next[k]) return;
          if (next === prev) next = { ...prev };
          delete next[k];
          return;
        }
        if (next === prev) next = { ...prev };
        next[k] = {
          key: k,
          slot: s,
          field: fName,
          label: fLabel,
          step,
          sectionTitle: currentStepDef?.name || 'Details',
          message: text,
        };
      };

      updateKey(fKey, slot, fieldName, fieldObj.label, errText);
      if (datePair) {
        const partnerKey = makeFieldKey(slot, datePair.partner);
        const partnerFieldObj = grp?.fields.find(f => f.name === datePair.partner) || FIELDS[targetKind]?.find(f => f.name === datePair.partner);
        if (partnerFieldObj) {
          const partnerSingleMsg = validateSingleField(targetKind, partnerFieldObj, slotValues[datePair.partner], slotValues, {
            checkRequired: Boolean(prev[partnerKey]),
            billingUnit: targetKind === 'fee_schedule' ? billingUnit : '',
            currency: activeCurrency,
            displayNames,
          });
          updateKey(partnerKey, slot, datePair.partner, partnerFieldObj.label, partnerSingleMsg || crossForPartner?.message || null);
        }
      }
      return next;
    });
  };

  const localKeys = useMemo(() => {
    const set = new Set();
    for (const [slot, val] of Object.entries(keys.current)) {
      if (val && (slot !== 'organization' || !existingOrg)) {
        set.add(val);
      }
    }
    for (const slot of extras) {
      const extraKey = keys.current[slot] || slot;
      if (extraKey) set.add(extraKey);
    }
    return set;
  }, [existingOrg, extras]);

  useEffect(() => {
    if (!username || !depScopeId) return;
    const writeRes = writeDependencyScope(username, depScopeId, dependencies, {
      collegeTitle: values.campus?.display_name || title || '',
      proposalId: proposal?.id || null,
      campusKey: keys.current?.campus || null,
      workflow,
    });
    setDepStorageUnavailable(Boolean(writeRes.storageUnavailable));
  }, [username, depScopeId, dependencies, values.campus?.display_name, title, proposal?.id, workflow]);

  useEffect(() => {
    if (workflow !== 'college' && workflow !== 'offering') return undefined;
    const onFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setCourseRefreshRevision(r => r + 1);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [workflow]);

  const handleRefreshAvailability = useCallback(async () => {
    setCourseRefreshRevision(r => r + 1);
    if (!dependencies.length) return;
    setRefreshingDeps(true);
    setRefreshDepError(null);
    try {
      const { dependencies: nextDeps, errors } = await refreshAllDependencies(dependencies, studioApi.catalogV2);
      setDependencies(nextDeps);
      if (errors.length > 0) setRefreshDepError(errors[0]);
    } catch (err) {
      setRefreshDepError(err);
    } finally {
      setRefreshingDeps(false);
    }
  }, [dependencies]);

  const captureSlotPrep = useCallback((sourceSlot) => {
    if (!sourceSlot || !['offering', ...extras].includes(sourceSlot)) return { preparedOffering: null, preparedFees: null };
    const slotVals = values[sourceSlot] || {};
    const { campus_id: _cid, course_id: _courseId, ...restOffering } = slotVals;
    const hasOfferingData = Object.values(restOffering).some(v => v != null && v !== '');
    let preparedFees = null;
    if (sourceSlot === 'offering' && includeCampusFee && !extras.length) {
      preparedFees = {
        schedule: { ...(values.fee_schedule || {}) },
        rows: feeComponents.map(({ id, _objectKey, _scheduleKey, ...r }) => r),
      };
    }
    return {
      preparedOffering: hasOfferingData ? restOffering : null,
      preparedFees,
    };
  }, [extras, values, includeCampusFee, feeComponents]);

  const clearUnlinkedSlotAfterDependencyCapture = useCallback((sourceSlot) => {
    if (!sourceSlot) return;
    if (sourceSlot === 'offering') {
      if (!values.offering?.course_id) {
        if (extras.length > 0) {
          const [promoted, ...remaining] = extras;
          keys.current.offering = keys.current[promoted] || promoted;
          delete keys.current[promoted];
          setValues(old => ({ ...old, offering: old[promoted] || { delivery_variant_code: 'main' } }));
          setExtras(remaining);
        } else {
          setIncludeOffering(false);
          setIncludeCampusFee(false);
          revalidateExistingErrors(buildWizardState({ includeOffering: false, includeCampusFee: false }));
        }
      }
    } else if (extras.includes(sourceSlot) && !values[sourceSlot]?.course_id) {
      const nextExtras = extras.filter(item => item !== sourceSlot);
      setExtras(nextExtras);
      revalidateExistingErrors(buildWizardState({ extras: nextExtras }));
    }
  }, [values, extras, includeCampusFee]);

  const upsertTrackedDependency = useCallback((entry, sourceSlot = null) => {
    const prep = sourceSlot ? captureSlotPrep(sourceSlot) : { preparedOffering: null, preparedFees: null };
    setDependencies(prev => {
      const existingIdx = prev.findIndex(d =>
        (entry.courseProposalId && d.courseProposalId === entry.courseProposalId)
        || (entry.courseObjectKey && d.courseObjectKey === entry.courseObjectKey)
      );
      if (existingIdx >= 0) {
        return prev.map((d, idx) => idx === existingIdx ? {
          ...d,
          ...entry,
          preparedOffering: d.preparedOffering || prep.preparedOffering,
          preparedFees: d.preparedFees || prep.preparedFees,
          updatedAt: new Date().toISOString(),
        } : d);
      }
      return [
        ...prev,
        {
          localId: crypto.randomUUID(),
          courseProposalId: entry.courseProposalId || null,
          courseObjectKey: entry.courseObjectKey || null,
          courseTitle: entry.courseTitle || '',
          lastKnownStatus: entry.lastKnownStatus || 'DRAFT',
          reviewNote: entry.reviewNote || '',
          publishedCourseKey: entry.publishedCourseKey || null,
          publishedCourseLabel: entry.publishedCourseLabel || null,
          verifiedActive: entry.verifiedActive ?? null,
          linkedToProposal: false,
          preparedOffering: prep.preparedOffering,
          preparedFees: prep.preparedFees,
          updatedAt: new Date().toISOString(),
        },
      ];
    });
    if (sourceSlot) clearUnlinkedSlotAfterDependencyCapture(sourceSlot);
    setCourseRefreshRevision(r => r + 1);
  }, [captureSlotPrep, clearUnlinkedSlotAfterDependencyCapture]);

  const handleTrackPendingCourse = useCallback((sourceSlot, prop) => {
    upsertTrackedDependency({
      courseProposalId: prop.id,
      courseObjectKey: prop.object_key,
      courseTitle: prop.courseTitle || prop.title,
      lastKnownStatus: prop.status || 'DRAFT',
      reviewNote: prop.review_note || '',
    }, sourceSlot);
    setDepNotice(`Tracked "${prop.courseTitle || prop.title}" (Proposal #${prop.id}) as a pending dependency.`);
  }, [upsertTrackedDependency]);

  const handleCreatedCourseDraft = useCallback(({ proposal: courseProp, courseObjectKey, courseTitle }) => {
    const targetFromResp = (courseProp?.targets || []).find(t => t.kind === 'course');
    upsertTrackedDependency({
      courseProposalId: courseProp?.id || null,
      courseObjectKey: targetFromResp?.object_key || courseObjectKey,
      courseTitle: targetFromResp?.label || courseTitle || courseProp?.title,
      lastKnownStatus: courseProp?.status || 'DRAFT',
      reviewNote: courseProp?.review_note || '',
    }, courseDrawerState.sourceSlot);
    setDepNotice(
      `Course proposal #${courseProp?.id} ("${courseTitle}") saved as a draft. It will become selectable once approved and published.`
    );
  }, [upsertTrackedDependency, courseDrawerState.sourceSlot]);

  const handleUpdateDependencyPrep = useCallback((localId, patch) => {
    setDependencies(prev => prev.map(d => (
      d.localId === localId ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
    )));
  }, []);

  const handleRemoveDependency = useCallback((localId) => {
    setDependencies(prev => prev.filter(d => d.localId !== localId));
  }, []);

  const handleResumeDependency = useCallback((dep) => {
    const publishedKey = dep?.publishedCourseKey;
    const validation = validatePublishedCourseMatch(dep, publishedKey ? { public_key: publishedKey, fields: { title: dep.publishedCourseLabel || dep.courseTitle } } : null);
    if (!validation.valid) {
      setDepNotice(validation.reason);
      return;
    }
    const resolvedTitle = dep.publishedCourseLabel || dep.courseTitle || 'Published course';
    remember(publishedKey, resolvedTitle);
    markDirty();
    setDepNotice('');

    if (workflow === 'offering') {
      setValues(old => ({
        ...old,
        offering: {
          ...old.offering,
          ...(dep.preparedOffering || {}),
          course_id: publishedKey,
        },
        ...(dep.preparedFees?.schedule ? {
          fee_schedule: { ...old.fee_schedule, ...dep.preparedFees.schedule },
        } : {}),
      }));
      if (dep.preparedFees?.rows?.length) {
        const feePlan = calculateFeeTargetPlan({
          rows: dep.preparedFees.rows,
          scheduleInputs: dep.preparedFees.schedule || values.fee_schedule,
          nonFeeTargetCount: 1,
          maxTargets: 5,
        });
        if (!feePlan.exceedsLimit) {
          setIncludeCampusFee(true);
          setFeeComponents(dep.preparedFees.rows.map(r => ({ ...createEmptyFeeComponent(r), id: r.id || crypto.randomUUID() })));
        }
      }
      setDependencies(prev => prev.map(d => (d.localId === dep.localId ? { ...d, linkedToProposal: true } : d)));
      setDepNotice(`Linked "${resolvedTitle}" and applied your locally prepared details.`);
      return;
    }

    if (workflow === 'college') {
      const courseCap = MAX_COLLEGE_COURSES;
      const applyFeesIfFits = (offeringCountAfter) => {
        if (!dep.preparedFees?.rows?.length || offeringCountAfter !== 1) return false;
        const baseNonFee = Number(!existingOrg) + 1 + Number(Boolean(values.campus?.slug)) + Number(Boolean(includeAffiliation)) + 1;
        const plan = calculateFeeTargetPlan({
          rows: dep.preparedFees.rows,
          scheduleInputs: dep.preparedFees.schedule || values.fee_schedule,
          nonFeeTargetCount: baseNonFee,
          maxTargets: 5,
        });
        if (!plan.exceedsLimit) {
          setIncludeCampusFee(true);
          setValues(old => ({
            ...old,
            fee_schedule: { ...old.fee_schedule, ...(dep.preparedFees.schedule || {}) },
          }));
          setFeeComponents(dep.preparedFees.rows.map(r => ({ ...createEmptyFeeComponent(r), id: r.id || crypto.randomUUID() })));
          return true;
        }
        return false;
      };

      if (!includeOffering || !values.offering?.course_id) {
        if (courseCap < 1) {
          setDepNotice(
            `This college setup already fills one submission. Save this college draft now — your prepared details for "${resolvedTitle}" remain saved locally so you can submit them as an offering once the college is published.`
          );
          return;
        }
        if (!keys.current.offering) keys.current.offering = crypto.randomUUID();
        setIncludeOffering(true);
        setValues(old => ({
          ...old,
          offering: {
            ...old.offering,
            delivery_variant_code: 'main',
            offering_status: 'active',
            ...(dep.preparedOffering || {}),
            course_id: publishedKey,
          },
        }));
        setExpandedOfferings(prev => new Set(prev).add('offering'));
        const feesApplied = applyFeesIfFits(1 + extras.length);
        setDependencies(prev => prev.map(d => (d.localId === dep.localId ? { ...d, linkedToProposal: true } : d)));
        setDepNotice(
          feesApplied
            ? `Linked "${resolvedTitle}" along with your prepared offering and fee details.`
            : dep.preparedFees?.rows?.length
              ? `Linked "${resolvedTitle}" and your prepared offering details. Prepared fees will be submitted separately after publication because of the per-submission item limit.`
              : `Linked "${resolvedTitle}" and applied your prepared offering details.`
        );
        return;
      }

      if (extras.length + 1 < courseCap && !includeCampusFee) {
        const slot = crypto.randomUUID();
        keys.current[slot] = slot;
        const { mode_code, offering_status, first_year_id, language_code } = values.offering;
        setValues(old => ({
          ...old,
          [slot]: {
            mode_code,
            offering_status,
            first_year_id,
            language_code,
            delivery_variant_code: 'main',
            ...(dep.preparedOffering || {}),
            course_id: publishedKey,
          },
        }));
        setExtras(old => [...old, slot]);
        setExpandedOfferings(new Set([slot]));
        pendingCardNavRef.current = { slot, objectKey: slot, focusField: 'course_id', highlight: true };
        setCardNavTick(t => t + 1);
        setDependencies(prev => prev.map(d => (d.localId === dep.localId ? { ...d, linkedToProposal: true } : d)));
        setDepNotice(`Added "${resolvedTitle}" as Course ${extras.length + 2} with your prepared offering details.`);
        return;
      }

      setDepNotice(
        `This college submission already includes the maximum courses/fees allowed in one batch. Save this college draft now — your prepared details for "${resolvedTitle}" remain saved locally for follow-up submission.`
      );
    }
  }, [workflow, existingOrg, includeAffiliation, includeOffering, includeCampusFee, extras, values, remember]);

  const autoAppliedResumeRef = useRef(null);
  useEffect(() => {
    if (!autoResumeDepId || autoAppliedResumeRef.current === autoResumeDepId) return;
    const match = dependencies.find(d => d.localId === autoResumeDepId);
    if (match && match.publishedCourseKey) {
      autoAppliedResumeRef.current = autoResumeDepId;
      handleResumeDependency(match);
      onAutoResumeHandled?.();
    }
  }, [autoResumeDepId, dependencies, handleResumeDependency, onAutoResumeHandled]);

  const coursePickerProps = (workflow === 'college' || workflow === 'offering') ? {
    onCreateMissingCourse: (slot, searchQuery) => setCourseDrawerState({
      open: true,
      initialTitle: searchQuery || '',
      sourceSlot: slot,
    }),
    onTrackPendingCourse: handleTrackPendingCourse,
    trackedDependencies: dependencies,
    refreshRevision: courseRefreshRevision,
    onRefreshAvailability: handleRefreshAvailability,
    refreshing: refreshingDeps,
  } : null;

  const group = (slot, fields = FIELDS[slot] || [], hidden) =>
    <FormFields key={slot} slot={slot} names={displayNames} remember={remember} localKeys={localKeys}
      defaultIndia={!record && !isProposalMode && slot === 'campus' && !existingOrg && values.organization?.country_code === 'IN'}
      fields={fields} values={values[slot] || (slot === kind ? values.initial : {})}
      fieldErrors={fieldErrors}
      currency={values.fee_schedule?.currency || 'INR'}
      coursePickerProps={coursePickerProps}
      onBlurField={fieldName => handleBlurField(slot, fieldName)}
      change={(name, value, yearLabel) => change(slot, name, value, yearLabel)} hidden={hidden} referenceLabels={record?.reference_labels || hydrated?.names} />;

  const toggle = (value, setter, caption, extraOnChange) => <label className="flex items-center gap-2 text-sm font-medium">
    <input type="checkbox" checked={value} onChange={event => {
      const checked = event.target.checked;
      markDirty();
      setter(checked);
      extraOnChange?.(checked);
    }} />{caption}</label>;

  const college = workflow === 'college';
  const fee = workflow === 'fees';
  const standaloneOffering = workflow === 'offering';
  const courseLimit = MAX_COLLEGE_COURSES;
  const nonFeeTargetCount = useMemo(() => {
    if (fee) return 0;
    if (standaloneOffering) return 1;
    if (college) {
      return Number(!existingOrg)
        + 1
        + (values.campus?.slug ? 1 : 0)
        + Number(Boolean(includeAffiliation))
        + (includeOffering ? 1 + extras.length : 0);
    }
    return 0;
  }, [fee, standaloneOffering, college, existingOrg, values.campus?.slug, includeAffiliation, includeOffering, extras.length]);
  const canIncludeCampusFee = standaloneOffering || (includeOffering && !extras.length && nonFeeTargetCount <= 3);

  const offeringIdForQueue = fee ? values.fee_schedule?.offering_id : null;
  const queuedBatch = useMemo(() => {
    if (dismissedQueue || !username || !offeringIdForQueue || isProposalMode) return null;
    return readFeeFollowupQueue(username, offeringIdForQueue);
  }, [dismissedQueue, username, offeringIdForQueue, isProposalMode]);

  const handleFeeComponentsChange = (nextRows, changedRowId, changedFields = []) => {
    markDirty();
    const prevRow = feeComponents.find(r => r.id === changedRowId);
    const nextRow = nextRows.find(r => r.id === changedRowId);
    if (prevRow?._objectKey && nextRow && changedFields.length) {
      setLocators(old => {
        let updated = old;
        for (const fName of changedFields) {
          if (['id', '_objectKey', '_scheduleKey', '_flagsTouched', '_unitTouched'].includes(fName)) continue;
          updated = clearClaimsForChangedField({
            locators: updated,
            objectKey: prevRow._objectKey,
            kind: 'fee_component',
            fieldName: fName,
            newValue: nextRow[fName],
            baselineClaims,
            baselineFieldsByKey,
          });
        }
        return updated;
      });
    }
    setFeeComponents(nextRows);

    const nextState = buildWizardState({ feeComponents: nextRows });
    const fresh = validateAllWizardSteps({ ...nextState, title: nextState.title || 'Draft' });
    setFieldErrors(prev => {
      if (!Object.keys(prev).length) return prev;
      const updated = {};
      for (const [k, errObj] of Object.entries(prev)) {
        const isChangedRowField = changedFields.some(fName => k === makeFieldKey(feeRowSlot(changedRowId), fName));
        if (isChangedRowField && errObj.fromBackend) {
          if (fresh.fieldErrors[k]) updated[k] = fresh.fieldErrors[k];
          continue;
        }
        if (fresh.fieldErrors[k]) {
          updated[k] = fresh.fieldErrors[k];
        } else if (errObj.fromBackend) {
          updated[k] = errObj;
        }
      }
      return updated;
    });
    if (sectionErrors.length > 0) {
      setSectionErrors(fresh.sectionErrors);
    }
    if (bannerError?.category === 'validation' && Object.keys(fresh.fieldErrors).length === 0 && fresh.sectionErrors.length === 0) {
      setBannerError(null);
    }
  };

  const handleBlurFeeRowField = (rowSlot, fieldName) => {
    const rowId = rowSlot.replace(/^fee_comp:/, '');
    const rowIndex = feeComponents.findIndex(r => r.id === rowId);
    const row = feeComponents[rowIndex];
    if (!row) return;
    const fieldObj = FIELDS.fee_component.find(f => f.name === fieldName);
    if (!fieldObj) return;

    const fKey = makeFieldKey(rowSlot, fieldName);
    const alreadyHadError = Boolean(fieldErrors[fKey]);
    let errText = validateSingleField('fee_component', fieldObj, row[fieldName], row, {
      checkRequired: alreadyHadError,
      currency: values.fee_schedule?.currency || 'INR',
      displayNames,
    });
    if (!errText && fieldName === 'billing_unit') {
      const dup = detectDuplicateFeeComponents(feeComponents, values.fee_schedule).find(d => d.rowId === rowId);
      if (dup) errText = dup.message;
    }

    setFieldErrors(prev => {
      if (!errText) {
        if (!prev[fKey]) return prev;
        const copy = { ...prev };
        delete copy[fKey];
        return copy;
      }
      return {
        ...prev,
        [fKey]: {
          key: fKey,
          slot: rowSlot,
          field: fieldName,
          label: `Fee item ${rowIndex + 1} · ${fieldObj.label}`,
          step,
          sectionTitle: fee ? 'Charges' : (standaloneOffering ? 'Fees' : 'Courses & fees'),
          message: errText,
        },
      };
    });
  };

  const handleLoadQueuedBatch = () => {
    if (!queuedBatch?.rows?.length) return;
    markDirty();
    setFeeComponents(queuedBatch.rows.map(r => ({ ...createEmptyFeeComponent(r), id: r.id || crypto.randomUUID(), _objectKey: undefined })));
    if (queuedBatch.scheduleValues && !existingScheduleId) {
      setValues(old => ({ ...old, fee_schedule: { ...old.fee_schedule, ...queuedBatch.scheduleValues } }));
    }
    if (offeringIdForQueue) clearFeeFollowupQueue(username, offeringIdForQueue);
    setDismissedQueue(true);
    clearAllErrors();
  };

  const handleSaveSplitBatch = async () => {
    const { included, deferred } = partitionRowsForTargetBudget({
      rows: feeComponents,
      scheduleInputs: values.fee_schedule,
      existingSchedules,
      existingScheduleId,
      nonFeeTargetCount,
      maxTargets: 5,
    });
    if (!included.length) {
      setSectionErrors([{
        step,
        sectionTitle: fee ? 'Charges' : 'Courses & fees',
        message: 'No fee component fits in the remaining target budget here. Remove other items first.',
      }]);
      return;
    }
    const check = validateAllWizardSteps(buildWizardState({
      feeComponents: included,
      title: title.trim() || subjectLabel || 'Fee schedule batch 1',
    }), { throughStep: step });
    if (!check.valid) {
      applyValidationFailure(check);
      return;
    }

    clearAllErrors();
    setBusy(true);
    setSaveStatus('saving');
    try {
      const { targets: assembledTargets } = await assembleWithEvidence({
        workflow,
        kind,
        record,
        existingOrg,
        includeAffiliation,
        includeOffering,
        includeCampusFee,
        includeSecondBasis,
        values,
        extras,
        keys,
        time: time.current,
        preservedTargetMeta,
        feeComponents: included,
        existingSchedules,
        existingScheduleId,
      }, locators, baselineClaims, baselineFieldsByKey);
      const effectiveTitle = (title.trim() || ((heading[0] || 'Fee schedule') + (subjectLabel ? ` — ${subjectLabel}` : '') + ' (Batch 1)')).slice(0, 255);
      const draft = await studioApi.catalogV2('', {
        operation: 'create',
        guided: true,
        title: effectiveTitle,
        summary_note: note || `Batch 1 of split fee schedule (${deferred.length} item${deferred.length === 1 ? '' : 's'} queued for follow-up).`,
        payload: { ...preservedPayloadMeta, targets: assembledTargets },
      });
      if (deferred.length > 0 && values.fee_schedule?.offering_id) {
        saveFeeFollowupQueue(username, values.fee_schedule.offering_id, {
          rows: deferred.map(({ id, _objectKey, _scheduleKey, ...rest }) => rest),
          scheduleValues: values.fee_schedule,
        });
      }
      clearProgress();
      setIsDirty(false);
      setSaveStatus('saved');
      router.replace(ROOT + '/' + draft.id);
    } catch (failure) {
      setSaveStatus('failed');
      const mapped = mapBackendError(failure, buildWizardState({ feeComponents: included, step }));
      setFieldErrors(Object.fromEntries(Object.entries(mapped.fieldErrors).map(([k, v]) => [k, { ...v, fromBackend: true }])));
      setSectionErrors(mapped.sectionErrors);
      setBannerError(mapped);
    } finally {
      setBusy(false);
    }
  };

  const feeAdvancedNames = ['tariff_code', 'currency'];
  const feeAdvancedFields = FIELDS.fee_schedule.filter(f => feeAdvancedNames.includes(f.name));
  const hasFeeAdvancedError = feeAdvancedNames.some(n => Boolean(fieldErrors[`fee_schedule.${n}`]));
  const feeScheduleApplicability = (hideOffering) => {
    const mainHidden = [...feeAdvancedNames, ...(hideOffering ? ['offering_id'] : [])];
    const planText = formatTariffCodeLabel(values.fee_schedule?.tariff_code || 'standard');
    const currencyText = (values.fee_schedule?.currency || 'INR').toUpperCase();
    return (
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Fee applicability</h3>
          <p className="text-xs text-[var(--cms-text-secondary)]">
            {DOMAIN_HELP_TEXT.academicVsAdmissionYear}
          </p>
        </div>
        {group('fee_schedule', FIELDS.fee_schedule, mainHidden)}
        <AdvancedSettingsPanel
          title="Advanced settings (fee plan ID & currency)"
          summary={`${planText} · ${currencyText}`}
          open={scheduleAdvancedOpen}
          hasError={hasFeeAdvancedError}
          onToggle={() => setScheduleAdvancedOpen(open => !open)}
        >
          {group('fee_schedule', feeAdvancedFields, [])}
        </AdvancedSettingsPanel>
      </div>
    );
  };

  const feeBreakdownBlock = (
    <FeeBreakdownEditor
      rows={feeComponents}
      scheduleValues={values.fee_schedule}
      existingSchedules={existingSchedules}
      existingScheduleId={existingScheduleId}
      nonFeeTargetCount={nonFeeTargetCount}
      maxTargets={5}
      fieldErrors={fieldErrors}
      onChangeRows={handleFeeComponentsChange}
      onBlurRowField={handleBlurFeeRowField}
      onSaveSplitBatch={!isProposalMode ? handleSaveSplitBatch : null}
      queuedBatch={queuedBatch}
      onLoadQueuedBatch={handleLoadQueuedBatch}
      onDismissQueuedBatch={() => {
        if (offeringIdForQueue) clearFeeFollowupQueue(username, offeringIdForQueue);
        setDismissedQueue(true);
      }}
    />
  );

  const feeFields = <div className="space-y-4">
    {toggle(includeCampusFee, setIncludeCampusFee, 'Add fees for this course', checked => {
      if (!checked) {
        revalidateExistingErrors(buildWizardState({ includeCampusFee: false }));
      }
    })}
    {includeCampusFee && <>
      {feeScheduleApplicability(true)}
      {feeBreakdownBlock}
    </>}
  </div>;

  const route = !record && (college || workflow === 'course');
  const activeSlugField = isProposalMode && !hasRoute ? optionalSlugField : slugField;
  const subjectLabel = college
    ? (values.campus?.display_name || displayNames[keys.current.campus] || 'College draft')
    : workflow === 'course'
      ? (values.course?.title || 'Course draft')
      : standaloneOffering
        ? (displayNames[values.offering?.course_id] || 'Course offering')
        : fee
          ? (displayNames[values.fee_schedule?.offering_id] || 'Fee schedule')
          : (record ? rowLabel(record, displayNames) : label(kind));

  const heading = isProposalMode
    ? [mode === 'draft_edit' ? `Edit draft · ${subjectLabel}` : `Revise proposal · ${subjectLabel}`,
      mode === 'draft_edit'
        ? 'Update fields across steps and save changes to this draft.'
        : 'Revise this returned proposal and save a new review revision.']
    : record
      ? [(workflow === 'withdraw' ? 'Withdraw ' : 'Update ') + rowLabel(record, displayNames),
        'Save the change against the version shown here. Independent review and publication are required.']
      : WORKFLOWS[workflow];

  const entry = (name, content) => ({ name, content });

  const offeringSummary = useMemo(() => {
    if (!college || !includeOffering) return null;
    return summarizeOfferingSection({
      slots: ['offering', ...extras],
      values,
      displayNames,
      referenceLabels: record?.reference_labels || hydrated?.names,
      fieldErrors,
      includeCampusFee,
      feeComponents,
      currency: values.fee_schedule?.currency || 'INR',
      dependencies,
    });
  }, [
    college, includeOffering, extras, values, displayNames,
    record?.reference_labels, hydrated?.names, fieldErrors,
    includeCampusFee, feeComponents, dependencies,
  ]);

  const toggleOfferingCard = (slot) => {
    setExpandedOfferings(prev => {
      const next = new Set(prev);
      if (next.has(slot)) next.delete(slot);
      else next.add(slot);
      return next;
    });
  };

  const toggleOfferingAdvanced = (slot) => {
    setExpandedOfferingAdvanced(prev => {
      const next = new Set(prev);
      if (next.has(slot)) next.delete(slot);
      else next.add(slot);
      return next;
    });
  };

  const handleOpenOfferingAdvancedAndFocus = (slot) => {
    const objectKey = keys.current[slot] || slot;
    setExpandedOfferings(prev => new Set(prev).add(slot));
    setExpandedOfferingAdvanced(prev => new Set(prev).add(slot));
    pendingCardNavRef.current = {
      slot,
      objectKey,
      focusField: 'delivery_variant_code',
      highlight: false,
    };
    setCardNavTick(t => t + 1);
  };

  const handleAddCourse = () => {
    const currentSlots = ['offering', ...extras];
    if (currentSlots.length >= courseLimit || includeCampusFee) return;

    // Validate previous / existing offering cards first
    const stepCheck = validateStepState(step, buildWizardState());
    const offeringErrors = Object.fromEntries(
      Object.entries(stepCheck.fieldErrors).filter(([, err]) => currentSlots.includes(err.slot))
    );
    if (Object.keys(offeringErrors).length > 0) {
      const firstErr = Object.values(offeringErrors)[0];
      setFieldErrors(prev => ({ ...prev, ...offeringErrors }));
      setExpandedOfferings(prev => new Set(prev).add(firstErr.slot));
      if (ADVANCED_OFFERING_FIELD_NAMES.includes(firstErr.field)) {
        setExpandedOfferingAdvanced(prev => new Set(prev).add(firstErr.slot));
      }
      const ran = scrollFieldIntoSafeView(firstErr.key);
      if (!ran) {
        pendingFocusKeyRef.current = firstErr.key;
        setCardNavTick(t => t + 1);
      }
      return;
    }

    markDirty();
    clearAllErrors();
    const slot = crypto.randomUUID();
    keys.current[slot] = slot;
    if (!keys.current.offering) keys.current.offering = crypto.randomUUID();
    const { mode_code, offering_status, first_year_id, language_code } = values.offering || {};
    setValues(old => ({
      ...old,
      [slot]: {
        course_id: '',
        mode_code: mode_code || '',
        offering_status: offering_status || 'active',
        first_year_id: first_year_id || '',
        language_code: language_code || '',
        delivery_variant_code: 'main',
        official_title: '',
        duration_months: '',
        last_year_id: '',
      },
    }));
    setExtras(old => [...old, slot]);
    setExpandedOfferings(new Set([slot]));
    setConfirmRemoveSlot(null);
    setLastRemovedOffering(null);
    setHighlightedOfferingKey(slot);
    pendingCardNavRef.current = { slot, objectKey: slot, focusField: 'course_id', highlight: true };
    setCardNavTick(t => t + 1);
  };

  const handleDuplicateCourse = (sourceSlot) => {
    const currentSlots = ['offering', ...extras];
    if (currentSlots.length >= courseLimit || includeCampusFee) return;
    markDirty();
    clearAllErrors();
    const newSlot = crypto.randomUUID();
    keys.current[newSlot] = newSlot;
    if (!keys.current.offering) keys.current.offering = crypto.randomUUID();

    const duplicated = buildDuplicatedOfferingValues(values[sourceSlot]);
    const nextValues = { ...values, [newSlot]: duplicated };
    let nextExtras;
    if (sourceSlot === 'offering') {
      nextExtras = [newSlot, ...extras];
    } else {
      const idx = extras.indexOf(sourceSlot);
      nextExtras = idx >= 0
        ? [...extras.slice(0, idx + 1), newSlot, ...extras.slice(idx + 1)]
        : [...extras, newSlot];
    }

    const nextSlots = ['offering', ...nextExtras];
    const nextExpanded = new Set([newSlot]);
    for (const s of nextSlots) {
      if (s === newSlot) continue;
      const d = nextValues[s] || {};
      if (!d.course_id || !d.mode_code || !d.offering_status) nextExpanded.add(s);
    }

    setValues(nextValues);
    setExtras(nextExtras);
    setExpandedOfferings(nextExpanded);
    setConfirmRemoveSlot(null);
    setLastRemovedOffering(null);
    setHighlightedOfferingKey(newSlot);
    pendingCardNavRef.current = { slot: newSlot, objectKey: newSlot, focusField: 'course_id', highlight: true };
    setCardNavTick(t => t + 1);
  };

  const performRemoveCourse = (slot) => {
    const currentSlots = ['offering', ...extras];
    const index = currentSlots.indexOf(slot);
    if (index < 0) return;

    markDirty();
    setConfirmRemoveSlot(null);
    const objectKey = keys.current[slot] || slot;
    const removedValues = { ...(values[slot] || {}) };
    const removedLocators = objectKey
      ? Object.fromEntries(Object.entries(locators).filter(([k]) => k.startsWith(`${objectKey}/`)))
      : {};
    const removedLabel = formatOfferingCourseName(
      removedValues,
      displayNames,
      record?.reference_labels || hydrated?.names
    );
    const wasExpanded = expandedOfferings.has(slot);
    const wasAdvExpanded = expandedOfferingAdvanced.has(slot);

    const pruneFieldErrors = (removedSlot) => {
      setFieldErrors(prev => {
        if (!Object.keys(prev).length) return prev;
        const copy = { ...prev };
        for (const [k, errObj] of Object.entries(copy)) {
          if (errObj.slot === removedSlot) delete copy[k];
        }
        return copy;
      });
    };

    if (currentSlots.length === 1) {
      setIncludeOffering(false);
      setIncludeCampusFee(false);
      setExpandedOfferings(new Set());
      setExpandedOfferingAdvanced(new Set());
      pruneFieldErrors(slot);
      revalidateExistingErrors(buildWizardState({ includeOffering: false, includeCampusFee: false }));
      setLastRemovedOffering({
        slot,
        objectKey,
        index,
        values: removedValues,
        locators: removedLocators,
        label: removedLabel,
        wasExpanded,
        wasAdvExpanded,
        wasOnlyOffering: true,
      });
      return;
    }

    if (slot === 'offering') {
      const [promotedSlot, ...remainingExtras] = extras;
      const promotedKey = keys.current[promotedSlot] || promotedSlot;
      keys.current.offering = promotedKey;
      delete keys.current[promotedSlot];

      const nextValues = { ...values, offering: values[promotedSlot] || { delivery_variant_code: 'main' } };
      delete nextValues[promotedSlot];
      setValues(nextValues);
      setExtras(remainingExtras);

      setExpandedOfferings(prev => {
        const next = new Set(prev);
        next.delete('offering');
        if (next.has(promotedSlot)) {
          next.delete(promotedSlot);
          next.add('offering');
        }
        return next;
      });
      setExpandedOfferingAdvanced(prev => {
        const next = new Set(prev);
        next.delete('offering');
        if (next.has(promotedSlot)) {
          next.delete(promotedSlot);
          next.add('offering');
        }
        return next;
      });
      pruneFieldErrors(slot);
      revalidateExistingErrors(buildWizardState({ values: nextValues, extras: remainingExtras }));
    } else {
      const nextExtras = extras.filter(item => item !== slot);
      setExtras(nextExtras);
      setExpandedOfferings(prev => {
        const next = new Set(prev);
        next.delete(slot);
        return next;
      });
      setExpandedOfferingAdvanced(prev => {
        const next = new Set(prev);
        next.delete(slot);
        return next;
      });
      pruneFieldErrors(slot);
      revalidateExistingErrors(buildWizardState({ extras: nextExtras }));
    }

    setLastRemovedOffering({
      slot,
      objectKey,
      index,
      values: removedValues,
      locators: removedLocators,
      label: removedLabel,
      wasExpanded,
      wasAdvExpanded,
      wasOnlyOffering: false,
    });
  };

  const handleRequestRemoveCourse = (slot) => {
    const objectKey = keys.current[slot] || (slot === 'offering' ? null : slot);
    const isSavedDraftRecord = Boolean(objectKey && preservedTargetMeta?.[objectKey]);
    if (isOfferingCardPopulated(values[slot]) || isSavedDraftRecord) {
      setConfirmRemoveSlot(slot);
      return;
    }
    performRemoveCourse(slot);
  };

  const handleUndoRemoveCourse = () => {
    if (!lastRemovedOffering) return;
    const currentSlots = includeOffering ? ['offering', ...extras] : [];
    if (!lastRemovedOffering.wasOnlyOffering && (currentSlots.length >= courseLimit || includeCampusFee)) {
      setSectionErrors(prev => [
        ...prev,
        {
          step,
          sectionTitle: 'Courses & fees',
          message: `Cannot restore ${lastRemovedOffering.label} because this draft is currently at its ${courseLimit}-course limit.`,
        },
      ]);
      return;
    }

    markDirty();
    clearAllErrors();
    const restoredKey = lastRemovedOffering.objectKey || crypto.randomUUID();
    if (Object.keys(lastRemovedOffering.locators || {}).length > 0) {
      setLocators(old => ({ ...old, ...lastRemovedOffering.locators }));
    }

    if (lastRemovedOffering.wasOnlyOffering) {
      keys.current.offering = restoredKey;
      setIncludeOffering(true);
      setValues(old => ({ ...old, offering: lastRemovedOffering.values }));
      setExpandedOfferings(new Set(['offering']));
      if (lastRemovedOffering.wasAdvExpanded) {
        setExpandedOfferingAdvanced(prev => new Set(prev).add('offering'));
      }
      setLastRemovedOffering(null);
      pendingCardNavRef.current = { slot: 'offering', objectKey: restoredKey, focusField: 'course_id', highlight: true };
      setCardNavTick(t => t + 1);
      return;
    }

    if (lastRemovedOffering.index === 0) {
      const demotedSlot = keys.current.offering || crypto.randomUUID();
      keys.current[demotedSlot] = demotedSlot;
      keys.current.offering = restoredKey;
      setValues(old => ({
        ...old,
        [demotedSlot]: old.offering || { delivery_variant_code: 'main' },
        offering: lastRemovedOffering.values,
      }));
      setExtras(old => [demotedSlot, ...old]);
      setExpandedOfferings(prev => {
        const next = new Set(prev);
        if (next.has('offering')) {
          next.delete('offering');
          next.add(demotedSlot);
        }
        next.add('offering');
        return next;
      });
      setLastRemovedOffering(null);
      pendingCardNavRef.current = { slot: 'offering', objectKey: restoredKey, focusField: 'course_id', highlight: true };
      setCardNavTick(t => t + 1);
      return;
    }

    const restoredSlot = lastRemovedOffering.slot;
    keys.current[restoredSlot] = restoredKey;
    const insertAt = Math.min(Math.max(0, lastRemovedOffering.index - 1), extras.length);
    const nextExtras = [...extras.slice(0, insertAt), restoredSlot, ...extras.slice(insertAt)];
    setValues(old => ({ ...old, [restoredSlot]: lastRemovedOffering.values }));
    setExtras(nextExtras);
    setExpandedOfferings(prev => new Set(prev).add(restoredSlot));
    if (lastRemovedOffering.wasAdvExpanded) {
      setExpandedOfferingAdvanced(prev => new Set(prev).add(restoredSlot));
    }
    setLastRemovedOffering(null);
    pendingCardNavRef.current = { slot: restoredSlot, objectKey: restoredKey, focusField: 'course_id', highlight: true };
    setCardNavTick(t => t + 1);
  };

  const collegeTargetGuidance = useMemo(() => {
    if (!college) return null;
    const feePlan = includeOffering && includeCampusFee
      ? calculateFeeTargetPlan({
          rows: feeComponents,
          scheduleInputs: values.fee_schedule,
          existingSchedules,
          existingScheduleId,
          nonFeeTargetCount: 0,
          maxTargets: 5,
        })
      : { newScheduleCount: 0, componentCount: 0 };
    return explainCollegeTargetGuidance({
      existingOrg,
      includeAffiliation,
      hasSlug: Boolean(values.campus?.slug || !isProposalMode),
      includeOffering,
      offeringCount: includeOffering ? 1 + extras.length : 0,
      includeCampusFee: includeOffering && includeCampusFee,
      feeItemCount: feePlan.componentCount,
      scheduleCount: feePlan.newScheduleCount,
    });
  }, [college, existingOrg, includeAffiliation, values.campus?.slug, isProposalMode, includeOffering, extras.length, includeCampusFee, feeComponents, values.fee_schedule, existingSchedules, existingScheduleId]);

  const linkedPublishedCoursesSummary = useMemo(() => {
    const items = [];
    if (college && includeOffering) {
      for (const slot of ['offering', ...extras]) {
        const cId = values[slot]?.course_id;
        if (cId) {
          items.push({
            key: slot + ':' + cId,
            title: displayNames[cId] || 'Selected course',
            subtitle: values[slot]?.mode_code ? label(values[slot].mode_code) : '',
          });
        }
      }
    } else if (standaloneOffering && values.offering?.course_id) {
      items.push({
        key: values.offering.course_id,
        title: displayNames[values.offering.course_id] || 'Selected course',
        subtitle: values.offering?.mode_code ? label(values.offering.mode_code) : '',
      });
    }
    return items;
  }, [college, standaloneOffering, includeOffering, extras, values, displayNames]);

  const collegeReadyForSummary = Boolean(
    (existingOrg ? values.campus?.organization_id : (values.organization?.legal_name && values.organization?.display_name))
    && values.campus?.display_name
    && values.campus?.state_id
  );

  const campusCoreStep1Fields = FIELDS.campus.filter(f =>
    (f.name === 'campus_code' && fieldErrors['campus.campus_code']) ||
    ['display_name', 'ownership_type', 'country_id', 'state_id', 'district_id', 'city_id', 'address_line1', 'address_line2', 'postal_code', 'maps_url'].includes(f.name)
  );
  const campusHiddenFields = ['campus_code', 'latitude', 'longitude', 'campus_image', 'youtube_url'];
  const campusMedia = <fieldset className="space-y-3 border-t border-[var(--cms-border)] pt-4">
    <legend className="font-semibold pr-3">Campus media</legend>
    <p className="text-xs text-[var(--cms-text-secondary)]">Optional. Use a photo you have permission to publish on the college page.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid gap-2 text-sm">
        <label className="grid gap-2 font-medium">Campus photo
          <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy}
            className="text-xs file:mr-3 file:rounded-full file:border file:border-[var(--cms-border)] file:px-3 file:py-2 file:cursor-pointer"
            onChange={async event => {
              const file = event.target.files?.[0];
              if (!file) return;
              event.target.value = '';
              setBusy(true);
              setPhotoStatus('Uploading photo…');
              try {
                const data = new FormData();
                data.append('file', file, 'campus.' + (file.type.split('/')[1] || 'jpg'));
                data.append('title', (values.campus?.display_name || 'Campus photo').slice(0, 180));
                data.append('folder', 'Campuses');
                const asset = await studioApi.uploadAsset(data);
                if (!asset.url?.startsWith('/v2-media/cms/assets/')) throw new Error('No campus photo returned.');
                setValues(old => ({ ...old, campus: { ...old.campus, campus_image: asset.url } }));
                markDirty();
                setPhotoStatus('');
              } catch (error) {
                setPhotoStatus(error.message || 'Upload failed. Try another photo.');
              } finally {
                setBusy(false);
              }
            }} />
        </label>
        {photoStatus && <span role="status">{photoStatus}</span>}
        {values.campus?.campus_image && <div className="flex items-center gap-3">
          <img className="w-32 aspect-video rounded-lg object-cover" src={values.campus.campus_image} alt="Campus preview" />
          <button type="button" disabled={busy} className="underline" onClick={() => change('campus', 'campus_image', '')}>Remove photo</button>
        </div>}
      </div>
      <div className="[&>div]:sm:grid-cols-1">{group('campus', FIELDS.campus.filter(f => f.name === 'youtube_url'))}</div>
    </div>
  </fieldset>;

  const affiliationCoreFields = FIELDS.affiliation.filter(f => !['campus_id', 'affiliation_code'].includes(f.name));
  const affiliationAdvancedFields = FIELDS.affiliation.filter(f => f.name === 'affiliation_code');
  const hasAffiliationAdvancedError = Boolean(fieldErrors['affiliation.affiliation_code']);

  const standaloneOfferingCoreFields = FIELDS.offering.filter(f => !ADVANCED_OFFERING_FIELD_NAMES.includes(f.name));
  const standaloneOfferingAdvancedFields = FIELDS.offering.filter(f => ADVANCED_OFFERING_FIELD_NAMES.includes(f.name));
  const hasStandaloneOfferingAdvancedError = ADVANCED_OFFERING_FIELD_NAMES.some(n => Boolean(fieldErrors[`offering.${n}`]));

  const steps = college ? [
    entry('Institution', <div className="space-y-4">
      <p className="text-xs text-[var(--cms-text-secondary)]">{DOMAIN_HELP_TEXT.institutionVsCampus}</p>
      {toggle(existingOrg, setExistingOrg, 'Use an existing institution', checked => {
        revalidateExistingErrors(buildWizardState({ existingOrg: checked }));
      })}
      {existingOrg ? group('campus', FIELDS.campus.slice(0, 1)) : group('organization')}
      <p className="text-xs text-[var(--cms-text-secondary)]">Adding another campus? Select its existing institution above to avoid duplicates.</p>
    </div>),
    entry('Campus', <div className="space-y-4">
      <p className="text-xs text-[var(--cms-text-secondary)]">Enter the campus name and location details as listed in the college brochure.</p>
      {group('campus', campusCoreStep1Fields)}
      {campusMedia}
      <div className="border-t border-[var(--cms-border)] pt-4">
        {toggle(includeAffiliation, setIncludeAffiliation, 'Record an affiliation for this campus', checked => {
          revalidateExistingErrors(buildWizardState({ includeAffiliation: checked }));
        })}
      </div>
      {includeAffiliation && (
        <div className="space-y-3">
          {group('affiliation', affiliationCoreFields)}
          <AdvancedSettingsPanel
            title="Advanced settings (affiliation code)"
            summary={values.affiliation?.affiliation_code ? `Code: ${values.affiliation.affiliation_code}` : 'Optional'}
            open={affiliationAdvancedOpen}
            hasError={hasAffiliationAdvancedError}
            onToggle={() => setAffiliationAdvancedOpen(open => !open)}
          >
            {group('affiliation', affiliationAdvancedFields)}
          </AdvancedSettingsPanel>
        </div>
      )}
    </div>),
    entry('Contact & URL', <div className="space-y-3">
      {group('campus', [...FIELDS.campus.slice(13, 17), activeSlugField])}
      {values.campus?.slug && (
        <p className="break-all text-sm text-[var(--cms-text-secondary)]">
          Public page URL: <span className="font-medium text-[var(--cms-text-primary)]">/colleges/{values.campus.slug}</span>
        </p>
      )}
    </div>),
    entry('Courses & fees', <div className="space-y-4">
      <p className="text-xs text-[var(--cms-text-secondary)]">{DOMAIN_HELP_TEXT.courseVsOffering}</p>
      {collegeTargetGuidance && (
        <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3 text-xs text-[var(--cms-text-secondary)] space-y-1">
          <p className="font-semibold text-[var(--cms-text-primary)]">What fits in this college submission</p>
          <p>{collegeTargetGuidance.capacitySummary}</p>
          {collegeTargetGuidance.actionHint && <p>{collegeTargetGuidance.actionHint}</p>}
        </div>
      )}
      {depNotice && (
        <div role="status" className="rounded-lg border border-[var(--cms-action-green)]/40 bg-[var(--cms-active-surface)] px-3 py-2 text-xs font-medium text-[var(--cms-active-text)]">
          {depNotice}
        </div>
      )}
      {lastRemovedOffering && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cms-border-strong)] bg-[var(--cms-surface-subtle)] px-3 py-2 text-xs text-[var(--cms-text-primary)]"
        >
          <span>Removed <strong>{lastRemovedOffering.label}</strong> from this draft.</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={button + ' !px-2.5 !py-1 !text-xs'}
              onClick={handleUndoRemoveCourse}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              className="text-xs underline text-[var(--cms-text-muted)] cursor-pointer"
              onClick={() => setLastRemovedOffering(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      {toggle(includeOffering, setIncludeOffering, 'Add courses offered at this campus', checked => {
        if (checked) {
          if (!keys.current.offering) keys.current.offering = crypto.randomUUID();
          const slots = ['offering', ...extras];
          const firstInc = slots.find(s => {
            const d = values[s] || {};
            return !d.course_id || !d.mode_code || !String(d.delivery_variant_code || '').trim() || !d.offering_status;
          });
          setExpandedOfferings(firstInc ? new Set([firstInc]) : new Set(['offering']));
        } else {
          setConfirmRemoveSlot(null);
          revalidateExistingErrors(buildWizardState({ includeOffering: false }));
        }
      })}
      {includeOffering && offeringSummary && <>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--cms-text-primary)]">
              {offeringSummary.summaryText}
            </span>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-medium cms-tabular ${
              offeringSummary.totalCount > courseLimit
                ? 'border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] text-[var(--cms-error-text)]'
                : 'border-[var(--cms-border)] bg-[var(--cms-surface)] text-[var(--cms-text-secondary)]'
            }`}
          >
            {offeringSummary.totalCount > courseLimit
              ? `Over capacity: ${offeringSummary.totalCount} of ${courseLimit} courses allowed`
              : includeCampusFee
                ? `${offeringSummary.totalCount} of ${courseLimit} courses · Fee schedule attached`
                : `${offeringSummary.totalCount} of ${courseLimit} courses · ${Math.max(0, courseLimit - offeringSummary.totalCount)} slot${courseLimit - offeringSummary.totalCount === 1 ? '' : 's'} remaining`}
          </span>
        </div>

        <div className="space-y-3">
          {offeringSummary.cards.map((cardStatus, idx) => {
            const slot = cardStatus.slot;
            const objectKey = keys.current[slot] || slot;
            const canAddOrDup = offeringSummary.totalCount < courseLimit && !includeCampusFee;
            const dupDisabledReason = includeCampusFee
              ? 'Uncheck fees below to add another course to this draft.'
              : `This college submission already uses all ${courseLimit} available course slot${courseLimit === 1 ? '' : 's'}.`;

            return (
              <CourseOfferingCard
                key={objectKey}
                slot={slot}
                objectKey={objectKey}
                index={idx}
                values={values[slot] || {}}
                status={cardStatus}
                isExpanded={expandedOfferings.has(slot)}
                isAdvancedOpen={expandedOfferingAdvanced.has(slot)}
                isHighlighted={highlightedOfferingKey === objectKey || highlightedOfferingKey === slot}
                confirmingRemove={confirmRemoveSlot === slot}
                canDuplicate={canAddOrDup}
                duplicateDisabledReason={dupDisabledReason}
                canRemove={true}
                onToggleExpand={() => toggleOfferingCard(slot)}
                onToggleAdvanced={() => toggleOfferingAdvanced(slot)}
                onOpenAdvancedAndFocus={() => handleOpenOfferingAdvancedAndFocus(slot)}
                onDuplicate={() => handleDuplicateCourse(slot)}
                onRequestRemove={() => handleRequestRemoveCourse(slot)}
                onConfirmRemove={() => performRemoveCourse(slot)}
                onCancelRemove={() => setConfirmRemoveSlot(null)}
                renderFields={fieldList => group(slot, fieldList, ['campus_id'])}
              />
            );
          })}
        </div>

        {extras.length + 1 > courseLimit && (
          <p role="alert" className="rounded-lg border border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] px-3 py-2 text-sm font-medium text-[var(--cms-error-text)]">
            {extras.length + 1} courses are prepared, which exceeds the {courseLimit}-course capacity for this submission. Remove extra courses to fit the course limit — existing course details are preserved until you choose.
          </p>
        )}

        {extras.length + 1 < courseLimit && !includeCampusFee && (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={button} onClick={handleAddCourse}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>+ Add another course</span>
            </button>
            <span className="text-xs text-[var(--cms-text-muted)]">
              {courseLimit - (extras.length + 1)} more course{courseLimit - (extras.length + 1) === 1 ? '' : 's'} can fit in this draft.
            </span>
          </div>
        )}

        {canIncludeCampusFee || includeCampusFee ? feeFields : null}
        {!canIncludeCampusFee && (
          <p className="rounded-lg bg-[var(--cms-surface-subtle)] p-3 text-sm text-[var(--cms-text-secondary)]">
            This draft can include {courseLimit} {courseLimit === 1 ? 'course' : 'courses'}. After publication, choose Quick Add → Add fee schedule for each course.
            {includeCampusFee && ' Uncheck fees to continue without them.'}
          </p>
        )}
      </>}
      <DependencySummary
        username={username}
        collegeLabel={values.campus?.display_name || 'College details'}
        collegeStatus={proposal?.status}
        collegeProposalId={proposal?.id || null}
        collegeReady={collegeReadyForSummary}
        linkedPublishedCourses={linkedPublishedCoursesSummary}
        dependencies={dependencies}
        canEdit={true}
        canResumeInCurrentForm={!isProposalMode || ['DRAFT', 'CHANGES_REQUESTED'].includes(proposal?.status)}
        refreshing={refreshingDeps}
        refreshError={refreshDepError}
        storageUnavailable={depStorageUnavailable}
        onRefreshAvailability={handleRefreshAvailability}
        onResumeDependency={handleResumeDependency}
        onUpdateDependencyPrep={handleUpdateDependencyPrep}
        onRemoveDependency={handleRemoveDependency}
        onOpenCreateCourse={q => setCourseDrawerState({ open: true, initialTitle: q || '', sourceSlot: null })}
      />
      <p className="text-sm">Missing a course?{' '}
        <button
          type="button"
          className="underline font-medium cursor-pointer"
          onClick={() => setCourseDrawerState({ open: true, initialTitle: '', sourceSlot: null })}
        >
          Create missing course here
        </button>{' '}
        or{' '}
        <Link className="underline" href={workflowUrl('course', { from_college: depScopeId })} target="_blank" rel="noopener">
          open Add Course in a new tab
        </Link>.
      </p>
    </div>),
  ] : standaloneOffering ? [
    entry('Campus & course', <div className="space-y-4">
      <p className="text-xs text-[var(--cms-text-secondary)]">{DOMAIN_HELP_TEXT.courseVsOffering}</p>
      {depNotice && (
        <div role="status" className="rounded-lg border border-[var(--cms-action-green)]/40 bg-[var(--cms-active-surface)] px-3 py-2 text-xs font-medium text-[var(--cms-active-text)]">
          {depNotice}
        </div>
      )}
      {group('offering', standaloneOfferingCoreFields)}
      <AdvancedSettingsPanel
        title="Advanced settings (delivery variant, custom title & end year)"
        summary={values.offering?.delivery_variant_code && values.offering.delivery_variant_code !== 'main'
          ? values.offering.delivery_variant_code
          : 'Standard offering'}
        open={offeringAdvancedOpen}
        hasError={hasStandaloneOfferingAdvancedError}
        onToggle={() => setOfferingAdvancedOpen(open => !open)}
      >
        {group('offering', standaloneOfferingAdvancedFields)}
      </AdvancedSettingsPanel>
      <DependencySummary
        username={username}
        collegeLabel={displayNames[values.offering?.campus_id] || 'Selected campus'}
        collegeReady={Boolean(values.offering?.campus_id)}
        linkedPublishedCourses={linkedPublishedCoursesSummary}
        dependencies={dependencies}
        canEdit={true}
        canResumeInCurrentForm={true}
        refreshing={refreshingDeps}
        refreshError={refreshDepError}
        storageUnavailable={depStorageUnavailable}
        onRefreshAvailability={handleRefreshAvailability}
        onResumeDependency={handleResumeDependency}
        onUpdateDependencyPrep={handleUpdateDependencyPrep}
        onRemoveDependency={handleRemoveDependency}
        onOpenCreateCourse={q => setCourseDrawerState({ open: true, initialTitle: q || '', sourceSlot: 'offering' })}
      />
    </div>),
    entry('Fees', feeFields),
  ] : fee ? [
    entry('Course & intake', existingScheduleId ? (
      <div className="space-y-3 rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-4 text-sm">
        <p className="font-semibold text-[var(--cms-text-primary)]">Adding fee items to existing fee schedule</p>
        <p className="text-xs text-[var(--cms-text-secondary)]">
          Schedule settings are inherited so new fee items share the same admission category, academic year, and year of study.
        </p>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div><dt className="text-xs text-[var(--cms-text-secondary)]">Course at this campus</dt><dd className="font-medium">{displayNames[values.fee_schedule?.offering_id] || 'Selected course at this campus'}</dd></div>
          <div><dt className="text-xs text-[var(--cms-text-secondary)]">Academic year</dt><dd className="font-medium">{displayNames[values.fee_schedule?.academic_year_id] || 'Inherited from schedule'}</dd></div>
          <div><dt className="text-xs text-[var(--cms-text-secondary)]">Admission category</dt><dd className="font-medium">{displayNames[values.fee_schedule?.fee_audience_id] || 'Inherited from schedule'}</dd></div>
          <div><dt className="text-xs text-[var(--cms-text-secondary)]">Currency</dt><dd className="font-medium">{(values.fee_schedule?.currency || 'INR').toUpperCase()}</dd></div>
        </dl>
      </div>
    ) : feeScheduleApplicability(false)),
    entry('Charges', <div className="space-y-4">
      {feeBreakdownBlock}
    </div>),
  ] : [
    entry(workflow === 'withdraw' ? 'Confirm record' : 'Record details', workflow === 'withdraw'
      ? <p>Withdrawal is reviewed as a new catalog proposal. Existing publication safeguards apply.</p>
      : <div className="space-y-4">
          {workflow === 'course' && (
            <p className="text-xs text-[var(--cms-text-secondary)]">{DOMAIN_HELP_TEXT.courseVsOffering}</p>
          )}
          {kind === 'campus' ? (
            <>
              {group(kind, FIELDS.campus.filter(f => !campusHiddenFields.includes(f.name)))}
              {campusMedia}
            </>
          ) : kind === 'offering' ? (
            <>
              {group(kind, standaloneOfferingCoreFields)}
              <AdvancedSettingsPanel
                title="Advanced settings (delivery variant, custom title & end year)"
                summary={values[kind]?.delivery_variant_code && values[kind].delivery_variant_code !== 'main'
                  ? values[kind].delivery_variant_code
                  : 'Standard offering'}
                open={offeringAdvancedOpen}
                hasError={ADVANCED_OFFERING_FIELD_NAMES.some(n => Boolean(fieldErrors[`${kind}.${n}`]))}
                onToggle={() => setOfferingAdvancedOpen(open => !open)}
              >
                {group(kind, standaloneOfferingAdvancedFields)}
              </AdvancedSettingsPanel>
            </>
          ) : (
            group(kind, [...(workflow === 'course' ? [streamField] : []), ...FIELDS[kind], ...(route ? [activeSlugField] : [])])
          )}
          {route && values[kind]?.slug && (
            <p className="break-all text-sm text-[var(--cms-text-secondary)]">
              Public page URL: <span className="font-medium text-[var(--cms-text-primary)]">/courses/{values[kind].slug}</span>
            </p>
          )}
        </div>),
  ];

  async function buildCurrentPayload() {
    const { targets: assembledTargets } = await assembleWithEvidence({
      workflow,
      kind,
      record,
      existingOrg,
      includeAffiliation,
      includeOffering,
      includeCampusFee,
      includeSecondBasis,
      values,
      extras,
      keys,
      time: time.current,
      preservedTargetMeta,
      feeComponents,
      existingSchedules,
      existingScheduleId,
    }, locators, baselineClaims, baselineFieldsByKey);
    return {
      assembledTargets,
      payload: { ...preservedPayloadMeta, targets: assembledTargets },
    };
  }

  function editSection(section, objectKey = null, recordArg = null) {
    if (section === 'sources') {
      setReviewReturnContext({
        fromStep: steps.length - 1,
        section,
        objectKey,
        label: 'Supporting documents',
      });
      clearAllErrors();
      setStep(final - 1);
      return;
    }

    const index = college
      ? ({ organization: 0, campus: 1, affiliation: 1, public_route: 2, offering: 3, fee_schedule: 3, fee_component: 3 }[section] ?? 0)
      : Number((fee && section === 'fee_component') || (standaloneOffering && section.startsWith('fee_')));

    const originLabel = recordArg?.kind === 'offering'
      ? formatOfferingReviewHeading(recordArg, displayNames)
      : recordLabel(section);

    setReviewReturnContext({
      fromStep: steps.length - 1,
      section,
      objectKey,
      label: originLabel,
    });
    clearAllErrors();

    if (college && section === 'offering') {
      const currentSlots = includeOffering ? ['offering', ...extras] : [];
      const targetSlot = findSlotByObjectKey(objectKey, currentSlots, keys.current) || 'offering';
      const resolvedKey = keys.current[targetSlot] || targetSlot;

      const nextExpanded = new Set([targetSlot]);
      for (const s of currentSlots) {
        if (s === targetSlot) continue;
        const d = values[s] || {};
        if (!d.course_id || !d.mode_code || !String(d.delivery_variant_code || '').trim() || !d.offering_status) {
          nextExpanded.add(s);
        }
      }
      setExpandedOfferings(nextExpanded);
      setHighlightedOfferingKey(resolvedKey);
      pendingCardNavRef.current = {
        slot: targetSlot,
        objectKey: resolvedKey,
        focusField: 'course_id',
        highlight: true,
      };
      setCardNavTick(t => t + 1);
    } else if (standaloneOffering && section === 'offering') {
      pendingFocusKeyRef.current = makeFieldKey('offering', 'course_id');
    }

    setStep(index);
  }

  steps.push(entry('Sources', <EvidenceFields
    names={displayNames}
    targets={targets}
    locators={locators}
    expanded={evidenceExpanded}
    onExpandedChange={setEvidenceExpanded}
    change={patch => {
      markDirty();
      setLocators(old => ({ ...old, ...patch }));
    }}
  />));

  const final = steps.length;
  const reviewPayloadTargets = applyEvidence(targets, locators, baselineClaims, baselineFieldsByKey);
  const titleError = fieldErrors['review.title']?.message;
  const titleId = makeFieldDomId(reviewFormId, 'review', 'title');

  steps.push(entry('Review and save', <div className="space-y-5">
    <div className="grid gap-4 md:grid-cols-2">
      <div data-field-wrapper="true" className="cms-field-scroll-target grid gap-1 text-sm font-medium">
        <label htmlFor={titleId}>Proposal title *</label>
        <input
          id={titleId}
          data-field-key="review.title"
          className={input + (titleError ? ' cms-input-error' : '')}
          required
          aria-required="true"
          aria-invalid={titleError ? 'true' : undefined}
          aria-describedby={titleError ? `${titleId}-error` : undefined}
          maxLength={255}
          placeholder={heading[0]}
          value={title}
          onChange={event => {
            markDirty();
            const val = event.target.value;
            setTitle(val);
            if (fieldErrors['review.title'] && val.trim()) {
              setFieldErrors(prev => {
                const copy = { ...prev };
                delete copy['review.title'];
                return copy;
              });
            }
          }}
        />
        {titleError && (
          <p id={`${titleId}-error`} className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{titleError}</span>
          </p>
        )}
      </div>
      <label className="grid gap-1 text-sm font-medium">Change note
        <textarea className={input} maxLength={5000} value={note}
          onChange={event => { markDirty(); setNote(event.target.value); }} />
      </label>
    </div>
    <p className="text-sm text-[var(--cms-text-secondary)]">
      {isProposalMode
        ? (mode === 'draft_edit'
          ? `Saving updates this existing draft in place without creating a duplicate proposal. ${DOMAIN_HELP_TEXT.saveSubmitPublish}`
          : `Saving creates a new draft revision linked to this returned proposal. ${DOMAIN_HELP_TEXT.saveSubmitPublish}`)
        : DOMAIN_HELP_TEXT.saveSubmitPublish}
    </p>
    <ReviewChanges names={displayNames} edit={editSection} targets={reviewPayloadTargets} base={record?.fields} currency={values.fee_schedule?.currency} />
    {college && <p className="text-sm">After this campus is published, its record page links to additional course offerings, affiliations and fee proposals.</p>}
  </div>));

  function focusErrorTarget(errItem) {
    if (!errItem) return;
    if (college && errItem.slot && (errItem.slot === 'offering' || extras.includes(errItem.slot))) {
      setExpandedOfferings(prev => new Set(prev).add(errItem.slot));
      if (ADVANCED_OFFERING_FIELD_NAMES.includes(errItem.field)) {
        setExpandedOfferingAdvanced(prev => new Set(prev).add(errItem.slot));
      }
    }

    if (errItem.slot === 'affiliation' && errItem.field === 'affiliation_code') {
      setAffiliationAdvancedOpen(true);
    }
    if (errItem.slot === 'offering' && !college && ADVANCED_OFFERING_FIELD_NAMES.includes(errItem.field)) {
      setOfferingAdvancedOpen(true);
    }
    if (errItem.slot === 'fee_schedule' && feeAdvancedNames.includes(errItem.field)) {
      setScheduleAdvancedOpen(true);
    }
    if (errItem.step != null && errItem.step !== step) {
      pendingFocusKeyRef.current = errItem.key || null;
      setStep(errItem.step);
    } else if (errItem.key) {
      const ran = scrollFieldIntoSafeView(errItem.key);
      if (!ran) {
        pendingFocusKeyRef.current = errItem.key;
        setCardNavTick(t => t + 1);
      }
    }
  }

  function applyValidationFailure(result) {
    setFieldErrors(result.fieldErrors);
    setSectionErrors(result.sectionErrors);
    setActiveErrorIndex(0);
    setBannerError(null);
    const first = result.orderedErrors[0] || result.sectionErrors[0];
    if (first) {
      focusErrorTarget(first);
    }
  }

  function handleNavigateError(index, allItems) {
    const item = allItems[index];
    if (!item) return;
    setActiveErrorIndex(index);
    focusErrorTarget(item);
  }

  async function handleReturnToReview() {
    if (busy) return;
    const check = validateAllWizardSteps(
      buildWizardState({ title: title || 'Draft' }),
      { throughStep: final - 2 },
    );
    if (!check.valid) {
      applyValidationFailure(check);
      return;
    }
    clearAllErrors();
    setBusy(true);
    try {
      const { assembledTargets } = await buildCurrentPayload();
      targetsStaleRef.current = false;
      setTargets(assembledTargets);
      if (subjectLabel && !title) setTitle((heading[0] + ' — ' + subjectLabel).slice(0, 255));
      setReviewReturnContext(null);
      setMaxStep(old => Math.max(old, final));
      setStep(final);
    } catch (failure) {
      const mapped = mapBackendError(failure, buildWizardState({ step }));
      const taggedFields = Object.fromEntries(
        Object.entries(mapped.fieldErrors).map(([k, v]) => [k, { ...v, fromBackend: true }])
      );
      setFieldErrors(taggedFields);
      setSectionErrors(mapped.sectionErrors);
      setBannerError(mapped);
      if (mapped.expandEvidence) setEvidenceExpanded(true);
      const firstField = Object.values(taggedFields)[0] || mapped.sectionErrors[0];
      if (firstField) focusErrorTarget(firstField);
    } finally {
      setBusy(false);
    }
  }

  async function goToStep(targetIndex) {
    if (busy || targetIndex === step || targetIndex > maxStep) return;
    if (targetIndex > step) {
      const check = validateAllWizardSteps(buildWizardState({ title: title || 'Draft' }), { throughStep: targetIndex - 1 });
      if (!check.valid) {
        applyValidationFailure(check);
        return;
      }
    }
    clearAllErrors();
    if (targetIndex >= final - 1) {
      setBusy(true);
      try {
        const { assembledTargets } = await buildCurrentPayload();
        targetsStaleRef.current = false;
        setTargets(assembledTargets);
        if (subjectLabel && !title) setTitle((heading[0] + ' — ' + subjectLabel).slice(0, 255));
        if (targetIndex === final) setReviewReturnContext(null);
        setStep(targetIndex);
      } catch (failure) {
        const mapped = mapBackendError(failure, buildWizardState({ step }));
        setBannerError(mapped);
        if (mapped.expandEvidence) setEvidenceExpanded(true);
      } finally {
        setBusy(false);
      }
      return;
    }
    setStep(targetIndex);
  }

  const hasFailedCreateRef = useRef(false);

  async function submitSave() {
    if (submitInFlightRef.current || busy) return;
    const check = validateAllWizardSteps(buildWizardState({
      title: step === final ? title : (title.trim() || subjectLabel || 'Draft'),
    }), { throughStep: step === final ? final : final - 2 });
    if (!check.valid) {
      applyValidationFailure(check);
      return;
    }

    clearAllErrors();
    submitInFlightRef.current = true;
    setBusy(true);
    setSaveStatus('saving');
    try {
      const { payload } = await buildCurrentPayload();
      const effectiveTitle = title.trim() || (subjectLabel ? (heading[0] + ' — ' + subjectLabel).slice(0, 255) : heading[0]);
      if (isProposalMode && onSaveProposal) {
        await onSaveProposal({
          title: effectiveTitle,
          summary_note: note,
          payload,
          payload_hash: proposal?.payload_hash,
        });
        clearProgress();
        setIsDirty(false);
        setSaveStatus('saved');
      } else {
        // Duplicate proposal prevention on retry after an interrupted/network-failed create attempt
        const primaryObjectKey = keys.current.campus || keys.current.course || keys.current.offering || keys.current[kind];
        if (hasFailedCreateRef.current && primaryObjectKey) {
          try {
            const existingRes = await studioApi.catalogV2(catalogQuery({ object_key: primaryObjectKey, limit: 5 }));
            const existing = (existingRes?.results || []).find(item => item?.id && Array.isArray(item?.targets));
            if (existing) {
              if (username && depScopeId) {
                migrateDependencyScope(username, depScopeId, `proposal:${existing.id}`, {
                  collegeTitle: effectiveTitle,
                  proposalId: existing.id,
                  campusKey: keys.current?.campus || null,
                  workflow,
                });
              }
              if (handoffId && username) clearOfferingResumeHandoff(username, handoffId);
              clearProgress();
              setIsDirty(false);
              setSaveStatus('saved');
              router.replace(ROOT + '/' + existing.id);
              return;
            }
          } catch {
            // Proceed to create if recovery lookup fails transiently
          }
        }

        const draft = await studioApi.catalogV2('', {
          operation: 'create',
          guided: true,
          title: effectiveTitle,
          summary_note: note,
          payload,
        });
        hasFailedCreateRef.current = false;
        if (username && depScopeId && draft?.id && dependencies.length > 0) {
          migrateDependencyScope(username, depScopeId, `proposal:${draft.id}`, {
            collegeTitle: effectiveTitle,
            proposalId: draft.id,
            campusKey: keys.current?.campus || null,
            workflow,
          });
        }
        if (workflow === 'course' && fromCollegeScope && username && draft?.id) {
          const courseTarget = (draft.targets || []).find(t => t.kind === 'course');
          const existingCollege = readDependencyScope(username, fromCollegeScope);
          const nextDep = {
            localId: crypto.randomUUID(),
            courseProposalId: draft.id,
            courseObjectKey: courseTarget?.object_key || keys.current.course || null,
            courseTitle: values.course?.title || courseTarget?.label || effectiveTitle,
            lastKnownStatus: draft.status || 'DRAFT',
            reviewNote: '',
            publishedCourseKey: null,
            publishedCourseLabel: null,
            verifiedActive: false,
            linkedToProposal: false,
            preparedOffering: null,
            preparedFees: null,
            updatedAt: new Date().toISOString(),
          };
          const alreadyTracked = existingCollege.dependencies.some(d => d.courseProposalId === draft.id);
          if (!alreadyTracked) {
            writeDependencyScope(username, fromCollegeScope, [...existingCollege.dependencies, nextDep], existingCollege.meta);
          }
        }
        if (handoffId && username) clearOfferingResumeHandoff(username, handoffId);
        clearProgress();
        setIsDirty(false);
        setSaveStatus('saved');
        router.replace(ROOT + '/' + draft.id);
      }
    } catch (failure) {
      hasFailedCreateRef.current = true;
      setSaveStatus('failed');
      const mapped = mapBackendError(failure, buildWizardState({ step }));
      const taggedFields = Object.fromEntries(
        Object.entries(mapped.fieldErrors).map(([k, v]) => [k, { ...v, fromBackend: true }])
      );
      setFieldErrors(taggedFields);
      setSectionErrors(mapped.sectionErrors);
      setBannerError(mapped);
      if (mapped.expandEvidence) setEvidenceExpanded(true);
      const firstField = Object.values(taggedFields)[0] || mapped.sectionErrors[0];
      if (firstField) {
        focusErrorTarget(firstField);
      }
    } finally {
      submitInFlightRef.current = false;
      setBusy(false);
    }
  }

  async function next(event) {
    event.preventDefault();
    const stateForCheck = buildWizardState();
    const stepValidation = validateStepState(step, stateForCheck);
    if (!stepValidation.valid) {
      applyValidationFailure(stepValidation);
      return;
    }

    if (step === final - 1 && targets.length > 0 && !targetsStaleRef.current) {
      const preflight = validateAllWizardSteps(buildWizardState({ title: title || 'Draft' }), { throughStep: final - 2 });
      if (!preflight.valid) {
        applyValidationFailure(preflight);
        return;
      }
      clearAllErrors();
      const nextIdx = step + 1;
      setReviewReturnContext(null);
      setMaxStep(old => Math.max(old, nextIdx));
      setStep(nextIdx);
      return;
    }

    clearAllErrors();
    setBusy(true);
    try {
      if (step === final - 2 || step === final - 1) {
        const preflight = validateAllWizardSteps(buildWizardState({ title: title || 'Draft' }), { throughStep: final - 2 });
        if (!preflight.valid) {
          applyValidationFailure(preflight);
          setBusy(false);
          return;
        }
        const { assembledTargets } = await buildCurrentPayload();
        targetsStaleRef.current = false;
        setTargets(assembledTargets);
        if (subjectLabel && !title) setTitle((heading[0] + ' — ' + subjectLabel).slice(0, 255));
      }
      if (step < final) {
        const nextIdx = step + 1;
        if (nextIdx === final) setReviewReturnContext(null);
        setMaxStep(old => Math.max(old, nextIdx));
        setStep(nextIdx);
      } else {
        await submitSave();
      }
    } catch (failure) {
      const mapped = mapBackendError(failure, buildWizardState({ step }));
      const taggedFields = Object.fromEntries(
        Object.entries(mapped.fieldErrors).map(([k, v]) => [k, { ...v, fromBackend: true }])
      );
      setFieldErrors(taggedFields);
      setSectionErrors(mapped.sectionErrors);
      setBannerError(mapped);
      if (mapped.expandEvidence) setEvidenceExpanded(true);
      const firstField = Object.values(taggedFields)[0] || mapped.sectionErrors[0];
      if (firstField) focusErrorTarget(firstField);
    } finally {
      if (!saved.current) setBusy(false);
    }
  }

  const handleCancel = () => {
    if (isDirty && !window.confirm('Discard unsaved edits in this tab and close the editor?')) return;
    clearProgress();
    onCancel?.();
  };

  const saveButtonLabel = isProposalMode
    ? (busy ? 'Saving…' : mode === 'draft_edit' ? 'Save draft changes' : 'Create revised draft')
    : (busy ? 'Saving…' : 'Save draft');

  const orderedFieldErrors = Object.values(fieldErrors);
  const currentStepSectionErrors = sectionErrors.filter(sec => sec.step === step);

  return <div className="mx-auto max-w-5xl space-y-5">
    {!isProposalMode && (
      <Heading title={heading[0]} description={heading[1]}>
        <Link className={button} href={ROOT} onClick={event => {
          if (isDirty && !window.confirm('Leave this page? Unsaved changes may not be saved to the server.')) {
            event.preventDefault();
          }
        }}>Educational Data</Link>
      </Heading>
    )}

    <nav aria-label="Proposal steps" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cms-text-secondary)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--cms-text-primary)]">
            Step {step + 1} of {steps.length} · {steps[step].name}
          </span>
          {isProposalMode && (
            <span className="rounded-md bg-[var(--cms-surface-subtle)] px-2 py-0.5 font-medium text-[var(--cms-text-primary)]">
              {mode === 'draft_edit' ? 'Editing draft' : 'Revising proposal'} · {subjectLabel}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isProposalMode ? (
            <>
              <SaveStatusPill saveStatus={saveStatus} cacheKey={cacheKey} storageFailed={storageFailed} />
              {isDirty && (
                <button type="button" className="underline cursor-pointer" disabled={busy} onClick={resetToServerProposal}>
                  Discard tab edits
                </button>
              )}
            </>
          ) : (
            cacheKey && <span>{storageFailed ? 'Tab recovery unavailable' : 'Progress saved in this tab'}
              <button type="button" className="ml-3 underline" onClick={() => {
                if (window.confirm('Clear this tab’s unsaved form and start again?')) { clearProgress(); window.location.reload(); }
              }} disabled={busy}>Start over</button></span>
          )}
        </div>
      </div>
      <div className="flex gap-1.5">{steps.map(({ name }, index) =>
        <div key={name} className={'h-1 flex-1 rounded-full ' + (index <= step ? 'bg-[var(--cms-action-green)]' : 'bg-[var(--cms-border)]')} />)}</div>
      <div className="hidden gap-1 lg:flex">
        {steps.map(({ name }, index) => <button className={(index === step ? primary : button) + ' flex-1 !px-2 !text-xs'}
          aria-current={index === step ? 'step' : undefined} type="button" key={name} disabled={index > maxStep || busy}
          onClick={() => goToStep(index)}>{index < step && '✓ '}{name}</button>)}
      </div>
      <select aria-label="Go to step" className={input + ' lg:hidden'} value={step} disabled={busy}
        onChange={event => goToStep(Number(event.target.value))}>
        {steps.map(({ name }, index) => <option key={name} value={index} disabled={index > maxStep}>{index + 1}. {name}</option>)}
      </select>
    </nav>

    <form key={step} noValidate className={panel + ' space-y-4'} onSubmit={next}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 ref={focus} tabIndex={-1} className="scroll-mt-24 text-lg font-semibold outline-none">{steps[step].name}</h2>
        {reviewReturnContext && step < final && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#C9D8B8] bg-[var(--cms-active-surface)] px-3 py-1.5 text-xs text-[var(--cms-active-text)]">
            <span>
              Editing from review{reviewReturnContext.label ? `: ${reviewReturnContext.label}` : ''}
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              disabled={busy}
              onClick={handleReturnToReview}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to review</span>
            </button>
          </div>
        )}
      </div>
      {currentStepSectionErrors.length > 0 && (
        <div role="alert" className="space-y-1 rounded-lg border border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] p-3 text-sm text-[var(--cms-error-text)]">
          {currentStepSectionErrors.map((sec, i) => (
            <p key={i} className="flex items-start gap-2 font-medium">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{sec.message}</span>
            </p>
          ))}
        </div>
      )}
      {steps[step].content}

      <div data-sticky-actions="true" className="sticky bottom-0 z-10 border-t border-[var(--cms-border)] bg-[var(--cms-surface)] pt-2 pb-3">
        <ValidationSummaryBar
          orderedFieldErrors={orderedFieldErrors}
          sectionErrors={sectionErrors}
          bannerError={bannerError}
          summaryOpen={summaryOpen}
          onToggleSummary={() => setSummaryOpen(open => !open)}
          activeErrorIndex={activeErrorIndex}
          onNavigateError={handleNavigateError}
          onRetryNetwork={submitSave}
          onReloadLatest={onReloadLatest}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {step > 0 && <button type="button" className={button} disabled={busy} onClick={() => goToStep(step - 1)}>Back</button>}
            {isProposalMode && onCancel && (
              <button type="button" className={button} disabled={busy} onClick={handleCancel}>Cancel</button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {reviewReturnContext && step < final && (
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={handleReturnToReview}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Return to review</span>
              </button>
            )}
            {isProposalMode && step < final && (
              <button type="button" className={button} disabled={busy || !isDirty} onClick={submitSave}>
                {busy ? 'Saving…' : (mode === 'draft_edit' ? 'Save draft changes' : 'Create revised draft')}
              </button>
            )}
            <button type="submit" className={primary} disabled={busy}>
              {step === final ? saveButtonLabel : step === final - 1 ? 'Review draft' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </form>
    <CreateCourseDrawer
      open={courseDrawerState.open}
      initialTitle={courseDrawerState.initialTitle}
      collegeScopeId={depScopeId || ''}
      onClose={() => setCourseDrawerState({ open: false, initialTitle: '', sourceSlot: null })}
      onCreated={handleCreatedCourseDraft}
      onSelectExistingPublished={row => {
        const targetSlot = courseDrawerState.sourceSlot || 'offering';
        if (workflow === 'college' && !includeOffering) setIncludeOffering(true);
        remember(row.public_key, rowLabel(row));
        change(targetSlot, 'course_id', row.public_key);
      }}
      onTrackExistingProposal={prop => handleTrackPendingCourse(courseDrawerState.sourceSlot, prop)}
    />
  </div>;
}

function FallbackProposalEditor({ proposal, hydrated, cacheKey, onSaveProposal, onCancel, onReloadLatest }) {
  const mode = hydrated.mode;
  const resume = useMemo(() => readProgress(cacheKey), [cacheKey]);
  const [storageFailed, setStorageFailed] = useState(false);
  const [title, setTitle] = useState(resume?.title ?? hydrated.title);
  const [note, setNote] = useState(resume?.note ?? hydrated.note);
  const [targets, setTargets] = useState(resume?.targets ?? proposal.payload.targets);
  const [locators, setLocators] = useState(resume?.locators ?? hydrated.locators);
  const [names, setNames] = useState(resume?.names ?? hydrated.names);
  const [isDirty, setIsDirty] = useState(Boolean(resume?.dirty));
  const [saveStatus, setSaveStatus] = useState(resume?.dirty ? 'dirty' : 'saved');
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [sectionErrors, setSectionErrors] = useState([]);
  const [bannerError, setBannerError] = useState(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [activeErrorIndex, setActiveErrorIndex] = useState(0);
  const [evidenceExpanded, setEvidenceExpanded] = useState(false);
  const saved = useRef(false);
  const titleFormId = useId();

  const remember = useCallback((id, name) => {
    setNames(old => old[id] === name ? old : { ...old, [id]: name });
  }, []);

  useEffect(() => {
    if (!cacheKey || saved.current || !isDirty) return;
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({
        title, note, targets, locators, names, dirty: isDirty,
      }));
    } catch {
      setStorageFailed(true);
    }
  }, [cacheKey, isDirty, title, note, targets, locators, names]);

  useEffect(() => {
    if (!isDirty || busy || saved.current) return;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty, busy]);

  function clearProgress() {
    saved.current = true;
    if (cacheKey) {
      try { sessionStorage.removeItem(cacheKey); } catch { /* ignore */ }
    }
  }

  function markDirty() {
    saved.current = false;
    setIsDirty(true);
    setSaveStatus('dirty');
  }

  const localKeys = useMemo(() => new Set(
    targets.filter(item => item.action === 'create').map(item => item.object_key)
  ), [targets]);

  const displayNames = useMemo(() => buildLocalDisplayNames({
    workflow: 'fallback',
    values: {},
    keys: {},
    names,
    targets,
  }), [names, targets]);

  function validateFallbackTargets(nextTargets = targets, nextTitle = title) {
    const errors = {};
    if (!String(nextTitle || '').trim()) {
      errors['fallback.title'] = {
        key: 'fallback.title',
        slot: 'fallback',
        field: 'title',
        label: 'Proposal title',
        sectionTitle: 'Proposal summary',
        message: 'Enter a proposal title before saving.',
      };
    }
    const fallbackCurrency = nextTargets.find(t => t.kind === 'fee_schedule')?.fields?.currency || 'INR';
    for (const record of nextTargets) {
      const schemaFields = FIELDS[record.kind];
      if (!schemaFields?.length || !['create', 'update'].includes(record.action)) continue;
      const baseFields = extractProposalBaseFields(proposal, record);
      const merged = normalizeDateInputs(record.kind, { ...(baseFields || {}), ...(record.fields || {}) });
      const recordCurrency = nextTargets.find(t => t.kind === 'fee_schedule' && t.object_key === merged.schedule_id)?.fields?.currency
        || fallbackCurrency;
      for (const fieldObj of schemaFields) {
        const msg = validateSingleField(record.kind, fieldObj, merged[fieldObj.name], merged, {
          checkRequired: record.action === 'create',
          currency: recordCurrency,
          displayNames,
        });
        if (msg) {
          const k = makeFieldKey(record.object_key, fieldObj.name);
          errors[k] = {
            key: k,
            slot: record.object_key,
            field: fieldObj.name,
            label: fieldObj.label,
            sectionTitle: rowLabel(record, displayNames),
            message: msg,
          };
        }
      }
      const cross = validateSlotCrossFields(record.kind, record.object_key, merged, { displayNames });
      for (const item of cross) {
        const fieldObj = schemaFields.find(f => f.name === item.field);
        const k = makeFieldKey(record.object_key, item.field);
        if (!errors[k]) {
          errors[k] = {
            key: k,
            slot: record.object_key,
            field: item.field,
            label: fieldObj?.label || fieldLabel(record.kind, item.field),
            sectionTitle: rowLabel(record, displayNames),
            message: item.message,
          };
        }
      }
    }
    return errors;
  }

  function changeTargetField(index, fieldName, raw) {
    markDirty();
    const record = targets[index];
    const field = FIELDS[record.kind]?.find(item => item.name === fieldName);
    if (!field) return;
    const recordCurrency = targets.find(t => t.kind === 'fee_schedule' && t.object_key === record.fields?.schedule_id)?.fields?.currency
      || targets.find(t => t.kind === 'fee_schedule')?.fields?.currency
      || 'INR';
    const converted = formValue(field, raw, { currency: recordCurrency });
    const baseFields = extractProposalBaseFields(proposal, record);
    const nextFields = { ...record.fields };

    if (record.action === 'update' && baseFields) {
      if (fieldsEqual(record.kind, fieldName, converted, baseFields[fieldName] ?? null, { currency: recordCurrency })) {
        delete nextFields[fieldName];
      } else {
        nextFields[fieldName] = converted;
      }
    } else if (converted === null) {
      delete nextFields[fieldName];
    } else {
      nextFields[fieldName] = converted;
    }

    if (record.kind === 'organization' && fieldName === 'legal_name') {
      if (nextFields.legal_name) nextFields.normalized_name = nextFields.legal_name;
      else delete nextFields.normalized_name;
    }
    if (record.kind === 'entity_alias' && fieldName === 'label') {
      if (nextFields.label) nextFields.normalized_label = nextFields.label;
      else delete nextFields.normalized_label;
    }
    if (record.kind === 'fee_component' && fieldName === 'status') {
      if (raw === 'confirmed_zero') nextFields.amount = '0.00';
      else if (['unknown', 'on_enquiry'].includes(raw)) {
        if (baseFields?.amount != null) nextFields.amount = null;
        else delete nextFields.amount;
      }
    }

    const nextTargets = targets.map((item, idx) => idx === index ? { ...item, fields: nextFields } : item);
    setTargets(nextTargets);
    setLocators(old => clearClaimsForChangedField({
      locators: old,
      objectKey: record.object_key,
      kind: record.kind,
      fieldName,
      newValue: converted,
      baselineClaims: hydrated.baselineClaims,
      baselineFieldsByKey: hydrated.baselineFieldsByKey,
    }));

    if (Object.keys(fieldErrors).length > 0) {
      const fresh = validateFallbackTargets(nextTargets, title);
      setFieldErrors(prev => {
        const updated = {};
        for (const [k, errObj] of Object.entries(prev)) {
          if (k === makeFieldKey(record.object_key, fieldName) && errObj.fromBackend) {
            if (fresh[k]) updated[k] = fresh[k];
            continue;
          }
          if (fresh[k]) updated[k] = fresh[k];
          else if (errObj.fromBackend) updated[k] = errObj;
        }
        return updated;
      });
    }
  }

  async function saveFallback() {
    const errors = validateFallbackTargets(targets, title);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSectionErrors([]);
      setBannerError(null);
      const first = Object.values(errors)[0];
      if (first?.key) scrollFieldIntoSafeView(first.key);
      return;
    }

    setFieldErrors({});
    setSectionErrors([]);
    setBannerError(null);
    setBusy(true);
    setSaveStatus('saving');
    try {
      const payload = {
        ...hydrated.preservedPayloadMeta,
        targets: applyEvidence(targets, locators, hydrated.baselineClaims, hydrated.baselineFieldsByKey),
      };
      await onSaveProposal({
        title: title.trim() || proposal.title,
        summary_note: note,
        payload,
        payload_hash: proposal.payload_hash,
      });
      clearProgress();
      setIsDirty(false);
      setSaveStatus('saved');
    } catch (failure) {
      setSaveStatus('failed');
      const mapped = mapBackendError(failure, { kind: targets[0]?.kind });
      setSectionErrors(mapped.sectionErrors);
      setBannerError(mapped);
      if (mapped.expandEvidence) setEvidenceExpanded(true);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await saveFallback();
  }

  const orderedFieldErrors = Object.values(fieldErrors);
  const titleErr = fieldErrors['fallback.title']?.message;
  const titleInputId = makeFieldDomId(titleFormId, 'fallback', 'title');

  return <form noValidate className="mx-auto max-w-5xl space-y-5" onSubmit={handleSubmit}>
    <div className="rounded-xl border border-[var(--cms-border-strong)] bg-[var(--cms-surface-subtle)] p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-[var(--cms-text-primary)]">Structured fallback editor — Advanced proposal</p>
          <p className="mt-0.5 text-xs text-[var(--cms-text-muted)]">
            {hydrated.reason} All target identifiers, base versions, untouched fields, and attached evidence are preserved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaveStatusPill saveStatus={saveStatus} cacheKey={cacheKey} storageFailed={storageFailed} />
          {proposal.capabilities?.advanced && (
            <Link href={ROOT + '/advanced'} className={button}>Open Advanced Operations</Link>
          )}
        </div>
      </div>
    </div>

    <section className={panel + ' grid gap-4 md:grid-cols-2'}>
      <div data-field-wrapper="true" className="cms-field-scroll-target grid gap-1 text-sm font-medium">
        <label htmlFor={titleInputId}>Proposal title *</label>
        <input
          id={titleInputId}
          data-field-key="fallback.title"
          className={input + (titleErr ? ' cms-input-error' : '')}
          required
          aria-required="true"
          aria-invalid={titleErr ? 'true' : undefined}
          aria-describedby={titleErr ? `${titleInputId}-error` : undefined}
          maxLength={255}
          value={title}
          onChange={event => {
            markDirty();
            setTitle(event.target.value);
            if (fieldErrors['fallback.title'] && event.target.value.trim()) {
              setFieldErrors(prev => {
                const copy = { ...prev };
                delete copy['fallback.title'];
                return copy;
              });
            }
          }}
        />
        {titleErr && (
          <p id={`${titleInputId}-error`} className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{titleErr}</span>
          </p>
        )}
      </div>
      <label className="grid gap-1 text-sm font-medium">Change note
        <textarea className={input} maxLength={5000} value={note}
          onChange={event => { markDirty(); setNote(event.target.value); }} />
      </label>
    </section>

    {targets.map((record, index) => {
      const schemaFields = FIELDS[record.kind];
      const editableTarget = Boolean(schemaFields?.length && ['create', 'update'].includes(record.action));
      const baseFields = extractProposalBaseFields(proposal, record);
      const mergedValues = editableTarget
        ? normalizeDateInputs(record.kind, { ...(baseFields || {}), ...(record.fields || {}) })
        : {};
      return <section key={record.object_key} className={panel + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold">
            {formatActionRecordLabel(record.action, record.kind, rowLabel(record, displayNames))}
          </h3>
          {record.base_version_id != null && (
            <span className="text-xs text-[var(--cms-text-muted)]">Base version #{record.base_version_id}</span>
          )}
        </div>
        {editableTarget ? (
          <FormFields
            slot={record.object_key}
            fields={schemaFields}
            values={mergedValues}
            fieldErrors={fieldErrors}
            change={(name, raw) => changeTargetField(index, name, raw)}
            names={displayNames}
            remember={remember}
            localKeys={localKeys}
            referenceLabels={proposal.reference_labels}
          />
        ) : (
          <div className="space-y-2 text-sm text-[var(--cms-text-secondary)]">
            <p>This item ({recordLabel(record.kind).toLowerCase()} · {label(record.action)}) is preserved unchanged.</p>
            {Object.keys(record.fields || {}).length > 0 && (
              <dl className="grid gap-2 sm:grid-cols-2">
                {Object.entries(record.fields).filter(([k]) => k !== 'path_hash').map(([k, v]) => (
                  <div key={k}><dt className="text-xs">{fieldLabel(record.kind, k)}</dt><dd className="font-medium">{reviewValue(record.kind, k, v, displayNames)}</dd></div>
                ))}
              </dl>
            )}
          </div>
        )}
      </section>;
    })}

    <section className={panel}>
      <EvidenceFields
        names={displayNames}
        targets={targets}
        locators={locators}
        expanded={evidenceExpanded}
        onExpandedChange={setEvidenceExpanded}
        change={patch => { markDirty(); setLocators(old => ({ ...old, ...patch })); }}
      />
    </section>

    <div data-sticky-actions="true" className="sticky bottom-0 z-10 rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)] px-4 py-3">
      <ValidationSummaryBar
        orderedFieldErrors={orderedFieldErrors}
        sectionErrors={sectionErrors}
        bannerError={bannerError}
        summaryOpen={summaryOpen}
        onToggleSummary={() => setSummaryOpen(open => !open)}
        activeErrorIndex={activeErrorIndex}
        onNavigateError={(idx, allItems) => {
          setActiveErrorIndex(idx);
          const item = allItems[idx];
          if (item?.key) scrollFieldIntoSafeView(item.key);
        }}
        onRetryNetwork={saveFallback}
        onReloadLatest={onReloadLatest}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        {onCancel ? (
          <button type="button" className={button} disabled={busy} onClick={() => {
            if (isDirty && !window.confirm('Discard unsaved edits in this tab and close the editor?')) return;
            clearProgress();
            onCancel();
          }}>Cancel</button>
        ) : <span />}
        <button className={primary} type="submit" disabled={busy}>
          {busy ? 'Saving…' : mode === 'draft_edit' ? 'Save draft changes' : 'Create revised draft'}
        </button>
      </div>
    </div>
  </form>;
}

export function ProposalEditor({ proposal, onSave, onCancel, onReloadLatest, autoResumeDepId = null, onAutoResumeHandled = null }) {
  const username = useContext(StudioUserContext);
  const targets = proposal?.payload?.targets || [];
  const singleUpdateTarget = targets.length === 1 && ['update', 'withdraw'].includes(targets[0].action)
    && !proposal?.base_snapshot?.[targets[0].object_key]?.fields
    ? targets[0] : null;
  const remoteBase = useCatalog(singleUpdateTarget && FIELDS[singleUpdateTarget.kind]
    ? catalogQuery({ resource: 'entities', kind: singleUpdateTarget.kind, key: singleUpdateTarget.object_key })
    : null);

  if (remoteBase.loading) return <Loading>Loading record details for draft editor…</Loading>;

  const remoteRecord = remoteBase.data?.results?.[0] || null;
  const hydrated = hydrateProposalState(proposal, remoteRecord);
  const cacheKey = username && proposal?.id
    ? 'studio-entry-v2:' + JSON.stringify([username, hydrated.mode, hydrated.workflow, proposal.id, proposal.payload_hash || proposal.updated_at || 'v1'])
    : null;

  if (!hydrated.supported) {
    return <FallbackProposalEditor
      key={proposal.id + ':' + proposal.payload_hash}
      proposal={proposal}
      hydrated={hydrated}
      cacheKey={cacheKey}
      onSaveProposal={onSave}
      onCancel={onCancel}
      onReloadLatest={onReloadLatest}
    />;
  }

  return <GuidedWizard
    key={proposal.id + ':' + proposal.payload_hash}
    mode={hydrated.mode}
    workflow={hydrated.workflow}
    kind={hydrated.kind}
    record={hydrated.record}
    proposal={proposal}
    hydrated={hydrated}
    cacheKey={cacheKey}
    onSaveProposal={onSave}
    onCancel={onCancel}
    onReloadLatest={onReloadLatest}
    autoResumeDepId={autoResumeDepId}
    onAutoResumeHandled={onAutoResumeHandled}
  />;
}

export function DraftFields({ proposal, onSave, onCancel, onReloadLatest }) {
  return <ProposalEditor proposal={proposal} onSave={onSave} onCancel={onCancel} onReloadLatest={onReloadLatest} />;
}

export default function GuidedForm({ workflow }) {
  const params = useSearchParams();
  const username = useContext(StudioUserContext);
  const key = params.get('key');
  const scheduleId = workflow === 'fees' ? params.get('schedule_id') : null;
  const resumeHandoffId = workflow === 'offering' ? params.get('resume_dep') : null;
  const fromCollegeScope = workflow === 'course' ? params.get('from_college') : null;
  const kind = workflow === 'edit' || workflow === 'withdraw' ? params.get('kind') : workflow;
  const caps = useCatalog('?resource=capabilities');
  const base = useCatalog(key && FIELDS[kind] ? catalogQuery({ resource: 'entities', kind, key }) : null);
  const schedQuery = useCatalog(scheduleId ? catalogQuery({ resource: 'entities', kind: 'fee_schedule', key: scheduleId }) : null);
  const initialHandoff = useMemo(() => (
    resumeHandoffId && username ? readOfferingResumeHandoff(username, resumeHandoffId) : null
  ), [resumeHandoffId, username]);
  const record = base.data?.results?.[0];
  const existingScheduleRecord = schedQuery.data?.results?.[0] || null;
  if (caps.loading || base.loading || schedQuery.loading) return <Loading />;
  if (caps.error || base.error || schedQuery.error) {
    const firstErr = caps.error || base.error || schedQuery.error;
    const retryFn = caps.error ? caps.retry : base.error ? base.retry : schedQuery.retry;
    return <ErrorMessage error={firstErr} retry={retryFn} />;
  }
  if (!caps.data?.edit) return <Heading title="Catalog editing unavailable" description="This action requires the scoped catalog editor role." />;
  if ((key && !record) || (scheduleId && !existingScheduleRecord) || (!(workflow in WORKFLOWS) && !(['edit', 'withdraw'].includes(workflow) && record))) {
    return <Heading title="Catalog record or workflow unavailable" />;
  }
  const context = Object.fromEntries(['campus_id', 'course_id', 'offering_id', 'scope_id', 'subject_id',
    'admission_scope_id', 'object_id', 'schedule_id', 'title'].map(name => [name, params.get(name)]).filter(([, value]) => value));
  const mode = workflow === 'withdraw' ? 'record_withdraw' : record ? 'record_edit' : 'create';
  const identity = JSON.stringify([username, mode, workflow, params.toString(), record?.latest || 'new']);
  const cacheKey = username && !record && ['college', 'course', 'offering', 'fees'].includes(workflow)
    ? 'studio-entry-v2:' + identity : null;
  return <GuidedWizard
    key={identity}
    cacheKey={cacheKey}
    mode={mode}
    workflow={workflow}
    kind={kind}
    record={record}
    existingScheduleRecord={existingScheduleRecord}
    context={context}
    initialHandoff={initialHandoff}
    handoffId={resumeHandoffId}
    fromCollegeScope={fromCollegeScope}
  />;
}
