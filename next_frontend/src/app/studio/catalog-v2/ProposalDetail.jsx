'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { studioApi } from '@/lib/studioApi';
import { DraftFields } from './GuidedForm';
import Publication from './Publication';
import { ROOT, fieldLabel, label, rowLabel } from './forms';
import { ErrorMessage, Heading, Loading, Status, button, catalogQuery, dateTimeLabel, formatValue, input, panel, primary, recordUrl, table, useCatalog } from './shared';

function Evidence({ rows }) {
  return rows.length ? <ul className="space-y-2">{rows.map(row => <li key={row.id}>
    {row.url ? <a className="font-medium underline" target="_blank" rel="noreferrer" href={row.url}>{row.document_key}</a>
      : <span className="font-medium">{row.document_key}</span>}
    <p className="text-sm">{[row.source, label(row.source_status), row.page && 'Page ' + row.page, row.section, row.table,
      row.row && 'Row ' + row.row, row.column && 'Column ' + row.column, row.locator].filter(Boolean).join(' · ')}</p>
  </li>)}</ul> : <p className="text-sm">No source locators are attached.</p>;
}

export default function ProposalDetail({ id }) {
  const router = useRouter();
  const query = useCatalog('/' + id);
  const proposal = query.data;
  const targets = proposal?.payload.targets || [];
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

  if (query.loading && !proposal) return <Loading>Loading proposal…</Loading>;
  if (query.error) return <ErrorMessage error={query.error} retry={query.retry} />;
  if (!proposal) return null;
  const { capabilities, status } = proposal;
  const editable = capabilities.edit && ['DRAFT', 'CHANGES_REQUESTED'].includes(status);
  const history = [
    ['Draft created', proposal.created_at, proposal.created_by],
    ['Submitted for independent review', proposal.submitted_at],
    ['Review decision recorded', proposal.reviewed_at, proposal.reviewer],
    ['Publication committed', proposal.published_at],
  ].filter(([, at]) => at);
  return <div className="space-y-5">
    <Heading title={proposal.title} description={proposal.summary_note || undefined}>
      <Link href={ROOT} className={button}>All proposals</Link>
      {editable && <button type="button" className={button} aria-expanded={edit} onClick={() => setEdit(value => !value)}>
        {edit ? 'Close draft editor' : status === 'DRAFT' ? 'Edit draft' : 'Revise proposal'}</button>}
    </Heading>
    <section className={panel + ' flex flex-wrap items-center gap-x-6 gap-y-3 text-sm'} aria-label="Proposal summary">
      <Status>{status}</Status><span>Created by {proposal.created_by || 'Unknown'}</span>
      <span>Origin {label(proposal.origin)}</span>
      {proposal.reviewer && <span>Reviewer {proposal.reviewer}</span>}
      {proposal.parent_id && <Link href={ROOT + '/' + proposal.parent_id} className="underline">Previous revision</Link>}
    </section>
    <ErrorMessage error={error} />
    {notice && <p className={panel} role="status">{notice}</p>}
    {proposal.conflict && <section className={panel} role="alert">
      <h2 className="font-semibold">A record changed after this proposal was prepared</h2>
      <p className="mt-2 text-sm">Open the latest record and compare its values before proposing the change again.</p>
      {capabilities.advanced && <Link href={ROOT + '/advanced'} className={button + ' mt-3'}>Inspect conflict in Advanced Operations</Link>}
    </section>}
    {edit && <section className={panel}><fieldset disabled={busy} className="space-y-4">
      <legend className="mb-2 text-lg font-semibold">Draft fields and evidence</legend>
      <DraftFields key={proposal.payload_hash} proposal={proposal} onSave={payload => run(status === 'DRAFT' ? 'edit' : 'reconcile', { payload, guided: true })} />
    </fieldset></section>}
    <section className={panel + ' space-y-4'} aria-label="Proposed changes">
      <h2 className="text-lg font-semibold">Proposed changes</h2>
      {targets.map(record => <section key={record.object_key} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium">{label(record.action)} {label(record.kind).toLowerCase()} · {rowLabel(record)}</h3>
          {(record.action !== 'create' || status === 'PUBLISHED') && <Link href={recordUrl(record.kind, record.object_key)} className={button}>Open record</Link>}
        </div>
        {record.action === 'withdraw' && <p>This proposal withdraws the effective version of this record.</p>}
        {Object.keys(record.fields).length > 0 && <div className="overflow-x-auto"><table className={table}>
          <thead><tr><th scope="col">Field</th><th scope="col">Current value</th><th scope="col">Proposed value</th><th scope="col">Evidence</th></tr></thead>
          <tbody>{Object.entries(proposal.differences[record.object_key] || {}).filter(([name]) => name !== 'path_hash').map(([name, diff]) => {
            const claim = record.claims[name];
            return <tr key={name}>
              <th scope="row">{fieldLabel(record.kind, name)}</th>
              <td className="max-w-64 break-words">{record.action === 'create' ? 'New record' : formatValue(proposal.reference_labels?.[diff.before] ?? diff.before)}</td>
              <td className="max-w-64 break-words">{formatValue(proposal.reference_labels?.[diff.after] ?? diff.after)}</td>
              <td>{claim?.links?.length ? claim.links.map(link => {
                const source = sources.data?.results.find(item => item.id === link.locator_id);
                return <p key={link.locator_id}>{source ? source.document_key + ' · ' + source.locator : 'Locator attached'} · {link.role}</p>;
              }) : 'No new locator'}</td>
            </tr>;
          })}</tbody>
        </table></div>}
      </section>)}
    </section>
    <section className={panel + ' space-y-3'}>
      <h2 className="text-lg font-semibold">Sources and evidence</h2>
      {sources.loading ? <Loading>Loading source locators…</Loading> : sources.error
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
        {!['DRAFT', 'IN_REVIEW', 'APPROVED'].includes(status) && <p className="text-sm">Current state · {label(status.toLowerCase())}</p>}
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
  </div>;
}
