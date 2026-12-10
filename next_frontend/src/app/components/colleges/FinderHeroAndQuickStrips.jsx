"use client";
import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    Search, MapPin, GraduationCap, Building2, IndianRupee,
    Scale, Compass, Target
} from 'lucide-react';
import { collegeCategories, states, feeRanges } from '../../../data/collegesData';
import { CORE_V2_PREVIEW, OWNERSHIP_OPTIONS } from '../../../lib/catalogMode';
import './FinderHeroAndQuickStrips.css';

const CITY_CARDS = [
    {
        name: 'Bangalore',
        photo: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Pune',
        photo: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Delhi',
        photo: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Mumbai',
        photo: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Chennai',
        photo: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Hyderabad',
        photo: 'https://images.unsplash.com/photo-1606298855672-3efb63017be8?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Ahmedabad',
        photo: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Jaipur',
        photo: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Kolkata',
        photo: 'https://images.unsplash.com/photo-1558431382-27e303142255?auto=format&fit=crop&w=320&q=75',
    },
    {
        name: 'Kochi',
        photo: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=320&q=75',
    },
];

const STREAM_CARDS = [
    {
        id: 'engineering',
        label: 'Engineering',
        photo: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=320&q=75',
    },
    {
        id: 'medical',
        label: 'Medical',
        photo: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=320&q=75',
    },
    {
        id: 'management',
        label: 'Management',
        photo: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=320&q=75',
    },
    {
        id: 'law',
        label: 'Law',
        photo: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=320&q=75',
    },
    {
        id: 'design',
        label: 'Design',
        photo: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=320&q=75',
    },
    {
        id: 'computer',
        label: 'Comp. Apps',
        photo: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=320&q=75',
    },
    {
        id: 'arts',
        label: 'Arts',
        photo: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=320&q=75',
    },
    {
        id: 'commerce',
        label: 'Commerce',
        photo: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=320&q=75',
    },
];

