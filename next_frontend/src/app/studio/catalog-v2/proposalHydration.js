import { MAX_COLLEGE_COURSES } from './collegeLimits';
import {
  FIELDS,
  applyEvidence,
  fieldsEqual,
  givenFields,
  newFeeTargets,
  normalizeDateInputs,
  routeTarget,
  rowLabel,
  stableKey,
  stripTariffUnit,
  target,
} from './forms';
import { buildFeeTargetsFromRows, createEmptyFeeComponent } from './feeModel';
import { validateAllWizardSteps } from './validation';

function extraSchemaFields(kind, fields = {}) {
  const known = new Set((FIELDS[kind] || []).map(f => f.name));
  return Object.fromEntries(Object.entries(fields).filter(([key]) => !known.has(key)));
}

function targetMetaOf(rec) {
  if (!rec) return {};
  return {
    base_version_id: rec.base_version_id ?? null,
    action: rec.action || 'create',
    effective_from: rec.effective_from || null,
    effective_to: rec.effective_to || null,
    restore_version_id: rec.restore_version_id ?? null,
    extraFields: extraSchemaFields(rec.kind, rec.fields || {}),
  };
}

function allFieldSlots(kind, fields = {}) {
  const out = {};
  for (const field of FIELDS[kind] || []) {
    out[field.name] = '';
  }
  return { ...out, ...normalizeDateInputs(kind, fields) };
}

function slugFromRoute(routeTargetRecord, prefix) {
  const path = routeTargetRecord?.fields?.normalized_path || '';
  if (!path.startsWith(prefix)) return '';
  return path.slice(prefix.length).replace(/^\/+|\/+$/g, '');
}

function normalizeBaseTariff(code) {
  let out = String(code || '').trim();
  const pattern = /-(year|semester|term|month|one_time|one-time|full_program|full-program|extra(-\d+)?)$/i;
  while (pattern.test(out)) {
    out = out.replace(pattern, '');
  }
  return out || 'standard';
}

function schedulesCompatible(schedules = [], expectedOfferingKey = null) {
  if (!schedules.length) return true;
  const first = schedules[0];
  const baseTariff = normalizeBaseTariff(first.fields?.tariff_code);
  const sharedKeys = [
    'offering_id', 'academic_year_id', 'cohort_year_id', 'fee_audience_id',
    'study_year_scope', 'currency', 'effective_from', 'effective_to',
  ];
  for (const sched of schedules) {
    if (expectedOfferingKey !== null && sched.fields?.offering_id !== expectedOfferingKey) {
      return false;
    }
    if (normalizeBaseTariff(sched.fields?.tariff_code) !== baseTariff) {
      return false;
    }
    for (const key of sharedKeys) {
      if (!fieldsEqual('fee_schedule', key, first.fields?.[key], sched.fields?.[key])) {
        return false;
      }
    }
  }
  return true;
}

