"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
    Search, X, Building2, Calculator, BookOpen, FileText,
    Target, Layers, Compass, MapPin, Star, ArrowRight, Scale, Check, Loader2
} from 'lucide-react';
import { useGlobalSearch } from '../context/SearchContext';
import { useCompare } from '../context/CompareContext';
import { fetchAPI, searchColleges } from '../lib/api';
import { CORE_V2_PREVIEW } from '../lib/catalogMode';
import { filterLocalSearchItems } from '../lib/searchCatalog';
import './GlobalSearchModal.css';

const CATEGORY_TABS = [
    'Everything',
    'Colleges',
    'Tools',
    'Predictor',
    'Courses',
    'Exams',
    'Guides',
];

const QUICK_SUGGESTIONS = [
    'Attendance 75%',
    'CGPA Calculator',
    'JEE Main',
    'B.Tech',
    'Fee Atlas',
    'NIT',
];

const CATEGORY_ICON = {
    Colleges: Building2,
    Tools: Calculator,
    Predictor: Target,
    Courses: BookOpen,
    Exams: FileText,
    Guides: Compass,
};

function mapCollegeToSearchItem(col) {
    const locationText = col.location || [col.city, col.state].filter(Boolean).join(', ') || 'India';
    return {
        id: `college-${col.id || col.slug}`,
        rawCollege: col,
        title: col.name,
        subtitle: locationText,
        category: 'Colleges',
        href: `/colleges/${col.slug || col.id}`,
        meta: col.ownership_type || col.type || 'Institution',
        rating: col.rating,
        courseCount: col.course_count ?? col.courses?.length ?? 0,
        minFee: col.min_fee,
    };
}

