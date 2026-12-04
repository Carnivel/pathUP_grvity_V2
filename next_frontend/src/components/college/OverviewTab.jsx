"use client";
import React from 'react';
import Link from 'next/link';
import { Award } from 'lucide-react';
import CollegeVideoSection from './CollegeVideoSection';
import { CORE_V2_PREVIEW } from '../../lib/catalogMode';

export default function OverviewTab({ college }) {
    const accreditations = Array.isArray(college.accreditations) ? college.accreditations : [];
    const facilities = Array.isArray(college.facilities) ? college.facilities : [];
    const locationStr = [college.city, college.district, college.state].filter(Boolean).join(', ');

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c' }}>
                About {college.name}
            </h2>

            <p style={{ color: '#475569', lineHeight: '1.7', fontSize: '1rem', marginBottom: '2rem' }}>
                {college.description || (CORE_V2_PREVIEW ? 'Verified overview unavailable.' : (
                    `${college.name} is a ${college.ownership_type?.toLowerCase() || 'higher education'} institution` +
                    `${locationStr ? ` located in ${locationStr}` : ''}` +
                    `${college.established_year ? `, established in ${college.established_year}` : ''}` +
                    `${college.university?.name ? ` and affiliated to ${college.university.name}` : ''}.`
                ))}
            </p>

            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c', marginTop: '2rem' }}>
                College Highlights
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', background: '#f6f1e5', padding: '1.5rem', borderRadius: '12px', border: '1px solid #d9cbb0' }}>
                <div>
                    <p style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '4px', fontWeight: '700', textTransform: 'uppercase' }}>Established</p>
                    <p style={{ fontWeight: '800', color: '#14291c', fontSize: '1.1rem', margin: 0 }}>{college.established_year || 'Not listed'}</p>
                </div>
                <div>
                    <p style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '4px', fontWeight: '700', textTransform: 'uppercase' }}>Institution Type</p>
                    <p style={{ fontWeight: '800', color: '#14291c', fontSize: '1.1rem', margin: 0 }}>{college.ownership_type || 'Not listed'}</p>
                </div>
                <div>
                    <p style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '4px', fontWeight: '700', textTransform: 'uppercase' }}>Affiliating University</p>
                    <p style={{ fontWeight: '800', color: '#14291c', fontSize: '1.05rem', margin: 0 }}>
                        {college.university?.path ? <Link href={college.university.path}>{college.university.name}</Link>
                            : college.university?.name || (CORE_V2_PREVIEW ? 'Unverified or unavailable' : 'Independent / Not listed')}
                    </p>
                </div>
                <div>
                    <p style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '4px', fontWeight: '700', textTransform: 'uppercase' }}>AICTE ID</p>
                    <p style={{ fontWeight: '800', color: '#14291c', fontSize: '1.05rem', margin: 0 }}>{college.aicte_id || 'Not listed'}</p>
                </div>
            </div>

            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c', marginTop: '2rem' }}>
                Accreditations &amp; Approvals
            </h3>
            {accreditations.length > 0 ? (
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    {accreditations.map((acc, idx) => (
                        <div key={acc.id || idx} style={{ padding: '0.75rem 1.25rem', background: 'white', border: '1px solid #d9cbb0', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Award size={20} color="#10B981" />
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: '800', color: '#14291c', fontSize: '0.95rem' }}>{acc.body_name}</span>
                                <span style={{ color: '#64748B', fontSize: '0.8rem' }}>
                                    {acc.grade ? `Grade: ${acc.grade}` : 'Verified'}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p style={{ color: '#64748B', fontSize: '0.9rem', margin: 0, padding: '1rem', background: '#f6f1e5', borderRadius: '8px', border: '1px dashed #d9cbb0' }}>
                    Official accreditations (NAAC / NBA / NIRF) have not been verified for this profile yet.
                </p>
            )}

            {facilities.length > 0 && (
                <>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '0.75rem', color: '#14291c', marginTop: '2rem' }}>
                        Verified Campus Facilities
                    </h3>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {facilities.map((fac) => (
                            <span key={fac} style={{ padding: '6px 12px', background: '#f6f1e5', border: '1px solid #d9cbb0', borderRadius: '20px', fontSize: '0.85rem', fontWeight: '600', color: '#14291c' }}>
                                {fac}
                            </span>
                        ))}
                    </div>
                </>
            )}

            <CollegeVideoSection videos={college?.videos} />
        </div>
    );
}
