"use client";
import React from 'react';
import Link from 'next/link';
import { Calendar, CheckCircle, ExternalLink, Target } from 'lucide-react';

export default function AdmissionsTab({ college }) {
    const courses = Array.isArray(college.courses) ? college.courses : [];
    const exams = Array.from(
        new Set(courses.map((c) => c.entrance_exam_name).filter(Boolean))
    );
    const requirements = courses
        .filter((c) => c.entrance_exam_requirements)
        .map((c) => ({
            program: [c.course?.degree?.name, c.course?.specialization?.name].filter(Boolean).join(' '),
            text: c.entrance_exam_requirements,
        }));

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c' }}>
                Admissions &amp; Entrance Exams
            </h2>

            <p style={{ color: '#475569', lineHeight: '1.7', fontSize: '0.95rem', marginBottom: '2rem' }}>
                Verify exact application deadlines, counseling rounds, and seat-allotment rules directly on{' '}
                {college.website_url ? 'the official institutional portal' : `${college.name}'s official website`}{' '}
                or respective state/national counseling authorities.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ background: '#ffffff', border: '1px solid #d9cbb0', borderRadius: '12px', padding: '1.5rem' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#14291c', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle size={18} color="#10B981" /> Accepted Entrance Exams
                    </h3>
                    {exams.length > 0 ? (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            {exams.map((exam) => (
                                <span key={exam} style={{ padding: '6px 12px', background: '#f6f1e5', border: '1px solid #d9cbb0', borderRadius: '20px', fontSize: '0.88rem', fontWeight: '700', color: '#14291c' }}>
                                    {exam}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p style={{ margin: 0, color: '#64748B', fontSize: '0.9rem', lineHeight: 1.5 }}>
                            Entrance exam mappings are not verified for these courses yet. Check individual program rows or official admissions guidelines.
                        </p>
                    )}
                </div>

                <div style={{ background: '#f6f1e5', border: '1px solid #d9cbb0', borderRadius: '12px', padding: '1.5rem' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#14291c', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Calendar size={18} color="#1f3d2b" /> Schedule &amp; Deadlines
                    </h3>
                    <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem', lineHeight: 1.6 }}>
                        PathUp does not guess annual counseling dates. Always confirm current-year application windows from the official college notice board or counseling authority.
                    </p>
                </div>
            </div>

            {requirements.length > 0 && (
                <div style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: '800', marginBottom: '0.75rem', color: '#14291c' }}>
                        Recorded Eligibility Notes
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {requirements.map((item, i) => (
                            <div key={i} style={{ padding: '1rem 1.25rem', background: '#ffffff', border: '1px solid #d9cbb0', borderRadius: '8px' }}>
                                <strong style={{ display: 'block', color: '#14291c', fontSize: '0.95rem', marginBottom: '4px' }}>{item.program || 'Program'}</strong>
                                <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem', lineHeight: 1.5 }}>{item.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {college.website_url && (
                    <a
                        href={college.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px', background: '#14291c', color: 'white', borderRadius: '8px', fontSize: '0.95rem', fontWeight: '700', textDecoration: 'none' }}
                    >
                        Official Website <ExternalLink size={16} />
                    </a>
                )}
                <Link
                    href="/predictor"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px', background: 'white', color: '#14291c', border: '1px solid #d9cbb0', borderRadius: '8px', fontSize: '0.95rem', fontWeight: '700', textDecoration: 'none' }}
                >
                    <Target size={16} /> Check Cutoff Predictor
                </Link>
            </div>
        </div>
    );
}
