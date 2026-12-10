"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Archive,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileWarning,
  Filter,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import StudioShell, { STATUS_BADGE_MAP } from "../StudioShell";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";
import Records from "../catalog-v2/Records";

function formatRelative(iso) {
  if (!iso) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function StudioCollegesPage() {
  if (CORE_V2_PREVIEW) return <StudioShell><Records section="colleges" /></StudioShell>;
  return (
    <StudioShell>
      {({ user }) => <CollegesDirectoryWorkspace user={user} />}
    </StudioShell>
  );
}

function CollegesDirectoryWorkspace({ user }) {
  const router = useRouter();
  const [colleges, setColleges] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [facets, setFacets] = useState({ states: [], ownership_types: ["Government", "Private", "Aided"] });
  const [dashKpis, setDashKpis] = useState(null);
  const [recentProposals, setRecentProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filters & Pagination
  const [q, setQ] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("");
  const [verFilter, setVerFilter] = useState("");
  const [missingFilter, setMissingFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [districtFilter, setDistrictFilter] = useState("");
  const [accredFilter, setAccredFilter] = useState("");
  const [page, setPage] = useState(0);
  const limit = 25;

  // Create College Proposal Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newState, setNewState] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newDistrict, setNewDistrict] = useState("");
  const [newOwner, setNewOwner] = useState("Private");
  const [newAicte, setNewAicte] = useState("");
  const [newWebsite, setNewWebsite] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [duplicates, setDuplicates] = useState([]);
  const [creating, setCreating] = useState(false);

  const roles = user?.roles || [];
  const canAuthorData =
    user?.is_superuser ||
    roles.some((r) => ["data_editor", "super_admin", "publisher", "content_manager"].includes(r));

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const sp = new URLSearchParams();
      sp.set("limit", String(limit));
      sp.set("offset", String(page * limit));
      if (q.trim()) sp.set("q", q.trim());
      if (stateFilter) sp.set("state", stateFilter);
      if (ownerFilter) sp.set("ownership_type", ownerFilter);
      if (verFilter) sp.set("verification", verFilter);
      if (missingFilter) sp.set("missing", missingFilter);
      if (districtFilter.trim()) sp.set("district", districtFilter.trim());
      if (accredFilter.trim()) sp.set("accreditation", accredFilter.trim());

      const [colRes, dashRes, propRes] = await Promise.all([
        studioApi.listStudioColleges(sp.toString()),
        studioApi.dashboard("").catch(() => null),
        studioApi.listDataProposals("limit=6").catch(() => ({ results: [] })),
      ]);

      setColleges(colRes?.results || []);
      setTotalCount(colRes?.count || 0);
      if (colRes?.facets) setFacets(colRes.facets);
      if (dashRes?.kpis) setDashKpis(dashRes.kpis);
      setRecentProposals(propRes?.results || []);
    } catch (err) {
      setError(err.message || "Failed to load college catalog.");
    } finally {
      setLoading(false);
    }
  }, [page, q, stateFilter, ownerFilter, verFilter, missingFilter, districtFilter, accredFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Duplicate check debounce when adding a college proposal
  useEffect(() => {
    if (!addModalOpen) return;
    if (!newName.trim() && !newAicte.trim()) {
      setDuplicates([]);
      return;
    }
    const timer = setTimeout(async () => {
      const sp = new URLSearchParams();
      if (newName.trim()) sp.set("name", newName.trim());
      if (newCity.trim()) sp.set("city", newCity.trim());
      if (newState.trim()) sp.set("state", newState.trim());
      if (newAicte.trim()) sp.set("aicte_id", newAicte.trim());
      try {
        const res = await studioApi.checkCollegeDuplicates(sp.toString());
        setDuplicates(res?.duplicates || []);
      } catch {
        setDuplicates([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [addModalOpen, newName, newCity, newState, newAicte]);

  const handleCreateProposal = async (e) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const res = await studioApi.createDataProposal({
        target_type: "college",
        action: "create",
        title: `New College: ${newName.trim()} (${newState.trim()})`,
        summary_note: "New college creation proposal staged via /studio/colleges.",
        proposed_payload: {
          name: newName.trim(),
          state: newState.trim(),
          city: newCity.trim(),
          district: newDistrict.trim(),
          ownership_type: newOwner,
          aicte_id: newAicte.trim(),
          website_url: newWebsite.trim(),
        },
        evidences: newSourceUrl.trim()
          ? [
              {
                field_path: "name",
                claim_statement: `Official directory verification for ${newName.trim()}`,
                source_url: newSourceUrl.trim(),
                source_type: "official_website",
              },
            ]
          : [],
      });
      setAddModalOpen(false);
      setNewName("");
      setNewState("");
      setNewCity("");
      setNewDistrict("");
      setNewAicte("");
      setNewWebsite("");
      setNewSourceUrl("");
      setNotice(`Staged creation proposal #${res.id}. Review & submit it in Verification Queue.`);
      router.push(`/studio/verification?proposal=${res.id}`);
    } catch (err) {
      setError(err.message || "Could not create college proposal.");
    } finally {
      setCreating(false);
    }
  };

  const handleStageArchive = async (col) => {
    const action = col.is_archived ? "unarchive" : "archive";
    const confirmed = window.confirm(
      `Stage an ${action} proposal for "${col.name}"? Live visibility will only change after review & publication.`
    );
    if (!confirmed) return;
    setError("");
    try {
      const prop = await studioApi.createDataProposal({
        target_type: "college",
        action,
        target_college_id: col.id,
        title: `${action === "archive" ? "Archive" : "Unarchive"} ${col.name}`,
        summary_note: `Requested via College Directory by ${user?.username}.`,
      });
      await studioApi.submitDataProposal(prop.id);
      setNotice(`Submitted ${action} proposal #${prop.id} for "${col.name}" into Verification Queue.`);
      loadData();
    } catch (err) {
      setError(err.message || `Failed to stage ${action} proposal.`);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const verifiedTotal = dashKpis?.published_colleges ?? 0;
  const pendingTotal = dashKpis?.pending_proposals ?? 0;
  const catalogTotal = dashKpis?.total_colleges ?? totalCount;
  const incompleteTotal = Math.max(0, catalogTotal - verifiedTotal);

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Colleges</h1>
          <p className="text-xs text-[var(--cms-text-secondary)] mt-0.5">
            Governed institution registry — edits stage into reviewed Data Proposals before public visibility updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canAuthorData && (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="cms-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add College
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="cms-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" /> Filters
          </button>
          <Link
            href="/studio/verification"
            className="cms-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 no-underline"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Queue ({pendingTotal})
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-3 text-xs text-[#1E2B18] font-medium flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip matching Mockup 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Total Colleges", value: catalogTotal, sub: "Scoped institutional records", icon: Building2 },
          { label: "Published & Live", value: verifiedTotal, sub: "Completed non-archived profiles", icon: ShieldCheck },
          { label: "Draft / Incomplete", value: incompleteTotal, sub: "Awaiting field completion or approval", icon: FileWarning },
          { label: "Active Proposals", value: pendingTotal, sub: "In verification / approval queue", icon: Clock },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="cms-card p-4 relative overflow-hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#5B7349] text-white flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[var(--cms-text-secondary)]">{card.label}</div>
                    <div className="text-2xl font-bold cms-tabular mt-0.5">{card.value.toLocaleString("en-IN")}</div>
                  </div>
                </div>
              </div>
              <div className="mt-2.5 pt-2 border-t border-[var(--cms-border)] text-[11px] text-[var(--cms-text-muted)]">
                {card.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Horizontal Filter Pill Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          type="button"
          onClick={() => {
            setStateFilter("");
            setOwnerFilter("");
            setVerFilter("");
            setMissingFilter("");
            setPage(0);
          }}
          className={`px-3 py-1.5 rounded-full border font-semibold cursor-pointer ${
            !stateFilter && !ownerFilter && !verFilter && !missingFilter
              ? "bg-[#E8EEDC] text-[#1E2B18] border-[#C9D8B8]"
              : "bg-[var(--cms-surface)] border-[var(--cms-border)] text-[var(--cms-text-secondary)]"
          }`}
        >
          All Scoped ({totalCount})
        </button>

        {(facets.states || []).slice(0, 6).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setStateFilter((prev) => (prev === st ? "" : st));
              setPage(0);
            }}
            className={`px-3 py-1.5 rounded-full border font-medium cursor-pointer ${
              stateFilter === st
                ? "bg-[#E8EEDC] text-[#1E2B18] border-[#5B7349]"
                : "bg-[var(--cms-surface)] border-[var(--cms-border)] text-[var(--cms-text-secondary)]"
            }`}
          >
            {st}
          </button>
        ))}

        <span className="text-[var(--cms-border-strong)] px-1">|</span>

        {["Government", "Private", "Aided"].map((own) => (
          <button
            key={own}
            type="button"
            onClick={() => {
              setOwnerFilter((prev) => (prev === own ? "" : own));
              setPage(0);
            }}
            className={`px-3 py-1.5 rounded-full border font-medium cursor-pointer ${
              ownerFilter === own
                ? "bg-[#E8EEDC] text-[#1E2B18] border-[#5B7349]"
                : "bg-[var(--cms-surface)] border-[var(--cms-border)] text-[var(--cms-text-secondary)]"
            }`}
          >
            {own}
          </button>
        ))}
      </div>

      {showFilters && (
        <div className="cms-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold mb-1 text-[var(--cms-text-secondary)]">Verification State</label>
            <select
              value={verFilter}
              onChange={(e) => {
                setVerFilter(e.target.value);
                setPage(0);
              }}
              className="cms-input w-full px-2.5 py-1.5"
            >
              <option value="">All Statuses</option>
              <option value="verified">Verified &amp; Live</option>
              <option value="pending">Has Pending Proposals</option>
              <option value="draft">Draft Only</option>
              <option value="incomplete">Incomplete Fields</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--cms-text-secondary)]">Missing Data Filter</label>
            <select
              value={missingFilter}
              onChange={(e) => {
                setMissingFilter(e.target.value);
                setPage(0);
              }}
              className="cms-input w-full px-2.5 py-1.5"
            >
              <option value="">Any Completeness</option>
              <option value="fees">Offerings Missing Fees</option>
              <option value="website">Missing Website</option>
              <option value="geo">Missing Coordinates</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--cms-text-secondary)]">District</label>
            <input
              type="text"
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setPage(0);
              }}
              placeholder="Filter district..."
              className="cms-input w-full px-2.5 py-1.5"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--cms-text-secondary)]">Accreditation Body</label>
            <input
              type="text"
              value={accredFilter}
              onChange={(e) => {
                setAccredFilter(e.target.value);
                setPage(0);
              }}
              placeholder="e.g. NAAC, NBA..."
              className="cms-input w-full px-2.5 py-1.5"
            />
          </div>
        </div>
      )}

      {/* Main Split Content Grid matching Mockup 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Main Table */}
        <div className="xl:col-span-9 cms-card overflow-hidden">
          <div className="p-3.5 border-b border-[var(--cms-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cms-text-muted)]" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                placeholder="Search colleges by name, city, AICTE code, or ID..."
                className="cms-input w-full pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <div className="text-[11px] text-[var(--cms-text-muted)] cms-tabular">
              Showing {colleges.length ? page * limit + 1 : 0}–{Math.min((page + 1) * limit, totalCount)} of {totalCount}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-[var(--cms-text-secondary)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">College Name</th>
                  <th className="text-left px-3 py-2.5 font-semibold">State</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Type</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Courses / Fees</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Status &amp; Quality</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Updated</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cms-border)]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[var(--cms-text-muted)]">
                      Loading colleges...
                    </td>
                  </tr>
                ) : colleges.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[var(--cms-text-muted)]">
                      No colleges matched the selected filters.
                    </td>
                  </tr>
                ) : (
                  colleges.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--cms-surface-subtle)]/60">
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/studio/colleges/${c.id}/edit`}
                          className="font-semibold text-[var(--cms-text-primary)] hover:underline no-underline block"
                        >
                          {c.name}
                        </Link>
                        <div className="text-[11px] text-[var(--cms-text-muted)]">
                          {[c.city, c.district, c.aicte_id ? `ID ${c.aicte_id}` : `#${c.id}`].filter(Boolean).join(" · ")}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--cms-active-surface)] text-[11px] font-medium">
                          {c.state || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="px-2 py-0.5 rounded-full border border-[var(--cms-border)] text-[11px]">
                          {c.ownership_type}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 cms-tabular">
                        <div className="font-semibold">{c.offerings_count} courses</div>
                        <div className="text-[11px] text-[var(--cms-text-muted)]">{c.offerings_with_fee} with fee</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {c.is_archived ? (
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_BADGE_MAP.ARCHIVED}`}>
                              Archived
                            </span>
                          ) : c.status === "completed" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border bg-[#E8EEDC] text-[#1E2B18] border-[#C9D8B8] text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Published v{c.version}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border bg-amber-50 text-amber-900 border-amber-200 text-[10px] font-bold">
                              <Clock className="w-3 h-3" /> Draft
                            </span>
                          )}
                          <span className="text-[10px] font-semibold text-[var(--cms-text-muted)] cms-tabular">
                            {c.completeness_percent}%
                          </span>
                        </div>
                        {c.pending_proposals_count > 0 && (
                          <div className="text-[10px] text-sky-700 font-semibold mt-0.5">
                            {c.pending_proposals_count} pending proposal(s)
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-[var(--cms-text-muted)]">
                        {formatRelative(c.updated_at)}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/studio/colleges/${c.id}/preview`}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-[var(--cms-surface-subtle)] text-[var(--cms-text-secondary)] shrink-0"
                            title="Preview Studio Page"
                            aria-label={`Preview ${c.name}`}
                          >
                            <Eye className="w-4 h-4 shrink-0" />
                          </Link>
                          <Link
                            href={`/studio/colleges/${c.id}/edit`}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-[var(--cms-surface-subtle)] text-[#46583B] shrink-0"
                            title="Open 9-Tab Editor"
                            aria-label={`Edit ${c.name}`}
                          >
                            <Pencil className="w-4 h-4 shrink-0" />
                          </Link>
                          {canAuthorData && (
                            <button
                              type="button"
                              onClick={() => handleStageArchive(c)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-rose-50 text-[var(--cms-text-muted)] hover:text-rose-700 cursor-pointer shrink-0"
                              title={c.is_archived ? "Propose Unarchive" : "Propose Archive"}
                              aria-label={c.is_archived ? `Propose unarchive ${c.name}` : `Propose archive ${c.name}`}
                            >
                              <Archive className="w-4 h-4 shrink-0" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-[var(--cms-border)] flex items-center justify-between text-xs">
            <span className="text-[var(--cms-text-muted)]">
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="cms-btn-secondary px-3 py-1 text-xs cursor-pointer disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="cms-btn-secondary px-3 py-1 text-xs cursor-pointer disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Right Summary Rail matching Mockup 2 */}
        <div className="xl:col-span-3 space-y-4">
          <div className="cms-card p-4 space-y-3 text-xs">
            <h2 className="font-bold text-sm">College Database Summary</h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--cms-text-secondary)]">Total in Scope</span>
                <span className="font-bold cms-tabular">{catalogTotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--cms-text-secondary)]">Published &amp; Indexed</span>
                <span className="font-bold text-[#46583B] cms-tabular">{verifiedTotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--cms-text-secondary)]">Draft / Needs Data</span>
                <span className="font-bold text-amber-700 cms-tabular">{incompleteTotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--cms-text-secondary)]">Pending Proposals</span>
                <span className="font-bold text-sky-700 cms-tabular">{pendingTotal}</span>
              </div>
            </div>
          </div>

          <div className="cms-card p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Recent Proposals</h2>
              <Link href="/studio/verification" className="text-[11px] font-semibold text-[#5B7349] hover:underline no-underline">
                View Queue →
              </Link>
            </div>
            {recentProposals.length === 0 ? (
              <p className="text-[11px] text-[var(--cms-text-muted)]">No staged college proposals yet.</p>
            ) : (
              <div className="space-y-2">
                {recentProposals.map((p) => (
                  <Link
                    key={p.id}
                    href={`/studio/verification?proposal=${p.id}`}
                    className="block p-2 rounded-lg border border-[var(--cms-border)] hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                  >
                    <div className="font-semibold truncate">{p.title}</div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--cms-text-muted)] mt-1">
                      <span>{p.target_state || "India"}</span>
                      <span className={`px-1.5 py-0.5 rounded border font-semibold ${STATUS_BADGE_MAP[p.status] || ""}`}>
                        {p.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add College Proposal Modal w/ Live Duplicate Prevention */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form onSubmit={handleCreateProposal} className="cms-card max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Propose New College</h2>
              <button type="button" onClick={() => setAddModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">College Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full official institution name"
                  className="cms-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={newState}
                  onChange={(e) => setNewState(e.target.value)}
                  placeholder="e.g. Kerala"
                  className="cms-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="e.g. Thrissur"
                  className="cms-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">District</label>
                <input
                  type="text"
                  value={newDistrict}
                  onChange={(e) => setNewDistrict(e.target.value)}
                  className="cms-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Ownership Type</label>
                <select value={newOwner} onChange={(e) => setNewOwner(e.target.value)} className="cms-input w-full px-3 py-2">
                  <option value="Government">Government</option>
                  <option value="Private">Private</option>
                  <option value="Aided">Aided</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">AICTE / AISHE ID</label>
                <input
                  type="text"
                  value={newAicte}
                  onChange={(e) => setNewAicte(e.target.value)}
                  placeholder="Optional code"
                  className="cms-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Official Website</label>
                <input
                  type="url"
                  value={newWebsite}
                  onChange={(e) => setNewWebsite(e.target.value)}
                  placeholder="https://..."
                  className="cms-input w-full px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Verification Source URL</label>
                <input
                  type="url"
                  value={newSourceUrl}
                  onChange={(e) => setNewSourceUrl(e.target.value)}
                  placeholder="https://... (official website, prospectus, or NIRF link)"
                  className="cms-input w-full px-3 py-2"
                />
              </div>
            </div>

            {duplicates.length > 0 && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1">
                <div className="font-bold">Potential Duplicates Detected ({duplicates.length})</div>
                {duplicates.map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-2">
                    <span>
                      #{d.id} {d.name} ({[d.city, d.state].filter(Boolean).join(", ")}) — {d.reason}
                    </span>
                    <Link href={`/studio/colleges/${d.id}/edit`} className="font-semibold underline">
                      Open Existing
                    </Link>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddModalOpen(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={creating} className="cms-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60">
                {creating ? "Staging Proposal..." : "Stage College Draft Proposal"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
