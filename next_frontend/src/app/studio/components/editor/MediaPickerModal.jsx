"use client";

import React, { useEffect, useState } from "react";
import { Check, ImagePlus, Search, ShieldAlert, ShieldCheck, Upload, X } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

export default function MediaPickerModal({
  open,
  onClose,
  onSelect,
  initialAssets = [],
  onAssetUploaded,
  title = "Select or Upload Media Asset",
}) {
  const [assets, setAssets] = useState(initialAssets);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tab, setTab] = useState("library");
  const [loading, setLoading] = useState(false);

  // Upload state
  const [file, setFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploadFolder, setUploadFolder] = useState("Guides");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    setAssets(initialAssets || []);
  }, [initialAssets]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (query.trim()) qs.set("q", query.trim());
        if (statusFilter !== "all") qs.set("status", statusFilter);
        qs.set("asset_kind", "image");
        const res = await studioApi.listAssets(qs.toString());
        if (active && Array.isArray(res?.results)) {
          setAssets(res.results);
        }
      } catch {
        // retain initial list on network hiccup
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query, statusFilter]);

  if (!open) return null;

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setUploadError("Choose an image file to upload.");
      return;
    }
    if (!uploadTitle.trim() || !uploadAlt.trim()) {
      setUploadError("Both title and accessible alt text are required.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", uploadTitle.trim());
      fd.append("alt_text", uploadAlt.trim());
      fd.append("folder", uploadFolder.trim() || "Guides");
      const created = await studioApi.uploadAsset(fd);
      setAssets((prev) => [created, ...prev]);
      onAssetUploaded?.(created);
      onSelect(created);
      onClose();
    } catch (err) {
      setUploadError(err?.message || "Failed to upload image asset.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="cms-card w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--cms-border)]">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-[var(--cms-text-primary)]">{title}</h3>
            <div className="inline-flex rounded-lg bg-[var(--cms-surface-subtle)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab("library")}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  tab === "library" ? "bg-[var(--cms-surface)] shadow-sm text-[var(--cms-text-primary)]" : "text-[var(--cms-text-muted)]"
                }`}
              >
                Library
              </button>
              <button
                type="button"
                onClick={() => setTab("upload")}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer inline-flex items-center gap-1 ${
                  tab === "upload" ? "bg-[var(--cms-surface)] shadow-sm text-[var(--cms-text-primary)]" : "text-[var(--cms-text-muted)]"
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Upload New
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Media Picker"
            className="p-1.5 rounded-lg hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === "library" ? (
          <>
            <div className="px-5 py-3 border-b border-[var(--cms-border)] flex flex-wrap items-center gap-2 bg-[var(--cms-surface-subtle)]/60">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search images by title, folder, or alt text..."
                  className="w-full pl-8 pr-3 py-1.5 cms-input text-xs"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 cms-input text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="cleared">Cleared Only</option>
                <option value="candidate">Candidate</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {loading && assets.length === 0 ? (
                <div className="py-12 text-center text-xs text-[var(--cms-text-muted)]">Loading media assets...</div>
              ) : assets.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <ImagePlus className="w-8 h-8 text-[var(--cms-text-muted)] mx-auto" />
                  <p className="text-xs text-[var(--cms-text-muted)]">No matching media assets found.</p>
                  <button type="button" onClick={() => setTab("upload")} className="cms-btn-secondary px-3 py-1.5 text-xs cursor-pointer">
                    Upload Image
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {assets
                    .filter((a) => !a.asset_kind || a.asset_kind === "image")
                    .map((asset) => {
                      const expired = asset.status === "expired" || asset.is_rights_valid === false;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          disabled={expired}
                          onClick={() => {
                            onSelect(asset);
                            onClose();
                          }}
                          className={`group text-left rounded-xl border p-2 transition flex flex-col gap-1.5 ${
                            expired
                              ? "opacity-55 border-rose-200 bg-rose-50/40 cursor-not-allowed"
                              : "border-[var(--cms-border)] hover:border-[var(--cms-action-green)] bg-[var(--cms-surface)] cursor-pointer"
                          }`}
                        >
                          <div className="aspect-video w-full rounded-lg overflow-hidden bg-[var(--cms-surface-subtle)] flex items-center justify-center">
                            {asset.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={asset.url} alt={asset.alt_text || asset.title} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[10px] text-[var(--cms-text-muted)]">No preview</span>
                            )}
                          </div>
                          <div className="text-xs font-semibold truncate">{asset.title}</div>
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-[var(--cms-text-muted)] truncate">{asset.folder || "General"}</span>
                            {asset.status === "cleared" ? (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                                <ShieldCheck className="w-3 h-3" /> Cleared
                              </span>
                            ) : expired ? (
                              <span className="inline-flex items-center gap-0.5 text-rose-700 font-semibold">
                                <ShieldAlert className="w-3 h-3" /> Expired
                              </span>
                            ) : (
                              <span className="text-amber-700 font-medium capitalize">{asset.status}</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={handleUploadSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">
            {uploadError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800 font-medium">
                {uploadError}
              </div>
            )}
            <label className="block border-2 border-dashed border-[var(--cms-border-strong)] rounded-xl p-6 text-center cursor-pointer hover:border-[var(--cms-action-green)] bg-[var(--cms-surface-subtle)]/40">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFile(f);
                    if (!uploadTitle) setUploadTitle(f.name.replace(/\.[^.]+$/, ""));
                  }
                }}
              />
              <Upload className="w-6 h-6 text-[#5B7349] mx-auto mb-2" />
              <div className="font-semibold text-[var(--cms-text-primary)]">
                {file ? `Selected: ${file.name}` : "Click to choose PNG, JPG, or WebP image"}
              </div>
              <div className="text-[11px] text-[var(--cms-text-muted)] mt-1">
                Uploaded images run through EXIF stripping &amp; immutable asset versioning.
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Asset Title *</label>
                <input
                  required
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. CET Main Campus Aerial"
                  className="w-full px-3 py-2 cms-input"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Folder</label>
                <input
                  type="text"
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  placeholder="Guides"
                  className="w-full px-3 py-2 cms-input"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Accessible Alt Text *</label>
              <input
                required
                type="text"
                value={uploadAlt}
                onChange={(e) => setUploadAlt(e.target.value)}
                placeholder="Describe what appears in the image for screen readers..."
                className="w-full px-3 py-2 cms-input"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="cms-btn-secondary px-4 py-2 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={uploading} className="cms-btn-primary px-4 py-2 inline-flex items-center gap-1.5 cursor-pointer">
                <Check className="w-3.5 h-3.5" /> {uploading ? "Uploading..." : "Upload & Insert"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
