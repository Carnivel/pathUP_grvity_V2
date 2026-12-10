import { pilotFetch } from "@/lib/pilotFetch";
import { getAllGuides, getGuideBySlug } from './data/guides';
import { CORE_V2_PREVIEW } from './catalogMode';

/**
 * Resolve Django backend root URL cleanly whether NEXT_PUBLIC_API_URL ends with /api or not.
 */
export function getBackendApiBase() {
    const raw = (process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');
    return raw.endsWith('/api') ? raw : `${raw}/api`;
}

function normalizeLegacyGuide(guide) {
    if (!guide) return null;
    const blocks = [];
    for (const sec of guide.contentSections || []) {
        if (sec.heading) {
            blocks.push({
                id: `sec-${sec.id}`,
                type: 'section_heading',
                level: 2,
                text: sec.heading,
                anchor: sec.id,
            });
        }
        if (sec.content) {
            const plain = String(sec.content)
                .replace(/<\/p>/gi, '\n')
                .replace(/<[^>]+>/g, '')
                .split('\n')
                .map((p) => p.trim())
                .filter(Boolean);
            for (let i = 0; i < plain.length; i++) {
                blocks.push({
                    id: `legacy-${sec.id}-${i}`,
                    type: 'paragraph',
                    text: plain[i],
                });
            }
        }
    }
    return {
        public_id: guide.slug,
        slug: guide.slug,
        live_slug: guide.slug,
        content_type: 'guide',
        title: guide.title,
        description: guide.description,
        reading_time: guide.readingTime || '5 min read',
        category: guide.category ? { name: guide.category, slug: guide.category.toLowerCase().replace(/\s+/g, '-') } : null,
        tags: [],
        author: guide.author || { name: 'PathUp Editorial Team', bio: '', avatar: '' },
        featured_image: guide.featuredImage || '',
        featured_image_alt: guide.title,
        body_blocks: blocks,
        faqs: guide.faqs || [],
        related_colleges: (guide.relatedColleges || []).map((c) => ({ ...c, available: true })),
        related_courses: (guide.relatedCourses || []).map((c) => ({ ...c, available: true })),
        related_guides: (guide.relatedGuides || []).map((s) => ({ slug: s, title: s.replace(/-/g, ' ') })),
        verified_claims: [],
        seo: {
            title: `${guide.title} | PathUp Guides`,
            description: guide.description,
            canonical_path: `/guides/${guide.slug}`,
            noindex: false,
        },
        is_featured: Boolean(guide.isFeatured),
        is_popular: Boolean(guide.isPopular),
        published_at: guide.publishDate || null,
        is_preview: false,
        _fallback: true,
    };
}

export async function fetchPublicGuides({ revalidate = 60 } = {}) {
    const base = getBackendApiBase();
    try {
        const res = await pilotFetch(`${base}/cms/public/articles/?limit=50`, CORE_V2_PREVIEW ? { cache: 'no-store' } : {
            next: { revalidate },
        });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const items = data.results || [];
        return { guides: items, source: 'cms' };
    } catch {
        return {
            guides: getAllGuides().map(normalizeLegacyGuide),
            source: 'fallback',
        };
    }
}

export async function fetchPublicCategories({ revalidate = 300 } = {}) {
    const base = getBackendApiBase();
    try {
        const res = await pilotFetch(`${base}/cms/public/categories/`, CORE_V2_PREVIEW ? { cache: 'no-store' } : {
            next: { revalidate },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return data.results || [];
    } catch {
        return [];
    }
}

export async function fetchPublicGuideBySlug(slug, { revalidate = 60 } = {}) {
    const base = getBackendApiBase();
    try {
        const res = await pilotFetch(`${base}/cms/public/articles/${encodeURIComponent(slug)}/`, CORE_V2_PREVIEW ? { cache: 'no-store' } : {
            next: { revalidate },
        });
        if (res.status === 404) {
            return { status: 'not_found', guide: null };
        }
        if (res.status === 410) {
            const body = await res.json().catch(() => ({}));
            return { status: 'archived', reason: body.reason || body.message || '', guide: null };
        }
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (data?.redirect && data?.target_slug) {
            return { status: 'redirect', targetSlug: data.target_slug, guide: null };
        }
        return { status: 'ok', guide: data };
    } catch {
        const fallback = normalizeLegacyGuide(getGuideBySlug(slug));
        if (fallback) {
            return { status: 'ok', guide: fallback };
        }
        return { status: 'not_found', guide: null };
    }
}

export async function fetchPreviewGuideByToken(token) {
    const base = getBackendApiBase();
    try {
        const res = await pilotFetch(`${base}/cms/preview/${encodeURIComponent(token)}/`, {
            cache: 'no-store',
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            return { status: res.status === 403 ? 'forbidden' : 'invalid', message: err.message || 'Preview unavailable.', guide: null };
        }
        const data = await res.json();
        return { status: 'ok', guide: data };
    } catch {
        return { status: 'error', message: 'Unable to reach CMS preview service.', guide: null };
    }
}

export async function fetchPublicGuideSitemap() {
    const base = getBackendApiBase();
    try {
        const res = await pilotFetch(`${base}/cms/public/sitemap/`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return data.results || [];
    } catch {
        return getAllGuides().map((g) => ({ slug: g.slug, updated_at: g.publishDate }));
    }
}

export async function fetchPublicSeoLandingPages() {
    const base = getBackendApiBase();
    try {
        const res = await pilotFetch(`${base}/cms/public/seo-pages/`, CORE_V2_PREVIEW ? { cache: 'no-store' } : {
            next: { revalidate: 3600, tags: ['seo-pages'] },
        });
        if (!res.ok) return [];
        const data = await res.json();
        return data.results || [];
    } catch {
        return [];
    }
}

export async function fetchPublicSeoLandingPageBySlug(slug) {
    const base = getBackendApiBase();
    try {
        const res = await pilotFetch(`${base}/cms/public/seo-pages/${encodeURIComponent(slug)}/`, CORE_V2_PREVIEW ? { cache: 'no-store' } : {
            next: { revalidate: 3600, tags: [`seo-page:${slug}`, 'seo-pages'] },
        });
        if (!res.ok) return CORE_V2_PREVIEW && res.status !== 404 ? { _unavailable: true } : null;
        return await res.json();
    } catch {
        return CORE_V2_PREVIEW ? { _unavailable: true } : null;
    }
}
