'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { studioApi } from '@/lib/studioApi';
import { STATUS_BADGE_MAP } from '../StudioShell';
import { ROOT, formatReadableDate, label, rowLabel } from './forms';
import { formatProposalStatus, recordLabel } from './presentation';
import { DEPENDENCY_TONES } from './dependencyModel';

export const panel = 'rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)] p-4 sm:p-5 shadow-[0_1px_2px_rgba(24,38,20,0.03)]';
export const input = 'cms-input w-full px-3 py-1.5 h-9 text-sm';
export const button = 'inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] px-3.5 py-2 text-sm font-medium text-[var(--cms-text-primary)] hover:bg-[var(--cms-surface-subtle)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
export const primary = 'inline-flex items-center justify-center gap-2 rounded-lg border border-transparent bg-[var(--cms-action-green)] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[var(--cms-action-green-hover)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
export const table = 'w-full border-collapse text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-[var(--cms-text-secondary)] [&_tr]:border-b [&_tr]:border-[var(--cms-border)] [&_tbody_tr:last-child]:border-b-0 [&_tbody_tr:hover]:bg-[var(--cms-surface-subtle)]/60';

export function catalogQuery(values) {
  return '?' + new URLSearchParams(Object.entries(values).filter(([, value]) => value !== '' && value != null));
}

export function useCatalog(path) {
  const [state, setState] = useState({ path: null });
  const [revision, retry] = useState(0);
  useEffect(() => {
    if (path == null) return;
    let current = true;
    studioApi.catalogV2(path).then(
      data => { if (current) setState({ data, path, revision }); },
      error => { if (current) setState({ error, path, revision }); },
    );
    return () => { current = false; };
  }, [path, revision]);
  return {
    ...(state.path === path ? state : {}),
    loading: path != null && (state.path !== path || state.revision !== revision),
    retry: () => retry(value => value + 1),
  };
}

function errorText(detail, key = '') {
  if (typeof detail === 'string') return key ? label(key) + ' – ' + detail : detail;
  if (Array.isArray(detail)) return detail.flatMap(item => errorText(item, key));
  if (detail && typeof detail === 'object') {
    return Object.entries(detail).flatMap(([name, value]) => errorText(value, name));
  }
  return [];
}

export function ErrorMessage({ error, retry }) {
  if (!error) return null;
  const details = error.details?.detail ?? error.details;
  const fields = details && typeof details === 'object' && !Array.isArray(details)
    ? Object.fromEntries(Object.entries(details).filter(([key]) => !['code', 'message', 'status', 'targets'].includes(key)))
    : details;
  const messages = [...new Set([errorText(fields)].flat())].filter(value => value !== error.message);
  return <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950">
    <p className="font-medium">{error.status === 403 ? 'Access restricted' : error.message}</p>
    {error.status === 403 && <p>{error.message}</p>}
    {messages.length > 0 && <ul className="mt-2 list-disc pl-5">{messages.map(message => <li key={message}>{message}</li>)}</ul>}
    {retry && <button type="button" className={button + ' mt-3'} onClick={retry}>Retry</button>}
  </div>;
}

export function Loading({ children = 'Loading catalog data…' }) {
  return <div className={panel} role="status">
    <p className="text-sm">{children}</p>
    <div className="mt-3 h-2 w-1/2 rounded bg-[var(--cms-border)] motion-safe:animate-pulse" />
  </div>;
}

export function Heading({ title, description, children }) {
  return <header className="flex flex-wrap items-start sm:items-center justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold tracking-tight text-[var(--cms-text-primary)]">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-sm text-[var(--cms-text-muted)]">{description}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
  </header>;
}

export function Status({ children }) {
  return <span className={'inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-xs ' +
    (STATUS_BADGE_MAP[children] || 'border-[var(--cms-border)]')}>{formatProposalStatus(String(children))}</span>;
}

