"use client";
import React from 'react';
import AcadamixNavbar from './AcadamixNavbar';
import AcadamixFooter from './AcadamixFooter';
import '../styles/AcadamixGlobals.css';

/**
 * AcadamixLayout — Wraps institution-facing pages with the dark
 * enterprise navbar + footer instead of the student layout.
 *
 * Usage: Import and wrap your page content inside <AcadamixLayout>.
 * The student Navbar/Footer from AppProviders is hidden via CSS
 * when this layout is active.
 */
export default function AcadamixLayout({ children }) {
    return (
        <div className="ax-app">
            <AcadamixNavbar />
            <main className="ax-main-content">
                {children}
            </main>
            <AcadamixFooter />
        </div>
    );
}
