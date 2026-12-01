"use client";
import React from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, ShieldCheck } from "lucide-react";
import StudioShell from "../StudioShell";

export default function PhaseGateNotice({ title, phaseLabel, description, readinessItems = [] }) {
  return (
    <StudioShell>
      {() => (
        <div className="p-6 lg:p-8 max-w-4xl mx-auto">
          <div className="cms-card p-8 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8EEDC] text-[#1E2B18] text-xs font-bold">
              <CalendarClock className="w-3.5 h-3.5" /> Scheduled in {phaseLabel}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              <p className="text-sm text-[var(--cms-text-secondary)] mt-2 leading-relaxed">{description}</p>
            </div>
            {readinessItems.length > 0 && (
              <div className="rounded-xl bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] p-4 space-y-2 text-xs">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#5B7349]" /> Dependencies Prepared in Phase 1
                </div>
                <ul className="list-disc pl-5 space-y-1 text-[var(--cms-text-secondary)]">
                  {readinessItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/studio/dashboard" className="cms-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 no-underline">
                Back to Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/studio/articles" className="cms-btn-secondary px-4 py-2 text-xs no-underline">
                Open Active Articles Workspace
              </Link>
            </div>
          </div>
        </div>
      )}
    </StudioShell>
  );
}
