"use client";
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
    Target, MapPin, Building2, Check, Scale, ArrowRight, Loader2, ShieldCheck, AlertTriangle, TrendingUp
} from 'lucide-react';
import { getCutoffPrediction } from '../../lib/api';
import { useCompare } from '../../context/CompareContext';
import { states } from '../../data/collegesData';
import PageTransition from '../../components/PageTransition';
import './Predictor.css';

const EXAMS = [
    { slug: 'jee-main', label: 'JEE Main (NITs / IIITs / GFTIs)' },
    { slug: 'jee-advanced', label: 'JEE Advanced (IITs)' },
    { slug: 'keam', label: 'KEAM (Kerala Engineering)' },
    { slug: 'kcet', label: 'KCET (Karnataka)' },
    { slug: 'neet-ug', label: 'NEET UG (Medical / MBBS)' },
];

const CATEGORIES = ['OPEN', 'EWS', 'OBC-NCL', 'SC', 'ST', 'OPEN-PwD', 'EWS-PwD', 'OBC-NCL-PwD'];

const SAMPLE_CUTOFFS = [
    { college_id: 201, college_name: 'NIT Trichy', college_slug: 'nit-trichy', city: 'Tiruchirappalli', state: 'Tamil Nadu', ownership_type: 'Government', rating: 4.8, course_name: 'B.Tech Mechanical Engineering', tuition_fee: 125000, seat_intake: 120, exam: 'JEE Main', quota: 'AI', best_closing_rank: 9800, worst_closing_rank: 13200, latest_year: 2025, latest_closing_rank: 11400 },
    { college_id: 202, college_name: 'NIT Calicut', college_slug: 'nit-calicut', city: 'Kozhikode', state: 'Kerala', ownership_type: 'Government', rating: 4.7, course_name: 'B.Tech Electronics & Communication', tuition_fee: 125000, seat_intake: 140, exam: 'JEE Main', quota: 'HS', best_closing_rank: 11200, worst_closing_rank: 15100, latest_year: 2025, latest_closing_rank: 13800 },
    { college_id: 203, college_name: 'IIIT Kottayam', college_slug: 'iiit-kottayam', city: 'Kottayam', state: 'Kerala', ownership_type: 'Government', rating: 4.4, course_name: 'B.Tech Computer Science', tuition_fee: 215000, seat_intake: 120, exam: 'JEE Main', quota: 'AI', best_closing_rank: 26000, worst_closing_rank: 34500, latest_year: 2025, latest_closing_rank: 31200 },
    { college_id: 204, college_name: 'NIT Surathkal', college_slug: 'nit-surathkal', city: 'Mangalore', state: 'Karnataka', ownership_type: 'Government', rating: 4.8, course_name: 'B.Tech Civil Engineering', tuition_fee: 125000, seat_intake: 95, exam: 'JEE Main', quota: 'AI', best_closing_rank: 18400, worst_closing_rank: 24000, latest_year: 2025, latest_closing_rank: 21500 },
    { college_id: 205, college_name: 'College of Engineering Trivandrum (CET)', college_slug: 'cet-trivandrum', city: 'Thiruvananthapuram', state: 'Kerala', ownership_type: 'Government', rating: 4.6, course_name: 'B.Tech Computer Science', tuition_fee: 38000, seat_intake: 120, exam: 'KEAM', quota: 'HS', best_closing_rank: 850, worst_closing_rank: 1250, latest_year: 2025, latest_closing_rank: 1050 },
    { college_id: 206, college_name: 'RV College of Engineering', college_slug: 'rvce-bangalore', city: 'Bangalore', state: 'Karnataka', ownership_type: 'Private', rating: 4.5, course_name: 'B.Tech Computer Science', tuition_fee: 260000, seat_intake: 180, exam: 'KCET', quota: 'HS', best_closing_rank: 450, worst_closing_rank: 780, latest_year: 2025, latest_closing_rank: 620 },
];