export default function FinderHeroAndQuickStrips({
    totalCount,
    name,
    state,
    city,
    stream,
    type,
    fee,
    sort,
    preserved = {},
}) {
    const router = useRouter();

    const buildUrl = (overrides) => {
        const params = new URLSearchParams();
        const merged = {
            name: name || '',
            state: state && state !== 'All States' ? state : '',
            city: city || '',
            stream: stream && stream !== 'all' ? stream : '',
            type: type && type !== 'All' ? type : '',
            fee: fee && fee !== 'all' ? fee : '',
            sort: sort && sort !== 'rating' ? sort : '',
            ...preserved,
            ...overrides,
        };
        Object.entries(merged).forEach(([k, v]) => {
            if (v) params.set(k, v);
        });
        const qs = params.toString();
        return qs ? `/colleges?${qs}` : '/colleges';
    };

    const handleQuickSelect = (key, val) => {
        router.push(buildUrl({ [key]: val }));
    };

    return (
        <section className="finder-hero-wrap">
            <div className="container">
                {/* Left-aligned Title & Stats */}
                <div className="finder-hero-head">
                    <h1 className="text-gradient">Discover Top Indian Colleges</h1>
                    <p className="finder-hero-sub">
                        Search verified Indian institutes by name, or jump in by city or stream below.
                    </p>
                    <p className="finder-hero-meta">
                        {totalCount != null && <span>{totalCount.toLocaleString('en-IN')} institutes</span>}
                        {!CORE_V2_PREVIEW && <>
                            <span>·</span><span>28+ Indian States &amp; UTs</span>
                            <span>·</span><span>Verified Fees &amp; Cutoffs</span>
                        </>}
                    </p>
                </div>

                {/* Prominent Rounded Search Bar */}
                <form action="/colleges" method="GET" className="finder-search-box">
                    {state && state !== 'All States' && <input type="hidden" name="state" value={state} />}
                    {city && <input type="hidden" name="city" value={city} />}
                    {stream && stream !== 'all' && <input type="hidden" name="stream" value={stream} />}
                    {type && type !== 'All' && <input type="hidden" name="type" value={type} />}
                    {fee && fee !== 'all' && <input type="hidden" name="fee" value={fee} />}
                    {sort && <input type="hidden" name="sort" value={sort} />}
                    {Object.entries(preserved).map(([key, value]) => <input type="hidden" key={key} name={key} value={value} />)}

                    <Search size={19} className="finder-search-icon" />
                    <input
                        type="text"
                        name="name"
                        defaultValue={name || ''}
                        placeholder="College, city, or institute name"
                        aria-label="Search college, city, or institute name"
                    />
                    <button type="submit" className="finder-search-submit">
                        Search
                    </button>
                </form>

                {/* Photo-backed Quick Search Strips: Cities & Streams */}
                <div className="finder-photo-strips">
                    <div className="photo-strip-row">
                        <span className="photo-strip-label">Cities</span>
                        <div className="photo-strip-scroll">
                            {CITY_CARDS.map((item) => {
                                const active = city && city.toLowerCase() === item.name.toLowerCase();
                                return (
                                    <Link
                                        key={item.name}
                                        href={buildUrl({ city: active ? '' : item.name })}
                                        className={`photo-quick-card ${active ? 'active' : ''}`}
                                    >
                                        <img src={item.photo} alt={item.name} loading="lazy" />
                                        <div className="photo-quick-overlay" />
                                        <span className="photo-quick-title">{item.name}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    <div className="photo-strip-row">
                        <span className="photo-strip-label">Streams</span>
                        <div className="photo-strip-scroll">
                            {STREAM_CARDS.map((item) => {
                                const active = stream && stream.toLowerCase() === item.id.toLowerCase();
                                return (
                                    <Link
                                        key={item.id}
                                        href={buildUrl({ stream: active ? '' : item.id })}
                                        className={`photo-quick-card ${active ? 'active' : ''}`}
                                    >
                                        <img src={item.photo} alt={item.label} loading="lazy" />
                                        <div className="photo-quick-overlay" />
                                        <span className="photo-quick-title">{item.label}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Horizontal Quick-Filter Pill Bar */}
                <div className="finder-quick-pills">
                    <div className="quick-pill-select">
                        <MapPin size={14} />
                        <select
                            aria-label="Quick filter by state"
                            value={state || ''}
                            onChange={(e) => handleQuickSelect('state', e.target.value)}
                        >
                            <option value="">State</option>
                            {states.map((s) => (
                                <option key={s} value={s}>{s}</option>
                            ))}
                        </select>
                    </div>

                    <div className="quick-pill-select">
                        <GraduationCap size={14} />
                        <select
                            aria-label="Quick filter by stream"
                            value={stream && stream !== 'all' ? stream : ''}
                            onChange={(e) => handleQuickSelect('stream', e.target.value)}
                        >
                            <option value="">Stream</option>
                            {collegeCategories.map((c) => (
                                <option key={c.id} value={c.id}>{c.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="quick-pill-select">
                        <Building2 size={14} />
                        <select
                            aria-label="Quick filter by ownership"
                            value={type && type !== 'All' ? type : ''}
                            onChange={(e) => handleQuickSelect('type', e.target.value)}
                        >
                            <option value="">Ownership</option>
                            {CORE_V2_PREVIEW ? <>
                                {type?.includes(',') && <option value={type}>Multiple types</option>}
                                {OWNERSHIP_OPTIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                            </> : <>
                            <option value="Government">Government</option>
                            <option value="Private">Private</option>
                            <option value="Aided">Aided</option>
                            </>}
                        </select>
                    </div>

                    <div className="quick-pill-select">
                        <IndianRupee size={14} />
                        <select
                            aria-label="Quick filter by fee budget"
                            value={fee && fee !== 'all' ? fee : ''}
                            onChange={(e) => handleQuickSelect('fee', e.target.value)}
                        >
                            <option value="">Fee Budget</option>
                            {feeRanges.filter((f) => f.id !== 'all').map((f) => (
                                <option key={f.id} value={f.id}>{f.label}</option>
                            ))}
                        </select>
                    </div>

                    <Link href="/fee-atlas" className="quick-pill-link">
                        <Compass size={14} />
                        <span>Fee Atlas</span>
                    </Link>

                    <Link href="/predictor" className="quick-pill-link">
                        <Target size={14} />
                        <span>Cutoff Predictor</span>
                    </Link>

                    <Link href="/compare" className="quick-pill-cta">
                        <Scale size={14} />
                        <span>Compare colleges</span>
                    </Link>
                </div>
            </div>
        </section>
    );
}
