"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import PageTransition from '../components/PageTransition';
import {
    Search, MapPin, Star, TrendingUp, ArrowRight, Sparkles, Settings,
    HeartPulse, Briefcase, Scale, Palette, Monitor, BookOpen, Landmark,
    Calendar, Bell, ChevronRight, Users, Award, Calculator, Target, Layers,
    IndianRupee, ChevronDown
} from 'lucide-react';
import { useGlobalSearch } from '../context/SearchContext';
import { POPULAR_INDIAN_CITIES, POPULAR_INDIAN_STATES, STUDENT_TOOLS_CATALOG } from '../lib/searchCatalog';
import './Home.css';

const FAQS = [
    {
        q: 'Are the college fees, seats, and cutoff data on PathUp specific to India?',
        a: 'Yes. PathUp is focused 100% on Indian colleges, universities, entrance exams (JEE Main, JEE Advanced, NEET, KEAM, KCET, CAT, CLAT), and student utilities.',
    },
    {
        q: 'Do I need to sign up to use the Cutoff Predictor or Student Tools?',
        a: 'No. Unlike gated directories, PathUp keeps the Cutoff Predictor, Fee Atlas, College Comparison, and Attendance / CGPA calculators open with zero sign-up barriers.',
    },
    {
        q: 'How does the Attendance 75% Calculator work?',
        a: 'Enter your classes attended and total classes held. It instantly calculates your exact percentage and tells you how many consecutive classes you must attend to hit 75%—or how many you can safely miss.',
    },
];

