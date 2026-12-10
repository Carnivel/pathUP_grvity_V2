"use client";
import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
    IndianRupee, MapPin, Building2, Star, Scale, Check, ArrowRight, Filter, Loader2
} from 'lucide-react';
import { getFeeAtlas } from '../../lib/api';
import { useCompare } from '../../context/CompareContext';
import FeeScopeSelect, { formatFee } from '../../components/FeeScopeSelect';
import { CORE_V2_PREVIEW, OWNERSHIP_OPTIONS, canonicalOwnership, ownershipLabel } from '../../lib/catalogMode';
import PageTransition from '../../components/PageTransition';
import './FeeAtlas.css';

const DEGREES = ['B.Tech', 'M.Tech', 'MBA', 'MCA', 'BBA', 'BCA', 'MBBS', 'B.Arch'];
const BUDGET_PRESETS = [
    { label: '₹1 Lakh', value: 100000 },
    { label: '₹2 Lakh', value: 200000 },
    { label: '₹4 Lakh', value: 400000 },
    { label: '₹6 Lakh', value: 600000 },
    { label: '₹10 Lakh', value: 1000000 },
    { label: '₹20 Lakh', value: 2000000 },
];

function FeeAtlasContent() {
    const searchParams = useSearchParams();
    const initialDeg = searchParams.get('degree') || searchParams.get('course') || 'B.Tech';

    const { isSelected, toggleCollege } = useCompare();

    const [degree, setDegree] = useState(DEGREES.includes(initialDeg) ? initialDeg : 'B.Tech');
    const [mode, setMode] = useState('total'); // 'total' | 'annual'
    const [maxBudget, setMaxBudget] = useState(600000);
    const [stateFilter, setStateFilter] = useState('');
    const [ownership, setOwnership] = useState('');
    const [accreditation, setAccreditation] = useState('');
    const [sortBy, setSortBy] = useState('closest');

    const [scope, setScope] = useState(null);
    const [retry, setRetry] = useState(0);
    const [atlasData, setAtlasData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [apiUnavailable, setApiUnavailable] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setIsLoading(true);
            setApiUnavailable(false);
            const params = new URLSearchParams({
                degree,
                mode,
                max_budget: String(maxBudget),
                sort: sortBy,
                limit: '30',
            });
            if (scope && scope.fee_basis === (mode === 'annual' ? 'annual' : 'full_program')) {
                for (const [key, value] of Object.entries(scope)) params.set(key, String(value));
            }
            if (stateFilter) params.set('state', stateFilter);
            if (ownership) params.set('ownership_type', CORE_V2_PREVIEW ? canonicalOwnership(ownership).join(',') : ownership);
            if (accreditation) params.set('accreditation', accreditation);

            try {
                const res = await getFeeAtlas(params.toString());
                if (!cancelled && res && !res._offline && !res._error && Array.isArray(res.results)) {
                    setAtlasData(res);
                } else if (!cancelled) {
                    setAtlasData(null);
                    setApiUnavailable(true);
                }
            } catch {
                if (!cancelled) {
                    setAtlasData(null);
                    setApiUnavailable(true);
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };
        load();
        return () => { cancelled = true; };
    }, [degree, mode, maxBudget, stateFilter, ownership, accreditation, sortBy, retry, scope]);

    const computed = atlasData || { results: [], total_count: 0, matching_count: 0, matching_percent: 0 };

    const sliderMax = mode === 'total' ? 2500000 : 800000;
    const sliderStep = mode === 'total' ? 50000 : 20000;

    return (
        <PageTransition>
            <div className="fee-atlas-page">
                <section className="atlas-hero">
                    <div className="container">
                        <span className="atlas-badge"><IndianRupee size={15} /> India Fee Atlas</span>
                        <h1 className="text-gradient">Find Indian Colleges That Fit Your Budget</h1>
                        <p>Compare annual and total program fees across Indian states, ownership types, and accreditations.</p>

                        {/* Degree Radio Strip */}
                        <div className="atlas-degree-grid" role="radiogroup" aria-label="Select degree">
                            {DEGREES.map((deg) => (
                                <button
                                    key={deg}
                                    type="button"
                                    role="radio"
                                    aria-checked={degree === deg}
                                    className={`atlas-degree-card ${degree === deg ? 'active' : ''}`}
                                    onClick={() => setDegree(deg)}
                                >
                                    <strong>{deg}</strong>
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="container atlas-main">
                    {/* Budget Slider Card */}
                    <div className="atlas-budget-card">
                        <div className="atlas-budget-head">
                            <div>
                                <span className="atlas-label">
                                    Max {mode === 'total' ? 'Whole-Course' : 'Annual'} Budget
                                </span>
                                <h2>₹{maxBudget.toLocaleString('en-IN')}</h2>
                            </div>
                            <div className="atlas-mode-toggle">
                                <button
                                    type="button"
                                    className={mode === 'total' ? 'active' : ''}
                                    onClick={() => { setMode('total'); setMaxBudget(600000); }}
                                >
                                    Total Course
                                </button>
                                <button
                                    type="button"
                                    className={mode === 'annual' ? 'active' : ''}
                                    onClick={() => { setMode('annual'); setMaxBudget(180000); }}
                                >
                                    Per Year
                                </button>
                            </div>
                        </div>

                        <input
                            type="range"
                            min={50000}
                            max={sliderMax}
                            step={sliderStep}
                            value={Math.min(maxBudget, sliderMax)}
                            onChange={(e) => setMaxBudget(Number(e.target.value))}
                            className="atlas-slider"
                            aria-label="Maximum fee budget"
                        />

                        <div className="atlas-presets">
                            {BUDGET_PRESETS.filter((p) => p.value <= sliderMax).map((p) => (
                                <button
                                    key={p.value}
                                    type="button"
                                    className={`atlas-preset-btn ${maxBudget === p.value ? 'active' : ''}`}
                                    onClick={() => setMaxBudget(p.value)}
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>

                        <div className="atlas-affordability-bar">
                            <span>
                                <strong>{computed.matching_count}</strong> of {computed.total_count} {degree} colleges fit this budget ({computed.matching_percent}%)
                            </span>
                        </div>
                    </div>

                    {/* Filters Row */}
                    {CORE_V2_PREVIEW && <FeeScopeSelect basis={mode === 'annual' ? 'annual' : 'full_program'} onSelect={setScope} />}
                    <div className="atlas-filters-bar">
                        <div className="atlas-filter-group">
                            <Filter size={16} />
                            <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} aria-label="Filter by state">
                                <option value="">All India States</option>
                                {(computed.state_stats || []).map((s) => (
                                    <option key={s.state} value={s.state}>{s.state} ({s.count})</option>
                                ))}
                            </select>
                        </div>

                        <div className="atlas-ownership-pills">
                            {(CORE_V2_PREVIEW ? [['', 'All Ownership'], ...OWNERSHIP_OPTIONS] :
                                ['', 'Government', 'Private', 'Aided'].map(own => [own, own || 'All Ownership'])).map(([own, label]) => (
                                <button
                                    key={own || 'all'}
                                    type="button"
                                    className={ownership === own ? 'active' : ''}
                                    onClick={() => setOwnership(own)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <div className="atlas-filter-group">
                            <select value={accreditation} onChange={(e) => setAccreditation(e.target.value)} aria-label="Filter by accreditation">
                                <option value="">Any Accreditation</option>
                                <option value="NAAC">NAAC</option>
                                <option value="NBA">NBA</option>
                                <option value="AICTE">AICTE</option>
                            </select>
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort results">
                                <option value="closest">Closest to Budget</option>
                                <option value="fee_asc">Lowest Fee First</option>
                                <option value="rating_desc">Highest Rating</option>
                                <option value="name">Name A–Z</option>
                            </select>
                        </div>
                    </div>

                    {/* State Median Comparison Strip */}
                    {computed.state_stats?.length > 0 && (
                        <div className="atlas-state-strip">
                            <h3>Median {degree} Fee by State (Click to Filter)</h3>
                            <div className="atlas-state-grid">
                                {computed.state_stats.map((st) => (
                                    <button
                                        key={st.state}
                                        type="button"
                                        className={`atlas-state-card ${stateFilter === st.state ? 'active' : ''}`}
                                        onClick={() => setStateFilter((prev) => (prev === st.state ? '' : st.state))}
                                    >
                                        <strong>{st.state}</strong>
                                        <span>Median: ₹{Math.round(st.median_fee).toLocaleString('en-IN')}</span>
                                        <small>{st.count} institutes</small>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Results Grid */}
                    {isLoading ? (
                        <div className="atlas-loading">
                            <Loader2 size={30} className="animate-spin" color="var(--color-primary)" />
                            <span>Loading matching colleges...</span>
                        </div>
                    ) : computed.results.length === 0 ? (
                        <div className="atlas-empty">
                            <h3>{apiUnavailable ? 'Fee Atlas is temporarily unavailable' :
                                computed.coverage === 'scope_required' ? 'Choose a verified fee scope' :
                                    computed.total_count ? 'No verified fees match these filters' : 'Verified fee information is unavailable'}</h3>
                            {apiUnavailable && <button type="button" className="btn-secondary" onClick={() => setRetry((value) => value + 1)}>Try again</button>}
                            <button type="button" className="btn-primary" onClick={() => { setStateFilter(''); setOwnership(''); setMaxBudget(sliderMax); }}>
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="atlas-results-grid">
                            {computed.results.map((item) => {
                                const comparing = isSelected(item.id ?? item.slug);
                                return (
                                    <div key={item.schedule_version ?? item.id ?? item.slug} className="atlas-college-card">
                                        <div className="atlas-card-top">
                                            <span className="atlas-own-tag"><Building2 size={13} /> {ownershipLabel(item.ownership_type)}</span>
                                            {item.rating && <span className="atlas-rating"><Star size={13} fill="currentColor" /> {item.rating}</span>}
                                        </div>
                                        <h3>{item.name}</h3>
                                        <p className="atlas-loc"><MapPin size={14} /> {item.city}, {item.state}</p>
                                        <p className="atlas-course">{item.course_name}</p>

                                        <div className="atlas-fee-box">
                                            <div>
                                                <span>{mode === 'total' ? 'Verified Full-Program Fees' : 'Annual Academic Charges'}</span>
                                                <strong>{formatFee(item.effective_fee, item.currency)}</strong>
                                            </div>
                                            <div>
                                                <span>Academic Year</span>
                                                <small>{item.academic_year || 'Unavailable'}</small>
                                            </div>
                                        </div>

                                        <div className="atlas-card-actions">
                                            <button
                                                type="button"
                                                className={`atlas-cmp-btn ${comparing ? 'active' : ''}`}
                                                onClick={() => toggleCollege(item)}
                                            >
                                                {comparing ? <Check size={14} /> : <Scale size={14} />}
                                                <span>{comparing ? 'Comparing' : 'Compare'}</span>
                                            </button>
                                            <Link href={`/colleges/${item.slug || item.id}`} className="atlas-view-link">
                                                View Details <ArrowRight size={14} />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </PageTransition>
    );
}

export default function FeeAtlasPage() {
    return (
        <Suspense fallback={<div className="container" style={{ padding: '4rem 1rem' }}>Loading Fee Atlas...</div>}>
            <FeeAtlasContent />
        </Suspense>
    );
}