export function detectProposalWorkflow(proposal) {
  const payload = proposal?.payload || {};
  const targets = payload.targets;
  if (!Array.isArray(targets) || targets.length === 0) {
    return { supported: false, reason: 'This proposal has no catalog targets.' };
  }
  if (payload.merge || payload.reverts_publication_id != null) {
    return { supported: false, reason: 'Merge and compensation proposals use the structured fallback editor.' };
  }
  if (targets.some(item => !['create', 'update', 'withdraw'].includes(item.action))) {
    return { supported: false, reason: 'Restoration and custom operations use the structured fallback editor.' };
  }
  if (targets.some(item => item.kind !== 'public_route' && !FIELDS[item.kind])) {
    return { supported: false, reason: 'This proposal targets a record type outside the guided workflows.' };
  }

  // Single-target update or withdraw
  if (targets.length === 1 && (targets[0].action === 'update' || targets[0].action === 'withdraw')) {
    return {
      supported: true,
      workflow: targets[0].action === 'withdraw' ? 'withdraw' : 'edit',
      kind: targets[0].kind,
    };
  }

  // Every multi-target guided workflow creates new records
  if (targets.some(item => item.action !== 'create')) {
    return { supported: false, reason: 'Multi-target update proposals use the structured fallback editor.' };
  }

  const byKind = {};
  for (const item of targets) {
    (byKind[item.kind] ||= []).push(item);
  }
  const kinds = Object.keys(byKind);

  // College workflow
  if (byKind.campus?.length === 1) {
    const allowedKinds = new Set(['organization', 'campus', 'public_route', 'affiliation', 'offering', 'fee_schedule', 'fee_component']);
    if (kinds.some(kind => !allowedKinds.has(kind))) {
      return { supported: false, reason: 'This college proposal includes additional record types handled in the structured fallback editor.' };
    }
    const campus = byKind.campus[0];
    const org = byKind.organization?.[0] || null;
    const route = byKind.public_route?.[0] || null;
    const aff = byKind.affiliation?.[0] || null;
    const offerings = byKind.offering || [];
    const schedules = byKind.fee_schedule || [];
    const components = byKind.fee_component || [];

    if ((byKind.organization?.length || 0) > 1 || (byKind.public_route?.length || 0) > 1 || (byKind.affiliation?.length || 0) > 1) {
      return { supported: false, reason: 'This college proposal contains multiple organizations, routes, or affiliations.' };
    }
    if (org && campus.fields?.organization_id !== org.object_key) {
      return { supported: false, reason: 'Campus institution link differs from the included organization.' };
    }
    if (route && (route.fields?.object_id !== campus.object_key || !route.fields?.normalized_path?.startsWith('/colleges/') || route.fields?.redirect_to_route_id)) {
      return { supported: false, reason: 'This college proposal includes a custom public route.' };
    }
    if (aff && (aff.fields?.campus_id !== campus.object_key || (aff.fields?.scope_kind && aff.fields.scope_kind !== 'campus'))) {
      return { supported: false, reason: 'This college proposal includes a custom affiliation scope.' };
    }
    if (offerings.some(item => item.fields?.campus_id !== campus.object_key)) {
      return { supported: false, reason: 'An offering in this proposal targets a different campus.' };
    }
    const courseLimit = MAX_COLLEGE_COURSES;
    if (offerings.length > courseLimit) {
      return { supported: false, reason: 'This proposal exceeds the guided offering limit for a single college draft.' };
    }
    if (schedules.length > 0 || components.length > 0) {
      if (offerings.length !== 1 || !schedules.length || !components.length) {
        return { supported: false, reason: 'This college proposal has custom fee linkages.' };
      }
      if (!schedulesCompatible(schedules, offerings[0].object_key)) {
        return { supported: false, reason: 'This college proposal mixes incompatible fee schedules.' };
      }
      const scheduleKeys = new Set(schedules.map(s => s.object_key));
      if (components.some(c => !scheduleKeys.has(c.fields?.schedule_id))) {
        return { supported: false, reason: 'Fee component links could not be matched to schedules.' };
      }
    }
    return { supported: true, workflow: 'college', kind: 'campus' };
  }

  // Course workflow
  if (byKind.course?.length === 1 && kinds.every(k => k === 'course' || k === 'public_route')) {
    const course = byKind.course[0];
    const routes = byKind.public_route || [];
    if (routes.length > 1) return { supported: false, reason: 'Multiple routes in course proposal.' };
    const route = routes[0];
    if (route && (route.fields?.object_id !== course.object_key || !route.fields?.normalized_path?.startsWith('/courses/') || route.fields?.redirect_to_route_id)) {
      return { supported: false, reason: 'This course proposal includes a custom public route.' };
    }
    return { supported: true, workflow: 'course', kind: 'course' };
  }

  // Offering workflow
  if (byKind.offering?.length === 1 && kinds.every(k => ['offering', 'fee_schedule', 'fee_component'].includes(k))) {
    const offering = byKind.offering[0];
    const schedules = byKind.fee_schedule || [];
    const components = byKind.fee_component || [];
    if ((schedules.length > 0 || components.length > 0) && (!schedules.length || !components.length)) {
      return { supported: false, reason: 'This offering proposal has incomplete fee schedule links.' };
    }
    if (!schedulesCompatible(schedules, offering.object_key)) {
      return { supported: false, reason: 'This offering proposal mixes incompatible fee schedules.' };
    }
    const scheduleKeys = new Set(schedules.map(s => s.object_key));
    if (components.some(c => !scheduleKeys.has(c.fields?.schedule_id))) {
      return { supported: false, reason: 'This offering proposal has custom fee linkages.' };
    }
    return { supported: true, workflow: 'offering', kind: 'offering' };
  }

  // Fees workflow (new schedules+components OR adding components to an existing published schedule_id)
  if (kinds.every(k => k === 'fee_schedule' || k === 'fee_component') && (byKind.fee_component?.length || 0) >= 1) {
    const schedules = byKind.fee_schedule || [];
    const components = byKind.fee_component || [];
    if (schedules.length === 0) {
      const firstScheduleId = components[0]?.fields?.schedule_id;
      if (!firstScheduleId || components.some(c => c.fields?.schedule_id !== firstScheduleId)) {
        return { supported: false, reason: 'Fee components target different existing fee schedules.' };
      }
      return { supported: true, workflow: 'fees', kind: 'fees' };
    }
    if (!schedulesCompatible(schedules)) {
      return { supported: false, reason: 'The fee schedules use different applicability parameters and are edited in the structured fallback editor.' };
    }
    const scheduleKeys = new Set(schedules.map(s => s.object_key));
    if (components.some(comp => !scheduleKeys.has(comp.fields?.schedule_id))) {
      return { supported: false, reason: 'Fee component links could not be matched cleanly.' };
    }
    if (schedules.some(sched => !components.some(comp => comp.fields?.schedule_id === sched.object_key))) {
      return { supported: false, reason: 'One of the fee schedules has no components attached.' };
    }
    return { supported: true, workflow: 'fees', kind: 'fees' };
  }

  // Generic single-target create workflow
  if (targets.length === 1 && targets[0].action === 'create' && FIELDS[targets[0].kind]) {
    return { supported: true, workflow: targets[0].kind, kind: targets[0].kind };
  }

  return { supported: false, reason: 'This multi-target proposal uses a custom structure and opens in the structured fallback editor.' };
}

