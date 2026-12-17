'use client';

import { useState } from 'react';
import Link from 'next/link';
import { studioApi } from '@/lib/studioApi';
import { ROOT, fieldLabel, label } from './forms';
import { recordLabel } from './presentation';
import { EntityPicker, ErrorMessage, Heading, Loading, Pager, button, catalogQuery, input, panel, primary, table, useCatalog } from './shared';

const limit = 20;

export default function Sources() {
  const capabilities = useCatalog('?resource=capabilities');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const locators = useCatalog(catalogQuery({ resource: 'locators', q: query, offset, limit }));
  return <div className="space-y-5">
    <Heading title="Supporting documents and references" description="Find registered brochure or website references for proposed details, and review or register official sources.">
      <Link href={ROOT} className={button}>Educational Data</Link>
    </Heading>
    <section className={panel + ' space-y-3'}>
      <h2 className="text-lg font-semibold">Registered supporting references</h2>
      <label className="grid max-w-lg gap-1 text-sm font-medium">Search document names, issuing authorities, or page references
        <input className={input} type="search" maxLength={100} value={query} onChange={event => { setQuery(event.target.value); setOffset(0); }} />
      </label>
      {locators.loading && <Loading />}
      <ErrorMessage error={locators.error || capabilities.error} retry={locators.error ? locators.retry : capabilities.retry} />
      {locators.data && <><div className="overflow-x-auto"><table className={table}>
        <thead><tr><th scope="col">Document</th><th scope="col">Supporting reference</th><th scope="col">Authority</th><th scope="col">Rights</th></tr></thead>
        <tbody>{locators.data.results.map(row => <tr key={row.id}>
          <td>{row.url ? <a className="underline" href={row.url} target="_blank" rel="noreferrer">{row.document_key}</a> : row.document_key}</td>
          <td>{[row.page && 'Page ' + row.page, row.section, row.table, row.row && 'Row ' + row.row,
            row.column && 'Column ' + row.column, row.locator].filter(Boolean).join(' · ')}</td>
          <td>{row.source} · {label(row.source_status)}</td><td>{label(row.rights)}</td>
        </tr>)}</tbody>
      </table>{!locators.data.count && <p className="p-3 text-sm text-[var(--cms-text-secondary)]">No supporting references matched this search.</p>}</div>
        <Pager count={locators.data.count} offset={offset} limit={limit} change={setOffset} /></>}
    </section>
    {capabilities.data?.publish && <LocatorForm reload={locators.retry} />}
    {(capabilities.data?.review || capabilities.data?.publish) && <AuthorityForm capabilities={capabilities.data} reload={locators.retry} />}
  </div>;
}

