import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, MapPin, Star } from "lucide-react";
import { fetchPublicSeoLandingPageBySlug } from "@/lib/cmsApi";

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await fetchPublicSeoLandingPageBySlug(slug);
  if (!page || page._unavailable) {
    return { title: "Explore Colleges | PathUp", robots: { index: false, follow: false } };
  }
  return {
    title: page.seo?.title || page.title,
    description: page.seo?.description || page.intro_copy,
    robots: page.seo?.noindex ? { index: false, follow: false } : undefined,
    alternates: { canonical: page.seo?.canonical_path || `/explore/${page.slug}` },
  };
}

export default async function ExploreLandingPage({ params }) {
  const { slug } = await params;
  const page = await fetchPublicSeoLandingPageBySlug(slug);
  if (!page) {
    notFound();
  }
  if (page._unavailable) return <p role="status">The verified directory is temporarily unavailable.</p>;

  return (
    <main className="min-h-screen bg-[#f6f1e5] text-[#14291c] py-12 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="rounded-3xl bg-[#1f3d2b] text-[#f6f1e5] p-8 md:p-10 space-y-3">
          <div className="text-xs font-bold uppercase tracking-widest text-[#e8dcc4]">
            PathUp Curated Directory • {page.total_count} Institution{page.total_count === 1 ? "" : "s"}
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">
            {page.h1_title || page.title}
          </h1>
          {page.intro_copy && (
            <p className="text-sm md:text-base text-[#e8dcc4] max-w-3xl leading-relaxed">
              {page.intro_copy}
            </p>
          )}
        </header>

        {page.colleges.length === 0 ? (
          <div className="rounded-2xl border border-[#d9cbb0] bg-white p-10 text-center space-y-3">
            <h2 className="text-xl font-bold">No matching colleges published yet</h2>
            <p className="text-sm text-[#3f4f44]">
              Browse our full directory to explore verified institutions across India.
            </p>
            <Link
              href="/colleges"
              className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#1f3d2b] text-white text-sm font-semibold no-underline"
            >
              Browse All Colleges →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {page.colleges.map((c) => (
              <Link
                key={c.id}
                href={`/colleges/${c.slug}`}
                className="rounded-2xl border border-[#d9cbb0] bg-white p-5 hover:border-[#1f3d2b] transition flex flex-col justify-between gap-4 no-underline text-inherit"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f6f1e5] text-[11px] font-bold text-[#1f3d2b]">
                      <Building2 className="w-3 h-3" /> {c.ownership_type}
                    </span>
                    {c.rating != null && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> {c.rating}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-extrabold text-[#14291c] leading-snug">{c.name}</h2>
                  <div className="flex items-center gap-1 text-xs text-[#3f4f44]">
                    <MapPin className="w-3.5 h-3.5" /> {[c.city, c.state].filter(Boolean).join(", ")}
                  </div>
                </div>
                <div className="text-xs font-bold text-[#1f3d2b]">View Profile &amp; Fees →</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
