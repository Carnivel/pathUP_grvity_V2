import Link from "next/link";
import { ArrowLeft, BookOpen, Building2, CheckCircle2, Clock, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import ReadingProgress from "./ReadingProgress";
import TableOfContents from "./TableOfContents";
import AuthorProfile from "./AuthorProfile";
import FAQSection from "./FAQSection";
import GuideBlockRenderer from "./GuideBlockRenderer";

export default function GuideArticleView({ guide, embeddedPreview = false }) {
  const blocks = Array.isArray(guide.body_blocks) ? guide.body_blocks : [];
  const tocSections = blocks
    .filter((b) => (b.type === "section_heading" || b.type === "heading") && Number(b.level || 2) <= 3 && b.text)
    .map((b) => ({ id: b.anchor || b.id, heading: b.text }));

  const categoryName = guide.category?.name || guide.category || "Guide";
  const publishedDate = guide.published_at || guide.updated_at;
  const formattedDate = publishedDate
    ? new Date(publishedDate).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" })
    : "Draft";

  const availableColleges = (guide.related_colleges || []).filter((c) => c.available && c.slug);
  const unavailableColleges = (guide.related_colleges || []).filter((c) => !c.available);
  const relatedCourses = (guide.related_courses || []).filter((c) => c.slug && c.available !== false);
  const relatedGuides = guide.related_guides || [];
  const verifiedClaims = guide.verified_claims || [];

  return (
    <>
      {!embeddedPreview && <ReadingProgress />}

      {guide.is_preview && (
        <div className="bg-amber-950 text-amber-50 border-b border-amber-700 px-4 py-3 text-sm">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <Clock className="w-4 h-4 text-amber-300" />
              <span>
                PRIVATE EDITORIAL PREVIEW — Revision v{guide.revision_number} ({guide.workflow_status})
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-amber-200">
              {guide.preview?.expires_at && (
                <span>Expires: {new Date(guide.preview.expires_at).toLocaleString("en-IN")}</span>
              )}
              <Link href="/studio" className="underline hover:text-white font-semibold">
                Back to Editorial Studio
              </Link>
            </div>
          </div>
        </div>
      )}

      <article className="bg-white min-h-screen pt-12 pb-24 font-sans selection:bg-[#e8dcc4] selection:text-[#14291c]">
        <div className="max-w-4xl mx-auto px-4 lg:px-8 text-center mb-10">
          <Link
            href="/guides"
            className="inline-flex items-center text-[#1f3d2b] font-semibold text-sm hover:text-[#14291c] transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to All Guides
          </Link>
          <div className="flex flex-wrap justify-center items-center gap-2 mb-6 text-sm text-gray-500 uppercase tracking-widest font-semibold">
            <span className="text-[#1f3d2b] bg-[#e8dcc4] px-3 py-1 rounded-md">{categoryName}</span>
            <span>•</span>
            <span>{formattedDate}</span>
            <span>•</span>
            <span>{guide.reading_time || "5 min read"}</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold text-[#14291c] leading-tight mb-6">
            {guide.title}
          </h1>
          {guide.description && (
            <p className="text-lg text-[#3f4f44] max-w-2xl mx-auto leading-relaxed">
              {guide.description}
            </p>
          )}
        </div>

        {guide.featured_image && (
          <div className="max-w-5xl mx-auto px-4 lg:px-8 mb-16">
            <div className="relative aspect-[21/9] w-full rounded-[2rem] overflow-hidden shadow-2xl shadow-[#1f3d2b]/15 bg-[#f6f1e5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={guide.featured_image}
                alt={guide.featured_image_alt || guide.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}

        <div className="max-w-5xl mx-auto px-4 lg:px-8 flex flex-col lg:flex-row gap-14">
          <div className="lg:w-2/3">
            <GuideBlockRenderer blocks={blocks} />

            {verifiedClaims.length > 0 && (
              <section className="mt-12 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-6">
                <h3 className="text-base font-bold text-[#14291c] flex items-center gap-2 mb-4">
                  <ShieldCheck className="w-5 h-5 text-[#1f3d2b]" />
                  Fact-Checked Sources &amp; Verification Ledger
                </h3>
                <ul className="space-y-3">
                  {verifiedClaims.map((claim) => (
                    <li key={claim.id} className="bg-white rounded-xl border border-[#e8dcc4] p-4 text-sm">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-full bg-[#e8dcc4] text-[#14291c] text-xs font-semibold uppercase">
                          {claim.claim_category}
                        </span>
                        <span className="text-xs font-medium text-[#6c7a70]">
                          Cycle: {claim.applicable_year}
                        </span>
                        {claim.verified_at && (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Verified {new Date(claim.verified_at).toLocaleDateString("en-IN")}
                          </span>
                        )}
                      </div>
                      <p className="text-[#142218] font-medium mb-1">{claim.claim_statement}</p>
                      {claim.scope_note && (
                        <p className="text-xs text-[#6c7a70] mb-2">Scope: {claim.scope_note}</p>
                      )}
                      <a
                        href={claim.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1f3d2b] hover:underline"
                      >
                        Primary Source <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <AuthorProfile author={guide.author} />
            <FAQSection faqs={guide.faqs || []} />
          </div>

          <aside className="lg:w-1/3 space-y-8">
            <TableOfContents sections={tocSections} />

            {relatedCourses.length > 0 && (
              <div className="bg-[#f6f1e5] p-6 rounded-2xl border border-[#d9cbb0]">
                <h3 className="text-sm font-bold text-[#14291c] uppercase tracking-wider mb-4 flex items-center">
                  <BookOpen className="w-5 h-5 mr-2 text-[#1f3d2b]" />
                  Explore Courses
                </h3>
                <ul className="space-y-3">
                  {relatedCourses.map((course) => (
                    <li key={course.slug}>
                      <Link
                        href={course.public_url || (course.public_course_id ? `/courses/${course.public_course_id}` : "/courses")}
                        className="block bg-white border border-[#e8dcc4] p-4 rounded-xl hover:border-[#1f3d2b] hover:shadow-md transition-all text-[#14291c] font-semibold text-sm"
                      >
                        {course.name} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(availableColleges.length > 0 || unavailableColleges.length > 0) && (
              <div className="bg-[#f6f1e5] p-6 rounded-2xl border border-[#d9cbb0]">
                <h3 className="text-sm font-bold text-[#14291c] uppercase tracking-wider mb-4 flex items-center">
                  <Building2 className="w-5 h-5 mr-2 text-[#1f3d2b]" />
                  Top Institutions
                </h3>
                <ul className="space-y-3">
                  {availableColleges.map((college) => (
                    <li key={college.id || college.slug}>
                      <Link
                        href={`/colleges/${college.slug}`}
                        className="block bg-white border border-[#e8dcc4] p-4 rounded-xl hover:border-[#1f3d2b] hover:shadow-md transition-all text-[#14291c] font-semibold text-sm"
                      >
                        {college.name} →
                      </Link>
                    </li>
                  ))}
                  {unavailableColleges.map((college, idx) => (
                    <li
                      key={college.id || `unavail-${idx}`}
                      className="bg-white/70 border border-dashed border-[#d9cbb0] p-4 rounded-xl text-[#6c7a70] text-sm"
                    >
                      {college.name} <span className="text-xs">(Profile temporarily unavailable)</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedGuides.length > 0 && (
              <div className="bg-[#fcf9f2] p-6 rounded-2xl border border-[#e8dcc4]">
                <h3 className="text-sm font-bold text-[#14291c] uppercase tracking-wider mb-4 flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-[#1f3d2b]" />
                  Related Guides
                </h3>
                <ul className="space-y-2.5">
                  {relatedGuides.map((rel) => (
                    <li key={rel.slug}>
                      <Link
                        href={`/guides/${rel.slug}`}
                        className="block text-sm font-semibold text-[#1f3d2b] hover:underline"
                      >
                        {rel.title} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </article>
    </>
  );
}
