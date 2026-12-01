import { fetchPublicCategories, fetchPublicGuides } from "@/lib/cmsApi";
import GuidesClient from "./GuidesClient";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://pathup.in";

export const metadata = {
  title: "Career & College Admission Guides | PathUp",
  description:
    "Expert advice on college admissions, courses, entrance exams, and career planning. Read our verified guides to make informed decisions about your future.",
  openGraph: {
    title: "PathUp Guides: Your Blueprint to Success",
    description: "Expert advice on college admissions, courses, and career planning.",
    url: `${siteUrl}/guides`,
    type: "website",
  },
  alternates: {
    canonical: "/guides",
  },
};

export default async function GuidesLandingPage() {
  const [{ guides }, categories] = await Promise.all([
    fetchPublicGuides({ revalidate: 60 }),
    fetchPublicCategories({ revalidate: 300 }),
  ]);

  const featuredGuides = guides.filter((g) => g.is_featured);
  const popularGuides = guides.filter((g) => g.is_popular);

  return (
    <GuidesClient
      allGuides={guides}
      featuredGuides={featuredGuides.length ? featuredGuides : guides.slice(0, 3)}
      popularGuides={popularGuides.length ? popularGuides : guides.slice(0, 3)}
      categories={categories}
    />
  );
}
