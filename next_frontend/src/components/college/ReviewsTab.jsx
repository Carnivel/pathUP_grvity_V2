"use client";
import React from 'react';
import { Star, MessageSquare } from 'lucide-react';

export default function ReviewsTab({ college }) {
    const reviews = Array.isArray(college.reviews) ? college.reviews : [];
    const summary = college.reviews_summary || {};
    const totalReviews = summary.total_reviews || reviews.length;

    if (reviews.length === 0) {
        return (
            <div className="fade-in" style={{ textAlign: 'center', padding: '4rem 2rem', background: '#f6f1e5', borderRadius: '12px', border: '1px dashed #d9cbb0' }}>
                <MessageSquare size={44} color="#94A3B8" style={{ marginBottom: '1rem' }} />
                <h2 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#14291c', margin: '0 0 8px 0' }}>
                    No Verified Student Reviews Yet
                </h2>
                <p style={{ color: '#64748B', fontSize: '0.95rem', margin: 0, maxWidth: '480px', marginInline: 'auto', lineHeight: 1.6 }}>
                    {college.rating
                        ? `Aggregate rating for ${college.name} is ${college.rating}/5, and detailed written student/alumni reviews will appear here once moderated.`
                        : `Student and alumni reviews for ${college.name} will appear here once submitted and verified.`}
                </p>
            </div>
        );
    }

    const displayScore = summary.avg_rating ?? college.rating ?? 0;
    const subScores = [
        { label: 'Faculty & Academics', score: summary.avg_faculty },
        { label: 'Placements', score: summary.avg_placement },
        { label: 'Infrastructure', score: summary.avg_infrastructure },
        { label: 'Campus Life', score: summary.avg_campus_life },
    ].filter((s) => s.score != null);

    return (
        <div className="fade-in">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem', color: '#14291c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Star size={22} fill="#FCD34D" color="#F59E0B" /> Student &amp; Alumni Reviews
            </h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', background: '#ffffff', border: '1px solid #d9cbb0', borderRadius: '12px', padding: '1.5rem', marginBottom: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <div style={{ minWidth: '150px', textAlign: 'center', borderRight: subScores.length > 0 ? '1px solid #e8dcc4' : 'none', paddingRight: subScores.length > 0 ? '2rem' : 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <h3 style={{ fontSize: '3rem', fontWeight: '800', color: '#14291c', margin: '0 0 5px 0' }}>{displayScore}</h3>
                    <div style={{ display: 'flex', justifyContent: 'center', color: '#FCD34D', gap: '2px', marginBottom: '5px' }}>
                        {[...Array(5)].map((_, i) => (
                            <Star key={i} size={16} fill={i < Math.floor(Number(displayScore)) ? "#FCD34D" : "transparent"} color={i < Math.floor(Number(displayScore)) ? "#FCD34D" : "#d9cbb0"} />
                        ))}
                    </div>
                    <span style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: '600' }}>
                        Based on {totalReviews} verified {totalReviews === 1 ? 'review' : 'reviews'}
                    </span>
                </div>

                {subScores.length > 0 && (
                    <div style={{ flex: 1, minWidth: '250px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px' }}>
                        {subScores.map((item) => (
                            <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>
                                <span style={{ width: '135px' }}>{item.label}</span>
                                <div style={{ flex: 1, height: '6px', background: '#e8dcc4', borderRadius: '4px', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', background: '#14291c', width: `${(item.score / 5) * 100}%` }}></div>
                                </div>
                                <span style={{ width: '30px', textAlign: 'right', fontWeight: '800', color: '#14291c' }}>{item.score}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#14291c', margin: '0 0 0.5rem 0' }}>
                    Recent Reviews
                </h3>

                {reviews.map((rev) => (
                    <div key={rev.id} style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #d9cbb0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', gap: '1rem', alignItems: 'flex-start' }}>
                            <div>
                                <h4 style={{ margin: '0 0 2px 0', fontSize: '1rem', fontWeight: '800', color: '#14291c' }}>
                                    Verified {rev.reviewer_role || 'Student'}
                                </h4>
                                <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>
                                    {[rev.course_name, rev.year_of_study_or_graduation].filter(Boolean).join(' · ') || 'Registered Program'}
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#F0FDF4', color: '#16A34A', padding: '4px 8px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '800' }}>
                                <Star size={12} fill="currentColor" /> {rev.rating_score}
                            </div>
                        </div>
                        <p style={{ fontSize: '0.95rem', color: '#475569', lineHeight: '1.6', margin: 0 }}>
                            {rev.review_text}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}
