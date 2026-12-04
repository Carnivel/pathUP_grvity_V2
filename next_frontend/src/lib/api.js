/**
 * Centralized API utility for executing fetch requests against the Django backend.
 * Provides explicit error/offline markers without serving fake college data.
 */

import { pilotFetch } from "@/lib/pilotFetch";
import { CORE_V2_PREVIEW } from './catalogMode';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

export async function fetchAPI(endpoint, options = {}) {
    if (!API_BASE_URL) {
        return { results: [], count: 0, _offline: true, _error: true };
    }

    const url = `${API_BASE_URL}${endpoint}`;
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
        next: { revalidate: 3600 },
        ...options,
    };

    try {
        if (CORE_V2_PREVIEW) {
            defaultOptions.cache = 'no-store';
            delete defaultOptions.next;
        }
        const response = await pilotFetch(url, defaultOptions);

        if (!response.ok) {
            if (CORE_V2_PREVIEW && response.status === 308) {
                const data = await response.json();
                if (/^\/(colleges|courses)\/[a-z0-9-]+\/?$/i.test(data.redirect || '')) {
                    return { _redirect: data.redirect };
                }
            }
            if (response.status === 404 || response.status === 410) {
                return null;
            }
            console.warn(`[Warning] Failed to fetch API from ${url} (Status: ${response.status})`);
            return { results: [], count: 0, _error: true, status: response.status };
        }

        return await response.json();
    } catch (error) {
        console.warn(`[Network Error] API unreachable at ${url}: ${error.message}`);
        return { results: [], count: 0, _offline: true, _error: true };
    }
}

async function postJSON(endpoint, payload, defaultError) {
    if (!API_BASE_URL) {
        throw new Error('Backend API URL is not configured.');
    }

    const res = await pilotFetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || err.error || defaultError);
    }

    return res.json();
}

export async function getColleges(queryParams = '', fetchOptions = { cache: 'no-store', next: { revalidate: 0 } }) {
    const suffix = queryParams ? `?${queryParams}` : '';
    return fetchAPI(`/colleges/${suffix}`, fetchOptions);
}

export async function getCollegeBySlug(slug) {
    const data = await fetchAPI(`/colleges/${encodeURIComponent(slug)}/`, { cache: 'no-store', next: { revalidate: 0 } });
    if (data && (data._offline || data._error)) {
        return { _unavailable: true };
    }
    return data;
}

export async function getCollegesComparison({ ids = [], slugs = [], feeScope = null } = {}) {
    const params = new URLSearchParams();
    if (ids && ids.length > 0) params.set('ids', ids.join(','));
    if (slugs && slugs.length > 0) params.set('slugs', slugs.join(','));
    if (feeScope) for (const [key, value] of Object.entries(feeScope)) params.set(key, String(value));
    return fetchAPI(`/colleges/compare/?${params.toString()}`, { cache: 'no-store', next: { revalidate: 0 } });
}

export async function searchColleges(query = '', { limit = 12, offset = 0, city = '', state = '', course = '' } = {}) {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    if (city) params.set('city', city);
    if (state) params.set('state', state);
    if (course) params.set('course', course);
    return fetchAPI(`/colleges/search/?${params.toString()}`, { cache: 'no-store', next: { revalidate: 0 } });
}

export async function getFeeAtlas(queryParams = '') {
    return fetchAPI(`/insights/fee-atlas/?${queryParams}`, { cache: 'no-store', next: { revalidate: 0 } });
}

export async function getCutoffPrediction(queryParams = '') {
    return fetchAPI(`/predictor/?${queryParams}`, { cache: 'no-store', next: { revalidate: 0 } });
}

export async function reportCollegeCorrection(slug, payload) {
    return postJSON(
        `/colleges/${slug}/report-correction/`,
        payload,
        'Could not submit correction report.'
    );
}

export async function getStatesSummary() {
    return fetchAPI('/seo/states/');
}

export async function getCitiesSummary() {
    return fetchAPI('/seo/cities/');
}

export async function getCampusOverview(params = '') {
    return fetchAPI(`/campus/overview/?${params}`, { cache: 'no-store', next: { revalidate: 0 } });
}

export async function markCampusAttendance(payload) {
    return postJSON('/campus/attendance/mark/', payload, 'Could not save attendance session.');
}

export async function submitInstitutionLead(payload) {
    return postJSON('/campus/leads/', payload, 'Could not submit inquiry.');
}
