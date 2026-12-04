import React, { Suspense } from 'react';
import Link from 'next/link';
import PageTransition from '../../components/PageTransition';
import { Search, MapPin, Building2, Filter, Star, BookOpen, GraduationCap, ChevronDown, CheckSquare, Square } from 'lucide-react';
import { getColleges } from '../../lib/api';
import { collegeCategories, coursePrograms, states, feeRanges } from '../../data/collegesData';
import FinderHeroAndQuickStrips from '../components/colleges/FinderHeroAndQuickStrips';
import LoadMoreColleges from '../components/colleges/LoadMoreColleges';
import FilterSidebar from '../components/colleges/FilterSidebar';
import { CORE_V2_PREVIEW, FEE_SCOPE_FIELDS } from '../../lib/catalogMode';
import './CollegeFinder.css'; // Re-use the existing CSS 

export const metadata = {
    title: 'Explore Top Colleges | Rankings, Fees & Admissions',
    description: 'Discover and compare top colleges based on rankings, fees, courses offered, and placement records. Find the right college for you.',
};

export const dynamic = 'force-dynamic';

// Next.js 15 Server Component
export default async function CollegesPage({ searchParams }) {
    // searchParams must be awaited in Next.js 15
    const params = await searchParams;
    const { name, state, city, stream, course, type, fee, accreditation, sort } = params || {};

    const queryParams = new URLSearchParams();
    if (name) queryParams.set('name', name);
    if (state && state !== 'All States') queryParams.set('state', state);
    if (city) queryParams.set('city', city);
    if (stream && stream !== 'all') queryParams.set('stream', stream);
    if (course && course !== 'all') queryParams.set('course__degree', course);
    if (type && type !== 'All') queryParams.set('ownership_type', type);
    if (accreditation) queryParams.set('accreditation', accreditation);
    if (CORE_V2_PREVIEW) {
        for (const key of [...FEE_SCOPE_FIELDS, 'district', 'institution_type', 'university', 'discipline',
            'public_course_id', 'study_mode', 'entrance_exam']) {
            if (typeof params?.[key] === 'string' && params[key]) queryParams.set(key, params[key]);
        }
    }

    if (fee === 'under_2l') {
        queryParams.set('max_tuition_fee', '200000');
    } else if (fee === '2l_5l') {
        queryParams.set('min_tuition_fee', '200000');
        queryParams.set('max_tuition_fee', '500000');
    } else if (fee === 'above_5l') {
        queryParams.set('min_tuition_fee', '500000');
    }

    // Since DRF pagination is added, we set the initial limit to 30
    queryParams.set('limit', '30');
    queryParams.set('offset', '0');

    const activeSort = sort || (CORE_V2_PREVIEW ? 'name' : 'rating');
    if (activeSort === 'rating') queryParams.set('ordering', '-rating');
    if (activeSort === 'name') queryParams.set('ordering', 'name');
    if (activeSort === 'oldest') queryParams.set('ordering', 'established_year');
    if (activeSort === 'feeLowHigh') {
        queryParams.set('ordering', 'min_fee');
        queryParams.set('offered_courses__tuition_fee__gt', '0');
    }

    // Fetch from backend
    const apiData = await getColleges(queryParams.toString()) || {};
    const isCatalogUnavailable = Boolean(apiData._offline || apiData._error);
    // Extract results depending on whether the response is paginated
    const collegesList = apiData.results ? apiData.results : (Array.isArray(apiData) ? apiData : []);
    const totalCount = apiData.count || collegesList.length;
    

    return (
        <PageTransition>
            <div className="college-finder-page">
                <FinderHeroAndQuickStrips
                    totalCount={totalCount}
                    name={name}
                    state={state}
                    city={city}
                    stream={stream}
                    type={type}
                    fee={fee}
                    sort={activeSort}
                />

                <div className="container">
                    <div className="finder-layout">
                        {/* LEFT SIDEBAR: Filters (Client Component for Mobile Toggle) */}
                        <FilterSidebar 
                            name={name}
                            state={state}
                            city={city}
                            stream={stream}
                            course={course}
                            type={type}
                            fee={fee}
                            accreditation={accreditation}
                            sort={activeSort}
                            feeScope={params || {}}
                        />

                        {/* RIGHT MAIN CONTENT: Results */}
                        <main className="finder-results">
                            <div className="results-header">
                                <h3>Showing <span>{totalCount}</span> Colleges</h3>
                                <div className="sort-wrapper">
                                    <form action="/colleges" method="GET" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {/* Hidden inputs to preserve existing filters on sort */}
                                        {name && <input type="hidden" name="name" value={name} />}
                                        {state && <input type="hidden" name="state" value={state} />}
                                        {city && <input type="hidden" name="city" value={city} />}
                                        {stream && <input type="hidden" name="stream" value={stream} />}
                                        {course && <input type="hidden" name="course" value={course} />}
                                        {type && <input type="hidden" name="type" value={type} />}
                                        {fee && <input type="hidden" name="fee" value={fee} />}
                                        {accreditation && <input type="hidden" name="accreditation" value={accreditation} />}
                                        {CORE_V2_PREVIEW && FEE_SCOPE_FIELDS.map(key => params?.[key] &&
                                            <input key={key} type="hidden" name={key} value={params[key]} />)}
                                        
                                        <label>Sort by:</label>
                                        <select name="sort" className="sort-select" defaultValue={activeSort}>
                                            {!CORE_V2_PREVIEW && <option value="rating">Highest Rating</option>}
                                            {!CORE_V2_PREVIEW && <option value="feeLowHigh">Fees (Low → High)</option>}
                                            <option value="name">Name A–Z</option>
                                            <option value="oldest">Oldest First</option>
                                        </select>
                                        <button type="submit" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>Sort</button>
                                    </form>
                                </div>
                            </div>

                            {isCatalogUnavailable ? (
                                <div className="no-results">
                                    <Building2 size={48} className="no-res-icon" />
                                    <h3>College Catalog Temporarily Unavailable</h3>
                                    <p>We could not connect to the catalog backend right now. Please refresh shortly.</p>
                                    <Link href="/colleges" className="btn-secondary" style={{ textDecoration: 'none', display: 'inline-block', marginTop: '15px' }}>Retry</Link>
                                </div>
                            ) : collegesList.length === 0 ? (
                                <div className="no-results">
                                    <Building2 size={48} className="no-res-icon" />
                                    <h3>{apiData.coverage === 'fee_scope_required' ? 'Choose a verified fee scope' : 'No Colleges Found'}</h3>
                                    <p>Try adjusting your filters or search term to discover more institutions.</p>
                                    <Link href="/colleges" className="btn-secondary" style={{ textDecoration: 'none', display: 'inline-block', marginTop: '15px' }}>Clear All Filters</Link>
                                </div>
                            ) : (
                                <LoadMoreColleges 
                                    initialColleges={collegesList} 
                                    searchParamsString={queryParams.toString()} 
                                    totalCount={totalCount}
                                    release={apiData.release}
                                />
                            )}
                        </main>
                    </div>
                </div>
            </div>
        </PageTransition>
    );
}
