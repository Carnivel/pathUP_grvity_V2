"use client";
import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
    Menu, X, ChevronDown, Building2, LayoutDashboard,
    CheckCircle2, BookOpen, Phone, ArrowRight
} from 'lucide-react';
import { ACADAMIX_BRAND } from '../data/acadamixConfig';
import PRODUCT_LINKS from '../data/productLinks';
import './AcadamixNavbar.css';

export default function AcadamixNavbar() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [activeMenu, setActiveMenu] = useState(null);
    const [openedByClick, setOpenedByClick] = useState(false);
    const navRef = useRef(null);

    const closeAll = () => {
        setMobileOpen(false);
        setActiveMenu(null);
        setOpenedByClick(false);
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

    const handleHoverOpen = (key) => {
        setActiveMenu(key);
        setOpenedByClick(false);
    };

    const handleHoverClose = () => {
        if (!openedByClick) setActiveMenu(null);
    };

    const toggleMenu = (key) => {
        if (activeMenu === key && openedByClick) {
            setActiveMenu(null);
            setOpenedByClick(false);
        } else {
            setActiveMenu(key);
            setOpenedByClick(true);
        }
    };

    return (
        <nav className="ax-navbar" ref={navRef}>
            <div className="container ax-nav-container">
                {/* Brand */}
                <Link href="/solutions" className="ax-nav-logo" onClick={closeAll}>
                    <Image
                        src={ACADAMIX_BRAND.logo}
                        alt="PathUp Acadamix Logo"
                        width={36}
                        height={36}
                        className="custom-logo"
                        priority
                    />
                    <div className="ax-logo-text">
                        <span className="ax-logo-name">{ACADAMIX_BRAND.name}</span>
                        <span className="ax-logo-badge">{ACADAMIX_BRAND.badge}</span>
                    </div>
                </Link>

                {/* Desktop Links */}
                <div className="ax-nav-links">
                    <Link href="/solutions" className="ax-nav-link" onClick={closeAll}>
                        <LayoutDashboard size={15} />
                        <span>Overview</span>
                    </Link>

                    {/* Products Dropdown */}
                    <div
                        className={`ax-dropdown-wrap ${activeMenu === 'products' ? 'open' : ''}`}
                        onMouseEnter={() => handleHoverOpen('products')}
                        onMouseLeave={handleHoverClose}
                    >
                        <button
                            type="button"
                            className="ax-nav-link ax-dropdown-trigger"
                            aria-expanded={activeMenu === 'products'}
                            onClick={() => toggleMenu('products')}
                        >
                            <Building2 size={15} />
                            <span>Products</span>
                            <ChevronDown size={14} className={`ax-chevron ${activeMenu === 'products' ? 'rotated' : ''}`} />
                        </button>

                        <div className="ax-dropdown-panel">
                            <div className="ax-dropdown-grid">
                                {PRODUCT_LINKS.map((item) => (
                                    <Link key={item.label} href={item.href} className="ax-product-link" onClick={closeAll}>
                                        <div className="ax-product-icon"><item.icon size={18} /></div>
                                        <div>
                                            <strong>{item.label}</strong>
                                            <span>{item.desc}</span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>

                    <Link href="/campus" className="ax-nav-link" onClick={closeAll}>
                        <CheckCircle2 size={15} />
                        <span>Attendance Portal</span>
                    </Link>

                    <Link href="/solutions#request-demo" className="ax-nav-link" onClick={closeAll}>
                        <BookOpen size={15} />
                        <span>Resources</span>
                    </Link>
                </div>

                {/* Right Actions */}
                <div className="ax-nav-right">
                    <Link href="/" className="ax-student-link" onClick={closeAll}>
                        PathUp for Students →
                    </Link>
                    <Link href="/solutions#request-demo" className="ax-demo-btn" onClick={closeAll}>
                        <Phone size={15} />
                        <span>Request Demo</span>
                    </Link>

                    <button
                        type="button"
                        className="ax-mobile-btn"
                        onClick={() => setMobileOpen((p) => !p)}
                        aria-label="Toggle menu"
                    >
                        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="ax-mobile-drawer">
                    <Link href="/solutions" className="ax-mobile-link" onClick={closeAll}>
                        <LayoutDashboard size={16} /> Overview
                    </Link>
                    <Link href="/campus" className="ax-mobile-link" onClick={closeAll}>
                        <CheckCircle2 size={16} /> Attendance Portal
                    </Link>

                    <div className="ax-mobile-divider" />
                    <span className="ax-mobile-heading">Products</span>
                    {PRODUCT_LINKS.map((item) => (
                        <Link key={item.label} href={item.href} className="ax-mobile-sub-link" onClick={closeAll}>
                            <item.icon size={14} /> {item.label}
                        </Link>
                    ))}

                    <div className="ax-mobile-divider" />
                    <Link href="/" className="ax-mobile-link" onClick={closeAll}>
                        <ArrowRight size={16} /> PathUp for Students
                    </Link>

                    <Link href="/solutions#request-demo" className="ax-demo-btn ax-mobile-cta" onClick={closeAll}>
                        <Phone size={15} /> Request Demo
                    </Link>
                </div>
            )}
        </nav>
    );
}