export default function Home() {
    const router = useRouter();
    const { openSearch } = useGlobalSearch();
    const [heroQuery, setHeroQuery] = useState('');
    const [openFaq, setOpenFaq] = useState(0);

    const streams = [
        { id: 'engineering', label: 'Engineering', count: '3,200+ Colleges', icon: Settings },
        { id: 'medical', label: 'Medical / MBBS', count: '680+ Colleges', icon: HeartPulse },
        { id: 'management', label: 'MBA / Management', count: '1,800+ Colleges', icon: Briefcase },
        { id: 'law', label: 'Law', count: '1,100+ Colleges', icon: Scale },
        { id: 'design', label: 'Design & Arts', count: '540+ Colleges', icon: Palette },
        { id: 'computer', label: 'Computer Science', count: '2,400+ Colleges', icon: Monitor },
        { id: 'arts', label: 'Arts & Humanities', count: '2,900+ Colleges', icon: BookOpen },
        { id: 'commerce', label: 'Commerce & Finance', count: '2,100+ Colleges', icon: Landmark },
    ];

    const feeAtlasDegrees = ['B.Tech', 'MBA', 'BBA', 'BCA', 'MCA', 'M.Tech', 'MBBS', 'B.Arch'];

    const articles = [
        {
            id: 1,
            type: 'Exam Update',
            title: 'JEE Main 2026 Registration & Counselling Dates',
            date: 'Updated 2026',
            image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=600',
            description: 'Track national and state engineering entrance schedules, eligibility, and counselling rounds.',
        },
        {
            id: 2,
            type: 'Career Guide',
            title: 'How to Evaluate College Fees vs. Placement Outcomes',
            date: 'Guide',
            image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=600',
            description: 'Use total program fees, state medians, and verified intake data to shortlist high-ROI colleges.',
        },
    ];

    const notifications = [
        { id: 1, text: 'CUET UG & State Engineering counselling trackers updated', date: 'New', isNew: true },
        { id: 2, text: 'India Fee Atlas launched — filter colleges by course budget', date: 'Feature', isNew: true },
        { id: 3, text: 'Attendance 75% Calculator & CGPA converters live in Tools', date: 'Tools', isNew: false },
        { id: 4, text: 'State Government & Central Scholarship checklists refreshed', date: 'Aid', isNew: false },
    ];

    const handleHeroSearch = (e) => {
        e.preventDefault();
        const q = heroQuery.trim();
        if (q) {
            router.push(`/colleges?name=${encodeURIComponent(q)}`);
        } else {
            openSearch('');
        }
    };

    return (
        <PageTransition>
            <div className="home-page">
                {/* Hero Section */}
                <section className="hero">
                    <div className="bg-shape shape-1"></div>
                    <div className="bg-shape shape-2"></div>
                    <div className="bg-shape shape-3"></div>

                    <div className="container hero-container">
                        <div className="hero-content">
                            <div className="hero-tagline-highlight">
                                <Sparkles size={16} className="tagline-icon" />
                                <span>India&apos;s College Discovery &amp; Student Tools Platform</span>
                            </div>
                            <h1 className="hero-title text-4xl md:text-6xl lg:text-7xl font-bold">
                                Find Indian Colleges. <br />
                                <span className="text-gradient">Run the Numbers.</span>
                            </h1>
                            <p className="hero-description text-base md:text-xl lg:text-2xl mt-4">
                                Compare verified colleges, explore fees by budget, predict cutoffs, and use free student calculators — all in one place.
                            </p>

                            <form className="search-bar" onSubmit={handleHeroSearch}>
                                <Search className="search-icon" size={20} />
                                <input
                                    type="text"
                                    value={heroQuery}
                                    onChange={(e) => setHeroQuery(e.target.value)}
                                    placeholder="Search Indian colleges, courses, or press Ctrl+K..."
                                    className="search-input"
                                    aria-label="Search Indian colleges"
                                />
                                <button type="submit" className="btn-primary search-btn">Search</button>
                            </form>

                            {/* Quick Links Chips */}
                            <div className="quick-links-container">
                                <div className="hero-chip-row">
                                    {[
                                        { label: 'B.Tech', icon: Settings, route: '/colleges?course=B.Tech' },
                                        { label: 'Nursing', icon: HeartPulse, route: '/colleges?course=BSc%20Nursing' },
                                        { label: 'MBA', icon: Briefcase, route: '/colleges?course=MBA' },
                                        { label: 'BCA', icon: Monitor, route: '/colleges?course=BCA' },
                                        { label: 'Fee Atlas', icon: IndianRupee, route: '/fee-atlas' },
                                    ].map((chip) => {
                                        const IconComponent = chip.icon;
                                        return (
                                            <button
                                                key={chip.label}
                                                type="button"
                                                className="quick-link-chip"
                                                onClick={() => router.push(chip.route)}
                                            >
                                                <IconComponent size={14} className="chip-icon" />
                                                <span>{chip.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="hero-quick-actions">
                                <Link href="/predictor" className="btn-elegant-link">
                                    <Target size={18} className="sparkle-icon" />
                                    <span>Try Cutoff Predictor</span>
                                    <ArrowRight size={18} className="arrow-icon" />
                                </Link>
                                <Link href="/tools" className="btn-elegant-link secondary-elegant">
                                    <Calculator size={18} className="calendar-icon" />
                                    <span>Free Student Tools</span>
                                </Link>
                            </div>

                            <div className="hero-stats">
                                <div className="stat">
                                    <h3>10,000+</h3>
                                    <p>Indian Colleges</p>
                                </div>
                                <div className="stat">
                                    <h3>500+</h3>
                                    <p>Entrance Exams</p>
                                </div>
                                <div className="stat">
                                    <h3>100%</h3>
                                    <p>Ungated &amp; Free</p>
                                </div>
                            </div>
                        </div>

                        <div className="hero-image-wrapper">
                            <div className="hero-shape"></div>
                            <div className="hero-glass-card top-card">
                                <div className="card-icon"><TrendingUp size={24} color="var(--color-secondary)" /></div>
                                <div>
                                    <strong>Cutoff &amp; Fee Insights</strong>
                                    <span>Safe · Moderate · Ambitious</span>
                                </div>
                            </div>
                            <div className="hero-glass-card bottom-card">
                                <div className="card-icon"><Calculator size={24} color="var(--color-primary)" /></div>
                                <div>
                                    <strong>Attendance &amp; CGPA</strong>
                                    <span>Instant student calculators</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* India Directory Hubs (Cities & States) */}
                <section className="home-hubs-section">
                    <div className="container">
                        <div className="section-header">
                            <div>
                                <span className="section-subtitle">EXPLORE ACROSS INDIA</span>
                                <h2>Browse by Indian States &amp; Cities</h2>
                            </div>
                            <Link href="/colleges" className="btn-link">All Colleges <ArrowRight size={16} /></Link>
                        </div>

                        <div className="hubs-two-col">
                            <div className="hub-card">
                                <h3><MapPin size={18} color="var(--color-primary)" /> Popular Cities</h3>
                                <div className="hub-pill-grid">
                                    {POPULAR_INDIAN_CITIES.map((city) => (
                                        <Link
                                            key={city}
                                            href={`/colleges?city=${encodeURIComponent(city)}`}
                                            className="hub-pill"
                                        >
                                            {city}
                                        </Link>
                                    ))}
                                </div>
                            </div>

                            <div className="hub-card">
                                <h3><Landmark size={18} color="var(--color-secondary)" /> Top States</h3>
                                <div className="hub-pill-grid">
                                    {POPULAR_INDIAN_STATES.map((st) => (
                                        <Link
                                            key={st}
                                            href={`/colleges?state=${encodeURIComponent(st)}`}
                                            className="hub-pill"
                                        >
                                            {st}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Fee Atlas & Cutoff Predictor Feature Strip */}
                <section className="home-tools-promo">
                    <div className="container">
                        <div className="promo-two-grid">
                            <div className="promo-feature-card">
                                <span className="promo-eyebrow"><IndianRupee size={14} /> INDIA FEE ATLAS</span>
                                <h3>Find Colleges That Fit Your Budget</h3>
                                <p>Slide your annual or total course budget, compare state medians, and filter Government vs. Private colleges.</p>
                                <div className="promo-chip-list">
                                    {feeAtlasDegrees.map((deg) => (
                                        <Link
                                            key={deg}
                                            href={`/fee-atlas?degree=${encodeURIComponent(deg)}`}
                                            className="promo-chip"
                                        >
                                            {deg}
                                        </Link>
                                    ))}
                                </div>
                                <Link href="/fee-atlas" className="promo-cta-link">
                                    Open Fee Atlas <ArrowRight size={16} />
                                </Link>
                            </div>

                            <div className="promo-feature-card">
                                <span className="promo-eyebrow"><Target size={14} /> CUTOFF PREDICTOR</span>
                                <h3>Check Safe, Moderate &amp; Ambitious Matches</h3>
                                <p>Enter your category rank, gender, and home state to shortlist eligible Indian colleges in 3 steps — no login gate.</p>
                                <div className="predictor-steps-mini">
                                    <span>1. Enter Rank</span>
                                    <span>2. Pick Category &amp; State</span>
                                    <span>3. Compare Shortlist</span>
                                </div>
                                <Link href="/predictor" className="promo-cta-link">
                                    Launch Predictor <ArrowRight size={16} />
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Browse by Stream Section */}
                <section className="browse-streams">
                    <div className="container">
                        <div className="section-header">
                            <div>
                                <span className="section-subtitle">EXPLORE BY FIELD</span>
                                <h2>Browse by Stream</h2>
                            </div>
                            <Link href="/colleges" className="btn-link">View All Streams <ArrowRight size={16} /></Link>
                        </div>

                        <div className="stream-grid">
                            {streams.map((stream) => (
                                <div
                                    key={stream.id}
                                    className="stream-card"
                                    onClick={() => router.push(`/colleges?stream=${stream.id}`)}
                                >
                                    <div className="stream-icon-wrapper">
                                        <stream.icon size={36} strokeWidth={1.5} />
                                    </div>
                                    <h3>{stream.label}</h3>
                                    <p>{stream.count}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Free Student Tools Showcase */}
                <section className="home-student-tools">
                    <div className="container">
                        <div className="section-header">
                            <div>
                                <span className="section-subtitle">ZERO-LOGIN UTILITIES</span>
                                <h2>Free Student Calculators &amp; Planners</h2>
                            </div>
                            <Link href="/tools" className="btn-link">All Student Tools <ArrowRight size={16} /></Link>
                        </div>

                        <div className="tools-showcase-grid">
                            {STUDENT_TOOLS_CATALOG.map((tool) => (
                                <Link key={tool.id} href={tool.href} className="tool-showcase-card">
                                    <span className="tool-showcase-tag">{tool.meta}</span>
                                    <h3>{tool.title}</h3>
                                    <p>{tool.subtitle}</p>
                                    <span className="tool-showcase-link">Open Tool <ArrowRight size={14} /></span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                {/* News & Articles Section */}
                <section className="news-section">
                    <div className="container">
                        <div className="section-header">
                            <div>
                                <span className="section-subtitle">STAY UPDATED</span>
                                <h2>Guides &amp; Notifications</h2>
                            </div>
                            <Link href="/guides" className="btn-link">View All Guides <ArrowRight size={16} /></Link>
                        </div>

                        <div className="news-layout">
                            <div className="articles-grid">
                                {articles.map((article) => (
                                    <div key={article.id} className="article-card">
                                        <div className="article-image">
                                            <Image src={article.image} alt={article.title} width={600} height={400} style={{ objectFit: 'cover' }} />
                                            <span className="article-badge">{article.type}</span>
                                        </div>
                                        <div className="article-content">
                                            <div className="article-meta">
                                                <Calendar size={14} /> <span>{article.date}</span>
                                            </div>
                                            <h3>{article.title}</h3>
                                            <p>{article.description}</p>
                                            <Link href="/guides" className="read-more-btn">Read guides <ChevronRight size={16} /></Link>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="notifications-board">
                                <div className="notifications-header">
                                    <h3><Bell size={20} className="bell-icon" /> Latest Updates</h3>
                                </div>
                                <div className="notifications-list">
                                    {notifications.map((note) => (
                                        <div key={note.id} className="notification-item">
                                            <div className="note-indicator">
                                                {note.isNew && <span className="new-dot"></span>}
                                            </div>
                                            <div className="note-content">
                                                <p>{note.text}</p>
                                                <span className="note-time">{note.date}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <Link href="/exams" className="btn-view-all-alerts" style={{ display: 'block', textAlign: 'center' }}>
                                    Explore Entrance Exams
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* FAQ Section */}
                <section className="home-faq-section">
                    <div className="container">
                        <div className="section-header">
                            <div>
                                <span className="section-subtitle">COMMON QUESTIONS</span>
                                <h2>How PathUp Works</h2>
                            </div>
                        </div>
                        <div className="home-faq-list">
                            {FAQS.map((item, idx) => {
                                const open = openFaq === idx;
                                return (
                                    <div key={item.q} className={`home-faq-item ${open ? 'open' : ''}`}>
                                        <button
                                            type="button"
                                            className="home-faq-q"
                                            onClick={() => setOpenFaq(open ? -1 : idx)}
                                        >
                                            <span>{item.q}</span>
                                            <ChevronDown size={18} className={open ? 'rotated' : ''} />
                                        </button>
                                        {open && <p className="home-faq-a">{item.a}</p>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </div>
        </PageTransition>
    );
}
