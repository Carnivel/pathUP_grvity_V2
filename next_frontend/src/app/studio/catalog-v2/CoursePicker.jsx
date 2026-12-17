'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ExternalLink, Plus, RefreshCw } from 'lucide-react';
import { studioApi } from '@/lib/studioApi';
import { ROOT, rowLabel } from './forms';
import {
  extractCourseProposals,
  mapDependencyStatus,
} from './dependencyModel';
import { DependencyBadge, ErrorMessage, button, catalogQuery, input } from './shared';

const PENDING_PREFIX = '__pending_proposal__:';

/**
 * Dependency-aware course selector.
 * Preserves standard <select> semantics and published option labels for accessibility and compatibility,
 * while surfacing authorized pending course proposals, status badges, Refresh availability,
 * and a visible Create missing course action.
 */
export default function CoursePicker({
  id: explicitId,
  fieldKey,
  name = 'Course',
  value = '',
  onChange,
  onBlur,
  filters = {},
  required,
  initialLabel,
  disabled,
  remember,
  isLocal = false,
  error = null,
  errorId,
  onCreateMissingCourse = null,
  onTrackPendingCourse = null,
  trackedDependencies = [],
  refreshRevision = 0,
  onRefreshAvailability = null,
  refreshing = false,
}) {
  const generatedId = useId();
  const id = explicitId || generatedId;
  const resolvedErrorId = errorId || `${id}-error`;
  const localNoteId = isLocal && value ? `${id}-local-note` : undefined;

  const [query, setQuery] = useState('');
  const [internalRevision, setInternalRevision] = useState(0);
  const effectiveRevision = refreshRevision + internalRevision;

  // Published courses
  const publishedReq = disabled
    ? null
    : catalogQuery({ resource: 'entities', kind: 'course', ...filters, q: query, limit: 30 });
  const publishedKey = publishedReq ? `${publishedReq}::${effectiveRevision}` : null;
  const [publishedState, setPublishedState] = useState({ key: null, data: null, error: null });
  useEffect(() => {
    if (!publishedReq || !publishedKey) return undefined;
    let active = true;
    studioApi.catalogV2(publishedReq).then(
      data => { if (active) setPublishedState({ key: publishedKey, data, error: null }); },
      err => { if (active) setPublishedState({ key: publishedKey, data: null, error: err }); },
    );
    return () => { active = false; };
  }, [publishedReq, publishedKey]);

  const publishedLoading = Boolean(publishedKey && publishedState.key !== publishedKey);
  const publishedData = publishedState.key === publishedKey ? publishedState.data : null;
  const publishedError = publishedState.key === publishedKey ? publishedState.error : null;

  // Lookup if selected value is outside current 30-row search page
  const rows = useMemo(() => publishedData?.results || [], [publishedData]);
  const selected = rows.find(row => row.public_key === value);
  const shouldLookup = Boolean(value && !isLocal && !selected && !initialLabel && !publishedLoading);
  const lookupReq = shouldLookup ? catalogQuery({ resource: 'entities', kind: 'course', key: value }) : null;
  const lookupKey = lookupReq ? `${lookupReq}::${effectiveRevision}` : null;
  const [lookupState, setLookupState] = useState({ key: null, data: null, error: null });
  useEffect(() => {
    if (!lookupReq || !lookupKey) return undefined;
    let active = true;
    studioApi.catalogV2(lookupReq).then(
      data => { if (active) setLookupState({ key: lookupKey, data, error: null }); },
      err => { if (active) setLookupState({ key: lookupKey, data: null, error: err }); },
    );
    return () => { active = false; };
  }, [lookupReq, lookupKey]);

  const lookupLoading = Boolean(lookupKey && lookupState.key !== lookupKey);
  const lookupData = lookupState.key === lookupKey ? lookupState.data : null;
  const lookupError = lookupState.key === lookupKey ? lookupState.error : null;

  // Pending course proposals (authorized scope only)
  const proposalsReq = disabled ? null : catalogQuery({ q: query, limit: 50 });
  const proposalsKey = proposalsReq ? `${proposalsReq}::${effectiveRevision}` : null;
  const [proposalsState, setProposalsState] = useState({ key: null, items: [], restricted: false });
  useEffect(() => {
    if (!proposalsReq || !proposalsKey) return undefined;
    let active = true;
    studioApi.catalogV2(proposalsReq).then(
      data => {
        if (!active) return;
        setProposalsState({
          key: proposalsKey,
          items: extractCourseProposals(data?.results || []),
          restricted: false,
        });
      },
      err => {
        if (!active) return;
        setProposalsState({
          key: proposalsKey,
          items: [],
          restricted: err?.status === 403,
        });
      },
    );
    return () => { active = false; };
  }, [proposalsReq, proposalsKey]);

  const current = selected || lookupData?.results?.[0];
  useEffect(() => {
    if (current && remember) remember(current.public_key, rowLabel(current));
  }, [current, remember]);

  const resolvedLabel = current ? rowLabel(current) : initialLabel || '';
  const isResolving = Boolean(value && !isLocal && !selected && !initialLabel && (publishedLoading || lookupLoading));
  const isUnresolved = Boolean(
    value &&
    !isLocal &&
    !selected &&
    !resolvedLabel &&
    !publishedLoading &&
    !lookupLoading &&
    (lookupError || (lookupData && !lookupData.results?.length))
  );

  const pendingCourses = proposalsState.key === proposalsKey ? proposalsState.items : [];
  const proposalsRestricted = proposalsState.key === proposalsKey ? proposalsState.restricted : false;
  const trimmedQuery = query.trim();
  const hasSearchPanel = Boolean(query || publishedData?.count > rows.length || pendingCourses.length > 0 || onCreateMissingCourse);

  const handleSelectChange = (nextVal) => {
    if (nextVal.startsWith(PENDING_PREFIX)) {
      const propId = Number(nextVal.slice(PENDING_PREFIX.length));
      const matched = pendingCourses.find(p => p.id === propId);
      if (matched && onTrackPendingCourse) {
        onTrackPendingCourse(matched);
      }
      return;
    }
    onChange(nextVal);
  };

  const handleRefresh = () => {
    setInternalRevision(r => r + 1);
    onRefreshAvailability?.();
  };

  const describedBy = [localNoteId, error ? resolvedErrorId : undefined].filter(Boolean).join(' ') || undefined;

  return (
    <div data-field-wrapper="true" className="cms-field-scroll-target grid min-w-0 content-start gap-2 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-medium" htmlFor={id}>
          {name}{required && ' *'}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {value && (current || resolvedLabel) && (
            <DependencyBadge
              tone="green"
              text="Available"
              accessibleLabel={`Course availability: ${resolvedLabel || 'Selected course'} is published and available`}
            />
          )}
          <button
            type="button"
            className={button + ' !px-2.5 !py-1 !text-xs'}
            disabled={disabled || refreshing || publishedLoading}
            onClick={handleRefresh}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing || publishedLoading ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
            <span>{refreshing ? 'Refreshing…' : 'Refresh availability'}</span>
          </button>
          {onCreateMissingCourse && (
            <button
              type="button"
              className={button + ' !px-2.5 !py-1 !text-xs font-semibold text-[var(--cms-action-green)]'}
              disabled={disabled}
              onClick={() => onCreateMissingCourse(trimmedQuery)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create missing course</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        {hasSearchPanel && (
          <input
            className={input}
            type="search"
            aria-label={'Find ' + name.toLowerCase()}
            placeholder="Search published or pending courses…"
            maxLength={160}
            disabled={disabled}
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        )}
        <select
          id={id}
          data-field-key={fieldKey}
          className={input + (error ? ' cms-input-error' : '') + (hasSearchPanel ? '' : ' md:col-span-2')}
          required={required}
          aria-required={required ? 'true' : undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          value={value}
          disabled={disabled}
          onChange={event => handleSelectChange(event.target.value)}
          onBlur={() => onBlur?.()}
        >
          <option value="">{publishedLoading ? 'Loading choices…' : 'Choose ' + name.toLowerCase()}</option>
          {value && !rows.some(row => row.public_key === value) && (
            <option value={value}>
              {resolvedLabel || (isResolving ? 'Resolving reference…' : 'Unresolved ' + name.toLowerCase())}
            </option>
          )}
          {rows.map(row => (
            <option key={row.public_key} value={row.public_key}>
              {rowLabel(row)}
            </option>
          ))}
          {pendingCourses.length > 0 && onTrackPendingCourse && (
            <optgroup label="Pending course drafts (awaiting approval/publication — click to track)">
              {pendingCourses.map(prop => {
                const statusMeta = mapDependencyStatus({ lastKnownStatus: prop.status });
                return (
                  <option key={`pending-${prop.id}`} value={`${PENDING_PREFIX}${prop.id}`}>
                    {prop.courseTitle} [{statusMeta.badgeText}]
                  </option>
                );
              })}
            </optgroup>
          )}
        </select>
      </div>

      {error && (
        <p id={resolvedErrorId} className="mt-0.5 flex items-start gap-1.5 text-xs font-medium text-[var(--cms-error-text)]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {isLocal && value && resolvedLabel && (
        <small id={localNoteId} className="text-xs text-[var(--cms-text-secondary)]">
          Draft record in this proposal: {resolvedLabel}
        </small>
      )}

      {trimmedQuery && !publishedLoading && rows.length === 0 && onCreateMissingCourse && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          <span>
            No published course matched &ldquo;{trimmedQuery}&rdquo;. Create it as a new course proposal without leaving your college setup.
          </span>
          <button
            type="button"
            className={button + ' !py-1 !px-2.5 !text-xs'}
            onClick={() => onCreateMissingCourse(trimmedQuery)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create &ldquo;{trimmedQuery}&rdquo;</span>
          </button>
        </div>
      )}

      {pendingCourses.length > 0 && !proposalsRestricted && (
        <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-2.5 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--cms-text-secondary)]">
              Pending course proposals ({pendingCourses.length}) — selectable for linking once approved &amp; published
            </span>
          </div>
          <ul className="space-y-1.5">
            {pendingCourses.slice(0, 5).map(prop => {
              const statusMeta = mapDependencyStatus({
                lastKnownStatus: prop.status,
                reviewNote: prop.review_note,
              });
              const alreadyTracked = trackedDependencies.some(d => d.courseProposalId === prop.id);
              return (
                <li
                  key={prop.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--cms-border)] bg-[var(--cms-surface)] px-2.5 py-1.5"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-medium text-[var(--cms-text-primary)] truncate max-w-xs">
                      {prop.courseTitle}
                    </span>
                    <DependencyBadge
                      tone={statusMeta.tone}
                      text={statusMeta.badgeText}
                      accessibleLabel={statusMeta.accessibleLabel}
                    />
                    <span className="text-[11px] text-[var(--cms-text-muted)]">#{prop.id}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`${ROOT}/${prop.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--cms-text-secondary)] underline underline-offset-2 hover:text-[var(--cms-text-primary)]"
                    >
                      <span>View proposal</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    {onTrackPendingCourse && !alreadyTracked && (
                      <button
                        type="button"
                        className={button + ' !px-2 !py-0.5 !text-xs'}
                        onClick={() => onTrackPendingCourse(prop)}
                      >
                        Track dependency
                      </button>
                    )}
                    {alreadyTracked && (
                      <span className="text-[11px] font-medium text-[var(--cms-text-secondary)]">Tracked below</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {publishedData?.count > rows.length && (
        <small className="text-xs text-[var(--cms-text-muted)]">
          Showing {rows.length} of {publishedData.count} published courses. Search to narrow the list.
        </small>
      )}

      {isUnresolved && (
        <div role="alert" className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950">
          <span>Could not resolve this linked {name.toLowerCase()}. Retry loading or choose another record.</span>
          <button type="button" className="font-semibold underline cursor-pointer" onClick={handleRefresh}>
            Retry
          </button>
        </div>
      )}

      {(publishedError || lookupError) && !isUnresolved && (
        <ErrorMessage error={publishedError || lookupError} retry={handleRefresh} />
      )}
    </div>
  );
}