const VERIFICATION_STYLES = {
  UNVERIFIED: {
    label: 'Unverified',
    icon: '○',
    cls: 'border-slate-300 bg-slate-100 text-slate-700',
  },
  PENDING_VERIFICATION: {
    label: 'Pending verification',
    icon: '◔',
    cls: 'border-amber-300 bg-amber-50 text-amber-800',
  },
  VERIFIED: {
    label: 'Verified',
    icon: '✓',
    cls: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  },
  CONFLICTING: {
    label: 'Conflicting',
    icon: '!',
    cls: 'border-rose-300 bg-rose-50 text-rose-800',
  },
  OUTDATED: {
    label: 'Outdated',
    icon: '◷',
    cls: 'border-amber-200 bg-amber-50/70 text-amber-700',
  },
  PARTIALLY_VERIFIED: {
    label: 'Partially verified',
    icon: '◐',
    cls: 'border-amber-300 bg-amber-50 text-amber-800',
  },
};

export function VerificationBadge({ status, title }) {
  const key = status && VERIFICATION_STYLES[status] ? status : 'UNVERIFIED';
  const cfg = VERIFICATION_STYLES[key];
  return (
    <span
      title={title || cfg.label}
      aria-label={`Verification status: ${cfg.label}`}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}
    >
      <span aria-hidden="true">{cfg.icon}</span>
      <span>{cfg.label}</span>
    </span>
  );
}

export function DependencyBadge({ tone = 'neutral', text, accessibleLabel, title }) {
  const cfg = DEPENDENCY_TONES[tone] || DEPENDENCY_TONES.neutral;
  return (
    <span
      title={title || text}
      aria-label={accessibleLabel || `${cfg.toneLabel}: ${text}`}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}
    >
      <span aria-hidden="true">{cfg.icon}</span>
      <span>{text}</span>
    </span>
  );
}

export function Pager({ count, offset, limit, change }) {
  if (!count) return null;
  return <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm" aria-label="Pagination">
    <span>{offset + 1}–{Math.min(offset + limit, count)} of {count}</span>
    <div className="flex gap-2">
      <button type="button" className={button} disabled={!offset} onClick={() => change(Math.max(0, offset - limit))}>Previous</button>
      <button type="button" className={button} disabled={offset + limit >= count} onClick={() => change(offset + limit)}>Next</button>
    </div>
  </div>;
}

