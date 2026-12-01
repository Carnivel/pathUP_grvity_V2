"use client";

import React from "react";
import { BarChart3, Plus, Trash2 } from "lucide-react";
import SvgDataChart from "../../../../components/guides/SvgDataChart";

export default function ChartBlockEditor({ payload, onChange, editable }) {
  const labels = Array.isArray(payload.labels) && payload.labels.length ? payload.labels : ["Item A", "Item B"];
  const datasets =
    Array.isArray(payload.datasets) && payload.datasets.length
      ? payload.datasets
      : [{ label: "Series 1", values: labels.map(() => 0) }];

  const updateDatasetsAndLabels = (nextLabels, nextDatasets) => {
    onChange({ labels: nextLabels, datasets: nextDatasets });
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <BarChart3 className="w-4 h-4 text-[#5b7349]" />
        <input
          type="text"
          disabled={!editable}
          value={payload.title || ""}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Chart title (e.g. Placement Rate Trend)..."
          className="flex-1 min-w-[180px] px-2.5 py-1.5 cms-input font-semibold"
        />
        <select
          disabled={!editable}
          value={payload.chart_type || "bar"}
          onChange={(e) => onChange({ chart_type: e.target.value })}
          className="px-2.5 py-1.5 cms-input"
        >
          <option value="bar">Bar Chart</option>
          <option value="line">Line Chart</option>
          <option value="pie">Pie Chart</option>
        </select>
      </div>

      <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-bg)]/50 p-3">
        <SvgDataChart
          chartType={payload.chart_type || "bar"}
          labels={labels}
          datasets={datasets}
          title={payload.title}
          options={payload.options || {}}
        />
      </div>

      {editable && (
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={payload.options?.subtitle || ""}
              onChange={(e) => onChange({ options: { ...(payload.options || {}), subtitle: e.target.value } })}
              placeholder="Chart subtitle (optional)"
              className="px-2.5 py-1.5 cms-input"
            />
            <input
              type="text"
              value={payload.options?.unit || ""}
              onChange={(e) => onChange({ options: { ...(payload.options || {}), unit: e.target.value } })}
              placeholder="Unit (e.g. LPA, %, rank)"
              className="px-2.5 py-1.5 cms-input"
            />
            <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(payload.options?.stacked)}
                onChange={(e) => onChange({ options: { ...(payload.options || {}), stacked: e.target.checked } })}
              />
              <span>Stacked bars</span>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--cms-text-muted)] mb-1">
                X-Axis / Category Labels (comma separated)
              </label>
              <input
                type="text"
                value={labels.join(", ")}
                onChange={(e) => {
                  const nextL = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
                  const cleanL = nextL.length ? nextL : ["Label"];
                  const syncedDs = datasets.map((ds) => ({
                    ...ds,
                    values: cleanL.map((_, i) => Number((ds.values || [])[i] ?? 0)),
                  }));
                  updateDatasetsAndLabels(cleanL, syncedDs);
                }}
                className="w-full px-2.5 py-1.5 cms-input"
              />
            </div>
            <div className="flex items-end justify-end">
              {datasets.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      datasets: [...datasets, { label: `Series ${datasets.length + 1}`, values: labels.map(() => 0) }],
                    })
                  }
                  className="cms-btn-secondary px-2.5 py-1.5 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Series
                </button>
              )}
            </div>
          </div>

          {datasets.map((ds, dIdx) => (
            <div key={dIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={ds.label}
                onChange={(e) => {
                  const next = datasets.map((d, i) => (i === dIdx ? { ...d, label: e.target.value } : d));
                  onChange({ datasets: next });
                }}
                placeholder="Series label"
                className="sm:col-span-4 px-2.5 py-1.5 cms-input"
              />
              <input
                type="text"
                value={(ds.values || []).join(", ")}
                onChange={(e) => {
                  const vals = e.target.value.split(",").map((s) => {
                    const n = parseFloat(s.trim());
                    return Number.isNaN(n) ? 0 : n;
                  });
                  const next = datasets.map((d, i) => (i === dIdx ? { ...d, values: vals.slice(0, labels.length) } : d));
                  onChange({ datasets: next });
                }}
                placeholder="Comma numbers (e.g. 85, 92)"
                className="sm:col-span-7 px-2.5 py-1.5 cms-input font-mono"
              />
              {datasets.length > 1 && (
                <button
                  type="button"
                  onClick={() => onChange({ datasets: datasets.filter((_, i) => i !== dIdx) })}
                  className="sm:col-span-1 p-1.5 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
