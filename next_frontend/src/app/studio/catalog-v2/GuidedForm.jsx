'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { studioApi } from '@/lib/studioApi';
import { FIELDS, ROOT, WORKFLOWS, applyEvidence, fieldLabel, formValue, givenFields, label, newFeeTargets, routeTarget, rowLabel, stableKey, target } from './forms';
import { EntityPicker, ErrorMessage, Heading, Loading, button, catalogQuery, formatValue, input, panel, primary, table, useCatalog, workflowUrl } from './shared';

const slugField = { name: 'slug', label: 'Public page slug', type: 'text', pattern: '[a-z0-9]+(?:-[a-z0-9]+)*', required: true };
const streamField = { name: 'stream', label: 'Stream', kind: 'stream' };
const feeBasis = FIELDS.fee_component.find(field => field.name === 'billing_unit');

export function FormFields({ fields, values, change, referenceLabels, hidden = [] }) {
  const group = useId();
  return <div className="grid gap-4 md:grid-cols-2">{fields.filter(field => !hidden.includes(field.name) &&
    (!field.show || field.show(values))).map(field => {
    const id = group + field.name;
    const raw = values[field.name] ?? '';
    if (field.kind) {
      const filters = Object.fromEntries(Object.entries(field.filters || {}).map(([name, value]) =>
        [name, value.startsWith('@') ? values[value.slice(1)] : value]));
      return <EntityPicker key={field.name} kind={field.kind} name={field.label} value={raw}
        onChange={value => change(field.name, value)} filters={filters}
        initialLabel={referenceLabels?.[field.name]} required={field.required} />;
    }
    const options = {
      id, className: input, value: typeof raw === 'boolean' ? String(raw) : raw,
      onChange: event => change(field.name, event.target.value),
      required: field.required,
    };
    return <label className={'grid content-start gap-1 text-sm font-medium' + (field.type === 'textarea' ? ' md:col-span-2' : '')}
      key={field.name} htmlFor={id}>{field.label}{field.required && ' *'}
      {field.options ? <select {...options}><option value="">Choose…</option>
        {field.options.map(([key, title]) => <option key={key} value={key}>{label(title)}</option>)}</select>
        : field.type === 'textarea' ? <textarea {...options} rows={4} maxLength={10000} />
        : <input {...options} type={field.type || 'text'} min={field.type === 'number' ? field.min ?? 1 : undefined}
          max={field.type === 'number' ? field.max ?? (field.name === 'established_year' ? 9999 : 32767) : undefined}
          maxLength={field.type === 'url' ? 2048 : 255} pattern={field.pattern} inputMode={field.inputMode} />}
    </label>;
  })}</div>;
}

const locatorText = row => [row.document_key, row.page && 'p. ' + row.page, row.section, row.table, row.locator].filter(Boolean).join(' · ');

export function EvidenceFields({ targets, locators, change }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const id = useId();
  const { data, error, loading } = useCatalog(catalogQuery({ resource: 'locators', q: query, limit: 60 }));
  const rows = data?.results || [];
  const fields = targets.flatMap(record => Object.keys(record.fields).map(name => [record, name]));
  const covered = fields.filter(([record, name]) => locators[record.object_key + '/' + name]).length;
  if (!fields.length) return <p>No field evidence is needed for this change.</p>;
  return <div className="space-y-4">
    <p className="text-sm">{covered} of {fields.length} proposed fields have a source locator selected. The independent reviewer checks whether the source supports each value.</p>
    <div className="grid gap-3 md:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium">Find a source or locator
        <input type="search" className={input} maxLength={100} value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <label className="grid gap-1 text-sm font-medium">Use one locator for remaining fields
        <select className={input} value={selected} onChange={event => setSelected(event.target.value)}>
          <option value="">Choose a locator</option>
          {selected && !rows.some(row => String(row.id) === selected) && <option value={selected}>Selected locator</option>}
          {rows.map(row => <option key={row.id} value={row.id} disabled={row.source_status !== 'approved'}>{locatorText(row)}</option>)}
        </select>
      </label>
    </div>
    <button className={button} type="button" disabled={!selected} onClick={() => change(Object.fromEntries(fields.flatMap(([record, name]) => {
      const key = record.object_key + '/' + name;
      return locators[key] ? [] : [[key, selected]];
    })))}>Apply to unlinked fields</button>
    {loading && <p role="status">Searching registered sources…</p>}
    {error && <ErrorMessage error={error} />}
    {data?.count === 0 && <p>No registered locators matched. Search another document key or save the proposal as a draft.</p>}
    <div className="overflow-x-auto"><table className={table}>
      <thead><tr><th scope="col">Field</th><th scope="col">Proposed value</th><th scope="col">Source locator</th></tr></thead>
      <tbody>{fields.map(([record, name], index) => {
        const key = record.object_key + '/' + name;
        const selectedClaim = locators[key];
        const value = typeof selectedClaim === 'object' ? String(selectedClaim.links?.[0]?.locator_id || '') : selectedClaim || '';
        const choiceLabel = label(record.kind) + ' · ' + fieldLabel(record.kind, name);
        return <tr key={key}>
          <th scope="row"><label htmlFor={id + index}>{choiceLabel}</label></th>
          <td className="max-w-56 break-words">{name === 'path_hash' ? 'Generated from public address' : formatValue(record.fields[name])}</td>
          <td><select id={id + index} value={value} className={input} onChange={event => change({ [key]: event.target.value })}>
            <option value="">Choose supporting evidence</option>
            {value && !rows.some(row => String(row.id) === String(value)) && <option value={value}>Existing selection</option>}
            {rows.map(row => <option key={row.id} value={row.id} disabled={row.source_status !== 'approved'}>{locatorText(row)}</option>)}
          </select></td>
        </tr>;
      })}</tbody>
    </table></div>
  </div>;
}

