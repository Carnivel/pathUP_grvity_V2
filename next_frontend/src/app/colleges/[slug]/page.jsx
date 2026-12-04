import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getCollegeBySlug } from '../../../lib/api';
import CollegeDetailClient from './CollegeDetailClient';
import PageTransition from '../../../components/PageTransition';

export const dynamic = 'force-dynamic';

function getSiteUrl() {
    return process.env.NEXT_PUBLIC_SITE_URL
        || (process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
            : (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'));
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const baseUrl = getSiteUrl();
    const college = await getCollegeBySlug(slug);

    if (!college) return { title: 'College Not Found | PathUp' };
    if (college._unavailable) return { title: 'College Temporarily Unavailable | PathUp' };

    const location = [college.city, college.state].filter(Boolean).join(', ');
    const description = `Explore ${college.name}${location ? ` in ${location}` : ''} — courses, fees, cutoffs, facilities, and admissions info on PathUp.`;

    return {
        title: `${college.name} - Admission, Fees & Courses`,
        description: description.substring(0, 160),
        alternates: { canonical: `${baseUrl}${college.canonical_path || `/colleges/${slug}`}` },
        openGraph: {
            title: college.name,
            description: description.substring(0, 160),
            url: `${baseUrl}/colleges/${slug}`,
        }
    };
}

const CollegeDetails = async ({ params }) => {
    const { slug } = await params;
    const college = await getCollegeBySlug(slug);
    if (college?._redirect) permanentRedirect(college._redirect);

    if (!college) {
        notFound();
    }

    if (college._unavailable) {
        return (
            <PageTransition>
                <div className="container" style={{ padding: '6rem 1.5rem', textAlign: 'center', maxWidth: '640px', marginInline: 'auto' }}>
                    <h1 style={{ color: '#14291c', fontWeight: 800, marginBottom: '0.75rem' }}>
                        College Profile Temporarily Unavailable
                    </h1>
                    <p style={{ color: '#475569', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                        We could not reach the college catalog service right now. Please try refreshing in a moment or browse other pages.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <Link href="/colleges" style={{ padding: '10px 20px', background: '#14291c', color: '#fff', borderRadius: '8px', fontWeight: 700, textDecoration: 'none' }}>
                            Back to College Finder
                        </Link>
                        <Link href="/" style={{ padding: '10px 20px', background: '#f6f1e5', color: '#14291c', border: '1px solid #d9cbb0', borderRadius: '8px', fontWeight: 700, textDecoration: 'none' }}>
                            Go Home
                        </Link>
                    </div>
                </div>
            </PageTransition>
        );
    }

    const siteUrl = getSiteUrl();
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CollegeOrUniversity',
        name: college.name,
        address: {
            '@type': 'PostalAddress',
            addressLocality: college.city || 'India',
            addressRegion: college.state || 'India',
            addressCountry: 'IN'
        },
        url: `${siteUrl}/colleges/${slug}`
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
            />
            <PageTransition>
                <CollegeDetailClient college={college} />
            </PageTransition>
        </>
    );
};

export default CollegeDetails;
