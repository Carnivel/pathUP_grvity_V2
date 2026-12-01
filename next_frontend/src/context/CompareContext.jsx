"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'pathup_compare_basket_v1';
const MAX_COMPARE_COLLEGES = 5;

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
    const [comparedColleges, setComparedColleges] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setComparedColleges(parsed.slice(0, MAX_COMPARE_COLLEGES));
                }
            }
        } catch {
            // Ignore malformed storage
        } finally {
            setHydrated(true);
        }
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(comparedColleges));
        } catch {
            // Ignore quota errors
        }
    }, [comparedColleges, hydrated]);

    const getKey = (college) => college?.id ?? college?.slug;

    const isSelected = useCallback((idOrSlug) => {
        if (idOrSlug === undefined || idOrSlug === null) return false;
        return comparedColleges.some((c) => c.id === idOrSlug || c.slug === idOrSlug);
    }, [comparedColleges]);

    const addCollege = useCallback((college) => {
        if (!college) return { added: false, reason: 'invalid' };
        let status = { added: false, reason: '' };
        setComparedColleges((prev) => {
            const key = getKey(college);
            if (prev.some((c) => getKey(c) === key)) {
                status = { added: false, reason: 'exists' };
                return prev;
            }
            if (prev.length >= MAX_COMPARE_COLLEGES) {
                status = { added: false, reason: 'limit' };
                return prev;
            }
            status = { added: true, reason: '' };
            return [...prev, college];
        });
        return status;
    }, []);

    const removeCollege = useCallback((idOrSlug) => {
        setComparedColleges((prev) => prev.filter((c) => c.id !== idOrSlug && c.slug !== idOrSlug));
    }, []);

    const toggleCollege = useCallback((college) => {
        if (!college) return { added: false, reason: 'invalid' };
        const key = getKey(college);
        let outcome = { added: false, reason: '' };
        setComparedColleges((prev) => {
            const exists = prev.some((c) => getKey(c) === key);
            if (exists) {
                outcome = { added: false, reason: 'removed' };
                return prev.filter((c) => getKey(c) !== key);
            }
            if (prev.length >= MAX_COMPARE_COLLEGES) {
                outcome = { added: false, reason: 'limit' };
                return prev;
            }
            outcome = { added: true, reason: 'added' };
            return [...prev, college];
        });
        return outcome;
    }, []);

    const clearColleges = useCallback(() => {
        setComparedColleges([]);
        setIsModalOpen(false);
    }, []);

    const openCompare = useCallback(() => setIsModalOpen(true), []);
    const closeCompare = useCallback(() => setIsModalOpen(false), []);

    return (
        <CompareContext.Provider
            value={{
                comparedColleges,
                maxColleges: MAX_COMPARE_COLLEGES,
                isSelected,
                addCollege,
                removeCollege,
                toggleCollege,
                clearColleges,
                isModalOpen,
                openCompare,
                closeCompare,
            }}
        >
            {children}
        </CompareContext.Provider>
    );
}

export function useCompare() {
    const ctx = useContext(CompareContext);
    if (!ctx) {
        throw new Error('useCompare must be used inside CompareProvider');
    }
    return ctx;
}
