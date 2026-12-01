"use client";
import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Download, FileText, Folder, History, ImagePlus, RefreshCw, ShieldAlert, X } from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

function MediaLibraryContent({ user }) {
  const [assets, setAssets] = useState([]);
  const [folders, setFolders] = useState(["General"]);
  const [folderFilter, setFolderFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("General");
  const [altText, setAltText] = useState("");
  const [attribution, setAttribution] = useState("");
  const [licenseType, setLicenseType] = useState("PathUp Original");
  const [aspectPreset, setAspectPreset] = useState("");
  const [file, setFile] = useState(null);
  const [externalUrl, setExternalUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const [selectedAsset, setSelectedAsset] = useState(null);
  const [replaceFile, setReplaceFile] = useState(null);
  const [replacing, setReplacing] = useState(false);

  const canClear = (user?.roles || []).some((r) =>
    ["data_reviewer", "content_manager", "publisher", "super_admin", "fact_reviewer", "cms_admin"].includes(r)
  );

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const params = folderFilter && folderFilter !== "ALL" ? `folder=${encodeURIComponent(folderFilter)}` : "";
      const res = await studioApi.listAssets(params);
      setAssets(res?.results || []);
      setFolders(res?.folders || ["General"]);
    } catch (err) {
      setError(err.message || "Failed to load media library.");
    } finally {
      setLoading(false);
    }
  }, [folderFilter]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setUploading(true);
    try {
      let res;
      if (file) {
        const fd = new FormData();
        fd.append("title", title);
        fd.append("folder", folder || "General");
        fd.append("alt_text", altText);
        fd.append("attribution", attribution);
        fd.append("license_type", licenseType);
        if (aspectPreset) fd.append("aspect_preset", aspectPreset);
        fd.append("file", file);
        res = await studioApi.uploadAsset(fd);
      } else {
        res = await studioApi.createExternalAsset({
          title,
          folder: folder || "General",
          alt_text: altText,
          attribution,
          license_type: licenseType,
          external_url: externalUrl,
        });
      }
      if (res?.duplicate_warning) {
        setNotice(`Uploaded with notice: ${res.duplicate_warning}`);
      } else {
        setNotice(`Asset '${res.title}' saved (v${res.current_version_number || 1}).`);
      }
      setTitle("");
      setAltText("");
      setAttribution("");
      setFile(null);
      setExternalUrl("");
      await loadAssets();
    } catch (err) {
      setError(err.message || "Asset upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const openInspector = async (assetId) => {
    try {
      const detail = await studioApi.getAssetDetail(assetId);
      setSelectedAsset(detail);
      setReplaceFile(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReplace = async (e) => {
    e.preventDefault();
    if (!selectedAsset || !replaceFile) return;
    setReplacing(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", replaceFile);
      const updated = await studioApi.replaceAssetFile(selectedAsset.id, fd);
      setNotice(`Non-destructive replacement complete: now on v${updated.current_version_number}. Prior published articles stay pinned safely.`);
      await openInspector(selectedAsset.id);
      await loadAssets();
    } catch (err) {
      setError(err.message || "Replacement failed.");
    } finally {
      setReplacing(false);
    }
  };

  return (
    <div className="p-5 lg:p-7 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Media &amp; Document Versioning Library</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Supports WebP images (with EXIF stripping + crop presets) &amp; clean PDF brochures. Non-destructive versioning preserves published articles cleanly.
          </p>
        </div>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 font-medium">{error}</div>}
      {notice && <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-3 text-xs text-[#1E2B18] font-medium">{notice}</div>}

      <form onSubmit={handleUpload} className="cms-card p-5 space-y-4 text-xs">
        <div className="font-bold flex items-center gap-2"><ImagePlus className="w-4 h-4 text-[#5B7349]" /> Upload Image or Prospectus PDF</div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Asset Title *" className="px-3 py-2 cms-input" />
          <input type="text" value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="Folder (e.g. Campuses)" className="px-3 py-2 cms-input" />
          <input type="text" value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Alt Text (images required)" className="px-3 py-2 cms-input" />
          <input type="text" value={licenseType} onChange={(e) => setLicenseType(e.target.value)} placeholder="License Type" className="px-3 py-2 cms-input" />
          <select value={aspectPreset} onChange={(e) => setAspectPreset(e.target.value)} className="px-3 py-2 cms-input">
            <option value="">Crop: Original</option>
            <option value="hero_16_9">Crop: Hero 16:9</option>
            <option value="thumb_4_3">Crop: Card 4:3</option>
            <option value="square_1_1">Crop: Square 1:1</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
          <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-xs" />
          <input type="url" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="Or external image URL (https://...)" disabled={Boolean(file)} className="px-3 py-2 cms-input disabled:opacity-50" />
        </div>

        <button type="submit" disabled={uploading} className="cms-btn-primary px-4 py-2 cursor-pointer disabled:opacity-60">
          {uploading ? "Validating & Uploading..." : "Upload Asset (v1)"}
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Folder Tree Sidebar */}
        <aside className="lg:col-span-3 cms-card p-4 space-y-1.5 text-xs">
          <div className="font-bold uppercase tracking-wider text-[10px] text-[var(--cms-text-muted)] mb-2">Folders</div>
          {["ALL", ...folders].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left font-semibold cursor-pointer ${
                folderFilter === f ? "bg-[#E8EEDC] text-[#1E2B18]" : "hover:bg-[var(--cms-surface-subtle)]"
              }`}
            >
              <Folder className="w-3.5 h-3.5" /> {f === "ALL" ? "All Folders" : f}
            </button>
          ))}
        </aside>

        {/* Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="text-xs text-[var(--cms-text-muted)]">Loading media library...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {assets.map((asset) => (
                <div key={asset.id} className="cms-card overflow-hidden flex flex-col">
                  <div className="aspect-video bg-[var(--cms-surface-subtle)] relative flex items-center justify-center overflow-hidden">
                    {asset.asset_kind === "pdf" ? (
                      <div className="flex flex-col items-center gap-1 text-[#46583B]">
                        <FileText className="w-10 h-10" />
                        <span className="text-[11px] font-bold">PDF Document</span>
                      </div>
                    ) : (
                      asset.url && <img src={asset.url} alt={asset.alt_text || asset.title} className="w-full h-full object-cover" />
                    )}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono">
                      v{asset.current_version_number || 1}
                    </span>
                  </div>
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between text-xs">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold truncate">{asset.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${asset.status === "cleared" ? "bg-emerald-100 text-emerald-800" : asset.status === "expired" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-900"}`}>
                          {asset.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--cms-text-muted)] mt-0.5">Folder: {asset.folder || "General"}</div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--cms-border)]">
                      <button type="button" onClick={() => openInspector(asset.id)} className="cms-btn-secondary px-2.5 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <History className="w-3 h-3" /> Versions / Replace
                      </button>
                      {asset.asset_kind === "pdf" && (
                        <a href={studioApi.assetDownloadUrl(asset.id)} className="cms-btn-secondary px-2.5 py-1 text-[11px] inline-flex items-center gap-1 no-underline text-inherit">
                          <Download className="w-3 h-3" /> PDF
                        </a>
                      )}
                      {canClear && asset.status !== "cleared" && (
                        <button type="button" onClick={async () => { await studioApi.updateAsset(asset.id, { status: "cleared" }); await loadAssets(); }} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer">
                          <CheckCircle2 className="w-3 h-3 inline mr-0.5" /> Clear
                        </button>
                      )}
                      {canClear && asset.status !== "expired" && (
                        <button type="button" onClick={async () => { await studioApi.updateAsset(asset.id, { status: "expired" }); await loadAssets(); }} className="px-2 py-1 rounded border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer">
                          <ShieldAlert className="w-3 h-3 inline mr-0.5" /> Expire
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Asset Version History & Non-Destructive Replace Modal */}
      {selectedAsset && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <div className="cms-card max-w-lg w-full p-6 space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">{selectedAsset.title} — Inspector</h2>
              <button type="button" onClick={() => setSelectedAsset(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[var(--cms-surface-subtle)]">
              <div><strong>Used in articles:</strong> {selectedAsset.usage_count ?? 0}</div>
              <div><strong>Current Version:</strong> v{selectedAsset.current_version_number || 1}</div>
              <div className="col-span-2 font-mono text-[11px] truncate">SHA-256: {selectedAsset.sha256_hash || "external"}</div>
            </div>

            <form onSubmit={handleReplace} className="space-y-2.5 p-3 rounded-xl border border-[var(--cms-border)]">
              <div className="font-bold flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" /> Upload Replacement File (Creates v{(selectedAsset.current_version_number || 1) + 1})</div>
              <p className="text-[11px] text-[var(--cms-text-muted)]">
                Published articles stay pinned to their frozen AssetFileVersion cleanly.
              </p>
              <input type="file" required accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => setReplaceFile(e.target.files?.[0] || null)} />
              <button type="submit" disabled={replacing || !replaceFile} className="cms-btn-primary px-4 py-1.5 cursor-pointer disabled:opacity-50">
                {replacing ? "Replacing..." : "Save New Version"}
              </button>
            </form>

            <div className="space-y-1.5">
              <div className="font-bold">Version History</div>
              {(selectedAsset.versions || []).map((v) => (
                <div key={v.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--cms-surface-subtle)]">
                  <span><strong>v{v.version_number}</strong> • {v.mime_type}</span>
                  <span className={v.is_active ? "text-emerald-700 font-bold" : "text-[var(--cms-text-muted)]"}>
                    {v.is_active ? "Current" : "Pinned Legacy"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudioMediaPage() {
  return <StudioShell>{({ user }) => <MediaLibraryContent user={user} />}</StudioShell>;
}
