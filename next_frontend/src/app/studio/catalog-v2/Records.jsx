'use client';

import { useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import CampusMedia from './CampusMedia';
import { Plus, Search } from 'lucide-react';
import { getCollegeBySlug } from '@/lib/api';
import { getCourseSeoDetail } from '@/lib/courseApi';
import { OWNERSHIP_OPTIONS, ownershipLabel } from '@/lib/catalogMode';
import { StudioUserContext } from '../StudioShell';
import { listUserDependencyScopes } from './dependencyStorage';
import { EDITABLE, ROOT, fieldLabel, label, reviewValue, rowLabel } from './forms';
import {
  DOMAIN_HELP_TEXT,
  EMPTY_STATES,
  recordLabel,
} from './presentation';
import { ProposalTable } from './Workspace';
import { DependencyBadge, EntityLink, EntityPicker, ErrorMessage, Heading, Loading, Pager, button, catalogQuery, dateLabel,
  formatValue, input, locationLabel, panel, primary, recordUrl, table, useCatalog, workflowUrl } from './shared';

const limit = 20;
const tabs = {
  colleges: [['campus', 'Campuses'], ['organization', 'Institutions']],
  courses: [['course', 'Courses'], ['offering', 'Courses at campuses']],
  taxonomy: [['degree', 'Degrees'], ['stream', 'Streams'], ['discipline', 'Disciplines'], ['geography', 'Locations'],
    ['academic_year', 'Academic years'], ['fee_audience', 'Admission categories']],
};

export default function Records({ section }) {
  const [kind, setKind] = useState(tabs[section][0][0]);
  const caps = useCatalog('?resource=capabilities');
  const colleges = section === 'colleges';
  const courses = section === 'courses';
  return <div className="space-y-5">
    <Heading title={label(section)} description={colleges ? `Browse colleges and their parent institutions. ${DOMAIN_HELP_TEXT.institutionVsCampus}`
      : courses ? `Manage general course templates and the courses offered at each campus. ${DOMAIN_HELP_TEXT.courseVsOffering}`
        : 'Inspect classifications, locations, academic years, and admission categories.'}>
      {caps.data?.edit && colleges && <Link className={primary} href={workflowUrl('college')}><Plus size={16} /> Add College</Link>}
      {caps.data?.edit && courses && <>
        <Link className={button} href={workflowUrl('offering')}>Add course at this campus</Link>
        <Link className={primary} href={workflowUrl('course')}><Plus size={16} /> Add Course</Link>
      </>}
      {section === 'taxonomy' && <Link className={button} href="/studio/taxonomy?area=editorial">Editorial taxonomy</Link>}
    </Heading>
    <nav aria-label="Directory selection" className="flex flex-wrap gap-2">
      {tabs[section].map(([key, name]) => <button type="button" key={key} className={key === kind ? primary : button}
        aria-pressed={key === kind} onClick={() => setKind(key)}>{name}</button>)}
    </nav>
    <ErrorMessage error={caps.error} retry={caps.retry} />
    <EntityTable key={kind} kind={kind} canEdit={Boolean(caps.data?.edit)} />
  </div>;
}

function EntityTable({ kind, fixed = {}, compact = false, canEdit = false, actionParams = {} }) {
  const [draft, setDraft] = useState({});
  const [filters, setFilters] = useState({ offset: 0 });
  const list = useCatalog(catalogQuery({ resource: 'entities', kind, ...fixed, ...filters, limit }));
  const change = (key, value) => setDraft(old => ({
    ...old, [key]: value, ...(key === 'stream' ? { discipline_id: '' } : {}),
    ...(key === 'state_id' ? { district_id: '', city_id: '' } : {}), ...(key === 'district_id' ? { city_id: '' } : {}),
  }));
  const campus = kind === 'campus';
  const course = kind === 'course';
  const offering = kind === 'offering';
  const directory = campus || course || offering || kind === 'organization';
  const hasFilters = Boolean(
    Object.entries(filters).some(([k, v]) => k !== 'offset' && v !== '' && v != null)
  );
  const emptyMeta = EMPTY_STATES[kind] || {
    title: `No ${recordLabel(kind, 'plural').toLowerCase()} have been added yet`,
    description: 'Records will appear here once published.',
    actionLabel: null,
    workflow: null,
  };
  const filter = (name, key, type, params) => <EntityPicker name={name} kind={type} value={draft[key] || ''}
    filters={params} onChange={value => change(key, value)} />;
  return <section className="overflow-hidden rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)]">
    {!compact && <form className="grid items-end gap-3 border-b border-[var(--cms-border)] p-4 md:grid-cols-3 xl:grid-cols-5" onSubmit={event => {
      event.preventDefault();
      const { stream, ...values } = draft;
      setFilters({ ...values, ...(stream && !values.discipline_id ? { stream_id: stream } : {}), offset: 0 });
    }}>
      <label className="grid gap-1 text-sm font-medium">Search {recordLabel(kind, 'plural').toLowerCase()}
        <input className={input} type="search" value={draft.q || ''} maxLength={160} onChange={event => change('q', event.target.value)} />
      </label>
      {campus && <>
        {filter('State', 'state_id', 'geography', { kind: 'state' })}
        {filter('District', 'district_id', 'geography', { kind: 'district', parent_id: draft.state_id })}
        {filter('City', 'city_id', 'geography', { kind: 'city', parent_id: draft.district_id })}
        <label className="grid gap-1 text-sm font-medium">Ownership<select className={input} value={draft.ownership_type || ''}
          onChange={event => change('ownership_type', event.target.value)}>
          <option value="">Any ownership</option>{OWNERSHIP_OPTIONS.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label>
      </>}
      {course && <>
        {filter('Degree', 'degree_id', 'degree')}
        {filter('Stream', 'stream', 'stream')}
        {filter('Discipline', 'discipline_id', 'discipline', { stream_id: draft.stream })}
      </>}
      {offering && <>
        {filter('Campus', 'campus_id', 'campus')}
        {filter('Course', 'course_id', 'course')}
      </>}
      {directory && <label className="grid gap-1 text-sm font-medium">Pending changes
        <select className={input} value={draft.pending ?? ''} onChange={event => change('pending', event.target.value)}>
          <option value="">All records</option><option value="1">With pending proposals</option>
          <option value="0">Without pending proposals</option>
        </select>
      </label>}
      <div className="flex gap-2">
        <button className={button} type="submit"><Search size={16} /> Apply</button>
        <button type="button" className={button} onClick={() => { setDraft({}); setFilters({ offset: 0 }); }}>Clear</button>
      </div>
    </form>}
    {list.loading && <Loading />}
    {!list.loading && <ErrorMessage error={list.error} retry={list.retry} />}
    {!list.loading && list.data && <>
      {!compact && directory && <p className="border-b border-[var(--cms-border)] px-4 py-2 text-sm">
        {list.data.count} records in view · {list.data.with_pending} with pending proposals
      </p>}
      {!list.data.results.length ? (
        <div className="p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--cms-text-primary)]">
            {hasFilters ? `No ${recordLabel(kind, 'plural').toLowerCase()} matched your filters` : emptyMeta.title}
          </p>
          <p className="text-xs text-[var(--cms-text-secondary)]">
            {hasFilters ? 'Try clearing or adjusting your search filters.' : emptyMeta.description}
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-2">
            {hasFilters && (
              <button type="button" className={button + ' !py-1.5 !px-3 !text-xs'} onClick={() => { setDraft({}); setFilters({ offset: 0 }); }}>
                Clear filters
              </button>
            )}
            {!hasFilters && canEdit && emptyMeta.workflow && emptyMeta.actionLabel && (
              <Link className={primary + ' !py-1.5 !px-3 !text-xs'} href={workflowUrl(emptyMeta.workflow, actionParams)}>
                <Plus size={14} aria-hidden="true" /> {emptyMeta.actionLabel}
              </Link>
            )}
          </div>
        </div>
      ) :
        <div className="overflow-x-auto"><table className={table}>
          <thead className="bg-[var(--cms-surface-subtle)]"><tr>
            <th scope="col">{recordLabel(kind)}</th>
            {campus && <><th scope="col">Institution</th><th scope="col">Location</th><th scope="col">Ownership</th></>}
            {course && <><th scope="col">Degree</th><th scope="col">Discipline</th></>}
            {offering && <><th scope="col">Study mode</th><th scope="col">Offering status</th></>}
            {(campus || course) && <th scope="col">Courses offered</th>}
            {directory && <th scope="col">Pending proposals</th>}
            {kind === 'fee_component' && <><th scope="col">Payment frequency</th><th scope="col">Amount status</th><th scope="col">Amount</th></>}
            <th scope="col">Valid from</th>
          </tr></thead>
          <tbody>{list.data.results.map(row => <tr key={row.public_key}>
            <td><EntityLink row={row} kind={kind} /></td>
            {campus && <><td>{row.reference_labels?.organization_id || '—'}</td><td>{locationLabel(row)}</td><td>{ownershipLabel(row.fields.ownership_type) || '—'}</td></>}
            {course && <><td>{row.reference_labels?.degree_id || '—'}</td><td>{row.reference_labels?.discipline_id || '—'}</td></>}
            {offering && <><td>{reviewValue('offering', 'mode_code', row.fields.mode_code)}</td><td>{reviewValue('offering', 'offering_status', row.fields.offering_status)}</td></>}
            {(campus || course) && <td>{row.offering_count ?? '—'}</td>}
            {directory && <td>{row.has_pending == null ? '—' : row.has_pending ? 'Pending' : 'None'}</td>}
            {kind === 'fee_component' && <><td>{reviewValue('fee_component', 'billing_unit', row.fields.billing_unit)}</td><td>{reviewValue('fee_component', 'status', row.fields.status)}</td><td>{reviewValue('fee_component', 'amount', row.fields.amount)}</td></>}
            <td>{dateLabel(row.updated_at)}</td>
          </tr>)}</tbody>
        </table></div>}
      <Pager count={list.data.count} limit={limit} offset={filters.offset} change={offset => setFilters(old => ({ ...old, offset }))} />
    </>}
  </section>;
}

const related = {
  campus: [
    ['offering', 'Courses at this campus', 'campus_id', 'offering'],
    ['affiliation', 'Affiliations', 'campus_id', 'affiliation'],
    ['accreditation_award', 'Accreditation', 'subject_id', 'accreditation_award'],
    ['campus_facility', 'Facilities', 'campus_id', 'campus_facility'],
    ['campus_content', 'Campus content', 'campus_id', 'campus_content'],
  ],
  organization: [['campus', 'Campuses', 'organization_id'], ['entity_alias', 'Alternative names', 'object_id', 'entity_alias']],
  course: [['offering', 'Campuses offering this course', 'course_id', 'offering']],
  offering: [
    ['fee_schedule', 'Fees', 'offering_id', 'fees'],
    ['admission_scope', 'Admissions', 'offering_id', 'admission_scope'],
  ],
  fee_schedule: [['fee_component', 'Fee items', 'schedule_id', 'fees']],
  admission_scope: [
    ['admission_window', 'Application windows', 'scope_id', 'admission_window'],
    ['admission_requirement', 'Eligibility', 'scope_id', 'admission_requirement'],
    ['intake', 'Seat intake', 'admission_scope_id', 'intake'],
  ],
};

function PublicRecord({ kind, route, objectKey }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!route || !/^\/(colleges|courses)\/[a-z0-9-]+\/?$/.test(route)) return;
    let current = true;
    const fetchRecord = kind === 'campus' ? getCollegeBySlug : getCourseSeoDetail;
    fetchRecord(route.split('/')[2]).then(
      data => { if (current) setResult({ route, active: data?.public_key === objectKey, failed: data?._offline || data?._error, data }); },
      () => { if (current) setResult({ route, failed: true }); },
    );
    return () => { current = false; };
  }, [kind, objectKey, route]);
  if (!route) return <p className="text-sm">No public page URL is recorded yet.</p>;
  if (result?.route !== route) return <p role="status" className="text-sm">Checking the active public release…</p>;
  if (result.failed) return <p className="text-sm">Public release status is temporarily unavailable.</p>;
  return result.active ? <div className="space-y-2">
    <p className="text-sm">Available in the active public release.</p>
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {[
        ['Published name', result.data.name],
        ['Published location', [result.data.city, result.data.state].filter(Boolean).join(', ')],
        ['Published ownership', ownershipLabel(result.data.ownership_type)],
        ['Published establishment year', result.data.established_year],
        ['Published website', result.data.website_url],
        ['Campuses offering this course', result.data.total_colleges],
      ].filter(([, value]) => value != null && value !== '').map(([caption, value]) => <div key={caption}>
        <dt className="font-medium">{caption}</dt><dd>{value}</dd>
      </div>)}
    </dl>
    <Link className={button} href={route} target="_blank">Open public page</Link>
  </div> : <p className="text-sm">The active public release does not contain this public route.</p>;
}

