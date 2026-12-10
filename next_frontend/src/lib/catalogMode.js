export const CORE_V2_PREVIEW = process.env.NEXT_PUBLIC_PATHUP_CORE_V2 === '1';

export const FEE_SCOPE_FIELDS = [
    'academic_year_id', 'audience_id', 'cohort_year_id', 'study_year_scope', 'fee_basis', 'currency',
];

export const OWNERSHIP_OPTIONS = [
    ['public', 'Government'], ['private', 'Private'], ['aided', 'Aided'], ['public_private', 'Public-private'],
];

export function canonicalOwnership(value) {
    return [...new Set([value].flat().flatMap(part => String(part || '').split(',')).map(part => {
        const key = part.trim().toLowerCase();
        return ({ government: 'public', 'public-private': 'public_private' })[key] || key;
    }).filter(key => OWNERSHIP_OPTIONS.some(([value]) => value === key)))];
}

export function ownershipLabel(value) {
    return OWNERSHIP_OPTIONS.find(([key]) => key === value)?.[1] || value;
}