export function extractProposalBaseFields(proposal, targetRecord, remoteBaseFields = null) {
  if (remoteBaseFields && typeof remoteBaseFields === 'object') return remoteBaseFields;
  const fromSnapshot = proposal?.base_snapshot?.[targetRecord.object_key]?.fields;
  if (fromSnapshot && typeof fromSnapshot === 'object') return fromSnapshot;
  const diffs = proposal?.differences?.[targetRecord.object_key];
  if (!diffs) return null;
  const reconstructed = {};
  for (const [name, diff] of Object.entries(diffs)) {
    reconstructed[name] = diff?.before ?? null;
  }
  return reconstructed;
}

export function hydrateProposalState(proposal, remoteBaseRecord = null) {
  const detection = detectProposalWorkflow(proposal);
  const payload = proposal?.payload || {};
  const targets = payload.targets || [];
  const { targets: _ignoredTargets, ...preservedPayloadMeta } = payload;

  const locators = {};
  const baselineClaims = {};
  const baselineFieldsByKey = {};
  const preservedTargetMeta = {};
  const names = { ...(proposal?.reference_labels || {}), ...(remoteBaseRecord?.reference_labels || {}) };

  for (const rec of targets) {
    baselineFieldsByKey[rec.object_key] = { ...(rec.fields || {}) };
    preservedTargetMeta[rec.object_key] = targetMetaOf(rec);
    const computedLabel = rowLabel(rec, names);
    if (computedLabel && computedLabel !== 'Catalog record' && !names[rec.object_key]) {
      names[rec.object_key] = computedLabel;
    }
    for (const [fieldName, claim] of Object.entries(rec.claims || {})) {
      const claimKey = rec.object_key + '/' + fieldName;
      locators[claimKey] = claim;
      baselineClaims[claimKey] = claim;
    }
  }

  const baseState = {
    supported: detection.supported,
    reason: detection.reason || '',
    workflow: detection.workflow || 'fallback',
    kind: detection.kind || targets[0]?.kind || 'campus',
    mode: proposal?.status === 'DRAFT' ? 'draft_edit' : 'proposal_revise',
    title: proposal?.title || '',
    note: proposal?.summary_note || '',
    locators,
    baselineClaims,
    baselineFieldsByKey,
    preservedTargetMeta,
    preservedPayloadMeta,
    names,
    keys: {},
    time: proposal?.created_at || new Date().toISOString(),
    extras: [],
    existingOrg: false,
    includeAffiliation: false,
    includeOffering: false,
    includeCampusFee: false,
    includeSecondBasis: false,
    existingScheduleId: null,
    existingSchedules: [],
    feeComponents: [createEmptyFeeComponent()],
    hasRoute: false,
    record: null,
    values: {
      organization: allFieldSlots('organization', { country_code: 'IN' }),
      campus: allFieldSlots('campus', {}),
      affiliation: allFieldSlots('affiliation', {}),
      course: allFieldSlots('course', {}),
      offering: allFieldSlots('offering', { delivery_variant_code: 'main' }),
      fee_schedule: allFieldSlots('fee_schedule', { currency: 'INR', tariff_code: 'standard' }),
      fee_component: allFieldSlots('fee_component', { component_code: 'tuition', variant_code: 'main' }),
      additional_fee: allFieldSlots('fee_component', { component_code: 'tuition', variant_code: 'main' }),
      initial: {},
    },
  };

  if (!detection.supported) {
    return { ...baseState, fallbackTargets: targets };
  }

  const byKind = {};
  for (const item of targets) (byKind[item.kind] ||= []).push(item);

  if (detection.workflow === 'edit' || detection.workflow === 'withdraw') {
    const rec = targets[0];
    const baseFields = extractProposalBaseFields(proposal, rec, remoteBaseRecord?.fields);
    const mergedFields = rec.action === 'withdraw'
      ? (baseFields || {})
      : { ...(baseFields || {}), ...(rec.fields || {}) };
    baseState.values[rec.kind] = allFieldSlots(rec.kind, mergedFields);
    baseState.values.initial = baseState.values[rec.kind];
    baseState.keys[rec.kind] = rec.object_key;
    baseState.record = {
      public_key: rec.object_key,
      latest: rec.base_version_id,
      fields: baseFields,
      reference_labels: names,
    };
    return baseState;
  }

  const hydrateFeeTargets = (schedules = [], components = []) => {
    baseState.includeCampusFee = true;
    const baseTariff = schedules.length
      ? (schedules.length === 1 && components.length === 1
          ? stripTariffUnit(schedules[0].fields?.tariff_code, components[0].fields?.billing_unit)
          : normalizeBaseTariff(schedules[0].fields?.tariff_code))
      : 'standard';

    if (schedules.length > 0) {
      const primary = schedules[0];
      baseState.keys['fee_component-schedule'] = primary.object_key;
      preservedTargetMeta[primary.object_key].originalTariffCode = primary.fields?.tariff_code || '';
      baseState.values.fee_schedule = allFieldSlots('fee_schedule', {
        ...primary.fields,
        tariff_code: baseTariff,
      });
      baseState.existingSchedules = schedules.map((s, idx) => ({
        object_key: s.object_key,
        tariffCode: s.fields?.tariff_code || '',
        baseTariff: idx === 0 ? baseTariff : normalizeBaseTariff(s.fields?.tariff_code),
        bucketType: s.fields?.tariff_code?.endsWith('-full_program') ? 'full_program' : (idx === 0 ? 'primary' : 'alt'),
        meta: preservedTargetMeta[s.object_key],
      }));
      if (schedules.length > 1) {
        const secondSched = schedules[1];
        const secondComp = components.find(c => c.fields?.schedule_id === secondSched.object_key) || components[1];
        baseState.includeSecondBasis = true;
        baseState.keys['additional_fee-schedule'] = secondSched.object_key;
        preservedTargetMeta[secondSched.object_key].originalTariffCode = secondSched.fields?.tariff_code || '';
        if (secondComp) {
          baseState.keys.additional_fee = secondComp.object_key;
          baseState.values.additional_fee = allFieldSlots('fee_component', secondComp.fields);
        }
      }
    } else if (components[0]?.fields?.schedule_id) {
      baseState.existingScheduleId = components[0].fields.schedule_id;
      baseState.values.fee_schedule = {
        ...baseState.values.fee_schedule,
        schedule_id: components[0].fields.schedule_id,
      };
    }

    if (components.length > 0) {
      baseState.feeComponents = components.map(comp => ({
        ...allFieldSlots('fee_component', comp.fields),
        id: comp.object_key,
        _objectKey: comp.object_key,
        _scheduleKey: comp.fields?.schedule_id || null,
        _flagsTouched: true,
        _unitTouched: true,
      }));
      baseState.keys.fee_component = components[0].object_key;
      baseState.values.fee_component = allFieldSlots('fee_component', components[0].fields);
    }
  };

  if (detection.workflow === 'college') {
    const org = byKind.organization?.[0];
    const campus = byKind.campus[0];
    const route = byKind.public_route?.[0];
    const aff = byKind.affiliation?.[0];
    const offerings = byKind.offering || [];
    const schedules = byKind.fee_schedule || [];
    const components = byKind.fee_component || [];

    baseState.existingOrg = !org;
    if (org) {
      baseState.keys.organization = org.object_key;
      baseState.values.organization = allFieldSlots('organization', org.fields);
    }
    baseState.keys.campus = campus.object_key;
    const campusSlug = route ? slugFromRoute(route, '/colleges/') : '';
    baseState.values.campus = {
      ...allFieldSlots('campus', campus.fields),
      slug: campusSlug,
    };
    if (route) {
      baseState.hasRoute = true;
      baseState.keys.route = route.object_key;
      baseState.time = route.fields?.effective_at || baseState.time;
      preservedTargetMeta[route.object_key].originalRouteFields = { ...(route.fields || {}) };
    }
    if (aff) {
      baseState.includeAffiliation = true;
      baseState.keys.affiliation = aff.object_key;
      baseState.values.affiliation = allFieldSlots('affiliation', aff.fields);
    }
    if (offerings.length > 0) {
      baseState.includeOffering = true;
      const first = offerings[0];
      baseState.keys.offering = first.object_key;
      baseState.values.offering = allFieldSlots('offering', first.fields);
      const extraOfferings = offerings.slice(1);
      baseState.extras = extraOfferings.map(item => item.object_key);
      for (const extra of extraOfferings) {
        baseState.keys[extra.object_key] = extra.object_key;
        baseState.values[extra.object_key] = allFieldSlots('offering', extra.fields);
      }
    }
    if (schedules.length > 0 && components.length > 0) {
      hydrateFeeTargets(schedules, components);
    }
    return baseState;
  }

  if (detection.workflow === 'course') {
    const course = byKind.course[0];
    const route = byKind.public_route?.[0];
    baseState.keys.course = course.object_key;
    const courseSlug = route ? slugFromRoute(route, '/courses/') : '';
    baseState.values.course = {
      stream: '',
      ...allFieldSlots('course', course.fields),
      slug: courseSlug,
    };
    if (route) {
      baseState.hasRoute = true;
      baseState.keys.route = route.object_key;
      baseState.time = route.fields?.effective_at || baseState.time;
      preservedTargetMeta[route.object_key].originalRouteFields = { ...(route.fields || {}) };
    }
    return baseState;
  }

  if (detection.workflow === 'offering') {
    const offering = byKind.offering[0];
    const schedules = byKind.fee_schedule || [];
    const components = byKind.fee_component || [];
    baseState.keys.offering = offering.object_key;
    baseState.values.offering = allFieldSlots('offering', offering.fields);
    if (schedules.length > 0 && components.length > 0) {
      hydrateFeeTargets(schedules, components);
    }
    return baseState;
  }

  if (detection.workflow === 'fees') {
    hydrateFeeTargets(byKind.fee_schedule || [], byKind.fee_component || []);
    return baseState;
  }

  // Generic single-target create workflow
  const rec = targets[0];
  baseState.keys[rec.kind] = rec.object_key;
  baseState.values[rec.kind] = allFieldSlots(rec.kind, rec.fields);
  baseState.values.initial = baseState.values[rec.kind];
  return baseState;
}

