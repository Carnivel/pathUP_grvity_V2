import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import PageTransition from '../../../../components/PageTransition';
import { ArrowLeft, MapPin, Building } from 'lucide-react';
import { getCollegesByCourseAndState, getRelatedCourses, getStatesByCourse, getCoursePage } from '../../../../lib/courseApi';
import './CourseState.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
    const { slug, state } = await params;

    const course = await getCoursePage(slug);
    if (!course || course._redirect || course._error) return { title: 'Course unavailable' };

    const formattedState = state.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    
    const verified = course.states !== undefined;
    const title = verified ? `Verified Colleges for ${course.name} in ${formattedState}` : `Top Colleges for ${course.name} in ${formattedState} | Rankings & Fees`;
    const description = verified ? `Browse verified ${course.name} offerings in ${formattedState}.` : `Discover the best colleges offering ${course.name} in ${formattedState}. Compare fees, placement records, and the admission process.`;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    return {
        title,
        description,
        alternates: {
            canonical: `${siteUrl}/courses/${slug}/${state}`,
        },
        openGraph: {
            title,
            description,
            url: `${siteUrl}/courses/${slug}/${state}`,
            type: 'website',
        }
    };
}

export default async function CourseStatePage({ params, searchParams }) {
    const { slug, state } = await params;
    const { page, release } = await searchParams || {};

    const course = await getCoursePage(slug, release);
    if (course?._redirect && /^[a-z0-9-]+$/i.test(state)) permanentRedirect(`${course._redirect.replace(/\/$/, '')}/${state}`);
    if (course?.status === 409) return <p role="status">This catalog release has changed. <Link href={`/courses/${slug}/${state}`}>Load the current release</Link>.</p>;
    if (course?._error) return <p role="status">Verified course data is temporarily unavailable.</p>;
    if (!course) {
        notFound();
    }

    const formattedState = state.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    const queryParams = new URLSearchParams();
    if (page) queryParams.set('page', page);
    if (course.release) queryParams.set('release', course.release);

    const collegesData = await getCollegesByCourseAndState(slug, state, queryParams.toString());
    const collegesList = collegesData.results || [];
    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageCount = Math.ceil(collegesData.count / 30);
    const pageHref = (number) => ({ pathname: `/courses/${slug}/${state}`, query: { page: number, release: collegesData.release } });
    const heading = `${course.states === undefined ? 'Top' : 'Verified'} Colleges for ${course.name} in ${formattedState}`;

    // Internal linking fetches
    const relatedCourses = await getRelatedCourses(course.stream || 'engineering');
    const availableStates = course.states ?? await getStatesByCourse(slug);

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: heading,
        itemListElement: collegesList.map((college, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${siteUrl}/colleges/${college.slug || college.id}`,
            name: college.name || `College ${college.id}`
        }))
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
            />
            <PageTransition>
                <div className="course-state-page">
                    <div className="course-state-header" style={{ '--course-color': course.color }}>
                        <div className="container">
                            <Link href={`/courses/${slug}`} className="back-btn" style={{ textDecoration: 'none' }}>
                                <ArrowLeft size={20} /> Back to {course.name}
                            </Link>

                            <div className="header-content">
                                <h1>{heading}</h1>
                                <p>Explore <strong>{collegesData.count || collegesList.length}</strong> colleges in {formattedState} offering {course.stream || 'degree'} programs.</p>
                            </div>
                        </div>
                    </div>

                    <div className="container cs-container">
                        <div className="cs-main">
                            {/* Colleges List */}
                            <div className="colleges-feed">
                                {collegesData._unavailable ? (
                                    <div className="empty-state">
                                        <h3>Catalog Temporarily Unavailable</h3>
                                        <p>Could not connect to the college database right now. Please try refreshing shortly.</p>
                                    </div>
                                ) : collegesList.length === 0 ? (
                                    <div className="space-y-6">
                                        <div className="empty-state">
                                            <h3>No Direct {course.name} Offerings Verified in {formattedState} Yet</h3>
                                            <p>We only list colleges verified to offer this exact course specialization.</p>
                                        </div>
                                        {Array.isArray(collegesData.related_stream_results) && collegesData.related_stream_results.length > 0 && (
                                            <div className="space-y-4">
                                                <h3 className="text-lg font-bold text-[#14291c]">
                                                    Related {course.stream || 'Degree'} Colleges in {formattedState}
                                                </h3>
                                                {collegesData.related_stream_results.map((college) => (
                                                    <div key={college.id} className="cs-college-card">
                                                        <div className="cs-card-header">
                                                            <div className="cs-logo-placeholder">
                                                                <Building size={24} color="#94a3b8" />
                                                            </div>
                                                            <div className="cs-card-title">
                                                                <h2>{college.name}</h2>
                                                                <span className="cs-location"><MapPin size={14} /> {[college.city, college.state].filter(Boolean).join(', ') || formattedState}</span>
                                                            </div>
                                                        </div>
                                                        <div className="cs-card-actions">
                                                            <Link href={`/colleges/${college.slug || college.id}`} className="cs-btn cs-btn-view">
                                                                View Profile &amp; Courses
                                                            </Link>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    collegesList.map((college) => {
                                        const minFeeVal = Number(college.min_fee);
                                        const feeText = Number.isFinite(minFeeVal) && minFeeVal > 0
                                            ? `₹${Math.round(minFeeVal).toLocaleString('en-IN')}`
                                            : 'Not listed';
                                        const ratingText = college.rating ? `${college.rating} / 5` : 'N/A';

                                        return (
                                            <div key={college.id} className="cs-college-card">
                                                <div className="cs-card-header">
                                                    <div className="cs-logo-placeholder">
                                                        <Building size={24} color="#94a3b8" />
                                                    </div>
                                                    <div className="cs-card-title">
                                                        <h2>{college.name}</h2>
                                                        <span className="cs-location"><MapPin size={14} /> {[college.city, college.state].filter(Boolean).join(', ') || formattedState}</span>
                                                    </div>
                                                </div>
                                                <div className="cs-card-metrics">
                                                    <div className="metric">
                                                        <span className="m-label">Starting Tuition</span>
                                                        <span className="m-val">{feeText}</span>
                                                    </div>
                                                    <div className="metric">
                                                        <span className="m-label">Rating</span>
                                                        <span className="m-val">{ratingText}</span>
                                                    </div>
                                                    <div className="metric">
                                                        <span className="m-label">Type</span>
                                                        <span className="m-val">{college.ownership_type || 'Institution'}</span>
                                                    </div>
                                                </div>
                                                <div className="cs-card-actions">
                                                    <Link href={`/colleges/${college.slug || college.id}`} className="cs-btn cs-btn-view">
                                                        View Profile &amp; Fees
                                                    </Link>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                            {collegesData.release && pageCount > 1 && (
                                <nav className="cs-card-actions" aria-label="College results pages">
                                    {pageNumber > 1 && <Link className="cs-btn cs-btn-view" href={pageHref(pageNumber - 1)}>Previous</Link>}
                                    {pageNumber < pageCount && <Link className="cs-btn cs-btn-view" href={pageHref(pageNumber + 1)}>Next</Link>}
                                </nav>
                            )}
                        </div>

                        <div className="cs-sidebar">
                            <div className="cs-sidebar-card">
                                <h3>Other States for {course.name}</h3>
                                <div className="cs-links-list">
                                    {availableStates.filter(s => s.slug !== state).slice(0, 5).map(s => (
                                        <Link key={s.slug} href={{ pathname: `/courses/${slug}/${s.slug}`, query: course.release ? { release: course.release } : undefined }}>
                                            📍 Top Colleges in {s.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="cs-sidebar-card">
                                <h3>Related Courses in {formattedState}</h3>
                                <div className="cs-links-list">
                                    {relatedCourses.filter(rc => rc.id.toString() !== slug).slice(0, 5).map(rc => (
                                        <Link key={rc.id} href={`/courses/${rc.id}/${state}`}>
                                            🎓 Top Colleges for {rc.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </PageTransition>
        </>
    );
}
