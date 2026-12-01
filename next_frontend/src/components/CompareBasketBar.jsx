"use client";
import React from 'react';
import Link from 'next/link';
import { X, Scale, ArrowRight } from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import CompareModal from './CompareModal';
import './CompareBasketBar.css';

export default function CompareBasketBar() {
    const {
        comparedColleges,
        maxColleges,
        removeCollege,
        clearColleges,
        isModalOpen,
        openCompare,
        closeCompare,
    } = useCompare();

    if (comparedColleges.length === 0 && !isModalOpen) {
        return null;
    }

    return (
        <>
            {comparedColleges.length > 0 && (
                <div className="compare-basket-bar" role="region" aria-label="Compare basket">
                    <div className="compare-basket-inner">
                        <div className="compare-basket-left">
                            <div className="compare-basket-badge">
                                <Scale size={16} />
                                <span>{comparedColleges.length}/{maxColleges}</span>
                            </div>
                            <div className="compare-basket-chips">
                                {comparedColleges.map((col) => (
                                    <span key={col.id || col.slug} className="compare-basket-chip">
                                        <span className="compare-chip-name">{col.name}</span>
                                        <button
                                            type="button"
                                            className="compare-chip-remove"
                                            onClick={() => removeCollege(col.id ?? col.slug)}
                                            aria-label={`Remove ${col.name} from compare`}
                                        >
                                            <X size={13} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="compare-basket-actions">
                            <button
                                type="button"
                                className="compare-basket-clear"
                                onClick={clearColleges}
                            >
                                Clear
                            </button>
                            {comparedColleges.length >= 2 && (
                                <Link
                                    href={`/compare?colleges=${encodeURIComponent(comparedColleges.map((c) => c.slug).filter(Boolean).join(','))}`}
                                    className="compare-basket-clear"
                                    style={{ border: '1px solid var(--color-border)' }}
                                >
                                    Full Page
                                </Link>
                            )}
                            <button
                                type="button"
                                className="compare-basket-cta"
                                disabled={comparedColleges.length < 2}
                                onClick={openCompare}
                                title={comparedColleges.length < 2 ? 'Select at least 2 colleges to compare' : 'Compare selected colleges'}
                            >
                                <span>
                                    {comparedColleges.length < 2
                                        ? 'Add 1 more to compare'
                                        : `Compare (${comparedColleges.length})`}
                                </span>
                                <ArrowRight size={15} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isModalOpen && (
                <CompareModal
                    colleges={comparedColleges}
                    onClose={closeCompare}
                    onRemoveCollege={(id) => removeCollege(id)}
                />
            )}
        </>
    );
}
