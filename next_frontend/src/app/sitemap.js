import { getColleges } from '../lib/api';
import { fetchPublicGuideSitemap, fetchPublicSeoLandingPages } from '../lib/cmsApi';
import { courses } from '../data/coursesData';
import { careers } from '../data/careersData';
import { examsData } from '../data/examsData';

// Force dynamic rendering — sitemap depends on live API data
export const dynamic = 'force-dynamic';

function getSiteUrl() {
    return process.env.NEXT_PUBLIC_SITE_URL
        || (process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
            : (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://pathup.in'));
}

export default async function sitemap() {
    const baseUrl = getSiteUrl();

    // Paginate through all published college slugs cleanly (bounded to 50 pages / 5,000 slugs)
    const collegeEntries = [];
    const seenSlugs = new Set();
    try {
        const pageSize = 100;
        let offset = 0;
        for (let page = 0; page < 50; page++) {
            const response = await getColleges(`limit=${pageSize}&offset=${offset}`);
            const batch = response?.results || [];
            if (!response || response._offline || response._error || batch.length === 0) {
                break;
            }
            for (const c of batch) {
                if (c.slug && !seenSlugs.has(c.slug)) {
                    seenSlugs.add(c.slug);
                    collegeEntries.push({
                        url: `${baseUrl}/colleges/${c.slug}`,
                        lastModified: new Date(),
                        changeFrequency: 'weekly',
                        priority: 0.8,
                    });
                }
            }
            offset += batch.length;
            if (!response.next || (response.count && offset >= response.count)) {
                break;
            }
        }
    } catch (error) {
        console.warn('[Sitemap] Could not fetch colleges from API, skipping dynamic entries:', error.message);
    }

    const courseEntries = courses.map((course) => ({
        url: `${baseUrl}/courses/${course.id}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.8,
    }));

    const careerEntries = careers.map((career) => ({
        url: `${baseUrl}/careers/${career.id}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.7,
    }));

    const examEntries = examsData.map((exam) => ({
        url: `${baseUrl}/exams/${exam.id}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
    }));

    const liveGuides = await fetchPublicGuideSitemap();
    const guideEntries = liveGuides.map((guide) => ({
        url: `${baseUrl}/guides/${guide.slug}`,
        lastModified: new Date(guide.updated_at || guide.published_at || '2026-11-30T00:00:00Z'),
        changeFrequency: 'weekly',
        priority: 0.75,
    }));

    const seoLandingPages = await fetchPublicSeoLandingPages();
    const exploreEntries = seoLandingPages.map((lp) => ({
        url: `${baseUrl}/explore/${lp.slug}`,
        lastModified: new Date(lp.updated_at || '2026-11-30T00:00:00Z'),
        changeFrequency: 'weekly',
        priority: 0.85,
    }));

    const staticLastMod = new Date('2026-11-30T00:00:00Z');
    const staticRoutes = [
        '',
        '/colleges',
        '/compare',
        '/fee-atlas',
        '/predictor',
        '/courses',
        '/careers',
        '/exams',
        '/scholarships',
        '/guides',
        '/tools',
        '/solutions',
        '/about',
    ].map((route) => ({
        url: `${baseUrl}${route}`,
        lastModified: staticLastMod,
        changeFrequency: route === '' ? 'daily' : 'weekly',
        priority: route === '' ? 1 : 0.9,
    }));

    return [
        ...staticRoutes,
        ...exploreEntries,
        ...collegeEntries,
        ...courseEntries,
        ...careerEntries,
        ...examEntries,
        ...guideEntries,
    ];
}
