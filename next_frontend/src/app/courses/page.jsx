"use client";
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import PageTransition from '../../components/PageTransition';
import { 
    Settings, Stethoscope, Palette, FlaskConical, TrendingUp, Scale, GraduationCap, 
    Search, ChevronRight, ChevronDown, Check, HelpCircle, BookOpen, Clock, Activity, Coins
} from 'lucide-react';
import { streams, courses } from '../../data/coursesData';
import { fetchAPI } from '../../lib/api';
import { CORE_V2_PREVIEW } from '../../lib/catalogMode';
import CourseCompareModal from '../../components/CourseCompareModal';
import './Courses.css';

// Map stream IDs to Lucide Icons & color accents
const streamIcons = {
    engineering: Settings,
    medical: Stethoscope,
    arts: Palette,
    science: FlaskConical,
    commerce: Coins,
    law: Scale,
};

const streamColors = {
    engineering: "#1f3d2b",
    medical: "#10B981",
    arts: "#a67c52",
    science: "#2e5940",
    commerce: "#F59E0B",
    law: "#6B7280",
};

const CoursesInner = () => {
    const searchParams = useSearchParams();
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedStreams, setExpandedStreams] = useState({});
    const [selectedCourses, setSelectedCourses] = useState([]);
    const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
    const [activeFaq, setActiveFaq] = useState(null);
    const [verified, setVerified] = useState(null);

    useEffect(() => {
        if (!CORE_V2_PREVIEW) return;
        let active = true;
        const query = new URLSearchParams({ q: searchTerm, limit: '30' });
        fetchAPI(`/seo/courses/?${query}`).then(result => {
            if (active) setVerified(result || { _error: true });
        });
        return () => { active = false; };
    }, [searchTerm]);

    useEffect(() => {
        const search = searchParams.get('search');
        if (search) {
            setSearchTerm(search);
        }
    }, [searchParams]);

    // Normalize text: lowercase + strip punctuation
    const normalize = (text) => text.toLowerCase().replace(/[.\-()\/,]+/g, '').replace(/\s+/g, ' ').trim();

    // Filter courses based on search term
    const filteredCourses = courses.filter(course => {
        const searchKeywords = normalize(searchTerm).split(/[\s,&|]+/).filter(k => k.length > 0);
        if (searchKeywords.length === 0) return true;

        return searchKeywords.some(keyword =>
            normalize(course.name).includes(keyword) ||
            normalize(course.degree).includes(keyword) ||
            (course.highlights && course.highlights.some(h => normalize(h).includes(keyword)))
        );
    });

    // Handle course select for comparison
    const handleCourseSelect = (course, e) => {
        e.preventDefault();
        const isSelected = selectedCourses.some(c => c.id === course.id);

        if (isSelected) {
            setSelectedCourses(selectedCourses.filter(c => c.id !== course.id));
        } else if (selectedCourses.length < 3) {
            setSelectedCourses([...selectedCourses, course]);
        } else {
            alert("You can compare up to 3 courses at a time.");
        }
    };

    // Toggle stream course list expand/collapse
    const toggleStreamExpand = (streamId) => {
        setExpandedStreams(prev => ({
            ...prev,
            [streamId]: !prev[streamId]
        }));
    };

    // Toggle FAQ item collapse
    const toggleFaq = (index) => {
        setActiveFaq(activeFaq === index ? null : index);
    };

    // FAQ list data
    const faqs = [
        {
            q: "Which course should I pursue after 12th to get a high salary?",
            a: "Candidates can pursue top medical (MBBS), engineering (B.Tech in Computer Science), management (BBA/IPM), or law courses to increase their chances of securing high-paying job profiles. Choosing a path that aligns with your aptitude and academic interests is key."
        },
        {
            q: "What are the general eligibility criteria for Science courses after 12th?",
            a: "Typically, candidates must have completed 10+2 with Physics and Chemistry as compulsory subjects, alongside Mathematics (PCM) or Biology (PCB) with a minimum of 50% to 60% aggregate marks from a recognized board. Entrance tests like JEE or NEET are required for top-tier colleges."
        },
        {
            q: "Can Commerce students apply for computer science or management degrees?",
            a: "Yes! Commerce students are fully eligible to apply for BBA (Bachelor of Business Administration), BBM, and BCA (Bachelor of Computer Applications) courses. Some universities require Mathematics in 12th as a prerequisite for BCA or B.Com (Hons) programs."
        },
        {
            q: "What is the difference between BE and B.Tech?",
            a: "BE (Bachelor of Engineering) is generally more theoretical and covers core foundational concepts, whereas B.Tech (Bachelor of Technology) focuses more on practical application, lab work, and modern technical engineering methodologies. Both degrees hold equivalent value in the job market."
        },
        {
            q: "Is CUET mandatory for admissions in Delhi University after 12th?",
            a: "Yes, admission to all undergraduate courses at Delhi University (DU) and most other Central Universities is now strictly based on merit ranks obtained in the Common University Entrance Test (CUET UG)."
        }
    ];

    // Filtered streams that contain matching search results
    const activeStreams = streams.filter(stream => {
        if (stream.id === 'all') return false;
        const streamCourses = filteredCourses.filter(c => c.stream === stream.id);
        return streamCourses.length > 0;
    });

    return (
        <>
            <PageTransition>
                <div className="courses-page">
                    {/* Hero Section */}
                    <section className="courses-hero">
                        <div className="container">
                            <div className="courses-hero-content">
                                <h1>List of Top Courses After 12th</h1>
                                <p className="subtitle">
                                    Compare duration, fees, eligibility, and career options across multiple streams (Science, Commerce, Arts) to choose the best pathway after 10+2.
                                </p>

                                <div className="courses-search-bar">
                                    <Search className="icon" size={20} />
                                    <input
                                        type="text"
                                        placeholder="Search courses (e.g. B.Tech, B.Sc, BBA, Arts)..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Quick Facts Section */}
                    {!CORE_V2_PREVIEW && <section className="quick-facts">
                        <div className="quick-facts-card">
                            <h3>Courses After 12th: Quick Facts</h3>
                            <div className="quick-facts-grid">
                                <div className="fact-item">
                                    <span className="fact-label">Available Programs</span>
                                    <span className="fact-value">800+ Undergraduate & Diploma Options</span>
                                </div>
                                <div className="fact-item">
                                    <span className="fact-label">Top Stream Categories</span>
                                    <span className="fact-value">Science (PCM/PCB), Commerce, Arts, Law</span>
                                </div>
                                <div className="fact-item">
                                    <span className="fact-label">Admission Pathways</span>
                                    <span className="fact-value">Merit-Based or Entrance Exams (JEE, NEET, CUET)</span>
                                </div>
                                <div className="fact-item">
                                    <span className="fact-label">Average Annual Fee</span>
                                    <span className="fact-value">₹10,000 - ₹5,00,000 (Varies by Institute)</span>
                                </div>
                            </div>
                        </div>
                    </section>}

                    {/* Main Stream Cards Listing */}
                    <main className="courses-container">
                        {CORE_V2_PREVIEW && <section className="mb-6 rounded-lg border p-5">
                            <h2>Verified course catalog</h2>
                            {verified?._error && <p role="status">The verified catalog is temporarily unavailable.</p>}
                            {verified?.results?.length === 0 && !verified?._error && <p>No verified courses match.</p>}
                            <ul>
                                {verified?.results?.map(item => <li key={item.id}>
                                    <Link href={item.canonical_path}>{item.name}</Link>
                                    {' · '}{item.total_colleges} verified colleges
                                </li>)}
                            </ul>
                            <h2>Editorial course guides</h2>
                        </section>}
                        {activeStreams.length > 0 ? (
                            activeStreams.map(stream => {
                                const streamCourses = filteredCourses.filter(c => c.stream === stream.id);
                                const isExpanded = !!expandedStreams[stream.id];
                                const visibleCourses = isExpanded ? streamCourses : streamCourses.slice(0, 4);
                                const IconComponent = streamIcons[stream.id] || GraduationCap;
                                const accentColor = streamColors[stream.id] || "#1f3d2b";

                                return (
                                    <div 
                                        key={stream.id} 
                                        className="stream-card"
                                        style={{ '--accent': accentColor }}
                                    >
                                        {/* Left Identity Section */}
                                        <div className="stream-card-left">
                                            <div className="stream-icon-container" style={{ color: accentColor }}>
                                                <IconComponent size={36} strokeWidth={1.8} />
                                            </div>
                                            <h2 className="stream-title">{stream.label}</h2>
                                        </div>

                                        {/* Right Courses Listing Section */}
                                        <div className="stream-card-right">
                                            <div className="courses-list">
                                                {visibleCourses.map(course => {
                                                    const isSelected = selectedCourses.some(c => c.id === course.id);
                                                    return (
                                                        <div key={course.id} className="course-row">
                                                            <div className="course-info-block">
                                                                <Link 
                                                                    href={`/courses/${course.id}`} 
                                                                    className="course-title-link"
                                                                >
                                                                    {course.name}
                                                                </Link>
                                                                
                                                                <div className="course-action-row">
                                                                    <Link 
                                                                        href={`/courses/${course.id}#overview`} 
                                                                        className="course-text-link"
                                                                    >
                                                                        Course Overview
                                                                    </Link>
                                                                    <Link 
                                                                        href={`/courses/${course.id}#careers`} 
                                                                        className="course-text-link"
                                                                    >
                                                                        Career Options & Jobs
                                                                    </Link>
                                                                    <Link 
                                                                        href={`/courses/${course.id}#roadmap`} 
                                                                        className="course-text-link"
                                                                    >
                                                                        Syllabus
                                                                    </Link>
                                                                    
                                                                    <Link 
                                                                        href={`/courses/${course.id}`} 
                                                                        className="btn-apply-now"
                                                                    >
                                                                        Apply Now
                                                                    </Link>

                                                                    <label className={`compare-checkbox-label ${isSelected ? 'selected' : ''}`} onClick={(e) => handleCourseSelect(course, e)}>
                                                                        <input 
                                                                            type="checkbox"
                                                                            checked={isSelected}
                                                                            onChange={() => {}} // handled by click
                                                                        />
                                                                        Compare
                                                                    </label>
                                                                </div>
                                                            </div>

                                                            {/* Right Metadata badges */}
                                                            <div className="course-meta-block">
                                                                <span className="meta-badge duration">
                                                                    • {course.duration.toUpperCase()}
                                                                </span>
                                                                <span className="meta-badge type">
                                                                    • Full Time
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Expand/Collapse Footer */}
                                            {streamCourses.length > 4 && (
                                                <div className="stream-card-footer">
                                                    <button 
                                                        className="btn-view-all"
                                                        onClick={() => toggleStreamExpand(stream.id)}
                                                    >
                                                        {isExpanded ? "Show Less" : "View All Courses"}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div style={{ textAlign: 'center', padding: '50px', background: '#fff', borderRadius: '12px', border: '1px solid #e7eaf0' }}>
                                <GraduationCap size={48} style={{ color: '#94a3b8', marginBottom: '10px' }} />
                                <h3>No courses found matching your query</h3>
                                <p style={{ color: '#64748b' }}>Try broadening your search keywords or checking spelling</p>
                            </div>
                        )}
                    </main>

                    {/* FAQ Accordion Section */}
                    <section className="faq-section">
                        <h2>Courses After 12th: FAQs</h2>
                        <div className="faq-container">
                            {faqs.map((faq, index) => {
                                const isActive = activeFaq === index;
                                return (
                                    <div 
                                        key={index} 
                                        className={`faq-item ${isActive ? 'active' : ''}`}
                                    >
                                        <button 
                                            className="faq-header"
                                            onClick={() => toggleFaq(index)}
                                        >
                                            <span className="faq-question">{faq.q}</span>
                                            <ChevronDown size={18} className="faq-icon" />
                                        </button>
                                        <div className="faq-body">
                                            <p className="faq-answer">{faq.a}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>
            </PageTransition>

            {/* Floating Compare Action Bar */}
            {selectedCourses.length > 0 && (
                <div className="compare-action-bar">
                    <div className="compare-info">
                        <div className="compare-count">{selectedCourses.length}</div>
                        <div className="compare-text-details">
                            <strong>Courses Selected</strong>
                            <span>Compare up to 3 courses side-by-side.</span>
                        </div>
                    </div>
                    <div className="compare-actions">
                        <button className="btn-clear-compare" onClick={() => setSelectedCourses([])}>
                            Clear
                        </button>
                        <button
                            className="btn-submit-compare"
                            onClick={() => setIsCompareModalOpen(true)}
                            disabled={selectedCourses.length < 2}
                        >
                            Compare Now
                        </button>
                    </div>
                </div>
            )}

            {/* Compare Modal */}
            {isCompareModalOpen && (
                <CourseCompareModal
                    courses={selectedCourses}
                    onClose={() => setIsCompareModalOpen(false)}
                    onRemoveCourse={(id) => setSelectedCourses(selectedCourses.filter(c => c.id !== id))}
                />
            )}
        </>
    );
};

const Courses = () => {
    return (
        <Suspense fallback={<div style={{ padding: '100px', textAlign: 'center' }}>Loading Courses...</div>}>
            <CoursesInner />
        </Suspense>
    );
};

export default Courses;
