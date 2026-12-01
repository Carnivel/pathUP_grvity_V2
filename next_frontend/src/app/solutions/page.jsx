"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import {
    Layers, CheckCircle2, ArrowRight, Building2, Send, ChevronDown
} from 'lucide-react';
import { submitInstitutionLead } from '../../lib/api';
import PageTransition from '../../components/PageTransition';
import {
    CAMPUS_MODULES,
    CAMPUS_MODULES_UPCOMING,
    MODULE_CATEGORIES,
    INSTITUTION_TYPES,
    STUDENT_COUNT_RANGES,
    ACADAMIX_HERO_STATS,
    ACADAMIX_FAQS,
} from '../../pathup_Acadamix';
import './Solutions.css';

export default function SolutionsPage() {
    const [activeCategory, setActiveCategory] = useState('all');
    const [openFaq, setOpenFaq] = useState(0);
    const [form, setForm] = useState({
        institution_name: '',
        contact_name: '',
        email: '',
        phone: '',
        institution_type: 'College',
        student_count: '500-2000',
        notes: '',
    });
    const [status, setStatus] = useState('idle');
    const [errorMessage, setErrorMessage] = useState('');

    const visibleModules = activeCategory === 'all'
        ? CAMPUS_MODULES
        : CAMPUS_MODULES.filter((m) => m.category === activeCategory);

    const visibleUpcoming = activeCategory === 'all'
        ? CAMPUS_MODULES_UPCOMING
        : CAMPUS_MODULES_UPCOMING.filter((m) => m.category === activeCategory);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('sending');
        setErrorMessage('');
        try {
            await submitInstitutionLead(form);
            setStatus('sent');
            setForm({
                institution_name: '', contact_name: '', email: '', phone: '',
                institution_type: 'College', student_count: '500-2000', notes: '',
            });
        } catch (err) {
            setStatus('error');
            setErrorMessage(err?.message || 'Unable to send your request right now. Please try again shortly.');
        }
    };

    return (
        <PageTransition>
            <div className="solutions-page">
                <section className="solutions-hero">
                    <div className="container">
                        <span className="sol-badge"><Layers size={15} /> PathUp Acadamix · Campus ERP</span>
                        <h1 className="text-gradient">Attendance &amp; Campus Management for Indian Institutions</h1>
                        <p>
                            Built for Indian colleges, schools, and coaching institutes. Manage daily attendance, 75% shortage tracking, batches, and operations in one clean dashboard.
                        </p>
                        <div className="sol-hero-ctas">
                            <Link href="/campus" className="sol-primary-btn">
                                <span>Open Live Attendance Portal</span>
                                <ArrowRight size={17} />
                            </Link>
                            <a href="#request-demo" className="sol-secondary-btn">
                                Request Institution Onboarding
                            </a>
                        </div>

                        <div className="sol-hero-stats">
                            {ACADAMIX_HERO_STATS.map((st) => (
                                <div key={st.label} className="sol-hero-stat">
                                    <strong>{st.value}</strong>
                                    <span>{st.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="modules" className="container sol-modules-section">
                    <div className="sol-section-head">
                        <span>CORE CAPABILITIES</span>
                        <h2>Everything Your Academic Office Needs</h2>
                    </div>

                    <div className="sol-filter-pills">
                        {MODULE_CATEGORIES.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                className={`sol-filter-pill ${activeCategory === cat.id ? 'active' : ''}`}
                                onClick={() => setActiveCategory(cat.id)}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    <div className="sol-modules-grid">
                        {visibleModules.map((m) => (
                            <div key={m.id} className="sol-module-card">
                                <div className="sol-module-icon"><m.icon size={22} /></div>
                                <h3>{m.title}</h3>
                                <p>{m.desc}</p>
                            </div>
                        ))}
                        {visibleUpcoming.map((m) => (
                            <div key={m.id} className="sol-module-card sol-module-upcoming">
                                <div className="sol-module-top">
                                    <div className="sol-module-icon"><m.icon size={22} /></div>
                                    <span className="sol-upcoming-badge">{m.badge}</span>
                                </div>
                                <h3>{m.title}</h3>
                                <p>{m.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section id="request-demo" className="container sol-demo-section">
                    <div className="sol-demo-card">
                        <div className="sol-demo-info">
                            <span className="sol-badge"><Building2 size={14} /> Get Started</span>
                            <h2>Set Up PathUp Acadamix for Your Institution</h2>
                            <p>
                                Want to test the faculty attendance marking grid and 75% shortage tracker right now?
                                Launch the interactive portal or submit your details for a dedicated institution workspace.
                            </p>
                            <Link href="/campus" className="sol-inline-link">
                                Launch Attendance Portal Demo <ArrowRight size={15} />
                            </Link>
                        </div>

                        <form className="sol-demo-form" onSubmit={handleSubmit}>
                            {status === 'sent' ? (
                                <div className="sol-success-box">
                                    <CheckCircle2 size={32} color="#059669" />
                                    <h3>Request Received</h3>
                                    <p>Our PathUp Acadamix team will reach out with your institution setup details.</p>
                                    <button type="button" className="sol-secondary-btn" onClick={() => setStatus('idle')}>
                                        Submit Another Inquiry
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {status === 'error' && (
                                        <div role="alert" style={{ padding: '0.75rem 1rem', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(248, 113, 113, 0.45)', color: '#fecaca', fontSize: '0.88rem', fontWeight: 600 }}>
                                            {errorMessage}
                                        </div>
                                    )}
                                    <div className="sol-form-grid">
                                        <input
                                            type="text"
                                            required
                                            aria-label="Institution Name"
                                            placeholder="Institution Name *"
                                            value={form.institution_name}
                                            onChange={(e) => setForm({ ...form, institution_name: e.target.value })}
                                        />
                                        <input
                                            type="text"
                                            required
                                            aria-label="Your Name and Role"
                                            placeholder="Your Name & Role *"
                                            value={form.contact_name}
                                            onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                                        />
                                        <input
                                            type="email"
                                            required
                                            aria-label="Official Email"
                                            placeholder="Official Email *"
                                            value={form.email}
                                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        />
                                        <input
                                            type="tel"
                                            required
                                            aria-label="Phone Number"
                                            placeholder="Phone Number *"
                                            value={form.phone}
                                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        />
                                        <select
                                            aria-label="Institution Type"
                                            value={form.institution_type}
                                            onChange={(e) => setForm({ ...form, institution_type: e.target.value })}
                                        >
                                            {INSTITUTION_TYPES.map((t) => (
                                                <option key={t.value} value={t.value}>{t.label}</option>
                                            ))}
                                        </select>
                                        <select
                                            aria-label="Student Count Range"
                                            value={form.student_count}
                                            onChange={(e) => setForm({ ...form, student_count: e.target.value })}
                                        >
                                            {STUDENT_COUNT_RANGES.map((r) => (
                                                <option key={r.value} value={r.value}>{r.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <textarea
                                        rows={3}
                                        aria-label="Attendance or batch workflow notes"
                                        placeholder="Tell us about your attendance or batch workflow needs..."
                                        value={form.notes}
                                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                    />
                                    <button type="submit" className="sol-primary-btn" disabled={status === 'sending'}>
                                        <Send size={16} />
                                        <span>{status === 'sending' ? 'Submitting...' : 'Request Institution Setup'}</span>
                                    </button>
                                </>
                            )}
                        </form>
                    </div>
                </section>

                <section className="container sol-faq-section">
                    <div className="sol-section-head">
                        <span>QUESTIONS &amp; ANSWERS</span>
                        <h2>Frequently Asked Questions</h2>
                    </div>
                    <div className="sol-faq-list">
                        {ACADAMIX_FAQS.map((item, idx) => {
                            const open = openFaq === idx;
                            return (
                                <div key={item.q} className={`sol-faq-item ${open ? 'open' : ''}`}>
                                    <button
                                        type="button"
                                        className="sol-faq-q"
                                        onClick={() => setOpenFaq(open ? -1 : idx)}
                                    >
                                        <span>{item.q}</span>
                                        <ChevronDown size={18} className={open ? 'rotated' : ''} />
                                    </button>
                                    {open && <p className="sol-faq-a">{item.a}</p>}
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>
        </PageTransition>
    );
}
