import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Facebook, Twitter, Instagram, Linkedin, MapPin } from 'lucide-react';
import {
    ACADAMIX_BRAND,
    ACADAMIX_FOOTER_PRODUCT_LINKS,
    ACADAMIX_FOOTER_RESOURCE_LINKS,
    ACADAMIX_FOOTER_STUDENT_LINKS,
    ACADAMIX_LOCATIONS,
} from '../data/acadamixConfig';
import './AcadamixFooter.css';

export default function AcadamixFooter() {
    return (
        <footer className="ax-footer">
            <div className="container ax-footer-container">
                <div className="ax-footer-brand">
                    <Link href="/solutions" className="ax-footer-logo">
                        <Image
                            src={ACADAMIX_BRAND.logo}
                            alt="PathUp Acadamix Logo"
                            width={40}
                            height={40}
                            className="custom-logo"
                        />
                        <div>
                            <span className="ax-footer-name">{ACADAMIX_BRAND.name}</span>
                            <span className="ax-footer-badge">{ACADAMIX_BRAND.badge}</span>
                        </div>
                    </Link>
                    <p className="ax-footer-desc">{ACADAMIX_BRAND.description}</p>
                    <div className="ax-footer-socials">
                        <a href="#" aria-label="Facebook"><Facebook size={18} /></a>
                        <a href="#" aria-label="Twitter"><Twitter size={18} /></a>
                        <a href="#" aria-label="Instagram"><Instagram size={18} /></a>
                        <a href="#" aria-label="LinkedIn"><Linkedin size={18} /></a>
                    </div>
                </div>

                <div className="ax-footer-links">
                    <div className="ax-link-group">
                        <h3>Products</h3>
                        {ACADAMIX_FOOTER_PRODUCT_LINKS.map((l) => (
                            <Link key={l.label} href={l.href}>{l.label}</Link>
                        ))}
                    </div>

                    <div className="ax-link-group">
                        <h3>Resources</h3>
                        {ACADAMIX_FOOTER_RESOURCE_LINKS.map((l) => (
                            <Link key={l.label} href={l.href}>{l.label}</Link>
                        ))}
                    </div>

                    <div className="ax-link-group">
                        <h3>Also from PathUp</h3>
                        {ACADAMIX_FOOTER_STUDENT_LINKS.map((l) => (
                            <Link key={l.label} href={l.href}>{l.label}</Link>
                        ))}
                    </div>

                    <div className="ax-link-group">
                        <h3>Locations</h3>
                        {ACADAMIX_LOCATIONS.map((loc) => (
                            <div key={loc.city} className="ax-loc-row">
                                <MapPin size={14} /><span>{loc.city}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="ax-footer-bottom">
                <p>&copy; {new Date().getFullYear()} PathUp Acadamix. All rights reserved.</p>
                <Link href="/" className="ax-footer-student-link">Visit PathUp for Students →</Link>
            </div>
        </footer>
    );
}
