'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, HardDrive, RefreshCw, Trash2 } from 'lucide-react';
import { FIELDS, ROOT, label } from './forms';
import { STUDY_YEAR_OPTIONS } from './presentation';
import {
  getRecommendedActions,
  mapCollegeProposalStatus,
  mapDependencyStatus,
} from './dependencyModel';
import { DependencyBadge, EntityPicker, button, input, primary } from './shared';
import FeeBreakdownEditor from './FeeBreakdownEditor';
import { createEmptyFeeComponent } from './feeModel';

const OFFERING_PREP_FIELDS = FIELDS.offering.filter(f => f.name !== 'campus_id' && f.name !== 'course_id');

function LocalPrepEditor({
  dep,
  initialTab = 'offering',
  onSaveOffering,
  onSaveFees,
  onClose,
}) {
  const [tab, setTab] = useState(initialTab);
  const [offering, setOffering] = useState(() => ({
    mode_code: 'full_time',
    delivery_variant_code: 'main',
    offering_status: 'active',
    official_title: '',
    duration_months: '',
    language_code: '',
    ...(dep.preparedOffering || {}),
  }));
  const [schedule, setSchedule] = useState(() => ({
    currency: 'INR',
    tariff_code: 'standard',
    study_year_scope: 'year-1',
    academic_year_id: '',
    cohort_year_id: '',
    fee_audience_id: '',
    effective_from: '',
    effective_to: '',
    ...(dep.preparedFees?.schedule || {}),
  }));
  const [feeRows, setFeeRows] = useState(() => (
    dep.preparedFees?.rows?.length
      ? dep.preparedFees.rows.map(r => ({ ...createEmptyFeeComponent(r), id: r.id || crypto.randomUUID() }))
      : [createEmptyFeeComponent()]
  ));

  return (
    <div className="mt-3 rounded-lg border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cms-border)] pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={tab === 'offering' ? primary + ' !py-1 !px-2.5 !text-xs' : button + ' !py-1 !px-2.5 !text-xs'}
            onClick={() => setTab('offering')}
          >
            Offering details (local)
          </button>
          <button
            type="button"
            className={tab === 'fees' ? primary + ' !py-1 !px-2.5 !text-xs' : button + ' !py-1 !px-2.5 !text-xs'}
            onClick={() => setTab('fees')}
          >
            Fee information (local)
          </button>
        </div>
        <button type="button" className="text-xs underline text-[var(--cms-text-secondary)] cursor-pointer" onClick={onClose}>
          Done
        </button>
      </div>

      {tab === 'offering' && (
        <div className="space-y-3">
          <p className="text-xs text-[var(--cms-text-muted)]">
            Prepare offering details for <strong>{dep.courseTitle || 'this course'}</strong> locally in this browser. They will be applied when the course is published and linked.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {OFFERING_PREP_FIELDS.map(field => {
              const val = offering[field.name] ?? '';
              if (field.kind) {
                return (
                  <EntityPicker
                    key={field.name}
                    kind={field.kind}
                    name={field.label}
                    value={val}
                    onChange={nextVal => setOffering(prev => ({ ...prev, [field.name]: nextVal }))}
                  />
                );
              }
              return (
                <label key={field.name} className="grid gap-1 text-xs font-medium">
                  <span>{field.label}</span>
                  {field.options ? (
                    <select
                      className={input}
                      value={val}
                      onChange={e => setOffering(prev => ({ ...prev, [field.name]: e.target.value }))}
                    >
                      <option value="">Choose…</option>
                      {field.options.map(([k, text]) => (
                        <option key={k} value={k}>{label(text)}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className={input}
                      type={field.type || 'text'}
                      value={val}
                      onChange={e => setOffering(prev => ({ ...prev, [field.name]: e.target.value }))}
                    />
                  )}
                </label>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={primary + ' !py-1.5 !px-3 !text-xs'}
              onClick={() => {
                onSaveOffering?.(dep.localId, offering);
                onClose?.();
              }}
            >
              Save local offering prep
            </button>
          </div>
        </div>
      )}

      {tab === 'fees' && (
        <div className="space-y-3">
          <p className="text-xs text-[var(--cms-text-muted)]">
            Prepare fee schedules and components for <strong>{dep.courseTitle || 'this course'}</strong> locally. They will only be submitted after the course is published and linked.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <EntityPicker
              kind="academic_year"
              name="Academic year"
              value={schedule.academic_year_id || ''}
              onChange={val => setSchedule(prev => ({
                ...prev,
                academic_year_id: val,
                cohort_year_id: prev.cohort_year_id || val,
              }))}
            />
            <EntityPicker
              kind="academic_year"
              name="Admission year"
              value={schedule.cohort_year_id || ''}
              onChange={val => setSchedule(prev => ({ ...prev, cohort_year_id: val }))}
            />
            <EntityPicker
              kind="fee_audience"
              name="Admission category / quota"
              value={schedule.fee_audience_id || ''}
              onChange={val => setSchedule(prev => ({ ...prev, fee_audience_id: val }))}
            />
            <label className="grid gap-1 text-xs font-medium">
              <span>Year of study</span>
              <select
                className={input}
                value={STUDY_YEAR_OPTIONS.some(([k]) => k === schedule.study_year_scope) ? schedule.study_year_scope : '__other__'}
                onChange={e => setSchedule(prev => ({
                  ...prev,
                  study_year_scope: e.target.value === '__other__' ? 'all' : e.target.value,
                }))}
              >
                {STUDY_YEAR_OPTIONS.map(([k, title]) => (
                  <option key={k} value={k}>{title}</option>
                ))}
                <option value="__other__">Other supported values</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-medium">
              <span>Currency</span>
              <input
                className={input}
                type="text"
                maxLength={3}
                value={schedule.currency || 'INR'}
                onChange={e => setSchedule(prev => ({ ...prev, currency: e.target.value.toUpperCase() }))}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              <span>Valid from</span>
              <input
                className={input}
                type="date"
                value={schedule.effective_from || ''}
                onChange={e => setSchedule(prev => ({ ...prev, effective_from: e.target.value }))}
              />
            </label>
          </div>
          <FeeBreakdownEditor
            rows={feeRows}
            scheduleValues={schedule}
            nonFeeTargetCount={1}
            maxTargets={5}
            onChangeRows={nextRows => setFeeRows(nextRows)}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={primary + ' !py-1.5 !px-3 !text-xs'}
              onClick={() => {
                onSaveFees?.(dep.localId, { schedule, rows: feeRows });
                onClose?.();
              }}
            >
              Save local fee prep
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Structured Dependency Summary & Local Preparation panel.
 * Displays college readiness, linked published courses, independent pending course dependencies,
 * locally prepared offering/fee entries, and remaining overflow/queued fees.
 */
export default function DependencySummary({
  username = '',
  collegeLabel = 'College details',
  collegeStatus = null,
  collegeProposalId = null,
  collegeReady = true,
  linkedPublishedCourses = [],
  dependencies = [],
  queuedFeeCount = 0,
  canEdit = true,
  canResumeInCurrentForm = true,
  refreshing = false,
  refreshError = null,
  storageUnavailable = false,
  onRefreshAvailability = null,
  onResumeDependency = null,
  onUpdateDependencyPrep = null,
  onRemoveDependency = null,
  onOpenCreateCourse = null,
  onResolveIssue = null,
}) {
  const [editingPrep, setEditingPrep] = useState(null); // { localId, tab }
  const [issueHelpId, setIssueHelpId] = useState(null);

  const collegeMeta = mapCollegeProposalStatus(collegeStatus, {
    hasRequiredFields: collegeReady,
    proposalId: collegeProposalId,
  });

  const hasLocalPrep = dependencies.some(
    dep => Boolean(dep.preparedOffering || dep.preparedFees?.rows?.length)
  );
  const hasAnythingToShow = Boolean(
    dependencies.length > 0 ||
    linkedPublishedCourses.length > 0 ||
    queuedFeeCount > 0 ||
    collegeProposalId
  );

  if (!hasAnythingToShow) return null;

  return (
    <section
      aria-label="College setup dependency summary"
      className="rounded-xl border border-[var(--cms-border-strong)] bg-[var(--cms-surface-subtle)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">
            College setup &amp; dependencies
          </h3>
          <p className="text-xs text-[var(--cms-text-muted)]">
            Track prerequisite courses awaiting approval without blocking your college setup or submitting invalid links.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onRefreshAvailability && (
            <button
              type="button"
              className={button + ' !px-2.5 !py-1.5 !text-xs'}
              disabled={refreshing}
              onClick={onRefreshAvailability}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
              <span>{refreshing ? 'Refreshing…' : 'Refresh availability'}</span>
            </button>
          )}
          {onOpenCreateCourse && canEdit && (
            <button
              type="button"
              className={button + ' !px-2.5 !py-1.5 !text-xs'}
              onClick={() => onOpenCreateCourse('')}
            >
              + Create missing course
            </button>
          )}
        </div>
      </div>

      {refreshError && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Could not refresh all prerequisite statuses ({refreshError.message || 'network error'}). Existing pending information has been preserved.
        </div>
      )}

      {storageUnavailable && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Browser local storage is unavailable in this session. Locally prepared offering or fee entries may not persist after a page reload.
        </div>
      )}

      <div className="divide-y divide-[var(--cms-border)] rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)]">
        {/* Row 1: College details */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
          <div className="min-w-0">
            <span className="font-medium text-[var(--cms-text-primary)]">{collegeLabel}</span>
            {collegeProposalId && (
              <span className="ml-2 text-xs text-[var(--cms-text-muted)]">Proposal #{collegeProposalId}</span>
            )}
          </div>
          <DependencyBadge
            tone={collegeMeta.tone}
            text={collegeMeta.badgeText}
            accessibleLabel={collegeMeta.accessibleLabel}
          />
        </div>

        {/* Row 2+: Linked published courses */}
        {linkedPublishedCourses.map(course => (
          <div key={course.key} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
            <div className="min-w-0">
              <span className="font-medium text-[var(--cms-text-primary)]">{course.title}</span>
              {course.subtitle && (
                <span className="ml-2 text-xs text-[var(--cms-text-muted)]">{course.subtitle}</span>
              )}
            </div>
            <DependencyBadge
              tone="green"
              text="Available"
              accessibleLabel={`Course ${course.title}: Available`}
            />
          </div>
        ))}

        {/* Row 3+: Independent pending course dependencies */}
        {dependencies.map(dep => {
          const statusMeta = mapDependencyStatus(dep);
          const actions = getRecommendedActions(dep, { canEdit, canResumeInCurrentForm });
          const isEditingThis = editingPrep?.localId === dep.localId;
          const isIssueOpen = issueHelpId === dep.localId;
          const hasPreparedOffering = Boolean(dep.preparedOffering);
          const hasPreparedFees = Boolean(dep.preparedFees?.rows?.length);

          return (
            <div key={dep.localId} className="px-3.5 py-3 text-sm space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--cms-text-primary)]">
                      {dep.publishedCourseLabel || dep.courseTitle || 'Pending course'}
                    </span>
                    {dep.courseProposalId && (
                      <span className="text-xs text-[var(--cms-text-muted)]">Course proposal #{dep.courseProposalId}</span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--cms-text-secondary)]">{statusMeta.explanation}</p>
                  {dep.publishedCourseLabel && dep.courseTitle && dep.publishedCourseLabel !== dep.courseTitle && (
                    <p className="text-xs text-amber-800">
                      Note: Published title (&ldquo;{dep.publishedCourseLabel}&rdquo;) differs from initial draft title (&ldquo;{dep.courseTitle}&rdquo;). Verify before linking.
                    </p>
                  )}
                </div>
                <DependencyBadge
                  tone={statusMeta.tone}
                  text={statusMeta.badgeText}
                  accessibleLabel={`${dep.courseTitle || 'Course'}: ${statusMeta.accessibleLabel}`}
                />
              </div>

              {/* Sub-rows for locally prepared offering & fees */}
              {(hasPreparedOffering || hasPreparedFees) && (
                <div className="ml-3 space-y-1.5 border-l-2 border-[var(--cms-border)] pl-3 text-xs">
                  {hasPreparedOffering && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[var(--cms-text-secondary)]">
                        Offering details ({[
                          dep.preparedOffering.mode_code && label(dep.preparedOffering.mode_code),
                          dep.preparedOffering.duration_months && `${dep.preparedOffering.duration_months} months`,
                        ].filter(Boolean).join(' · ') || 'configured'})
                      </span>
                      <DependencyBadge
                        tone="neutral"
                        text="Prepared locally"
                        accessibleLabel="Offering details: Prepared locally in this browser"
                      />
                    </div>
                  )}
                  {hasPreparedFees && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[var(--cms-text-secondary)]">
                        Fee information ({dep.preparedFees.rows.length} fee item{dep.preparedFees.rows.length === 1 ? '' : 's'})
                      </span>
                      <DependencyBadge
                        tone="neutral"
                        text="Prepared locally"
                        accessibleLabel="Fee information: Prepared locally in this browser"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Recommended next actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {actions.map(action => {
                  if (action.id === 'resume_pending_work' && onResumeDependency) {
                    return (
                      <button
                        key={action.id}
                        type="button"
                        className={primary + ' !px-2.5 !py-1 !text-xs'}
                        onClick={() => onResumeDependency(dep)}
                      >
                        {action.label}
                      </button>
                    );
                  }
                  if (action.id === 'view_proposal' && dep.courseProposalId) {
                    return (
                      <Link
                        key={action.id}
                        href={`${ROOT}/${dep.courseProposalId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={button + ' !px-2.5 !py-1 !text-xs'}
                      >
                        <span>View proposal</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    );
                  }
                  if (action.id === 'continue_editing' && dep.courseProposalId) {
                    return (
                      <Link
                        key={action.id}
                        href={`${ROOT}/${dep.courseProposalId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={button + ' !px-2.5 !py-1 !text-xs'}
                      >
                        <span>Continue editing</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    );
                  }
                  if (action.id === 'refresh_availability' && onRefreshAvailability) {
                    return (
                      <button
                        key={action.id}
                        type="button"
                        aria-label={`Refresh availability for ${dep.publishedCourseLabel || dep.courseTitle || 'course'}`}
                        className={button + ' !px-2.5 !py-1 !text-xs'}
                        disabled={refreshing}
                        onClick={onRefreshAvailability}
                      >
                        Refresh availability
                      </button>
                    );
                  }
                  if (action.id === 'resolve_issue') {
                    return (
                      <button
                        key={action.id}
                        type="button"
                        className={button + ' !px-2.5 !py-1 !text-xs border-rose-300 text-rose-900 hover:bg-rose-50'}
                        onClick={() => {
                          if (onResolveIssue) onResolveIssue(dep);
                          setIssueHelpId(prev => (prev === dep.localId ? null : dep.localId));
                        }}
                      >
                        Resolve issue
                      </button>
                    );
                  }
                  if (action.id === 'add_fees' && onUpdateDependencyPrep) {
                    return (
                      <button
                        key={action.id}
                        type="button"
                        className={button + ' !px-2.5 !py-1 !text-xs'}
                        onClick={() => setEditingPrep({ localId: dep.localId, tab: 'fees' })}
                      >
                        Add fees
                      </button>
                    );
                  }
                  return null;
                })}

                {onUpdateDependencyPrep && (
                  <button
                    type="button"
                    className={button + ' !px-2.5 !py-1 !text-xs'}
                    onClick={() => setEditingPrep(prev => (
                      prev?.localId === dep.localId ? null : { localId: dep.localId, tab: 'offering' }
                    ))}
                  >
                    {isEditingThis ? 'Close local prep' : 'Prepare offering / fees locally'}
                  </button>
                )}

                {onRemoveDependency && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--cms-text-muted)] hover:bg-rose-50 hover:text-rose-800 cursor-pointer"
                    aria-label={`Remove pending dependency ${dep.courseTitle || ''}`}
                    onClick={() => onRemoveDependency(dep.localId)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              {isIssueOpen && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-950 space-y-2">
                  <p className="font-semibold">How to resolve this prerequisite issue:</p>
                  <p>{statusMeta.explanation}</p>
                  <div className="flex flex-wrap gap-2">
                    {dep.courseProposalId && statusMeta.key !== 'missing' && statusMeta.key !== 'inaccessible' && (
                      <Link
                        href={`${ROOT}/${dep.courseProposalId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={button + ' !py-1 !px-2.5 !text-xs'}
                      >
                        Open course proposal #{dep.courseProposalId}
                      </Link>
                    )}
                    {onOpenCreateCourse && statusMeta.key !== 'inaccessible' && (
                      <button
                        type="button"
                        className={button + ' !py-1 !px-2.5 !text-xs'}
                        onClick={() => onOpenCreateCourse(dep.courseTitle || '')}
                      >
                        Create replacement course proposal
                      </button>
                    )}
                    {onRemoveDependency && (
                      <button
                        type="button"
                        className={button + ' !py-1 !px-2.5 !text-xs'}
                        onClick={() => onRemoveDependency(dep.localId)}
                      >
                        Remove from college dependencies
                      </button>
                    )}
                  </div>
                </div>
              )}

              {isEditingThis && onUpdateDependencyPrep && (
                <LocalPrepEditor
                  dep={dep}
                  initialTab={editingPrep.tab}
                  onClose={() => setEditingPrep(null)}
                  onSaveOffering={(localId, preparedOffering) => onUpdateDependencyPrep(localId, { preparedOffering })}
                  onSaveFees={(localId, preparedFees) => onUpdateDependencyPrep(localId, { preparedFees })}
                />
              )}
            </div>
          );
        })}

        {/* Row 4: Remaining fees / split batch queue */}
        {queuedFeeCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
            <div>
              <span className="font-medium text-[var(--cms-text-primary)]">Remaining fees</span>
              <span className="ml-2 text-xs text-[var(--cms-text-muted)]">
                {queuedFeeCount} fee item{queuedFeeCount === 1 ? '' : 's'} queued for follow-up submission
              </span>
            </div>
            <DependencyBadge
              tone="amber"
              text="Pending publication"
              accessibleLabel="Remaining fees: Pending publication of prerequisite records"
            />
          </div>
        )}
      </div>

      {/* Explicit browser-local persistence notice */}
      {(hasLocalPrep || dependencies.length > 0) && (
        <div className="flex items-start gap-2 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] px-3 py-2 text-xs text-[var(--cms-text-secondary)]">
          <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cms-text-muted)]" aria-hidden="true" />
          <p>
            <strong>Browser-local preparation{username ? ` (${username})` : ''}:</strong>{' '}
            Course proposals created above are saved as real drafts on the server, while unlinked offering details, fee preparations, and pending dependency links are stored locally in this browser for your account and this college only. They are not saved on the server until prerequisites are published and linked.
          </p>
        </div>
      )}
    </section>
  );
}