function fieldComparison(record, base) {
  return Object.entries(record.fields).filter(([name]) => name !== 'path_hash').map(([name, value]) =>
    <tr key={record.object_key + name}><th scope="row">{fieldLabel(record.kind, name)}</th>
      <td className="max-w-64 break-words">{base ? formatValue(base[name]) : 'New record'}</td>
      <td className="max-w-64 break-words">{formatValue(value)}</td>
      <td>{record.claims[name] ? 'Attached' : 'Missing'}</td></tr>);
}

export function ReviewChanges({ targets, base }) {
  return <div className="space-y-5">{targets.map(record => <section key={record.object_key}>
    <h3 className="mb-2 text-sm font-semibold">{label(record.action)} {label(record.kind).toLowerCase()}</h3>
    {record.action === 'withdraw' ? <p>This proposal asks to withdraw the effective record.</p> :
      <div className="overflow-x-auto"><table className={table}><thead><tr>
        <th scope="col">Field</th><th scope="col">Current value</th><th scope="col">Proposed value</th><th scope="col">Evidence</th>
      </tr></thead><tbody>{fieldComparison(record, base)}</tbody></table></div>}
  </section>)}</div>;
}

function normalizeDateInputs(kind, fields) {
  return Object.fromEntries(Object.entries(fields).map(([name, value]) => {
    if (value && FIELDS[kind]?.find(field => field.name === name)?.type === 'datetime-local') {
      const date = new Date(value);
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      return [name, date.toISOString().slice(0, 16)];
    }
    return [name, value];
  }));
}

export default function GuidedForm({ workflow }) {
  const params = useSearchParams();
  const key = params.get('key');
  const kind = workflow === 'edit' || workflow === 'withdraw' ? params.get('kind') : workflow;
  const caps = useCatalog('?resource=capabilities');
  const base = useCatalog(key && FIELDS[kind] ? catalogQuery({ resource: 'entities', kind, key }) : null);
  const record = base.data?.results[0];
  if (caps.loading || base.loading) return <Loading />;
  if (caps.error || base.error) return <ErrorMessage error={caps.error || base.error} retry={caps.error ? caps.retry : base.retry} />;
  if (!caps.data?.edit) return <Heading title="Catalog editing unavailable" description="This action requires the scoped catalog editor role." />;
  if ((key && !record) || (!(workflow in WORKFLOWS) && !(['edit', 'withdraw'].includes(workflow) && record))) {
    return <Heading title="Catalog record or workflow unavailable" />;
  }
  const context = Object.fromEntries(['campus_id', 'course_id', 'offering_id', 'scope_id', 'subject_id',
    'admission_scope_id', 'object_id'].map(name => [name, params.get(name)]).filter(([, value]) => value));
  return <Editor key={workflow + ':' + (key || '') + params.toString()} workflow={workflow} kind={kind} record={record} context={context} />;
}

