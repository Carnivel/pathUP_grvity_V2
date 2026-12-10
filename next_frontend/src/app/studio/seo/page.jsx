"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, FileText, Globe, Plus, RefreshCw, Route, SearchCheck, Trash2 } from "lucide-react";
import StudioShell, { STATUS_BADGE_MAP } from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

const TABS = [
  { id: "landing", label: "Landing Pages (/explore)", icon: Globe },
  { id: "redirects", label: "Redirects (301/302/410)", icon: Route },
  { id: "notfound", label: "404 Monitor", icon: AlertTriangle },
  { id: "static", label: "Static Pages", icon: FileText },
];

export default function StudioSeoControlCenterPage() {
  return (
    <StudioShell>
      {() => <SeoControlWorkspace />}
    </StudioShell>
  );
}

function SeoControlWorkspace() {
  const [tab, setTab] = useState("landing");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [landingPages, setLandingPages] = useState([]);
  const [redirects, setRedirects] = useState([]);
  const [notFounds, setNotFounds] = useState([]);
  const [staticPages, setStaticPages] = useState([]);

  const [lpForm, setLpForm] = useState({
    slug: "", title: "", h1_title: "", intro_copy: "", state: "", city: "", ownership_type: "", stream: "", status: "PUBLISHED",
  });
  const [redForm, setRedForm] = useState({ source_path: "", target_path: "", status_code: 301, note: "" });
  const [spForm, setSpForm] = useState({ slug: "about", title: "", subtitle: "", body_text: "", status: "PUBLISHED" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [lpRes, rdRes, nfRes, spRes] = await Promise.all([
        studioApi.listSeoPages(),
        studioApi.listRedirects(),
        studioApi.listNotFoundEvents(),
        studioApi.listStaticPages(),
      ]);
      setLandingPages(lpRes?.results || []);
      setRedirects(rdRes?.results || []);
      setNotFounds(nfRes?.results || []);
      setStaticPages(spRes?.results || []);
    } catch (e) {
      setError(e?.message || "Could not load SEO Control Center data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div className="cms-page-container space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SEO Control Center</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Manage /explore/[slug] landing pages, single-hop 301/302/410 redirects, 404 triage, static pages, and Redis SEO aggregates.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setNotice("");
            setError("");
            try {
              const res = await studioApi.precomputeSeoAggregates();
              setNotice(res?.summary || "Precomputed SEO aggregates.");
            } catch (e) {
              setError(e?.message || "Failed to precompute aggregates.");
            } finally {
              setBusy(false);
            }
          }}
          className="cms-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <SearchCheck className="w-4 h-4" /> Refresh Redis SEO Aggregates
        </button>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-900">{error}</div>}
      {notice && <div className="rounded-xl bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-2.5 text-xs text-[#1E2B18]">{notice}</div>}

      <div className="cms-card p-1.5 flex flex-wrap gap-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                active ? "bg-[#46583B] text-white" : "text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="cms-card p-10 text-center text-xs text-[var(--cms-text-muted)]">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" /> Loading SEO workspace...
        </div>
      ) : (
        <>
          {tab === "landing" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  setError("");
                  try {
                    await studioApi.createSeoPage({
                      slug: lpForm.slug,
                      title: lpForm.title,
                      h1_title: lpForm.h1_title,
                      intro_copy: lpForm.intro_copy,
                      status: lpForm.status,
                      filter_criteria: {
                        ...(lpForm.state ? { state: lpForm.state } : {}),
                        ...(lpForm.city ? { city: lpForm.city } : {}),
                        ...(lpForm.ownership_type ? { ownership_type: lpForm.ownership_type } : {}),
                        ...(lpForm.stream ? { stream: lpForm.stream } : {}),
                      },
                    });
                    setLpForm({ slug: "", title: "", h1_title: "", intro_copy: "", state: "", city: "", ownership_type: "", stream: "", status: "PUBLISHED" });
                    setNotice("Created SEO landing page.");
                    await loadAll();
                  } catch (err) {
                    setError(err?.message || "Failed to create landing page.");
                  } finally {
                    setBusy(false);
                  }
                }}
                className="lg:col-span-5 cms-card p-5 space-y-3 h-fit"
              >
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Plus className="w-4 h-4 text-[#5b7349]" /> Create /explore/[slug] Page</h2>
                <input required type="text" value={lpForm.slug} onChange={(e) => setLpForm({ ...lpForm, slug: e.target.value })} placeholder="Slug (e.g. kerala-govt-engineering)" className="cms-input w-full px-3 py-2 font-mono" />
                <input required type="text" value={lpForm.title} onChange={(e) => setLpForm({ ...lpForm, title: e.target.value })} placeholder="Page Title" className="cms-input w-full px-3 py-2" />
                <textarea rows={2} value={lpForm.intro_copy} onChange={(e) => setLpForm({ ...lpForm, intro_copy: e.target.value })} placeholder="Introductory SEO copy..." className="cms-input w-full px-3 py-2" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={lpForm.state} onChange={(e) => setLpForm({ ...lpForm, state: e.target.value })} placeholder="State (e.g. Kerala)" className="cms-input px-3 py-1.5" />
                  <input type="text" value={lpForm.city} onChange={(e) => setLpForm({ ...lpForm, city: e.target.value })} placeholder="City (optional)" className="cms-input px-3 py-1.5" />
                  <select value={lpForm.ownership_type} onChange={(e) => setLpForm({ ...lpForm, ownership_type: e.target.value })} className="cms-input px-3 py-1.5">
                    <option value="">Any Ownership</option>
                    <option value="Government">Government</option>
                    <option value="Private">Private</option>
                    <option value="Aided">Aided</option>
                  </select>
                  <select value={lpForm.status} onChange={(e) => setLpForm({ ...lpForm, status: e.target.value })} className="cms-input px-3 py-1.5">
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
                <button type="submit" disabled={busy} className="w-full cms-btn-primary py-2 font-semibold cursor-pointer">Create Landing Page</button>
              </form>

              <div className="lg:col-span-7 cms-card overflow-hidden">
                <table className="w-full">
                  <thead className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-left">
                    <tr>
                      <th className="px-4 py-2.5">Landing Page</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cms-border)]">
                    {landingPages.length === 0 ? (
                      <tr><td colSpan={3} className="px-4 py-8 text-center text-[var(--cms-text-muted)]">No landing pages created yet.</td></tr>
                    ) : landingPages.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-bold">{p.title}</div>
                          <div className="text-[11px] font-mono text-[var(--cms-text-muted)]">/explore/{p.slug}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE_MAP[p.status] || "bg-slate-100"}`}>{p.status}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {p.status === "PUBLISHED" && (
                              <Link href={`/explore/${p.slug}`} target="_blank" className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-[var(--cms-surface-subtle)]">
                                <ExternalLink className="w-4 h-4" />
                              </Link>
                            )}
                            <button type="button" onClick={async () => { await studioApi.deleteSeoPage(p.id); await loadAll(); }} className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-rose-50 text-rose-700 cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "redirects" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  setError("");
                  try {
                    await studioApi.createRedirect(redForm);
                    setRedForm({ source_path: "", target_path: "", status_code: 301, note: "" });
                    setNotice("Saved redirect rule (chains collapsed to single hop).");
                    await loadAll();
                  } catch (err) {
                    setError(err?.message || "Redirect rule rejected.");
                  } finally {
                    setBusy(false);
                  }
                }}
                className="lg:col-span-5 cms-card p-5 space-y-3 h-fit"
              >
                <h2 className="text-sm font-bold">Add Redirect Rule</h2>
                <input required type="text" value={redForm.source_path} onChange={(e) => setRedForm({ ...redForm, source_path: e.target.value })} placeholder="Source path (e.g. /old-guides/keam)" className="cms-input w-full px-3 py-2 font-mono" />
                <select value={redForm.status_code} onChange={(e) => setRedForm({ ...redForm, status_code: Number(e.target.value) })} className="cms-input w-full px-3 py-2">
                  <option value={301}>301 Permanent Redirect</option>
                  <option value={302}>302 Temporary Redirect</option>
                  <option value={410}>410 Gone (Withdrawn)</option>
                </select>
                {redForm.status_code !== 410 && (
                  <input required type="text" value={redForm.target_path} onChange={(e) => setRedForm({ ...redForm, target_path: e.target.value })} placeholder="Target path (e.g. /guides/keam-2026)" className="cms-input w-full px-3 py-2 font-mono" />
                )}
                <input type="text" value={redForm.note} onChange={(e) => setRedForm({ ...redForm, note: e.target.value })} placeholder="Reason / note" className="cms-input w-full px-3 py-2" />
                <button type="submit" disabled={busy} className="w-full cms-btn-primary py-2 font-semibold cursor-pointer">Save Redirect</button>
              </form>

              <div className="lg:col-span-7 cms-card overflow-hidden">
                <table className="w-full">
                  <thead className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-left">
                    <tr>
                      <th className="px-4 py-2.5">Source → Target</th>
                      <th className="px-3 py-2.5">Code</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cms-border)]">
                    {redirects.length === 0 ? (
                      <tr><td colSpan={3} className="px-4 py-8 text-center text-[var(--cms-text-muted)]">No redirect rules configured.</td></tr>
                    ) : redirects.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-2.5 font-mono">
                          <div className="font-semibold">{r.source_path}</div>
                          <div className="text-[11px] text-[var(--cms-text-muted)]">→ {r.target_path || "410 Gone"}</div>
                        </td>
                        <td className="px-3 py-2.5 font-bold">{r.status_code}</td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <button type="button" onClick={async () => { await studioApi.deleteRedirect(r.id); await loadAll(); }} className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-rose-50 text-rose-700 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "notfound" && (
            <div className="cms-card overflow-hidden text-xs">
              <table className="w-full">
                <thead className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-left">
                  <tr>
                    <th className="px-4 py-2.5">Unmatched Path</th>
                    <th className="px-3 py-2.5">Hits</th>
                    <th className="px-3 py-2.5">Resolution</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cms-border)]">
                  {notFounds.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-[var(--cms-text-muted)]">No 404 events recorded.</td></tr>
                  ) : notFounds.map((nf) => (
                    <tr key={nf.id}>
                      <td className="px-4 py-2.5 font-mono">{nf.path}</td>
                      <td className="px-3 py-2.5 font-bold cms-tabular">{nf.hit_count}</td>
                      <td className="px-3 py-2.5">{nf.resolved_target ? `→ ${nf.resolved_target}` : nf.is_ignored ? "Ignored" : "Unresolved"}</td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setRedForm({ source_path: nf.path, target_path: "", status_code: 301, note: "From 404 monitor" });
                            setTab("redirects");
                          }}
                          className="cms-btn-secondary px-2.5 py-1 cursor-pointer"
                        >
                          Create Redirect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "static" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    await studioApi.upsertStaticPage({
                      slug: spForm.slug,
                      title: spForm.title,
                      subtitle: spForm.subtitle,
                      status: spForm.status,
                      body_blocks: spForm.body_text ? [{ type: "paragraph", text: spForm.body_text }] : [],
                    });
                    setNotice(`Saved static page /${spForm.slug}.`);
                    await loadAll();
                  } catch (err) {
                    setError(err?.message || "Failed to save static page.");
                  } finally {
                    setBusy(false);
                  }
                }}
                className="lg:col-span-5 cms-card p-5 space-y-3 h-fit"
              >
                <h2 className="text-sm font-bold">Manage Static Page</h2>
                <input required type="text" value={spForm.slug} onChange={(e) => setSpForm({ ...spForm, slug: e.target.value })} placeholder="Slug (about, admissions, scholarships)" className="cms-input w-full px-3 py-2 font-mono" />
                <input required type="text" value={spForm.title} onChange={(e) => setSpForm({ ...spForm, title: e.target.value })} placeholder="Page Title" className="cms-input w-full px-3 py-2" />
                <input type="text" value={spForm.subtitle} onChange={(e) => setSpForm({ ...spForm, subtitle: e.target.value })} placeholder="Subtitle" className="cms-input w-full px-3 py-2" />
                <textarea rows={4} value={spForm.body_text} onChange={(e) => setSpForm({ ...spForm, body_text: e.target.value })} placeholder="Body content..." className="cms-input w-full px-3 py-2" />
                <select value={spForm.status} onChange={(e) => setSpForm({ ...spForm, status: e.target.value })} className="cms-input w-full px-3 py-2">
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                </select>
                <button type="submit" disabled={busy} className="w-full cms-btn-primary py-2 font-semibold cursor-pointer">Save Static Page</button>
              </form>

              <div className="lg:col-span-7 cms-card overflow-hidden">
                <table className="w-full">
                  <thead className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-left">
                    <tr>
                      <th className="px-4 py-2.5">Static Page</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cms-border)]">
                    {staticPages.length === 0 ? (
                      <tr><td colSpan={2} className="px-4 py-8 text-center text-[var(--cms-text-muted)]">No CMS static pages saved yet.</td></tr>
                    ) : staticPages.map((sp) => (
                      <tr key={sp.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-bold">{sp.title}</div>
                          <div className="text-[11px] font-mono text-[var(--cms-text-muted)]">/{sp.slug}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE_MAP[sp.status] || "bg-slate-100"}`}>{sp.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
