"use client";
import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Eye,
  GraduationCap,
  HelpCircle,
  History,
  Image as ImageIcon,
  Layers,
  Link2,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import StudioShell, { STATUS_BADGE_MAP } from "../../../StudioShell";
import MediaPickerModal from "../../../components/editor/MediaPickerModal";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";
import { LegacyRecord } from "../../../catalog-v2/Records";

const TABS = [
  { id: "overview", label: "Overview", icon: Building2 },
  { id: "basic", label: "Basic Info", icon: ShieldCheck },
  { id: "admissions", label: "Admissions", icon: GraduationCap },
  { id: "fees", label: "Fees & Offerings", icon: DollarSign },
  { id: "placements", label: "Placements", icon: TrendingUp },
  { id: "facilities", label: "Facilities", icon: Layers },
  { id: "gallery", label: "Gallery", icon: ImageIcon },
  { id: "faqs", label: "Scholarships & FAQs", icon: HelpCircle },
  { id: "seo", label: "SEO & Sources", icon: Link2 },
];

const FEE_STATUS_LABELS = {
  known: "Known Fee",
  confirmed_zero: "Confirmed ₹0 Tuition (Requires Citation)",
  unknown: "Unknown / Not Disclosed",
  on_enquiry: "Fee on Enquiry",
};

const BILLING_LABELS = {
  per_year: "Per Year",
  per_semester: "Per Semester (×2 est./yr)",
  total_program: "Total Program (÷ duration)",
  one_time: "One Time",
};

function annualPreview(amount, billingPeriod, durationYears) {
  const num = Number(amount);
  if (!amount || Number.isNaN(num) || num <= 0) return null;
  if (billingPeriod === "per_semester") return Math.round(num * 2);
  if (billingPeriod === "total_program" || billingPeriod === "one_time") {
    const dur = Math.max(1, Number(durationYears) || 4);
    return Math.round(num / dur);
  }
  return Math.round(num);
}

export default function StudioCollegeEditPage({ params }) {
  const resolved = use(params);
  if (CORE_V2_PREVIEW) return <StudioShell><LegacyRecord kind="campus" id={resolved.id} /></StudioShell>;
  return (
    <StudioShell>
      {({ user }) => <CollegeEditorWorkspace collegeId={Number(resolved.id)} user={user} />}
    </StudioShell>
  );
}

