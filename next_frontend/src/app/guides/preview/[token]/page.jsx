import Link from "next/link";
import { fetchPreviewGuideByToken } from "@/lib/cmsApi";
import GuideArticleView from "../../../components/guides/GuideArticleView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Editorial Preview | PathUp CMS",
  robots: { index: false, follow: false },
};

export default async function GuidePreviewPage({ params }) {
  const { token } = await params;
  const result = await fetchPreviewGuideByToken(token);

  if (result.status !== "ok" || !result.guide) {
    return (
      <div className="min-h-[70vh] bg-[#f6f1e5] flex items-center justify-center px-4 py-20">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-[#d9cbb0] p-10 text-center shadow-sm">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-900 text-xs font-bold uppercase tracking-wider mb-4">
            Preview Unavailable
          </span>
          <h1 className="text-2xl font-extrabold text-[#14291c] mb-3">
            This editorial preview link cannot be opened
          </h1>
          <p className="text-[#3f4f44] text-sm mb-6 leading-relaxed">
            {result.message || "The preview token may have expired, been revoked, or belongs to a deactivated account."}
          </p>
          <Link
            href="/studio"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#1f3d2b] text-white font-semibold text-sm hover:bg-[#14291c] transition"
          >
            Return to Editorial Studio
          </Link>
        </div>
      </div>
    );
  }

  return <GuideArticleView guide={result.guide} />;
}
