import React from "react";

const SAFE_EXTERNAL_URL_RE = /^https?:\/\/[^\s]+$/i;

export function sanitizeLinkHref(href) {
  if (typeof href !== "string") return null;
  const trimmed = href.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (SAFE_EXTERNAL_URL_RE.test(trimmed)) return trimmed;
  return null;
}

function wrapWithMark(element, mark, key) {
  if (!mark || !mark.type) return element;
  switch (mark.type) {
    case "bold":
      return <strong key={key} className="font-semibold text-inherit">{element}</strong>;
    case "italic":
      return <em key={key}>{element}</em>;
    case "underline":
      return <u key={key}>{element}</u>;
    case "strike":
      return <s key={key}>{element}</s>;
    case "code":
      return (
        <code
          key={key}
          className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-[0.88em] text-[#1f3d2b]"
        >
          {element}
        </code>
      );
    case "superscript":
      return <sup key={key}>{element}</sup>;
    case "subscript":
      return <sub key={key}>{element}</sub>;
    case "cite": {
      const cid = mark.attrs?.claim_id;
      return (
        <sup
          key={key}
          data-cite-id={cid || ""}
          className="ml-0.5 inline-flex items-center rounded bg-[#e8eedc] px-1 text-[0.72em] font-semibold text-[#1e2b18]"
          title={cid ? `Citation #${cid}` : "Verified Source"}
        >
          {element}
        </sup>
      );
    }
    case "link": {
      const safeHref = sanitizeLinkHref(mark.attrs?.href);
      if (!safeHref) return element;
      const isInternal = safeHref.startsWith("/");
      const target = isInternal ? (mark.attrs?.target || "_self") : "_blank";
      const rel = target === "_blank" ? "noopener noreferrer" : undefined;
      return (
        <a
          key={key}
          href={safeHref}
          target={target}
          rel={rel}
          className="underline decoration-[#1f3d2b]/40 underline-offset-2 text-[#1f3d2b] hover:decoration-[#1f3d2b]"
        >
          {element}
        </a>
      );
    }
    default:
      return element;
  }
}

/**
 * Safely renders canonical Schema v1/v2/v3 inline text & runs using pure typed React elements.
 * Never invokes dangerouslySetInnerHTML.
 */
export default function RichTextRenderer({ runs, text = "", lead = "" }) {
  if (Array.isArray(runs) && runs.length > 0) {
    return (
      <>
        {runs.map((run, idx) => {
          if (!run || typeof run.text !== "string") return null;
          let node = <React.Fragment key={`r-${idx}`}>{run.text}</React.Fragment>;
          const marks = Array.isArray(run.marks) ? run.marks : [];
          for (let mIdx = 0; mIdx < marks.length; mIdx += 1) {
            node = wrapWithMark(node, marks[mIdx], `r-${idx}-m-${mIdx}`);
          }
          return node;
        })}
      </>
    );
  }

  return (
    <>
      {lead ? <strong className="font-semibold text-[#181e1a]">{lead} </strong> : null}
      {text}
    </>
  );
}