export function buildLocalDisplayNames({ workflow, kind, values, keys, names = {}, extras = [], targets = [], existingOrg = false }) {
  const merged = { ...names };
  const orgKey = existingOrg ? values?.campus?.organization_id : keys?.organization;
  if (orgKey && !existingOrg && (values?.organization?.display_name || values?.organization?.legal_name)) {
    merged[orgKey] = values.organization.display_name || values.organization.legal_name;
  }
  const campusKey = keys?.campus;
  if (campusKey && values?.campus?.display_name) {
    merged[campusKey] = values.campus.display_name;
  }
  const courseKey = keys?.course;
  if (courseKey && values?.course?.title) {
    merged[courseKey] = values.course.title;
  }
  const offeringTitle = (fields) => {
    if (!fields) return '';
    return fields.official_title || [merged[fields.course_id], merged[fields.campus_id] || merged[campusKey]].filter(Boolean).join(' at ')
      || merged[fields.course_id] || '';
  };
  if (keys?.offering) {
    const label = offeringTitle(values?.offering);
    if (label) merged[keys.offering] = label;
  }
  for (const slot of extras) {
    const offKey = keys?.[slot] || slot;
    const label = offeringTitle(values?.[slot]);
    if (label) merged[offKey] = label;
  }
  if (workflow === 'fees' || workflow === 'offering' || workflow === 'college') {
    const schedKey = keys?.['fee_component-schedule'];
    if (schedKey && values?.fee_schedule?.tariff_code) {
      merged[schedKey] = values.fee_schedule.tariff_code;
    }
  }
  if (kind && keys?.[kind] && values?.[kind]) {
    const label = rowLabel({ object_key: keys[kind], fields: values[kind] }, merged);
    if (label && label !== 'Catalog record') merged[keys[kind]] = label;
  }
  for (const item of targets) {
    const label = rowLabel(item, merged);
    if (label && label !== 'Catalog record') merged[item.object_key] = label;
  }
  return merged;
}

