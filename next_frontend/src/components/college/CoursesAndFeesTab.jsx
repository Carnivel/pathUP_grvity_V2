"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { BookOpen, Users, FileCheck2 } from 'lucide-react';
import LoanEMICalculator from '../LoanEMICalculator';
import { formatFeeINR } from '../../lib/formatters';

export default function CoursesAndFeesTab({ courses, websiteUrl }) {
    const [openReqId, setOpenReqId] = useState(null);

    const validFees = (courses || [])
        .map((c) => Number(c.tuition_fee) * (Number(c.course_duration) || 4))
        .filter((v) => Number.isFinite(v) && v > 0);
    const defaultTotalFee = validFees.length > 0 ? Math.min(...validFees) : 400000;

    if (!courses || courses.length === 0) {
        return (
            <div className="fade-in" style={{ textAlign: 'center', padding: '4rem 2rem', background: '#f6f1e5', borderRadius: '12px', border: '1px dashed #d9cbb0' }}>
                <BookOpen size={48} color="#94A3B8" style={{ marginBottom: '1rem' }} />
                <p style={{ color: '#14291c', fontWeight: '700', fontSize: '1.2rem', margin: '0 0 8px 0' }}>No Course Data Available</p>
                <p style={{ color: '#64748B', fontSize: '0.95rem', margin: 0 }}>Detailed course and fee records have not been added for this institution yet.</p>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '800', margin: 0, color: '#14291c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Programs Offered <span style={{ background: '#d9cbb0', color: '#475569', padding: '2px 8px', borderRadius: '12px', fontSize: '0.85rem' }}>{courses.length}</span>
                </h2>
                <Link
                    href="/fee-atlas"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f6f1e5', border: '1px solid #d9cbb0', padding: '6px 12px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', color: '#14291c', textDecoration: 'none' }}
                >
                    Compare in Fee Atlas
                </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {courses.map((cc, index) => {
                    const degreeName = cc.course?.degree?.name || 'Program';
                    const specName = cc.course?.specialization?.name || '';
                    const streamName = cc.course?.specialization?.stream?.name || 'General';
                    const tuitionDisplay = formatFeeINR(cc.tuition_fee);
                    const hostelDisplay = formatFeeINR(cc.hostel_fee);
                    const rowId = cc.id || index;
                    const showReq = openReqId === rowId;

                    return (
                        <div key={rowId} className="compact-course-card" style={{
                            padding: '1.5rem',
                            background: '#ffffff',
                            borderRadius: '12px',
                            border: '1px solid #d9cbb0',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                            transition: 'all 0.2s ease',
                        }}>
                            <div className="course-card-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
                                <div style={{ flex: '1 1 300px' }}>
                                    <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                                        <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#14291c', background: '#e8dcc4', padding: '4px 10px', borderRadius: '6px', textTransform: 'uppercase' }}>
                                            {degreeName}
                                        </span>
                                        <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#64748B', border: '1px solid #d9cbb0', padding: '3px 10px', borderRadius: '6px' }}>
                                            {streamName}
                                        </span>
                                        {cc.entrance_exam_name && (
                                            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#1f3d2b', background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '3px 10px', borderRadius: '6px' }}>
                                                Exam: {cc.entrance_exam_name}
                                            </span>
                                        )}
                                    </div>

                                    <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#14291c', margin: '0 0 8px 0', lineHeight: '1.4' }}>
                                        {[degreeName, specName].filter(Boolean).join(' ')}
                                    </h3>

                                    <div style={{ display: 'flex', gap: '1.5rem', color: '#475569', fontSize: '0.9rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '500' }}>
                                            <BookOpen size={16} color="#94A3B8" /> {cc.course_duration ? `${cc.course_duration} Years` : 'Duration N/A'}
                                        </span>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '500' }}>
                                            <Users size={16} color="#94A3B8" /> {cc.seat_intake ? `${cc.seat_intake} Seats` : 'Intake N/A'}
                                        </span>
                                        {hostelDisplay && (
                                            <span style={{ fontWeight: '500' }}>Hostel: {hostelDisplay}/yr</span>
                                        )}
                                    </div>

                                    {cc.entrance_exam_requirements && (
                                        <div style={{ borderTop: '1px solid #e8dcc4', paddingTop: '0.75rem' }}>
                                            <button
                                                type="button"
                                                onClick={() => setOpenReqId(showReq ? null : rowId)}
                                                style={{ color: '#1f3d2b', background: 'transparent', border: 'none', padding: 0, fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                            >
                                                <FileCheck2 size={15} /> {showReq ? 'Hide Eligibility Details' : 'View Eligibility Criteria'}
                                            </button>
                                            {showReq && (
                                                <p style={{ margin: '8px 0 0 0', fontSize: '0.88rem', color: '#475569', lineHeight: '1.5' }}>
                                                    {cc.entrance_exam_requirements}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center', background: '#f6f1e5', padding: '1.25rem 1.5rem', borderRadius: '12px', minWidth: '190px' }}>
                                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748B', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Annual Tuition</p>
                                    <p style={{ margin: '4px 0 12px 0', fontSize: '1.45rem', fontWeight: '800', color: tuitionDisplay ? '#14291c' : '#64748B' }}>
                                        {tuitionDisplay || 'Fee not listed'}
                                    </p>
                                    {websiteUrl ? (
                                        <a
                                            href={websiteUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{ width: '100%', padding: '8px 12px', background: 'white', border: '1px solid #14291c', color: '#14291c', fontWeight: '700', borderRadius: '6px', fontSize: '0.88rem', textAlign: 'center', textDecoration: 'none' }}
                                        >
                                            Check Official Site
                                        </a>
                                    ) : (
                                        <Link
                                            href="/predictor"
                                            style={{ width: '100%', padding: '8px 12px', background: 'white', border: '1px solid #14291c', color: '#14291c', fontWeight: '700', borderRadius: '6px', fontSize: '0.88rem', textAlign: 'center', textDecoration: 'none' }}
                                        >
                                            Check Cutoff Odds
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <LoanEMICalculator defaultFee={defaultTotalFee} compact />

            <style jsx>{`
                .compact-course-card:hover { border-color: #d9cbb0 !important; box-shadow: 0 4px 12px rgba(0,0,0,0.05) !important; }
                @media (max-width: 768px) {
                    .course-card-inner { flex-direction: column; gap: 1rem !important; }
                    .course-card-inner > div:last-child { width: 100%; align-items: flex-start !important; text-align: left !important; padding: 1rem !important; }
                }
            `}</style>
        </div>
    );
}
