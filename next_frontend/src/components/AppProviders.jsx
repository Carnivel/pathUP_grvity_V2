"use client";
import React from 'react';
import { usePathname } from 'next/navigation';
import { CompareProvider } from '../context/CompareContext';
import { SearchProvider } from '../context/SearchContext';
import Navbar from './Navbar';
import Footer from './Footer';
import GlobalSearchModal from './GlobalSearchModal';
import CompareBasketBar from './CompareBasketBar';
import AcadamixLayout from '../pathup_Acadamix/components/AcadamixLayout';

const INSTITUTION_ROUTES = ['/solutions', '/campus'];
const STUDIO_ROUTES = ['/studio'];

export default function AppProviders({ children }) {
    const pathname = usePathname() || '';
    const isInstitutionRoute = INSTITUTION_ROUTES.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`)
    );
    const isStudioRoute = STUDIO_ROUTES.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`)
    );

    if (isStudioRoute) {
        return <>{children}</>;
    }

    return (
        <CompareProvider>
            <SearchProvider>
                {isInstitutionRoute ? (
                    <AcadamixLayout>{children}</AcadamixLayout>
                ) : (
                    <div className="app">
                        <Navbar />
                        <main className="main-content">
                            {children}
                        </main>
                        <Footer />
                        <GlobalSearchModal />
                        <CompareBasketBar />
                    </div>
                )}
            </SearchProvider>
        </CompareProvider>
    );
}
