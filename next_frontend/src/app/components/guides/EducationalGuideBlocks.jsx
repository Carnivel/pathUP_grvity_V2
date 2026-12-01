import Link from "next/link";
import { Award, BookOpen, Calendar, CheckCircle2, ExternalLink, GraduationCap, IndianRupee, TrendingUp } from "lucide-react";

function safeUrl(raw) {
  if (typeof raw !== "string") return null;
  const t = raw.trim();
  if (!t) return null;
  if (t.startsWith("/") && !t.startsWith("//")) return t;
  try {
    const p = new URL(t);
    return p.protocol === "http:" || p.protocol === "https:" ? t : null;
  } catch {
    return null;
  }
}

export function renderEducationalGuideBlock(block, key) {
  if (block.type === "college_comparison") {
    const colleges = Array.isArray(block.colleges) ? block.colleges : [];
    const criteria = Array.isArray(block.criteria) ? block.criteria : [];
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-4">
        <h3 className="text-lg font-extrabold text-[#14291c]">{block.title || "College Comparison"}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#d9cbb0] bg-[#f6f1e5]">
                <th scope="col" className="py-2.5 px-3 font-bold text-[#14291c]">Criterion</th>
                {colleges.map((c, ci) => (
                  <th key={ci} scope="col" className="py-2.5 px-3 font-bold text-[#14291c]">
                    {c.available && c.slug ? (
                      <Link href={`/colleges/${c.slug}`} className="text-[#1f3d2b] hover:underline">
                        {c.name}
                      </Link>
                    ) : (
                      c.name || `College #${c.id}`
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {criteria.map((cr, ri) => (
                <tr key={ri} className="border-b border-[#e8dcc4] last:border-0">
                  <th scope="row" className="py-2.5 px-3 font-semibold text-[#3f4f44]">{cr.label}</th>
                  {colleges.map((_, ci) => (
                    <td key={ci} className="py-2.5 px-3 text-[#14291c]">{(cr.values || [])[ci] || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {block.verdict && (
          <div className="rounded-xl bg-[#e8dcc4]/60 px-4 py-3 text-sm text-[#14291c]">
            <strong>Verdict:</strong> {block.verdict}
          </div>
        )}
      </section>
    );
  }

  if (block.type === "fee_structure") {
    const items = Array.isArray(block.items) ? block.items : [];
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#14291c] flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#1f3d2b]" /> {block.title || "Fee Structure"}
          </h3>
          {block.academic_year && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#e8dcc4] text-[#14291c] text-xs font-bold">
              {block.academic_year}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#d9cbb0] bg-[#f6f1e5]">
                <th scope="col" className="py-2 px-3 font-bold">Component</th>
                <th scope="col" className="py-2 px-3 font-bold">Amount</th>
                <th scope="col" className="py-2 px-3 font-bold">Period</th>
                <th scope="col" className="py-2 px-3 font-bold">Notes</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={idx} className="border-b border-[#e8dcc4] last:border-0">
                  <td className="py-2 px-3 font-semibold text-[#14291c]">{it.component}</td>
                  <td className="py-2 px-3 font-bold text-[#1f3d2b] tabular-nums">{it.amount}</td>
                  <td className="py-2 px-3 text-[#3f4f44]">{it.period || "Annual"}</td>
                  <td className="py-2 px-3 text-[#5a6c60]">{it.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {block.total_note && <p className="text-sm font-semibold text-[#14291c]">{block.total_note}</p>}
        {block.disclaimer && <p className="text-xs text-[#5a6c60]">{block.disclaimer}</p>}
      </section>
    );
  }

  if (block.type === "placement_stats") {
    const metrics = [
      { label: "Placement Rate", value: block.placement_rate },
      { label: "Average Package", value: block.average_package },
      { label: "Median Package", value: block.median_package },
      { label: "Highest Package", value: block.highest_package },
    ].filter((m) => m.value);
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#14291c] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#1f3d2b]" /> {block.title || "Placement Statistics"}
          </h3>
          {block.year && <span className="px-2.5 py-0.5 rounded-full bg-[#e8dcc4] text-xs font-bold">{block.year}</span>}
        </div>
        {metrics.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {metrics.map((m, i) => (
              <div key={i} className="rounded-xl bg-white border border-[#e8dcc4] p-3">
                <div className="text-[11px] font-semibold text-[#5a6c60] uppercase">{m.label}</div>
                <div className="text-lg font-extrabold text-[#14291c] mt-0.5 tabular-nums">{m.value}</div>
              </div>
            ))}
          </div>
        )}
        {Array.isArray(block.top_recruiters) && block.top_recruiters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-[#3f4f44] mr-1">Top Recruiters:</span>
            {block.top_recruiters.map((rec, i) => (
              <span key={i} className="px-2.5 py-0.5 rounded-full bg-white border border-[#d9cbb0] font-semibold text-[#14291c]">
                {rec}
              </span>
            ))}
          </div>
        )}
        {Array.isArray(block.highlights) && block.highlights.length > 0 && (
          <ul className="list-disc pl-5 text-sm text-[#3f4f44] space-y-1">
            {block.highlights.map((h, i) => <li key={i}>{h}</li>)}
          </ul>
        )}
      </section>
    );
  }

  if (block.type === "cutoff_table") {
    const rows = Array.isArray(block.rows) ? block.rows : [];
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#14291c]">{block.title || "Cutoff Ranks"}</h3>
          <span className="text-xs font-bold text-[#1f3d2b]">
            {[block.exam_name, block.year, block.round_name].filter(Boolean).join(" • ")}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#d9cbb0] bg-[#f6f1e5]">
                <th scope="col" className="py-2 px-3 font-bold">Branch / Program</th>
                <th scope="col" className="py-2 px-3 font-bold">Category</th>
                <th scope="col" className="py-2 px-3 font-bold">Quota</th>
                <th scope="col" className="py-2 px-3 font-bold">Opening</th>
                <th scope="col" className="py-2 px-3 font-bold">Closing</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-[#e8dcc4] last:border-0">
                  <td className="py-2 px-3 font-semibold text-[#14291c]">{r.branch_or_program}</td>
                  <td className="py-2 px-3">{r.category || "General"}</td>
                  <td className="py-2 px-3">{r.quota || "—"}</td>
                  <td className="py-2 px-3 tabular-nums">{r.opening_rank || "—"}</td>
                  <td className="py-2 px-3 font-bold text-[#1f3d2b] tabular-nums">{r.closing_rank}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {block.note && <p className="text-xs text-[#5a6c60]">{block.note}</p>}
      </section>
    );
  }

  if (block.type === "admission_timeline") {
    const events = Array.isArray(block.events) ? block.events : [];
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#14291c] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1f3d2b]" /> {block.title || "Admission Timeline"}
          </h3>
          {block.academic_year && <span className="px-2.5 py-0.5 rounded-full bg-[#e8dcc4] text-xs font-bold">{block.academic_year}</span>}
        </div>
        <ol className="space-y-3 border-l-2 border-[#c9d8b8] pl-4">
          {events.map((ev, i) => (
            <li key={i} className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm text-[#14291c]">{ev.phase}</span>
                <span className="text-xs font-semibold text-[#1f3d2b] bg-white border border-[#d9cbb0] px-2 py-0.5 rounded-full">
                  {ev.date_label}
                </span>
              </div>
              {ev.description && <p className="text-sm text-[#3f4f44]">{ev.description}</p>}
            </li>
          ))}
        </ol>
      </section>
    );
  }

  if (block.type === "eligibility_criteria") {
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-3">
        <h3 className="text-lg font-extrabold text-[#14291c] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1f3d2b]" /> {block.title || "Eligibility Criteria"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          {block.min_qualification && <div className="rounded-lg bg-white border border-[#e8dcc4] p-2.5"><strong>Qualification:</strong> {block.min_qualification}</div>}
          {block.min_percentage && <div className="rounded-lg bg-white border border-[#e8dcc4] p-2.5"><strong>Min Score:</strong> {block.min_percentage}</div>}
          {block.age_limit && <div className="rounded-lg bg-white border border-[#e8dcc4] p-2.5"><strong>Age Limit:</strong> {block.age_limit}</div>}
        </div>
        {Array.isArray(block.rules) && block.rules.length > 0 && (
          <ul className="list-disc pl-5 text-sm text-[#3f4f44] space-y-1">
            {block.rules.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        )}
        {block.note && <p className="text-xs text-[#5a6c60]">{block.note}</p>}
      </section>
    );
  }

  if (block.type === "entrance_exam") {
    const href = safeUrl(block.official_url);
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#14291c] flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#1f3d2b]" /> {block.exam_name}
          </h3>
          {href && (
            <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[#1f3d2b] hover:underline">
              Official Portal <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {block.conducting_body && <div className="rounded-lg bg-white border border-[#e8dcc4] p-2.5"><strong>Body:</strong> {block.conducting_body}</div>}
          {block.mode && <div className="rounded-lg bg-white border border-[#e8dcc4] p-2.5"><strong>Mode:</strong> {block.mode}</div>}
          {block.duration && <div className="rounded-lg bg-white border border-[#e8dcc4] p-2.5"><strong>Duration:</strong> {block.duration}</div>}
          {block.total_marks && <div className="rounded-lg bg-white border border-[#e8dcc4] p-2.5"><strong>Marks:</strong> {block.total_marks}</div>}
        </div>
        {block.summary && <p className="text-sm text-[#3f4f44]">{block.summary}</p>}
      </section>
    );
  }

  if (block.type === "scholarship_info") {
    const href = safeUrl(block.application_url);
    return (
      <section key={key} className="my-7 rounded-2xl border border-[#d9cbb0] bg-[#fcf9f2] p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#14291c] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#1f3d2b]" /> {block.title}
          </h3>
          {block.amount_or_benefit && (
            <span className="px-3 py-0.5 rounded-full bg-[#1f3d2b] text-white text-xs font-bold">{block.amount_or_benefit}</span>
          )}
        </div>
        <div className="text-xs text-[#5a6c60]">
          {[block.provider, block.deadline ? `Deadline: ${block.deadline}` : null].filter(Boolean).join(" • ")}
        </div>
        {block.eligibility && <p className="text-sm text-[#3f4f44]">{block.eligibility}</p>}
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[#1f3d2b] hover:underline">
            Apply / View Guidelines <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </section>
    );
  }

  if (block.type === "source_reference") {
    const href = safeUrl(block.source_url);
    return (
      <aside key={key} className="my-6 rounded-xl border border-[#d9cbb0] bg-[#f6f1e5] px-4 py-3 text-xs space-y-1">
        <div className="font-bold text-[#14291c] flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#1f3d2b]" /> {block.title || "Source Reference"}
        </div>
        <div className="text-[#14291c] font-semibold">
          {block.source_title}
          {block.publisher ? ` — ${block.publisher}` : ""}
          {block.accessed_at ? ` (Accessed ${block.accessed_at})` : ""}
        </div>
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#1f3d2b] hover:underline break-all">
            {href} <ExternalLink className="w-3 h-3 flex-shrink-0" />
          </a>
        )}
        {block.note && <p className="text-[#5a6c60]">{block.note}</p>}
      </aside>
    );
  }

  return null;
}
