"use client";
import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
    IndianRupee, MapPin, Building2, Star, Scale, Check, ArrowRight, Filter, Loader2
} from 'lucide-react';
import { getFeeAtlas } from '../../lib/api';
import { useCompare } from '../../context/CompareContext';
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

const FALLBACK_ATLAS_ITEMS = [
    { id: 101, name: 'College of Engineering Trivandrum (CET)', slug: 'cet-trivandrum', city: 'Thiruvananthapuram', state: 'Kerala', ownership_type: 'Government', rating: 4.6, course_name: 'B.Tech in Computer Science', annual_fee: 38000, duration_years: 4, total_fee: 152000 },
    { id: 102, name: 'NIT Calicut', slug: 'nit-calicut', city: 'Kozhikode', state: 'Kerala', ownership_type: 'Government', rating: 4.8, course_name: 'B.Tech in Computer Science', annual_fee: 125000, duration_years: 4, total_fee: 500000 },
    { id: 103, name: 'COEP Technological University', slug: 'coep-pune', city: 'Pune', state: 'Maharashtra', ownership_type: 'Government', rating: 4.7, course_name: 'B.Tech in Mechanical', annual_fee: 95000, duration_years: 4, total_fee: 380000 },
    { id: 104, name: 'PSG College of Technology', slug: 'psg-tech', city: 'Coimbatore', state: 'Tamil Nadu', ownership_type: 'Aided', rating: 4.5, course_name: 'B.Tech in ECE', annual_fee: 85000, duration_years: 4, total_fee: 340000 },
    { id: 105, name: 'RV College of Engineering', slug: 'rvce-bangalore', city: 'Bangalore', state: 'Karnataka', ownership_type: 'Private', rating: 4.5, course_name: 'B.Tech in CSE', annual_fee: 260000, duration_years: 4, total_fee: 1040000 },
    { id: 106, name: 'VIT Vellore', slug: 'vit-vellore', city: 'Vellore', state: 'Tamil Nadu', ownership_type: 'Private', rating: 4.4, course_name: 'B.Tech in CSE', annual_fee: 198000, duration_years: 4, total_fee: 792000 },
];

const DEGREE_COURSE_LABELS = {
    'B.Tech': 'B.Tech in Computer Science & Engineering',
    'M.Tech': 'M.Tech in Data Science & Systems',
    'MBA': 'MBA in Finance & Business Analytics',
    'MCA': 'Master of Computer Applications (MCA)',
    'BBA': 'BBA in Management Studies',
    'BCA': 'BCA in Cloud & Software Engineering',
    'MBBS': 'MBBS (Bachelor of Medicine & Surgery)',
    'B.Arch': 'B.Arch (Bachelor of Architecture)',
};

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

    const [atlasData, setAtlasData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [apiUnavailable, setApiUnavailable] = useState(false);

    useEffect(() => {
        if (apiUnavailable) {
            setIsLoading(false);
            return;
        }
        let cancelled = false;
        const load = async () => {
            setIsLoading(true);
            const params = new URLSearchParams({
                degree,
                mode,
                max_budget: String(maxBudget),
                sort: sortBy,
                limit: '30',
            });
            if (stateFilter) params.set('state', stateFilter);
            if (ownership) params.set('ownership_type', ownership);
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
    }, [degree, mode, maxBudget, stateFilter, ownership, accreditation, sortBy, apiUnavailable]);

    // Compute fallback view seamlessly if backend has no data / offline
    const computed = React.useMemo(() => {
        if (atlasData) return atlasData;

        const durOverride = ['MBA', 'MCA', 'M.Tech'].includes(degree) ? 2 : ['BBA', 'BCA'].includes(degree) ? 3 : degree === 'MBBS' ? 5 : degree === 'B.Arch' ? 5 : 4;
        const mapped = FALLBACK_ATLAS_ITEMS.map((item) => {
            const totalFee = item.annual_fee * durOverride;
            return {
                ...item,
                course_name: DEGREE_COURSE_LABELS[degree] || item.course_name,
                duration_years: durOverride,
                total_fee: totalFee,
                effective_fee: mode === 'total' ? totalFee : item.annual_fee,
            };
        });

        const stateMap = {};
        for (const item of mapped) {
            if (!stateMap[item.state]) stateMap[item.state] = [];
            stateMap[item.state].push(item.effective_fee);
        }
        const state_stats = Object.entries(stateMap).map(([st, vals]) => {
            const sorted = [...vals].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            return {
                state: st,
                count: vals.length,
                median_fee: sorted[mid],
                min_fee: sorted[0],
                max_fee: sorted[sorted.length - 1],
            };
        });

        const filtered = mapped.filter((item) => {
            if (stateFilter && item.state !== stateFilter) return false;
            if (ownership && item.ownership_type !== ownership) return false;
            if (item.effective_fee > maxBudget) return false;
            return true;
        });

        if (sortBy === 'fee_asc') filtered.sort((a, b) => a.effective_fee - b.effective_fee);
        else if (sortBy === 'rating_desc') filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        else if (sortBy === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
        else filtered.sort((a, b) => Math.abs(maxBudget - a.effective_fee) - Math.abs(maxBudget - b.effective_fee));

        return {
            degree,
            mode,
            total_count: mapped.length,
            matching_count: filtered.length,
            matching_percent: Math.round((filtered.length / mapped.length) * 100),
            state_stats,
            results: filtered,
            _sample: true,
        };
    }, [atlasData, degree, mode, maxBudget, stateFilter, ownership, sortBy]);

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
                            {computed._sample && (
                                <span className="atlas-sample-note">Showing sample Indian benchmarks (connect backend API for full catalog)</span>
                            )}
                        </div>
                    </div>

                    {/* Filters Row */}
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
                            {['', 'Government', 'Private', 'Aided'].map((own) => (
                                <button
                                    key={own || 'all'}
                                    type="button"
                                    className={ownership === own ? 'active' : ''}
                                    onClick={() => setOwnership(own)}
                                >
                                    {own || 'All Ownership'}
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
                            <h3>No colleges match under ₹{maxBudget.toLocaleString('en-IN')}</h3>
                            <p>Try increasing your budget slider or clearing state/ownership filters.</p>
                            <button type="button" className="btn-primary" onClick={() => { setStateFilter(''); setOwnership(''); setMaxBudget(sliderMax); }}>
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="atlas-results-grid">
                            {computed.results.map((item) => {
                                const comparing = isSelected(item.id ?? item.slug);
                                return (
                                    <div key={item.id || item.slug} className="atlas-college-card">
                                        <div className="atlas-card-top">
                                            <span className="atlas-own-tag"><Building2 size={13} /> {item.ownership_type}</span>
                                            {item.rating && <span className="atlas-rating"><Star size={13} fill="currentColor" /> {item.rating}</span>}
                                        </div>
                                        <h3>{item.name}</h3>
                                        <p className="atlas-loc"><MapPin size={14} /> {item.city}, {item.state}</p>
                                        <p className="atlas-course">{item.course_name}</p>

                                        <div className="atlas-fee-box">
                                            <div>
                                                <span>{mode === 'total' ? 'Est. Total Fee' : 'Annual Fee'}</span>
                                                <strong>₹{Math.round(item.effective_fee).toLocaleString('en-IN')}</strong>
                                            </div>
                                            <div>
                                                <span>Annual Tuition</span>
                                                <small>₹{Math.round(item.annual_fee).toLocaleString('en-IN')}/yr</small>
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
