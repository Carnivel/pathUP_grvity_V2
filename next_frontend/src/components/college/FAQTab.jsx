"use client";
import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { formatFeeINR, formatSalaryValue } from '../../lib/formatters';

export default function FAQTab({ college }) {
    const [openIndex, setOpenIndex] = useState(0);

    const courses = Array.isArray(college.courses) ? college.courses : [];
    const facilities = Array.isArray(college.facilities) ? college.facilities : [];
    const fees = courses.map((c) => Number(c.tuition_fee)).filter((v) => Number.isFinite(v) && v > 0);
    const minFee = fees.length > 0 ? formatFeeINR(Math.min(...fees)) : null;
    const maxFee = fees.length > 0 ? formatFeeINR(Math.max(...fees)) : null;
    const courseNames = courses
        .slice(0, 4)
        .map((c) => [c.course?.degree?.name, c.course?.specialization?.name].filter(Boolean).join(' '))
        .filter(Boolean);
    const highestSalary = formatSalaryValue(college.placements_summary?.highest_salary);
    const avgSalary = formatSalaryValue(college.placements_summary?.avg_salary);
    const hasHostel = facilities.some((f) => f.toLowerCase().includes('hostel'));

    const faqs = [
        {
            q: `What courses are listed for ${college.name}?`,
            a: courses.length > 0
                ? `${college.name} lists ${courses.length} program(s) on PathUp${courseNames.length > 0 ? `, including ${courseNames.join(', ')}` : ''}. Open the "Courses & Fees" tab for intake and fee details.`
                : `No individual courses are currently published for ${college.name}. Check the official website or submit a correction if you have official prospectus data.`,
        },
        {
            q: `What is the tuition fee range at ${college.name}?`,
            a: minFee
                ? minFee === maxFee
                    ? `Annual tuition listed on PathUp starts around ${minFee}.`
                    : `Annual tuition across listed programs ranges from ${minFee} to ${maxFee}. Confirm category concessions or hostel charges on the official website.`
                : `Verified annual tuition fees have not been published for ${college.name} yet.`,
        },
        {
            q: `What campus facilities are verified for ${college.name}?`,
            a: facilities.length > 0
                ? `Verified facilities include ${facilities.join(', ')}.${hasHostel ? ' Hostel accommodation is listed among campus facilities.' : ''}`
                : `Campus facility records for ${college.name} are still pending verification.`,
        },
        {
            q: `Are placement figures available for ${college.name}?`,
            a: highestSalary || avgSalary
                ? `Recorded placement metrics include${avgSalary ? ` an average package of ${avgSalary}` : ''}${highestSalary ? ` and a highest package of ${highestSalary}` : ''}. See the "Placements" tab for program-level details.`
                : `Verified placement packages for ${college.name} have not been added yet.`,
        },
    ];

    const toggle = (index) => {
        setOpenIndex(openIndex === index ? -1 : index);
    };

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.5rem', color: '#14291c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HelpCircle size={22} color="#1f3d2b" /> Frequently Asked Questions
            </h2>
            <p style={{ color: '#64748B', fontSize: '0.9rem', marginBottom: '2rem', lineHeight: '1.6' }}>
                Key facts summarized from verified profile data for {college.name}.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {faqs.map((faq, i) => (
                    <div key={faq.q} style={{
                        background: openIndex === i ? '#ffffff' : '#f6f1e5',
                        border: '1px solid #d9cbb0',
                        borderRadius: '10px',
                        overflow: 'hidden',
                    }}>
                        <button
                            type="button"
                            onClick={() => toggle(i)}
                            style={{
                                width: '100%',
                                padding: '1.25rem 1.5rem',
                                background: 'none',
                                border: 'none',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                cursor: 'pointer',
                                textAlign: 'left',
                                gap: '1rem'
                            }}
                        >
                            <span style={{ fontSize: '0.95rem', fontWeight: '700', color: '#14291c', lineHeight: '1.4' }}>{faq.q}</span>
                            {openIndex === i
                                ? <ChevronUp size={20} color="#64748B" style={{ flexShrink: 0 }} />
                                : <ChevronDown size={20} color="#64748B" style={{ flexShrink: 0 }} />}
                        </button>
                        {openIndex === i && (
                            <div style={{ padding: '0 1.5rem 1.25rem 1.5rem' }}>
                                <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: '1.7' }}>{faq.a}</p>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {college.website_url && (
                <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                    <a
                        href={college.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 24px', background: '#14291c', color: 'white', borderRadius: '8px', fontWeight: '700', fontSize: '0.9rem', textDecoration: 'none' }}
                    >
                        Visit Official Website <ExternalLink size={15} />
                    </a>
                </div>
            )}
        </div>
    );
}
