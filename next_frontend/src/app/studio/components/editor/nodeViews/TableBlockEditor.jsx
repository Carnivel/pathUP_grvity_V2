"use client";

import React from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";

export default function TableBlockEditor({ payload, onChange, editable }) {
  const isComparison = payload.type === "comparison_table";
  const headers = Array.isArray(payload.headers) && payload.headers.length > 0 ? payload.headers : ["Parameter", "Option A", "Option B"];
  const rows = Array.isArray(payload.rows) ? payload.rows : [["", "", ""]];
  const highlightCol = typeof payload.highlight_col === "number" ? payload.highlight_col : null;

  const updateHeader = (colIdx, value) => {
    const nextHeaders = [...headers];
    nextHeaders[colIdx] = value;
    onChange({ headers: nextHeaders });
  };

  const updateCell = (rowIdx, colIdx, value) => {
    const nextRows = rows.map((r, ri) =>
      ri === rowIdx ? r.map((c, ci) => (ci === colIdx ? value : c)) : r
    );
    onChange({ rows: nextRows });
  };

  const addColumn = () => {
    if (headers.length >= 12) return;
    const nextHeaders = [...headers, `Column ${headers.length + 1}`];
    const nextRows = rows.map((r) => [...r, ""]);
    onChange({ headers: nextHeaders, rows: nextRows });
  };

  const removeColumn = (colIdx) => {
    if (headers.length <= 1) return;
    const nextHeaders = headers.filter((_, i) => i !== colIdx);
    const nextRows = rows.map((r) => r.filter((_, i) => i !== colIdx));
    let nextHighlight = highlightCol;
    if (nextHighlight === colIdx) nextHighlight = null;
    else if (nextHighlight !== null && nextHighlight > colIdx) nextHighlight -= 1;
    onChange({ headers: nextHeaders, rows: nextRows, highlight_col: nextHighlight });
  };

  const addRow = () => {
    if (rows.length >= 200) return;
    onChange({ rows: [...rows, Array.from({ length: headers.length }, () => "")] });
  };

  const removeRow = (rowIdx) => {
    if (rows.length <= 1) {
      onChange({ rows: [Array.from({ length: headers.length }, () => "")] });
      return;
    }
    onChange({ rows: rows.filter((_, i) => i !== rowIdx) });
  };

  // Spreadsheet TSV paste handler when pasting tab-delimited tabular data into a cell
  const handleCellPaste = (e, startRow, startCol) => {
    if (!editable) return;
    const text = e.clipboardData?.getData("text/plain") || "";
    if (!text.includes("\t") && !text.includes("\n")) return;
    e.preventDefault();
    const lines = text
      .trim()
      .split(/\r?\n/)
      .map((l) => l.split("\t"));
    const maxColsNeeded = Math.min(12, Math.max(headers.length, startCol + Math.max(...lines.map((l) => l.length))));
    const nextHeaders = [...headers];
    while (nextHeaders.length < maxColsNeeded) nextHeaders.push(`Column ${nextHeaders.length + 1}`);

    const nextRows = rows.map((r) => {
      const copy = [...r];
      while (copy.length < maxColsNeeded) copy.push("");
      return copy;
    });
    lines.forEach((cols, rOffset) => {
      const targetRow = startRow + rOffset;
      while (nextRows.length <= targetRow && nextRows.length < 200) {
        nextRows.push(Array.from({ length: maxColsNeeded }, () => ""));
      }
      if (targetRow >= 200) return;
      cols.forEach((cellVal, cOffset) => {
        const targetCol = startCol + cOffset;
        if (targetCol < maxColsNeeded) {
          nextRows[targetRow][targetCol] = cellVal.trim().slice(0, 500);
        }
      });
    });
    onChange({ headers: nextHeaders, rows: nextRows });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          type="text"
          disabled={!editable}
          value={payload.caption || ""}
          onChange={(e) => onChange({ caption: e.target.value })}
          placeholder={isComparison ? "Comparison table caption (e.g. Fee & Cutoff Comparison)..." : "Table caption (optional)..."}
          className="text-xs font-medium bg-transparent border-b border-transparent focus:border-[var(--cms-border-strong)] outline-none py-0.5 flex-1 min-w-[200px]"
        />
        {editable && (
          <div className="flex items-center gap-1.5 text-[11px]">
            <button type="button" onClick={addColumn} className="cms-btn-secondary px-2 py-1 inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3 h-3" /> Col
            </button>
            <button type="button" onClick={addRow} className="cms-btn-secondary px-2 py-1 inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3 h-3" /> Row
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)]">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)]">
              {headers.map((h, cIdx) => {
                const isHl = isComparison && highlightCol === cIdx;
                return (
                  <th
                    key={cIdx}
                    className={`p-2 text-left font-semibold border-r border-[var(--cms-border)] last:border-r-0 min-w-[120px] ${
                      isHl ? "bg-[#e8eedc] text-[#1e2b18]" : ""
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        disabled={!editable}
                        value={h}
                        onChange={(e) => updateHeader(cIdx, e.target.value)}
                        placeholder={`Header ${cIdx + 1}`}
                        className="w-full bg-transparent outline-none font-semibold text-xs"
                      />
                      {editable && isComparison && (
                        <button
                          type="button"
                          onClick={() => onChange({ highlight_col: isHl ? null : cIdx })}
                          title={isHl ? "Remove highlight column" : "Highlight recommended column"}
                          className={`p-0.5 rounded cursor-pointer ${isHl ? "text-[#46583b]" : "text-[var(--cms-text-muted)] hover:text-[#46583b]"}`}
                        >
                          <Sparkles className="w-3 h-3" />
                        </button>
                      )}
                      {editable && headers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeColumn(cIdx)}
                          title="Delete column"
                          className="p-0.5 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </th>
                );
              })}
              {editable && <th className="w-8 p-1" aria-label="Row actions" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-[var(--cms-border)] last:border-b-0">
                {headers.map((_, cIdx) => {
                  const isHl = isComparison && highlightCol === cIdx;
                  return (
                    <td
                      key={cIdx}
                      className={`p-1.5 border-r border-[var(--cms-border)] last:border-r-0 ${
                        isHl ? "bg-[#f3f6ef]" : ""
                      }`}
                    >
                      <input
                        type="text"
                        disabled={!editable}
                        value={row[cIdx] ?? ""}
                        onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                        onPaste={(e) => handleCellPaste(e, rIdx, cIdx)}
                        placeholder="Value..."
                        className="w-full bg-transparent px-1.5 py-1 rounded focus:bg-[var(--cms-bg)] outline-none text-xs"
                      />
                    </td>
                  );
                })}
                {editable && (
                  <td className="p-1 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(rIdx)}
                      title="Delete row"
                      className="p-1 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
