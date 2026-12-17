import { fieldLabel, reviewValue, rowLabel } from './forms';
import { formatOfferingReviewHeading } from './offeringCardModel';
import {
  CAMPUS_ADDRESS_FIELD_NAMES,
  CAMPUS_CONTACT_FIELD_NAMES,
  HIDDEN_ORDINARY_FIELDS,
  formatActionRecordLabel,
  formatFeeTypeName,
  isAdvancedField,
  recordLabel,
} from './presentation';

function buildSectionFieldItems(record, keys, names, currency, options = {}) {
  const fields = record?.fields || {};
  const claims = record?.claims || {};
  const list = [];
  for (const key of keys) {
    if (!Object.hasOwn(fields, key)) continue;
    const val = fields[key];
    if (!options.includeEmpty && (val == null || val === '')) continue;
    list.push({
      key: `${record.object_key}:${key}`,
      fieldName: key,
      kind: record.kind,
      label: fieldLabel(record.kind, key),
      value: reviewValue(record.kind, key, val, names, { currency }),
      hasClaim: Boolean(claims[key]),
    });
  }
  return list;
}

/**
 * Organise proposal targets into non-technical, brochure-aligned review sections:
 * Institution, Campus and address, Contact information, Courses, Fee breakdown,
 * Supporting documents, and Additional settings.
 */
