import { fetchAPI, getColleges, getStatesSummary } from './api';
import { courses } from '../data/coursesData';
import { CORE_V2_PREVIEW } from './catalogMode';

function slugifyState(name = '') {
    return String(name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function unslugifyState(stateSlug = '') {
    return String(stateSlug)
        .split('-')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}

function findStaticCourse(courseSlug) {
    return courses.find((c) => c.id.toString() === String(courseSlug)) || null;
}

function buildCourseFilterParams(course) {
    const params = new URLSearchParams();
    if (!course) return params;
    if (course.id) {
        params.set(CORE_V2_PREVIEW ? 'course_slug' : 'public_course_id', String(course.slug || course.id));
    } else if (course.stream) {
        params.set('stream', course.stream);
    }
    return params;
}

export async function getCourseSeoDetail(courseSlug, release) {
    if (!courseSlug) return null;
    const query = CORE_V2_PREVIEW && release ? `?${new URLSearchParams({ release })}` : '';
    const data = await fetchAPI(`/seo/courses/${encodeURIComponent(String(courseSlug))}/${query}`, {
        next: { revalidate: 3600 },
    });
    if (CORE_V2_PREVIEW && data?._error && data.status !== 404) return data;
    if (!data || data._offline || data._error) return null;
    return data;
}

export async function getCoursePage(courseSlug, release) {
    const editorial = findStaticCourse(courseSlug);
    if (!CORE_V2_PREVIEW) return editorial;
    const verified = await getCourseSeoDetail(courseSlug, release);
    if (verified?._redirect || verified?._error) return verified;
    if (!verified && !editorial) return null;
    return {
        ...editorial,
        id: verified?.public_course_id ?? editorial?.id ?? verified.slug,
        slug: verified?.slug ?? courseSlug,
        canonicalPath: verified?.canonical_path ?? `/courses/${courseSlug}`,
        release: verified?.release,
        states: (verified?.state_breakdown ?? []).map(row => ({ ...row, slug: row.slug || slugifyState(row.name) })),
        name: verified?.name ?? editorial.name,
        degree: verified?.degree ?? editorial?.degree,
        duration: verified?.duration_years == null ? 'Duration unavailable' : `${verified.duration_years} years`,
        avgFees: 'Verified fees unavailable',
        topColleges: verified?.total_colleges ?? 0,
        about: verified?.overview_summary || editorial?.about || 'Verified course overview unavailable.',
        eligibility: [],
        roadmap: editorial?.roadmap ?? [],
        careers: editorial?.careers ?? [],
        careerLinks: verified?.career_links ?? [],
        stream: verified?.stream || editorial?.stream,
        color: editorial?.color || '#1f3d2b',
    };
}

/**
 * Derive available states using CoursePublicMapping SEO summary first, then live filtered colleges.
 */
export async function getStatesByCourse(courseSlug) {
    const seoDetail = await getCourseSeoDetail(courseSlug);
    if (CORE_V2_PREVIEW) {
        return (seoDetail?.state_breakdown || []).map(row => ({
            slug: row.slug || slugifyState(row.name), name: row.name, count: row.count,
        }));
    }
    if (seoDetail && Array.isArray(seoDetail.state_breakdown) && seoDetail.state_breakdown.length > 0) {
        return seoDetail.state_breakdown.map((s) => ({
            slug: s.slug || slugifyState(s.name),
            name: s.name,
            count: s.count,
        }));
    }

    const course = findStaticCourse(courseSlug);
    const params = buildCourseFilterParams(course);
    params.set('limit', '100');

    const res = await getColleges(params.toString(), { next: { revalidate: 3600 } });
    if (res && !res._offline && !res._error && Array.isArray(res.results) && res.results.length > 0) {
        const seen = new Map();
        for (const col of res.results) {
            if (col.state) {
                const slug = slugifyState(col.state);
                if (slug && !seen.has(slug)) {
                    seen.set(slug, { slug, name: col.state });
                }
            }
        }
        if (seen.size > 0) {
            return Array.from(seen.values());
        }
    }

    const seoStates = await getStatesSummary();
    if (Array.isArray(seoStates) && seoStates.length > 0) {
        return seoStates
            .filter((s) => s.state || s.name)
            .map((s) => {
                const name = s.state || s.name;
                return { slug: slugifyState(name), name };
            });
    }

    return [];
}

/**
 * Query published colleges in a given state actually offering the mapped Course (`public_course_id`),
 * falling back only to clearly labeled related stream colleges when zero direct course matches exist.
 */
export async function getCollegesByCourseAndState(courseSlug, stateSlug, queryParams = '') {
    const incoming = new URLSearchParams(queryParams);
    const course = CORE_V2_PREVIEW ? await getCoursePage(courseSlug, incoming.get('release')) : findStaticCourse(courseSlug);
    if (CORE_V2_PREVIEW && !course?.release) {
        return { results: [], count: 0, related_stream_results: [], _unavailable: Boolean(course?._error) };
    }
    const stateName = unslugifyState(stateSlug);
    const params = buildCourseFilterParams(course);
    if (stateName) params.set('state', stateName);
    params.set('limit', '30');

    if (CORE_V2_PREVIEW) params.set('release', course.release);
    const pageNum = parseInt(incoming.get('page') || '1', 10);
    if (Number.isFinite(pageNum) && pageNum > 1) {
        params.set('offset', String((pageNum - 1) * 30));
    }

    const res = await getColleges(params.toString());
    if (!res || res._offline || res._error) {
        return { results: [], count: 0, related_stream_results: [], _unavailable: true };
    }

    const exactResults = Array.isArray(res.results) ? res.results : [];
    let relatedStream = [];
    if (!CORE_V2_PREVIEW && exactResults.length === 0 && course?.stream) {
        const relParams = new URLSearchParams();
        relParams.set('stream', course.stream);
        if (stateName) relParams.set('state', stateName);
        relParams.set('limit', '12');
        const relRes = await getColleges(relParams.toString());
        if (relRes && !relRes._offline && !relRes._error && Array.isArray(relRes.results)) {
            relatedStream = relRes.results;
        }
    }

    return {
        results: exactResults,
        count: res.count || 0,
        related_stream_results: relatedStream,
        release: res.release,
    };
}

export async function getAllCollegesPaginated(queryParams = '') {
    const res = await getColleges(queryParams);
    if (!res || res._offline || res._error) {
        return { results: [], count: 0, _unavailable: true };
    }
    return res;
}

export async function getTopCourseStateCombinations() {
    return [];
}

export async function getRelatedCourses(stream) {
    if (!stream) return courses.slice(0, 5);
    return courses.filter((c) => c.stream === stream).slice(0, 6);
}
