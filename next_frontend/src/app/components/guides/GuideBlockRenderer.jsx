import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  Info,
  Lightbulb,
  MapPin,
  Quote,
  Video,
} from "lucide-react";
import RichTextRenderer, { sanitizeLinkHref } from "./RichTextRenderer";
import SvgDataChart from "./SvgDataChart";
import { renderEducationalGuideBlock } from "./EducationalGuideBlocks";

const CALLOUT_STYLES = {
  info: {
    box: "bg-[#f6f1e5] border-[#1f3d2b]/30 text-[#14291c]",
    icon: Info,
    iconColor: "text-[#1f3d2b]",
  },
  tip: {
    box: "bg-emerald-50/70 border-emerald-300 text-emerald-950",
    icon: Lightbulb,
    iconColor: "text-emerald-700",
  },
  warning: {
    box: "bg-amber-50/80 border-amber-300 text-amber-950",
    icon: AlertTriangle,
    iconColor: "text-amber-700",
  },
};

function toEmbedUrl(raw = "") {
  try {
    const u = new URL(raw);
    if (u.hostname.includes("youtube.com") && u.searchParams.get("v")) {
      return `https://www.youtube.com/embed/${u.searchParams.get("v")}`;
    }
    if (u.hostname === "youtu.be" && u.pathname.length > 1) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes("vimeo.com") && /^\/\d+/.test(u.pathname)) {
      return `https://player.vimeo.com/video${u.pathname}`;
    }
    return sanitizeLinkHref(raw) || "";
  } catch {
    return "";
  }
}

function alignClass(align) {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "";
}

function renderListItems(block, isOrdered) {
  const ListTag = isOrdered ? "ol" : "ul";
  const listCls = isOrdered
    ? "list-decimal pl-6 space-y-2 text-[#2f3d33]"
    : "list-disc pl-6 space-y-2 text-[#2f3d2b]";

  if (Array.isArray(block.nodes) && block.nodes.length > 0) {
    const renderNodeList = (nodes, depth = 0) => (
      <ListTag className={`${listCls} ${depth > 0 ? "mt-2" : ""}`}>
        {nodes.map((n, idx) => (
          <li key={idx} className="pl-1">
            <RichTextRenderer runs={n.runs} text={n.text || ""} />
            {Array.isArray(n.children) && n.children.length > 0 && renderNodeList(n.children, depth + 1)}
          </li>
        ))}
      </ListTag>
    );
    return renderNodeList(block.nodes, 0);
  }

  const items = block.items || [];
  const itemRuns = block.item_runs || [];
  return (
    <ListTag className={listCls}>
      {items.map((item, idx) => (
        <li key={idx} className="pl-1">
          <RichTextRenderer runs={itemRuns[idx]} text={item} />
        </li>
      ))}
    </ListTag>
  );
}

/**
 * Schema v1 / v2 / v3 public renderer supporting typed React inline runs without dangerouslySetInnerHTML.
 * Works identically whether Article Editor V2 feature flag is enabled or rolled back.
 */
