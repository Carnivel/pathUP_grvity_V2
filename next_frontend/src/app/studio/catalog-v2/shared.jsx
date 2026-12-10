'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { studioApi } from '@/lib/studioApi';
import { STATUS_BADGE_MAP } from '../StudioShell';
import { ROOT, label, rowLabel } from './forms';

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
    (STATUS_BADGE_MAP[children] || 'border-[var(--cms-border)]')}>{label(String(children).toLowerCase())}</span>;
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

export function EntityPicker({ kind, name, value = '', onChange, filters = {}, required, initialLabel, disabled }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const { kind: subtype, ...constraints } = filters;
  const request = catalogQuery({ resource: 'entities', kind, geography_kind: subtype, ...constraints, q: query, limit: 30 });
  const { data, error, loading } = useCatalog(disabled ? null : request);
  const rows = data?.results || [];
  return <div className="grid content-start gap-1">
    <label className="text-sm font-medium" htmlFor={id}>{name}{required && ' *'}</label>
    <input className={input} type="search" aria-label={'Find ' + name.toLowerCase()} placeholder="Search records"
      maxLength={160} disabled={disabled} value={query} onChange={event => setQuery(event.target.value)} />
    <select id={id} className={input} required={required} value={value} disabled={disabled}
      onChange={event => onChange(event.target.value)}>
      <option value="">{loading ? 'Loading choices…' : 'Choose ' + name.toLowerCase()}</option>
      {value && !rows.some(row => row.public_key === value) && <option value={value}>{initialLabel || 'Selected record'}</option>}
      {rows.map(row => <option key={row.public_key} value={row.public_key}>{rowLabel(row)}</option>)}
    </select>
    {data?.count > rows.length && <small>Showing {rows.length} of {data.count}. Search to narrow the list.</small>}
    {error && <ErrorMessage error={error} />}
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
  return value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value)) : '—';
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
