"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail, Link as LinkIcon, Flag, Target, CheckCircle2, AlertCircle, Scale, ExternalLink } from 'lucide-react';
import { reportCollegeCorrection } from '../../lib/api';

export default function CollegeSidebar({ college }) {
    const [showReport, setShowReport] = useState(false);
    const [reportField, setReportField] = useState('tuition_fee');
    const [suggestedVal, setSuggestedVal] = useState('');
    const [reportNotes, setReportNotes] = useState('');
    const [reportStatus, setReportStatus] = useState('');
    const [reportError, setReportError] = useState('');

    const locationText = [college.name, college.city, college.district, college.state].filter(Boolean).join(', ');
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText)}`;

    const handleCorrectionSubmit = async (e) => {
        e.preventDefault();
        setReportStatus('submitting');
        setReportError('');
        try {
            await reportCollegeCorrection(college.slug, {
                field_name: reportField,
                suggested_value: suggestedVal,
                notes: reportNotes,
            });
            setReportStatus('done');
            setSuggestedVal('');
            setReportNotes('');
        } catch (err) {
            setReportStatus('error');
            setReportError(err?.message || 'Unable to submit right now. Please try again later.');
        }
    };

    return (
        <div className="content-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'sticky', top: '20px' }}>

            {/* TOOLS & DATA PROVENANCE WIDGET */}
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.5rem', border: '1px solid #d9cbb0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #1f3d2b, #355e45)' }}></div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: '800', margin: '0.25rem 0 0 0', color: '#14291c' }}>Evaluate {college.name}</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748B', margin: '0 0 0.5rem 0', lineHeight: '1.5' }}>
                    Explore admission odds or compare fees side-by-side — no sign-up or spam calls.
                </p>

                <Link
                    href="/predictor"
                    style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        padding: '10px 14px', borderRadius: '8px',
                        background: '#14291c', color: '#ffffff',
                        fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none'
                    }}
                >
                    <Target size={16} /> Check Admission Chances
                </Link>

                <Link
                    href="/compare"
                    style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        padding: '10px 14px', borderRadius: '8px',
                        background: 'rgba(31, 61, 43, 0.08)', color: 'var(--color-primary)',
                        fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none'
                    }}
                >
                    <Scale size={16} /> Go to Compare Matrix
                </Link>

                <button
                    type="button"
                    onClick={() => { setShowReport((p) => !p); setReportStatus(''); setReportError(''); }}
                    style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                        padding: '9px 12px', borderRadius: '8px', border: '1px solid #d9cbb0',
                        background: 'white', fontSize: '0.84rem', fontWeight: 600, color: '#475569', cursor: 'pointer'
                    }}
                >
                    <Flag size={14} /> Report Fee / Data Correction
                </button>

                {showReport && (
                    <form onSubmit={handleCorrectionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', paddingTop: '0.6rem', borderTop: '1px solid #e8dcc4' }}>
                        {reportStatus === 'done' ? (
                            <p style={{ margin: 0, fontSize: '0.84rem', color: '#059669', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                                <CheckCircle2 size={16} /> Correction queued for verification.
                            </p>
                        ) : (
                            <>
                                {reportStatus === 'error' && (
                                    <p role="alert" style={{ margin: 0, fontSize: '0.82rem', color: '#b91c1c', background: '#fef2f2', padding: '8px 10px', borderRadius: '6px', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                                        <AlertCircle size={15} /> {reportError}
                                    </p>
                                )}
                                <label htmlFor="report-field-select" className="sr-only">Field to correct</label>
                                <select id="report-field-select" value={reportField} onChange={(e) => setReportField(e.target.value)} style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #d9cbb0', fontSize: '0.84rem' }}>
                                    <option value="tuition_fee">Annual Tuition Fee</option>
                                    <option value="seat_intake">Seat Intake</option>
                                    <option value="cutoff">Entrance Cutoff</option>
                                    <option value="placements">Placement Stats</option>
                                    <option value="website_url">Official Website / Contact</option>
                                </select>
                                <label htmlFor="report-suggested-val" className="sr-only">Updated value</label>
                                <input
                                    id="report-suggested-val"
                                    type="text"
                                    required
                                    placeholder="Updated value (e.g. ₹1,40,000)"
                                    value={suggestedVal}
                                    onChange={(e) => setSuggestedVal(e.target.value)}
                                    style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #d9cbb0', fontSize: '0.84rem' }}
                                />
                                <label htmlFor="report-notes" className="sr-only">Source URL or notes</label>
                                <input
                                    id="report-notes"
                                    type="text"
                                    placeholder="Official source URL or note"
                                    value={reportNotes}
                                    onChange={(e) => setReportNotes(e.target.value)}
                                    style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #d9cbb0', fontSize: '0.84rem' }}
                                />
                                <button type="submit" disabled={reportStatus === 'submitting'} style={{ padding: '8px', borderRadius: '6px', background: 'var(--color-primary)', color: '#fff', fontWeight: 600, fontSize: '0.84rem', border: 'none', cursor: 'pointer' }}>
                                    {reportStatus === 'submitting' ? 'Submitting...' : 'Submit Correction'}
                                </button>
                            </>
                        )}
                    </form>
                )}
            </div>

            {/* LOCATION WIDGET */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', border: '1px solid #e8dcc4', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: '800', marginBottom: '0.85rem', color: '#14291c', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={18} color="#64748B" /> Campus Location
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: '1.5', margin: '0 0 1rem 0' }}>
                    <strong style={{ color: '#14291c' }}>{college.name}</strong><br />
                    {[college.city, college.district, college.state].filter(Boolean).join(', ') || 'Location details pending'}
                </p>
                <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', background: '#f6f1e5', border: '1px solid #d9cbb0', fontSize: '0.84rem', fontWeight: '700', color: '#14291c', textDecoration: 'none' }}
                >
                    <MapPin size={14} /> Open in Google Maps <ExternalLink size={13} />
                </a>
            </div>

            {/* CONTACT & LINKS WIDGET */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', border: '1px solid #e8dcc4', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: '800', marginBottom: '1.25rem', color: '#14291c', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Contact Info &amp; Links</h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.9rem', color: '#475569' }}>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <Phone size={18} color="#94A3B8" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <div>
                            <p style={{ margin: '0 0 2px 0', fontSize: '0.75rem', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase' }}>Helpline</p>
                            <p style={{ margin: 0, fontWeight: '700', color: college.phone_number ? '#14291c' : '#64748B' }}>
                                {college.phone_number || 'Not listed'}
                            </p>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <Mail size={18} color="#94A3B8" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <div>
                            <p style={{ margin: '0 0 2px 0', fontSize: '0.75rem', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase' }}>Email</p>
                            {college.email ? (
                                <a href={`mailto:${college.email}`} style={{ margin: 0, fontWeight: '600', color: '#1f3d2b', wordBreak: 'break-all', textDecoration: 'none' }}>
                                    {college.email}
                                </a>
                            ) : (
                                <p style={{ margin: 0, fontWeight: '600', color: '#64748B' }}>Not listed</p>
                            )}
                        </div>
                    </div>
                    <div style={{ borderTop: '1px dashed #d9cbb0', margin: '0.25rem 0' }}></div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <LinkIcon size={18} color="#94A3B8" style={{ flexShrink: 0 }} />
                        {college.website_url ? (
                            <a href={college.website_url} target="_blank" rel="noopener noreferrer" style={{ color: '#14291c', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                Official Website <ExternalLink size={14} />
                            </a>
                        ) : (
                            <span style={{ color: '#64748B', fontWeight: '600' }}>Website not listed</span>
                        )}
                    </div>
                </div>
            </div>

        </div>
    );
}
