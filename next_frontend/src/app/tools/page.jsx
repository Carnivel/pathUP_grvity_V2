"use client";
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Calculator, ArrowRight, Layers, Target } from 'lucide-react';
import { STUDENT_TOOLS_CATALOG } from '../../lib/searchCatalog';
import PageTransition from '../../components/PageTransition';

export default function ToolsHubPage() {
    const [query, setQuery] = useState('');

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return STUDENT_TOOLS_CATALOG;
        return STUDENT_TOOLS_CATALOG.filter((t) =>
            `${t.title} ${t.subtitle} ${t.keywords}`.toLowerCase().includes(q)
        );
    }, [query]);

    return (
        <PageTransition>
            <div style={{ paddingBottom: '5rem' }}>
                <section style={{
                    background: 'linear-gradient(135deg, #f6f1e5 0%, #e8dcc4 100%)',
                    borderBottom: '1px solid var(--color-border)',
                    padding: '2.75rem 0 2.5rem'
                }}>
                    <div className="container">
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                            fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-primary)',
                            background: 'rgba(31, 61, 43,0.1)', padding: '0.3rem 0.8rem', borderRadius: '999px',
                            marginBottom: '0.75rem'
                        }}>
                            <Calculator size={14} /> Free India Student Utilities
                        </span>
                        <h1 className="text-gradient" style={{ fontSize: 'clamp(1.8rem, 3vw, 2.5rem)', marginBottom: '0.5rem' }}>
                            Student Calculators &amp; Planning Tools
                        </h1>
                        <p style={{ color: 'var(--color-text-secondary)', maxWidth: 660, marginBottom: '1.5rem' }}>
                            Instant, zero-login tools built for Indian college and entrance exam students — attendance 75% rules, university CGPA converters, rank estimators, loan EMI, and study planners.
                        </p>

                        <div style={{
                            display: 'flex', alignItems: 'center', gap: '0.65rem',
                            maxWidth: 520, background: '#fff', border: '1px solid var(--color-border)',
                            borderRadius: '999px', padding: '0.6rem 1.1rem', boxShadow: 'var(--shadow-sm)'
                        }}>
                            <Search size={18} color="var(--color-text-muted)" />
                            <input
                                type="text"
                                placeholder="Search tools (e.g. Attendance, CGPA, EMI, Rank)..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent' }}
                            />
                        </div>
                    </div>
                </section>

                <section className="container" style={{ paddingTop: '2.25rem' }}>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                        gap: '1.25rem',
                        marginBottom: '2.5rem'
                    }}>
                        {filtered.map((tool) => (
                            <Link
                                key={tool.id}
                                href={tool.href}
                                style={{
                                    background: '#fff', border: '1px solid var(--color-border)',
                                    borderRadius: '14px', padding: '1.35rem',
                                    display: 'flex', flexDirection: 'column', gap: '0.5rem',
                                    boxShadow: 'var(--shadow-sm)'
                                }}
                            >
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-secondary)', textTransform: 'uppercase' }}>
                                    {tool.meta}
                                </span>
                                <h2 style={{ fontSize: '1.1rem', margin: 0 }}>{tool.title}</h2>
                                <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', flex: 1 }}>
                                    {tool.subtitle}
                                </p>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                                    Launch Tool <ArrowRight size={14} />
                                </span>
                            </Link>
                        ))}
                    </div>

                    {/* Companion Tools Banner */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: '1.25rem'
                    }}>
                        <Link href="/predictor" style={{
                            background: 'linear-gradient(135deg, #e8dcc4, #fcf9f2)',
                            border: '1px solid var(--color-border)', borderRadius: '16px', padding: '1.5rem',
                            display: 'flex', flexDirection: 'column', gap: '0.5rem'
                        }}>
                            <Target size={24} color="var(--color-primary)" />
                            <h3>Cutoff &amp; Rank Predictor</h3>
                            <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
                                Predict Safe, Moderate &amp; Ambitious Indian colleges from your rank.
                            </p>
                        </Link>
                    </div>
                </section>
            </div>
        </PageTransition>
    );
}
