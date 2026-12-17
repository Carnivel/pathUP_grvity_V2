import { studioApi } from '@/lib/studioApi';
import { catalogQuery } from './shared';
import { validatePublishedCourseMatch } from './dependencyModel';

/**
 * Refresh a single tracked course dependency against live backend proposal and catalog APIs.
 * Never auto-approves, auto-publishes, or creates fake published keys.
 */
export async function refreshSingleDependency(dep, catalogFn = studioApi.catalogV2) {
  if (!dep || (!dep.courseProposalId && !dep.courseObjectKey)) {
    return { dep, error: null };
  }

  const now = new Date().toISOString();
  let proposalId = dep.courseProposalId;
  let proposal = null;

  try {
    if (proposalId) {
      try {
        proposal = await catalogFn('/' + proposalId);
      } catch (err) {
        if (err?.status === 403) {
          return {
            dep: {
              ...dep,
              lastKnownStatus: 'INACCESSIBLE',
              reviewNote: '',
              verifiedActive: false,
              publishedCourseKey: null,
              updatedAt: now,
            },
            error: null,
          };
        }
        if (err?.status === 404) {
          // Check if the object_key was published under another proposal before marking MISSING
          if (dep.courseObjectKey) {
            const entityRes = await catalogFn(catalogQuery({ resource: 'entities', kind: 'course', key: dep.courseObjectKey }));
            const activeEntity = entityRes?.results?.[0];
            if (activeEntity) {
              const validation = validatePublishedCourseMatch(dep, activeEntity);
              if (validation.valid) {
                return {
                  dep: {
                    ...dep,
                    lastKnownStatus: 'PUBLISHED',
                    verifiedActive: true,
                    publishedCourseKey: validation.publicKey,
                    publishedCourseLabel: validation.resolvedTitle,
                    updatedAt: now,
                  },
                  error: null,
                };
              }
            }
          }
          return {
            dep: {
              ...dep,
              lastKnownStatus: 'MISSING',
              verifiedActive: false,
              publishedCourseKey: null,
              updatedAt: now,
            },
            error: null,
          };
        }
        throw err;
      }
    }

    // If superseded, check whether a replacement revision exists for the same courseObjectKey
    if (proposal && proposal.status === 'SUPERSEDED' && dep.courseObjectKey) {
      try {
        const chainRes = await catalogFn(catalogQuery({ object_key: dep.courseObjectKey, limit: 10 }));
        const replacement = (chainRes?.results || []).find(
          item => item.id !== proposal.id && item.status !== 'SUPERSEDED'
        );
        if (replacement) {
          proposalId = replacement.id;
          proposal = await catalogFn('/' + replacement.id);
        }
      } catch {
        // Keep SUPERSEDED state if replacement lookup fails
      }
    }

    const courseTarget = (proposal?.payload?.targets || []).find(t => t.kind === 'course');
    const courseObjectKey = courseTarget?.object_key || dep.courseObjectKey || null;
    const courseTitle = courseTarget?.fields?.title || dep.courseTitle || proposal?.title || '';
    const status = String(proposal?.status || dep.lastKnownStatus || 'DRAFT').toUpperCase();
    const reviewNote = proposal?.review_note || '';

    if (status === 'PUBLISHED' && courseObjectKey) {
      const entityRes = await catalogFn(catalogQuery({ resource: 'entities', kind: 'course', key: courseObjectKey }));
      const activeEntity = entityRes?.results?.[0] || null;
      if (activeEntity) {
        const validation = validatePublishedCourseMatch({ ...dep, courseObjectKey, courseTitle }, activeEntity);
        if (validation.valid) {
          return {
            dep: {
              ...dep,
              courseProposalId: proposalId,
              courseObjectKey,
              courseTitle,
              lastKnownStatus: 'PUBLISHED',
              reviewNote,
              verifiedActive: true,
              publishedCourseKey: validation.publicKey,
              publishedCourseLabel: validation.resolvedTitle,
              updatedAt: now,
            },
            error: null,
          };
        }
      }

      // Check whether the published record was subsequently withdrawn
      try {
        const withdrawnRes = await catalogFn(
          catalogQuery({ resource: 'entities', kind: 'course', key: courseObjectKey, include_withdrawn: '1' })
        );
        if (withdrawnRes?.results?.[0]?.action === 'withdraw') {
          return {
            dep: {
              ...dep,
              courseProposalId: proposalId,
              courseObjectKey,
              courseTitle,
              lastKnownStatus: 'WITHDRAWN',
              reviewNote,
              verifiedActive: false,
              publishedCourseKey: null,
              updatedAt: now,
            },
            error: null,
          };
        }
      } catch {
        // Ignore fallback check failure
      }

      return {
        dep: {
          ...dep,
          courseProposalId: proposalId,
          courseObjectKey,
          courseTitle,
          lastKnownStatus: 'PUBLISHED',
          reviewNote,
          verifiedActive: false,
          publishedCourseKey: null,
          updatedAt: now,
        },
        error: null,
      };
    }

    return {
      dep: {
        ...dep,
        courseProposalId: proposalId,
        courseObjectKey,
        courseTitle,
        lastKnownStatus: status,
        reviewNote,
        verifiedActive: false,
        publishedCourseKey: null,
        updatedAt: now,
      },
      error: null,
    };
  } catch (error) {
    return { dep, error };
  }
}

/**
 * Refresh all dependencies independently so one failure does not block others.
 */
export async function refreshAllDependencies(dependencies = [], catalogFn = studioApi.catalogV2) {
  const settled = await Promise.all(dependencies.map(dep => refreshSingleDependency(dep, catalogFn)));
  return {
    dependencies: settled.map(item => item.dep),
    errors: settled.map(item => item.error).filter(Boolean),
  };
}
