'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Building2, Star, MapPin, BookOpen, CheckSquare, Square } from 'lucide-react';
import { getColleges } from '../../../lib/api';
import { useCompare } from '../../../context/CompareContext';
import { CORE_V2_PREVIEW, ownershipLabel } from '../../../lib/catalogMode';

function CollegeThumbnail({ college }) {
    const [failed, setFailed] = useState([]);
    const cover = college.campus_image;
    const src = [cover, college.logo_url].find(url => url && !failed.includes(url));
    if (!src) {
        return <div className="placeholder-logo">
            <Building2 size={32} strokeWidth={1.5} color="var(--color-primary)" />
        </div>;
    }
    const isCover = src === cover;
    return <img
        className={isCover ? 'college-cover-thumbnail' : 'placeholder-logo'}
        src={src}
        alt={college.name + (isCover ? ' campus' : ' logo')}
        loading="lazy"
        decoding="async"
        style={isCover ? undefined : { objectFit: 'contain', padding: '8px' }}
        onError={() => setFailed(previous => [...previous, src])}
    />;
}

export default function LoadMoreColleges({ initialColleges, searchParamsString, totalCount, release }) {
    const [colleges, setColleges] = useState(initialColleges);
    const [offset, setOffset] = useState(30);
    const [isLoading, setIsLoading] = useState(false);
    const [notice, setNotice] = useState('');
    const { isSelected: isCollegeSelected, toggleCollege, maxColleges } = useCompare();

    const hasMore = totalCount !== undefined ? colleges.length < totalCount : colleges.length >= offset;

    const handleLoadMore = async () => {
        setIsLoading(true);
        setNotice('');
        try {
            const currentParams = new URLSearchParams(searchParamsString);
            currentParams.set('limit', '30');
            currentParams.set('offset', offset.toString());
            if (release) currentParams.set('release', release);

            const data = await getColleges(currentParams.toString());
            if (!data || data._offline || data._error) {
                setNotice(data?.status === 409 ? 'The verified catalog changed. Refresh to continue.' :
                    'Could not load additional colleges right now. Please try again.');
                return;
            }

            const newColleges = data.results ? data.results : data;
            if (Array.isArray(newColleges) && newColleges.length > 0) {
                setColleges((prev) => [...prev, ...newColleges]);
                setOffset((prev) => prev + 30);
            }
        } catch (error) {
            console.error('Failed to load more colleges', error);
            setNotice('Could not load additional colleges right now. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleCompare = (college) => {
        const res = toggleCollege(college);
        if (res.reason === 'limit') {
            setNotice(`You can compare up to ${maxColleges} colleges at a time.`);
        } else {
            setNotice('');
        }
    };

    return (
        <>
            {notice && (
                <div role="status" style={{ marginBottom: '1rem', padding: '0.75rem 1rem', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.9rem', fontWeight: 600 }}>
                    {notice}
                </div>
            )}
            <div className="college-grid">
                {colleges.map((college) => {
                    const isSelected = isCollegeSelected(college.id ?? college.slug);
                    return (
                    <div key={college.id} className={`college-card ${isSelected ? 'comparing-card' : ''}`}>
                        <Link href={`/colleges/${college.slug || college.id}`} className="card-link-overlay" aria-label={`View details for ${college.name}`}></Link>
                        
                        <div className="card-image-wrap">
                            <CollegeThumbnail college={college} />
                            <div className="type-badge standalone">{ownershipLabel(college.ownership_type) || 'Institution'}</div>
                        </div>

                        <div className="card-content">
                            <div className="card-title-row">
                                <h2 className="college-name">{college.name}</h2>
                                {(!CORE_V2_PREVIEW || college.rating != null) && <span className="rating-badge">
                                    <Star size={14} fill="currentColor" strokeWidth={0} /> 
                                    {college.rating || 'N/A'}
                                </span>}
                            </div>

                            <div className="college-meta">
                                <span><MapPin size={15} strokeWidth={2} /> {[college.city, college.state].filter(Boolean).join(', ') || college.location || 'Location Not Available'}</span>
                                <span><BookOpen size={15} strokeWidth={2} /> {college.course_count ?? 0} Courses</span>
                            </div>
                        </div>

                        <div className="card-divider"></div>

                        <div className="card-footer">
                            <div className="fee-info">
                                <span className="label">{college.fee_basis === 'annual' ? 'Lowest comparable annual fee' :
                                    college.fee_basis === 'full_program' ? 'Lowest comparable full-program fee' : 'Starting Fee'}</span>
                                <strong className="fee-amount">
                                    {college.fee_currency && college.min_fee != null
                                        ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: college.fee_currency }).format(Number(college.min_fee))
                                        : Number(college.min_fee) > 0
                                        ? `₹ ${Math.round(Number(college.min_fee)).toLocaleString('en-IN')}`
                                        : 'Fee N/A'}
                                </strong>
                            </div>
                            <div className="card-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                    type="button"
                                    className={`btn-compare-action-small ${isSelected ? 'active' : ''}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleToggleCompare(college);
                                    }}
                                    title={isSelected ? "Remove from comparison" : "Add to comparison"}
                                    style={{ position: 'relative', zIndex: 10 }}
                                >
                                    {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                                    <span>{isSelected ? 'Comparing' : 'Compare'}</span>
                                </button>

                                <Link 
                                    href={`/colleges/${college.slug || college.id}`}
                                    className="btn-apply-primary"
                                    style={{ position: 'relative', zIndex: 10, textDecoration: 'none' }}
                                >
                                    View Details
                                </Link>
                            </div>
                        </div>
                    </div>
                );})}
            </div>

            {hasMore ? (
                <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                    <button 
                        onClick={handleLoadMore} 
                        disabled={isLoading}
                        className="btn-secondary"
                        style={{ padding: '10px 30px', fontWeight: 'bold' }}
                    >
                        {isLoading ? 'Loading...' : 'Load More Colleges'}
                    </button>
                </div>
            ) : colleges.length > 0 && (
                <div style={{ textAlign: 'center', marginTop: '2rem', color: 'var(--color-text-light)' }}>
                    <p>You&apos;ve reached the end of the list.</p>
                </div>
            )}
        </>
    );
}
