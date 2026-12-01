import PhaseGateNotice from "../components/PhaseGateNotice";

export default function StudioSeoPhaseGate() {
  return (
    <PhaseGateNotice
      title="SEO Control Center, Landing Pages & Redirects"
      phaseLabel="Phase 4"
      description="Programmatic /explore/[slug] landing-page builder, unified 301/302 RedirectRule cycle collapsing, 404 monitor, `seo:course:*` Redis precomputation, and real `lastmod` sitemaps roll out in Phase 4."
      readinessItems={[
        "Next.js robots.js & middleware.js already enforce noindex headers on /studio/* and /guides/preview/*.",
        "SEO Manager permission group (`CMS_SEOManager`) & Publisher gate active.",
      ]}
    />
  );
}
