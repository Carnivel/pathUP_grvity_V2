'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Building2, Star, MapPin, BookOpen, CheckSquare, Square } from 'lucide-react';
import { getColleges } from '../../../lib/api';
import CompareModal from '../../../components/CompareModal';

export default function LoadMoreColleges({ initialColleges, searchParamsString, totalCount }) {
    const [colleges, setColleges] = useState(initialColleges);
    const [offset, setOffset] = useState(30);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedColleges, setSelectedColleges] = useState([]);
    const [isCompareOpen, setIsCompareOpen] = useState(false);

    // If DRF doesn't return count, or total is unknown, just assume we can load more until an empty array returns.
    // We expect the backend to return { count, next, previous, results }.
    const hasMore = totalCount !== undefined ? colleges.length < totalCount : colleges.length >= offset;

    const handleLoadMore = async () => {
        setIsLoading(true);
        try {
            // Append limit and offset to the existing query params
            const currentParams = new URLSearchParams(searchParamsString);
            currentParams.set('limit', '30');
            currentParams.set('offset', offset.toString());

            const data = await getColleges(currentParams.toString());
            
            // DRF paginated response
            const newColleges = data.results ? data.results : data;
            
            if (newColleges && newColleges.length > 0) {
                setColleges(prev => [...prev, ...newColleges]);
                setOffset(prev => prev + 30);
            }
        } catch (error) {
            console.error("Failed to load more colleges", error);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleCompare = (college) => {
        setSelectedColleges((prev) => {
            const exists = prev.some((c) => c.id === college.id);
            if (exists) {
                return prev.filter((c) => c.id !== college.id);
            }
            if (prev.length >= 4) {
                alert("You can compare a maximum of 4 colleges at a time.");
                return prev;
            }
            return [...prev, college];
        });
    };

    return (
        <>
            <div className="college-grid">
                {colleges.map((college) => {
                    const isSelected = selectedColleges.some((c) => c.id === college.id);
                    return (
                    <div key={college.id} className={`college-card ${isSelected ? 'comparing-card' : ''}`}>
                        <Link href={`/colleges/${college.slug || college.id}`} className="card-link-overlay" aria-label={`View details for ${college.name}`}></Link>
                        
                        <div className="card-image-wrap">
                            {college.logo_url ? (
                                <div className="placeholder-logo" style={{ padding: 0, overflow: 'hidden' }}>
                                    <img 
                                        src={college.logo_url} 
                                        alt={`${college.name} logo`} 
                                        style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '8px' }} 
                                    />
                                </div>
                            ) : (
                                <div className="placeholder-logo">
                                    <Building2 size={32} strokeWidth={1.5} color="var(--color-primary)" />
                                </div>
                            )}
                            <div className="type-badge standalone">{college.ownership_type || 'Institution'}</div>
                        </div>

                        <div className="card-content">
                            <div className="card-title-row">
                                <h2 className="college-name">{college.name}</h2>
                                <span className="rating-badge">
                                    <Star size={14} fill="currentColor" strokeWidth={0} /> 
                                    {college.rating || 'N/A'}
                                </span>
                            </div>

                            <div className="college-meta">
                                <span><MapPin size={15} strokeWidth={2} /> {college.location || college.city || 'Location Not Available'}</span>
                                <span><BookOpen size={15} strokeWidth={2} /> {college.course_count || 0} Courses</span>
                            </div>
                        </div>

                        <div className="card-divider"></div>

                        <div className="card-footer">
                            <div className="fee-info">
                                <span className="label">Starting Fee</span>
                                <strong className="fee-amount">
                                    {college.min_fee
                                        ? `₹ ${parseInt(college.min_fee).toLocaleString('en-IN')}`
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
                                        toggleCompare(college);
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

            {/* Floating Compare Drawer */}
            {selectedColleges.length > 0 && (
                <div className="compare-drawer">
                    <div className="compare-drawer-content">
                        <div className="compare-drawer-info">
                            <div className="compare-count">{selectedColleges.length}</div>
                            <div className="compare-text">
                                <strong>Colleges Selected ({selectedColleges.length}/4)</strong>
                                <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                                    {selectedColleges.length === 1 
                                        ? 'Select at least 1 more college to compare' 
                                        : 'Ready to compare side-by-side'}
                                </span>
                            </div>
                        </div>
                        <div className="compare-drawer-actions">
                            <button 
                                type="button" 
                                className="btn-clear-compare" 
                                onClick={() => setSelectedColleges([])}
                            >
                                Clear All
                            </button>
                            <button
                                type="button"
                                className="btn-apply-primary btn-compare-action"
                                disabled={selectedColleges.length < 2}
                                onClick={() => setIsCompareOpen(true)}
                            >
                                Compare Now ({selectedColleges.length})
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Side-by-side Comparison Modal */}
            {isCompareOpen && (
                <CompareModal
                    colleges={selectedColleges}
                    onClose={() => setIsCompareOpen(false)}
                    onRemoveCollege={(id) => {
                        setSelectedColleges(prev => prev.filter(c => c.id !== id));
                    }}
                />
            )}
        </>
    );
}
