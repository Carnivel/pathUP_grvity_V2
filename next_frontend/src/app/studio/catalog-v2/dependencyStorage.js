const SCOPE_PREFIX = 'pathup_studio_dep_prep_v1:';
const INDEX_PREFIX = 'pathup_studio_dep_index_v1:';
const HANDOFF_PREFIX = 'pathup_studio_dep_handoff_v1:';

function getLocalStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function buildDependencyScopeKey(username, scopeId) {
  if (!username || !scopeId) return null;
  return `${SCOPE_PREFIX}${String(username).trim()}:${String(scopeId).trim()}`;
}

export function buildUserIndexKey(username) {
  if (!username) return null;
  return `${INDEX_PREFIX}${String(username).trim()}`;
}

function sanitizePreparedOffering(offering) {
  if (!offering || typeof offering !== 'object') return null;
  const allowed = [
    'mode_code',
    'delivery_variant_code',
    'offering_status',
    'official_title',
    'duration_months',
    'language_code',
    'first_year_id',
    'last_year_id',
  ];
  const out = {};
  for (const key of allowed) {
    if (offering[key] != null && offering[key] !== '') {
      out[key] = offering[key];
    }
  }
  return Object.keys(out).length ? out : null;
}

function sanitizePreparedFees(fees) {
  if (!fees || typeof fees !== 'object') return null;
  const schedule = fees.schedule && typeof fees.schedule === 'object' ? { ...fees.schedule } : {};
  const rows = Array.isArray(fees.rows)
    ? fees.rows.filter(Boolean).map(r => ({
        id: r.id || undefined,
        component_code: r.component_code || 'tuition',
        variant_code: r.variant_code || 'main',
        billing_unit: r.billing_unit || 'year',
        status: r.status || 'known',
        amount: r.amount ?? '',
        cadence_count: r.cadence_count ?? '',
        required_flag: r.required_flag ?? 'true',
        refundable_flag: r.refundable_flag ?? 'false',
        description: r.description ?? '',
      }))
    : [];
  if (!Object.keys(schedule).length && !rows.length) return null;
  return { schedule, rows };
}

export function sanitizeDependencyItem(item) {
  if (!item || typeof item !== 'object') return null;
  return {
    localId: String(item.localId || crypto.randomUUID()),
    courseProposalId: Number.isInteger(Number(item.courseProposalId)) && Number(item.courseProposalId) > 0
      ? Number(item.courseProposalId)
      : null,
    courseObjectKey: typeof item.courseObjectKey === 'string' && item.courseObjectKey ? item.courseObjectKey : null,
    courseTitle: typeof item.courseTitle === 'string' ? item.courseTitle : '',
    lastKnownStatus: typeof item.lastKnownStatus === 'string' ? item.lastKnownStatus : 'LOCAL_ONLY',
    reviewNote: typeof item.reviewNote === 'string' ? item.reviewNote : '',
    publishedCourseKey: typeof item.publishedCourseKey === 'string' && item.publishedCourseKey ? item.publishedCourseKey : null,
    publishedCourseLabel: typeof item.publishedCourseLabel === 'string' && item.publishedCourseLabel ? item.publishedCourseLabel : null,
    verifiedActive: typeof item.verifiedActive === 'boolean' ? item.verifiedActive : null,
    linkedToProposal: Boolean(item.linkedToProposal),
    preparedOffering: sanitizePreparedOffering(item.preparedOffering),
    preparedFees: sanitizePreparedFees(item.preparedFees),
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
  };
}

function updateUserIndex(storage, username, scopeId, summary) {
  const indexKey = buildUserIndexKey(username);
  if (!indexKey || !storage) return;
  try {
    const raw = storage.getItem(indexKey);
    const parsed = raw ? JSON.parse(raw) : {};
    const entries = parsed && typeof parsed === 'object' ? parsed : {};
    if (!summary || !summary.dependenciesCount) {
      delete entries[scopeId];
    } else {
      entries[scopeId] = {
        scopeId,
        collegeTitle: summary.collegeTitle || 'College setup',
        proposalId: summary.proposalId || null,
        campusKey: summary.campusKey || null,
        dependenciesCount: summary.dependenciesCount,
        pendingTitles: summary.pendingTitles || [],
        updatedAt: new Date().toISOString(),
      };
    }
    if (Object.keys(entries).length === 0) {
      storage.removeItem(indexKey);
    } else {
      storage.setItem(indexKey, JSON.stringify(entries));
    }
  } catch {
    // Ignore storage index failures
  }
}

