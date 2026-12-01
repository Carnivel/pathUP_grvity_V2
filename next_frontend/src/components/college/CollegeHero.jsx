"use client";
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { MapPin, Star, Building, CheckCircle, ArrowLeft, Image as ImageIcon, Heart } from 'lucide-react';

export default function CollegeHero({ college, onViewGallery }) {
    const router = useRouter();
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 20) {
                setIsScrolled(true);
            } else {
                setIsScrolled(false);
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const hasRealImages = Array.isArray(college.images) && college.images.length > 0;
    const galleryImages = hasRealImages ? college.images.map((img) => img.image) : [];
    const imageCount = galleryImages.length;

    const logoUrl = college.logo_url || college.logo || null;
    const accreditations = Array.isArray(college.accreditations) ? college.accreditations : [];

    // Dynamic grid layout based on the number of images
    const getGridStyle = () => {
        if (imageCount <= 1) return { gridTemplateColumns: '1fr', gridTemplateRows: '360px' };
        if (imageCount === 2) return { gridTemplateColumns: '1fr 1fr', gridTemplateRows: '360px' };
        if (imageCount === 3) return { gridTemplateColumns: '2fr 1fr', gridTemplateRows: '180px 180px' };
        return { gridTemplateColumns: '2fr 1fr 1fr', gridTemplateRows: '180px 180px' }; // 4+
    };

    const renderGallery = () => {
        if (!hasRealImages) {
            return (
                <div style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.75rem',
                    background: 'linear-gradient(135deg, #1a3525 0%, #102217 100%)',
                    borderRadius: '12px',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: '#d9cbb0',
                    textAlign: 'center',
                    padding: '2rem',
                }}>
                    <Building size={44} strokeWidth={1.5} color="#a67c52" />
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem', color: '#f6f1e5' }}>
                        {college.name}
                    </p>
                    <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
                        Campus gallery photos have not been uploaded yet.
                    </span>
                </div>
            );
        }

        if (imageCount === 1) {
            return (
                <div style={{ position: 'relative', gridRow: '1 / 3' }}>
                    <img src={galleryImages[0]} alt={`${college.name} campus`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }} />
                    {photoCountButton}
                </div>
            );
        }

        if (imageCount === 2) {
            return (
                <>
                    <div style={{ position: 'relative' }}>
                        <img src={galleryImages[0]} alt={`${college.name} campus`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px 0 0 12px' }} />
                    </div>
                    <div style={{ position: 'relative' }}>
                        <img src={galleryImages[1]} alt={`${college.name} building`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0 12px 12px 0' }} />
                        {photoCountButton}
                    </div>
                </>
            );
        }

        if (imageCount === 3) {
            return (
                <>
                    <div style={{ position: 'relative', gridRow: '1 / 3' }}>
                        <img src={galleryImages[0]} alt={`${college.name} campus`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px 0 0 12px' }} />
                    </div>
                    <div style={{ position: 'relative' }}>
                        <img src={galleryImages[1]} alt={`${college.name} building`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0 12px 0 0' }} />
                    </div>
                    <div style={{ position: 'relative' }}>
                        <img src={galleryImages[2]} alt={`${college.name} campus life`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0 0 12px 0' }} />
                        {photoCountButton}
                    </div>
                </>
            );
        }

        // 4+ images (default layout)
        return (
            <>
                <div style={{ position: 'relative', gridRow: '1 / 3' }}>
                    <img src={galleryImages[0]} alt={`${college.name} campus`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px 0 0 12px' }} />
                </div>
                <div style={{ position: 'relative' }}>
                    <img src={galleryImages[1]} alt={`${college.name} building`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ position: 'relative' }}>
                    <img src={galleryImages[2]} alt={`${college.name} campus life`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0 12px 0 0' }} />
                </div>
                <div style={{ position: 'relative', gridColumn: '2 / 4' }}>
                    <img src={galleryImages[3]} alt={`${college.name} library`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0 0 12px 0' }} />
                    {photoCountButton}
                </div>
            </>
        );
    };

    const backButton = (
        <button 
            onClick={() => router.back()}
            style={{
                position: 'fixed',
                top: isScrolled ? '100px' : '100px', 
                bottom: 'auto',
                left: '24px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: isScrolled ? '0' : '10px', 
                background: isScrolled ? 'rgba(15, 23, 42, 0.95)' : 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.15)', color: 'white',
                padding: isScrolled ? '14px' : '10px 20px',
                borderRadius: isScrolled ? '50%' : '12px',
                width: isScrolled ? '54px' : 'auto',
                height: isScrolled ? '54px' : 'auto',
                fontSize: '0.95rem',
                fontWeight: '800', cursor: 'pointer', transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                zIndex: 9999, 
                boxShadow: isScrolled ? '0 10px 40px rgba(0,0,0,0.4)' : '0 4px 12px rgba(0,0,0,0.2)',
                letterSpacing: '0.01em',
                overflow: 'hidden'
            }}
            className="dynamic-back-btn"
        >
            <ArrowLeft size={isScrolled ? 24 : 18} strokeWidth={3} />
            {!isScrolled && <span style={{ whiteSpace: 'nowrap' }}>Back</span>}
        </button>
    );

    const photoCountButton = (
        <button 
            onClick={() => onViewGallery && onViewGallery()}
            style={{
            position: 'absolute', bottom: '20px', right: '20px',
            display: 'flex', alignItems: 'center', gap: '8px',
            background: 'white', color: '#14291c', border: 'none',
            padding: '10px 20px', borderRadius: '8px', fontSize: '0.9rem',
            fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}>
            <ImageIcon size={18} /> View All {imageCount} Photos
        </button>
    );

    return (
        <div className="college-hero-section" style={{ background: '#14291c', color: 'white', position: 'relative' }}>
            {/* Gallery Grid Header */}
            <div className="hero-gallery-grid" style={{
                display: 'grid',
                ...getGridStyle(),
                gap: '8px',
                padding: '8px',
                height: '400px',
                overflow: 'hidden'
            }}>
                {renderGallery()}
            </div>
            {backButton}

            {/* Info Container */}
            <div className="container" style={{ position: 'relative', zIndex: 10, padding: '2.5rem 1.5rem 4rem 1.5rem', marginTop: '-40px' }}>
                <div style={{ 
                    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '2rem',
                    background: 'linear-gradient(to top, #14291c 70%, transparent 100%)',
                    borderRadius: '16px'
                }}>
                    <div style={{ flex: '1 1 600px' }}>
                        {/* Logo + Name Row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                            {logoUrl ? (
                                <div style={{
                                    width: '64px', height: '64px', borderRadius: '14px',
                                    background: 'white', border: '3px solid rgba(255,255,255,0.2)',
                                    boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                                    overflow: 'hidden', flexShrink: 0
                                }}>
                                    <img src={logoUrl} alt={`${college.name} logo`} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }} />
                                </div>
                            ) : (
                                <div style={{
                                    width: '64px', height: '64px', borderRadius: '14px',
                                    background: '#1f3d2b', border: '3px solid rgba(255,255,255,0.1)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0
                                }}>
                                    <Building size={28} color="#64748B" />
                                </div>
                            )}
                            <div>
                                <div className="hero-top-meta" style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                    <span style={{ padding: '6px 12px', background: '#2D313A', color: '#d9cbb0', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '800', letterSpacing: '0.5px' }}>
                                        {college.ownership_type?.toUpperCase() || 'INSTITUTION'}
                                    </span>
                                    {college.rating ? (
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', background: 'rgba(245, 158, 11, 0.15)', color: '#FCD34D', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '800' }}>
                                            <Star size={14} fill="currentColor" /> {college.rating} / 5 Rating
                                        </span>
                                    ) : null}
                                    {accreditations.map((acc, idx) => (
                                        <span key={acc.id || idx} style={{ padding: '6px 12px', border: '1px solid #334155', color: '#e8dcc4', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700' }}>
                                            {acc.body_name}{acc.grade ? ` (${acc.grade})` : ''}
                                        </span>
                                    ))}
                                </div>
                                <h1 className="editorial-title" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.5rem)', fontWeight: '800', marginBottom: '0.3rem', lineHeight: '1.1', letterSpacing: '-0.02em', color: '#FFFFFF' }}>
                                    {college.name}
                                </h1>
                            </div>
                        </div>

                        {college.university?.name && (
                            <h2 className="editorial-subtitle" style={{ fontSize: '1.1rem', color: '#94A3B8', marginBottom: '1.5rem', fontWeight: '500' }}>
                                Affiliated to <span style={{ color: '#d9cbb0' }}>{college.university.name}</span>
                            </h2>
                        )}

                        <div className="hero-bottom-meta" style={{ display: 'flex', gap: '1.5rem', color: '#d9cbb0', flexWrap: 'wrap', fontWeight: '500', fontSize: '0.95rem' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <MapPin size={18} color="#94A3B8" /> {[college.city, college.state].filter(Boolean).join(', ') || 'Location not listed'}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Building size={18} color="#94A3B8" /> Est. {college.established_year || 'N/A'}
                            </span>
                            {college.aicte_id && (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10B981' }}>
                                    <CheckCircle size={18} /> AICTE ID: {college.aicte_id}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                @media (max-width: 900px) {
                    .hero-gallery-grid {
                        grid-template-columns: 1fr !important;
                        grid-template-rows: 300px !important;
                        height: 300px !important;
                        gap: 0 !important;
                    }
                    .hero-gallery-grid > div:not(:first-child) {
                        display: none;
                    }
                    .hero-gallery-grid img {
                        border-radius: 0 !important;
                    }
                }

                .dynamic-back-btn:hover {
                    background: #14291c !important;
                    transform: scale(1.1) translateX(4px) !important;
                    box-shadow: 0 25px 60px rgba(0,0,0,0.6) !important;
                    border-color: rgba(255,255,255,0.3) !important;
                }
                
                .dynamic-back-btn:active {
                    transform: scale(0.92) !important;
                }
            `}</style>
        </div>
    );
}
