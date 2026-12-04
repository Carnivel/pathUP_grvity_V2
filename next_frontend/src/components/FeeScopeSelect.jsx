'use client';

import { useEffect, useState } from 'react';
import { fetchAPI } from '../lib/api';
import { FEE_SCOPE_FIELDS } from '../lib/catalogMode';

export function formatFee(amount, currency = 'INR') {
    if (amount === null || amount === undefined || amount === '' || !Number.isFinite(Number(amount))) {
        return 'Unavailable';
    }
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(amount));
}

function scopeKey(row) {
    return FEE_SCOPE_FIELDS.map(field => String(row[field] ?? '')).join('|');
}

export default function FeeScopeSelect({ basis, onSelect, form = false, initial = {} }) {
    const [catalog, setCatalog] = useState(null);
    const [selected, setSelected] = useState(scopeKey(initial));
    useEffect(() => {
        let current = true;
        fetchAPI('/v2/catalog/scopes/').then(result => {
            if (current) setCatalog(result || { _error: true });
        });
        return () => { current = false; };
    }, []);
    const options = (catalog?.results || []).filter(item => !basis || item.fee_basis === basis);
    const chosen = options.find(item => scopeKey(item) === selected);
    const year = (id) => {
        const match = catalog?.years?.find(item => item.scope_id === id);
        return match ? `${match.start_year}–${match.end_year}` : 'Academic year';
    };
    const audience = (id) => catalog?.audiences?.find(item => item.scope_id === id)?.label || 'Fee audience';
    return (
        <label>
            Verified fee scope
            <select
                aria-label="Verified fee scope"
                value={chosen ? selected : ''}
                onChange={(event) => {
                    const key = event.target.value;
                    setSelected(key);
                    onSelect?.(options.find(item => scopeKey(item) === key) || null);
                }}
            >
                <option value="">{catalog?._error ? 'Fee scopes unavailable' : 'Select an approved fee scope'}</option>
                {options.map(item => (
                    <option key={scopeKey(item)} value={scopeKey(item)}>
                        {year(item.academic_year_id)} · {audience(item.audience_id)} · cohort {year(item.cohort_year_id)} · {item.study_year_scope} · {item.currency}
                    </option>
                ))}
            </select>
            {form && chosen && FEE_SCOPE_FIELDS.map(field => <input key={field} name={field} type="hidden" value={chosen[field]} />)}
        </label>
    );
}