export function EntityPicker({
  id: explicitId,
  fieldKey,
  kind,
  name,
  value = '',
  onChange,
  onBlur,
  filters = {},
  required,
  initialLabel,
  disabled,
  remember,
  defaultIndia,
  isLocal = false,
  error = null,
  errorId,
  hint = null,
  hintId,
}) {
  const generatedId = useId();
  const id = explicitId || generatedId;
  const resolvedErrorId = errorId || `${id}-error`;
  const resolvedHintId = hint ? (hintId || `${id}-hint`) : undefined;
  const localNoteId = isLocal && value ? `${id}-local-note` : undefined;
  const [query, setQuery] = useState('');
  const { kind: subtype, ...constraints } = filters;
  const request = catalogQuery({ resource: 'entities', kind, geography_kind: subtype, ...constraints, q: query, limit: 30 });
  const { data, error: fetchError, loading, retry } = useCatalog(disabled ? null : request);
  const rows = data?.results || [];
  const selected = rows.find(row => row.public_key === value);
  const shouldLookup = Boolean(value && !isLocal && !selected && !initialLabel && !loading);
  const lookup = useCatalog(shouldLookup ? catalogQuery({ resource: 'entities', kind, key: value }) : null);
  const current = selected || lookup.data?.results?.[0];
  useEffect(() => {
    if (current && remember) remember(current.public_key, rowLabel(current));
  }, [current, remember]);
  const india = defaultIndia && rows.find(row => rowLabel(row) === 'India');
  useEffect(() => {
    if (india && !value) onChange(india.public_key);
  }, [india, value, onChange]);

  const resolvedLabel = current ? rowLabel(current) : initialLabel || '';
  const isResolving = Boolean(value && !isLocal && !selected && !initialLabel && (loading || lookup.loading));
  const isUnresolved = Boolean(
    value &&
    !isLocal &&
    !selected &&
    !resolvedLabel &&
    !loading &&
    !lookup.loading &&
    (lookup.error || (lookup.data && !lookup.data.results?.length))
  );

  const describedBy = [resolvedHintId, localNoteId, error ? resolvedErrorId : undefined].filter(Boolean).join(' ') || undefined;

  return <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 content-start gap-1">
    <label className="text-sm font-medium" htmlFor={id}>{name}{required && ' *'}</label>
    {(query || data?.count > rows.length) && <input className={input} type="search" aria-label={'Find ' + name.toLowerCase()} placeholder="Search records"
      maxLength={160} disabled={disabled} value={query} onChange={event => setQuery(event.target.value)} />}
    <select
      id={id}
      data-field-key={fieldKey}
      className={input + (error ? ' cms-input-error' : '')}
      required={required}
      aria-required={required ? 'true' : undefined}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      value={value}
      disabled={disabled}
      onChange={event => {
        const key = event.target.value;
        if (kind === 'academic_year' && key) onChange(key, event.target.selectedOptions[0].text);
        else onChange(key);
      }}
      onBlur={() => onBlur?.()}
    >
      <option value="">{loading ? 'Loading choices…' : 'Choose ' + name.toLowerCase()}</option>
      {value && !rows.some(row => row.public_key === value) && (
        <option value={value}>
          {resolvedLabel || (isResolving ? 'Resolving reference…' : 'Unresolved ' + name.toLowerCase())}
        </option>
      )}
      {rows.map(row => <option key={row.public_key} value={row.public_key}>{rowLabel(row)}</option>)}
    </select>
    {error && (
      <p id={resolvedErrorId} className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{error}</span>
      </p>
    )}
    {hint && (
      <small id={resolvedHintId} className="text-xs font-normal text-[var(--cms-text-secondary)]">{hint}</small>
    )}
    {isLocal && value && resolvedLabel && (
      <small id={localNoteId} className="text-xs text-[var(--cms-text-secondary)]">Draft record in this proposal: {resolvedLabel}</small>
    )}
    {data?.count > rows.length && <small>Showing {rows.length} of {data.count}. Search to narrow the list.</small>}
    {isUnresolved && (
      <div role="alert" className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950">
        <span>Could not resolve this linked {recordLabel(kind).toLowerCase()}. Retry loading or choose another record.</span>
        <button type="button" className="font-semibold underline cursor-pointer" onClick={() => { retry(); lookup.retry(); }}>
          Retry
        </button>
      </div>
    )}
    {(fetchError || lookup.error) && !isUnresolved && (
      <ErrorMessage error={fetchError || lookup.error} retry={() => { retry(); lookup.retry(); }} />
    )}
  </div>;
}

export function formatValue(value) {
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.map(formatValue).join(', ');
  if (typeof value === 'object') return Object.entries(value).map(([key, item]) => label(key) + ' ' + formatValue(item)).join(' · ');
  return String(value);
}

export function dateLabel(value) {
  return value ? formatReadableDate(value) : '—';
}

export function dateTimeLabel(value) {
  return value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value)) : '—';
}

export function locationLabel(row) {
  return [row.reference_labels?.city_id, row.reference_labels?.district_id, row.reference_labels?.state_id]
    .filter(Boolean).join(', ') || '—';
}

export function recordUrl(kind, key) {
  return ROOT + '/records/' + kind + '/' + key;
}

export function workflowUrl(workflow, params) {
  return ROOT + '/new/' + workflow + (params ? catalogQuery(params) : '');
}

export function EntityLink({ row, kind }) {
  return <Link className="font-semibold underline-offset-4 hover:underline" href={recordUrl(kind, row.public_key)}>{rowLabel(row)}</Link>;
}
