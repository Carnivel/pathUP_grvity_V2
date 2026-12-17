'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ExternalLink, X } from 'lucide-react';
import { studioApi } from '@/lib/studioApi';
import {
  FIELDS,
  ROOT,
  formatDurationReview,
  givenFields,
  pageSlug,
  routeTarget,
  rowLabel,
  target,
} from './forms';
import {
  extractCourseProposals,
  findDuplicateCourseCandidate,
  mapDependencyStatus,
} from './dependencyModel';
import { mapBackendError, slugField, streamField, validateSingleField } from './validation';
import { DependencyBadge, EntityPicker, button, catalogQuery, input, primary, workflowUrl } from './shared';

/**
 * Contextual modal/drawer for creating a missing course proposal without losing
 * the parent college or offering draft context.
 * Always creates a DRAFT proposal and never auto-approves or auto-publishes.
 */
export default function CreateCourseDrawer({
  open,
  initialTitle = '',
  collegeScopeId = '',
  onClose,
  onCreated,
  onSelectExistingPublished = null,
  onTrackExistingProposal = null,
}) {
  const headingId = useId();
  const titleInputId = useId();
  const slugInputId = useId();
  const durationInputId = useId();
  const overviewInputId = useId();
  const proposalTitleId = useId();
  const noteInputId = useId();

  // Stable keys per drawer opening so retries after network error can detect already-created drafts
  const keysRef = useRef(null);
  const inFlightRef = useRef(false);
  const hasFailedAttemptRef = useRef(false);

  const [values, setValues] = useState({
    title: '',
    stream: '',
    degree_id: '',
    discipline_id: '',
    standard_duration_months: '',
    overview: '',
    slug: '',
  });
  const [proposalTitle, setProposalTitle] = useState('');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerError, setBannerError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Catalog candidates for duplicate prevention
  const [publishedCandidates, setPublishedCandidates] = useState([]);
  const [pendingProposals, setPendingProposals] = useState([]);

  useEffect(() => {
    if (!open) return;
    keysRef.current = {
      course: crypto.randomUUID(),
      route: crypto.randomUUID(),
      time: new Date().toISOString(),
    };
    const cleanTitle = String(initialTitle || '').trim();
    setValues({
      title: cleanTitle,
      stream: '',
      degree_id: '',
      discipline_id: '',
      standard_duration_months: '',
      overview: '',
      slug: cleanTitle ? pageSlug(cleanTitle) : '',
    });
    setProposalTitle(cleanTitle ? `Add course — ${cleanTitle}` : '');
    setNote('');
    setFieldErrors({});
    setBannerError(null);
    setBusy(false);
    inFlightRef.current = false;
    hasFailedAttemptRef.current = false;
  }, [open, initialTitle]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    const q = values.title.trim();
    Promise.allSettled([
      studioApi.catalogV2(catalogQuery({ resource: 'entities', kind: 'course', q, limit: 20 })),
      studioApi.catalogV2(catalogQuery({ q, limit: 30 })),
    ]).then(([pubRes, propRes]) => {
      if (!active) return;
      if (pubRes.status === 'fulfilled') setPublishedCandidates(pubRes.value?.results || []);
      if (propRes.status === 'fulfilled') setPendingProposals(extractCourseProposals(propRes.value?.results || []));
    });
    return () => { active = false; };
  }, [open, values.title, values.degree_id, values.discipline_id]);

  const duplicateCandidate = useMemo(() => findDuplicateCourseCandidate(
    { title: values.title, degreeId: values.degree_id, disciplineId: values.discipline_id },
    publishedCandidates,
    pendingProposals,
  ), [values.title, values.degree_id, values.discipline_id, publishedCandidates, pendingProposals]);

  if (!open) return null;

  const updateField = (name, val) => {
    setValues(prev => {
      const next = { ...prev, [name]: val };
      if (name === 'stream') next.discipline_id = '';
      if (name === 'title') {
        const prevSuggested = pageSlug(prev.title || '');
        if (!prev.slug || prev.slug === prevSuggested) {
          next.slug = pageSlug(val);
        }
        const prevTitleSuggestion = prev.title ? `Add course — ${prev.title}` : '';
        if (!proposalTitle || proposalTitle === prevTitleSuggestion) {
          setProposalTitle(val ? `Add course — ${val}` : '');
        }
      }
      return next;
    });
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
    if (bannerError) setBannerError(null);
  };

  const validateForm = () => {
    const errors = {};
    const schema = [...FIELDS.course, slugField];
    for (const f of schema) {
      const msg = validateSingleField('course', f, values[f.name], values, { checkRequired: true });
      if (msg) errors[f.name] = msg;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (inFlightRef.current || busy) return;
    if (!validateForm()) return;

    inFlightRef.current = true;
    setBusy(true);
    setBannerError(null);

    try {
      const courseKey = keysRef.current?.course || crypto.randomUUID();
      const routeKey = keysRef.current?.route || crypto.randomUUID();
      const effectiveAt = keysRef.current?.time || new Date().toISOString();

      // Duplicate proposal prevention on retry after network/timeout error:
      // check if this drawer's courseObjectKey already exists as a proposal on the server.
      if (hasFailedAttemptRef.current) {
        try {
          const existingCheck = await studioApi.catalogV2(catalogQuery({ object_key: courseKey, limit: 5 }));
          const existing = (existingCheck?.results || []).find(item => item?.id && Array.isArray(item?.targets));
          if (existing) {
            onCreated?.({
              proposal: existing,
              courseObjectKey: courseKey,
              courseTitle: values.title.trim(),
            });
            onClose?.();
            return;
          }
        } catch {
          // Proceed to create if pre-check fails transiently; server identity checks still guard duplicates
        }
      }

      const courseFields = givenFields('course', values);
      const targets = [
        target('course', courseKey, courseFields),
      ];
      if (values.slug.trim()) {
        targets.push(await routeTarget(routeKey, 'course', courseKey, values.slug.trim(), effectiveAt));
      }

      const effectiveTitle = (proposalTitle.trim() || `Add course — ${values.title.trim()}`).slice(0, 255);
      const draft = await studioApi.catalogV2('', {
        operation: 'create',
        guided: true,
        title: effectiveTitle,
        summary_note: note.trim(),
        payload: { targets },
      });

      hasFailedAttemptRef.current = false;
      onCreated?.({
        proposal: draft,
        courseObjectKey: courseKey,
        courseTitle: values.title.trim(),
      });
      onClose?.();
    } catch (failure) {
      hasFailedAttemptRef.current = true;
      const mapped = mapBackendError(failure, { workflow: 'course', kind: 'course', step: 0 });
      setBannerError(mapped);
      if (Object.keys(mapped.fieldErrors || {}).length > 0) {
        const nextFieldErrs = {};
        for (const errObj of Object.values(mapped.fieldErrors)) {
          if (errObj.field) nextFieldErrs[errObj.field] = errObj.message;
        }
        setFieldErrors(prev => ({ ...prev, ...nextFieldErrs }));
      }
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] p-5 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--cms-border)] pb-3">
          <div>
            <h2 id={headingId} className="text-lg font-bold text-[var(--cms-text-primary)]">
              Create missing course proposal
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cms-text-muted)]">
              Saves a new course draft on the server while keeping your college form intact. Once approved and published, it becomes selectable for linking.
            </p>
          </div>
          <button
            type="button"
            className="rounded-md border border-[var(--cms-border)] p-1.5 text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
            aria-label="Close create course drawer"
            disabled={busy}
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {duplicateCandidate && (
          <div
            role="status"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{duplicateCandidate.reason}</p>
              {duplicateCandidate.kind === 'proposal' && (
                <DependencyBadge
                  tone={mapDependencyStatus({ lastKnownStatus: duplicateCandidate.match.status }).tone}
                  text={mapDependencyStatus({ lastKnownStatus: duplicateCandidate.match.status }).badgeText}
                />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {duplicateCandidate.kind === 'published' && onSelectExistingPublished && (
                <button
                  type="button"
                  className={button + ' !py-1 !px-2.5 !text-xs'}
                  onClick={() => {
                    onSelectExistingPublished(duplicateCandidate.match);
                    onClose?.();
                  }}
                >
                  Use existing published course ({rowLabel(duplicateCandidate.match)})
                </button>
              )}
              {duplicateCandidate.kind === 'proposal' && (
                <>
                  <Link
                    href={`${ROOT}/${duplicateCandidate.match.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={button + ' !py-1 !px-2.5 !text-xs'}
                  >
                    <span>View existing proposal #{duplicateCandidate.match.id}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                  {onTrackExistingProposal && (
                    <button
                      type="button"
                      className={primary + ' !py-1 !px-2.5 !text-xs'}
                      onClick={() => {
                        onTrackExistingProposal(duplicateCandidate.match);
                        onClose?.();
                      }}
                    >
                      Track existing proposal instead
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {bannerError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] p-3 text-xs text-[var(--cms-error-text)]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">{bannerError.title}</p>
                <p>{bannerError.message}</p>
              </div>
            </div>
            {bannerError.canRetry && (
              <button type="submit" form="create-course-drawer-form" className={button + ' !py-1 !px-2.5 !text-xs'}>
                Retry
              </button>
            )}
          </div>
        )}

        <form id="create-course-drawer-form" noValidate className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-1 text-sm font-medium">
              <label htmlFor={titleInputId}>Course title *</label>
              <input
                id={titleInputId}
                type="text"
                required
                aria-required="true"
                aria-invalid={fieldErrors.title ? 'true' : undefined}
                className={input + (fieldErrors.title ? ' cms-input-error' : '')}
                value={values.title}
                onChange={e => updateField('title', e.target.value)}
                placeholder="e.g. B.Sc Computer Science"
              />
              {fieldErrors.title && (
                <p className="text-xs font-medium text-[var(--cms-error-text)]">{fieldErrors.title}</p>
              )}
            </div>

            <EntityPicker
              kind={streamField.kind}
              name={streamField.label}
              value={values.stream}
              onChange={val => updateField('stream', val)}
            />

            <EntityPicker
              kind="degree"
              name="Degree"
              required
              value={values.degree_id}
              error={fieldErrors.degree_id}
              onChange={val => updateField('degree_id', val)}
            />

            <EntityPicker
              kind="discipline"
              name="Discipline"
              required
              filters={{ stream_id: values.stream }}
              value={values.discipline_id}
              error={fieldErrors.discipline_id}
              onChange={val => updateField('discipline_id', val)}
            />

            <div className="grid gap-1 text-sm font-medium">
              <label htmlFor={durationInputId}>Standard duration in months</label>
              <input
                id={durationInputId}
                type="number"
                inputMode="numeric"
                min={1}
                max={600}
                step={1}
                placeholder="e.g. 36"
                aria-invalid={fieldErrors.standard_duration_months ? 'true' : undefined}
                aria-describedby={fieldErrors.standard_duration_months ? `${durationInputId}-error` : undefined}
                className={input + (fieldErrors.standard_duration_months ? ' cms-input-error' : '')}
                value={values.standard_duration_months}
                onChange={e => updateField('standard_duration_months', e.target.value)}
              />
              {values.standard_duration_months && /^\d+$/.test(String(values.standard_duration_months).trim()) && Number(values.standard_duration_months) > 0 && (
                <small className="font-normal text-[var(--cms-text-secondary)]">
                  Preview: {formatDurationReview(values.standard_duration_months)}
                </small>
              )}
              <span className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5].map(yr => (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={Number(values.standard_duration_months) === yr * 12}
                    className="rounded-md border border-[var(--cms-border)] px-2 py-0.5 text-xs aria-pressed:bg-[var(--cms-action-green)] aria-pressed:text-white"
                    onClick={() => updateField('standard_duration_months', String(yr * 12))}
                  >
                    {yr} yr
                  </button>
                ))}
              </span>
              {fieldErrors.standard_duration_months && (
                <p id={`${durationInputId}-error`} aria-live="polite" className="text-xs font-medium text-[var(--cms-error-text)]">
                  {fieldErrors.standard_duration_months}
                </p>
              )}
            </div>

            <div className="grid gap-1 text-sm font-medium">
              <label htmlFor={slugInputId}>Page URL *</label>
              <input
                id={slugInputId}
                type="text"
                required
                aria-required="true"
                aria-invalid={fieldErrors.slug ? 'true' : undefined}
                className={input + (fieldErrors.slug ? ' cms-input-error' : '')}
                value={values.slug}
                onChange={e => updateField('slug', e.target.value)}
              />
              {values.slug && (
                <small className="font-normal text-[var(--cms-text-secondary)]">Public page URL: /courses/{values.slug}</small>
              )}
              {fieldErrors.slug && (
                <p className="text-xs font-medium text-[var(--cms-error-text)]">{fieldErrors.slug}</p>
              )}
            </div>

            <div className="grid gap-1 text-sm font-medium md:col-span-2">
              <label htmlFor={overviewInputId}>Course overview</label>
              <textarea
                id={overviewInputId}
                rows={3}
                className={'cms-input w-full min-h-20 p-3 text-sm'}
                value={values.overview}
                onChange={e => updateField('overview', e.target.value)}
              />
            </div>

            <div className="grid gap-1 text-sm font-medium">
              <label htmlFor={proposalTitleId}>Proposal title</label>
              <input
                id={proposalTitleId}
                type="text"
                maxLength={255}
                className={input}
                value={proposalTitle}
                onChange={e => setProposalTitle(e.target.value)}
                placeholder="Add course — B.Sc Computer Science"
              />
            </div>

            <div className="grid gap-1 text-sm font-medium">
              <label htmlFor={noteInputId}>Change note</label>
              <input
                id={noteInputId}
                type="text"
                maxLength={500}
                className={input}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Optional note for reviewers"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cms-border)] pt-3">
            <Link
              href={workflowUrl('course', { ...(values.title.trim() ? { title: values.title.trim() } : {}), ...(collegeScopeId ? { from_college: collegeScopeId } : {}) })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cms-text-secondary)] underline underline-offset-2 hover:text-[var(--cms-text-primary)]"
            >
              <span>Open full course editor in a new tab</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={button} disabled={busy} onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className={primary} disabled={busy}>
                {busy ? 'Saving course draft…' : 'Save course draft'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
