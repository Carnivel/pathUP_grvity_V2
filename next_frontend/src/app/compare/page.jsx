"use client";
import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
    Scale, Search, Plus, X, MapPin, Building2, Star, IndianRupee,
    BookOpen, Award, Briefcase, Check, Minus, Share2, ExternalLink, Loader2
} from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { getCollegesComparison, searchColleges } from '../../lib/api';
import PageTransition from '../../components/PageTransition';
import FeeScopeSelect, { formatFee } from '../../components/FeeScopeSelect';
import { CORE_V2_PREVIEW } from '../../lib/catalogMode';
import './ComparePage.css';

const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'fees', label: 'Courses & Fees' },
    { id: 'placements', label: 'Placements' },
    { id: 'facilities', label: 'Facilities & Accreditation' },
];

function CompareContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { comparedColleges, addCollege, removeCollege, clearColleges, maxColleges } = useCompare();

    const [activeTab, setActiveTab] = useState('overview');
    const [comparisonData, setComparisonData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [feeScope, setFeeScope] = useState(null);
    const [comparisonUnavailable, setComparisonUnavailable] = useState(false);

    // Quick add search
    const [addQuery, setAddQuery] = useState('');
    const [addResults, setAddResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    const urlSlugsParam = searchParams.get('colleges') || '';

    useEffect(() => {
        const slugsFromUrl = urlSlugsParam.split(',').map((s) => s.trim()).filter(Boolean);
        const idsFromBasket = comparedColleges.map((c) => c.id).filter(Boolean);
        const slugsFromBasket = comparedColleges.map((c) => c.slug).filter(Boolean);

        if (slugsFromUrl.length === 0 && comparedColleges.length === 0) {
            setComparisonData(null);
            return;
        }

        let cancelled = false;
        const load = async () => {
            setIsLoading(true);
            setComparisonUnavailable(false);
            try {
                const res = slugsFromUrl.length > 0
                    ? await getCollegesComparison({ slugs: slugsFromUrl, feeScope })
                    : idsFromBasket.length > 0
                        ? await getCollegesComparison({ ids: idsFromBasket, feeScope })
                        : await getCollegesComparison({ slugs: slugsFromBasket, feeScope });

                if (!cancelled && res && Array.isArray(res.colleges) && res.colleges.length > 0) {
                    setComparisonData(res);
                } else if (!cancelled) {
                    if (CORE_V2_PREVIEW) {
                        setComparisonData(null);
                        setComparisonUnavailable(true);
                        return;
                    }
                    setComparisonData({
                        count: comparedColleges.length,
                        colleges: comparedColleges,
                        facilities_matrix: { all_facilities: [], common_facilities: [] },
                    });
                }
            } catch {
                if (!cancelled) {
                    if (CORE_V2_PREVIEW) {
                        setComparisonData(null);
                        setComparisonUnavailable(true);
                        return;
                    }
                    setComparisonData({
                        count: comparedColleges.length,
                        colleges: comparedColleges,
                        facilities_matrix: { all_facilities: [], common_facilities: [] },
                    });
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        load();
        return () => { cancelled = true; };
    }, [urlSlugsParam, comparedColleges, feeScope]);

    useEffect(() => {
        const q = addQuery.trim();
        if (!q) {
            setAddResults([]);
            return;
        }
        let cancelled = false;
        setIsSearching(true);
        const t = setTimeout(async () => {
            try {
                const res = await searchColleges(q, { limit: 6 });
                if (!cancelled) setAddResults(Array.isArray(res?.results) ? res.results : []);
            } catch {
                if (!cancelled) setAddResults([]);
            } finally {
                if (!cancelled) setIsSearching(false);
            }
        }, 240);
        return () => { cancelled = true; clearTimeout(t); };
    }, [addQuery]);

    const colleges = comparisonData?.colleges || (CORE_V2_PREVIEW ? [] : comparedColleges) || [];
    const facilitiesMatrix = comparisonData?.facilities_matrix || { all_facilities: [], common_facilities: [] };

    const handleShare = () => {
        const slugs = colleges.map((c) => c.slug).filter(Boolean);
        const url = `${window.location.origin}/compare?colleges=${encodeURIComponent(slugs.join(','))}`;
        navigator.clipboard?.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handlePickCollege = (col) => {
        addCollege(col);
        setAddQuery('');
        setAddResults([]);
        if (urlSlugsParam) {
            const existing = urlSlugsParam.split(',').filter(Boolean);
            if (col.slug && !existing.includes(col.slug) && existing.length < maxColleges) {
                router.replace(`/compare?colleges=${encodeURIComponent([...existing, col.slug].join(','))}`);
            }
        }
    };

    const handleRemove = (col) => {
        removeCollege(col.id ?? col.slug);
        if (urlSlugsParam && col.slug) {
            const next = urlSlugsParam.split(',').filter((s) => s && s !== col.slug);
            router.replace(next.length ? `/compare?colleges=${encodeURIComponent(next.join(','))}` : '/compare');
        }
    };

    return (
        <PageTransition>
            <div className="compare-page">
                <section className="compare-hero">
                    <div className="container">
                        <div className="compare-hero-top">
                            <div>
                                <span className="compare-badge"><Scale size={15} /> Side-by-Side Comparison</span>
                                <h1 className="text-gradient">Compare Indian Colleges ({colleges.length}/{maxColleges})</h1>
                                {CORE_V2_PREVIEW && <FeeScopeSelect onSelect={setFeeScope} />}
                                {comparisonUnavailable && <p role="status">Verified comparison data is unavailable for these colleges.</p>}
                                <p>Evaluate fees, placements, courses, accreditations, and campus facilities side by side.</p>
                            </div>
                            <div className="compare-hero-actions">
                                {colleges.length > 0 && (
                                    <>
                                        <button type="button" className="btn-share-compare" onClick={handleShare}>
                                            <Share2 size={16} />
                                            <span>{copied ? 'Link Copied!' : 'Share Comparison'}</span>
                                        </button>
                                        <button type="button" className="btn-clear-all" onClick={() => {
                                            clearColleges();
                                            router.replace('/compare');
                                        }}>
                                            Clear All
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Quick Add College Bar */}
                        {colleges.length < maxColleges && (
                            <div className="compare-add-box">
                                <div className="compare-add-input-wrap">
                                    <Search size={17} />
                                    <input
                                        type="text"
                                        placeholder="Add another Indian college to compare (e.g. NIT, IIT, Vellore, Kochi)..."
                                        value={addQuery}
                                        onChange={(e) => setAddQuery(e.target.value)}
                                    />
                                    {isSearching && <Loader2 size={16} className="animate-spin" />}
                                </div>
                                {addResults.length > 0 && (
                                    <div className="compare-add-dropdown">
                                        {addResults.map((item) => (
                                            <button
                                                key={item.id || item.slug}
                                                type="button"
                                                className="compare-add-option"
                                                onClick={() => handlePickCollege(item)}
                                            >
                                                <div>
                                                    <strong>{item.name}</strong>
                                                    <span>{item.location || [item.city, item.state].filter(Boolean).join(', ')}</span>
                                                </div>
                                                <span className="add-pill"><Plus size={14} /> Add</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                <section className="compare-body container">
                    {isLoading ? (
                        <div className="compare-empty-state">
                            <Loader2 size={36} className="animate-spin" color="var(--color-primary)" />
                            <h3>Loading comparison data...</h3>
                        </div>
                    ) : colleges.length === 0 ? (
                        <div className="compare-empty-state">
                            <Scale size={44} color="var(--color-primary)" />
                            <h2>No Colleges Selected Yet</h2>
                            <p>Search above to add colleges, or browse the College Finder and click &ldquo;Compare&rdquo; on up to 5 institutes.</p>
                            <Link href="/colleges" className="btn-primary">Browse Colleges</Link>
                        </div>
                    ) : (
                        <>
                            {/* Section Tabs */}
                            <div className="compare-tabs">
                                {TABS.map((t) => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        className={`compare-tab-btn ${activeTab === t.id ? 'active' : ''}`}
                                        onClick={() => setActiveTab(t.id)}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            <div className="compare-table-card">
                                <table className="compare-matrix-table">
                                    <thead>
                                        <tr>
                                            <th>Parameter</th>
                                            {colleges.map((col) => (
                                                <th key={col.id || col.slug}>
                                                    <div className="compare-col-head">
                                                        <button
                                                            type="button"
                                                            className="compare-col-remove"
                                                            onClick={() => handleRemove(col)}
                                                            aria-label={`Remove ${col.name}`}
                                                        >
                                                            <X size={14} />
                                                        </button>
                                                        <strong>{col.name}</strong>
                                                        <Link href={`/colleges/${col.slug || col.id}`} className="compare-profile-link">
                                                            View Profile <ExternalLink size={12} />
                                                        </Link>
                                                    </div>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activeTab === 'overview' && (
                                            <>
                                                <tr>
                                                    <td><MapPin size={15} /> Location</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>{c.location || [c.city, c.state].filter(Boolean).join(', ') || 'India'}</td>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    <td><Building2 size={15} /> Ownership & Estd.</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            <strong>{c.ownership_type || c.type || 'Institution'}</strong>
                                                            {c.established_year ? ` · Estd. ${c.established_year}` : ''}
                                                        </td>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    <td><Building2 size={15} /> University</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>{c.university_name || 'Autonomous / Independent'}</td>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    <td><Star size={15} /> Rating</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>{c.rating ? `${c.rating} / 5` : 'Not Rated'}</td>
                                                    ))}
                                                </tr>
                                            </>
                                        )}

                                        {activeTab === 'fees' && (
                                            <>
                                                <tr>
                                                    <td><IndianRupee size={15} /> Annual Tuition Range</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            {CORE_V2_PREVIEW ? formatFee(c.min_fee, comparisonData?.fee_scope?.currency)
                                                                : c.min_fee ? `₹${parseInt(c.min_fee, 10).toLocaleString('en-IN')}/yr` : 'Fee on Enquiry'}
                                                            {c.max_fee && c.max_fee > c.min_fee ? ` – ₹${parseInt(c.max_fee, 10).toLocaleString('en-IN')}/yr` : ''}
                                                        </td>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    <td><BookOpen size={15} /> Degrees Offered</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            {c.degrees?.length ? c.degrees.join(', ') : `${c.course_count || c.courses?.length || 0} Courses`}
                                                        </td>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    <td><BookOpen size={15} /> Top Courses</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            {(c.top_courses || c.courses || []).slice(0, 4).map((cc, idx) => (
                                                                <div key={idx} className="compare-mini-row">
                                                                    <span>{cc.full_name || cc.specialization || cc.name}</span>
                                                                </div>
                                                            ))}
                                                        </td>
                                                    ))}
                                                </tr>
                                            </>
                                        )}

                                        {activeTab === 'placements' && (
                                            <>
                                                <tr>
                                                    <td><Briefcase size={15} /> Avg Placement Rate</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            {c.placements_summary?.avg_placement_rate ? `${c.placements_summary.avg_placement_rate}%` : 'Data Pending'}
                                                        </td>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    <td><IndianRupee size={15} /> Average Package</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            {c.placements_summary?.avg_salary ? `₹${parseInt(c.placements_summary.avg_salary, 10).toLocaleString('en-IN')}` : 'Data Pending'}
                                                        </td>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    <td><IndianRupee size={15} /> Highest Package</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            {c.placements_summary?.highest_salary ? `₹${parseInt(c.placements_summary.highest_salary, 10).toLocaleString('en-IN')}` : 'Data Pending'}
                                                        </td>
                                                    ))}
                                                </tr>
                                            </>
                                        )}

                                        {activeTab === 'facilities' && (
                                            <>
                                                <tr>
                                                    <td><Award size={15} /> Accreditations</td>
                                                    {colleges.map((c) => (
                                                        <td key={c.id || c.slug}>
                                                            {c.accreditations?.length
                                                                ? c.accreditations.map((a) => (typeof a === 'string' ? a : `${a.body_name} (${a.grade})`)).join(', ')
                                                                : 'Not Listed'}
                                                        </td>
                                                    ))}
                                                </tr>
                                                {facilitiesMatrix.all_facilities.map((fac) => (
                                                    <tr key={fac}>
                                                        <td>{fac}</td>
                                                        {colleges.map((c) => (
                                                            <td key={c.id || c.slug} style={{ textAlign: 'center' }}>
                                                                {Array.isArray(c.facilities) && c.facilities.includes(fac)
                                                                    ? <Check size={18} color="#10B981" style={{ margin: '0 auto' }} />
                                                                    : <Minus size={16} color="#9CA3AF" style={{ margin: '0 auto' }} />}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>
            </div>
        </PageTransition>
    );
}

export default function ComparePage() {
    return (
        <Suspense fallback={<div className="container" style={{ padding: '4rem 1rem' }}>Loading comparison...</div>}>
            <CompareContent />
        </Suspense>
    );
}