function Editor({ workflow, kind, record, context }) {
  const router = useRouter();
  const keys = useRef({});
  const time = useRef(new Date().toISOString());
  const [step, setStep] = useState(0);
  const [existingOrg, setExistingOrg] = useState(false);
  const [includeAffiliation, setIncludeAffiliation] = useState(false);
  const [includeOffering, setIncludeOffering] = useState(false);
  const [includeCampusFee, setIncludeCampusFee] = useState(false);
  const [includeSecondBasis, setIncludeSecondBasis] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [values, setValues] = useState(() => ({
    organization: { country_code: 'IN' },
    campus: {}, affiliation: context, course: {}, offering: { ...context, delivery_variant_code: 'main' },
    fee_schedule: { ...context, currency: 'INR' },
    fee_component: { component_code: 'tuition', variant_code: 'main' },
    additional_fee: { component_code: 'tuition', variant_code: 'main' },
    [record ? kind : 'initial']: record ? normalizeDateInputs(kind, record.fields) : context,
  }));
  const [targets, setTargets] = useState([]);
  const [locators, setLocators] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const focus = useRef(null);
  useEffect(() => { focus.current?.focus(); }, [step]);

  const change = (slot, name, value) => setValues(old => {
    const next = { ...old[slot], [name]: value };
    if (slot === 'campus') {
      const geography = ['country_id', 'state_id', 'district_id', 'city_id'];
      if (geography.includes(name)) for (const child of geography.slice(geography.indexOf(name) + 1)) next[child] = '';
    }
    if (slot === 'course' && name === 'stream') next.discipline_id = '';
    return { ...old, [slot]: next };
  });
  const group = (slot, fields = FIELDS[slot] || [], hidden) =>
    <FormFields fields={fields} values={values[slot] || (slot === kind ? values.initial : {})}
      change={(name, value) => change(slot, name, value)} hidden={hidden} referenceLabels={record?.reference_labels} />;
  const toggle = (value, setter, caption) => <label className="flex items-center gap-2 text-sm font-medium">
    <input type="checkbox" checked={value} onChange={event => setter(event.target.checked)} />{caption}</label>;
  const college = workflow === 'college';
  const fee = workflow === 'fees';
  const canIncludeCampusFee = existingOrg && includeOffering && !includeAffiliation;
  const route = !record && (college || workflow === 'course');
  const heading = record ? [(workflow === 'withdraw' ? 'Withdraw ' : 'Update ') + rowLabel(record),
    'Save the change against the version shown here. Independent review and publication are required.'] : WORKFLOWS[workflow];
  const entry = (name, content) => ({ name, content });
  const steps = college ? [
    entry('Institution identity', <div className="space-y-4">
      {toggle(existingOrg, setExistingOrg, 'Use an existing institution')}
      {existingOrg ? group('campus', FIELDS.campus.slice(0, 1)) : group('organization')}
      <p className="text-sm">Search existing institutions before proposing a new one. A matching name and country will be flagged when saving.</p>
    </div>),
    entry('Campus and location', group('campus', FIELDS.campus.slice(1, 12))),
    entry('Affiliation', <div className="space-y-4">
      {toggle(includeAffiliation, setIncludeAffiliation, 'Record an affiliation for this campus')}
      {includeAffiliation && group('affiliation', FIELDS.affiliation, ['campus_id'])}
    </div>),
    entry('Campus profile', group('campus', [...FIELDS.campus.slice(12), slugField])),
    entry('Course offerings', <div className="space-y-4">
      {toggle(includeOffering, setIncludeOffering, 'Include the first course offering')}
      {includeOffering && group('offering', FIELDS.offering, ['campus_id'])}
      <p className="text-sm">For additional offerings, approve and publish this campus first. If a course definition is missing, submit that course as its own proposal before linking it.</p>
      <Link className={button} href={workflowUrl('course')} target="_blank">Open Add Course</Link>
    </div>),
    entry('Fees', <div className="space-y-4">
      {canIncludeCampusFee && toggle(includeCampusFee, setIncludeCampusFee, 'Include one fee schedule for the first offering')}
      {canIncludeCampusFee && includeCampusFee && <>
        {group('fee_schedule', FIELDS.fee_schedule, ['offering_id'])}
        {group('fee_component', FIELDS.fee_component, ['schedule_id'])}
      </>}
      <p className="text-sm">{canIncludeCampusFee
        ? 'A fee schedule and its first component use the last two of the five available targets. Open the offering after publication to propose additional schedules.'
        : 'Add fees after the offering is published. Open the offering from the campus record to prepare a separate proposal within the five-target limit.'}</p>
    </div>),
  ] : fee ? [
    entry('Applicability', group('fee_schedule')),
    entry('Fee components', <div className="space-y-4">
      {group('fee_component', FIELDS.fee_component, ['schedule_id'])}
      {toggle(includeSecondBasis, setIncludeSecondBasis, 'Record a second billing basis in a separate schedule')}
      {includeSecondBasis && group('additional_fee', FIELDS.fee_component, ['schedule_id'])}
      <p className="text-sm">Annual and full-program tuition use separate schedules. Unknown amounts, confirmed zero amounts, and refundable charges have distinct statuses.</p>
    </div>),
  ] : [
    entry(workflow === 'withdraw' ? 'Confirm record' : 'Record details', workflow === 'withdraw'
      ? <p>Withdrawal is reviewed as a new catalog proposal. Existing publication safeguards apply.</p>
      : group(kind, [...(workflow === 'course' ? [streamField] : []), ...FIELDS[kind], ...(route ? [slugField] : [])])),
  ];
  steps.push(entry('Source evidence', <EvidenceFields targets={targets} locators={locators} change={patch => setLocators(old => ({ ...old, ...patch }))} />));
  const final = steps.length;
  const payload = { targets: applyEvidence(targets, locators) };
  steps.push(entry('Review and save', <div className="space-y-5">
    <div className="grid gap-4 md:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium">Proposal title<input className={input} required maxLength={255}
        placeholder={heading[0]} value={title} onChange={event => setTitle(event.target.value)} /></label>
      <label className="grid gap-1 text-sm font-medium">Change note<textarea className={input} maxLength={5000}
        value={note} onChange={event => setNote(event.target.value)} /></label>
    </div>
    <ReviewChanges targets={payload.targets} base={record?.fields} />
    {college && <p className="text-sm">After this campus is published, its record page links to additional course offerings, affiliations and fee proposals.</p>}
  </div>));

  function feeTargets(slot, offeringKey) {
    return newFeeTargets({
      scheduleKey: stableKey(keys, slot + '-schedule'), componentKey: stableKey(keys, slot), offeringKey,
      scheduleInputs: values.fee_schedule, componentInputs: values[slot],
    });
  }

  async function assemble() {
    if (workflow === 'withdraw') return [target(kind, record.public_key, {}, record.latest, 'withdraw')];
    if (record) {
      const fields = givenFields(kind, values[kind], record.fields);
      if (!Object.keys(fields).length) throw new Error('Change at least one field before continuing.');
      return [target(kind, record.public_key, fields, record.latest)];
    }
    if (college) {
      const campusKey = stableKey(keys, 'campus');
      const organizationKey = existingOrg ? values.campus.organization_id : stableKey(keys, 'organization');
      const result = [];
      if (!existingOrg) result.push(target('organization', organizationKey, givenFields('organization', values.organization)));
      result.push(target('campus', campusKey, { ...givenFields('campus', values.campus), organization_id: organizationKey }));
      if (values.campus.slug) result.push(await routeTarget(stableKey(keys, 'route'), 'campus', campusKey, values.campus.slug, time.current));
      if (includeAffiliation) result.push(target('affiliation', stableKey(keys, 'affiliation'), {
        ...givenFields('affiliation', values.affiliation), campus_id: campusKey, scope_kind: 'campus', scope_key: 'campus',
      }));
      if (includeOffering) {
        const offeringKey = stableKey(keys, 'offering');
        result.push(target('offering', offeringKey, { ...givenFields('offering', values.offering), campus_id: campusKey }));
        if (canIncludeCampusFee && includeCampusFee) result.push(...feeTargets('fee_component', offeringKey));
      }
      return result;
    }
    if (fee) {
      const selections = includeSecondBasis ? ['fee_component', 'additional_fee'] : ['fee_component'];
      if (includeSecondBasis && values.fee_component[feeBasis.name] === values.additional_fee[feeBasis.name]) {
        throw new Error('Choose different billing bases for the two schedules.');
      }
      return selections.flatMap(slot => feeTargets(slot));
    }
    const objectKey = stableKey(keys, kind);
    const source = values[kind] || values.initial;
    const fields = givenFields(kind, source);
    if (kind === 'affiliation') Object.assign(fields, { scope_kind: 'campus', scope_key: 'campus' });
    const result = [target(kind, objectKey, fields)];
    if (source.slug) result.push(await routeTarget(stableKey(keys, 'route'), kind, objectKey, source.slug, time.current));
    return result;
  }

  async function next(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (step === final - 2) {
        const assembled = await assemble();
        setLocators(old => Object.fromEntries(assembled.flatMap(item => {
          const prev = targets.find(row => row.object_key === item.object_key);
          return Object.entries(item.fields).flatMap(([name, value]) => {
            const key = item.object_key + '/' + name;
            return old[key] && prev?.fields[name] === value ? [[key, old[key]]] : [];
          });
        })));
        setTargets(assembled);
      }
      if (step < final) {
        setStep(step + 1);
      } else {
        const saved = await studioApi.catalogV2('', { operation: 'create', guided: true, title, summary_note: note, payload });
        router.push(ROOT + '/' + saved.id);
      }
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  return <div className="mx-auto max-w-5xl space-y-5">
    <Heading title={heading[0]} description={heading[1]}><Link className={button} href={ROOT}>Educational Data</Link></Heading>
    <nav aria-label="Proposal steps" className="flex flex-wrap gap-2">
      {steps.map(({ name }, index) => <button className={button + (index === step ? ' border-[#516746] font-semibold' : '')}
        aria-current={index === step ? 'step' : undefined} type="button" key={name} disabled={index > step || busy}
        onClick={() => { setError(null); setStep(index); }}>{name}</button>)}
    </nav>
    <form className={panel + ' space-y-4'} onSubmit={next}>
      <h2 ref={focus} tabIndex={-1} className="text-lg font-semibold">{steps[step].name}</h2>
      {steps[step].content}
      <ErrorMessage error={error} />
      <div className="flex flex-wrap justify-between gap-3 border-t border-[var(--cms-border)] pt-4">
        {step > 0 ? <button type="button" className={button} disabled={busy} onClick={() => setStep(step - 1)}>Back</button> : <span />}
        <button type="submit" className={primary} disabled={busy}>{step === final ? (busy ? 'Saving…' : 'Save draft') : 'Continue'}</button>
      </div>
    </form>
  </div>;
}

export function DraftFields({ proposal, onSave }) {
  const [targets, setTargets] = useState(proposal.payload.targets);
  const [locators, setLocators] = useState(() => Object.fromEntries(proposal.payload.targets.flatMap(record =>
    Object.entries(record.claims).map(([name, claim]) => [record.object_key + '/' + name, claim]))));
  const supported = targets.every(record => (FIELDS[record.kind] || record.kind === 'public_route') &&
    ['create', 'update', 'withdraw'].includes(record.action));
  if (!supported) return <p>This proposal uses an advanced operation. <Link href={ROOT + '/advanced'} className="underline">Open Advanced Operations</Link>.</p>;
  function change(index, name, raw) {
    const record = targets[index];
    const field = FIELDS[record.kind].find(item => item.name === name);
    const next = { ...record.fields, [name]: formValue(field, raw) };
    if (record.kind === 'organization' && name === 'legal_name') next.normalized_name = next.legal_name;
    if (record.kind === 'entity_alias' && name === 'label') next.normalized_label = next.label;
    if (record.kind === 'fee_component' && name === 'status') {
      if (raw === 'confirmed_zero') next.amount = '0.00';
      else if (['unknown', 'on_enquiry'].includes(raw)) next.amount = null;
      else if (record.fields.status !== 'known') next.amount = '';
    }
    setTargets(rows => rows.map((item, position) => position === index ? { ...item, fields: next } : item));
    setLocators(old => ({
      ...old, [record.object_key + '/' + name]: '',
      ...(record.kind === 'organization' && name === 'legal_name' ? { [record.object_key + '/normalized_name']: '' } : {}),
      ...(record.kind === 'entity_alias' && name === 'label' ? { [record.object_key + '/normalized_label']: '' } : {}),
      ...(record.kind === 'fee_component' && name === 'status' ? { [record.object_key + '/amount']: '' } : {}),
    }));
  }
  return <form className="space-y-5" onSubmit={event => {
    event.preventDefault();
    onSave({ ...proposal.payload, targets: applyEvidence(targets, locators) });
  }}>
    {targets.map((record, index) => {
      const fields = FIELDS[record.kind]?.filter(field => Object.hasOwn(record.fields, field.name));
      return fields?.length > 0 && <section key={record.object_key} className="space-y-2">
        <h3 className="font-semibold">{label(record.kind)}</h3>
        <FormFields fields={fields} values={normalizeDateInputs(record.kind, record.fields)} change={(name, raw) => change(index, name, raw)} />
      </section>;
    })}
    <EvidenceFields targets={targets} locators={locators} change={patch => setLocators(old => ({ ...old, ...patch }))} />
    <button className={primary} type="submit">{proposal.status === 'DRAFT' ? 'Save draft changes' : 'Create revised draft'}</button>
  </form>;
}