export function RecordDetail({ kind, objectKey }) {
  const username = useContext(StudioUserContext);
  const rowQuery = useCatalog(catalogQuery({ resource: 'entities', kind, key: objectKey }));
  const pending = useCatalog(catalogQuery({ object_key: objectKey, limit: 10 }));
  const versions = useCatalog(catalogQuery({ resource: 'versions', key: objectKey }));
  const routes = useCatalog(['campus', 'course'].includes(kind) ? catalogQuery({ resource: 'entities', kind: 'public_route', object_id: objectKey }) : null);
  const row = rowQuery.data?.results[0];
  const [tab, setTab] = useState('Overview');
  const [mediaOpened, setMediaOpened] = useState(false);
  const [proposalOffset, setProposalOffset] = useState(0);
  const older = useCatalog(proposalOffset ? catalogQuery({ object_key: objectKey, limit: 10, offset: proposalOffset }) : null);
  const matchingLocalScopes = useMemo(() => {
    if (kind !== 'campus' || !username) return [];
    return listUserDependencyScopes(username).filter(scope => scope.campusKey === objectKey);
  }, [kind, username, objectKey]);
  if (rowQuery.loading) return <Loading />;
  if (rowQuery.error) return <ErrorMessage error={rowQuery.error} retry={rowQuery.retry} />;
  if (!row) return <Heading title="Catalog record unavailable" />;
  const currentRoute = routes.data?.results.find(item => item.fields.route_state === 'serve' && item.fields.is_canonical)?.fields.normalized_path;
  const canEdit = pending.data?.capabilities.edit && EDITABLE.has(kind) && row.action !== 'withdraw';
  const selected = related[kind]?.find(([, title]) => title === tab);
  const list = proposalOffset ? older : pending;
  return <div className="space-y-5">
    <Heading title={rowLabel(row)} description={recordLabel(kind) + ' · ' + (row.action === 'withdraw' ? 'Withdrawn' : 'Published record')}>
      <Link href={['campus', 'organization'].includes(kind) ? '/studio/colleges' : '/studio/courses'} className={button}>Back to directory</Link>
      {canEdit && <Link href={workflowUrl('edit', { kind, key: objectKey })} className={primary}>Propose update</Link>}
    </Heading>
    {matchingLocalScopes.length > 0 && canEdit && (
      <section aria-label="Pending local dependencies" className={panel + ' flex flex-wrap items-center justify-between gap-3 text-sm'}>
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--cms-text-primary)]">Pending courses prepared locally for this campus</span>
            <DependencyBadge tone="neutral" text="Browser-local" accessibleLabel="Stored locally in this browser" />
          </div>
          <p className="text-xs text-[var(--cms-text-muted)]">
            Waiting on: {matchingLocalScopes.flatMap(s => s.pendingTitles || []).join(', ') || 'prerequisite course approval'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {matchingLocalScopes[0]?.proposalId && (
            <Link className={button} href={`${ROOT}/${matchingLocalScopes[0].proposalId}`}>
              Resume pending work
            </Link>
          )}
        </div>
      </section>
    )}
    <nav className="flex flex-wrap gap-2" aria-label="Record sections">
      {['Overview', ...(related[kind] || []).map(([, title]) => title), ...(kind === 'campus' ? ['Campus Media'] : []), 'Proposals', 'Version history', 'Publication'].map(title =>
        <button key={title} type="button" className={title === tab ? primary : button} aria-pressed={title === tab} onClick={() => { if (title === "Campus Media") setMediaOpened(true); setTab(title); }}>{title}</button>)}
    </nav>
    {kind === 'campus' && (tab === 'Campus Media' || mediaOpened) &&
      <div hidden={tab !== 'Campus Media'}><CampusMedia key={objectKey + ':' + row.latest} row={row} canEdit={canEdit} /></div>}
    {tab === 'Overview' && <section className={panel + ' space-y-4'}>
      <div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg font-semibold">Current published details</h2>
        {canEdit && <Link className={button} href={workflowUrl('withdraw', { kind, key: objectKey })}>Propose withdrawal</Link>}</div>
      <dl className="grid gap-x-5 gap-y-3 md:grid-cols-2">
        {Object.entries(row.fields).filter(([key, value]) => value != null && !['path_hash', 'normalized_name', 'campus_gallery'].includes(key)).map(([key, value]) => (
          <div key={key}><dt className="text-sm font-medium">{fieldLabel(kind, key)}</dt>
            <dd className="break-words text-sm">{key === 'campus_image' ? <img src={value} alt="Campus cover" className="mt-1 w-40 rounded-lg aspect-video object-cover" /> : key === 'ownership_type' ? ownershipLabel(value) : reviewValue(kind, key, value, row.reference_labels || {})}</dd></div>
        ))}
      </dl>
    </section>}
    {selected && <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{selected[1]}</h2>
        {canEdit && selected[3] && <Link className={primary} href={workflowUrl(selected[3], { [selected[2]]: objectKey })}>Add {recordLabel(selected[0]).toLowerCase()}</Link>}</div>
      <EntityTable key={selected[0]} kind={selected[0]} fixed={{ [selected[2]]: objectKey }} compact canEdit={Boolean(canEdit)} actionParams={{ [selected[2]]: objectKey }} />
    </section>}
    {tab === 'Proposals' && <section className={panel}>
      {list.loading && <Loading />}
      <ErrorMessage error={list.error} retry={list.retry} />
      {list.data && <><ProposalTable rows={list.data.results} empty={
        <div className="p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--cms-text-primary)]">No proposals have been created for this {recordLabel(kind).toLowerCase()} yet</p>
          <p className="text-xs text-[var(--cms-text-secondary)]">Proposed edits or additions will appear here for review.</p>
          {canEdit && <Link className={primary + ' !py-1.5 !px-3 !text-xs'} href={workflowUrl('edit', { kind, key: objectKey })}>Propose update</Link>}
        </div>
      } />
        <Pager count={list.data.count} limit={10} offset={proposalOffset} change={setProposalOffset} /></>}
    </section>}
    {tab === 'Version history' && <section className={panel + ' space-y-3'}>
      <h2 className="text-lg font-semibold">Version history</h2>
      {versions.loading && <Loading />}
      <ErrorMessage error={versions.error} retry={versions.retry} />
      {versions.data?.results.map(item => <VersionEntry key={item.id} objectKey={objectKey} item={item} />)}
    </section>}
    {tab === 'Publication' && <section className={panel + ' space-y-3'}>
      <h2 className="text-lg font-semibold">Public availability</h2>
      {routes.loading && <Loading />}
      <ErrorMessage error={routes.error} retry={routes.retry} />
      {routes.data && <PublicRecord kind={kind} route={currentRoute} objectKey={objectKey} />}
      {!routes.loading && !routes.error && !routes.data && <p className="text-sm">This record appears through its related public campus or course.</p>}
      <Link className={button} href={ROOT + '/publication'}>View publication history</Link>
    </section>}
  </div>;
}

