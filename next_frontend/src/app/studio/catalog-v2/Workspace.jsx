'use client';

import Link from 'next/link';
import { useContext, useMemo, useState } from 'react';
import {
  ArrowRight, CheckCircle2, ClipboardList, Clock, Database,
  FileEdit, FileText, Plus, RotateCcw, Search, ShieldCheck, X,
} from 'lucide-react';
import { StudioUserContext } from '../StudioShell';
import { listUserDependencyScopes } from './dependencyStorage';
import { ROOT, WORKFLOWS, label } from './forms';
import {
  DOMAIN_HELP_TEXT,
  formatActionRecordLabel,
  formatProposalOrigin,
  formatProposalStatus,
  recordLabel,
} from './presentation';
import { DependencyBadge, ErrorMessage, Heading, Loading, Pager, Status, VerificationBadge, button, catalogQuery, dateLabel, input, panel, primary, table, useCatalog, workflowUrl } from './shared';

const statuses = ['DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'CONFLICT', 'REJECTED', 'SUPERSEDED'];
const limit = 20;

const SUMMARY_META = {
  DRAFT: { label: 'Drafts', sub: 'In preparation', icon: FileEdit },
  IN_REVIEW: { label: 'In Review', sub: 'Awaiting reviewer', icon: Clock },
  CHANGES_REQUESTED: { label: 'Changes Requested', sub: 'Needs revision', icon: RotateCcw },
  APPROVED: { label: 'Approved', sub: 'Ready to publish', icon: CheckCircle2 },
  PUBLISHED: { label: 'Committed', sub: 'Pre-release (not live yet)', icon: Database },
};

export function ProposalTable({ rows, empty = null }) {
  if (!rows.length) return empty || <div className="p-8 text-center text-sm text-[var(--cms-text-muted)]">No proposals match these filters.</div>;
  return <div className="overflow-x-auto"><table className={table}>
    <thead className="bg-[var(--cms-surface-subtle)]"><tr>
      <th scope="col">Proposal</th>
      <th scope="col">Targets</th>
      <th scope="col">Evidence</th>
      <th scope="col">Status</th>
      <th scope="col">Reviewer</th>
      <th scope="col">Updated</th>
    </tr></thead>
    <tbody>{rows.map(row => {
      const fields = row.targets.reduce((sum, item) => sum + item.fields, 0);
      const claims = row.targets.reduce((sum, item) => sum + item.claims, 0);
      const complete = fields > 0 && claims >= fields;
      return <tr key={row.id}>
        <td className="max-w-md">
          <Link className="font-semibold text-[var(--cms-text-primary)] underline-offset-4 hover:underline line-clamp-2" href={ROOT + '/' + row.id}>
            {row.title}
          </Link>
          <p className="mt-1 text-xs text-[var(--cms-text-muted)]">{[row.created_by, formatProposalOrigin(row.origin), dateLabel(row.created_at)].filter(Boolean).join(' · ')}</p>
        </td>
        <td className="min-w-[160px]">{row.targets.map(item => <div key={item.object_key} className="leading-snug">
          <span>{formatActionRecordLabel(item.action, item.kind)}</span>
          {item.label && item.label !== 'Catalog record' && <div className="text-xs text-[var(--cms-text-muted)] truncate max-w-[220px]">{item.label}</div>}
        </div>)}</td>
        <td className="whitespace-nowrap">
          {fields ? (
            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium cms-tabular ${
              complete ? 'bg-[#E8EEDC] text-[#1E2B18]' : 'bg-amber-50 text-amber-900'
            }`}>
              {claims} / {fields} fields
            </span>
          ) : '—'}
        </td>
        <td><Status>{row.status}</Status></td>
        <td className="whitespace-nowrap text-[var(--cms-text-secondary)]">{row.reviewer || '—'}</td>
        <td className="whitespace-nowrap text-[var(--cms-text-secondary)] cms-tabular">{dateLabel(row.updated_at)}</td>
      </tr>;
    })}</tbody>
  </table></div>;
}

export default function Workspace({ verification = false }) {
  const username = useContext(StudioUserContext);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ q: '', status: verification ? 'IN_REVIEW' : '', offset: 0 });
  const [newOpen, setNewOpen] = useState(false);
  const [vqFilters, setVqFilters] = useState({ kind: 'campus', status: 'UNVERIFIED', q: '', offset: 0 });
  const list = useCatalog(catalogQuery({ ...filters, limit }));
  const vq = useCatalog(verification ? catalogQuery({ resource: 'verification_queue', ...vqFilters, limit }) : null);
  const caps = list.data?.capabilities;
  const hasActiveFilter = Boolean(filters.q || (filters.status && (!verification || filters.status !== 'IN_REVIEW')));
  const localDependencyScopes = useMemo(() => (
    !verification && username ? listUserDependencyScopes(username) : []
  ), [verification, username]);

  function resetFilters() {
    setSearch('');
    setFilters({ q: '', status: verification ? 'IN_REVIEW' : '', offset: 0 });
  }

  const emptyState = hasActiveFilter ? (
    <div className="px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cms-surface-subtle)] text-[var(--cms-text-secondary)]">
        <Search size={20} aria-hidden />
      </div>
      <h2 className="text-base font-semibold text-[var(--cms-text-primary)]">No matching proposals found</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--cms-text-muted)]">
        Try adjusting your search query or status filter to see more educational data proposals.
      </p>
      <button type="button" className={button + ' mt-4'} onClick={resetFilters}>
        <X size={15} /> Reset filters
      </button>
    </div>
  ) : (
    <div className="px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--cms-surface-subtle)] text-[var(--cms-action-green)] border border-[var(--cms-border)]">
        <ClipboardList size={22} aria-hidden />
      </div>
      <h2 className="text-base font-semibold text-[var(--cms-text-primary)]">
        {verification ? 'No proposals waiting in this queue' : 'No educational proposals yet'}
      </h2>
      <p className="mx-auto mt-1.5 max-w-lg text-sm text-[var(--cms-text-muted)]">
        {verification
          ? 'Submitted proposals will appear here for independent review and supporting document verification.'
          : `Create your first proposal to add a college, course, campus course, or fee schedule. ${DOMAIN_HELP_TEXT.saveSubmitPublish}`}
      </p>
      {!verification && caps?.edit && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Link className={primary} href={workflowUrl('college')}><Plus size={15} /> Add College</Link>
          <Link className={button} href={workflowUrl('course')}><Plus size={15} /> Add Course</Link>
          <button type="button" className={button} onClick={() => setNewOpen(true)}>New Proposal</button>
        </div>
      )}
    </div>
  );

  return <div className="space-y-6">
    <Heading title={verification ? 'Verification' : 'Educational Data'}
      description={verification ? 'Inspect proposed changes and supporting documents before recording an independent decision.'
        : 'Draft catalog changes, send them for review, and publish approved updates to PathUp.'}>
      {caps?.edit && !verification && <button type="button" className={primary} aria-expanded={newOpen} aria-controls="new-proposal-options"
        onClick={() => setNewOpen(value => !value)}><Plus size={16} /> New Proposal</button>}
      {!verification && <Link className={button} href={ROOT + '/publication'}>Publication</Link>}
      {caps?.advanced && <Link className={button} href={ROOT + '/advanced'}>Advanced Operations</Link>}
      {verification && <Link className={button} href={ROOT + '/sources'}>Sources &amp; Evidence</Link>}
    </Heading>

    {caps?.edit && newOpen && <section id="new-proposal-options" aria-label="New proposal options" className={panel + ' space-y-4'}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--cms-text-primary)]">Choose a catalog workflow</h2>
        <button type="button" className="text-xs text-[var(--cms-text-muted)] hover:text-[var(--cms-text-primary)] cursor-pointer" onClick={() => setNewOpen(false)}>Close</button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {Object.entries(WORKFLOWS).map(([key, [title, description]]) => <Link key={key} href={workflowUrl(key)}
          className="group flex items-center justify-between gap-4 rounded-lg border border-[var(--cms-border)] p-3.5 hover:bg-[var(--cms-surface-subtle)] transition-colors">
          <div className="min-w-0">
            <p className="font-medium text-sm text-[var(--cms-text-primary)]">{title}</p>
            <p className="mt-0.5 text-xs text-[var(--cms-text-muted)]">{description}</p>
          </div>
          <ArrowRight className="shrink-0 text-[var(--cms-text-muted)] group-hover:text-[var(--cms-text-primary)]" size={16} aria-hidden />
        </Link>)}
        <Link className={button + ' justify-between'} href="/studio/colleges"><span>Update a college or institution</span><ArrowRight size={15} aria-hidden /></Link>
        <Link className={button + ' justify-between'} href="/studio/courses"><span>Update a course or offering</span><ArrowRight size={15} aria-hidden /></Link>
      </div>
    </section>}

    {localDependencyScopes.length > 0 && caps?.edit && (
      <section aria-label="Local college setup dependencies" className={panel + ' space-y-2.5'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--cms-text-primary)]">
              Pending course dependencies in this browser
            </h2>
            <p className="text-xs text-[var(--cms-text-muted)]">
              Browser-local preparations scoped to your account ({username}). Open a college setup to refresh availability and link published courses.
            </p>
          </div>
          <DependencyBadge tone="neutral" text="Browser-local" accessibleLabel="Stored locally in this browser" />
        </div>
        <ul className="divide-y divide-[var(--cms-border)] rounded-lg border border-[var(--cms-border)]">
          {localDependencyScopes.slice(0, 5).map(scope => (
            <li key={scope.scopeId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
              <div className="min-w-0">
                <span className="font-semibold text-[var(--cms-text-primary)]">{scope.collegeTitle || 'College setup'}</span>
                {scope.pendingTitles?.length > 0 && (
                  <span className="ml-2 text-[var(--cms-text-secondary)]">
                    Waiting on: {scope.pendingTitles.join(', ')}
                  </span>
                )}
              </div>
              <Link
                className={button + ' !py-1 !px-2.5 !text-xs'}
                href={scope.proposalId ? `${ROOT}/${scope.proposalId}` : workflowUrl('college')}
              >
                {scope.proposalId ? `Open proposal #${scope.proposalId}` : 'Resume college draft'}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )}

    {list.data && <section aria-label="Proposal counts" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {(verification ? ['IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED'] : ['DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED'])
        .map(state => {
          const meta = SUMMARY_META[state];
          const Icon = meta.icon;
          const active = filters.status === state;
          return <button type="button"
            className={`${panel} p-3.5 text-left transition-colors hover:bg-[var(--cms-surface-subtle)] cursor-pointer ${
              active ? 'ring-2 ring-[var(--cms-action-green)] border-transparent' : ''
            }`}
            key={state}
            onClick={() => setFilters(old => ({ ...old, status: old.status === state ? '' : state, offset: 0 }))}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--cms-text-secondary)]">{meta.label}</span>
              <Icon size={15} className="text-[var(--cms-text-muted)] shrink-0" aria-hidden />
            </div>
            <span className="mt-1.5 block text-2xl font-bold cms-tabular text-[var(--cms-text-primary)]">{list.data.counts[state] ?? 0}</span>
            <span className="mt-0.5 block text-[11px] text-[var(--cms-text-muted)]">{meta.sub}</span>
          </button>;
        })}
    </section>}

    <section className="overflow-hidden rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)] shadow-[0_1px_2px_rgba(24,38,20,0.03)]">
      <form className="flex flex-wrap items-end gap-3 border-b border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/40 p-4" onSubmit={event => {
        event.preventDefault();
        setFilters(old => ({ ...old, q: search.trim(), offset: 0 }));
      }}>
        <label className="grid w-full sm:w-auto sm:min-w-[240px] sm:max-w-md flex-1 gap-1 text-xs font-semibold text-[var(--cms-text-secondary)]">
          Search proposals
          <input className={input} type="search" maxLength={160} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by proposal title..." />
        </label>
        <label className="grid w-full sm:w-48 gap-1 text-xs font-semibold text-[var(--cms-text-secondary)]">
          Status
          <select className={input} value={filters.status} onChange={event => setFilters(old => ({ ...old, status: event.target.value, offset: 0 }))}>
            <option value="">All statuses</option>
            {statuses.map(state => <option value={state} key={state}>{formatProposalStatus(state)}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <button type="submit" className={button + ' h-9'}><Search size={15} /> Search</button>
          {hasActiveFilter && <button type="button" className={button + ' h-9'} onClick={resetFilters}><X size={15} /> Reset</button>}
        </div>
      </form>
      {list.loading ? <div className="p-4"><Loading>{verification ? 'Loading the review queue…' : 'Loading proposals…'}</Loading></div>
        : <>
          {list.error && <div className="p-4"><ErrorMessage error={list.error} retry={list.retry} /></div>}
          {!list.error && list.data && <>
            <ProposalTable rows={list.data.results} empty={emptyState} />
            <Pager count={list.data.count} limit={limit} offset={filters.offset} change={offset => setFilters(old => ({ ...old, offset }))} />
          </>}
        </>}
    </section>

    <div className="grid gap-3 sm:grid-cols-2">
      <Link className={panel + ' flex items-center justify-between gap-4 hover:bg-[var(--cms-surface-subtle)] transition-colors'} href={ROOT + '/sources'}>
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--cms-surface-subtle)] text-[var(--cms-action-green)] border border-[var(--cms-border)]">
            <FileText size={18} aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--cms-text-primary)]">Sources and Evidence</p>
            <p className="text-xs text-[var(--cms-text-muted)]">Register official source documents, locators, and publisher approvals.</p>
          </div>
        </div>
        <ArrowRight size={16} className="shrink-0 text-[var(--cms-text-muted)]" aria-hidden />
      </Link>
      {!verification && (
        <Link className={panel + ' flex items-center justify-between gap-4 hover:bg-[var(--cms-surface-subtle)] transition-colors'} href="/studio/verification">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--cms-surface-subtle)] text-[var(--cms-action-green)] border border-[var(--cms-border)]">
              <ShieldCheck size={18} aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--cms-text-primary)]">Verification Queue</p>
              <p className="text-xs text-[var(--cms-text-muted)]">Review submitted proposals and verify field-level source citations.</p>
            </div>
          </div>
          <ArrowRight size={16} className="shrink-0 text-[var(--cms-text-muted)]" aria-hidden />
        </Link>
      )}
    </div>
    {verification && (
      <section className={panel + ' space-y-4'} aria-label="Record verification queue">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--cms-text-primary)]">Record Verification Queue</h2>
            <p className="text-xs text-[var(--cms-text-muted)]">Identify unverified, pending, conflicting, or outdated records and attach or review evidence.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Record type"
              className={input + ' w-auto'}
              value={vqFilters.kind}
              onChange={e => setVqFilters(prev => ({ ...prev, kind: e.target.value, offset: 0 }))}
            >
              <option value="campus">Colleges</option>
              <option value="course">Courses</option>
              <option value="offering">{recordLabel('offering', 'plural')}</option>
              <option value="fee_schedule">{recordLabel('fee_schedule', 'plural')}</option>
            </select>
            <select
              aria-label="Verification state"
              className={input + ' w-auto'}
              value={vqFilters.status}
              onChange={e => setVqFilters(prev => ({ ...prev, status: e.target.value, offset: 0 }))}
            >
              <option value="">All states</option>
              <option value="UNVERIFIED">Unverified</option>
              <option value="missing_evidence">Missing evidence</option>
              <option value="PENDING_VERIFICATION">Pending verification</option>
              <option value="CONFLICTING">Conflicting</option>
              <option value="OUTDATED">Outdated</option>
              <option value="VERIFIED">Verified</option>
            </select>
          </div>
        </div>
        {vq.loading && <Loading>Loading verification queue…</Loading>}
        {vq.error && <ErrorMessage error={vq.error} retry={vq.retry} />}
        {vq.data && (
          <div className="overflow-x-auto">
            <table className={table}>
              <thead>
                <tr>
                  <th scope="col">Record</th>
                  <th scope="col">Verification</th>
                  <th scope="col">Unverified Fields</th>
                  <th scope="col">Last Verified</th>
                </tr>
              </thead>
              <tbody>
                {vq.data.results?.length ? vq.data.results.map(item => (
                  <tr key={item.version_id}>
                    <td>
                      <Link className="font-semibold hover:underline" href={`${ROOT}/records/${item.kind}/${item.object_key}`}>
                        {item.label}
                      </Link>
                    </td>
                    <td><VerificationBadge status={item.verification_status} /></td>
                    <td className="text-xs text-[var(--cms-text-muted)]">
                      {item.missing_evidence_fields?.length ? `${item.missing_evidence_fields.length} field(s)` : 'All verified'}
                    </td>
                    <td className="text-xs text-[var(--cms-text-secondary)]">
                      {item.last_verified_at ? dateLabel(item.last_verified_at) : 'Never'}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-sm text-[var(--cms-text-muted)]">
                      No {recordLabel(vqFilters.kind, 'plural').toLowerCase()} currently match this verification status.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <Pager count={vq.data.count} offset={vqFilters.offset} limit={limit} change={offset => setVqFilters(prev => ({ ...prev, offset }))} />
          </div>
        )}
      </section>
    )}
  </div>;
}