async function buildRouteForTarget({ keys, kind, ownerKey, slug, time, preservedTargetMeta }) {
  const routeKey = stableKey(keys, 'route');
  const meta = preservedTargetMeta?.[routeKey] || {};
  const original = meta.originalRouteFields;
  const expectedPath = '/' + (kind === 'campus' ? 'colleges' : 'courses') + '/' + slug;
  if (original && original.normalized_path === expectedPath && original.object_id === ownerKey) {
    return target('public_route', routeKey, { ...original }, meta.base_version_id ?? null, meta.action || 'create', meta);
  }
  return routeTarget(routeKey, kind, ownerKey, slug, time, meta, meta.extraFields || {});
}

export async function assembleTargetsFromState({
  workflow,
  kind,
  record,
  existingOrg,
  includeAffiliation,
  includeOffering,
  includeCampusFee,
  includeSecondBasis,
  values,
  extras,
  keys,
  time,
  preservedTargetMeta = {},
  feeBasisName = 'billing_unit',
  feeComponents = null,
  existingSchedules = [],
  existingScheduleId = null,
}) {
  const metaOf = key => preservedTargetMeta[key] || {};
  const extraOf = key => metaOf(key).extraFields || {};

  if (workflow === 'withdraw') {
    const meta = metaOf(record.public_key);
    return [target(kind, record.public_key, {}, record.latest, 'withdraw', meta)];
  }
  if (record) {
    const baseFields = record.fields || {};
    const fields = { ...extraOf(record.public_key), ...givenFields(kind, values[kind], record.fields ? baseFields : null) };
    if (!Object.keys(fields).length) throw new Error('Change at least one field before continuing.');
    return [target(kind, record.public_key, fields, record.latest, 'update', metaOf(record.public_key))];
  }

  function buildFeeTargets(offeringKey) {
    if (Array.isArray(feeComponents) && feeComponents.length > 0) {
      return buildFeeTargetsFromRows({
        rows: feeComponents,
        scheduleInputs: values.fee_schedule,
        offeringKey,
        existingScheduleId,
        keysRef: keys,
        preservedTargetMeta,
        existingSchedules,
      });
    }
    const buildLegacySlot = (slot) => {
      const scheduleKey = stableKey(keys, slot + '-schedule');
      const componentKey = stableKey(keys, slot);
      const schedMeta = metaOf(scheduleKey);
      const compMeta = metaOf(componentKey);
      const compInputs = values[slot];
      const schedInputs = values.fee_schedule;
      const origTariff = schedMeta.originalTariffCode;
      const strippedOrig = origTariff ? stripTariffUnit(origTariff, compInputs?.billing_unit) : '';
      const rawTariffCode = origTariff && schedInputs?.tariff_code === strippedOrig ? origTariff : null;
      return newFeeTargets({
        scheduleKey,
        componentKey,
        offeringKey,
        scheduleInputs: schedInputs,
        componentInputs: compInputs,
        scheduleExtra: extraOf(scheduleKey),
        componentExtra: extraOf(componentKey),
        scheduleMeta: schedMeta,
        componentMeta: compMeta,
        rawTariffCode,
      });
    };
    if (workflow === 'fees' && includeSecondBasis) {
      return [...buildLegacySlot('fee_component'), ...buildLegacySlot('additional_fee')];
    }
    return buildLegacySlot('fee_component');
  }

  if (workflow === 'offering') {
    const key = stableKey(keys, 'offering');
    const meta = metaOf(key);
    const offering = target('offering', key, { ...extraOf(key), ...givenFields('offering', values.offering) },
      meta.base_version_id ?? null, meta.action || 'create', meta);
    return includeCampusFee ? [offering, ...buildFeeTargets(key)] : [offering];
  }

  if (workflow === 'college') {
    const campusKey = stableKey(keys, 'campus');
    const organizationKey = existingOrg ? values.campus.organization_id : stableKey(keys, 'organization');
    const courseLimit = MAX_COLLEGE_COURSES;
    const result = [];
    if (!existingOrg) {
      const orgMeta = metaOf(organizationKey);
      result.push(target('organization', organizationKey, {
        ...extraOf(organizationKey), ...givenFields('organization', values.organization),
      }, orgMeta.base_version_id ?? null, orgMeta.action || 'create', orgMeta));
    }
    const campusMeta = metaOf(campusKey);
    result.push(target('campus', campusKey, {
      ...extraOf(campusKey), ...givenFields('campus', values.campus), organization_id: organizationKey,
    }, campusMeta.base_version_id ?? null, campusMeta.action || 'create', campusMeta));
    if (values.campus.slug) {
      result.push(await buildRouteForTarget({ keys, kind: 'campus', ownerKey: campusKey, slug: values.campus.slug, time, preservedTargetMeta }));
    }
    if (includeAffiliation) {
      const affKey = stableKey(keys, 'affiliation');
      const affMeta = metaOf(affKey);
      result.push(target('affiliation', affKey, {
        scope_kind: 'campus', scope_key: 'campus', ...extraOf(affKey),
        ...givenFields('affiliation', values.affiliation), campus_id: campusKey,
      }, affMeta.base_version_id ?? null, affMeta.action || 'create', affMeta));
    }
    if (includeOffering) {
      const offeringKey = stableKey(keys, 'offering');
      const offMeta = metaOf(offeringKey);
      result.push(target('offering', offeringKey, {
        ...extraOf(offeringKey), ...givenFields('offering', values.offering), campus_id: campusKey,
      }, offMeta.base_version_id ?? null, offMeta.action || 'create', offMeta));
      if (extras.length + 1 > courseLimit) throw new Error('Remove extra courses before continuing.');
      for (const slot of extras) {
        const extraKey = stableKey(keys, slot);
        const extraMeta = metaOf(extraKey);
        const fields = { ...extraOf(extraKey), ...givenFields('offering', values[slot]) };
        if (result.some(item => item.kind === 'offering' && ['course_id', 'mode_code', 'delivery_variant_code']
          .every(name => item.fields[name] === fields[name]))) {
          throw new Error('This course and study mode already appear above. Choose a different course or variant.');
        }
        result.push(target('offering', extraKey, { ...fields, campus_id: campusKey },
          extraMeta.base_version_id ?? null, extraMeta.action || 'create', extraMeta));
      }
      if (includeCampusFee) {
        if (extras.length) {
          throw new Error('Remove additional courses before adding fee entries in the same college draft.');
        }
        const feeTargets = buildFeeTargets(offeringKey);
        if (result.length + feeTargets.length > 5) {
          throw new Error('This college draft exceeds the 5-target guided limit. Reduce fee items or save courses first.');
        }
        result.push(...feeTargets);
      }
    }
    return result;
  }

  if (workflow === 'fees') {
    if (!Array.isArray(feeComponents) && includeSecondBasis && values.fee_component[feeBasisName] === values.additional_fee[feeBasisName]) {
      throw new Error('Choose different billing bases for the two schedules.');
    }
    return buildFeeTargets();
  }

  const objectKey = stableKey(keys, kind);
  const meta = metaOf(objectKey);
  const source = values[kind] || values.initial;
  const fields = { ...extraOf(objectKey), ...givenFields(kind, source) };
  if (kind === 'affiliation') Object.assign(fields, { scope_kind: 'campus', scope_key: 'campus', ...extraOf(objectKey) });
  const result = [target(kind, objectKey, fields, meta.base_version_id ?? null, meta.action || 'create', meta)];
  if (source.slug) {
    result.push(await buildRouteForTarget({ keys, kind, ownerKey: objectKey, slug: source.slug, time, preservedTargetMeta }));
  }
  return result;
}