export default function GuideBlockRenderer({ blocks = [] }) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return null;
  }

  const headings = blocks.filter((b) => (b.type === "section_heading" || b.type === "heading") && b.text);

  return (
    <div className="space-y-6 text-[#3f4f44] text-lg leading-relaxed">
      {blocks.map((block, index) => {
        if (!block || typeof block !== "object") return null;
        const key = block.id || `block-${index}`;

        if (block.type === "section_heading" || block.type === "heading") {
          const lvl = Math.min(6, Math.max(2, Number(block.level || 2)));
          const Tag = `h${lvl}`;
          const cls =
            lvl === 2
              ? "text-3xl font-bold text-[#14291c] mt-10 mb-4 pb-2 border-b border-[#e8dcc4] scroll-mt-28"
              : lvl === 3
              ? "text-2xl font-bold text-[#14291c] mt-8 mb-3 scroll-mt-28"
              : "text-xl font-bold text-[#14291c] mt-6 mb-2 scroll-mt-28";
          return (
            <Tag key={key} id={block.anchor || undefined} className={`${cls} ${alignClass(block.align)}`}>
              <RichTextRenderer runs={block.runs} text={block.text || ""} />
            </Tag>
          );
        }

        if (block.type === "paragraph") {
          return (
            <p key={key} className={`text-[#2f3d33] leading-8 ${alignClass(block.align)}`}>
              <RichTextRenderer runs={block.runs} text={block.text || ""} lead={block.lead || ""} />
            </p>
          );
        }

        if (block.type === "list" || block.type === "bullet_list" || block.type === "ordered_list") {
          const isOrdered = block.type === "ordered_list" || block.style === "ordered";
          return <React.Fragment key={key}>{renderListItems(block, isOrdered)}</React.Fragment>;
        }

        if (block.type === "divider") {
          const hrCls =
            block.style === "dashed"
              ? "my-8 border-t border-dashed border-[#c9bba0]"
              : block.style === "subtle"
              ? "my-6 border-t border-[#e8dcc4]/70 max-w-xs mx-auto"
              : "my-8 border-t border-[#d9cbb0]";
          return <hr key={key} className={hrCls} />;
        }

        if (block.type === "table" || block.type === "comparison_table") {
          const hl = typeof block.highlight_col === "number" ? block.highlight_col : null;
          return (
            <div key={key} className="overflow-x-auto rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] shadow-sm my-6">
              <table className="w-full text-left border-collapse text-sm md:text-base">
                {block.caption && (
                  <caption className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-[#14291c] bg-[#f6f1e5] border-b border-[#d9cbb0]">
                    {block.caption}
                  </caption>
                )}
                <thead>
                  <tr className="bg-[#1f3d2b] text-[#f6f1e5]">
                    {(block.headers || []).map((header, hIdx) => (
                      <th
                        key={hIdx}
                        scope="col"
                        className={`px-4 py-3 font-semibold ${hl === hIdx ? "bg-[#14291c] text-[#e8dcc4]" : ""}`}
                      >
                        <RichTextRenderer runs={block.header_runs?.[hIdx]} text={header} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8dcc4]">
                  {(block.rows || []).map((row, rIdx) => (
                    <tr key={rIdx} className="even:bg-[#f6f1e5]/40">
                      {(row || []).map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-4 py-3 text-[#2f3d33] ${hl === cIdx ? "bg-[#f6f1e5]/85 font-semibold" : ""}`}
                        >
                          <RichTextRenderer runs={block.row_runs?.[rIdx]?.[cIdx]} text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === "callout") {
          const style = CALLOUT_STYLES[block.variant] || CALLOUT_STYLES.info;
          const Icon = style.icon;
          return (
            <aside key={key} className={`rounded-2xl border p-5 my-6 flex items-start gap-3.5 ${style.box}`}>
              <Icon className={`w-5 h-5 mt-1 flex-shrink-0 ${style.iconColor}`} />
              <div className="space-y-1 text-base leading-7">
                {block.title && <div className="font-bold">{block.title}</div>}
                <p>
                  <RichTextRenderer runs={block.runs} text={block.text || ""} />
                </p>
              </div>
            </aside>
          );
        }

        if (block.type === "quotation") {
          const safeSrc = sanitizeLinkHref(block.source_url);
          return (
            <figure key={key} className="my-6 rounded-2xl border-l-4 border-[#1f3d2b] bg-[#f6f1e5]/70 px-6 py-5 space-y-2">
              <div className="flex items-start gap-3">
                <Quote className="w-5 h-5 text-[#1f3d2b] flex-shrink-0 mt-1" />
                <blockquote className="text-lg italic text-[#14291c] font-medium">
                  &ldquo;<RichTextRenderer runs={block.runs} text={block.text || ""} />&rdquo;
                </blockquote>
              </div>
              {(block.attribution || safeSrc) && (
                <figcaption className="text-xs font-semibold text-[#5a6c60] pl-8">
                  {block.attribution ? `— ${block.attribution}` : ""}
                  {safeSrc && (
                    <a href={safeSrc} target="_blank" rel="noopener noreferrer" className="ml-2 underline text-[#1f3d2b]">
                      Source
                    </a>
                  )}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.type === "image") {
          if (block.unavailable) {
            return (
              <div key={key} className="rounded-xl border border-dashed border-[#d9cbb0] bg-[#fcf9f2] p-4 text-sm text-[#6c7a70]">
                Image unavailable (rights expired or asset archived).
              </div>
            );
          }
          const safeUrl = sanitizeLinkHref(block.url);
          if (!safeUrl) return null;
          const figCls =
            block.align === "wide"
              ? "my-8 -mx-2 sm:-mx-6"
              : block.align === "left"
              ? "my-6 max-w-md"
              : block.align === "right"
              ? "my-6 max-w-md ml-auto"
              : "my-6";
          return (
            <figure key={key} className={figCls}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safeUrl}
                alt={block.alt || "PathUp article image"}
                loading="lazy"
                className="w-full rounded-2xl border border-[#e8dcc4] object-cover max-h-[520px]"
              />
              {(block.caption || block.attribution) && (
                <figcaption className="mt-2 text-center text-xs text-[#6c7a70]">
                  {block.caption} {block.attribution ? `(${block.attribution})` : ""}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.type === "image_gallery") {
          const validItems = (block.items || []).filter((it) => !it.unavailable && sanitizeLinkHref(it.url));
          if (validItems.length === 0) return null;
          return (
            <figure key={key} className="my-6 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {validItems.map((it, idx) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={idx}
                    src={it.url}
                    alt={it.alt || `Gallery image ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-52 object-cover rounded-xl border border-[#e8dcc4]"
                  />
                ))}
              </div>
              {block.caption && <figcaption className="text-center text-xs text-[#6c7a70]">{block.caption}</figcaption>}
            </figure>
          );
        }

        if (block.type === "video_embed") {
          const embedUrl = toEmbedUrl(block.url);
          if (!embedUrl) return null;
          return (
            <figure key={key} className="my-6 space-y-2">
              <div className="aspect-video w-full rounded-2xl overflow-hidden border border-[#d9cbb0] bg-black">
                <iframe
                  src={embedUrl}
                  title={block.title || "Embedded video"}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
              {(block.title || block.caption) && (
                <figcaption className="flex items-center gap-1.5 text-xs text-[#6c7a70]">
                  <Video className="w-3.5 h-3.5" /> {block.title} {block.caption ? `— ${block.caption}` : ""}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.type === "faq") {
          return (
            <div key={key} className="my-6 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-3">
              {block.title && <h3 className="text-lg font-bold text-[#14291c]">{block.title}</h3>}
              <div className="space-y-3">
                {(block.items || []).map((faq, idx) => (
                  <details key={idx} className="rounded-xl bg-white border border-[#e8dcc4] p-4">
                    <summary className="font-semibold text-sm text-[#14291c] cursor-pointer">{faq.question}</summary>
                    <p className="mt-2 text-sm text-[#3f4f44] leading-relaxed">
                      <RichTextRenderer runs={faq.answer_runs} text={faq.answer || ""} />
                    </p>
                  </details>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === "college_embed" || block.type === "college_card") {
          const col = block.college;
          if (!col) return null;
          if (!col.available || !col.slug) {
            return (
              <div key={key} className="rounded-2xl border border-dashed border-[#d9cbb0] bg-[#fcf9f2] p-4 text-sm text-[#6c7a70]">
                {col.name} — institutional profile is temporarily unavailable or under review.
              </div>
            );
          }
          return (
            <div key={key} className="my-6 rounded-2xl border border-[#d9cbb0] bg-[#f6f1e5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#1f3d2b] text-[#f6f1e5] flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-[#14291c] text-base">{col.name}</h4>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" /> Verified Core Profile
                    </span>
                  </div>
                  <div className="text-xs text-[#5a6c60] mt-1 flex items-center gap-1.5 flex-wrap">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{[col.city, col.state].filter(Boolean).join(", ")}</span>
                    {col.ownership_type && <span>• {col.ownership_type}</span>}
                    {col.rating && <span>• Rating {col.rating}/5</span>}
                  </div>
                  {block.note && <p className="text-sm text-[#3f4f44] mt-2">{block.note}</p>}
                </div>
              </div>
              <Link
                href={`/colleges/${col.slug}`}
                className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#1f3d2b] text-white text-sm font-semibold hover:bg-[#14291c] transition whitespace-nowrap"
              >
                View College Profile →
              </Link>
            </div>
          );
        }

        if (block.type === "course_card") {
          const crs = block.course;
          if (!crs) return null;
          if (crs.available === false) {
            return (
              <div key={key} className="rounded-2xl border border-dashed border-[#d9cbb0] bg-[#fcf9f2] p-4 text-sm text-[#6c7a70]">
                {crs.name} — course profile is currently unavailable.
              </div>
            );
          }
          const courseHref = crs.public_url || (crs.public_course_id ? `/courses/${crs.public_course_id}` : "/courses");
          return (
            <div key={key} className="my-6 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#e8dcc4] text-[#14291c] flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[#14291c] text-base">{crs.name}</h4>
                  <div className="text-xs text-[#5a6c60] mt-1">
                    {[crs.stream, crs.duration_years ? `${crs.duration_years} Years` : null].filter(Boolean).join(" • ")}
                  </div>
                  {block.note && <p className="text-sm text-[#3f4f44] mt-1.5">{block.note}</p>}
                </div>
              </div>
              <Link
                href={courseHref}
                className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#1f3d2b] text-white text-sm font-semibold hover:bg-[#14291c] transition whitespace-nowrap"
              >
                Explore Course →
              </Link>
            </div>
          );
        }

        if (block.type === "data_chart") {
          return (
            <div key={key} className="my-6 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#14291c] text-base">
                <BarChart3 className="w-5 h-5 text-[#1f3d2b]" /> {block.title || "Data Breakdown"}
              </div>
              <SvgDataChart
                chartType={block.chart_type || "bar"}
                labels={block.labels || []}
                datasets={block.datasets || []}
                title={block.title}
                options={block.options || {}}
              />
            </div>
          );
        }

        if (block.type === "related_articles") {
          const items = block.articles || [];
          if (items.length === 0) return null;
          return (
            <div key={key} className="my-6 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-2.5">
              <div className="font-bold text-sm uppercase tracking-wider text-[#14291c] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> {block.title || "Related Reads"}
              </div>
              <div className="flex flex-wrap gap-2">
                {items.map((art) => (
                  <Link
                    key={art.slug}
                    href={`/guides/${art.slug}`}
                    className="px-3.5 py-1.5 rounded-full bg-white border border-[#d9cbb0] text-sm font-semibold text-[#1f3d2b] hover:bg-[#e8dcc4] no-underline"
                  >
                    {art.title} →
                  </Link>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === "cta") {
          const safeBtn = sanitizeLinkHref(block.button_url);
          const variant = block.variant || "primary";
          const wrapCls =
            variant === "outline"
              ? "my-6 rounded-2xl border-2 border-[#1f3d2b] bg-white text-[#14291c] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              : variant === "subtle"
              ? "my-6 rounded-2xl border border-[#d9cbb0] bg-[#f6f1e5] text-[#14291c] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              : "my-6 rounded-2xl bg-[#1f3d2b] text-[#f6f1e5] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4";
          const btnCls =
            variant === "primary"
              ? "px-5 py-2.5 rounded-full bg-[#e8dcc4] text-[#14291c] font-bold text-sm whitespace-nowrap no-underline hover:bg-white"
              : "px-5 py-2.5 rounded-full bg-[#1f3d2b] text-[#f6f1e5] font-bold text-sm whitespace-nowrap no-underline hover:bg-[#14291c]";
          return (
            <div key={key} className={wrapCls}>
              <div>
                <h4 className="font-bold text-lg">{block.title}</h4>
                {block.description && (
                  <p className={`text-sm mt-1 ${variant === "primary" ? "text-[#e8dcc4]" : "text-[#3f4f44]"}`}>
                    {block.description}
                  </p>
                )}
              </div>
              {safeBtn && (
                <Link href={safeBtn} className={btnCls}>
                  {block.button_text || "Explore"} →
                </Link>
              )}
            </div>
          );
        }

        if (block.type === "table_of_contents" && headings.length > 0) {
          return (
            <nav key={key} aria-label="Guide Table of Contents" className="my-6 rounded-2xl border border-[#d9cbb0] bg-[#f6f1e5] p-5 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14291c]">
                {block.title || "In This Guide"}
              </div>
              <ul className="space-y-1 text-sm">
                {headings
                  .filter((h) => Number(h.level || 2) <= Number(block.max_level || 3))
                  .map((h, hi) => (
                    <li key={hi} className={Number(h.level) >= 3 ? "pl-4" : ""}>
                      <a href={`#${h.anchor}`} className="text-[#1f3d2b] font-semibold hover:underline no-underline">
                        {h.text}
                      </a>
                    </li>
                  ))}
              </ul>
            </nav>
          );
        }

        const eduRendered = renderEducationalGuideBlock(block, key);
        if (eduRendered) return eduRendered;

        return null;
      })}
    </div>
  );
}
