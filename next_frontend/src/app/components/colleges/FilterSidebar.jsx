"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, MapPin, Building2, Filter, GraduationCap, ChevronDown, Square, X, SlidersHorizontal } from 'lucide-react';
import { collegeCategories, coursePrograms, states, feeRanges } from '../../../data/collegesData';
import FeeScopeSelect from '../../../components/FeeScopeSelect';
import { CORE_V2_PREVIEW, OWNERSHIP_OPTIONS, canonicalOwnership } from '../../../lib/catalogMode';

export default function FilterSidebar({ 
    name, state, city, stream, course, type, fee, accreditation, sort, feeScope = {}
}) {
    const [isOpen, setIsOpen] = useState(false);

    const activeCount = [
        name,
        state && state !== 'All States' ? state : '',
        city,
        stream && stream !== 'all' ? stream : '',
        course && course !== 'all' ? course : '',
        type && type !== 'All' ? type : '',
        fee && fee !== 'all' ? fee : '',
        accreditation,
    ].filter(Boolean).length;

    return (
        <>
            {/* Mobile Filter Toggle Button */}
            <div className="mobile-filter-btn-container">
                <button 
                    onClick={() => setIsOpen(true)}
                    className="mobile-filter-btn" 
                >
                    <SlidersHorizontal size={18} />
                    <span>Filter Colleges{activeCount > 0 ? ` (${activeCount})` : ''}</span>
                </button>
            </div>

            {/* Mobile Overlay */}
            {isOpen && (
                <div className="mobile-filter-overlay" onClick={() => setIsOpen(false)}></div>
            )}

            <aside className={`filter-sidebar ${isOpen ? 'show' : ''}`}>
                <form action="/colleges" method="GET">
                    {sort && <input type="hidden" name="sort" value={sort} />}
                    {CORE_V2_PREVIEW && <FeeScopeSelect basis="annual" form initial={feeScope} />}
                    <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--color-border)' }}>
                        <h3 style={{ margin: 0 }}>
                            Filters {activeCount > 0 && <span style={{ fontSize: '0.78rem', background: 'var(--color-primary)', color: '#fff', padding: '2px 8px', borderRadius: '999px', marginLeft: '6px' }}>{activeCount}</span>}
                        </h3>
                        
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <Link href="/colleges" className="btn-clear-filters" style={{ textDecoration: 'none' }}>
                                Clear All
                            </Link>
                            <button type="submit" className="btn-primary" style={{ padding: '5px 10px', fontSize: '12px' }}>Apply</button>
                            
                            {/* Close button for mobile */}
                            <button 
                                type="button"
                                className="btn-close-filter mobile-close-btn"
                                onClick={() => setIsOpen(false)}
                                style={{ marginLeft: '5px' }}
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="filter-group">
                        <h3>Search</h3>
                        <div className="search-input-wrapper">
                            <Search className="icon" size={18} />
                            <input
                                type="text"
                                name="name"
                                defaultValue={name || ''}
                                placeholder="Colleges, cities..."
                            />
                        </div>
                    </div>

                    {/* Stream / Category */}
                    <div className="filter-group">
                        <h3>Course Stream</h3>
                        <div className="custom-select-wrapper">
                            <GraduationCap size={16} className="select-icon" />
                            <select name="stream" defaultValue={stream || 'all'} className="filter-select">
                                <option value="all">All Streams</option>
                                {collegeCategories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                                ))}
                            </select>
                            <ChevronDown size={16} className="select-arrow" />
                        </div>
                    </div>

                    {/* State / Location */}
                    <div className="filter-group">
                        <h3>State</h3>
                        <div className="custom-select-wrapper">
                            <MapPin size={16} className="select-icon" />
                            <select name="state" defaultValue={state || 'All States'} className="filter-select">
                                <option value="All States">All States</option>
                                {states.map(s => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                            <ChevronDown size={16} className="select-arrow" />
                        </div>
                    </div>

                    {/* City */}
                    <div className="filter-group">
                        <h3>City</h3>
                        <div className="search-input-wrapper">
                            <MapPin className="icon" size={16} />
                            <input
                                type="text"
                                name="city"
                                defaultValue={city || ''}
                                placeholder="e.g. Bangalore, Kochi, Pune"
                            />
                        </div>
                    </div>

                    {/* Course / Degree */}
                    <div className="filter-group">
                        <h3>Course Level</h3>
                        <div className="custom-select-wrapper">
                            <Filter size={16} className="select-icon" />
                            <select name="course" defaultValue={course || 'all'} className="filter-select">
                                {coursePrograms.map(pg => (
                                    <option key={pg.id} value={pg.id}>{pg.label}</option>
                                ))}
                            </select>
                            <ChevronDown size={16} className="select-arrow" />
                        </div>
                    </div>

                    {/* Ownership Type */}
                    <div className="filter-group">
                        <h3>Ownership</h3>
                        {CORE_V2_PREVIEW ? <div role="group" aria-label="Ownership">
                            {OWNERSHIP_OPTIONS.map(([value, label]) => <label key={value} style={{display: 'block'}}>
                                <input type="checkbox" name="type" value={value} defaultChecked={canonicalOwnership(type).includes(value)} /> {label}
                            </label>)}
                        </div> : <div className="custom-select-wrapper">
                            <Building2 size={16} className="select-icon" />
                            <select name="type" defaultValue={type || 'All'} className="filter-select">
                                <option value="All">All Types</option>
                                <option value="Government">Government</option>
                                <option value="Private">Private</option>
                                <option value="Aided">Aided</option>
                            </select>
                            <ChevronDown size={16} className="select-arrow" />
                        </div>}
                    </div>

                    {/* Accreditation */}
                    <div className="filter-group">
                        <h3>Accreditation</h3>
                        <div className="custom-select-wrapper">
                            <GraduationCap size={16} className="select-icon" />
                            <select name="accreditation" defaultValue={accreditation || ''} className="filter-select">
                                <option value="">Any Accreditation</option>
                                <option value="NAAC">NAAC Accredited</option>
                                <option value="NBA">NBA Accredited</option>
                                <option value="AICTE">AICTE Approved</option>
                                <option value="UGC">UGC Recognized</option>
                            </select>
                            <ChevronDown size={16} className="select-arrow" />
                        </div>
                    </div>

                    {/* 1st Year Fees */}
                    <div className="filter-group">
                        <h3>Annual Fees</h3>
                        <div className="custom-select-wrapper">
                            <Square size={16} className="select-icon" />
                            <select name="fee" defaultValue={fee || 'all'} className="filter-select">
                                {feeRanges.map(fr => (
                                    <option key={fr.id} value={fr.id}>{fr.label}</option>
                                ))}
                            </select>
                            <ChevronDown size={16} className="select-arrow" />
                        </div>
                    </div>
                </form>
            </aside>
        </>
    );
}