function VersionEntry({ objectKey, item }) {
  const [open, setOpen] = useState(false);
  const snapshot = useCatalog(open ? catalogQuery({ resource: 'versions', key: objectKey, version_id: item.id }) : null);
  return <details className="border-b border-[var(--cms-border)] py-2" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer text-sm">Version {item.version_no} · {label(item.action)} · {dateLabel(item.effective_from)}</summary>
    {snapshot.loading && <Loading />}
    <ErrorMessage error={snapshot.error} retry={snapshot.retry} />
    {snapshot.data && <dl className="mt-3 grid gap-3 text-sm md:grid-cols-2">
      {Object.entries(snapshot.data.fields).filter(([key, value]) => value != null && key !== 'path_hash').map(([key, value]) => {
        const reference = snapshot.data.dependencies.find(item => item.relation === key);
        return <div key={key}><dt className="font-medium">{fieldLabel(snapshot.data.kind, key)}</dt><dd>
          {reference ? <Link className="underline" href={recordUrl(reference.snapshot.kind, reference.snapshot.object_key)}>
            {rowLabel(reference.snapshot)}</Link> : reviewValue(snapshot.data.kind, key, value)}</dd></div>;
      })}
    </dl>}
    {snapshot.data?.evidence?.length > 0 && <VersionEvidence rows={snapshot.data.evidence} kind={snapshot.data.kind} />}
  </details>;
}

