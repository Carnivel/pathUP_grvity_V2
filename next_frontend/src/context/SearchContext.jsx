"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const SearchContext = createContext(null);

export function SearchProvider({ children }) {
    const [isOpen, setIsOpen] = useState(false);
    const [initialQuery, setInitialQuery] = useState('');

    const openSearch = useCallback((query = '') => {
        if (typeof query === 'string') {
            setInitialQuery(query);
        }
        setIsOpen(true);
    }, []);

    const closeSearch = useCallback(() => {
        setIsOpen(false);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            } else if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return (
        <SearchContext.Provider value={{ isOpen, initialQuery, openSearch, closeSearch }}>
            {children}
        </SearchContext.Provider>
    );
}

export function useGlobalSearch() {
    const ctx = useContext(SearchContext);
    if (!ctx) {
        throw new Error('useGlobalSearch must be used inside SearchProvider');
    }
    return ctx;
}