export function buildProposalReviewSections({
  targets = [],
  names = {},
  currency = 'INR',
  locators = null,
}) {
  const orgTargets = targets.filter(r => r.kind === 'organization');
  const campusTargets = targets.filter(r => r.kind === 'campus');
  const affiliationTargets = targets.filter(r => r.kind === 'affiliation');
  const routeTargets = targets.filter(r => r.kind === 'public_route');
  const courseTargets = targets.filter(r => r.kind === 'course');
  const offeringTargets = targets.filter(r => r.kind === 'offering');
  const scheduleTargets = targets.filter(r => r.kind === 'fee_schedule');
  const componentTargets = targets.filter(r => r.kind === 'fee_component');

  const handledKinds = new Set([
    'organization',
    'campus',
    'affiliation',
    'public_route',
    'course',
    'offering',
    'fee_schedule',
    'fee_component',
  ]);
  const otherTargets = targets.filter(r => !handledKinds.has(r.kind));

  const reviewCurrency = scheduleTargets[0]?.fields?.currency || currency || 'INR';

  // 1. Institution
  const institutionItems = [];
  const primaryOrg = orgTargets[0] || null;
  const primaryCampus = campusTargets[0] || null;
  if (primaryOrg) {
    institutionItems.push(
      ...buildSectionFieldItems(
        primaryOrg,
        ['legal_name', 'display_name', 'organization_kind', 'country_code', 'established_year', 'website_url'],
        names,
        reviewCurrency
      )
    );
  } else if (primaryCampus?.fields?.organization_id) {
    institutionItems.push({
      key: `${primaryCampus.object_key}:organization_id`,
      fieldName: 'organization_id',
      kind: 'campus',
      label: 'Institution',
      value: reviewValue('campus', 'organization_id', primaryCampus.fields.organization_id, names),
      hasClaim: Boolean(primaryCampus.claims?.organization_id),
    });
  }

  // 2. Campus and address
  const campusAddressItems = [];
  if (primaryCampus) {
    campusAddressItems.push(
      ...buildSectionFieldItems(primaryCampus, CAMPUS_ADDRESS_FIELD_NAMES, names, reviewCurrency)
    );
  }
  for (const aff of affiliationTargets) {
    const affFields = buildSectionFieldItems(
      aff,
      ['awarding_org_id', 'role', 'start_on', 'end_on'],
      names,
      reviewCurrency
    );
    campusAddressItems.push(...affFields);
  }

  // 3. Contact information
  const contactItems = [];
  if (primaryCampus) {
    contactItems.push(
      ...buildSectionFieldItems(primaryCampus, CAMPUS_CONTACT_FIELD_NAMES, names, reviewCurrency)
    );
  }
  for (const rt of routeTargets) {
    if (rt.fields?.normalized_path) {
      contactItems.push({
        key: `${rt.object_key}:normalized_path`,
        fieldName: 'normalized_path',
        kind: 'public_route',
        label: 'Public page URL',
        value: rt.fields.normalized_path,
        hasClaim: Boolean(rt.claims?.normalized_path),
      });
    }
  }

  // 4. Courses (course templates and/or campus offerings)
  const courseSections = [];
  for (const c of courseTargets) {
    const matchingRoute = routeTargets.find(rt => rt.fields?.object_id === c.object_key);
    const items = buildSectionFieldItems(
      c,
      ['title', 'degree_id', 'discipline_id', 'standard_duration_months', 'overview'],
      names,
      reviewCurrency
    );
    if (matchingRoute?.fields?.normalized_path) {
      items.push({
        key: `${matchingRoute.object_key}:normalized_path`,
        fieldName: 'normalized_path',
        kind: 'public_route',
        label: 'Public page URL',
        value: matchingRoute.fields.normalized_path,
        hasClaim: Boolean(matchingRoute.claims?.normalized_path),
      });
    }
    courseSections.push({
      record: c,
      kind: 'course',
      heading: rowLabel(c, names),
      actionLabel: formatActionRecordLabel(c.action, 'course', rowLabel(c, names)),
      items,
    });
  }

  for (const off of offeringTargets) {
    const coreKeys = ['campus_id', 'course_id', 'mode_code', 'offering_status', 'duration_months', 'language_code', 'first_year_id'];
    // Omit campus_id if the same proposal creates the campus
    const filteredKeys = primaryCampus && off.fields?.campus_id === primaryCampus.object_key
      ? coreKeys.filter(k => k !== 'campus_id')
      : coreKeys;
    courseSections.push({
      record: off,
      kind: 'offering',
      heading: formatOfferingReviewHeading(off, names),
      actionLabel: formatOfferingReviewHeading(off, names),
      items: buildSectionFieldItems(off, filteredKeys, names, reviewCurrency),
    });
  }

  // 5. Fee breakdown
  const scheduleSummaryItems = [];
  if (scheduleTargets.length > 0) {
    const primarySched = scheduleTargets[0];
    const schedKeys = ['offering_id', 'academic_year_id', 'cohort_year_id', 'fee_audience_id', 'study_year_scope', 'effective_from', 'effective_to', 'currency'];
    const filteredSchedKeys = offeringTargets.length === 1 && primarySched.fields?.offering_id === offeringTargets[0].object_key
      ? schedKeys.filter(k => k !== 'offering_id')
      : schedKeys;
    scheduleSummaryItems.push(
      ...buildSectionFieldItems(primarySched, filteredSchedKeys, names, reviewCurrency)
    );
  }
  const feeRows = componentTargets.map(r => ({
    id: r.object_key,
    ...(r.fields || {}),
  }));

  // 6. Supporting documents summary
  let totalFields = 0;
  let coveredFields = 0;
  const attachedRecords = [];
  for (const record of targets) {
    const entries = Object.keys(record.fields || {}).filter(k => k !== 'path_hash');
    totalFields += entries.length;
    const recordClaims = [];
    for (const fieldName of entries) {
      const claimKey = `${record.object_key}/${fieldName}`;
      const hasClaim = locators
        ? Boolean(locators[claimKey])
        : Boolean(record.claims?.[fieldName]);
      if (hasClaim) {
        coveredFields += 1;
        recordClaims.push(fieldLabel(record.kind, fieldName));
      }
    }
    if (recordClaims.length > 0) {
      attachedRecords.push({
        objectKey: record.object_key,
        recordTitle: record.kind === 'offering'
          ? formatOfferingReviewHeading(record, names)
          : record.kind === 'fee_component'
            ? formatFeeTypeName(record.fields?.component_code)
            : rowLabel(record, names),
        fields: recordClaims,
      });
    }
  }

  // 7. Additional settings (advanced / technical / non-default fields)
  const additionalItems = [];
  for (const record of targets) {
    const sectionPrefix = record.kind === 'offering'
      ? formatOfferingReviewHeading(record, names)
      : recordLabel(record.kind);
    for (const [key, val] of Object.entries(record.fields || {})) {
      if (val == null || val === '') continue;
      if (HIDDEN_ORDINARY_FIELDS.has(key)) continue;
      if (isAdvancedField(record.kind, key)) {
        // Only highlight defaults cleanly or show configured values
        if (key === 'delivery_variant_code' && val === 'main') continue;
        if (key === 'variant_code' && val === 'main') continue;
        if (key === 'tariff_code' && (val === 'standard' || val.startsWith('standard-'))) continue;
        if (key === 'currency' && val === 'INR' && scheduleTargets.length > 0) continue;
        additionalItems.push({
          key: `${record.object_key}:${key}`,
          section: sectionPrefix,
          label: fieldLabel(record.kind, key),
          value: reviewValue(record.kind, key, val, names, { currency: reviewCurrency }),
        });
      }
    }
  }

  // Other standalone record types
  const otherSections = otherTargets.map(rec => ({
    record: rec,
    heading: formatActionRecordLabel(rec.action, rec.kind, rowLabel(rec, names)),
    items: buildSectionFieldItems(
      rec,
      Object.keys(rec.fields || {}).filter(k => !HIDDEN_ORDINARY_FIELDS.has(k) && !isAdvancedField(rec.kind, k)),
      names,
      reviewCurrency
    ),
  }));

  return {
    institution: {
      hasSection: institutionItems.length > 0,
      target: primaryOrg || (primaryCampus?.fields?.organization_id ? primaryCampus : null),
      items: institutionItems,
    },
    campusAddress: {
      hasSection: campusAddressItems.length > 0,
      campusTarget: primaryCampus,
      affiliationTarget: affiliationTargets[0] || null,
      items: campusAddressItems,
    },
    contactInfo: {
      hasSection: contactItems.length > 0 && (primaryCampus != null || courseTargets.length === 0),
      campusTarget: primaryCampus,
      routeTarget: routeTargets[0] || null,
      items: contactItems,
    },
    courses: {
      hasSection: courseSections.length > 0,
      items: courseSections,
    },
    fees: {
      hasSection: scheduleTargets.length > 0 || componentTargets.length > 0,
      scheduleTargets,
      componentTargets,
      scheduleItems: scheduleSummaryItems,
      rows: feeRows,
      currency: reviewCurrency,
    },
    other: otherSections,
    supportingDocs: {
      totalFields,
      coveredFields,
      attachedRecords,
    },
    additionalSettings: {
      items: additionalItems,
      hasCustom: additionalItems.length > 0,
    },
  };
}