export function LegacyRecord({ kind, id }) {
  const uuid = /^[0-9a-f-]{36}$/.test(id);
  const numeric = /^[1-9][0-9]*$/.test(id);
  const mapping = useCatalog(numeric ? catalogQuery({ resource: 'entities', kind, legacy_id: id, limit: 1 }) : null);
  const key = uuid ? id : mapping.data?.results[0]?.public_key;
  if (mapping.loading) return <Loading>Finding the governed record…</Loading>;
  if (mapping.error) return <ErrorMessage error={mapping.error} retry={mapping.retry} />;
  if (key) return <RecordDetail kind={kind} objectKey={key} />;
  return <Heading title="Catalog record unavailable" description="Search the catalog directory for the institution or course.">
    <Link className={button} href={kind === 'campus' ? '/studio/colleges' : '/studio/courses'}>Open directory</Link>
  </Heading>;
}

function VersionEvidence({ rows, kind }) {
  const ids = [...new Set(rows.map(row => row.locator_id))].slice(0, 100);
  const evidence = useCatalog(catalogQuery({ resource: 'locators', ids: ids.join(','), limit: 100 }));
  if (evidence.loading) return <Loading>Loading version evidence…</Loading>;
  if (evidence.error) return <ErrorMessage error={evidence.error} retry={evidence.retry} />;
  return <section className="mt-4 space-y-2 text-sm">
    <h3 className="font-semibold">Recorded evidence</h3>
    <ul className="space-y-1">{rows.map(row => {
      const locator = evidence.data?.results.find(item => item.id === row.locator_id);
      const text = locator ? [locator.document_key, locator.page && 'Page ' + locator.page, locator.locator].filter(Boolean).join(' · ') : 'Registered locator';
      return <li key={row.assertion__field_code + ':' + row.locator_id}>
        {fieldLabel(kind, row.assertion__field_code)} · {label(row.evidence_role)} ·{' '}
        {locator?.url ? <a className="underline" href={locator.url} target="_blank" rel="noreferrer">{text}</a> : text}
      </li>;
    })}</ul>
  </section>;
}
