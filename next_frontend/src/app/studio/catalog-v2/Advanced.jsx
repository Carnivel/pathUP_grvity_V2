'use client';

import { useEffect, useState } from 'react';
import { studioApi } from '@/lib/studioApi';
import Link from 'next/link';
import { ROOT } from './forms';
import { ErrorMessage, Heading, Loading, button, useCatalog } from './shared';

function Workspace({ capabilities }) {
  const [queue, setQueue] = useState([]);
  const [types, setTypes] = useState({});
  const [kind, setKind] = useState('course');
  const [target, setTarget] = useState(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [text, setText] = useState(JSON.stringify({ targets: [] }, null, 2));
  const [resource, setResource] = useState('entities');
  const [rows, setRows] = useState([]);
  const [evidenceQuery, setEvidenceQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [position, setPosition] = useState('');
  const [source, setSource] = useState('');
  const [approval, setApproval] = useState('');

  const reload = async () => {
    const result = await studioApi.catalogV2();
    setQueue(result.results);
  };
  useEffect(() => {
    studioApi.catalogV2().then(result => setQueue(result.results)).catch(error => setNotice(error.message));
    studioApi.catalogV2('?resource=types').then(result => setTypes(result.results)).catch(error => setNotice(error.message));
  }, []);

  const open = async (id) => {
    const detail = await studioApi.catalogV2(`/${id}`);
    setTarget(detail);
    setText(JSON.stringify(detail.payload, null, 2));
  };

  const inspect = async (versionId) => {
    const query = new URLSearchParams({ resource });
    if (resource === 'entities') query.set('kind', kind);
    if (resource === 'locators' && evidenceQuery) query.set('q', evidenceQuery);
    if (resource === 'versions') {
      query.set('key', evidenceQuery);
      if (versionId) query.set('version_id', versionId);
    }
    const result = await studioApi.catalogV2(`?${query}`);
    setRows(result.results || [result]);
  };

  const activateRelease = async (releaseKey) => {
    try {
      await studioApi.catalogV2('', { operation: 'activate', release_key: releaseKey });
      await inspect();
      setNotice('Release activated');
    } catch (error) {
      setNotice(error.message);
    }
  };

  const runReleaseOperation = async (operation) => {
    try {
      const result = await studioApi.catalogV2('', { operation, position: Number(position) });
      if (resource === 'releases') await inspect();
      setNotice(operation === 'prepare' ? 'Release prepared' : result.complete ? 'Projection delivered' : 'More events remain to deliver');
    } catch (error) {
      setNotice(error.message);
    }
  };

  const registerSource = async (operation) => {
    try {
      const body = operation === 'review_source' ? { source: JSON.parse(source) } : { approval };
      const result = await studioApi.catalogV2('', { operation, ...body });
      if (result.approval) setApproval(result.approval);
      setNotice(operation === 'review_source' ? 'Source reviewed. Send the approval to the designated publisher.' : 'Approved source registered.');
    } catch (error) {
      setNotice(error.message);
    }
  };

  const run = async (operation, extra = {}) => {
    setNotice('');
    try {
      const updating = ['create', 'edit', 'reconcile'].includes(operation);
      const body = { operation, ...extra };
      if (updating) body.payload = JSON.parse(text);
      if (operation === 'create') Object.assign(body, { title, summary_note: note });
      if (operation === 'review') body.review_note = note;
      if (operation === 'publish') Object.assign(body, {
        payload_hash: target.payload_hash, idempotency_key: `studio-${target.id}-${target.payload_hash.slice(0, 12)}`,
      });
      const result = await studioApi.catalogV2(operation === 'create' ? '' : `/${target.id}`, body);
      if (operation === 'publish' && result.position) setPosition(String(result.position));
      await reload();
      if (result.id || target?.id) await open(result.id || target.id);
      setNotice(operation === 'publish' ? 'Educational publication committed' : 'Proposal updated');
    } catch (error) {
      setNotice(error.message);
      if (target?.id) studioApi.catalogV2(`/${target.id}`).then(setTarget).catch(() => {});
    }
  };

  const addTarget = (row) => {
    try {
      const payload = JSON.parse(text);
      const objectKey = row?.public_key || crypto.randomUUID();
      payload.targets.push({
        object_key: objectKey, kind, action: row ? 'update' : 'create',
        base_version_id: row?.latest || null, fields: {}, claims: {},
      });
      setText(JSON.stringify(payload, null, 2));
    } catch {
      setNotice('Correct the draft JSON before adding a target.');
    }
  };

  const linkCorrection = (reportId) => {
    try {
      const payload = JSON.parse(text);
      setText(JSON.stringify({ ...payload, correction_id: reportId }, null, 2));
      setNotice('Correction linked to the draft. Include the matching campus and reviewed target fields.');
    } catch {
      setNotice('Correct the draft JSON before linking the correction.');
    }
  };

  const btn = "rounded border border-[var(--cms-border)] px-3 py-2";
  const input = "rounded border border-[var(--cms-border)] bg-[var(--cms-surface)] p-2";
  return (
    <div className="space-y-5">
      <Heading title="Advanced Operations" description="Inspect raw proposal payloads, catalog versions, and publication controls.">
        <Link href={ROOT} className={button}>Educational Data</Link>
      </Heading>
      {notice && <p role="status">{notice}</p>}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-3">
          <h2 className="font-semibold">Proposals</h2>
          <button className={btn} type="button" onClick={() => { setTarget(null); setTitle(''); setNote(''); setText('{"targets": []}'); }}>New draft</button>
          <ul className="space-y-2">{queue.map(row => (
            <li key={row.id}><button className={btn} onClick={() => open(row.id).catch(error => setNotice(error.message))}>
              {row.title} · {row.status}
            </button></li>
          ))}</ul>
        </section>
        <section className="space-y-3 lg:col-span-2">
          <h2 className="font-semibold">{target?.title || 'New draft'}</h2>
          {!target && <label className="grid gap-1">Proposal title<input className={input} value={title} onChange={event => setTitle(event.target.value)} /></label>}
          <label className="grid gap-1">Change or review note<textarea className={input} value={note} onChange={event => setNote(event.target.value)} /></label>
          <label className="grid gap-1">Typed targets and field assertions<textarea className={input + ' font-mono'} rows={12} value={text} onChange={event => setText(event.target.value)} /></label>
          {target?.differences && <details><summary>Current and proposed values</summary><pre className="overflow-auto">{JSON.stringify(target.differences, null, 2)}</pre></details>}
          {target?.conflict && <details open><summary>Stale target versions</summary><pre className="overflow-auto">{JSON.stringify(target.conflict, null, 2)}</pre></details>}
          <div className="flex flex-wrap gap-2">
            {!target && capabilities.edit && <button className={btn} onClick={() => run('create')}>Save draft</button>}
            {target?.status === 'DRAFT' && capabilities.edit && <>
              <button className={btn} onClick={() => run('edit')}>Save changes</button>
              <button className={btn} onClick={() => run('submit')}>Submit for independent review</button>
            </>}
            {target?.status === 'IN_REVIEW' && target.capabilities?.review && <>
              <button className={btn} onClick={() => run('review', { decision: 'APPROVED' })}>Approve</button>
              <button className={btn} onClick={() => run('review', { decision: 'CHANGES_REQUESTED' })}>Request changes</button>
              <button className={btn} onClick={() => run('review', { decision: 'REJECTED' })}>Reject</button>
            </>}
            {target?.status === 'APPROVED' && capabilities.publish && <button className={btn} onClick={() => run('publish')}>Publish approved proposal</button>}
            {capabilities.edit && ['CONFLICT', 'CHANGES_REQUESTED'].includes(target?.status) &&
              <button className={btn} onClick={() => run('reconcile')}>Save as a new review revision</button>}
          </div>
        </section>
      </div>
      <section className="space-y-2">
        <h2 className="font-semibold">Catalog, evidence and publication history</h2>
        {capabilities.publish && <div className="flex flex-wrap gap-2">
          <input className={input} type="number" min="1" aria-label="Committed publication position" value={position} onChange={event => setPosition(event.target.value)} />
          <button className={btn} onClick={() => runReleaseOperation('prepare')}>Prepare release</button>
          <button className={btn} onClick={() => runReleaseOperation('deliver')}>Deliver projection</button>
        </div>}
        <div className="flex flex-wrap gap-2">
          <select className={input} aria-label="Inspect resource" value={resource} onChange={event => setResource(event.target.value)}>
            {Object.entries({ entities: 'Catalog entities', locators: 'Evidence locators', versions: 'Record versions',
              corrections: 'Correction reports', publications: 'Publications', releases: 'Sealed releases' }).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select className={input} aria-label="Entity type" value={kind} onChange={event => setKind(event.target.value)}>
            {Object.keys(types).sort().map(key => <option key={key} value={key}>{key.replaceAll('_', ' ')}</option>)}
          </select>
          <input className={input} aria-label="Document key or catalog UUID" value={evidenceQuery} onChange={event => setEvidenceQuery(event.target.value)} />
          <button className={btn} onClick={() => inspect().catch(error => setNotice(error.message))}>Inspect</button>
          <button className={btn} onClick={() => addTarget(null)}>Add a new typed target</button>
        </div>
        <p>Allowed fields · {(types[kind] || []).join(', ')}</p>
        <ul className="space-y-2">{rows.map((row, index) => (
          <li key={row.id || index}>
            {resource === 'entities' && <button className={btn} onClick={() => addTarget(row)}>Add to draft</button>}
            {resource === 'versions' && row.version_no && row.id && <button className={btn} onClick={() => inspect(row.id).catch(error => setNotice(error.message))}>View version {row.version_no}</button>}
            {resource === 'corrections' && <button className={btn} onClick={() => linkCorrection(row.id)}>Link correction to draft</button>}
            {capabilities.publish && resource === 'releases' && !row.activated_at && !row.invalidated_at && <button className={btn} onClick={() => activateRelease(row.release_key)}>Activate release {row.commit_position}</button>}
            <pre className="overflow-x-auto">{JSON.stringify(row, null, 2)}</pre>
          </li>
        ))}</ul>
      </section>
      <details className="space-y-2">
        <summary>Source authority registration</summary>
        <label className="grid gap-1">Source metadata JSON<textarea className={input} value={source} onChange={event => setSource(event.target.value)} /></label>
        {capabilities.review && <button className={btn} onClick={() => registerSource('review_source')}>Record independent source review</button>}
        <label className="grid gap-1">Signed source approval<textarea className={input} value={approval} onChange={event => setApproval(event.target.value)} /></label>
        {capabilities.publish && <button className={btn} onClick={() => registerSource('register_source')}>Register reviewed source</button>}
      </details>
    </div>
  );
}

export default function AdvancedOperations() {
  const { data, error, retry, loading } = useCatalog('?resource=capabilities');
  if (loading) return <Loading />;
  if (error) return <ErrorMessage error={error} retry={retry} />;
  if (!data?.advanced) return <Heading title="Advanced Operations unavailable" />;
  return <Workspace capabilities={data} />;
}
