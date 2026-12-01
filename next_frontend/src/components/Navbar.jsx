"use client";
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
    Search, Menu, X, ChevronDown, GraduationCap, Building2,
    Calculator, Target, Layers, BookOpen, Compass, ArrowRight, Scale
} from 'lucide-react';
import { useGlobalSearch } from '../context/SearchContext';
import { useCompare } from '../context/CompareContext';
import {
    INDIA_STREAMS,
    POPULAR_INDIAN_CITIES,
    POPULAR_INDIAN_STATES,
    STUDENT_TOOLS_CATALOG,
} from '../lib/searchCatalog';
import './Navbar.css';

export default function Navbar() {
    const { openSearch } = useGlobalSearch();
    const { comparedColleges, openCompare } = useCompare();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [activeMenu, setActiveMenu] = useState(null); // 'colleges' | 'tools' | 'learn' | null
    const [openedByClick, setOpenedByClick] = useState(false);
    const [mobileSection, setMobileSection] = useState(null);
    const navRef = useRef(null);

    const closeAll = () => {
        setMobileOpen(false);
        setActiveMenu(null);
        setOpenedByClick(false);
        setMobileSection(null);
    };

    useEffect(() => {
        const onDocClick = (e) => {
            if (navRef.current && !navRef.current.contains(e.target)) {
                setActiveMenu(null);
                setOpenedByClick(false);
            }
        };
        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
    }, []);

    const handleHoverOpen = (menuKey) => {
        setActiveMenu(menuKey);
        setOpenedByClick(false);
    };

    const handleHoverClose = () => {
        if (!openedByClick) {
            setActiveMenu(null);
        }
    };

    const toggleDesktopMenu = (menuKey) => {
        if (activeMenu === menuKey && openedByClick) {
            setActiveMenu(null);
            setOpenedByClick(false);
        } else {
            setActiveMenu(menuKey);
            setOpenedByClick(true);
        }
    };

    const toggleMobileSection = (key) => {
        setMobileSection((prev) => (prev === key ? null : key));
    };

    return (
        <nav className="navbar" ref={navRef}>
            <div className="container nav-container">
                {/* Brand Logo */}
                <Link href="/" className="nav-logo" onClick={closeAll}>
                    <Image
                        src="/new_logo.png"
                        alt="PathUp Logo"
                        width={40}
                        height={40}
                        className="custom-logo"
                        priority
                    />
                    <span>PathUp</span>
                </Link>

                {/* Desktop Navigation */}
                <div className="nav-desktop-links">
                    {/* Colleges Mega-Menu */}
                    <div
                        className={`nav-mega-item ${activeMenu === 'colleges' ? 'open' : ''}`}
                        onMouseEnter={() => handleHoverOpen('colleges')}
                        onMouseLeave={handleHoverClose}
                    >
                        <button
                            type="button"
                            className="nav-dropdown-trigger"
                            aria-expanded={activeMenu === 'colleges'}
                            onClick={() => toggleDesktopMenu('colleges')}
                        >
                            <span>Colleges</span>
                            <ChevronDown size={15} className={`chevron ${activeMenu === 'colleges' ? 'rotated' : ''}`} />
                        </button>

                        <div className="nav-mega-panel nav-mega-colleges">
                            <div className="mega-col">
                                <span className="mega-heading">Browse India</span>
                                <Link href="/colleges" onClick={closeAll}>All Indian Colleges</Link>
                                <Link href="/fee-atlas" onClick={closeAll}>Fee Atlas (By Budget)</Link>
                                <Link href="/courses" onClick={closeAll}>Browse by Course</Link>
                                <Link href="/predictor" onClick={closeAll}>Cutoff & Rank Predictor</Link>
                                <Link href="/compare" onClick={closeAll}>Compare Colleges</Link>
                            </div>

                            <div className="mega-col">
                                <span className="mega-heading">Streams</span>
                                <div className="mega-two-col">
                                    {INDIA_STREAMS.map((stream) => (
                                        <Link key={stream.slug} href={stream.href} onClick={closeAll}>
                                            {stream.label}
                                        </Link>
                                    ))}
                                </div>
                            </div>

                            <div className="mega-col">
                                <span className="mega-heading">Top Hubs</span>
                                <div className="mega-chip-group">
                                    {POPULAR_INDIAN_CITIES.slice(0, 6).map((city) => (
                                        <Link
                                            key={city}
                                            href={`/colleges?city=${encodeURIComponent(city)}`}
                                            className="mega-pill"
                                            onClick={closeAll}
                                        >
                                            {city}
                                        </Link>
                                    ))}
                                </div>
                                <span className="mega-heading" style={{ marginTop: '0.75rem' }}>States</span>
                                <div className="mega-chip-group">
                                    {POPULAR_INDIAN_STATES.slice(0, 4).map((st) => (
                                        <Link
                                            key={st}
                                            href={`/colleges?state=${encodeURIComponent(st)}`}
                                            className="mega-pill"
                                            onClick={closeAll}
                                        >
                                            {st}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tools Mega-Menu */}
                    <div
                        className={`nav-mega-item ${activeMenu === 'tools' ? 'open' : ''}`}
                        onMouseEnter={() => handleHoverOpen('tools')}
                        onMouseLeave={handleHoverClose}
                    >
                        <button
                            type="button"
                            className="nav-dropdown-trigger"
                            aria-expanded={activeMenu === 'tools'}
                            onClick={() => toggleDesktopMenu('tools')}
                        >
                            <span>Tools</span>
                            <ChevronDown size={15} className={`chevron ${activeMenu === 'tools' ? 'rotated' : ''}`} />
                        </button>

                        <div className="nav-mega-panel nav-mega-tools">
                            <div className="mega-col">
                                <span className="mega-heading">Student Calculators & Planners</span>
                                {STUDENT_TOOLS_CATALOG.map((tool) => (
                                    <Link key={tool.id} href={tool.href} className="mega-tool-link" onClick={closeAll}>
                                        <strong>{tool.title}</strong>
                                        <span>{tool.subtitle}</span>
                                    </Link>
                                ))}
                            </div>
                            <div className="mega-col mega-tool-callout">
                                <span className="mega-heading">All Student Utilities</span>
                                <p>
                                    Instant, zero-login Indian calculators for attendance 75% rules, CGPA conversion,
                                    percentile estimates, and study schedules.
                                </p>
                                <Link href="/tools" className="mega-cta-link" onClick={closeAll}>
                                    <span>Explore All Tools</span>
                                    <ArrowRight size={15} />
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Direct High-Intent Links */}
                    <Link href="/predictor" className="nav-direct-link" onClick={closeAll}>
                        Predictor
                    </Link>

                    <Link href="/solutions" className="nav-institution-link" onClick={closeAll}>
                        <Building2 size={15} />
                        <span>For Institutions</span>
                    </Link>

                    {/* Learn Dropdown */}
                    <div
                        className={`nav-mega-item ${activeMenu === 'learn' ? 'open' : ''}`}
                        onMouseEnter={() => handleHoverOpen('learn')}
                        onMouseLeave={handleHoverClose}
                    >
                        <button
                            type="button"
                            className="nav-dropdown-trigger"
                            aria-expanded={activeMenu === 'learn'}
                            onClick={() => toggleDesktopMenu('learn')}
                        >
                            <span>Learn</span>
                            <ChevronDown size={15} className={`chevron ${activeMenu === 'learn' ? 'rotated' : ''}`} />
                        </button>

                        <div className="nav-dropdown-menu">
                            <Link href="/exams" onClick={closeAll}>Entrance Exams</Link>
                            <Link href="/courses" onClick={closeAll}>Courses</Link>
                            <Link href="/careers" onClick={closeAll}>Career Paths</Link>
                            <Link href="/guides" onClick={closeAll}>Guides & Insights</Link>
                            <Link href="/scholarships" onClick={closeAll}>Scholarships</Link>
                            <Link href="/admissions" onClick={closeAll}>Admissions</Link>
                            <Link href="/about" onClick={closeAll}>About PathUp</Link>
                        </div>
                    </div>
                </div>

                {/* Right Utility Actions */}
                <div className="nav-right-actions">
                    <button
                        type="button"
                        className="nav-search-trigger"
                        onClick={() => openSearch('')}
                        aria-label="Search PathUp (Ctrl K)"
                    >
                        <Search size={16} />
                        <span className="nav-search-label">Search...</span>
                        <kbd className="nav-search-kbd">Ctrl K</kbd>
                    </button>

                    {comparedColleges.length >= 2 && (
                        <button
                            type="button"
                            className="nav-compare-pill"
                            onClick={openCompare}
                            title="Open college comparison"
                        >
                            <Scale size={15} />
                            <span>{comparedColleges.length}</span>
                        </button>
                    )}

                    <Link href="/admissions" className="btn-talk-counsellor" onClick={closeAll}>
                        <GraduationCap size={17} />
                        <span>Counsellor</span>
                    </Link>

                    <button
                        type="button"
                        className="mobile-menu-btn"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-label="Toggle navigation menu"
                    >
                        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="nav-mobile-drawer">
                    <button
                        type="button"
                        className="mobile-search-bar"
                        onClick={() => {
                            closeAll();
                            openSearch('');
                        }}
                    >
                        <Search size={17} />
                        <span>Search colleges, tools, exams...</span>
                    </button>

                    <div className="mobile-accordion">
                        <button
                            type="button"
                            className="mobile-acc-trigger"
                            onClick={() => toggleMobileSection('colleges')}
                        >
                            <span><Building2 size={16} /> Colleges</span>
                            <ChevronDown size={16} className={mobileSection === 'colleges' ? 'rotated' : ''} />
                        </button>
                        {mobileSection === 'colleges' && (
                            <div className="mobile-acc-body">
                                <Link href="/colleges" onClick={closeAll}>All Indian Colleges</Link>
                                <Link href="/fee-atlas" onClick={closeAll}>Fee Atlas</Link>
                                <Link href="/courses" onClick={closeAll}>Browse Courses</Link>
                                <Link href="/compare" onClick={closeAll}>Compare Colleges</Link>
                            </div>
                        )}
                    </div>

                    <div className="mobile-accordion">
                        <button
                            type="button"
                            className="mobile-acc-trigger"
                            onClick={() => toggleMobileSection('tools')}
                        >
                            <span><Calculator size={16} /> Student Tools</span>
                            <ChevronDown size={16} className={mobileSection === 'tools' ? 'rotated' : ''} />
                        </button>
                        {mobileSection === 'tools' && (
                            <div className="mobile-acc-body">
                                <Link href="/tools" onClick={closeAll}>All Free Tools</Link>
                                {STUDENT_TOOLS_CATALOG.map((t) => (
                                    <Link key={t.id} href={t.href} onClick={closeAll}>{t.title}</Link>
                                ))}
                            </div>
                        )}
                    </div>

                    <Link href="/predictor" className="mobile-flat-link" onClick={closeAll}>
                        <Target size={16} /> Cutoff Predictor
                    </Link>

                    <Link href="/solutions" className="mobile-flat-link" onClick={closeAll}>
                        <Layers size={16} /> PathUp for Institutions
                    </Link>

                    <div className="mobile-accordion">
                        <button
                            type="button"
                            className="mobile-acc-trigger"
                            onClick={() => toggleMobileSection('learn')}
                        >
                            <span><BookOpen size={16} /> Learn & Explore</span>
                            <ChevronDown size={16} className={mobileSection === 'learn' ? 'rotated' : ''} />
                        </button>
                        {mobileSection === 'learn' && (
                            <div className="mobile-acc-body">
                                <Link href="/exams" onClick={closeAll}>Entrance Exams</Link>
                                <Link href="/careers" onClick={closeAll}>Career Paths</Link>
                                <Link href="/guides" onClick={closeAll}>Guides</Link>
                                <Link href="/scholarships" onClick={closeAll}>Scholarships</Link>
                                <Link href="/about" onClick={closeAll}>About Us</Link>
                            </div>
                        )}
                    </div>

                    <Link href="/admissions" className="btn-talk-counsellor mobile-cta" onClick={closeAll}>
                        <Compass size={17} />
                        <span>Talk to Counsellor</span>
                    </Link>
                </div>
            )}
        </nav>
    );
}
