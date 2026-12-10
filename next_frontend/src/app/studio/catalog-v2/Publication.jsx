'use client';

import { useState } from 'react';
import Link from 'next/link';
import { studioApi } from '@/lib/studioApi';
import { ROOT, label } from './forms';
import { ErrorMessage, Heading, Loading, button, catalogQuery, dateTimeLabel, panel, primary, table, useCatalog } from './shared';

function releaseState(row) {
  if (row.active) return 'Active on the public catalog';
  if (row.activated_at) return 'Previously activated';
  if (row.can_activate) return 'Ready to activate';
  if (row.delivered) return 'Delivered · awaiting eligible activation';
  if (row.release_key) return 'Release prepared · delivery ' + label(row.delivery.toLowerCase()).toLowerCase();
  return 'Publication committed · ready to prepare';
}

export default function Publication({ position }) {
  const caps = useCatalog('?resource=capabilities');
  const canPublish = caps.data?.publish;
  const releases = useCatalog(canPublish ? catalogQuery({ resource: 'publication_status', position }) : null);
  const history = useCatalog(!position && caps.data && !canPublish ? '?resource=releases' : null);
  const [busy, setBusy] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(null);
  async function run(operation, row, retry = false) {
    setBusy(row.position);
    setStatus('');
    setError(null);
    try {
      const result = await studioApi.catalogV2('', {
        operation, position: row.position, release_key: row.release_key, ...(retry ? { retry } : {}),
      });
      setStatus(operation === 'activate' ? 'Release activated.' : operation === 'prepare' ?
        'Release prepared.' : result.complete ? 'Search and cache projections delivered.' : 'Some delivery work is still pending.');
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(null);
      releases.retry();
    }
  }
  return <section className="space-y-4" aria-label="Publication and releases">
    {!position && <Heading title="Publication and releases" description="Prepare a committed change for the website, deliver its projections, then activate the eligible release.">
      <Link className={button} href={ROOT}>Educational Data</Link>
    </Heading>}
    {position && <h2 className="text-lg font-semibold">Publication and release</h2>}
    <ErrorMessage error={error || caps.error || releases.error || history.error} retry={releases.error ? releases.retry : history.error ? history.retry : undefined} />
    {status && <p role="status" className={panel}>{status}</p>}
    {(caps.loading || releases.loading || history.loading) && <Loading>Loading release status…</Loading>}
    {position && caps.data && !canPublish && <p className="text-sm">Publication committed at position {position}. Release controls require the scoped publisher role.</p>}
    {history.data && <div className={panel + ' overflow-x-auto'}><table className={table}>
      <thead><tr><th scope="col">Position</th><th scope="col">Release</th><th scope="col">Activated</th></tr></thead>
      <tbody>{history.data.results.map(row => <tr key={row.release_key}><td>{row.commit_position}</td><td>{row.release_key}</td>
        <td>{row.invalidated_at ? 'Invalidated' : dateTimeLabel(row.activated_at)}</td></tr>)}</tbody>
    </table>{!history.data.results.length && <p>No sealed releases are recorded.</p>}</div>}
    {releases.data && <div className={panel + ' overflow-x-auto'}><table className={table}>
      <thead><tr><th scope="col">Publication</th><th scope="col">Release status</th><th scope="col">Actions</th></tr></thead>
      <tbody>{releases.data.results.map(row => <tr key={row.position}>
        <td><Link href={ROOT + '/' + row.proposal_id} className="font-medium hover:underline">Proposal {row.proposal_id}</Link>
          <p>Position {row.position} · {dateTimeLabel(row.committed_at)}</p></td>
        <td><p className="font-medium">{releaseState(row)}</p>
          {row.release_key && <p className="mt-1 text-xs">Release {row.release_key}</p>}
          {row.prepared_at && <p className="text-xs">Prepared {dateTimeLabel(row.prepared_at)}</p>}
          {row.delivered && <p className="text-xs">Redis and Meilisearch delivery recorded</p>}
          {row.activated_at && <p className="text-xs">Activated {dateTimeLabel(row.activated_at)}</p>}
          {row.error && <p className="mt-1 text-xs text-rose-800">{row.error}</p>}
        </td>
        <td><div className="flex flex-wrap gap-2">
          {!row.release_key && <button type="button" disabled={busy !== null} className={button} onClick={() => run('prepare', row)}>Prepare release</button>}
          {row.release_key && !row.delivered && <button type="button" disabled={busy !== null} className={button}
            onClick={() => run('deliver', row, row.delivery === 'DEAD_LETTER')}>{row.error ? 'Retry delivery' : 'Deliver projections'}</button>}
          {row.can_activate && !row.active && <button type="button" disabled={busy !== null} className={primary}
            onClick={() => run('activate', row)}>Activate release</button>}
          {row.active && <Link href="/colleges" className={button}>Open public catalog</Link>}
        </div></td>
      </tr>)}</tbody>
    </table>{!releases.data.results.length && <p>No catalog publication events found.</p>}</div>}
  </section>;
}