function CollegeEditorWorkspace({ collegeId, user }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [placementMediaOpen, setPlacementMediaOpen] = useState(false);

  // Active proposal tracking & citations
  const [activeProposalId, setActiveProposalId] = useState(null);
  const [evidences, setEvidences] = useState([]);
  const [newCitation, setNewCitation] = useState({ field_path: "general", claim_statement: "", source_url: "", source_type: "official_website", applicable_year: "2026-27" });
  const [summaryNote, setSummaryNote] = useState("");

  // Offering Fee / Create Modal
  const [feeModal, setFeeModal] = useState(null); // null | { mode: 'create'|'update', offering?: ... }
  const [feeForm, setFeeForm] = useState({
    course_id: "",
    seat_intake: "",
    cutoff_rank: "",
    study_mode: "Full-Time",
    course_duration: "4.0",
    tuition_status: "known",
    tuition_amount: "",
    hostel_status: "unknown",
    hostel_amount: "",
    fee_billing_period: "per_year",
    fee_academic_year: "2026-27",
    source_url: "",
    claim_statement: "",
  });

  // Rollback modal
  const [rollbackSnap, setRollbackSnap] = useState(null);
  const [rollbackReason, setRollbackReason] = useState("");

  const roles = user?.roles || [];
  const isPublisher = user?.is_superuser || roles.includes("publisher") || roles.includes("super_admin");
  const storageKey = `pathup_cms_college_draft_${collegeId}`;

  const loadCollege = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await studioApi.getStudioCollege(collegeId);
      setData(res);
      const col = res.college;
      const baseState = {
        name: col.name || "",
        slug: col.slug || "",
        aicte_id: col.aicte_id || "",
        state: col.state || "",
        district: col.district || "",
        city: col.city || "",
        country: col.country || "India",
        address_line: col.address_line || "",
        latitude: col.latitude ?? "",
        longitude: col.longitude ?? "",
        established_year: col.established_year ?? "",
        university_id: col.university_id ?? "",
        ownership_type: col.ownership_type || "Private",
        description: col.description || "",
        nirf_rank: col.nirf_rank ?? "",
        nirf_year: col.nirf_year ?? "",
        nirf_category: col.nirf_category || "",
        website_url: col.website_url || "",
        email: col.email || "",
        phone_number: col.phone_number || "",
        rating: col.rating ?? "",
        seo_title: col.seo_title || "",
        seo_description: col.seo_description || "",
        next_review_date: col.next_review_date || "",
        accreditation_ids: col.accreditations || col.accreditation_ids || [],
        facility_ids: col.facility_ids || [],
        admissions_info: col.admissions_info && typeof col.admissions_info === "object" ? col.admissions_info : {},
        scholarships_info: Array.isArray(col.scholarships_info) ? col.scholarships_info : [],
        college_faqs: Array.isArray(col.college_faqs) ? col.college_faqs : [],
        placement_rate: col.placement_rate ?? "",
        average_salary: col.average_salary ?? "",
        highest_salary: col.highest_salary ?? "",
        placement_year: col.placement_year || "",
        major_recruiters: col.major_recruiters || "",
        placement_image_url: col.placement_image_url || "",
      };
      // Check local draft recovery
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed?.baseVersion === col.version && parsed?.form) {
              setForm({ ...baseState, ...parsed.form });
              if (parsed.activeProposalId) setActiveProposalId(parsed.activeProposalId);
              if (Array.isArray(parsed.evidences)) setEvidences(parsed.evidences);
              setNotice("Restored unsaved local draft changes matching live version.");
              return;
            }
          } catch {
            // ignore corrupted storage
          }
        }
      }
      setForm(baseState);
      const existingDraft = (res.proposals || []).find((p) => p.target_type === "college" && p.status === "DRAFT");
      if (existingDraft) setActiveProposalId(existingDraft.id);
    } catch (err) {
      setError(err.message || "Failed to load college editor.");
    } finally {
      setLoading(false);
    }
  }, [collegeId, storageKey]);

  useEffect(() => {
    loadCollege();
  }, [loadCollege]);

  // Autosave working draft cleanly to browser localStorage
  useEffect(() => {
    if (!form || !data?.college || typeof window === "undefined") return;
    const timer = setTimeout(() => {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          baseVersion: data.college.version,
          activeProposalId,
          evidences,
          form,
        })
      );
    }, 600);
    return () => clearTimeout(timer);
  }, [form, data, activeProposalId, evidences, storageKey]);

  const stageOrUpdateProposal = async (andSubmit = false) => {
    if (!form || !data?.college) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        university_id: form.university_id ? Number(form.university_id) : null,
        established_year: form.established_year ? Number(form.established_year) : null,
        nirf_rank: form.nirf_rank ? Number(form.nirf_rank) : null,
        nirf_year: form.nirf_year ? Number(form.nirf_year) : null,
        placement_rate: form.placement_rate !== "" && form.placement_rate != null ? Number(form.placement_rate) : null,
        average_salary: form.average_salary !== "" && form.average_salary != null ? Number(form.average_salary) : null,
        highest_salary: form.highest_salary !== "" && form.highest_salary != null ? Number(form.highest_salary) : null,
      };
      let prop;
      if (activeProposalId) {
        try {
          prop = await studioApi.updateDataProposal(activeProposalId, {
            title: `Update: ${form.name}`,
            summary_note: summaryNote || "Updated college profile via 9-tab Studio editor.",
            proposed_payload: payload,
            evidences,
          });
        } catch (err) {
          if (err.status !== 409 && err.status !== 404) throw err;
          prop = null;
        }
      }
      if (!prop) {
        prop = await studioApi.createDataProposal({
          target_type: "college",
          action: "update",
          target_college_id: collegeId,
          title: `Update: ${form.name}`,
          summary_note: summaryNote || "Updated college profile via 9-tab Studio editor.",
          proposed_payload: payload,
          evidences,
        });
      }
      setActiveProposalId(prop.id);

      if (andSubmit) {
        prop = await studioApi.submitDataProposal(prop.id);
        if (typeof window !== "undefined") window.localStorage.removeItem(storageKey);
        setNotice(`Submitted proposal #${prop.id} into Verification Queue. Public live page stays untouched until published.`);
        router.push(`/studio/verification?proposal=${prop.id}`);
        return;
      }

      setNotice(`Saved staged draft proposal #${prop.id} (live site untouched).`);
      await loadCollege();
    } catch (err) {
      setError(err.message || "Could not save draft proposal.");
    } finally {
      setSaving(false);
    }
  };

  const openFeeModalForOffering = (off = null) => {
    if (off) {
      setFeeModal({ mode: "update", offering: off });
      setFeeForm({
        course_id: String(off.course_id || ""),
        seat_intake: off.seat_intake ?? "",
        cutoff_rank: off.cutoff_rank || "",
        study_mode: off.study_mode || "Full-Time",
        course_duration: off.course_duration ?? "4.0",
        tuition_status: off.tuition_status || "unknown",
        tuition_amount: off.tuition_amount ?? "",
        hostel_status: off.hostel_status || "unknown",
        hostel_amount: off.hostel_amount ?? "",
        fee_billing_period: off.fee_billing_period || "per_year",
        fee_academic_year: off.fee_academic_year && off.fee_academic_year !== "legacy-unverified" ? off.fee_academic_year : "2026-27",
        source_url: "",
        claim_statement: "",
      });
    } else {
      setFeeModal({ mode: "create" });
      setFeeForm({
        course_id: "",
        seat_intake: "",
        cutoff_rank: "",
        study_mode: "Full-Time",
        course_duration: "4.0",
        tuition_status: "known",
        tuition_amount: "",
        hostel_status: "unknown",
        hostel_amount: "",
        fee_billing_period: "per_year",
        fee_academic_year: "2026-27",
        source_url: "",
        claim_statement: "",
      });
    }
  };

  const handleStageOfferingProposal = async (e) => {
    e.preventDefault();
    if (!feeModal) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...(feeModal.mode === "create" ? { college_id: collegeId, course_id: Number(feeForm.course_id) } : {}),
        seat_intake: feeForm.seat_intake ? Number(feeForm.seat_intake) : null,
        cutoff_rank: feeForm.cutoff_rank,
        study_mode: feeForm.study_mode,
        course_duration: feeForm.course_duration ? feeForm.course_duration : null,
        tuition_status: feeForm.tuition_status,
        tuition_amount: feeForm.tuition_status === "known" ? feeForm.tuition_amount : feeForm.tuition_status === "confirmed_zero" ? "0.00" : null,
        hostel_status: feeForm.hostel_status,
        hostel_amount: feeForm.hostel_status === "known" ? feeForm.hostel_amount : feeForm.hostel_status === "confirmed_zero" ? "0.00" : null,
        fee_billing_period: feeForm.fee_billing_period,
        fee_academic_year: feeForm.fee_academic_year,
        fee_source_url: feeForm.source_url,
      };
      const evidencesPayload = feeForm.source_url
        ? [
            {
              field_path: "tuition_amount",
              claim_statement:
                feeForm.claim_statement ||
                `${FEE_STATUS_LABELS[feeForm.tuition_status]} (${feeForm.fee_academic_year}, ${feeForm.fee_billing_period})`,
              source_url: feeForm.source_url,
              source_type: "official_website",
              applicable_year: feeForm.fee_academic_year,
            },
          ]
        : [];
      const titleLabel =
        feeModal.mode === "create"
          ? `Add Course Offering to ${data.college.name}`
          : `Update Fee/Offering: ${feeModal.offering.course_name}`;

      const prop = await studioApi.createDataProposal({
        target_type: "college_course",
        action: feeModal.mode === "create" ? "create" : "update",
        target_college_course_id: feeModal.mode === "update" ? feeModal.offering.id : null,
        title: titleLabel,
        proposed_payload: payload,
        evidences: evidencesPayload,
      });
      await studioApi.submitDataProposal(prop.id);
      setFeeModal(null);
      setNotice(`Submitted offering/fee proposal #${prop.id} into Verification Queue.`);
      await loadCollege();
    } catch (err) {
      setError(err.message || "Failed to stage offering proposal.");
    } finally {
      setSaving(false);
    }
  };

  const handleRollback = async (e) => {
    e.preventDefault();
    if (!rollbackSnap) return;
    setSaving(true);
    setError("");
    try {
      await studioApi.rollbackCoreSnapshot(rollbackSnap.id, rollbackReason);
      setRollbackSnap(null);
      setRollbackReason("");
      if (typeof window !== "undefined") window.localStorage.removeItem(storageKey);
      setNotice(`Rolled back Core to v${rollbackSnap.version} via compensating snapshot.`);
      await loadCollege();
    } catch (err) {
      setError(err.message || "Rollback failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return <div className="cms-card p-10 text-center text-xs text-[var(--cms-text-muted)]">Loading college editor...</div>;
  }

  const col = data.college;
  const estAnnual = annualPreview(feeForm.tuition_amount, feeForm.fee_billing_period, feeForm.course_duration);

  const checklist = [
    { label: "Core identity (name, state, city, ownership)", ok: Boolean(form.name && form.state && form.city && form.ownership_type) },
    { label: "College description (>= 80 characters)", ok: (form.description || "").trim().length >= 80 },
    { label: "Official contact & website URL", ok: Boolean(form.website_url && (form.email || form.phone_number)) },
    { label: "Geo coordinates & street address", ok: Boolean(form.address_line && form.latitude !== "" && form.longitude !== "") },
    { label: "Accreditation or NIRF ranking", ok: (form.accreditation_ids || []).length > 0 || Boolean(form.nirf_rank) },
    { label: "Facilities assigned", ok: (form.facility_ids || []).length > 0 },
    { label: "Course offerings linked", ok: (data.offerings || []).length > 0 },
    { label: "SEO meta title & description", ok: Boolean(form.seo_title && form.seo_description) },
  ];
  const scorePct = Math.round((checklist.filter((c) => c.ok).length / checklist.length) * 100);

  return (
    <div className="space-y-4">
      {/* Header Action Bar matching Mockup 3 */}
      <div className="cms-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-[#3D5233] text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
            {(col.name || "C")[0]}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold truncate">{col.name}</h1>
              <span className="px-2 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] border border-[#C9D8B8] text-[10px] font-bold">
                {col.is_archived ? "Archived" : col.status === "completed" ? `Live v${col.version}` : "Draft"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] text-[var(--cms-text-muted)] mt-1">
              <span>{[col.city, col.state].filter(Boolean).join(", ")}</span>
              <span>· {col.ownership_type}</span>
              {col.established_year && <span>· Est. {col.established_year}</span>}
              {col.nirf_rank && <span>· NIRF #{col.nirf_rank}</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/studio/colleges/${collegeId}/preview`}
            className="cms-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 no-underline"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => stageOrUpdateProposal(false)}
            className="cms-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Draft Proposal"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => stageOrUpdateProposal(true)}
            className="cms-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Submit for Review
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-900 font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-2.5 text-xs text-[#1E2B18] font-medium flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* 9-Tab Bar matching Mockup 3 */}
      <div className="cms-card p-1.5 flex items-center gap-1 overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                active
                  ? "bg-[#E8EEDC] text-[#1E2B18] shadow-sm"
                  : "text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Main Editor Grid + Sticky Right Governance Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 space-y-4">
          {(activeTab === "overview" || activeTab === "basic") && (
            <div className="cms-card p-5 space-y-4 text-xs">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#46583B]" /> Identity, Location &amp; Recognition
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">College Name *</label>
                  <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="cms-input w-full px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">URL Slug</label>
                  <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="cms-input w-full px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">State *</label>
                  <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="cms-input w-full px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">City *</label>
                  <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="cms-input w-full px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">District</label>
                  <input type="text" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="cms-input w-full px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Ownership Type</label>
                  <select value={form.ownership_type} onChange={(e) => setForm({ ...form, ownership_type: e.target.value })} className="cms-input w-full px-3 py-2">
                    <option value="Government">Government</option>
                    <option value="Private">Private</option>
                    <option value="Aided">Aided</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Established Year</label>
                  <input type="number" value={form.established_year} onChange={(e) => setForm({ ...form, established_year: e.target.value })} className="cms-input w-full px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Affiliated University</label>
                  <select value={form.university_id} onChange={(e) => setForm({ ...form, university_id: e.target.value })} className="cms-input w-full px-3 py-2">
                    <option value="">None / Autonomous</option>
                    {(data.lookups?.universities || []).map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">NIRF Rank</label>
                  <input type="number" value={form.nirf_rank} onChange={(e) => setForm({ ...form, nirf_rank: e.target.value })} className="cms-input w-full px-3 py-2" placeholder="e.g. 42" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">NIRF Year &amp; Category</label>
                  <div className="flex gap-2">
                    <input type="number" value={form.nirf_year} onChange={(e) => setForm({ ...form, nirf_year: e.target.value })} className="cms-input w-24 px-2.5 py-2" placeholder="2026" />
                    <input type="text" value={form.nirf_category} onChange={(e) => setForm({ ...form, nirf_category: e.target.value })} className="cms-input flex-1 px-2.5 py-2" placeholder="Engineering / Overall" />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Full Campus Address</label>
                  <input type="text" value={form.address_line} onChange={(e) => setForm({ ...form, address_line: e.target.value })} className="cms-input w-full px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Latitude</label>
                  <input type="text" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className="cms-input w-full px-3 py-2 font-mono" placeholder="8.5459" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Longitude</label>
                  <input type="text" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className="cms-input w-full px-3 py-2 font-mono" placeholder="76.9063" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Official Website</label>
                  <input type="url" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} className="cms-input w-full px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Official Email &amp; Phone</label>
                  <div className="flex gap-2">
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="cms-input flex-1 px-2.5 py-2" placeholder="admissions@..." />
                    <input type="text" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} className="cms-input flex-1 px-2.5 py-2" placeholder="+91-..." />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">College Overview Description</label>
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Write factual overview summarizing campus history, departments, recognition..."
                  className="cms-input w-full px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Accreditations</label>
                <div className="flex flex-wrap gap-1.5">
                  {(data.lookups?.accreditations || []).map((acc) => {
                    const checked = (form.accreditation_ids || []).includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            accreditation_ids: checked
                              ? prev.accreditation_ids.filter((x) => x !== acc.id)
                              : [...prev.accreditation_ids, acc.id],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer ${
                          checked ? "bg-[#E8EEDC] text-[#1E2B18] border-[#5B7349]" : "border-[var(--cms-border)] text-[var(--cms-text-secondary)]"
                        }`}
                      >
                        {checked ? "✓ " : ""}{acc.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "admissions" && (
            <div className="cms-card p-5 space-y-3 text-xs">
              <h2 className="text-sm font-bold">Admissions Process &amp; Deadlines</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Admission Cycle</label>
                  <input
                    type="text"
                    value={form.admissions_info?.cycle || ""}
                    onChange={(e) => setForm({ ...form, admissions_info: { ...form.admissions_info, cycle: e.target.value } })}
                    placeholder="2026-27"
                    className="cms-input w-full px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Key Entrance Exams</label>
                  <input
                    type="text"
                    value={form.admissions_info?.exams || ""}
                    onChange={(e) => setForm({ ...form, admissions_info: { ...form.admissions_info, exams: e.target.value } })}
                    placeholder="KEAM, JEE Main, GATE"
                    className="cms-input w-full px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Application Start Date</label>
                  <input
                    type="text"
                    value={form.admissions_info?.start_date || ""}
                    onChange={(e) => setForm({ ...form, admissions_info: { ...form.admissions_info, start_date: e.target.value } })}
                    placeholder="e.g. Feb 2026"
                    className="cms-input w-full px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Application Deadline</label>
                  <input
                    type="text"
                    value={form.admissions_info?.deadline || ""}
                    onChange={(e) => setForm({ ...form, admissions_info: { ...form.admissions_info, deadline: e.target.value } })}
                    placeholder="e.g. May 2026"
                    className="cms-input w-full px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Counselling &amp; Selection Summary</label>
                  <textarea
                    rows={4}
                    value={form.admissions_info?.process || ""}
                    onChange={(e) => setForm({ ...form, admissions_info: { ...form.admissions_info, process: e.target.value } })}
                    className="cms-input w-full px-3 py-2"
                  />
                </div>
              </div>
            </div>
          )}

          {(activeTab === "fees" || activeTab === "overview") && (
            <div className="cms-card p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold">Courses &amp; Offering Fee Schedules</h2>
                  <p className="text-[11px] text-[var(--cms-text-muted)]">
                    Distinguishes verified known fees, evidence-backed ₹0 tuition, and undisclosed fees cleanly per offering.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openFeeModalForOffering(null)}
                  className="cms-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Propose Course Offering
                </button>
              </div>

              {(data.offerings || []).length === 0 ? (
                <p className="py-6 text-center text-[var(--cms-text-muted)]">No course offerings attached to this college yet.</p>
              ) : (
                <div className="overflow-x-auto border border-[var(--cms-border)] rounded-xl">
                  <table className="w-full">
                    <thead className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)]">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold">Course</th>
                        <th className="text-left px-3 py-2 font-semibold">Tuition Status &amp; Amount</th>
                        <th className="text-left px-3 py-2 font-semibold">Annual Equivalent</th>
                        <th className="text-left px-3 py-2 font-semibold">Intake</th>
                        <th className="text-right px-3 py-2 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cms-border)]">
                      {data.offerings.map((off) => (
                        <tr key={off.id}>
                          <td className="px-3 py-2">
                            <div className="font-semibold">{off.course_name}</div>
                            <div className="text-[10px] text-[var(--cms-text-muted)]">
                              v{off.version} · {off.fee_academic_year || "unscheduled"} · {off.study_mode}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            {off.tuition_status === "known" ? (
                              <span className="font-semibold text-[#1E2B18] cms-tabular">
                                ₹{Number(off.tuition_amount).toLocaleString("en-IN")} / {off.fee_billing_period.replace("_", " ")}
                              </span>
                            ) : off.tuition_status === "confirmed_zero" ? (
                              <span className="px-2 py-0.5 rounded bg-[#E8EEDC] text-[#1E2B18] font-bold text-[10px]">
                                ₹0 Confirmed Waiver
                              </span>
                            ) : (
                              <span className="text-[var(--cms-text-muted)] italic">
                                {off.tuition_status === "on_enquiry" ? "Fee on Enquiry" : "Unknown / Not Disclosed"}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 cms-tabular">
                            {off.normalized_annual_tuition != null
                              ? `₹${Number(off.normalized_annual_tuition).toLocaleString("en-IN")} / yr`
                              : "—"}
                          </td>
                          <td className="px-3 py-2 cms-tabular">{off.seat_intake ?? "—"}</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => openFeeModalForOffering(off)}
                              className="cms-btn-secondary px-2.5 py-1 text-[11px] cursor-pointer"
                            >
                              Propose Fee Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "placements" && (
            <div className="space-y-4 text-xs">
              <div className="cms-card p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-bold">College Placement Highlights</h2>
                  <p className="text-[var(--cms-text-muted)] mt-0.5">
                    Enter overall college placement statistics (NIRF / brochure figures). Changes stage into a Data Proposal for review before going live.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Placement Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={form.placement_rate}
                      onChange={(e) => setForm({ ...form, placement_rate: e.target.value })}
                      placeholder="e.g. 88.5"
                      className="cms-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Average Package (₹ / yr)</label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={form.average_salary}
                      onChange={(e) => setForm({ ...form, average_salary: e.target.value })}
                      placeholder="e.g. 650000"
                      className="cms-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Highest Package (₹ / yr)</label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={form.highest_salary}
                      onChange={(e) => setForm({ ...form, highest_salary: e.target.value })}
                      placeholder="e.g. 2400000"
                      className="cms-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Placement Year</label>
                    <input
                      type="text"
                      value={form.placement_year}
                      onChange={(e) => setForm({ ...form, placement_year: e.target.value })}
                      placeholder="e.g. 2026"
                      className="cms-input w-full px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Top Recruiters (comma-separated)</label>
                  <input
                    type="text"
                    value={form.major_recruiters}
                    onChange={(e) => setForm({ ...form, major_recruiters: e.target.value })}
                    placeholder="e.g. TCS, Infosys, Wipro, Bosch"
                    className="cms-input w-full px-3 py-2"
                  />
                </div>

                <div className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/40 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[var(--cms-text-primary)]">Placement Photo / Highlight Banner (Optional)</div>
                      <div className="text-[11px] text-[var(--cms-text-muted)]">
                        Shown on the public Placements tab only when a valid image is set. Leave empty if unavailable.
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPlacementMediaOpen(true)}
                        className="cms-btn-secondary px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" /> {form.placement_image_url ? "Change Image" : "Upload / Choose Image"}
                      </button>
                      {form.placement_image_url && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, placement_image_url: "" })}
                          className="text-rose-700 font-semibold hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="url"
                    value={form.placement_image_url}
                    onChange={(e) => setForm({ ...form, placement_image_url: e.target.value })}
                    placeholder="https://... or choose from Studio Media"
                    className="cms-input w-full px-3 py-1.5 font-mono"
                  />
                  {form.placement_image_url && (
                    <div className="pt-1">
                      <img
                        src={form.placement_image_url}
                        alt={`${form.name} placement preview`}
                        className="max-h-48 rounded-lg border border-[var(--cms-border)] object-contain bg-white"
                      />
                    </div>
                  )}
                </div>
              </div>

              {(data.offerings || []).length > 0 && (
                <div className="cms-card p-5 space-y-3">
                  <h3 className="text-sm font-bold">Course-Wise Placement Overrides (Optional)</h3>
                  <p className="text-[var(--cms-text-muted)]">
                    Individual course-level metrics (when available) appear alongside college-level highlights.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {data.offerings.slice(0, 6).map((off) => (
                      <div key={off.id} className="p-3 rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/40">
                        <div className="font-bold truncate">{off.course_name}</div>
                        <div className="mt-1.5 space-y-1 text-[11px]">
                          <div>Rate: {off.placement_rate != null ? `${off.placement_rate}%` : "Not reported"}</div>
                          <div>Avg Salary: {off.average_salary != null ? `₹${Number(off.average_salary).toLocaleString("en-IN")}` : "—"}</div>
                          <div>Highest: {off.highest_salary != null ? `₹${Number(off.highest_salary).toLocaleString("en-IN")}` : "—"}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "facilities" && (
            <div className="cms-card p-5 space-y-3 text-xs">
              <h2 className="text-sm font-bold">Campus Facilities Matrix</h2>
              <div className="flex flex-wrap gap-2">
                {(data.lookups?.facilities || []).map((fac) => {
                  const checked = (form.facility_ids || []).includes(fac.id);
                  return (
                    <button
                      key={fac.id}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          facility_ids: checked
                            ? prev.facility_ids.filter((x) => x !== fac.id)
                            : [...prev.facility_ids, fac.id],
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        checked ? "bg-[#E8EEDC] text-[#1E2B18] border-[#5B7349]" : "border-[var(--cms-border)] text-[var(--cms-text-secondary)]"
                      }`}
                    >
                      {checked ? "✓ " : ""}{fac.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "gallery" && (
            <div className="cms-card p-5 space-y-3 text-xs">
              <h2 className="text-sm font-bold">Campus Gallery &amp; Video Links</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(col.images || []).length === 0 ? (
                  <p className="col-span-full text-[var(--cms-text-muted)]">No campus photos attached yet.</p>
                ) : (
                  col.images.map((img) => (
                    <div key={img.id} className="rounded-lg border border-[var(--cms-border)] overflow-hidden">
                      {img.url && <img src={img.url} alt={img.caption || col.name} className="w-full h-24 object-cover" />}
                      <div className="p-1.5 text-[10px] truncate">{img.caption || (img.is_primary ? "Primary" : "Campus Photo")}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "faqs" && (
            <div className="cms-card p-5 space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-bold">Scholarships</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        scholarships_info: [...(form.scholarships_info || []), { name: "", eligibility: "", amount: "" }],
                      })
                    }
                    className="cms-btn-secondary px-2.5 py-1 text-[11px] cursor-pointer"
                  >
                    + Add Scholarship
                  </button>
                </div>
                {(form.scholarships_info || []).map((sc, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2 p-2.5 rounded-lg border border-[var(--cms-border)]">
                    <input
                      type="text"
                      value={sc.name || ""}
                      onChange={(e) => {
                        const copy = [...form.scholarships_info];
                        copy[idx] = { ...copy[idx], name: e.target.value };
                        setForm({ ...form, scholarships_info: copy });
                      }}
                      placeholder="Scholarship Name"
                      className="cms-input px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      value={sc.eligibility || ""}
                      onChange={(e) => {
                        const copy = [...form.scholarships_info];
                        copy[idx] = { ...copy[idx], eligibility: e.target.value };
                        setForm({ ...form, scholarships_info: copy });
                      }}
                      placeholder="Eligibility"
                      className="cms-input px-2.5 py-1.5"
                    />
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={sc.amount || ""}
                        onChange={(e) => {
                          const copy = [...form.scholarships_info];
                          copy[idx] = { ...copy[idx], amount: e.target.value };
                          setForm({ ...form, scholarships_info: copy });
                        }}
                        placeholder="Benefit"
                        className="cms-input flex-1 px-2.5 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, scholarships_info: form.scholarships_info.filter((_, i) => i !== idx) })}
                        className="p-1.5 text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-bold">Frequently Asked Questions</h2>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, college_faqs: [...(form.college_faqs || []), { question: "", answer: "" }] })}
                    className="cms-btn-secondary px-2.5 py-1 text-[11px] cursor-pointer"
                  >
                    + Add FAQ
                  </button>
                </div>
                {(form.college_faqs || []).map((faq, idx) => (
                  <div key={idx} className="space-y-1.5 mb-2.5 p-3 rounded-lg border border-[var(--cms-border)]">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={faq.question || ""}
                        onChange={(e) => {
                          const copy = [...form.college_faqs];
                          copy[idx] = { ...copy[idx], question: e.target.value };
                          setForm({ ...form, college_faqs: copy });
                        }}
                        placeholder="Question"
                        className="cms-input flex-1 px-2.5 py-1.5 font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, college_faqs: form.college_faqs.filter((_, i) => i !== idx) })}
                        className="p-1.5 text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer || ""}
                      onChange={(e) => {
                        const copy = [...form.college_faqs];
                        copy[idx] = { ...copy[idx], answer: e.target.value };
                        setForm({ ...form, college_faqs: copy });
                      }}
                      placeholder="Concise verified answer..."
                      className="cms-input w-full px-2.5 py-1.5"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "seo" && (
            <div className="cms-card p-5 space-y-3 text-xs">
              <h2 className="text-sm font-bold">SEO &amp; Review Schedule</h2>
              <div>
                <label className="block font-semibold mb-1">SEO Meta Title</label>
                <input type="text" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} className="cms-input w-full px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">SEO Meta Description</label>
                <textarea rows={3} value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} className="cms-input w-full px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Next Verification Review Date</label>
                <input type="date" value={form.next_review_date || ""} onChange={(e) => setForm({ ...form, next_review_date: e.target.value })} className="cms-input px-3 py-2" />
              </div>
            </div>
          )}
        </div>

        {/* Sticky Right Governance Rail matching Mockup 3 */}
        <div className="xl:col-span-4 space-y-4">
          {/* Data Quality Checklist */}
          <div className="cms-card p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Data Quality Checklist</h2>
              <span className="font-bold text-[#46583B] cms-tabular">{scorePct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E5EAE0] overflow-hidden">
              <div className="h-full bg-[#5B7349] transition-all" style={{ width: `${scorePct}%` }} />
            </div>
            <ul className="space-y-1.5">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={item.ok ? "text-[var(--cms-text-primary)]" : "text-[var(--cms-text-muted)]"}>{item.label}</span>
                  {item.ok ? <Check className="w-3.5 h-3.5 text-[#5B7349] flex-shrink-0" /> : <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />}
                </li>
              ))}
            </ul>
          </div>

          {/* Source Citations for Proposal */}
          <div className="cms-card p-4 space-y-3 text-xs">
            <h2 className="font-bold text-sm">Source Citations for This Draft ({evidences.length})</h2>
            {evidences.map((ev, idx) => (
              <div key={idx} className="p-2 rounded-lg border border-[var(--cms-border)] flex items-start justify-between gap-2 text-[11px]">
                <div className="min-w-0">
                  <div className="font-semibold truncate">[{ev.field_path}] {ev.claim_statement}</div>
                  {ev.source_url && <div className="text-[#5B7349] truncate">{ev.source_url}</div>}
                </div>
                <button type="button" onClick={() => setEvidences(evidences.filter((_, i) => i !== idx))} className="text-rose-700 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="space-y-2 pt-2 border-t border-[var(--cms-border)]">
              <input
                type="text"
                value={newCitation.field_path}
                onChange={(e) => setNewCitation({ ...newCitation, field_path: e.target.value })}
                placeholder="Field e.g. nirf_rank, general"
                className="cms-input w-full px-2.5 py-1.5 text-[11px]"
              />
              <input
                type="text"
                value={newCitation.claim_statement}
                onChange={(e) => setNewCitation({ ...newCitation, claim_statement: e.target.value })}
                placeholder="Claim / verification note"
                className="cms-input w-full px-2.5 py-1.5 text-[11px]"
              />
              <input
                type="url"
                value={newCitation.source_url}
                onChange={(e) => setNewCitation({ ...newCitation, source_url: e.target.value })}
                placeholder="https://official-source.edu/..."
                className="cms-input w-full px-2.5 py-1.5 text-[11px]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCitation.claim_statement.trim() && !newCitation.source_url.trim()) return;
                  setEvidences([...evidences, newCitation]);
                  setNewCitation({ field_path: "general", claim_statement: "", source_url: "", source_type: "official_website", applicable_year: "2026-27" });
                }}
                className="cms-btn-secondary w-full py-1.5 text-[11px] cursor-pointer"
              >
                + Attach Source Citation
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Proposal Change Summary Note</label>
              <input
                type="text"
                value={summaryNote}
                onChange={(e) => setSummaryNote(e.target.value)}
                placeholder="Reason for this update..."
                className="cms-input w-full px-2.5 py-1.5 text-[11px]"
              />
            </div>
          </div>

          {/* Core Version Snapshots & Rollback + Active Proposals */}
          <div className="cms-card p-4 space-y-3 text-xs">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#46583B]" /> Live Version &amp; Snapshots
            </h2>
            <div className="text-[11px] space-y-1 text-[var(--cms-text-secondary)]">
              <div>Current Live Version: <span className="font-bold text-[var(--cms-text-primary)]">v{col.version}</span></div>
              <div>Last Verified: {col.last_verified_at ? new Date(col.last_verified_at).toLocaleString() : "Pending first verification"}</div>
            </div>
            {(data.snapshots || []).length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
                {data.snapshots.map((s) => (
                  <div key={s.id} className="p-2 rounded-lg border border-[var(--cms-border)] flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="font-bold">v{s.version} ({s.source})</div>
                      <div className="text-[var(--cms-text-muted)] truncate">{s.actor} · {s.reason}</div>
                    </div>
                    {isPublisher && s.version !== col.version && (
                      <button
                        type="button"
                        onClick={() => setRollbackSnap(s)}
                        className="cms-btn-secondary px-2 py-1 text-[10px] inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {(data.proposals || []).length > 0 && (
              <div className="pt-2 border-t border-[var(--cms-border)] space-y-1.5">
                <div className="font-bold text-[11px] text-[var(--cms-text-secondary)]">Proposals History</div>
                {data.proposals.slice(0, 5).map((p) => (
                  <Link
                    key={p.id}
                    href={`/studio/verification?proposal=${p.id}`}
                    className="flex items-center justify-between p-1.5 rounded hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit text-[11px]"
                  >
                    <span className="truncate font-medium">#{p.id} {p.title}</span>
                    <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${STATUS_BADGE_MAP[p.status] || ""}`}>
                      {p.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Course Offering & Fee Schedule Proposal Modal */}
      {feeModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form onSubmit={handleStageOfferingProposal} className="cms-card max-w-lg w-full p-6 space-y-3.5 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {feeModal.mode === "create" ? "Add Course Offering Proposal" : `Propose Fee/Offering Update`}
              </h2>
              <button type="button" onClick={() => setFeeModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {feeModal.mode === "create" ? (
              <div>
                <label className="block font-semibold mb-1">Select Course Template *</label>
                <select required value={feeForm.course_id} onChange={(e) => setFeeForm({ ...feeForm, course_id: e.target.value })} className="cms-input w-full px-3 py-2">
                  <option value="">Choose course...</option>
                  {(data.lookups?.courses || []).map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="p-2.5 rounded-lg bg-[#F3F6EF] font-semibold">{feeModal.offering.course_name}</div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Academic Year *</label>
                <input type="text" required value={feeForm.fee_academic_year} onChange={(e) => setFeeForm({ ...feeForm, fee_academic_year: e.target.value })} className="cms-input w-full px-3 py-2" placeholder="2026-27" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Billing Period *</label>
                <select value={feeForm.fee_billing_period} onChange={(e) => setFeeForm({ ...feeForm, fee_billing_period: e.target.value })} className="cms-input w-full px-3 py-2">
                  {Object.entries(BILLING_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>{lbl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Tuition Status *</label>
                <select value={feeForm.tuition_status} onChange={(e) => setFeeForm({ ...feeForm, tuition_status: e.target.value })} className="cms-input w-full px-3 py-2">
                  {Object.entries(FEE_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>{lbl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Tuition Amount (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  disabled={feeForm.tuition_status !== "known"}
                  required={feeForm.tuition_status === "known"}
                  value={feeForm.tuition_status === "confirmed_zero" ? "0" : feeForm.tuition_status === "known" ? feeForm.tuition_amount : ""}
                  onChange={(e) => setFeeForm({ ...feeForm, tuition_amount: e.target.value })}
                  className="cms-input w-full px-3 py-2 disabled:opacity-50"
                  placeholder={feeForm.tuition_status === "known" ? "e.g. 62500" : "N/A"}
                />
                {feeForm.tuition_status === "known" && estAnnual && (
                  <div className="text-[10px] text-[#46583B] mt-0.5 font-semibold">
                    Normalized Annual Equivalent: ₹{estAnnual.toLocaleString("en-IN")} / yr
                  </div>
                )}
              </div>
              <div>
                <label className="block font-semibold mb-1">Seat Intake</label>
                <input type="number" value={feeForm.seat_intake} onChange={(e) => setFeeForm({ ...feeForm, seat_intake: e.target.value })} className="cms-input w-full px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Hostel Fee (Annual INR)</label>
                <div className="flex gap-1.5">
                  <select value={feeForm.hostel_status} onChange={(e) => setFeeForm({ ...feeForm, hostel_status: e.target.value })} className="cms-input w-24 px-2 py-2">
                    <option value="unknown">Unknown</option>
                    <option value="known">Known</option>
                    <option value="not_applicable">N/A</option>
                    <option value="confirmed_zero">Free</option>
                  </select>
                  <input
                    type="number"
                    disabled={feeForm.hostel_status !== "known"}
                    value={feeForm.hostel_status === "known" ? feeForm.hostel_amount : ""}
                    onChange={(e) => setFeeForm({ ...feeForm, hostel_amount: e.target.value })}
                    className="cms-input flex-1 px-2.5 py-2 disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="col-span-2">
                <label className="block font-semibold mb-1">
                  Source Citation URL (Optional)
                </label>
                <input
                  type="url"
                  value={feeForm.source_url}
                  onChange={(e) => setFeeForm({ ...feeForm, source_url: e.target.value })}
                  placeholder="https://official-college-fee-notice.pdf"
                  className="cms-input w-full px-3 py-2"
                />
                <p className="mt-1 text-[11px] text-[#6B7665]">
                  Evidence is optional. Information without reviewed supporting evidence will be marked as unverified and can be verified later.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFeeModal(null)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="cms-btn-primary px-4 py-2 text-xs cursor-pointer">
                {saving ? "Submitting..." : "Submit Offering Proposal"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Placement Image Picker Modal */}
      <MediaPickerModal
        open={placementMediaOpen}
        initialAssets={[]}
        onClose={() => setPlacementMediaOpen(false)}
        onSelect={(asset) => {
          const pickedUrl = asset?.url || asset?.file_url || asset?.external_url || "";
          if (pickedUrl) {
            setForm((prev) => ({ ...prev, placement_image_url: pickedUrl }));
          }
          setPlacementMediaOpen(false);
        }}
      />

      {/* Rollback Confirmation Modal */}
      {rollbackSnap && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form onSubmit={handleRollback} className="cms-card max-w-md w-full p-6 space-y-4 text-xs">
            <h2 className="text-base font-bold">Compensating Rollback to v{rollbackSnap.version}</h2>
            <p className="text-[var(--cms-text-secondary)]">
              This will restore Core fields to snapshot v{rollbackSnap.version} while advancing Core version cleanly (preserving all snapshots &amp; audit logs).
            </p>
            <div>
              <label className="block font-semibold mb-1">Audit Reason (min 8 chars) *</label>
              <textarea
                required
                minLength={8}
                rows={3}
                value={rollbackReason}
                onChange={(e) => setRollbackReason(e.target.value)}
                placeholder="Explain why you are rolling back live Core state..."
                className="cms-input w-full px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRollbackSnap(null)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="cms-btn-primary px-4 py-2 text-xs cursor-pointer">
                Execute Rollback
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
