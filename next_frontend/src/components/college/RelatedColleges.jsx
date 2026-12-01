"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Star, MapPin, ArrowRight } from 'lucide-react';

export default function RelatedColleges({ currentCollege }) {
    const [related, setRelated] = useState([]);

    useEffect(() => {
        async function fetchRelated() {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL;
            if (!apiUrl || !currentCollege?.state) return;
            try {
                const response = await fetch(`${apiUrl}/colleges/?state=${encodeURIComponent(currentCollege.state)}&limit=8`);
                if (!response.ok) return;
                const data = await response.json();
                const colleges = data?.results || data || [];
                const filtered = colleges
                    .filter((c) => c.slug !== currentCollege.slug)
                    .slice(0, 4);
                setRelated(filtered);
            } catch (err) {
                console.error('Failed to fetch related colleges:', err);
            }
        }
        fetchRelated();
    }, [currentCollege]);

    if (related.length === 0) return null;

    return (
        <div style={{ marginTop: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#14291c', margin: 0 }}>
                    Similar Colleges in {currentCollege.state}
                </h2>
                <Link href="/colleges" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#1f3d2b', fontWeight: '700', fontSize: '0.9rem', textDecoration: 'none' }}>
                    View All <ArrowRight size={14} />
                </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                {related.map((col, i) => (
                    <Link key={i} href={`/colleges/${col.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <div style={{ 
                            background: 'white', 
                            borderRadius: '12px', 
                            border: '1px solid #d9cbb0', 
                            padding: '1.25rem', 
                            transition: 'all 0.2s ease',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                            cursor: 'pointer'
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.02)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '800', color: '#14291c', lineHeight: '1.3', flex: 1, paddingRight: '8px' }}>
                                    {col.name}
                                </h3>
                                {col.rating && (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#ECFDF5', color: '#059669', padding: '3px 8px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '800', flexShrink: 0 }}>
                                        <Star size={12} fill="#059669" /> {col.rating}
                                    </span>
                                )}
                            </div>
                            <p style={{ margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '4px', color: '#64748B', fontSize: '0.85rem' }}>
                                <MapPin size={14} /> {[col.city, col.state].filter(Boolean).join(', ')}
                            </p>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: '700', background: '#e8dcc4', color: '#475569', padding: '3px 8px', borderRadius: '4px' }}>
                                    {col.ownership_type || 'Private'}
                                </span>
                                {Number(col.course_count) > 0 && (
                                    <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748B' }}>
                                        {col.course_count} Courses
                                    </span>
                                )}
                                {Number(col.min_fee) > 0 && (
                                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#1f3d2b' }}>
                                        From ₹{Math.round(Number(col.min_fee)).toLocaleString('en-IN')}
                                    </span>
                                )}
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}
