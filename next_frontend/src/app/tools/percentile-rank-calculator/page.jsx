"use client";
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import ToolShell from '../../../components/ToolShell';

const EXAM_POOLS = [
    { id: 'jee-main', label: 'JEE Main (~14.5 Lakh Candidates)', candidates: 1450000 },
    { id: 'neet-ug', label: 'NEET UG (~23 Lakh Candidates)', candidates: 2300000 },
    { id: 'cat', label: 'CAT (~3.3 Lakh Candidates)', candidates: 330000 },
    { id: 'cuet-ug', label: 'CUET UG (~13.5 Lakh Candidates)', candidates: 1350000 },
];

export default function PercentileRankPage() {
    const [examId, setExamId] = useState('jee-main');
    const [percentile, setPercentile] = useState(98.5);

    const pool = EXAM_POOLS.find((p) => p.id === examId) || EXAM_POOLS[0];

    const estimatedRank = useMemo(() => {
        const p = Math.min(100, Math.max(0, Number(percentile) || 0));
        return Math.max(1, Math.round(((100 - p) / 100) * pool.candidates));
    }, [percentile, pool]);

    return (
        <ToolShell
            title="Percentile to Rank Estimator"
            subtitle="Estimate your expected All-India Rank (AIR) from your JEE Main, NEET UG, CAT, or CUET percentile."
            badge="Exam Rank Estimator"
            currentPath="/tools/percentile-rank-calculator"
            mathSteps={[
                `Candidate Pool (${pool.label}): ${pool.candidates.toLocaleString('en-IN')}`,
                `Formula: ((100 − Percentile) / 100) × Total Candidates`,
                `Estimated AIR = ((100 − ${percentile}) / 100) × ${pool.candidates.toLocaleString('en-IN')} ≈ #${estimatedRank.toLocaleString('en-IN')}`,
            ]}
            faqs={[
                {
                    q: 'How accurate is percentile-to-rank estimation?',
                    a: 'Actual AIR depends on tie-breaking rules and exact unique candidates appearing across shifts, but this standard formula gives a reliable range for college shortlisting.',
                },
            ]}
        >
            <div className="tool-card-surface">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div>
                        <label htmlFor="pr-exam" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Entrance Exam
                        </label>
                        <select
                            id="pr-exam"
                            value={examId}
                            onChange={(e) => setExamId(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        >
                            {EXAM_POOLS.map((ep) => (
                                <option key={ep.id} value={ep.id}>{ep.label}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="pr-pct" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Your Percentile (0 – 100)
                        </label>
                        <input
                            id="pr-pct"
                            type="number"
                            min={0}
                            max={100}
                            step={0.01}
                            value={percentile}
                            onChange={(e) => setPercentile(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        />
                    </div>
                </div>

                <div style={{
                    padding: '1.5rem',
                    borderRadius: '14px',
                    background: 'rgba(46, 89, 64, 0.08)',
                    border: '1px solid rgba(46, 89, 64, 0.25)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem'
                }}>
                    <div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                            Estimated All-India Rank
                        </span>
                        <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                            #{estimatedRank.toLocaleString('en-IN')}
                        </div>
                    </div>
                    <Link
                        href="/predictor"
                        className="btn-primary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                        Check Colleges for This Rank <ArrowRight size={15} />
                    </Link>
                </div>
            </div>
        </ToolShell>
    );
}