function LocatorForm({ reload }) {
  const [query, setQuery] = useState('');
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const documents = useCatalog(catalogQuery({ resource: 'documents', q: query, limit: 50 }));
  const coordinates = [['page', 'Page'], ['line_no', 'Line'], ['row_no', 'Row'], ['column_no', 'Column']];
  const change = (name, value) => setFields(old => ({ ...old, [name]: value }));
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      const numeric = ['document_id', ...coordinates.map(([name]) => name)];
      const locator = Object.fromEntries(Object.entries(fields).filter(([, value]) => value.trim()).map(([name, value]) =>
        [name, numeric.includes(name) ? Number(value) : value.trim()]));
      await studioApi.catalogV2('', { operation: 'register_locator', locator });
      setNotice('Evidence locator registered.');
      setFields({ document_id: fields.document_id });
      reload();
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  return <details className={panel}>
    <summary className="cursor-pointer font-semibold">Add a locator to a registered document</summary>
    <form className="mt-4 space-y-4" onSubmit={save}>
      <ErrorMessage error={error || documents.error} retry={documents.error ? documents.retry : undefined} />
      {notice && <p role="status">{notice}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">Find a registered document
          <input className={input} type="search" maxLength={100} value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-medium">Document
          <select className={input} required value={fields.document_id || ''} onChange={event => change('document_id', event.target.value)}>
            <option value="">{documents.loading ? 'Loading documents…' : 'Choose a document'}</option>
            {fields.document_id && !documents.data?.results.some(row => String(row.id) === fields.document_id) &&
              <option value={fields.document_id}>Selected document</option>}
            {documents.data?.results.map(row => <option key={row.id} value={row.id}>
              {row.document_key} · {row.content_sha256.slice(0, 8)}
            </option>)}
          </select>
        </label>
        {[['locator_key', 'Locator name'], ['section', 'Section'], ['table_label', 'Table'], ['anchor', 'Anchor'], ...coordinates]
          .map(([name, title]) => {
            const numeric = coordinates.some(([key]) => key === name);
            return <label className="grid gap-1 text-sm font-medium" key={name}>{title}
              <input className={input} required={name === 'locator_key'} type={numeric ? 'number' : 'text'}
                min={numeric ? 1 : undefined} maxLength={255}
                value={fields[name] || ''} onChange={event => change(name, event.target.value)} />
            </label>;
          })}
      </div>
      <button className={primary} disabled={busy} type="submit">Register locator</button>
    </form>
  </details>;
}

function AuthorityForm({ capabilities, reload }) {
  const fields = useCatalog(capabilities.review ? '?resource=types' : null);
  const [source, setSource] = useState({ source_kind: 'institution', rights_code: 'citation' });
  const [kind, setKind] = useState('campus');
  const [scopes, setScopes] = useState({});
  const [approval, setApproval] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const edit = (key, value) => setSource(old => ({ ...old, [key]: value }));
  const text = (name, title, type = 'text') => <label className="grid gap-1 text-sm font-medium">
    {title}<input className={input} type={type} required value={source[name] || ''} onChange={event => edit(name, event.target.value)} />
  </label>;
  async function send(event, operation) {
    event.preventDefault();
    setNotice('');
    setError(null);
    setBusy(true);
    try {
      const body = operation === 'review_source' ? { source: {
        ...source, review_due_at: new Date(source.review_due_at).toISOString(),
        trust_scope: Object.fromEntries(Object.entries(scopes).filter(([, names]) => names.length)),
      } } : { approval };
      const result = await studioApi.catalogV2('', { operation, ...body });
      if (result.approval) setApproval(result.approval);
      setNotice(result.approval ? 'Source authority reviewed. Send the time-limited approval to a separate authorized publisher.' : 'Source authority registered.');
      reload();
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  return <section className={panel + ' space-y-5'}>
    <h2 className="text-lg font-semibold">Source authority review</h2>
    <ErrorMessage error={error || fields.error} retry={fields.error ? fields.retry : undefined} />
    {notice && <p role="status">{notice}</p>}
    {capabilities.review && <form className="space-y-4" onSubmit={event => send(event, 'review_source')}>
      <div className="grid gap-3 md:grid-cols-2">
        <EntityPicker name="Source issuer" kind="organization" required value={source.issuer} onChange={value => edit('issuer', value)} />
        {text('source_code', 'Source code')}
        {text('canonical_url', 'Official HTTPS URL', 'url')}
        {text('review_due_at', 'Review due', 'datetime-local')}
        <label className="grid gap-1 text-sm font-medium">Authority type
          <select className={input} value={source.source_kind} onChange={event => edit('source_kind', event.target.value)}>
            {['institution', 'regulator', 'counselling_authority'].map(value => <option value={value} key={value}>{label(value)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">Usage rights
          <select className={input} value={source.rights_code} onChange={event => edit('rights_code', event.target.value)}>
            <option value="citation">Citation</option><option value="internal_only">Internal only</option>
          </select>
        </label>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Fields this authority can support</legend>
        {fields.loading && <Loading />}
        {fields.data && <><label className="grid max-w-sm gap-1 text-sm">Record type
          <select className={input} value={kind} onChange={event => setKind(event.target.value)}>
            {Object.keys(fields.data.results).sort().map(value => <option value={value} key={value}>{recordLabel(value)}</option>)}
          </select>
        </label><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {fields.data.results[kind].map(name => <label className="flex items-start gap-2 text-sm" key={name}>
            <input type="checkbox" checked={(scopes[kind] || []).includes(name)} onChange={event => {
              const checked = event.target.checked;
              setScopes(old => ({ ...old, [kind]: checked ? [...(old[kind] || []), name] : old[kind].filter(value => value !== name) }));
            }} />{fieldLabel(kind, name)}
          </label>)}
        </div></>}
      </fieldset>
      <label className="grid gap-1 text-sm font-medium">Review rationale<textarea className={input} required maxLength={1000}
        value={source.reason || ''} onChange={event => edit('reason', event.target.value)} /></label>
      <button className={primary} type="submit" disabled={busy || !Object.values(scopes).some(value => value.length)}>Record source authority review</button>
    </form>}
    {(capabilities.publish || approval) && <form className="space-y-3" onSubmit={event => send(event, 'register_source')}>
      <label className="grid gap-1 text-sm font-medium">Signed approval
        <textarea className={input} rows={3} required readOnly={!capabilities.publish} value={approval} onChange={event => setApproval(event.target.value)} />
      </label>
      {capabilities.publish && <button className={primary} type="submit" disabled={busy}>Register independently approved source</button>}
    </form>}
  </section>;
}