export default function PredictorPage() {
    const { isSelected, toggleCollege } = useCompare();

    const [exam, setExam] = useState('jee-main');
    const [rank, setRank] = useState('12000');
    const [category, setCategory] = useState('OPEN');
    const [gender, setGender] = useState('Gender-Neutral');
    const [homeState, setHomeState] = useState('');
    const [ownership, setOwnership] = useState('');
    const [bandFilter, setBandFilter] = useState('All');

    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const runPrediction = async (e) => {
        if (e) e.preventDefault();
        const numericRank = parseInt(rank, 10);
        if (!numericRank || numericRank < 1) return;

        setSubmitted(true);
        setIsLoading(true);
        const params = new URLSearchParams({
            exam,
            rank: String(numericRank),
            category,
            gender,
        });
        if (homeState && homeState !== 'All States') params.set('home_state', homeState);
        if (ownership) params.set('ownership_type', ownership);

        try {
            const res = await getCutoffPrediction(params.toString());
            if (res && !res._offline && !res._error && Array.isArray(res.results) && res.results.length > 0) {
                setData({ ...res, _sample: false });
            } else {
                setData(null);
            }
        } catch {
            setData(null);
        } finally {
            setIsLoading(false);
        }
    };

    const computed = useMemo(() => {
        if (data) return data;
        if (!submitted) return null;

        const r = Math.max(1, parseInt(rank, 10) || 12000);
        const selectedExamLabel = EXAMS.find((x) => x.slug === exam)?.label.split(' ')[0] || 'JEE';
        const pool = SAMPLE_CUTOFFS.filter((c) => {
            if (ownership && c.ownership_type !== ownership) return false;
            if (c.quota === 'HS' && homeState && homeState !== 'All States' && c.state !== homeState) return false;
            return c.exam.toLowerCase().includes(selectedExamLabel.toLowerCase()) || exam === 'jee-main';
        });

        const results = [];
        const counts = { safe: 0, moderate: 0, ambitious: 0 };
        for (const item of pool) {
            let band = null;
            if (r <= item.best_closing_rank) {
                band = 'Safe';
                counts.safe += 1;
            } else if (r <= item.worst_closing_rank) {
                band = 'Moderate';
                counts.moderate += 1;
            } else if (r <= Math.round(item.worst_closing_rank * 1.15)) {
                band = 'Ambitious';
                counts.ambitious += 1;
            }
            if (band) results.push({ ...item, band });
        }

        return {
            rank: r,
            counts: { ...counts, total: results.length },
            results,
            _sample: true,
        };
    }, [data, submitted, rank, exam, ownership, homeState]);

    const visibleResults = useMemo(() => {
        if (!computed?.results) return [];
        if (bandFilter === 'All') return computed.results;
        return computed.results.filter((r) => r.band === bandFilter);
    }, [computed, bandFilter]);

    return (
        <PageTransition>
            <div className="predictor-page">
                <section className="predictor-hero">
                    <div className="container">
                        <span className="pred-badge"><Target size={15} /> 100% Ungated &amp; Free</span>
                        <h1 className="text-gradient">Indian College Cutoff &amp; Rank Predictor</h1>
                        <p>
                            Enter your category rank, gender, and home state to get Safe, Moderate, and Ambitious college bands instantly — no sign-up required.
                        </p>

                        <form className="predictor-form-card" onSubmit={runPrediction}>
                            <div className="pred-form-grid">
                                <div className="pred-field">
                                    <label htmlFor="pred-exam">Entrance Exam</label>
                                    <select id="pred-exam" value={exam} onChange={(e) => setExam(e.target.value)}>
                                        {EXAMS.map((ex) => (
                                            <option key={ex.slug} value={ex.slug}>{ex.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="pred-field">
                                    <label htmlFor="pred-rank">Category Rank</label>
                                    <input
                                        id="pred-rank"
                                        type="number"
                                        min={1}
                                        required
                                        value={rank}
                                        onChange={(e) => setRank(e.target.value)}
                                        placeholder="e.g. 12000"
                                    />
                                </div>

                                <div className="pred-field">
                                    <label htmlFor="pred-cat">Category</label>
                                    <select id="pred-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                                        {CATEGORIES.map((cat) => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="pred-field">
                                    <label htmlFor="pred-gender">Seat Pool / Gender</label>
                                    <select id="pred-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                                        <option value="Gender-Neutral">Gender-Neutral</option>
                                        <option value="Female-only">Female-only</option>
                                    </select>
                                </div>

                                <div className="pred-field">
                                    <label htmlFor="pred-state">Home State (Optional)</label>
                                    <select id="pred-state" value={homeState} onChange={(e) => setHomeState(e.target.value)}>
                                        <option value="">Any / All India</option>
                                        {states.filter((s) => s !== 'All States').map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="pred-field">
                                    <label htmlFor="pred-own">Institute Ownership</label>
                                    <select id="pred-own" value={ownership} onChange={(e) => setOwnership(e.target.value)}>
                                        <option value="">All Types</option>
                                        <option value="Government">Government</option>
                                        <option value="Private">Private</option>
                                        <option value="Aided">Aided</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pred-form-footer">
                                <span className="pred-method-note">
                                    <strong>Banding Method:</strong> Safe ≤ 3-yr lowest closing rank · Moderate = within 3-yr range · Ambitious ≤ +15%
                                </span>
                                <button type="submit" className="pred-submit-btn" disabled={isLoading}>
                                    {isLoading ? <Loader2 size={17} className="animate-spin" /> : <Target size={17} />}
                                    <span>Predict My Colleges</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </section>

                <section className="container pred-results-section">
                    {!submitted ? (
                        <div className="pred-guide-grid">
                            <div className="pred-guide-card">
                                <ShieldCheck size={24} color="#059669" />
                                <h3>Safe Matches</h3>
                                <p>Your rank is better than or equal to the toughest closing rank of the last 3 counselling years.</p>
                            </div>
                            <div className="pred-guide-card">
                                <TrendingUp size={24} color="var(--color-primary)" />
                                <h3>Moderate Matches</h3>
                                <p>Your rank sits inside the historical 3-year closing rank swing depending on seat movement.</p>
                            </div>
                            <div className="pred-guide-card">
                                <AlertTriangle size={24} color="#D97706" />
                                <h3>Ambitious Matches</h3>
                                <p>Within 15% above the loosest closing rank — worth listing at the top of your choice filling.</p>
                            </div>
                        </div>
                    ) : isLoading ? (
                        <div className="pred-loading">
                            <Loader2 size={32} className="animate-spin" color="var(--color-primary)" />
                            <span>Analyzing historical cutoffs...</span>
                        </div>
                    ) : computed && (
                        <>
                            <div className="pred-summary-bar">
                                <div className="pred-band-tabs">
                                    {[
                                        { id: 'All', label: `All (${computed.counts.total})` },
                                        { id: 'Safe', label: `Safe (${computed.counts.safe})` },
                                        { id: 'Moderate', label: `Moderate (${computed.counts.moderate})` },
                                        { id: 'Ambitious', label: `Ambitious (${computed.counts.ambitious})` },
                                    ].map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            className={`pred-band-tab ${bandFilter === t.id ? 'active' : ''}`}
                                            onClick={() => setBandFilter(t.id)}
                                        >
                                            {t.label}
                                        </button>
                                    ))}
                                </div>
                                {computed._sample && (
                                    <span className="pred-sample-tag">Sample reference cutoffs (add ExamCutoff records in Django Admin for live data)</span>
                                )}
                            </div>

                            {visibleResults.length === 0 ? (
                                <div className="pred-empty">
                                    <h3>No matches found for Rank {computed.rank.toLocaleString('en-IN')}</h3>
                                    <p>Try widening your Home State / Ownership filter or testing a different exam.</p>
                                </div>
                            ) : (
                                <div className="pred-results-grid">
                                    {visibleResults.map((item, idx) => {
                                        const colObj = {
                                            id: item.college_id,
                                            name: item.college_name,
                                            slug: item.college_slug,
                                            city: item.city,
                                            state: item.state,
                                            ownership_type: item.ownership_type,
                                            rating: item.rating,
                                        };
                                        const comparing = isSelected(colObj.id ?? colObj.slug);
                                        return (
                                            <div key={`${item.college_slug}-${idx}`} className="pred-result-card">
                                                <div className="pred-card-top">
                                                    <span className={`pred-chance-pill ${item.band.toLowerCase()}`}>{item.band}</span>
                                                    <span className="pred-quota-tag">{item.quota} Quota · {item.latest_year}</span>
                                                </div>
                                                <h3>{item.college_name}</h3>
                                                <p className="pred-course-name">{item.course_name}</p>
                                                <div className="pred-meta-row">
                                                    <span><MapPin size={14} /> {item.city}, {item.state}</span>
                                                    <span><Building2 size={14} /> {item.ownership_type}</span>
                                                </div>

                                                <div className="pred-rank-box">
                                                    <div>
                                                        <span>Closing Rank ({item.latest_year})</span>
                                                        <strong>#{item.latest_closing_rank.toLocaleString('en-IN')}</strong>
                                                    </div>
                                                    <div>
                                                        <span>3-Yr Range</span>
                                                        <small>#{item.best_closing_rank.toLocaleString('en-IN')} – #{item.worst_closing_rank.toLocaleString('en-IN')}</small>
                                                    </div>
                                                </div>

                                                <div className="pred-card-actions">
                                                    <button
                                                        type="button"
                                                        className={`pred-cmp-btn ${comparing ? 'active' : ''}`}
                                                        onClick={() => toggleCollege(colObj)}
                                                    >
                                                        {comparing ? <Check size={14} /> : <Scale size={14} />}
                                                        <span>{comparing ? 'Comparing' : 'Compare'}</span>
                                                    </button>
                                                    <Link href={`/colleges/${item.college_slug}`} className="pred-view-link">
                                                        View College <ArrowRight size={14} />
                                                    </Link>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </PageTransition>
    );
}
