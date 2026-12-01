"use client";
import React, { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import ToolShell from '../../../components/ToolShell';

const FORMULAS = [
    { id: 'cbse', label: 'CBSE / General (CGPA × 9.5)', fn: (c) => c * 9.5, formulaText: 'CGPA × 9.5' },
    { id: 'vtu', label: 'VTU Karnataka ((CGPA - 0.75) × 10)', fn: (c) => (c - 0.75) * 10, formulaText: '(CGPA − 0.75) × 10' },
    { id: 'anna', label: 'Anna University (CGPA × 10)', fn: (c) => c * 10, formulaText: 'CGPA × 10' },
    { id: 'ktu', label: 'KTU Kerala ((CGPA × 10) - 3.75)', fn: (c) => c * 10 - 3.75, formulaText: '(CGPA × 10) − 3.75' },
    { id: 'mumbai', label: 'Mumbai University (7.1 × CGPA + 11)', fn: (c) => 7.1 * c + 11, formulaText: '(7.1 × CGPA) + 11' },
    { id: 'aktu', label: 'AKTU / GTU ((CGPA - 0.5) × 10)', fn: (c) => (c - 0.5) * 10, formulaText: '(CGPA − 0.5) × 10' },
    { id: 'du', label: 'Delhi University (CGPA × 9.5 / 10)', fn: (c) => c * 9.5, formulaText: 'CGPA × 9.5 (pre-2023) / × 10 (NEP)' },
];

export default function CgpaCalculatorPage() {
    const [cgpa, setCgpa] = useState(8.5);
    const [formulaId, setFormulaId] = useState('cbse');

    const selected = FORMULAS.find((f) => f.id === formulaId) || FORMULAS[0];

    const percentage = useMemo(() => {
        const val = Math.min(10, Math.max(0, Number(cgpa) || 0));
        return Math.min(100, Math.max(0, Number(selected.fn(val).toFixed(2))));
    }, [cgpa, selected]);

    return (
        <ToolShell
            title="CGPA to Percentage Calculator"
            subtitle="Convert your 10-point CGPA or SGPA to percentage using official Indian university and board conversion rules."
            badge="Indian University Formulas"
            currentPath="/tools/cgpa-to-percentage-calculator"
            mathSteps={[
                `Selected Rule: ${selected.label}`,
                `Formula: ${selected.formulaText}`,
                `Calculated Percentage for ${cgpa} CGPA = ${percentage}%`,
            ]}
            faqs={[
                {
                    q: 'Why do different Indian universities use different formulas?',
                    a: 'Each university academic council (VTU, KTU, Mumbai University, AKTU, CBSE) defines its own official grade-point-to-percentage conversion formula on transcripts.',
                },
                {
                    q: 'What should I use if my university does not specify a formula?',
                    a: 'AICTE and CBSE commonly use CGPA × 9.5 or CGPA × 10 depending on your grading scheme. Always verify against the back of your official marksheet.',
                },
            ]}
        >
            <div className="tool-card-surface">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div>
                        <label htmlFor="cgpa-input" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Enter CGPA (0 – 10)
                        </label>
                        <input
                            id="cgpa-input"
                            type="number"
                            min={0}
                            max={10}
                            step={0.01}
                            value={cgpa}
                            onChange={(e) => setCgpa(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        />
                    </div>

                    <div>
                        <label htmlFor="cgpa-uni" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Board / University Formula
                        </label>
                        <select
                            id="cgpa-uni"
                            value={formulaId}
                            onChange={(e) => setFormulaId(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        >
                            {FORMULAS.map((f) => (
                                <option key={f.id} value={f.id}>{f.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div style={{
                    padding: '1.5rem',
                    borderRadius: '14px',
                    background: 'rgba(31, 61, 43, 0.06)',
                    border: '1px solid rgba(31, 61, 43, 0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem'
                }}>
                    <div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                            Equivalent Percentage
                        </span>
                        <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
                            Formula applied: {selected.formulaText}
                        </p>
                    </div>
                    <strong style={{ fontSize: '2.1rem', color: 'var(--color-primary)' }}>{percentage}%</strong>
                </div>

                <button
                    type="button"
                    onClick={() => { setCgpa(8.5); setFormulaId('cbse'); }}
                    style={{
                        marginTop: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                        fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-text-secondary)'
                    }}
                >
                    <RotateCcw size={14} /> Reset Example
                </button>
            </div>
        </ToolShell>
    );
}