export default function GlobalSearchModal() {
    const router = useRouter();
    const { isOpen, initialQuery, closeSearch } = useGlobalSearch();
    const { isSelected, toggleCollege } = useCompare();

    const [query, setQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('Everything');
    const [collegeResults, setCollegeResults] = useState([]);
    const [verifiedResults, setVerifiedResults] = useState([]);
    const [isSearchingColleges, setIsSearchingColleges] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);

    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            setQuery(initialQuery || '');
            setActiveCategory('Everything');
            setActiveIndex(0);
            const t = setTimeout(() => inputRef.current?.focus(), 20);
            return () => clearTimeout(t);
        }
    }, [isOpen, initialQuery]);

    // Debounced live college search via Meilisearch API
    useEffect(() => {
        if (!isOpen) return;
        const trimmed = query.trim();
        if (!trimmed) {
            setCollegeResults([]);
            setVerifiedResults([]);
            setIsSearchingColleges(false);
            return;
        }

        let cancelled = false;
        setVerifiedResults([]);
        setIsSearchingColleges(true);
        const timer = setTimeout(async () => {
            try {
                const res = await searchColleges(trimmed, { limit: 10 });
                if (cancelled) return;
                const list = Array.isArray(res?.results) ? res.results : [];
                setCollegeResults(list.map(mapCollegeToSearchItem));
                if (CORE_V2_PREVIEW && res?.release) {
                    const params = new URLSearchParams({ q: trimmed, release: res.release, limit: '10' });
                    const courses = await fetchAPI(`/seo/courses/?${params}`);
                    if (!cancelled) setVerifiedResults((courses?.results || []).map(course => ({
                        id: `verified-course-${course.id}`, title: course.name, subtitle: course.degree,
                        category: 'Courses', href: course.canonical_path, meta: 'Verified course',
                    })));
                }
            } catch {
                if (!cancelled) setCollegeResults([]);
            } finally {
                if (!cancelled) setIsSearchingColleges(false);
            }
        }, 220);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query, isOpen]);

    const localResults = useMemo(() => filterLocalSearchItems(query), [query]);

    const allItems = useMemo(() => {
        const editorial = CORE_V2_PREVIEW ? localResults.filter(item => !verifiedResults.some(row => row.href === item.href))
            .map(item => item.category === 'Courses' ? { ...item, meta: 'Editorial guide' } : item) : localResults;
        return [...collegeResults, ...verifiedResults, ...editorial];
    }, [collegeResults, verifiedResults, localResults]);

    const categoryCounts = useMemo(() => {
        const counts = { Everything: allItems.length };
        for (const tab of CATEGORY_TABS) {
            if (tab !== 'Everything') {
                counts[tab] = allItems.filter((item) => item.category === tab).length;
            }
        }
        return counts;
    }, [allItems]);

    const visibleItems = useMemo(() => {
        if (activeCategory === 'Everything') return allItems;
        return allItems.filter((item) => item.category === activeCategory);
    }, [allItems, activeCategory]);

    useEffect(() => {
        setActiveIndex(0);
    }, [activeCategory, query]);

    const selectedItem = visibleItems[activeIndex] || visibleItems[0] || null;

    const navigateTo = (item) => {
        if (!item?.href) return;
        closeSearch();
        router.push(item.href);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (visibleItems.length ? (prev + 1) % visibleItems.length : 0));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((prev) =>
                visibleItems.length ? (prev - 1 + visibleItems.length) % visibleItems.length : 0
            );
        } else if (e.key === 'Enter' && selectedItem) {
            e.preventDefault();
            navigateTo(selectedItem);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="gsearch-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Search PathUp"
            onClick={(e) => {
                if (e.target === e.currentTarget) closeSearch();
            }}
        >
            <div className="gsearch-modal" onKeyDown={handleKeyDown}>
                {/* Search Input Header */}
                <div className="gsearch-header">
                    <Search size={20} className="gsearch-input-icon" />
                    <input
                        ref={inputRef}
                        type="text"
                        className="gsearch-input"
                        placeholder="Search Indian colleges, courses, entrance exams, or tools..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        aria-label="Search all PathUp content"
                    />
                    {isSearchingColleges && <Loader2 size={18} className="gsearch-spinner animate-spin" />}
                    {query && (
                        <button
                            type="button"
                            className="gsearch-clear-btn"
                            onClick={() => setQuery('')}
                            aria-label="Clear search"
                        >
                            Clear
                        </button>
                    )}
                    <button
                        type="button"
                        className="gsearch-close-btn"
                        onClick={closeSearch}
                        aria-label="Close search modal"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Category Filter Pills */}
                <div className="gsearch-tabs" role="tablist" aria-label="Search categories">
                    {CATEGORY_TABS.map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            role="tab"
                            aria-selected={activeCategory === tab}
                            className={`gsearch-tab ${activeCategory === tab ? 'active' : ''}`}
                            onClick={() => setActiveCategory(tab)}
                        >
                            <span>{tab}</span>
                            <span className="gsearch-tab-count">{categoryCounts[tab] || 0}</span>
                        </button>
                    ))}
                </div>

                {/* Quick Suggestions when empty */}
                {!query.trim() && (
                    <div className="gsearch-suggestions">
                        <span className="gsearch-suggestions-label">Popular:</span>
                        {QUICK_SUGGESTIONS.map((term) => (
                            <button
                                key={term}
                                type="button"
                                className="gsearch-suggestion-chip"
                                onClick={() => setQuery(term)}
                            >
                                {term}
                            </button>
                        ))}
                    </div>
                )}

                {/* Split-Pane Body */}
                <div className="gsearch-body">
                    <div className="gsearch-list" role="listbox">
                        {visibleItems.length === 0 ? (
                            <div className="gsearch-empty">
                                <Search size={32} />
                                <p>No matches found for &ldquo;{query}&rdquo;.</p>
                                <span>Try searching a college name, degree (B.Tech, MBA), or tool (Attendance, CGPA).</span>
                            </div>
                        ) : (
                            visibleItems.map((item, idx) => {
                                const Icon = CATEGORY_ICON[item.category] || Search;
                                const isActive = idx === activeIndex;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        role="option"
                                        aria-selected={isActive}
                                        className={`gsearch-item ${isActive ? 'active' : ''}`}
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onClick={() => navigateTo(item)}
                                    >
                                        <span className="gsearch-item-icon">
                                            <Icon size={17} />
                                        </span>
                                        <span className="gsearch-item-text">
                                            <span className="gsearch-item-title">{item.title}</span>
                                            {item.subtitle && (
                                                <span className="gsearch-item-sub">{item.subtitle}</span>
                                            )}
                                        </span>
                                        <span className="gsearch-item-badge">{item.category}</span>
                                    </button>
                                );
                            })
                        )}
                    </div>

                    {/* Right Preview Pane */}
                    <div className="gsearch-preview">
                        {selectedItem ? (
                            <div className="gsearch-preview-card">
                                <div className="gsearch-preview-top">
                                    <span className="gsearch-preview-tag">{selectedItem.category}</span>
                                    {selectedItem.meta && (
                                        <span className="gsearch-preview-meta">{selectedItem.meta}</span>
                                    )}
                                </div>

                                <h3 className="gsearch-preview-title">{selectedItem.title}</h3>
                                {selectedItem.subtitle && (
                                    <p className="gsearch-preview-sub">
                                        {selectedItem.category === 'Colleges' && <MapPin size={14} />}
                                        <span>{selectedItem.subtitle}</span>
                                    </p>
                                )}

                                {selectedItem.category === 'Colleges' && (
                                    <div className="gsearch-preview-stats">
                                        {selectedItem.rating && (
                                            <div className="gsearch-stat-pill">
                                                <Star size={14} />
                                                <span>{selectedItem.rating} Rating</span>
                                            </div>
                                        )}
                                        {selectedItem.courseCount > 0 && (
                                            <div className="gsearch-stat-pill">
                                                <BookOpen size={14} />
                                                <span>{selectedItem.courseCount} Courses</span>
                                            </div>
                                        )}
                                        {selectedItem.minFee && (
                                            <div className="gsearch-stat-pill">
                                                <span>From ₹{parseInt(selectedItem.minFee, 10).toLocaleString('en-IN')}/yr</span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="gsearch-preview-actions">
                                    <button
                                        type="button"
                                        className="gsearch-open-btn"
                                        onClick={() => navigateTo(selectedItem)}
                                    >
                                        <span>
                                            {selectedItem.category === 'Colleges'
                                                ? 'Open College'
                                                : selectedItem.category === 'Tools'
                                                    ? 'Launch Tool'
                                                    : 'Open Page'}
                                        </span>
                                        <ArrowRight size={16} />
                                    </button>

                                    {selectedItem.rawCollege && (
                                        <button
                                            type="button"
                                            className={`gsearch-compare-btn ${
                                                isSelected(selectedItem.rawCollege.id ?? selectedItem.rawCollege.slug)
                                                    ? 'active'
                                                    : ''
                                            }`}
                                            onClick={() => toggleCollege(selectedItem.rawCollege)}
                                        >
                                            {isSelected(selectedItem.rawCollege.id ?? selectedItem.rawCollege.slug) ? (
                                                <>
                                                    <Check size={15} />
                                                    <span>In Compare</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Scale size={15} />
                                                    <span>Add to Compare</span>
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="gsearch-preview-empty">
                                Select a result to preview details
                            </div>
                        )}
                    </div>
                </div>

                {/* Keyboard Legend Footer */}
                <div className="gsearch-footer">
                    <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
                    <span><kbd>Enter</kbd> Open</span>
                    <span><kbd>Esc</kbd> Close</span>
                </div>
            </div>
        </div>
    );
}
