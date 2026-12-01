"use client";
import React, { useState, useMemo } from 'react';
import { Calculator, IndianRupee } from 'lucide-react';

export function calculateLoanEMI({ principal, annualRate, years }) {
    const p = Math.max(0, Number(principal) || 0);
    const r = (Number(annualRate) || 0) / 12 / 100;
    const n = Math.max(1, (Number(years) || 1) * 12);

    if (p === 0) {
        return { emi: 0, totalPayable: 0, totalInterest: 0, months: n };
    }
    if (r === 0) {
        const emi = p / n;
        return {
            emi: Math.round(emi),
            totalPayable: Math.round(p),
            totalInterest: 0,
            months: n,
        };
    }

    const factor = Math.pow(1 + r, n);
    const emi = (p * r * factor) / (factor - 1);
    const totalPayable = emi * n;
    const totalInterest = totalPayable - p;

    return {
        emi: Math.round(emi),
        totalPayable: Math.round(totalPayable),
        totalInterest: Math.round(totalInterest),
        months: n,
    };
}

export default function LoanEMICalculator({ defaultFee = 400000, compact = false }) {
    const [courseFee, setCourseFee] = useState(defaultFee);
    const [downPaymentPct, setDownPaymentPct] = useState(15);
    const [tenureYears, setTenureYears] = useState(7);
    const [interestRate, setInterestRate] = useState(9.5);

    const loanAmount = useMemo(
        () => Math.max(0, Math.round(courseFee * (1 - downPaymentPct / 100))),
        [courseFee, downPaymentPct]
    );

    const result = useMemo(
        () => calculateLoanEMI({ principal: loanAmount, annualRate: interestRate, years: tenureYears }),
        [loanAmount, interestRate, tenureYears]
    );

    return (
        <div
            style={{
                background: '#FFFFFF',
                border: '1px solid var(--color-border)',
                borderRadius: '14px',
                padding: compact ? '1.25rem' : '1.75rem',
                marginTop: compact ? '1.5rem' : 0,
                boxShadow: 'var(--shadow-sm)',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                <div style={{
                    width: 36, height: 36, borderRadius: '10px',
                    background: 'rgba(31, 61, 43, 0.1)', color: 'var(--color-primary)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <Calculator size={18} />
                </div>
                <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--color-text-primary)' }}>
                        Education Loan EMI Estimator
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                        Adjust fee, down payment, tenure, and interest rate for instant estimates.
                    </p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                    <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                        <span>Total Program Fee</span>
                        <span>₹{Number(courseFee).toLocaleString('en-IN')}</span>
                    </label>
                    <input
                        type="range"
                        min={50000}
                        max={3000000}
                        step={25000}
                        value={courseFee}
                        onChange={(e) => setCourseFee(Number(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--color-primary)' }}
                    />
                </div>

                <div>
                    <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                        <span>Down Payment</span>
                        <span>{downPaymentPct}%</span>
                    </label>
                    <input
                        type="range"
                        min={0}
                        max={80}
                        step={5}
                        value={downPaymentPct}
                        onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--color-primary)' }}
                    />
                </div>

                <div>
                    <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                        <span>Loan Tenure</span>
                        <span>{tenureYears} Years</span>
                    </label>
                    <input
                        type="range"
                        min={1}
                        max={15}
                        step={1}
                        value={tenureYears}
                        onChange={(e) => setTenureYears(Number(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--color-primary)' }}
                    />
                </div>

                <div>
                    <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                        <span>Interest Rate (p.a.)</span>
                        <span>{interestRate}%</span>
                    </label>
                    <input
                        type="range"
                        min={6}
                        max={16}
                        step={0.25}
                        value={interestRate}
                        onChange={(e) => setInterestRate(Number(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--color-primary)' }}
                    />
                </div>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '0.85rem',
                background: 'var(--color-bg)',
                padding: '1rem',
                borderRadius: '12px',
                border: '1px solid var(--color-border)'
            }}>
                <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                        Monthly EMI
                    </span>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                        <IndianRupee size={16} />{result.emi.toLocaleString('en-IN')}
                    </div>
                </div>
                <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                        Loan Amount
                    </span>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                        ₹{loanAmount.toLocaleString('en-IN')}
                    </div>
                </div>
                <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                        Total Interest
                    </span>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                        ₹{result.totalInterest.toLocaleString('en-IN')}
                    </div>
                </div>
                <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                        Total Repayment
                    </span>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                        ₹{result.totalPayable.toLocaleString('en-IN')}
                    </div>
                </div>
            </div>
        </div>
    );
}
