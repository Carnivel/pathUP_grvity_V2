"use client";

import React, { useMemo, useState } from "react";

const SERIES_COLORS = ["#5b7349", "#1f3d2b", "#89a276", "#b58b4c", "#4c6b8a", "#7e578f"];

function formatValue(val, unit = "") {
  const formatted = Number(val || 0).toLocaleString("en-IN");
  return unit ? `${formatted} ${unit}` : formatted;
}

/**
 * Interactive, SSR-compatible SVG/bar chart component shared between Article Editor V2 and public Guide pages.
 */
export default function SvgDataChart({
  chartType = "bar",
  labels = [],
  datasets = [],
  title = "",
  options = {},
}) {
  const safeLabels = useMemo(() => (Array.isArray(labels) ? labels : []), [labels]);
  const safeDatasets = useMemo(() => (Array.isArray(datasets) ? datasets : []), [datasets]);

  const [hiddenSeries, setHiddenSeries] = useState({});
  const [hoveredTip, setHoveredTip] = useState(null);
  const [stacked, setStacked] = useState(Boolean(options?.stacked));

  const unit = options?.unit || "";
  const subtitle = options?.subtitle || "";

  const visibleDatasets = useMemo(() => {
    const active = safeDatasets
      .map((ds, idx) => ({ ...ds, _colorIdx: idx }))
      .filter((ds) => !hiddenSeries[ds._colorIdx]);
    return active.length > 0 ? active : safeDatasets.map((ds, idx) => ({ ...ds, _colorIdx: idx }));
  }, [safeDatasets, hiddenSeries]);

  if (safeLabels.length === 0 || safeDatasets.length === 0) {
    return (
      <div className="text-xs text-slate-500 py-4 text-center">
        Add labels and series values to preview chart.
      </div>
    );
  }

  const toggleSeries = (colorIdx) => {
    setHiddenSeries((prev) => {
      const next = { ...prev, [colorIdx]: !prev[colorIdx] };
      const remaining = safeDatasets.filter((_, i) => !next[i]);
      if (remaining.length === 0) return prev; // keep at least one series visible
      return next;
    });
  };

  const allValues = visibleDatasets.flatMap((ds) => (ds.values || []).map((v) => Number(v) || 0));
  const stackedTotals = safeLabels.map((_, idx) =>
    visibleDatasets.reduce((sum, ds) => sum + Math.max(0, Number((ds.values || [])[idx] || 0)), 0)
  );
  const maxVal =
    chartType === "bar" && stacked && visibleDatasets.length > 1
      ? Math.max(1, ...stackedTotals)
      : Math.max(1, ...allValues);

  const renderLegend = () => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {safeDatasets.map((ds, dIdx) => {
          const isHidden = Boolean(hiddenSeries[dIdx]);
          return (
            <button
              key={dIdx}
              type="button"
              onClick={() => toggleSeries(dIdx)}
              aria-pressed={!isHidden}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border transition cursor-pointer ${
                isHidden
                  ? "opacity-45 border-slate-200 bg-slate-50 line-through"
                  : "border-[#d4ddcb] bg-white font-medium text-[#14291c]"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: SERIES_COLORS[dIdx % SERIES_COLORS.length] }}
              />
              {ds.label}
            </button>
          );
        })}
      </div>
      {chartType === "bar" && safeDatasets.length > 1 && (
        <button
          type="button"
          onClick={() => setStacked((s) => !s)}
          className="text-[10px] font-semibold px-2 py-0.5 rounded border border-[#d4ddcb] bg-[#f7f8f5] text-[#46583b] hover:bg-[#e8eedc] cursor-pointer"
        >
          {stacked ? "Stacked" : "Grouped"}
        </button>
      )}
    </div>
  );

  if (chartType === "pie") {
    const firstDs = visibleDatasets[0] || safeDatasets[0];
    const firstVals = (firstDs?.values || [])
      .slice(0, safeLabels.length)
      .map((v) => Math.max(0, Number(v) || 0));
    const total = firstVals.reduce((acc, v) => acc + v, 0) || 1;
    const { segments } = firstVals.reduce(
      (acc, v, i) => {
        const startRatio = acc.sum / total;
        const nextSum = acc.sum + v;
        const endRatio = nextSum / total;
        const startAngle = startRatio * Math.PI * 2 - Math.PI / 2;
        const endAngle = endRatio * Math.PI * 2 - Math.PI / 2;
        const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
        const x1 = 60 + 48 * Math.cos(startAngle);
        const y1 = 60 + 48 * Math.sin(startAngle);
        const x2 = 60 + 48 * Math.cos(endAngle);
        const y2 = 60 + 48 * Math.sin(endAngle);
        const d =
          firstVals.length === 1 || v === total
            ? "M 60 12 A 48 48 0 1 1 59.99 12 Z"
            : `M 60 60 L ${x1.toFixed(2)} ${y1.toFixed(2)} A 48 48 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
        return {
          sum: nextSum,
          segments: [
            ...acc.segments,
            {
              d,
              color: SERIES_COLORS[i % SERIES_COLORS.length],
              label: safeLabels[i],
              value: v,
              pct: Math.round((v / total) * 100),
            },
          ],
        };
      },
      { sum: 0, segments: [] }
    );

    return (
      <div className="space-y-2">
        {subtitle && <div className="text-[11px] text-[#51604a]">{subtitle}</div>}
        <div className="flex flex-wrap items-center gap-5 py-2">
          <svg viewBox="0 0 120 120" className="w-36 h-36 flex-shrink-0" role="img" aria-label={title || "Pie chart"}>
            {segments.map((seg, i) => (
              <path
                key={i}
                d={seg.d}
                fill={seg.color}
                stroke="#ffffff"
                strokeWidth="1.5"
                className="transition-opacity cursor-pointer"
                opacity={hoveredTip && hoveredTip.idx !== i ? 0.65 : 1}
                onMouseEnter={() => setHoveredTip({ idx: i, text: `${seg.label}: ${formatValue(seg.value, unit)} (${seg.pct}%)` })}
                onMouseLeave={() => setHoveredTip(null)}
              />
            ))}
          </svg>
          <div className="flex-1 min-w-[160px] space-y-1.5 text-xs">
            {segments.map((seg, i) => (
              <div
                key={i}
                onMouseEnter={() => setHoveredTip({ idx: i, text: `${seg.label}: ${formatValue(seg.value, unit)} (${seg.pct}%)` })}
                onMouseLeave={() => setHoveredTip(null)}
                className={`flex items-center justify-between gap-2 px-1.5 py-0.5 rounded transition ${
                  hoveredTip?.idx === i ? "bg-[#e8eedc]" : ""
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="truncate">{seg.label}</span>
                </span>
                <span className="font-semibold tabular-nums">
                  {formatValue(seg.value, unit)} ({seg.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
        {hoveredTip && (
          <div className="text-[11px] font-medium text-[#1f3d2b] bg-[#e8eedc]/70 px-2.5 py-1 rounded-md inline-block">
            {hoveredTip.text}
          </div>
        )}
      </div>
    );
  }

  if (chartType === "line") {
    const w = 440;
    const h = 155;
    const padX = 32;
    const padY = 18;
    const stepX = safeLabels.length > 1 ? (w - padX * 2) / (safeLabels.length - 1) : 0;

    return (
      <div className="space-y-2.5">
        {subtitle && <div className="text-[11px] text-[#51604a]">{subtitle}</div>}
        {renderLegend()}
        <svg viewBox={`0 0 ${w} ${h + 24}`} className="w-full max-h-56 overflow-visible" role="img" aria-label={title || "Line chart"}>
          <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#d4ddcb" strokeWidth="1" />
          {visibleDatasets.map((ds) => {
            const pts = safeLabels.map((lbl, idx) => {
              const val = Number((ds.values || [])[idx] || 0);
              const x = padX + idx * stepX;
              const y = h - padY - (val / maxVal) * (h - padY * 2);
              return { x, y, val, lbl };
            });
            const color = SERIES_COLORS[ds._colorIdx % SERIES_COLORS.length];
            const pathD = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
            return (
              <g key={ds._colorIdx}>
                <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
                {pts.map((p, pIdx) => (
                  <circle
                    key={pIdx}
                    cx={p.x}
                    cy={p.y}
                    r={hoveredTip?.series === ds._colorIdx && hoveredTip?.idx === pIdx ? "5.5" : "3.8"}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="1.4"
                    className="cursor-pointer"
                    onMouseEnter={() =>
                      setHoveredTip({
                        series: ds._colorIdx,
                        idx: pIdx,
                        text: `${ds.label} · ${p.lbl}: ${formatValue(p.val, unit)}`,
                      })
                    }
                    onMouseLeave={() => setHoveredTip(null)}
                  />
                ))}
              </g>
            );
          })}
          {safeLabels.map((lbl, idx) => (
            <text key={idx} x={padX + idx * stepX} y={h + 10} textAnchor="middle" fontSize="10" fill="#51604a">
              {String(lbl).slice(0, 14)}
            </text>
          ))}
        </svg>
        <div className="min-h-[20px]">
          {hoveredTip && (
            <span className="text-[11px] font-medium text-[#1f3d2b] bg-[#e8eedc]/70 px-2.5 py-0.5 rounded-md">
              {hoveredTip.text}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {subtitle && <div className="text-[11px] text-[#51604a]">{subtitle}</div>}
      {safeDatasets.length > 0 && renderLegend()}
      {safeLabels.map((label, idx) => (
        <div key={idx} className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[#14291c]">
            <span>{label}</span>
            {stacked && visibleDatasets.length > 1 && (
              <span className="text-[10px] font-medium text-[#51604a] tabular-nums">
                Total: {formatValue(stackedTotals[idx], unit)}
              </span>
            )}
          </div>
          {stacked && visibleDatasets.length > 1 ? (
            <div className="flex h-3 rounded-full bg-[#e8dcc4] overflow-hidden">
              {visibleDatasets.map((ds) => {
                const val = Math.max(0, Number((ds.values || [])[idx] || 0));
                const pct = Math.max(0, Math.round((val / maxVal) * 100));
                return (
                  <div
                    key={ds._colorIdx}
                    title={`${ds.label}: ${formatValue(val, unit)}`}
                    onMouseEnter={() =>
                      setHoveredTip({ text: `${label} · ${ds.label}: ${formatValue(val, unit)}` })
                    }
                    onMouseLeave={() => setHoveredTip(null)}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: SERIES_COLORS[ds._colorIdx % SERIES_COLORS.length],
                    }}
                    className="h-full transition-opacity hover:opacity-85 cursor-pointer"
                  />
                );
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {visibleDatasets.map((ds) => {
                const val = Number((ds.values || [])[idx] || 0);
                const pct = Math.max(2, Math.min(100, Math.round((val / maxVal) * 100)));
                return (
                  <div
                    key={ds._colorIdx}
                    className="flex items-center gap-2"
                    onMouseEnter={() =>
                      setHoveredTip({ text: `${label} · ${ds.label}: ${formatValue(val, unit)}` })
                    }
                    onMouseLeave={() => setHoveredTip(null)}
                  >
                    <div className="flex-1 h-2.5 rounded-full bg-[#e8dcc4] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: SERIES_COLORS[ds._colorIdx % SERIES_COLORS.length],
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold tabular-nums min-w-[68px] text-right">
                      {formatValue(val, unit)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
      {hoveredTip && (
        <div className="text-[11px] font-medium text-[#1f3d2b] bg-[#e8eedc]/70 px-2.5 py-0.5 rounded-md inline-block">
          {hoveredTip.text}
        </div>
      )}
    </div>
  );
}
