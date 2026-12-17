'use client';

import { MAX_COLLEGE_COURSES } from './collegeLimits';
import Link from 'next/link';
import { useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { studioApi } from '@/lib/studioApi';
import { StudioUserContext } from '../StudioShell';
import CampusMedia, { MediaPreview } from './CampusMedia';
import { ProposalEditor } from './GuidedForm';
import { FeeBreakdownTableReview, readFeeFollowupQueue } from './FeeBreakdownEditor';
import DependencySummary from './DependencySummary';
import CreateCourseDrawer from './CreateCourseDrawer';
import { refreshAllDependencies } from './dependencyRefresh';
import {
  readDependencyScope,
  saveOfferingResumeHandoff,
  writeDependencyScope,
} from './dependencyStorage';
import Publication from './Publication';
import { ROOT, fieldLabel, label, reviewValue, rowLabel } from './forms';
import { formatOfferingReviewHeading } from './offeringCardModel';
import {
  DOMAIN_HELP_TEXT,
  formatActionRecordLabel,
  formatProposalOrigin,
  formatProposalStatus,
} from './presentation';
import { buildProposalReviewSections } from './reviewSections';
import { ErrorMessage, Heading, Loading, Status, VerificationBadge, button, catalogQuery, dateTimeLabel, input, panel, primary, recordUrl, table, useCatalog, workflowUrl } from './shared';

function Evidence({ rows }) {
  return rows.length ? <ul className="space-y-2">{rows.map(row => <li key={row.id}>
    {row.url ? <a className="font-medium underline" target="_blank" rel="noreferrer" href={row.url}>{row.document_key}</a>
      : <span className="font-medium">{row.document_key}</span>}
    <p className="text-sm text-[var(--cms-text-secondary)]">{[row.source, label(row.source_status), row.page && 'Page ' + row.page, row.section, row.table,
      row.row && 'Row ' + row.row, row.column && 'Column ' + row.column, row.locator].filter(Boolean).join(' · ')}</p>
  </li>)}</ul> : <p className="text-sm text-[var(--cms-text-secondary)]">No supporting documents are attached yet.</p>;
}

export default function ProposalDetail({ id }) {
  const username = useContext(StudioUserContext);
  const router = useRouter();
  const query = useCatalog('/' + id);
  const proposal = query.data;
  const targets = useMemo(() => proposal?.payload.targets || [], [proposal?.payload.targets]);
  const locatorIds = [...new Set(targets.flatMap(record =>
    Object.values(record.claims).flatMap(claim => claim.links?.map(link => link.locator_id) || [])))];
  const sources = useCatalog(locatorIds.length ? catalogQuery({ resource: 'locators', ids: locatorIds.join(','), limit: 100 }) : null);
  const [edit, setEdit] = useState(false);
  const [note, setNote] = useState('');
  const [directOpen, setDirectOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [directStage, setDirectStage] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(null);

  const depScopeId = proposal?.id ? `proposal:${proposal.id}` : null;
  const [dependencies, setDependencies] = useState([]);
  const [depStorageUnavailable, setDepStorageUnavailable] = useState(false);
  const [refreshingDeps, setRefreshingDeps] = useState(false);
  const [refreshDepError, setRefreshDepError] = useState(null);
  const [courseDrawerOpen, setCourseDrawerOpen] = useState(false);
  const [pendingResumeDepId, setPendingResumeDepId] = useState(null);

  useEffect(() => {
    if (!username || !depScopeId) {
      setDependencies([]);
      return;
    }
    setDependencies(readDependencyScope(username, depScopeId).dependencies);
  }, [username, depScopeId, edit]);

  const campusTarget = useMemo(() => targets.find(t => t.kind === 'campus'), [targets]);
  const hasCapacity = campusTarget && !targets.some(t => t.kind === 'fee_schedule')
    ? targets.filter(t => t.kind === 'offering').length < MAX_COLLEGE_COURSES
    : targets.length < 5;
  const isCollegeOrOfferingProposal = useMemo(
    () => targets.some(t => t.kind === 'campus' || t.kind === 'offering'),
    [targets]
  );

  const queuedFeeCount = useMemo(() => {
    if (!username) return 0;
    let total = 0;
    for (const off of targets.filter(t => t.kind === 'offering')) {
      const q = readFeeFollowupQueue(username, off.object_key);
      if (q?.rows?.length) total += q.rows.length;
    }
    return total;
  }, [username, targets]);

  const persistDeps = (nextDeps) => {
    setDependencies(nextDeps);
    if (username && depScopeId) {
      const res = writeDependencyScope(username, depScopeId, nextDeps, {
        collegeTitle: proposal?.title || '',
        proposalId: proposal?.id || null,
        campusKey: campusTarget?.object_key || null,
        workflow: campusTarget ? 'college' : 'offering',
      });
      setDepStorageUnavailable(Boolean(res.storageUnavailable));
    }
  };

  async function handleRefreshDependencies() {
    if (!dependencies.length) {
      query.retry();
      return;
    }
    setRefreshingDeps(true);
    setRefreshDepError(null);
    try {
      const { dependencies: nextDeps, errors } = await refreshAllDependencies(dependencies, studioApi.catalogV2);
      persistDeps(nextDeps);
      if (errors.length > 0) setRefreshDepError(errors[0]);
    } catch (err) {
      setRefreshDepError(err);
    } finally {
      setRefreshingDeps(false);
    }
  }

  function handleUpdateDependencyPrep(localId, patch) {
    const nextDeps = dependencies.map(d => (
      d.localId === localId ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
    ));
    persistDeps(nextDeps);
  }

  function handleRemoveDependency(localId) {
    persistDeps(dependencies.filter(d => d.localId !== localId));
  }

  function handleResumeDependency(dep) {
    if (!dep?.publishedCourseKey) return;
    const isEditableDraft = proposal?.capabilities?.edit && ['DRAFT', 'CHANGES_REQUESTED'].includes(proposal?.status);
    if (proposal?.status === 'PUBLISHED' && campusTarget) {
      const handoffId = saveOfferingResumeHandoff(username, dep, {
        campusKey: campusTarget.object_key,
        collegeTitle: proposal.reference_labels?.[campusTarget.object_key] || proposal.title,
      });
      router.push(workflowUrl('offering', {
        campus_id: campusTarget.object_key,
        course_id: dep.publishedCourseKey,
        ...(handoffId ? { resume_dep: handoffId } : {}),
      }));
      return;
    }
    if (isEditableDraft && hasCapacity) {
      setPendingResumeDepId(dep.localId);
      setEdit(true);
      return;
    }
    setNotice(
      !hasCapacity
        ? `This college proposal already has the maximum items for one submission. Your prepared details for "${dep.publishedCourseLabel || dep.courseTitle}" stay saved locally so you can submit them as an offering once the college is published.`
        : `This college proposal is currently ${formatProposalStatus(proposal?.status).toLowerCase()}. Your prepared details for "${dep.publishedCourseLabel || dep.courseTitle}" stay saved locally until the college is published.`
    );
  }

  async function runOwnerDirectPublish() {
    const reason = overrideReason.trim();
    if (busy || reason.length < 5) return;
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      setDirectStage('Publishing proposal…');
      const pub = await studioApi.catalogV2('/' + id, {
        operation: 'owner_direct_publish',
        payload_hash: proposal.payload_hash,
        idempotency_key: 'owner-' + id + '-' + proposal.payload_hash.slice(0, 12),
        override_reason: reason,
      });
      if (pub.status === 'CONFLICT') {
        setDirectOpen(false);
        query.retry();
        return;
      }
      if (pub.release_pending) {
        setDirectStage('Preparing release snapshot…');
        const prepared = await studioApi.catalogV2('', { operation: 'prepare', position: pub.position });
        setDirectStage('Delivering projection…');
        const delivered = await studioApi.catalogV2('', { operation: 'deliver', position: pub.position });
        if (delivered.complete === false) {
          throw new Error('Projection delivery is still pending. Complete release sync in the Publication panel below.');
        }
        setDirectStage('Activating live catalog release…');
        await studioApi.catalogV2('', { operation: 'activate', release_key: prepared.release });
      }
      setDirectOpen(false);
      setOverrideReason('');
      setNotice('Published and activated on the live catalog (generation #' + pub.position + ').');
      query.retry();
    } catch (failure) {
      setError(failure);
      query.retry();
    } finally {
      setDirectStage('');
      setBusy(false);
    }
  }

  async function run(operation, body = {}) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      const next = await studioApi.catalogV2('/' + id, { operation, ...body });
      setEdit(false);
      setNote('');
      if (operation === 'reconcile' && next.id !== proposal.id) router.push(ROOT + '/' + next.id);
      else {
        setNotice(operation === 'publish' ? 'Publication committed. The website changes after an eligible release is activated.' : 'Proposal updated.');
        query.retry();
      }
    } catch (failure) {
      setError(failure);
      if (failure.status === 409) query.retry();
    } finally {
      setBusy(false);
    }
  }

  async function saveProposalChanges({ title, summary_note, payload, payload_hash }) {
    const operation = status === 'DRAFT' ? 'edit' : 'reconcile';
    const next = await studioApi.catalogV2('/' + id, {
      operation,
      guided: true,
      title,
      summary_note,
      payload,
      payload_hash,
    });
    setEdit(false);
    setNote('');
    setError(null);
    if (operation === 'reconcile' && next.id !== proposal.id) {
      router.push(ROOT + '/' + next.id);
    } else {
      setNotice('Draft changes saved.');
      query.retry();
    }
  }

  if (query.loading && !proposal) return <Loading>Loading proposal…</Loading>;
  if (query.error) return <ErrorMessage error={query.error} retry={query.retry} />;
  if (!proposal) return null;
  const { capabilities, status } = proposal;
  const mediaTarget = targets.length === 1 && targets[0].kind === 'campus' && targets[0].action === 'update'
    && targets[0].fields.campus_gallery && Object.keys(targets[0].fields).every(k => ['campus_gallery', 'campus_image', 'youtube_url'].includes(k))
    ? targets[0] : null;
  const editable = capabilities.edit && ['DRAFT', 'CHANGES_REQUESTED'].includes(status);
  const referenceLabels = { ...(proposal.reference_labels || {}) };
  for (const rec of targets) {
    const computed = rowLabel(rec, referenceLabels);
    if (computed && computed !== 'Catalog record' && !referenceLabels[rec.object_key]) {
      referenceLabels[rec.object_key] = computed;
    }
  }
  const proposalSections = buildProposalReviewSections({
    targets,
    names: referenceLabels,
    currency: targets.find(t => t.kind === 'fee_schedule')?.fields?.currency || 'INR',
  });
  const hasAnyEvidence = proposalSections.supportingDocs.coveredFields > 0;
  const history = [
    ['Draft created', proposal.created_at, proposal.created_by],
    ['Submitted for independent review', proposal.submitted_at],
    ['Review decision recorded', proposal.reviewed_at, proposal.reviewer],
    ['Publication committed', proposal.published_at],
  ].filter(([, at]) => at);
  return <div className="space-y-5">
    <Heading title={proposal.title} description={proposal.summary_note || undefined}>
      <Link href={ROOT} className={button}>All proposals</Link>
      {editable && <button type="button" className={edit ? button : primary} aria-expanded={edit} onClick={() => setEdit(value => !value)}>
        {edit ? 'Close draft editor' : status === 'DRAFT' ? 'Edit draft' : 'Revise proposal'}</button>}
    </Heading>
    <section className={panel + ' flex flex-wrap items-center gap-x-6 gap-y-3 text-sm'} aria-label="Proposal summary">
      <Status>{status}</Status>
      <VerificationBadge status={hasAnyEvidence ? 'PARTIALLY_VERIFIED' : 'UNVERIFIED'} />
      <span>Created by {proposal.created_by || 'Unknown'}</span>
      <span>Source: {formatProposalOrigin(proposal.origin)}</span>
      {proposal.reviewer && <span>Reviewer: {proposal.reviewer}</span>}
      {proposal.parent_id && <Link href={ROOT + '/' + proposal.parent_id} className="underline">Previous revision</Link>}
    </section>
    <ErrorMessage error={error} />
    {notice && <p className={panel} role="status">{notice}</p>}
    {proposal.conflict && <section className={panel} role="alert">
      <h2 className="font-semibold">A record changed after this proposal was prepared</h2>
      <p className="mt-2 text-sm">Open the latest record and compare its values before proposing the change again.</p>
      {capabilities.advanced && <Link href={ROOT + '/advanced'} className={button + ' mt-3'}>Inspect conflict in Advanced Operations</Link>}
    </section>}
    {!edit && mediaTarget && <section className={panel}><MediaPreview gallery={mediaTarget.fields.campus_gallery} /></section>}
    {edit ? (
      <div className="space-y-4">
        {proposal.review_note && (
          <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" aria-label="Reviewer feedback">
            <p className="font-semibold">Reviewer feedback</p>
            <p className="mt-1 whitespace-pre-wrap">{proposal.review_note}</p>
          </section>
        )}
        {mediaTarget ? <CampusMedia key={proposal.payload_hash} canEdit proposal={proposal} onSave={saveProposalChanges}
          row={{ public_key: mediaTarget.object_key, latest: mediaTarget.base_version_id,
            fields: { ...proposal.base_snapshot[mediaTarget.object_key].fields, ...mediaTarget.fields } }} /> : <ProposalEditor
          proposal={proposal}
          onSave={saveProposalChanges}
          onCancel={() => { setPendingResumeDepId(null); setEdit(false); }}
          onReloadLatest={() => { setPendingResumeDepId(null); setEdit(false); query.retry(); }}
          autoResumeDepId={pendingResumeDepId}
          onAutoResumeHandled={() => setPendingResumeDepId(null)}
        />}
      </div>
    ) : <>
    {isCollegeOrOfferingProposal && (dependencies.length > 0 || queuedFeeCount > 0) && (
      <DependencySummary
        username={username}
        collegeLabel={campusTarget ? (referenceLabels[campusTarget.object_key] || 'College details') : 'Proposal details'}
        collegeStatus={status}
        collegeProposalId={proposal.id}
        collegeReady={true}
        linkedPublishedCourses={targets
          .filter(t => t.kind === 'offering' && t.fields?.course_id)
          .map(t => ({
            key: t.object_key,
            title: referenceLabels[t.fields.course_id] || rowLabel(t, referenceLabels),
            subtitle: t.fields?.mode_code ? reviewValue('offering', 'mode_code', t.fields.mode_code, referenceLabels) : '',
          }))}
        dependencies={dependencies}
        queuedFeeCount={queuedFeeCount}
        canEdit={Boolean(capabilities.edit)}
        canResumeInCurrentForm={Boolean((editable && hasCapacity) || (status === 'PUBLISHED' && campusTarget))}
        refreshing={refreshingDeps}
        refreshError={refreshDepError}
        storageUnavailable={depStorageUnavailable}
        onRefreshAvailability={handleRefreshDependencies}
        onResumeDependency={handleResumeDependency}
        onUpdateDependencyPrep={handleUpdateDependencyPrep}
        onRemoveDependency={handleRemoveDependency}
        onOpenCreateCourse={capabilities.edit ? () => setCourseDrawerOpen(true) : null}
      />
    )}
    <section className={panel + ' space-y-4'} aria-label="Proposed changes">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Proposed changes</h2>
        <span className="text-xs text-[var(--cms-text-secondary)]">
          {proposalSections.supportingDocs.coveredFields > 0
            ? `${proposalSections.supportingDocs.coveredFields} of ${proposalSections.supportingDocs.totalFields} fields backed by supporting references`
            : 'No supporting references attached yet'}
        </span>
      </div>

      {targets.length === 1 && targets[0].action === 'withdraw' && (
        <p className="text-sm text-[var(--cms-text-secondary)]">
          This proposal withdraws the active version of {rowLabel(targets[0], referenceLabels)} from the public catalog.
        </p>
      )}

      {proposalSections.institution.hasSection && (
        <div className="rounded-lg border border-[var(--cms-border)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Institution</h3>
            {proposalSections.institution.target && (proposalSections.institution.target.action !== 'create' || status === 'PUBLISHED') && (
              <Link href={recordUrl(proposalSections.institution.target.kind, proposalSections.institution.target.object_key)} className={button + ' !py-1 !px-2.5 !text-xs'}>
                Open record
              </Link>
            )}
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {proposalSections.institution.items.map(item => (
              <div key={item.key} className="min-w-0">
                <dt className="text-xs text-[var(--cms-text-secondary)]">{item.label}</dt>
                <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {proposalSections.campusAddress.hasSection && (
        <div className="rounded-lg border border-[var(--cms-border)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Campus and address</h3>
            {proposalSections.campusAddress.campusTarget && (proposalSections.campusAddress.campusTarget.action !== 'create' || status === 'PUBLISHED') && (
              <Link href={recordUrl('campus', proposalSections.campusAddress.campusTarget.object_key)} className={button + ' !py-1 !px-2.5 !text-xs'}>
                Open campus record
              </Link>
            )}
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {proposalSections.campusAddress.items.map(item => (
              <div key={item.key} className="min-w-0">
                <dt className="text-xs text-[var(--cms-text-secondary)]">{item.label}</dt>
                <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {proposalSections.contactInfo.hasSection && (
        <div className="rounded-lg border border-[var(--cms-border)] p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Contact information</h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            {proposalSections.contactInfo.items.map(item => (
              <div key={item.key} className="min-w-0">
                <dt className="text-xs text-[var(--cms-text-secondary)]">{item.label}</dt>
                <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {proposalSections.courses.hasSection && (
        <div className="rounded-lg border border-[var(--cms-border)] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Courses</h3>
          {proposalSections.courses.items.map(sec => (
            <div key={sec.record.object_key} className="space-y-2 border-b border-[var(--cms-border)] pb-3 last:border-b-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[var(--cms-text-primary)]">{sec.heading}</h4>
                <div className="flex flex-wrap items-center gap-2">
                  <VerificationBadge status={Object.keys(sec.record.claims || {}).length > 0 ? 'PARTIALLY_VERIFIED' : 'UNVERIFIED'} />
                  {(sec.record.action !== 'create' || status === 'PUBLISHED') && (
                    <Link href={recordUrl(sec.record.kind, sec.record.object_key)} className={button + ' !py-1 !px-2.5 !text-xs'}>
                      Open record
                    </Link>
                  )}
                </div>
              </div>
              <dl className="grid gap-3 sm:grid-cols-2">
                {sec.items.map(item => (
                  <div key={item.key} className="min-w-0">
                    <dt className="text-xs text-[var(--cms-text-secondary)]">{item.label}</dt>
                    <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}

      {proposalSections.fees.hasSection && (
        <div className="rounded-lg border border-[var(--cms-border)] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Fee breakdown</h3>
          {proposalSections.fees.scheduleItems.length > 0 && (
            <dl className="grid gap-3 sm:grid-cols-2">
              {proposalSections.fees.scheduleItems.map(item => (
                <div key={item.key} className="min-w-0">
                  <dt className="text-xs text-[var(--cms-text-secondary)]">{item.label}</dt>
                  <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {proposalSections.fees.rows.length > 0 && (
            <FeeBreakdownTableReview
              rows={proposalSections.fees.rows}
              currency={proposalSections.fees.currency}
            />
          )}
        </div>
      )}

      {proposalSections.other.map(sec => (
        <div key={sec.record.object_key} className="rounded-lg border border-[var(--cms-border)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">{sec.heading}</h3>
            {(sec.record.action !== 'create' || status === 'PUBLISHED') && (
              <Link href={recordUrl(sec.record.kind, sec.record.object_key)} className={button + ' !py-1 !px-2.5 !text-xs'}>
                Open record
              </Link>
            )}
          </div>
          {sec.items.length > 0 && (
            <dl className="grid gap-3 sm:grid-cols-2">
              {sec.items.map(item => (
                <div key={item.key} className="min-w-0">
                  <dt className="text-xs text-[var(--cms-text-secondary)]">{item.label}</dt>
                  <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      ))}

      {proposalSections.additionalSettings.hasCustom && (
        <div className="rounded-lg border border-[var(--cms-border)] p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-[var(--cms-text-primary)]">Additional settings</h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            {proposalSections.additionalSettings.items.map(item => (
              <div key={item.key} className="min-w-0">
                <dt className="text-xs text-[var(--cms-text-secondary)]">{item.section} · {item.label}</dt>
                <dd className="break-words text-sm font-medium text-[var(--cms-text-primary)]">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <details className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3.5 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-[var(--cms-text-primary)]">
          Technical field comparisons &amp; audit details
        </summary>
        <div className="mt-3 space-y-4">
          {targets.map(record => {
            const headingText = record.kind === 'offering'
              ? formatOfferingReviewHeading(record, referenceLabels)
              : formatActionRecordLabel(record.action, record.kind, rowLabel(record, referenceLabels));
            return (
              <section key={record.object_key} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-medium">{headingText}</h4>
                  {(record.action !== 'create' || status === 'PUBLISHED') && (
                    <Link href={recordUrl(record.kind, record.object_key)} className={button + ' !py-1 !px-2.5 !text-xs'}>
                      Open record
                    </Link>
                  )}
                </div>
                {record.action === 'withdraw' && (
                  <p className="text-xs text-[var(--cms-text-secondary)]">This proposal withdraws the effective version of this record.</p>
                )}
                {Object.keys(record.fields).length > 0 && (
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
                      <tbody>
                        {Object.entries(proposal.differences[record.object_key] || {}).filter(([name]) => name !== 'path_hash').map(([name, diff]) => {
                          const claim = record.claims[name];
                          const proposalCurrency = targets.find(t => t.kind === 'fee_schedule' && t.object_key === record.fields?.schedule_id)?.fields?.currency
                            || targets.find(t => t.kind === 'fee_schedule')?.fields?.currency
                            || 'INR';
                          const beforeVal = record.action === 'create'
                            ? 'New record'
                            : reviewValue(record.kind, name, diff.before, referenceLabels, { currency: proposalCurrency });
                          const afterVal = reviewValue(record.kind, name, diff.after, referenceLabels, { currency: proposalCurrency });
                          return (
                            <tr key={name}>
                              <th scope="row">{fieldLabel(record.kind, name)}</th>
                              <td className="max-w-64 break-words">{beforeVal}</td>
                              <td className="max-w-64 break-words">{afterVal}</td>
                              <td>
                                {claim?.links?.length ? claim.links.map(link => {
                                  const source = sources.data?.results.find(item => item.id === link.locator_id);
                                  return (
                                    <p key={link.locator_id}>
                                      {source ? `${source.document_key} · ${source.locator}` : 'Supporting reference attached'} · {link.role}
                                    </p>
                                  );
                                }) : 'No supporting reference attached'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </details>
    </section>
    <section className={panel + ' space-y-3'}>
      <h2 className="text-lg font-semibold">Supporting documents</h2>
      <p className="text-xs text-[var(--cms-text-secondary)]">{DOMAIN_HELP_TEXT.supportingEvidence}</p>
      {sources.loading ? <Loading>Loading supporting documents…</Loading> : sources.error
        ? <ErrorMessage error={sources.error} retry={sources.retry} /> : <Evidence rows={sources.data?.results || []} />}
    </section>
    <div className="grid gap-5 xl:grid-cols-2">
      <section className={panel + ' space-y-3'}>
        <h2 className="text-lg font-semibold">Workflow history</h2>
        <ol className="space-y-2 border-l border-[var(--cms-border)] pl-4">{history.map(([event, at, actor]) =>
          <li key={event}><p className="text-sm font-medium">{event}</p>
            <p className="text-xs text-[var(--cms-text-muted)]">{dateTimeLabel(at)}{actor && ' · ' + actor}</p></li>)}</ol>
        {proposal.review_note && <p className="whitespace-pre-wrap rounded-lg bg-[var(--cms-surface-subtle)] p-3 text-sm">{proposal.review_note}</p>}
      </section>
      <section className={panel + ' space-y-3'}>
        <h2 className="text-lg font-semibold">Actions</h2>
        {status === 'DRAFT' && capabilities.edit && <button className={primary} type="button" disabled={busy || edit}
          onClick={() => run('submit', { guided: true })}>Submit for independent review</button>}
        {status === 'IN_REVIEW' && capabilities.review && <fieldset disabled={busy} className="space-y-3">
          <label className="grid gap-1 text-sm">Review note<textarea className={input} rows={3} value={note} onChange={event => setNote(event.target.value)} /></label>
          <div className="flex flex-wrap gap-2">{[['APPROVED', 'Approve'], ['CHANGES_REQUESTED', 'Request changes'], ['REJECTED', 'Reject']].map(([decision, text]) =>
            <button key={decision} className={decision === 'APPROVED' ? primary : button} type="button" disabled={!note.trim()}
              onClick={() => run('review', { decision, review_note: note })}>{text}</button>)}</div>
        </fieldset>}
        {status === 'IN_REVIEW' && !capabilities.review && <p className="text-sm">This proposal needs a scoped reviewer who did not contribute to it.</p>}
        {status === 'APPROVED' && capabilities.publish && <button className={primary} type="button" disabled={busy}
          onClick={() => run('publish', { payload_hash: proposal.payload_hash, idempotency_key: 'studio-' + id + '-' + proposal.payload_hash.slice(0, 12) })}>Publish approved proposal</button>}
        {status === 'APPROVED' && !capabilities.publish && <p className="text-sm">An authorized publisher can commit the approved proposal.</p>}
        {!['DRAFT', 'IN_REVIEW', 'APPROVED'].includes(status) && <p className="text-sm">Current status · {formatProposalStatus(status)}</p>}
        {status === 'DRAFT' && !capabilities.edit && <p className="text-sm">Submission requires the scoped catalog editor role.</p>}
        {capabilities.owner_direct_publish && proposal.origin === 'studio' && ['DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED'].includes(status) && (
          <div className="space-y-3 border-t border-[var(--cms-border)] pt-3">
            {!directOpen ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--cms-text-muted)]">Authorized owner exception</span>
                <button className={button} type="button" disabled={busy || edit} onClick={() => setDirectOpen(true)}>
                  Publish Directly
                </button>
              </div>
            ) : (
              <div className="space-y-3 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3" role="dialog" aria-label="Confirm direct publication">
                <p className="text-sm font-medium">Direct Owner Publication</p>
                <p className="text-xs text-[var(--cms-text-muted)]">
                  Bypasses independent reviewer and publisher separation for this manually managed studio proposal, then prepares, delivers, and activates the live release. Your account, timestamp, and reason are recorded in the audit log.
                </p>
                <label className="grid gap-1 text-sm">
                  Publication reason (minimum 5 characters)
                  <textarea className={input} rows={2} value={overrideReason} disabled={busy}
                    placeholder="e.g. Owner-verified initial college catalog entry"
                    onChange={event => setOverrideReason(event.target.value)} />
                </label>
                {directStage && <p className="text-xs font-medium" role="status">{directStage}</p>}
                <div className="flex flex-wrap gap-2">
                  <button className={primary} type="button" disabled={busy || overrideReason.trim().length < 5}
                    onClick={runOwnerDirectPublish}>
                    {busy ? 'Publishing…' : 'Confirm & Publish Live'}
                  </button>
                  <button className={button} type="button" disabled={busy}
                    onClick={() => { setDirectOpen(false); setDirectStage(''); }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
    {proposal.publication && <Publication position={proposal.publication.commit_position} />}
    </>}
    <CreateCourseDrawer
      open={courseDrawerOpen}
      collegeScopeId={depScopeId || ''}
      onClose={() => setCourseDrawerOpen(false)}
      onCreated={({ proposal: courseProp, courseObjectKey, courseTitle }) => {
        const targetFromResp = (courseProp?.targets || []).find(t => t.kind === 'course');
        const nextDep = {
          localId: crypto.randomUUID(),
          courseProposalId: courseProp?.id || null,
          courseObjectKey: targetFromResp?.object_key || courseObjectKey,
          courseTitle: targetFromResp?.label || courseTitle || courseProp?.title,
          lastKnownStatus: courseProp?.status || 'DRAFT',
          reviewNote: courseProp?.review_note || '',
          publishedCourseKey: null,
          publishedCourseLabel: null,
          verifiedActive: false,
          linkedToProposal: false,
          preparedOffering: null,
          preparedFees: null,
          updatedAt: new Date().toISOString(),
        };
        persistDeps([...dependencies, nextDep]);
        setNotice(`Course proposal #${courseProp?.id} ("${courseTitle}") created as a draft and linked to this college's dependency tracker.`);
      }}
    />
  </div>;
}