export function readDependencyScope(username, scopeId) {
  const key = buildDependencyScopeKey(username, scopeId);
  const storage = getLocalStorage();
  if (!key || !storage) return { dependencies: [], meta: {} };
  try {
    const raw = storage.getItem(key);
    if (!raw) return { dependencies: [], meta: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || String(parsed.username || '') !== String(username)) {
      return { dependencies: [], meta: {} };
    }
    const deps = Array.isArray(parsed.dependencies)
      ? parsed.dependencies.map(sanitizeDependencyItem).filter(Boolean)
      : [];
    return {
      dependencies: deps,
      meta: parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : {},
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return { dependencies: [], meta: {} };
  }
}

export function writeDependencyScope(username, scopeId, dependencies, meta = {}) {
  const key = buildDependencyScopeKey(username, scopeId);
  const storage = getLocalStorage();
  if (!key || !storage) return { ok: false, storageUnavailable: true };

  const cleanDeps = (dependencies || []).map(sanitizeDependencyItem).filter(Boolean);
  try {
    if (!cleanDeps.length) {
      storage.removeItem(key);
      updateUserIndex(storage, username, scopeId, null);
      return { ok: true, storageUnavailable: false };
    }
    const payload = {
      username: String(username),
      scopeId: String(scopeId),
      dependencies: cleanDeps,
      meta: {
        collegeTitle: meta.collegeTitle || '',
        proposalId: meta.proposalId || null,
        campusKey: meta.campusKey || null,
        workflow: meta.workflow || 'college',
      },
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(key, JSON.stringify(payload));
    updateUserIndex(storage, username, scopeId, {
      collegeTitle: payload.meta.collegeTitle,
      proposalId: payload.meta.proposalId,
      campusKey: payload.meta.campusKey,
      dependenciesCount: cleanDeps.length,
      pendingTitles: cleanDeps.map(d => d.courseTitle).filter(Boolean).slice(0, 4),
    });
    return { ok: true, storageUnavailable: false };
  } catch {
    return { ok: false, storageUnavailable: true };
  }
}

export function clearDependencyScope(username, scopeId) {
  const key = buildDependencyScopeKey(username, scopeId);
  const storage = getLocalStorage();
  if (!key || !storage) return;
  try {
    storage.removeItem(key);
    updateUserIndex(storage, username, scopeId, null);
  } catch {
    // Ignore storage errors
  }
}

export function migrateDependencyScope(username, fromScopeId, toScopeId, meta = {}) {
  if (!username || !fromScopeId || !toScopeId || fromScopeId === toScopeId) return false;
  const current = readDependencyScope(username, fromScopeId);
  if (!current.dependencies.length) return false;
  const res = writeDependencyScope(username, toScopeId, current.dependencies, {
    ...current.meta,
    ...meta,
  });
  if (res.ok) {
    clearDependencyScope(username, fromScopeId);
    return true;
  }
  return false;
}

export function listUserDependencyScopes(username) {
  const indexKey = buildUserIndexKey(username);
  const storage = getLocalStorage();
  if (!indexKey || !storage) return [];
  try {
    const raw = storage.getItem(indexKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return [];
    return Object.values(parsed)
      .filter(item => item && item.dependenciesCount > 0)
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  } catch {
    return [];
  }
}

export function saveOfferingResumeHandoff(username, dep, { campusKey = '', collegeTitle = '' } = {}) {
  const storage = getLocalStorage();
  if (!username || !storage || !dep) return null;
  const handoffId = crypto.randomUUID();
  const key = `${HANDOFF_PREFIX}${String(username).trim()}:${handoffId}`;
  try {
    storage.setItem(key, JSON.stringify({
      username: String(username),
      campusKey,
      collegeTitle,
      courseKey: dep.publishedCourseKey || dep.courseObjectKey || '',
      courseLabel: dep.publishedCourseLabel || dep.courseTitle || '',
      preparedOffering: sanitizePreparedOffering(dep.preparedOffering),
      preparedFees: sanitizePreparedFees(dep.preparedFees),
      createdAt: new Date().toISOString(),
    }));
    return handoffId;
  } catch {
    return null;
  }
}

export function readOfferingResumeHandoff(username, handoffId) {
  const storage = getLocalStorage();
  if (!username || !handoffId || !storage) return null;
  const key = `${HANDOFF_PREFIX}${String(username).trim()}:${String(handoffId).trim()}`;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || String(parsed.username || '') !== String(username)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOfferingResumeHandoff(username, handoffId) {
  const storage = getLocalStorage();
  if (!username || !handoffId || !storage) return;
  const key = `${HANDOFF_PREFIX}${String(username).trim()}:${String(handoffId).trim()}`;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore
  }
}
