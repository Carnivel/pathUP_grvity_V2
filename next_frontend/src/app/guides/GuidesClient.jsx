"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Newspaper, Flame } from "lucide-react";
import FeaturedGuides from "../components/guides/FeaturedGuides";
import styles from "./Guides.module.css";

function getCategoryLabel(guide) {
  if (!guide.category) return "General";
  return typeof guide.category === "string" ? guide.category : guide.category.name;
}

export default function GuidesClient({ allGuides, featuredGuides, popularGuides, categories = [] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const categoryPills = useMemo(() => {
    const names = new Set(["All"]);
    for (const c of categories) {
      if (c?.name) names.add(c.name);
    }
    for (const g of allGuides) {
      const cat = getCategoryLabel(g);
      if (cat) names.add(cat);
    }
    return Array.from(names);
  }, [categories, allGuides]);

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allGuides.filter((guide) => {
      const catName = getCategoryLabel(guide);
      const matchesCat = activeCategory === "All" || catName === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        guide.title?.toLowerCase().includes(q)
        || guide.description?.toLowerCase().includes(q)
        || catName?.toLowerCase().includes(q)
      );
    });
  }, [allGuides, searchQuery, activeCategory]);

  return (
    <div className="bg-[#f6f1e5] min-h-screen pb-24">
      <header className="bg-white border-b border-[#e8dcc4] py-16 px-4 mb-12">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-[#14291c] mb-6 tracking-tight">
            Knowledge Hub for <span className="text-[#1f3d2b]">Students</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10 leading-relaxed">
            Discover in-depth articles, career roadmaps, and college admission strategies curated and fact-checked for Indian students.
          </p>

          <div className="max-w-3xl mx-auto flex flex-col md:flex-row gap-4 justify-center">
            <div className="relative flex-grow">
              <label htmlFor="guides-search" className="sr-only">Search guides</label>
              <input
                id="guides-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search guides, courses, or admissions..."
                className="w-full px-6 py-4 pr-14 rounded-full border-2 border-[#e8dcc4] bg-[#f6f1e5] focus:bg-white focus:border-[#1f3d2b] focus:outline-none transition-colors shadow-sm text-lg"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 bg-[#1f3d2b] text-white p-2 rounded-full pointer-events-none">
                <Search className="w-5 h-5" />
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-8">
        <FeaturedGuides guides={featuredGuides} />

        <div className="flex flex-wrap gap-3 mb-10 overflow-x-auto pb-4 hide-scrollbar">
          {categoryPills.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap px-5 py-2.5 rounded-full font-medium transition-all shadow-sm cursor-pointer ${
                  isActive
                    ? "bg-[#1f3d2b] text-white hover:bg-[#14291c]"
                    : "bg-white text-gray-700 border border-[#d9cbb0] hover:border-[#1f3d2b] hover:text-[#14291c]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          <div className="lg:w-2/3">
            <h2 className="text-2xl font-bold text-[#14291c] mb-6 flex items-center gap-2">
              <Newspaper className="w-6 h-6 text-[#1f3d2b]" />
              {activeCategory === "All" ? "Latest Articles" : `${activeCategory} Guides`}
              <span className="text-sm font-semibold text-gray-500 ml-1">({filteredGuides.length})</span>
            </h2>

            {filteredGuides.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-[#d9cbb0]">
                <p className="text-[#14291c] font-bold text-lg mb-2">No matching guides found</p>
                <p className="text-gray-600 text-sm mb-4">Try clearing your search or selecting another category.</p>
                <button
                  type="button"
                  onClick={() => { setSearchQuery(""); setActiveCategory("All"); }}
                  className="px-5 py-2 rounded-full bg-[#1f3d2b] text-white text-sm font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredGuides.map((guide) => {
                  const imgUrl = guide.featured_image || guide.featuredImage;
                  const pubDate = guide.published_at || guide.publishDate;
                  return (
                    <Link
                      key={guide.slug}
                      href={`/guides/${guide.slug}`}
                      className={`group flex flex-col bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md border border-[#e8dcc4] transition-all duration-300 ${styles.cardHover}`}
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#f6f1e5]">
                        {imgUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={imgUrl}
                            alt={guide.featured_image_alt || guide.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                        )}
                      </div>
                      <div className="p-6 flex flex-col flex-grow">
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-[#1f3d2b] font-semibold text-xs tracking-wider uppercase">
                            {getCategoryLabel(guide)}
                          </span>
                          <span className="text-gray-300">•</span>
                          <span className="text-gray-500 text-xs">{guide.reading_time || guide.readingTime}</span>
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 group-hover:text-[#1f3d2b] transition-colors mb-3 line-clamp-2 leading-tight">
                          {guide.title}
                        </h3>
                        <p className="text-gray-600 text-sm line-clamp-3 mb-6">
                          {guide.description}
                        </p>
                        <div className="mt-auto flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-medium text-gray-900">
                            {guide.author?.avatar && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={guide.author.avatar}
                                alt={guide.author.name}
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            )}
                            {guide.author?.name || "PathUp Editorial"}
                          </div>
                          {pubDate && (
                            <span className="text-gray-500 text-sm">
                              {new Date(pubDate).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="lg:w-1/3">
            <div className="sticky top-24">
              <div className="bg-white rounded-3xl p-8 border border-[#e8dcc4] shadow-sm mb-8">
                <h3 className="text-xl font-bold text-[#14291c] mb-6 flex items-center gap-2 border-b border-[#e8dcc4] pb-4">
                  <Flame className="w-5 h-5 text-[#a67c52]" />
                  Trending Now
                </h3>
                <ul className="space-y-6">
                  {popularGuides.map((guide, idx) => (
                    <li key={guide.slug} className="group flex gap-4 items-start">
                      <span className="text-4xl font-black text-[#e8dcc4] group-hover:text-[#1f3d2b]/30 transition-colors">
                        0{idx + 1}
                      </span>
                      <div>
                        <Link
                          href={`/guides/${guide.slug}`}
                          className="text-base font-bold text-gray-800 leading-tight group-hover:text-[#1f3d2b] transition-colors line-clamp-2 mb-1"
                        >
                          {guide.title}
                        </Link>
                        <span className="text-xs text-gray-500 uppercase tracking-wider">
                          {getCategoryLabel(guide)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-gradient-to-br from-[#1f3d2b] to-[#2e5940] rounded-3xl p-8 text-[#f6f1e5] shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-white opacity-10 drop-shadow-lg"></div>
                <h3 className="text-2xl font-bold mb-4 relative z-10">Estimate Your Rank Odds</h3>
                <p className="mb-6 opacity-90 relative z-10 text-sm leading-relaxed">
                  Check Safe, Moderate, and Ambitious colleges across your entrance exam rank — free and ungated.
                </p>
                <Link
                  href="/predictor"
                  className="block text-center bg-white text-[#1f3d2b] font-bold py-3 px-6 rounded-full w-full hover:bg-[#f6f1e5] transition shadow-md relative z-10 no-underline"
                >
                  Open Cutoff Predictor
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
