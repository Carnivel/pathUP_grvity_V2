"use client";
import React from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';

export default function CampusLifeTab({ college }) {
    const facilities = Array.isArray(college.facilities) ? college.facilities : [];

    if (facilities.length === 0) {
        return (
            <div className="fade-in" style={{ textAlign: 'center', padding: '4rem 2rem', background: '#f6f1e5', borderRadius: '12px', border: '1px dashed #d9cbb0' }}>
                <Building2 size={44} color="#94A3B8" style={{ marginBottom: '1rem' }} />
                <h2 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#14291c', margin: '0 0 8px 0' }}>
                    Campus Facilities Not Verified Yet
                </h2>
                <p style={{ color: '#64748B', fontSize: '0.95rem', margin: 0, maxWidth: '480px', marginInline: 'auto', lineHeight: 1.6 }}>
                    Verified campus amenities (hostels, labs, library, transport) for {college.name} have not been added to this profile yet.
                </p>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c' }}>
                Verified Facilities &amp; Infrastructure
            </h2>

            <p style={{ color: '#475569', lineHeight: '1.7', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
                Facilities recorded on {college.name}&apos;s profile:
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                {facilities.map((facName) => (
                    <div key={facName} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.85rem',
                        padding: '1.1rem 1.25rem',
                        background: '#ffffff',
                        borderRadius: '12px',
                        border: '1px solid #d9cbb0',
                    }}>
                        <div style={{ padding: '8px', background: '#f6f1e5', color: '#14291c', borderRadius: '8px', border: '1px solid #d9cbb0', flexShrink: 0 }}>
                            <CheckCircle2 size={20} color="#10B981" />
                        </div>
                        <span style={{ fontWeight: '800', color: '#14291c', fontSize: '0.98rem' }}>{facName}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
