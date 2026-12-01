"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calculator, ChevronDown, ArrowRight } from 'lucide-react';
import { STUDENT_TOOLS_CATALOG } from '../lib/searchCatalog';
import PageTransition from './PageTransition';
import './ToolShell.css';

export default function ToolShell({
    title,
    subtitle,
    badge = 'Free Student Tool',
    currentPath = '',
    mathSteps = [],
    faqs = [],
    children,
}) {
    const [openFaq, setOpenFaq] = useState(0);
    const relatedTools = STUDENT_TOOLS_CATALOG.filter((t) => t.href !== currentPath).slice(0, 3);

    return (
        <PageTransition>
            <div className="tool-shell-page">
                <section className="tool-shell-hero">
                    <div className="container">
                        <Link href="/tools" className="tool-back-link">
                            <ArrowLeft size={15} /> All Free Student Tools
                        </Link>
                        <span className="tool-shell-badge"><Calculator size={14} /> {badge}</span>
                        <h1 className="text-gradient">{title}</h1>
                        <p>{subtitle}</p>
                    </div>
                </section>

                <section className="container tool-shell-body">
                    <div className="tool-shell-main">
                        {children}

                        {mathSteps.length > 0 && (
                            <div className="tool-math-card">
                                <h3>How This Calculation Works</h3>
                                <ul>
                                    {mathSteps.map((step, i) => (
                                        <li key={i}>{step}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {faqs.length > 0 && (
                            <div className="tool-faq-card">
                                <h3>Frequently Asked Questions</h3>
                                <div className="tool-faq-list">
                                    {faqs.map((item, idx) => {
                                        const isOpen = openFaq === idx;
                                        return (
                                            <div key={item.q} className="tool-faq-item">
                                                <button
                                                    type="button"
                                                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                                                >
                                                    <span>{item.q}</span>
                                                    <ChevronDown size={16} className={isOpen ? 'rotated' : ''} />
                                                </button>
                                                {isOpen && <p>{item.a}</p>}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    <aside className="tool-shell-sidebar">
                        <h3>Try These Next</h3>
                        <div className="tool-related-list">
                            {relatedTools.map((t) => (
                                <Link key={t.id} href={t.href} className="tool-related-card">
                                    <strong>{t.title}</strong>
                                    <span>{t.subtitle}</span>
                                    <small>Open Tool <ArrowRight size={13} /></small>
                                </Link>
                            ))}
                        </div>
                    </aside>
                </section>
            </div>
        </PageTransition>
    );
}
