"use client";
import React from 'react';
import { ExternalLink, Scale, Check } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { formatFeeINR, formatSalaryValue } from '../../lib/formatters';

export default function CollegeActionStrip({ college }) {
    const { isSelected, toggleCollege } = useCompare();
    const comparing = isSelected(college.id ?? college.slug);

    const fees = (college.courses || [])
        .map((c) => Number(c.tuition_fee))
        .filter((v) => Number.isFinite(v) && v > 0);
    const minFeeFormatted = fees.length > 0 ? formatFeeINR(Math.min(...fees)) : null;
    const highestPkgFormatted = formatSalaryValue(college.placements_summary?.highest_salary);

    return (
        <div className="action-strip" style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 4px 20px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '2rem',
            border: '1px solid #e8dcc4'
        }}>
            <div className="action-stats" style={{ display: 'flex', gap: '2rem', overflowX: 'auto', whiteSpace: 'nowrap', paddingBottom: '4px' }}>
                <div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748B', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Programs</p>
                    <h3 style={{ margin: '4px 0 0 0', fontSize: '1.4rem', color: '#14291c', fontWeight: '800' }}>{college.courses?.length || 0}</h3>
                </div>
                <div style={{ width: '1px', background: '#d9cbb0' }}></div>
                <div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748B', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Starting Annual Fee</p>
                    <h3 style={{ margin: '4px 0 0 0', fontSize: '1.4rem', color: minFeeFormatted ? '#10B981' : '#64748B', fontWeight: '800' }}>
                        {minFeeFormatted || 'Not listed'}
                    </h3>
                </div>
                <div className="hide-mobile" style={{ width: '1px', background: '#d9cbb0' }}></div>
                <div className="hide-mobile">
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748B', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Highest Package</p>
                    <h3 style={{ margin: '4px 0 0 0', fontSize: '1.4rem', color: highestPkgFormatted ? '#14291c' : '#64748B', fontWeight: '800' }}>
                        {highestPkgFormatted || 'Not verified'}
                    </h3>
                </div>
            </div>

            <div className="action-buttons" style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                    type="button"
                    onClick={() => toggleCollege(college)}
                    className="btn-secondary"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: comparing ? 'rgba(31, 61, 43, 0.08)' : 'white',
                        color: comparing ? 'var(--color-primary)' : '#14291c',
                        border: comparing ? '1px solid var(--color-primary)' : '1px solid #d9cbb0',
                        padding: '10px 16px',
                        fontSize: '0.95rem',
                        fontWeight: '700',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}
                >
                    {comparing ? <Check size={16} /> : <Scale size={16} />}
                    <span>{comparing ? 'In Compare' : 'Compare'}</span>
                </button>
                {college.website_url && (
                    <a
                        href={college.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 22px',
                            fontSize: '0.95rem',
                            fontWeight: '700',
                            borderRadius: '8px',
                            background: '#14291c',
                            color: 'white',
                            textDecoration: 'none',
                            transition: 'background 0.2s',
                            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)'
                        }}
                    >
                        Official Website <ExternalLink size={15} />
                    </a>
                )}
            </div>
            <style jsx>{`
                @media (max-width: 768px) {
                    .action-strip {
                        flex-direction: column;
                        align-items: stretch !important;
                        padding: 1rem !important;
                        gap: 1rem;
                    }
                    .action-stats {
                        justify-content: space-between;
                        gap: 1rem !important;
                    }
                    .action-buttons {
                        width: 100%;
                    }
                    .action-buttons button, .action-buttons a {
                        flex: 1;
                        justify-content: center;
                    }
                    .hide-mobile {
                        display: none !important;
                    }
                }
                .btn-secondary:hover { background: #f6f1e5 !important; border-color: #94A3B8 !important; }
                .btn-primary:hover { background: #1f3d2b !important; }
            `}</style>
        </div>
    );
}
