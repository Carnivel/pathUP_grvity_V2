"use client";
import React from 'react';
import Link from 'next/link';
import { Award, ExternalLink, ArrowRight } from 'lucide-react';

export default function ScholarshipsTab({ college }) {
    const publicSchemes = [
        {
            name: 'National Scholarship Portal (NSP)',
            scope: 'Central & State Govt. Schemes',
            note: 'Covers Central Sector Scholarship, AICTE Pragati/Saksham, and minority/category post-matric scholarships.',
            color: '#1f3d2b',
        },
        {
            name: 'State Higher-Education Grants & Fee Concessions',
            scope: 'State Government Eligibility',
            note: 'Includes state-level e-Grantz / category tuition waivers and merit-cum-means grants based on income and reservation rules.',
            color: '#2e5940',
        },
    ];

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.5rem', color: '#14291c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={22} color="#F59E0B" /> Scholarships &amp; Financial Aid
            </h2>

            <div style={{ padding: '1rem 1.25rem', background: '#f6f1e5', border: '1px dashed #d9cbb0', borderRadius: '10px', marginBottom: '1.5rem' }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: '1.6' }}>
                    Institution-specific merit waivers for <strong style={{ color: '#14291c' }}>{college.name}</strong> are not tracked directly on this profile yet. Check the official college portal or apply via eligible government scholarship schemes below.
                </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.75rem' }}>
                {publicSchemes.map((s) => (
                    <div key={s.name} style={{ display: 'flex', gap: '1rem', padding: '1.25rem', background: '#ffffff', borderRadius: '10px', border: '1px solid #d9cbb0', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: s.color }}></div>
                        <div style={{ paddingLeft: '12px', flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#14291c' }}>{s.name}</h3>
                                <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: '#f6f1e5', color: '#14291c', border: '1px solid #d9cbb0' }}>{s.scope}</span>
                            </div>
                            <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748B', lineHeight: '1.5' }}>{s.note}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <a
                    href="https://scholarships.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 18px', background: '#14291c', color: 'white', borderRadius: '8px', fontWeight: '700', fontSize: '0.9rem', textDecoration: 'none' }}
                >
                    National Scholarship Portal <ExternalLink size={15} />
                </a>
                <Link
                    href="/scholarships"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 18px', background: 'white', color: '#14291c', border: '1px solid #d9cbb0', borderRadius: '8px', fontWeight: '700', fontSize: '0.9rem', textDecoration: 'none' }}
                >
                    Explore All Scholarships <ArrowRight size={15} />
                </Link>
            </div>
        </div>
    );
}
