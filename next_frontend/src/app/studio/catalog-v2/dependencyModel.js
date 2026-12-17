import { MAX_COLLEGE_COURSES } from './collegeLimits';
import { rowLabel } from './forms';

export const DEPENDENCY_TONES = {
  green: {
    cls: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    icon: '✓',
    toneLabel: 'Available',
  },
  amber: {
    cls: 'border-amber-300 bg-amber-50 text-amber-900',
    icon: '◔',
    toneLabel: 'Waiting',
  },
  red: {
    cls: 'border-rose-300 bg-rose-50 text-rose-900',
    icon: '!',
    toneLabel: 'Action required',
  },
  neutral: {
    cls: 'border-slate-300 bg-slate-100 text-slate-700',
    icon: '○',
    toneLabel: 'Draft',
  },
};

const TERMINAL_UNLINKABLE = new Set([
  'CHANGES_REQUESTED',
  'REJECTED',
  'CONFLICT',
  'WITHDRAWN',
  'SUPERSEDED',
  'MISSING',
  'INACCESSIBLE',
]);

/**
 * Normalize raw text for duplicate course comparison.
 */
export function normalizeCourseTitle(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Map a tracked prerequisite course dependency + optional live catalog entity check
 * to an accessible, truthful status descriptor grounded in Core V2 proposal statuses.
 */
export function mapDependencyStatus(dep, { activeEntity = null } = {}) {
  if (!dep) {
    return {
      key: 'local',
      tone: 'neutral',
      badgeText: 'Prepared locally',
      accessibleLabel: 'Status: Prepared locally',
      explanation: 'Prepared locally in this browser only.',
      canLink: false,
      needsAttention: false,
    };
  }

  const rawStatus = String(dep.lastKnownStatus || 'LOCAL_ONLY').toUpperCase();
  const note = String(dep.reviewNote || '').trim();
  const isWithdrawnEntity = activeEntity?.action === 'withdraw';
  const hasVerifiedActive = Boolean(
    (activeEntity && !isWithdrawnEntity && activeEntity.public_key)
    || (dep.publishedCourseKey && dep.verifiedActive !== false && rawStatus === 'PUBLISHED')
  );

  if (isWithdrawnEntity || rawStatus === 'WITHDRAWN') {
    return {
      key: 'withdrawn',
      tone: 'red',
      badgeText: 'Withdrawn',
      accessibleLabel: 'Status: Withdrawn — action required',
      explanation: 'This course record was withdrawn and cannot be linked to an offering.',
      canLink: false,
      needsAttention: true,
    };
  }

  if (rawStatus === 'MISSING') {
    return {
      key: 'missing',
      tone: 'red',
      badgeText: 'Missing proposal',
      accessibleLabel: 'Status: Missing proposal — action required',
      explanation: 'This linked course proposal could not be found. It may have been removed or created in another workspace.',
      canLink: false,
      needsAttention: true,
    };
  }

  if (rawStatus === 'INACCESSIBLE') {
    return {
      key: 'inaccessible',
      tone: 'red',
      badgeText: 'Access restricted',
      accessibleLabel: 'Status: Access restricted — action required',
      explanation: 'You do not have permission to view this course proposal.',
      canLink: false,
      needsAttention: true,
    };
  }

  if (rawStatus === 'CHANGES_REQUESTED') {
    return {
      key: 'returned',
      tone: 'red',
      badgeText: 'Returned',
      accessibleLabel: 'Status: Returned — action required',
      explanation: note
        ? `Returned by reviewer: ${note}`
        : 'Returned by a reviewer for changes. Revise and resubmit the course proposal before it can be linked.',
      canLink: false,
      needsAttention: true,
    };
  }

  if (rawStatus === 'REJECTED') {
    return {
      key: 'rejected',
      tone: 'red',
      badgeText: 'Rejected',
      accessibleLabel: 'Status: Rejected — action required',
      explanation: note
        ? `Rejected by reviewer: ${note}`
        : 'This course proposal was rejected. Review feedback or start a revised course proposal.',
      canLink: false,
      needsAttention: true,
    };
  }

  if (rawStatus === 'CONFLICT') {
    return {
      key: 'conflict',
      tone: 'red',
      badgeText: 'Conflict',
      accessibleLabel: 'Status: Conflict — action required',
      explanation: 'A catalog version conflict occurred on this course proposal. Open the proposal to reconcile it.',
      canLink: false,
      needsAttention: true,
    };
  }

  if (rawStatus === 'SUPERSEDED') {
    return {
      key: 'superseded',
      tone: 'neutral',
      badgeText: 'Superseded',
      accessibleLabel: 'Status: Superseded',
      explanation: 'This course proposal was replaced by a newer revision. Refresh availability or open it to follow the replacement.',
      canLink: false,
      needsAttention: true,
    };
  }

  if (rawStatus === 'PUBLISHED') {
    if (hasVerifiedActive) {
      if (dep.linkedToProposal) {
        return {
          key: 'published',
          tone: 'green',
          badgeText: 'Available · Linked',
          accessibleLabel: 'Status: Available and linked',
          explanation: 'Published to the catalog and linked to this college proposal.',
          canLink: true,
          needsAttention: false,
        };
      }
      return {
        key: 'published',
        tone: 'green',
        badgeText: 'Available',
        accessibleLabel: 'Status: Available to link',
        explanation: 'Published to the catalog and ready to link.',
        canLink: true,
        needsAttention: false,
      };
    }
    return {
      key: 'pending_verification',
      tone: 'amber',
      badgeText: 'Pending catalog sync',
      accessibleLabel: 'Status: Pending catalog verification',
      explanation: 'Proposal shows published, but the live catalog entry could not be confirmed yet. Click Refresh availability.',
      canLink: false,
      needsAttention: false,
    };
  }

  if (rawStatus === 'APPROVED') {
    return {
      key: 'approved',
      tone: 'amber',
      badgeText: 'Approved · awaiting publication',
      accessibleLabel: 'Status: Approved and awaiting publication',
      explanation: 'Approved by a reviewer. A publisher must publish it before it becomes selectable in offerings.',
      canLink: false,
      needsAttention: false,
    };
  }

  if (rawStatus === 'SUBMITTED') {
    return {
      key: 'submitted',
      tone: 'amber',
      badgeText: 'Submitted',
      accessibleLabel: 'Status: Submitted for review',
      explanation: 'Submitted for independent review. It will become selectable after approval and publication.',
      canLink: false,
      needsAttention: false,
    };
  }

  if (rawStatus === 'IN_REVIEW') {
    return {
      key: 'in_review',
      tone: 'amber',
      badgeText: 'Under review',
      accessibleLabel: 'Status: Under review',
      explanation: 'Submitted and awaiting independent review. It will become selectable after approval and publication.',
      canLink: false,
      needsAttention: false,
    };
  }

  if (rawStatus === 'DRAFT') {
    return {
      key: 'draft',
      tone: 'neutral',
      badgeText: 'Draft',
      accessibleLabel: 'Status: Draft',
      explanation: 'Saved as a draft proposal. Submit it for review, approval, and publication before linking.',
      canLink: false,
      needsAttention: false,
    };
  }

  return {
    key: 'local',
    tone: 'neutral',
    badgeText: 'Prepared locally',
    accessibleLabel: 'Status: Prepared locally in this browser',
    explanation: 'Prepared locally in this browser. Not saved on the server yet.',
    canLink: false,
    needsAttention: false,
  };
}

/**
 * Map a college/main proposal status string to the 4 Studio badge tones.
 */
export function mapCollegeProposalStatus(status, { hasRequiredFields = true, proposalId = null } = {}) {
  if (!proposalId && !status) {
    return hasRequiredFields
      ? { tone: 'green', badgeText: 'Ready', accessibleLabel: 'College details status: Ready' }
      : { tone: 'neutral', badgeText: 'In progress', accessibleLabel: 'College details status: In progress' };
  }
  const upper = String(status || 'DRAFT').toUpperCase();
  if (upper === 'PUBLISHED') {
    return { tone: 'green', badgeText: 'Published', accessibleLabel: 'College details status: Published' };
  }
  if (upper === 'APPROVED') {
    return { tone: 'amber', badgeText: 'Approved · awaiting publication', accessibleLabel: 'College details status: Approved and awaiting publication' };
  }
  if (upper === 'IN_REVIEW') {
    return { tone: 'amber', badgeText: 'Under review', accessibleLabel: 'College details status: Under review' };
  }
  if (['CHANGES_REQUESTED', 'REJECTED', 'CONFLICT'].includes(upper)) {
    return {
      tone: 'red',
      badgeText: upper === 'CHANGES_REQUESTED' ? 'Returned' : upper === 'REJECTED' ? 'Rejected' : 'Conflict',
      accessibleLabel: `College details status: ${upper.toLowerCase()}`,
    };
  }
  return { tone: 'neutral', badgeText: 'Draft', accessibleLabel: 'College details status: Draft' };
}

/**
 * Return ordered recommended next actions for a dependency entry.
 * Supported action IDs:
 * - continue_editing
 * - view_proposal
 * - refresh_availability
 * - resolve_issue
 * - add_fees
 * - resume_pending_work
 */
export function getRecommendedActions(dep, { canEdit = true, canResumeInCurrentForm = true } = {}) {
  const mapped = mapDependencyStatus(dep);
  const actions = [];
  const hasProposal = Boolean(dep?.courseProposalId);
  const rawStatus = String(dep?.lastKnownStatus || 'LOCAL_ONLY').toUpperCase();

  if (mapped.canLink && !dep?.linkedToProposal) {
    actions.push({
      id: 'resume_pending_work',
      label: canResumeInCurrentForm ? 'Resume pending work' : 'Open offering with prepared details',
      primary: true,
    });
  }

  if (rawStatus === 'DRAFT' && hasProposal && canEdit) {
    actions.push({ id: 'continue_editing', label: 'Continue editing', primary: false });
  }

  if (mapped.needsAttention) {
    actions.push({ id: 'resolve_issue', label: 'Resolve issue', primary: true });
  }

  if (hasProposal && rawStatus !== 'MISSING' && rawStatus !== 'INACCESSIBLE') {
    actions.push({ id: 'view_proposal', label: 'View proposal', primary: false });
  }

  if (hasProposal && !dep?.linkedToProposal && rawStatus !== 'INACCESSIBLE') {
    actions.push({ id: 'refresh_availability', label: 'Refresh availability', primary: false });
  }

  if (!dep?.preparedFees?.rows?.length && rawStatus !== 'INACCESSIBLE' && rawStatus !== 'MISSING') {
    actions.push({ id: 'add_fees', label: 'Add fees', primary: false });
  }

  return actions;
}

/**
 * Validate that a published course record fetched from `?resource=entities&kind=course`
 * truly matches the tracked course proposal before linking.
 */
export function validatePublishedCourseMatch(dep, entityRow) {
  if (!entityRow || !entityRow.public_key) {
    return { valid: false, reason: 'Published course record was not found in the catalog.' };
  }
  if (entityRow.action === 'withdraw') {
    return { valid: false, reason: 'This course record has been withdrawn and cannot be linked.' };
  }
  if (dep?.courseObjectKey && entityRow.public_key !== dep.courseObjectKey) {
    return {
      valid: false,
      reason: 'The published catalog record does not match the tracked course proposal identity.',
    };
  }
  const resolvedTitle = rowLabel(entityRow);
  const expected = normalizeCourseTitle(dep?.courseTitle);
  const actual = normalizeCourseTitle(resolvedTitle);
  const titleChanged = Boolean(expected && actual && expected !== actual);
  return {
    valid: true,
    publicKey: entityRow.public_key,
    resolvedTitle,
    titleChanged,
  };
}

/**
 * Detect potential duplicate courses in published catalog or open proposals
 * to avoid creating redundant course drafts on retry or overlap.
 */
export function findDuplicateCourseCandidate(
  { title = '', degreeId = '', disciplineId = '' },
  publishedCourses = [],
  pendingCourseProposals = []
) {
  const normTitle = normalizeCourseTitle(title);

  for (const row of publishedCourses) {
    if (row.action === 'withdraw') continue;
    const rowTitle = normalizeCourseTitle(rowLabel(row));
    const samePair = Boolean(
      degreeId && disciplineId &&
      row.fields?.degree_id === degreeId &&
      row.fields?.discipline_id === disciplineId
    );
    if ((normTitle && rowTitle === normTitle) || samePair) {
      return {
        kind: 'published',
        reason: samePair
          ? 'A published course already exists for this degree and discipline.'
          : 'A published course with this title already exists.',
        match: row,
      };
    }
  }

  for (const prop of pendingCourseProposals) {
    const status = String(prop.status || '').toUpperCase();
    if (status === 'REJECTED' || status === 'SUPERSEDED') continue;
    const courseTarget = (prop.targets || []).find(t => t.kind === 'course') || prop.courseTarget;
    const candidateTitle = normalizeCourseTitle(courseTarget?.label || prop.courseTitle || prop.title);
    const samePair = Boolean(
      degreeId && disciplineId &&
      courseTarget?.fields?.degree_id === degreeId &&
      courseTarget?.fields?.discipline_id === disciplineId
    );
    if ((normTitle && candidateTitle === normTitle) || samePair) {
      return {
        kind: 'proposal',
        reason: samePair
          ? 'An active course proposal already exists for this degree and discipline.'
          : 'An active course proposal with a matching title already exists.',
        match: prop,
      };
    }
  }

  return null;
}

/**
 * Translate Core V2's 5-target-per-proposal limit into plain, actionable guidance
 * so editors do not need to count internal records (organization, campus, route, etc.).
 */
export function explainCollegeTargetGuidance({
  existingOrg = false,
  includeAffiliation = false,
  hasSlug = true,
  includeOffering = false,
  offeringCount = 0,
  includeCampusFee = false,
  feeItemCount = 0,
  scheduleCount = 0,
}) {
  const baseItems = Number(!existingOrg) + 1 + Number(Boolean(hasSlug)) + Number(Boolean(includeAffiliation));
  const remainingSlots = Math.max(0, 5 - baseItems);
  const maxCoursesWithoutFees = MAX_COLLEGE_COURSES;
  const canIncludeFeesWithOneCourse = remainingSlots >= 3; // 1 offering + 1 schedule + >=1 fee item
  const maxFeeItemsWithOneCourse = Math.max(0, remainingSlots - 2);

  const usedOfferingTargets = includeOffering ? offeringCount : 0;
  const usedFeeTargets = includeOffering && includeCampusFee ? scheduleCount + feeItemCount : 0;
  const totalUsed = baseItems + usedOfferingTargets + usedFeeTargets;
  const overLimit = includeCampusFee ? totalUsed > 5 : usedOfferingTargets > MAX_COLLEGE_COURSES;

  let capacitySummary;
  if (maxCoursesWithoutFees <= 0) {
    capacitySummary = 'This college setup already fills one submission. Save the college details first, then add courses and fees afterward.';
  } else if (canIncludeFeesWithOneCourse) {
    capacitySummary = `You can include up to ${maxCoursesWithoutFees} course${maxCoursesWithoutFees === 1 ? '' : 's'} (without fees), or 1 course with up to ${maxFeeItemsWithOneCourse} fee item${maxFeeItemsWithOneCourse === 1 ? '' : 's'} in this first submission.`;
  } else {
    capacitySummary = `You can include up to ${maxCoursesWithoutFees} course${maxCoursesWithoutFees === 1 ? '' : 's'} in this first submission. Add fee schedules separately after publishing.`;
  }

  let actionHint = '';
  if (overLimit) {
    actionHint = 'Move extra courses or fee items into local preparation below so you can save this college draft now and submit the rest in a follow-up proposal.';
  } else if (remainingSlots <= 1 && includeOffering) {
    actionHint = 'Need to add more courses or detailed fee schedules? Prepare them locally in the dependency panel below — nothing will be lost.';
  }

  return {
    remainingSlots,
    maxCoursesWithoutFees,
    canIncludeFeesWithOneCourse,
    maxFeeItemsWithOneCourse,
    overLimit,
    capacitySummary,
    actionHint,
  };
}

/**
 * Extract course proposals from a catalog-v2 proposals list response.
 */
export function extractCourseProposals(proposalRows = []) {
  const results = [];
  for (const prop of proposalRows || []) {
    const courseTarget = (prop.targets || []).find(t => t.kind === 'course');
    if (!courseTarget) continue;
    const status = String(prop.status || '').toUpperCase();
    if (status === 'PUBLISHED' || status === 'SUPERSEDED') continue;
    results.push({
      id: prop.id,
      title: prop.title,
      status: prop.status,
      review_note: prop.review_note || '',
      created_by: prop.created_by || null,
      created_at: prop.created_at || null,
      updated_at: prop.updated_at || null,
      submitted_at: prop.submitted_at || null,
      object_key: courseTarget.object_key,
      courseTitle: courseTarget.label || prop.title,
      courseTarget,
    });
  }
  return results;
}

export function isTerminalUnlinkableStatus(status) {
  return TERMINAL_UNLINKABLE.has(String(status || '').toUpperCase());
}
