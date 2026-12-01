"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { Target, TrendingUp } from 'lucide-react';

export default function CutoffsTab({ college }) {
    const cutoffs = Array.isArray(college.cutoffs) ? college.cutoffs : [];
    const exams = Array.from(new Set(cutoffs.map((c) => c.entrance_exam_name).filter(Boolean)));
    const [selectedExam, setSelectedExam] = useState(exams[0] || '');

    const activeExam = exams.includes(selectedExam) ? selectedExam : (exams[0] || '');

    if (cutoffs.length === 0) {
        return (
            <div className="fade-in" style={{ textAlign: 'center', padding: '4rem 2rem', background: '#f6f1e5', borderRadius: '12px', border: '1px dashed #d9cbb0' }}>
                <Target size={44} color="#94A3B8" style={{ marginBottom: '1rem' }} />
                <h2 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#14291c', margin: '0 0 8px 0' }}>
                    Cutoff Ranks Not Uploaded Yet
                </h2>
                <p style={{ color: '#64748B', fontSize: '0.95rem', margin: '0 0 1.5rem 0', maxWidth: '500px', marginInline: 'auto', lineHeight: 1.6 }}>
                    Official round-wise opening and closing ranks for {college.name} have not been added yet.
                </p>
                <Link
                    href="/predictor"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#14291c', color: 'white', borderRadius: '8px', fontWeight: '700', fontSize: '0.9rem', textDecoration: 'none' }}
                >
                    <Target size={16} /> Open Cutoff Predictor
                </Link>
            </div>
        );
    }

    const filteredRows = activeExam
        ? cutoffs.filter((c) => c.entrance_exam_name === activeExam)
        : cutoffs;

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Target size={22} color="#2e5940" /> Official Entrance Exam Cutoffs
            </h2>

            <p style={{ color: '#475569', lineHeight: '1.7', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
                Historical closing ranks recorded for {college.name}. Cutoffs vary by category, gender pool, and seat quota.
            </p>

            {exams.length > 0 && (
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                    {exams.map((exam) => (
                        <button
                            key={exam}
                            type="button"
                            onClick={() => setSelectedExam(exam)}
                            style={{
                                padding: '8px 16px',
                                background: activeExam === exam ? '#14291c' : '#f6f1e5',
                                color: activeExam === exam ? 'white' : '#475569',
                                border: activeExam === exam ? '1px solid #14291c' : '1px solid #d9cbb0',
                                borderRadius: '30px',
                                fontWeight: '700',
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            {exam}
                        </button>
                    ))}
                </div>
            )}

            <div style={{ background: 'white', border: '1px solid #d9cbb0', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <div style={{ padding: '1.1rem 1.5rem', background: '#f6f1e5', borderBottom: '1px solid #d9cbb0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#14291c' }}>
                        {activeExam || 'Exam'} Cutoffs ({filteredRows.length})
                    </h3>
                    <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <TrendingUp size={14} /> Opening / Closing Rank
                    </span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: '#ffffff', borderBottom: '2px solid #e8dcc4' }}>
                                <th style={{ padding: '0.85rem 1rem', color: '#64748B', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase' }}>Course</th>
                                <th style={{ padding: '0.85rem 1rem', color: '#64748B', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase' }}>Year / Round</th>
                                <th style={{ padding: '0.85rem 1rem', color: '#64748B', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase' }}>Category / Quota</th>
                                <th style={{ padding: '0.85rem 1rem', color: '#64748B', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase' }}>Closing Rank</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRows.map((row) => (
                                <tr key={row.id} style={{ borderBottom: '1px solid #e8dcc4' }}>
                                    <td style={{ padding: '0.9rem 1rem', color: '#14291c', fontWeight: '600', fontSize: '0.92rem' }}>{row.course_name || 'Program'}</td>
                                    <td style={{ padding: '0.9rem 1rem', color: '#475569', fontSize: '0.9rem' }}>{row.year} · {row.round_name}</td>
                                    <td style={{ padding: '0.9rem 1rem', color: '#475569', fontSize: '0.88rem' }}>{row.category} · {row.quota} ({row.gender})</td>
                                    <td style={{ padding: '0.9rem 1rem', color: '#14291c', fontWeight: '800', fontSize: '0.95rem' }}>
                                        {row.opening_rank ? `${row.opening_rank.toLocaleString('en-IN')} – ` : ''}
                                        {row.closing_rank?.toLocaleString('en-IN')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
