import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
    X, Check, Minus, MapPin, Building2, Star, BookOpen, 
    IndianRupee, Award, Briefcase, ExternalLink, Loader2, AlertCircle 
} from 'lucide-react';
import { getCollegesComparison } from '../lib/api';
import './CompareModal.css';

const CompareModal = ({ colleges: initialColleges = [], onClose, onRemoveCollege }) => {
    const [comparisonData, setComparisonData] = useState(null);
    const [isLoading, setIsLoading] = useState(initialColleges.length >= 2);
    const [errorMessage, setErrorMessage] = useState(null);

    const idsString = initialColleges.map(c => c.id).filter(Boolean).join(',');

    useEffect(() => {
        const collegeIds = idsString ? idsString.split(',') : [];
        if (collegeIds.length < 2) {
            return;
        }

        let isMounted = true;

        const runFetch = async () => {
            setIsLoading(true);
            setErrorMessage(null);
            try {
                const data = await getCollegesComparison({ ids: collegeIds });
                if (!isMounted) return;
                if (data && data.colleges && data.colleges.length > 0) {
                    setComparisonData(data);
                } else if (data && data.error) {
                    setErrorMessage(data.error);
                } else {
                    setComparisonData({
                        count: initialColleges.length,
                        colleges: initialColleges,
                        facilities_matrix: { all_facilities: [], common_facilities: [] }
                    });
                }
            } catch (err) {
                if (!isMounted) return;
                console.warn("Could not fetch comparison data:", err);
                setComparisonData({
                    count: initialColleges.length,
                    colleges: initialColleges,
                    facilities_matrix: { all_facilities: [], common_facilities: [] }
                });
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        runFetch();

        return () => {
            isMounted = false;
        };
    }, [idsString]);

    if (!initialColleges || initialColleges.length === 0) return null;

    const comparedColleges = comparisonData?.colleges || initialColleges;
    const facilitiesMatrix = comparisonData?.facilities_matrix || { all_facilities: [], common_facilities: [] };
    const allFacilities = facilitiesMatrix.all_facilities || [];

    return (
        <div className="compare-modal-overlay" role="dialog" aria-modal="true">
            <div className="compare-modal-container" style={{ '--col-count': Math.max(comparedColleges.length, 2) }}>
                {/* Header */}
                <div className="compare-modal-header">
                    <h2>
                        College Comparison 
                        <span className="badge">{comparedColleges.length}/4</span>
                    </h2>
                    <button 
                        className="btn-close-modal" 
                        onClick={onClose}
                        aria-label="Close comparison modal"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Body */}
                <div className="compare-table-wrapper">
                    {isLoading ? (
                        <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                            <Loader2 size={40} className="animate-spin" style={{ margin: '0 auto 16px', display: 'block', color: 'var(--color-primary)' }} />
                            <p style={{ fontWeight: 600 }}>Loading comprehensive side-by-side comparison...</p>
                        </div>
                    ) : errorMessage ? (
                        <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                            <AlertCircle size={40} color="#ef4444" style={{ margin: '0 auto 12px', display: 'block' }} />
                            <h3 style={{ marginBottom: '8px' }}>Comparison Notice</h3>
                            <p style={{ color: 'var(--color-text-secondary)', marginBottom: '16px' }}>{errorMessage}</p>
                            <button className="btn-primary" onClick={onClose}>Close</button>
                        </div>
                    ) : comparedColleges.length < 2 ? (
                        <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                            <Building2 size={48} style={{ margin: '0 auto 16px', display: 'block', opacity: 0.5 }} />
                            <h3>Select at least 2 colleges</h3>
                            <p style={{ color: 'var(--color-text-secondary)', margin: '10px 0 20px' }}>
                                Add one more college to see side-by-side comparative matrices.
                            </p>
                            <button className="btn-primary" onClick={onClose}>Add Colleges</button>
                        </div>
                    ) : (
                        <table className="compare-table">
                            <thead>
                                <tr>
                                    <th className="feature-col">Parameters</th>
                                    {comparedColleges.map((col) => (
                                        <th key={col.id} className="college-header-col">
                                            <div className="college-header-content">
                                                {onRemoveCollege && (
                                                    <button
                                                        className="btn-remove-college"
                                                        onClick={() => onRemoveCollege(col.id)}
                                                        title={`Remove ${col.name} from comparison`}
                                                        aria-label={`Remove ${col.name}`}
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                )}
                                                <div className="college-logo-placeholder">
                                                    {col.logo_url ? (
                                                        <img 
                                                            src={col.logo_url} 
                                                            alt={`${col.name} logo`} 
                                                            style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }} 
                                                        />
                                                    ) : (
                                                        <Building2 size={28} color="var(--color-primary)" />
                                                    )}
                                                </div>
                                                <h3>{col.name}</h3>
                                                <Link 
                                                    href={`/colleges/${col.slug || col.id}`} 
                                                    className="btn-primary-outline btn-sm"
                                                    target="_blank"
                                                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
                                                >
                                                    View Profile <ExternalLink size={12} />
                                                </Link>
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {/* Location */}
                                <tr>
                                    <td className="feature-label"><MapPin size={16} /> Location</td>
                                    {comparedColleges.map((col) => (
                                        <td key={col.id}>
                                            <strong>{col.location || `${col.city || ''}, ${col.state || ''}`.replace(/^,\s*|,\s*$/g, '') || 'N/A'}</strong>
                                            {col.district && col.district !== col.city && (
                                                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Dist: {col.district}</div>
                                            )}
                                        </td>
                                    ))}
                                </tr>

                                {/* Institution Type & Established */}
                                <tr>
                                    <td className="feature-label"><Building2 size={16} /> Institution Type</td>
                                    {comparedColleges.map((col) => (
                                        <td key={col.id}>
                                            <span className={`type-badge inline ${(col.ownership_type || col.type || '').toLowerCase().includes('govt') || (col.ownership_type || col.type || '').toLowerCase().includes('public') ? 'public' : 'private'}`}>
                                                {col.ownership_type || col.type || 'Private'}
                                            </span>
                                            {col.established_year && (
                                                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                                                    Estd. {col.established_year}
                                                </div>
                                            )}
                                        </td>
                                    ))}
                                </tr>

                                {/* University Affiliation */}
                                <tr>
                                    <td className="feature-label"><Building2 size={16} /> Affiliated University</td>
                                    {comparedColleges.map((col) => (
                                        <td key={col.id}>
                                            {col.university_name || (typeof col.university === 'string' ? col.university : col.university?.name) || 'Autonomous / Independent'}
                                        </td>
                                    ))}
                                </tr>

                                {/* Rating */}
                                <tr>
                                    <td className="feature-label"><Star size={16} /> Overall Rating</td>
                                    {comparedColleges.map((col) => (
                                        <td key={col.id}>
                                            {col.rating ? (
                                                <div className="rating-value">
                                                    <Star size={16} fill="var(--color-rating)" color="var(--color-rating)" />
                                                    <strong>{col.rating}</strong> / 5
                                                </div>
                                            ) : (
                                                <span style={{ color: 'var(--color-text-muted)' }}>Not Rated</span>
                                            )}
                                            {col.reviews_summary?.total_reviews > 0 && (
                                                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                                                    Based on {col.reviews_summary.total_reviews} reviews
                                                </div>
                                            )}
                                        </td>
                                    ))}
                                </tr>

                                {/* Annual Tuition Fee */}
                                <tr>
                                    <td className="feature-label"><IndianRupee size={16} /> Starting Tuition Fee</td>
                                    {comparedColleges.map((col) => {
                                        const fee = col.min_fee || (col.courses && col.courses[0]?.tuition_fee);
                                        return (
                                            <td key={col.id} className="highlight-fee">
                                                {fee && fee > 0 ? `₹ ${parseInt(fee).toLocaleString('en-IN')} / yr` : 'Fee on Enquiry'}
                                                {col.max_fee && col.max_fee > col.min_fee && (
                                                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 'normal' }}>
                                                        Up to ₹ {parseInt(col.max_fee).toLocaleString('en-IN')}
                                                    </div>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>

                                {/* Degrees Offered */}
                                <tr>
                                    <td className="feature-label"><BookOpen size={16} /> Degrees Offered</td>
                                    {comparedColleges.map((col) => (
                                        <td key={col.id}>
                                            {col.degrees && col.degrees.length > 0 ? (
                                                <div className="tags-stack">
                                                    {col.degrees.map((deg, idx) => (
                                                        <span key={idx} className="tag">{deg}</span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span>{col.course_count || 0} Courses Available</span>
                                            )}
                                        </td>
                                    ))}
                                </tr>

                                {/* Popular / Featured Courses */}
                                <tr>
                                    <td className="feature-label"><BookOpen size={16} /> Popular Streams</td>
                                    {comparedColleges.map((col) => (
                                        <td key={col.id}>
                                            <div className="tags-stack">
                                                {col.top_courses && col.top_courses.length > 0 ? (
                                                    col.top_courses.slice(0, 4).map((c, idx) => (
                                                        <span key={idx} className="tag">
                                                            {c.full_name || c.specialization || c.name}
                                                        </span>
                                                    ))
                                                ) : col.courses && col.courses.length > 0 ? (
                                                    col.courses.slice(0, 3).map((c, idx) => (
                                                        <span key={idx} className="tag">
                                                            {c.specialization || c.name}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>See college details</span>
                                                )}
                                            </div>
                                        </td>
                                    ))}
                                </tr>

                                {/* Accreditations */}
                                <tr>
                                    <td className="feature-label"><Award size={16} /> Accreditations</td>
                                    {comparedColleges.map((col) => (
                                        <td key={col.id}>
                                            {col.accreditations && col.accreditations.length > 0 ? (
                                                <div className="tags-stack">
                                                    {col.accreditations.map((acc, idx) => (
                                                        <span key={idx} className="tag" style={{ borderColor: '#10b981', color: '#047857', background: '#ecfdf5' }}>
                                                            {typeof acc === 'string' ? acc : `${acc.body_name} (${acc.grade})`}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span style={{ color: 'var(--color-text-muted)' }}>Not Available</span>
                                            )}
                                        </td>
                                    ))}
                                </tr>

                                {/* Placements Record */}
                                <tr>
                                    <td className="feature-label"><Briefcase size={16} /> Placement Record</td>
                                    {comparedColleges.map((col) => {
                                        const placements = col.placements_summary;
                                        return (
                                            <td key={col.id}>
                                                {placements && (placements.avg_placement_rate || placements.highest_salary) ? (
                                                    <div>
                                                        {placements.avg_placement_rate && (
                                                            <div style={{ fontWeight: 600, color: '#10b981' }}>
                                                                {placements.avg_placement_rate}% Placement Rate
                                                            </div>
                                                        )}
                                                        {placements.highest_salary && (
                                                            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                                                                Highest: ₹ {parseInt(placements.highest_salary).toLocaleString('en-IN')}
                                                            </div>
                                                        )}
                                                        {placements.avg_salary && (
                                                            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                                                                Avg: ₹ {parseInt(placements.avg_salary).toLocaleString('en-IN')}
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span style={{ color: 'var(--color-text-muted)' }}>Data Pending</span>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>

                                {/* Facilities Section Header */}
                                {allFacilities.length > 0 && (
                                    <tr style={{ background: 'var(--color-bg)' }}>
                                        <td colSpan={comparedColleges.length + 1} style={{ fontWeight: 700, padding: '10px 16px', background: 'rgba(79, 70, 229, 0.05)', color: 'var(--color-primary)' }}>
                                            Campus Facilities Comparison
                                        </td>
                                    </tr>
                                )}

                                {/* Facilities Matrix Rows */}
                                {allFacilities.map((facName) => {
                                    const isCommon = facilitiesMatrix.common_facilities?.includes(facName);
                                    return (
                                        <tr key={facName}>
                                            <td className="feature-label" style={{ fontSize: '0.9rem' }}>
                                                {facName}
                                                {isCommon && (
                                                    <span style={{ fontSize: '0.7rem', color: '#10b981', background: '#ecfdf5', padding: '1px 6px', borderRadius: '4px', marginLeft: '6px' }}>
                                                        Common
                                                    </span>
                                                )}
                                            </td>
                                            {comparedColleges.map((col) => {
                                                const hasFacility = Array.isArray(col.facilities) && col.facilities.includes(facName);
                                                return (
                                                    <td key={col.id} style={{ textAlign: 'center' }}>
                                                        {hasFacility ? (
                                                            <Check size={20} color="#10b981" style={{ display: 'inline-block' }} />
                                                        ) : (
                                                            <Minus size={18} color="var(--color-text-muted)" style={{ display: 'inline-block', opacity: 0.4 }} />
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CompareModal;
