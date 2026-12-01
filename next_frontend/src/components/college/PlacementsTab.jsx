"use client";
import React, { useState } from 'react';
import { TrendingUp, Briefcase } from 'lucide-react';
import { formatSalaryValue } from '../../lib/formatters';

function isValidImageUrl(url) {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

export default function PlacementsTab({ college }) {
    const placements = Array.isArray(college.placements) ? college.placements : [];
    const summary = college.placements_summary || {};
    const highestFormatted = formatSalaryValue(summary.highest_salary ?? college.highest_salary);
    const avgFormatted = formatSalaryValue(summary.avg_salary ?? college.average_salary);
    const rawRate = summary.avg_placement_rate ?? college.placement_rate;
    const rateFormatted = rawRate != null ? `${rawRate}%` : null;
    const placementYear = summary.placement_year || college.placement_year || '';
    const rawImageUrl = (summary.placement_image_url || college.placement_image_url || '').trim();
    const validImageUrl = isValidImageUrl(rawImageUrl) ? rawImageUrl : '';
    const recruiters = Array.isArray(summary.recruiters) ? summary.recruiters : [];

    const [brokenUrl, setBrokenUrl] = useState('');
    const showPlacementImage = Boolean(validImageUrl && brokenUrl !== validImageUrl);

    const hasAnyData = Boolean(
        highestFormatted || avgFormatted || rateFormatted || placements.length > 0 || recruiters.length > 0 || showPlacementImage
    );

    if (!hasAnyData) {
        return (
            <div className="fade-in" style={{ textAlign: 'center', padding: '4rem 2rem', background: '#f6f1e5', borderRadius: '12px', border: '1px dashed #d9cbb0' }}>
                <Briefcase size={44} color="#94A3B8" style={{ marginBottom: '1rem' }} />
                <h2 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#14291c', margin: '0 0 8px 0' }}>
                    Placement Data Not Verified Yet
                </h2>
                <p style={{ color: '#64748B', fontSize: '0.95rem', margin: 0, maxWidth: '500px', marginInline: 'auto', lineHeight: 1.6 }}>
                    Verified salary packages and placement statistics for {college.name} have not been added yet. Use the sidebar correction tool to submit an official placement report.
                </p>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem', color: '#14291c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={22} color="#10B981" />
                <span>Placement Highlights{placementYear ? ` (${placementYear})` : ''}</span>
            </h2>

            {(highestFormatted || avgFormatted || rateFormatted) && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                    <div style={{ background: '#f6f1e5', border: '1px solid #d9cbb0', padding: '1.5rem', borderRadius: '12px' }}>
                        <p style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '8px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Highest Package</p>
                        <h3 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0, color: highestFormatted ? '#10B981' : '#64748B' }}>
                            {highestFormatted || 'Not listed'}
                        </h3>
                    </div>
                    <div style={{ background: '#f6f1e5', border: '1px solid #d9cbb0', padding: '1.5rem', borderRadius: '12px' }}>
                        <p style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '8px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Average Package</p>
                        <h3 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0, color: avgFormatted ? '#1f3d2b' : '#64748B' }}>
                            {avgFormatted || 'Not listed'}
                        </h3>
                    </div>
                    <div style={{ background: '#f6f1e5', border: '1px solid #d9cbb0', padding: '1.5rem', borderRadius: '12px' }}>
                        <p style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '8px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Placement Rate</p>
                        <h3 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0, color: rateFormatted ? '#2e5940' : '#64748B' }}>
                            {rateFormatted || 'Not listed'}
                        </h3>
                    </div>
                </div>
            )}

            {showPlacementImage && (
                <div style={{ marginBottom: '2rem', borderRadius: '12px', overflow: 'hidden', border: '1px solid #d9cbb0', background: '#ffffff' }}>
                    <img
                        key={validImageUrl}
                        src={validImageUrl}
                        alt={`${college.name} placement highlights`}
                        onError={() => setBrokenUrl(validImageUrl)}
                        style={{ display: 'block', width: '100%', maxHeight: '420px', objectFit: 'contain' }}
                    />
                </div>
            )}

            {placements.length > 0 && (
                <>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c' }}>
                        Program-Wise Placement Records
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
                        {placements.map((p) => (
                            <div key={p.id} style={{ padding: '1rem 1.25rem', background: 'white', border: '1px solid #d9cbb0', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                                <div>
                                    <strong style={{ color: '#14291c', fontSize: '0.98rem' }}>{p.course_name || 'Overall Program'}</strong>
                                    {p.placement_percentage != null && (
                                        <span style={{ display: 'block', fontSize: '0.85rem', color: '#475569', marginTop: '2px' }}>
                                            Placement Rate: {p.placement_percentage}%
                                        </span>
                                    )}
                                </div>
                                <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.9rem', fontWeight: '700', color: '#14291c' }}>
                                    {formatSalaryValue(p.average_salary) && <span>Avg: {formatSalaryValue(p.average_salary)}</span>}
                                    {formatSalaryValue(p.highest_salary) && <span style={{ color: '#10B981' }}>High: {formatSalaryValue(p.highest_salary)}</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {recruiters.length > 0 && (
                <>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1rem', color: '#14291c' }}>Reported Recruiters</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                        {recruiters.map((company) => (
                            <div key={company} style={{
                                padding: '1rem',
                                background: '#ffffff',
                                borderRadius: '10px',
                                border: '1px solid #d9cbb0',
                                fontSize: '0.9rem',
                                fontWeight: '700',
                                color: '#14291c',
                                textAlign: 'center',
                            }}>
                                {company}
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
