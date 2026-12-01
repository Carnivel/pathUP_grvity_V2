"use client";
import React, { useState, useMemo } from 'react';
import { CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';
import ToolShell from '../../../components/ToolShell';

export default function AttendanceCalculatorPage() {
    const [attended, setAttended] = useState(54);
    const [total, setTotal] = useState(80);
    const [targetPct, setTargetPct] = useState(75);

    const calc = useMemo(() => {
        const a = Math.max(0, Number(attended) || 0);
        const t = Math.max(1, Number(total) || 1);
        const safeAttended = Math.min(a, t);
        const target = Math.min(99, Math.max(1, Number(targetPct) || 75)) / 100;

        const currentPct = (safeAttended / t) * 100;
        const meetsTarget = currentPct >= target * 100;

        let classesNeeded = 0;
        let canSkip = 0;
        if (!meetsTarget) {
            // (a + x) / (t + x) >= target => x >= (target*t - a) / (1 - target)
            classesNeeded = Math.ceil((target * t - safeAttended) / (1 - target));
        } else {
            // a / (t + y) >= target => y <= (a / target) - t
            canSkip = Math.max(0, Math.floor(safeAttended / target - t));
        }

        return {
            currentPct: Number(currentPct.toFixed(2)),
            meetsTarget,
            classesNeeded,
            canSkip,
            safeAttended,
            t,
        };
    }, [attended, total, targetPct]);

    return (
        <ToolShell
            title="Attendance 75% Calculator"
            subtitle="Instantly check your college attendance percentage and find out how many classes you must attend—or can safely miss."
            badge="75% Eligibility Checker"
            currentPath="/tools/attendance-percentage-calculator"
            mathSteps={[
                `Current Percentage = (${calc.safeAttended} / ${calc.t}) × 100 = ${calc.currentPct}%`,
                `Target Requirement = ${targetPct}%`,
                calc.meetsTarget
                    ? `Safe Bunks Formula: floor(${calc.safeAttended} / ${(targetPct / 100).toFixed(2)} - ${calc.t}) = ${calc.canSkip} classes.`
                    : `Recovery Formula: ceil((${(targetPct / 100).toFixed(2)} × ${calc.t} - ${calc.safeAttended}) / ${(1 - targetPct / 100).toFixed(2)}) = ${calc.classesNeeded} consecutive classes.`,
            ]}
            faqs={[
                {
                    q: 'What is the standard attendance rule in Indian universities?',
                    a: 'Most Indian universities (AICTE, VTU, KTU, Anna, DU, Mumbai, AKTU) require at least 75% attendance per semester to sit for end-semester exams, with 65%–74% occasionally condoned on medical grounds.',
                },
                {
                    q: 'Can I change the 75% target to 80% or 85%?',
                    a: 'Yes—use the Target Percentage selector below to test 75%, 80%, or 85% eligibility rules.',
                },
            ]}
        >
            <div className="tool-card-surface">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div>
                        <label htmlFor="att-attended" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Classes Attended
                        </label>
                        <input
                            id="att-attended"
                            type="number"
                            min={0}
                            value={attended}
                            onChange={(e) => setAttended(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        />
                    </div>
                    <div>
                        <label htmlFor="att-total" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Total Classes Held
                        </label>
                        <input
                            id="att-total"
                            type="number"
                            min={1}
                            value={total}
                            onChange={(e) => setTotal(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        />
                    </div>
                    <div>
                        <label htmlFor="att-target" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Required %
                        </label>
                        <select
                            id="att-target"
                            value={targetPct}
                            onChange={(e) => setTargetPct(Number(e.target.value))}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        >
                            <option value={75}>75% (Standard)</option>
                            <option value={80}>80%</option>
                            <option value={85}>85%</option>
                        </select>
                    </div>
                </div>

                <div style={{
                    padding: '1.35rem',
                    borderRadius: '14px',
                    background: calc.meetsTarget ? '#ECFDF5' : '#FFF1F2',
                    border: `1px solid ${calc.meetsTarget ? '#A7F3D0' : '#FECDD3'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
                            fontWeight: 700, color: calc.meetsTarget ? '#047857' : '#BE123C'
                        }}>
                            {calc.meetsTarget ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                            {calc.meetsTarget ? `Eligible (Above ${targetPct}%)` : `Shortage Alert (Below ${targetPct}%)`}
                        </span>
                        <strong style={{ fontSize: '1.75rem', color: calc.meetsTarget ? '#047857' : '#BE123C' }}>
                            {calc.currentPct}%
                        </strong>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.96rem', color: 'var(--color-text-primary)', fontWeight: 500 }}>
                        {calc.meetsTarget
                            ? `You can safely miss up to ${calc.canSkip} upcoming class${calc.canSkip === 1 ? '' : 'es'} and still stay at or above ${targetPct}%.`
                            : `You need to attend ${calc.classesNeeded} consecutive class${calc.classesNeeded === 1 ? '' : 'es'} without missing any to reach ${targetPct}%.`}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => { setAttended(54); setTotal(80); setTargetPct(75); }}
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
