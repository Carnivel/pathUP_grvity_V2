"use client";
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CORE_V2_PREVIEW } from '@/lib/catalogMode';
import Records from '../catalog-v2/Records';
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FolderTree, GitMerge, Layers, Plus } from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

function TaxonomyContent() {
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [catName, setCatName] = useState("");
  const [catParentId, setCatParentId] = useState("");
  const [tagName, setTagName] = useState("");
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [msg, setMsg] = useState("");

  const loadAll = useCallback(async () => {
    const [cRes, tRes] = await Promise.all([studioApi.listCategories(), studioApi.listTags()]);
    setCategories(cRes?.results || []);
    setTags(tRes?.results || []);
  }, []);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  return (
    <div className="p-5 lg:p-7 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Taxonomy &amp; Hierarchy Management</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Organize hierarchical content categories, canonical article tags, and course taxonomy links.
          </p>
        </div>
        <Link href="/studio/courses" className="cms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs no-underline text-inherit">
          <Layers className="w-3.5 h-3.5" /> Open Course Mappings &amp; Aliases →
        </Link>
      </div>

      {msg && (
        <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-2.5 text-xs font-semibold text-[#1E2B18]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="cms-card p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-1.5"><FolderTree className="w-4 h-4 text-[#46583B]" /> Hierarchical Categories ({categories.length})</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!catName.trim()) return;
              try {
                await studioApi.createCategory({
                  name: catName.trim(),
                  parent: catParentId ? Number(catParentId) : null,
                });
                setCatName("");
                setCatParentId("");
                setMsg("Category created.");
                await loadAll();
              } catch (err) {
                setMsg(err.message);
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs"
          >
            <input type="text" value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="New category name..." className="px-3 py-1.5 cms-input" />
            <select value={catParentId} onChange={(e) => setCatParentId(e.target.value)} className="px-3 py-1.5 cms-input">
              <option value="">Top-level (no parent)</option>
              {categories.map((c) => <option key={c.id} value={c.id}>Parent: {c.name}</option>)}
            </select>
            <button type="submit" className="cms-btn-primary inline-flex items-center justify-center gap-1 px-4 py-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <ul className="divide-y divide-[var(--cms-border)] text-xs">
            {categories.map((c) => (
              <li key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold">{c.parent_name ? `${c.parent_name} › ` : ""}{c.name}</span>
                  <div className="font-mono text-[11px] text-[var(--cms-text-muted)]">{c.slug}</div>
                </div>
                <select
                  value={c.parent || ""}
                  onChange={async (e) => {
                    await studioApi.updateCategory(c.id, { parent: e.target.value ? Number(e.target.value) : null });
                    setMsg(`Updated hierarchy for '${c.name}'.`);
                    await loadAll();
                  }}
                  className="px-2 py-1 cms-input text-[11px]"
                >
                  <option value="">Top-level</option>
                  {categories.filter((p) => p.id !== c.id).map((p) => <option key={p.id} value={p.id}>Under {p.name}</option>)}
                </select>
              </li>
            ))}
          </ul>
        </section>

        <section className="cms-card p-5 space-y-4">
          <h2 className="text-sm font-bold">Tags ({tags.length})</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!tagName.trim()) return;
              try {
                await studioApi.createTag(tagName.trim());
                setTagName("");
                setMsg("Tag saved.");
                await loadAll();
              } catch (err) {
                setMsg(err.message);
              }
            }}
            className="flex gap-2"
          >
            <input type="text" value={tagName} onChange={(e) => setTagName(e.target.value)} placeholder="New tag name (e.g. KEAM)..." className="flex-1 px-3 py-1.5 cms-input" />
            <button type="submit" className="cms-btn-primary inline-flex items-center gap-1 px-4 py-1.5 text-xs cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <span
                key={t.id}
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                  t.merged_into_slug
                    ? "bg-stone-100 text-stone-500 border-stone-200 line-through"
                    : "bg-[#E8EEDC] text-[#1E2B18] border-[#C9D8B8]"
                }`}
              >
                #{t.name}
                {t.merged_into_slug ? ` → #${t.merged_into_slug}` : ""}
              </span>
            ))}
          </div>

          <div className="pt-4 border-t border-[var(--cms-border)] space-y-2 text-xs">
            <div className="font-bold uppercase text-[var(--cms-text-muted)] flex items-center gap-1">
              <GitMerge className="w-3.5 h-3.5" /> Merge Duplicate Tag
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={mergeSource} onChange={(e) => setMergeSource(e.target.value)} className="flex-1 px-3 py-2 cms-input">
                <option value="">Source tag...</option>
                {tags.filter((t) => !t.merged_into).map((t) => <option key={t.id} value={t.id}>#{t.name}</option>)}
              </select>
              <select value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} className="flex-1 px-3 py-2 cms-input">
                <option value="">Canonical target...</option>
                {tags.filter((t) => !t.merged_into).map((t) => <option key={t.id} value={t.id}>#{t.name}</option>)}
              </select>
              <button
                type="button"
                onClick={async () => {
                  if (!mergeSource || !mergeTarget) return;
                  try {
                    await studioApi.mergeTag(Number(mergeSource), Number(mergeTarget));
                    setMsg("Tags merged successfully.");
                    setMergeSource("");
                    setMergeTarget("");
                    await loadAll();
                  } catch (err) {
                    setMsg(err.message);
                  }
                }}
                className="cms-btn-primary px-4 py-2 cursor-pointer"
              >
                Merge
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function StudioTaxonomyPage() {
  return <StudioShell><Suspense><TaxonomyArea /></Suspense></StudioShell>;
}

function TaxonomyArea() {
  const params = useSearchParams();
  return CORE_V2_PREVIEW && params.get('area') !== 'editorial' ? <Records section="taxonomy" /> : <TaxonomyContent />;
}