export function validateGuidedFields(state) {
  const result = validateAllWizardSteps({
    ...state,
    title: state.title ?? 'Draft',
  });
  if (result.valid) return null;
  const first = result.orderedErrors[0] || result.sectionErrors[0];
  return first
    ? { message: first.message, step: first.step, slot: first.slot, field: first.field }
    : null;
}

export function clearClaimsForChangedField({
  locators,
  objectKey,
  kind,
  fieldName,
  newValue,
  baselineClaims,
  baselineFieldsByKey,
}) {
  const next = { ...locators };
  const affected = [fieldName];
  if (kind === 'organization' && fieldName === 'legal_name') affected.push('normalized_name');
  if (kind === 'entity_alias' && fieldName === 'label') affected.push('normalized_label');
  if (kind === 'fee_component' && fieldName === 'status') affected.push('amount');
  if (kind === 'campus' && fieldName === 'slug') {
    // Route claims are keyed by route object_key, handled separately if route changes
  }

  for (const name of affected) {
    const claimKey = objectKey + '/' + name;
    const baseFields = baselineFieldsByKey?.[objectKey];
    const baseClaim = baselineClaims?.[claimKey];
    if (baseClaim && baseFields && name === fieldName && fieldsEqual(kind, name, newValue, baseFields[name])) {
      next[claimKey] = baseClaim;
    } else if (Object.hasOwn(next, claimKey) && (typeof next[claimKey] === 'object' || next[claimKey] === '')) {
      delete next[claimKey];
    }
  }
  return next;
}

export function assembleWithEvidence(assembleArgs, locators, baselineClaims, baselineFieldsByKey) {
  return assembleTargetsFromState(assembleArgs).then(targets => ({
    targets: applyEvidence(targets, locators, baselineClaims, baselineFieldsByKey),
  }));
}
