import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { fetchPublicGuideBySlug } from "@/lib/cmsApi";
import GuideArticleView from "../../components/guides/GuideArticleView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const result = await fetchPublicGuideBySlug(slug, { revalidate: 60 });

  if (result.status !== "ok" || !result.guide) {
    return {
      title: result.status === "archived" ? "Guide Archived | PathUp" : "Guide Not Found",
      robots: { index: false, follow: false },
    };
  }

  const guide = result.guide;
  const seoTitle = guide.seo?.title || `${guide.title} | PathUp Guides`;
  const seoDesc = guide.seo?.description || guide.description;
  const ogTitle = guide.seo?.og_title || seoTitle;
  const ogDesc = guide.seo?.og_description || seoDesc;
  const ogImage = guide.seo?.og_image || guide.featured_image;
  const canonical = guide.seo?.canonical_path || `/guides/${guide.slug}`;

  return {
    title: seoTitle,
    description: seoDesc,
    robots: guide.seo?.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: ogTitle,
      description: ogDesc,
      type: "article",
      publishedTime: guide.published_at || undefined,
      authors: guide.author?.name ? [guide.author.name] : undefined,
      images: ogImage
        ? [{ url: ogImage, width: 1200, height: 630, alt: ogTitle }]
        : undefined,
    },
    alternates: {
      canonical,
    },
  };
}

export default async function GuideArticlePage({ params }) {
  const { slug } = await params;
  const result = await fetchPublicGuideBySlug(slug, { revalidate: 60 });

  if (result.status === "redirect" && result.targetSlug) {
    permanentRedirect(`/guides/${result.targetSlug}`);
  }

  if (result.status === "archived") {
    return (
      <div className="min-h-[65vh] bg-[#f6f1e5] flex items-center justify-center px-4 py-20">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-[#d9cbb0] p-10 text-center shadow-sm">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider mb-4">
            Withdrawn / Archived (410)
          </span>
          <h1 className="text-2xl font-extrabold text-[#14291c] mb-3">
            This guide is no longer published
          </h1>
          <p className="text-[#3f4f44] text-sm mb-6 leading-relaxed">
            {result.reason || "Our editorial team has withdrawn or replaced this article for the current academic cycle."}
          </p>
          <Link
            href="/guides"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#1f3d2b] text-white font-semibold text-sm hover:bg-[#14291c] transition"
          >
            Browse Active Guides →
          </Link>
        </div>
      </div>
    );
  }

  if (result.status !== "ok" || !result.guide) {
    notFound();
  }

  const guide = result.guide;
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    image: guide.featured_image || undefined,
    datePublished: guide.published_at ? new Date(guide.published_at).toISOString() : undefined,
    author: {
      "@type": "Person",
      name: guide.author?.name || "PathUp Editorial Team",
    },
    publisher: {
      "@type": "Organization",
      name: "PathUp",
    },
    description: guide.description,
  };

  const faqs = guide.faqs || [];
  const faqSchema =
    faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  const schemaTypes = Array.isArray(guide.schema_types) ? guide.schema_types : ["Article"];
  const breadcrumbSchema = schemaTypes.some((s) => s === "Breadcrumb" || s === "BreadcrumbList")
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://pathup.in/" },
          { "@type": "ListItem", position: 2, name: "Guides", item: "https://pathup.in/guides" },
          { "@type": "ListItem", position: 3, name: guide.title, item: `https://pathup.in/guides/${guide.slug}` },
        ],
      }
    : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, "\\u003c") }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }}
        />
      )}
      {breadcrumbSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, "\\u003c") }}
        />
      )}
      <GuideArticleView guide={guide} />
    </>
  );
}
