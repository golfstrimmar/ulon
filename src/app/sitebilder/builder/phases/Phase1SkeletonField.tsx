"use client";

import React from "react";
import {
  COMPOSITIONS,
  getCompositionView,
  type CompositionView,
} from "../compositions";
import type { PageSkeletonPreset } from "../../skeletons/pageSkeletonPresets";

interface Phase1SkeletonFieldProps {
  selectedId: string;
  picked: boolean;
  onPick: (id: string) => void;
}

export function Phase1SkeletonField({
  selectedId,
  picked,
  onPick,
}: Phase1SkeletonFieldProps) {
  const views = COMPOSITIONS.map((c) => getCompositionView(c.id)).filter(
    (v): v is CompositionView => v !== null,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {views.map((view) => {
          const isActive = picked && view.entry.id === selectedId;
          return (
            <button
              key={view.entry.id}
              type="button"
              onClick={() => onPick(view.entry.id)}
              title={view.entry.label}
              aria-label={view.entry.label}
              className={[
                "cursor-pointer rounded-lg border p-1.5 transition-all",
                isActive
                  ? "border-indigo-400 bg-indigo-500/10 ring-1 ring-indigo-400/40"
                  : "border-white/10 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.05]",
              ].join(" ")}
            >
              <SkeletonThumbRich preset={view.preset} />
            </button>
          );
        })}
      </div>

      <div className="min-h-[520px] flex-1 rounded-xl border-2 border-dashed border-white/15 bg-white/[0.01]" />
    </div>
  );
}

function SkeletonThumbRich({ preset }: { preset: PageSkeletonPreset }) {
  const wf = preset.wireframe;
  return (
    <div className="flex h-[130px] flex-col gap-0.5 overflow-hidden rounded border border-white/10 bg-[#090d16] p-1">
      {wf.hasAnnouncementBar && (
        <div className="h-1 shrink-0 rounded-sm bg-cyan-400/40" />
      )}
      {wf.hasHeader && (
        <div className="h-2 shrink-0 rounded-sm bg-indigo-400/50" />
      )}
      {wf.hasHeroBand && (
        <div className="h-5 shrink-0 rounded-sm bg-purple-400/40" />
      )}
      {wf.hasTopToolbar && (
        <div className="h-1 shrink-0 rounded-sm bg-amber-400/40" />
      )}

      <div className="flex min-h-0 flex-1 gap-0.5">
        {wf.columns.map((col) => (
          <div
            key={col.id}
            style={{ flex: `${col.widthPct} 1 0%` }}
            className="flex min-h-0 flex-col gap-0.5 overflow-hidden rounded-sm bg-white/[0.03] p-0.5"
          >
            <ColumnVisual kind={col.visualKind} rows={col.rows} />
          </div>
        ))}
      </div>

      {wf.hasBelowFold && (
        <div className="h-2 shrink-0 rounded-sm bg-emerald-400/30" />
      )}
      {wf.hasFooter && (
        <div className="h-1 shrink-0 rounded-sm bg-slate-400/40" />
      )}
    </div>
  );
}

function ColumnVisual({
  kind,
  rows,
}: {
  kind: string;
  rows?: number;
}) {
  switch (kind) {
    case "filters":
    case "category-tree":
    case "toc":
      return (
        <>
          <div className="h-1 shrink-0 rounded-sm bg-slate-300/50" />
          <div className="h-1 shrink-0 rounded-sm bg-slate-300/40" />
          <div className="h-1 shrink-0 rounded-sm bg-slate-300/40" />
          <div className="h-1 w-2/3 shrink-0 rounded-sm bg-slate-300/30" />
        </>
      );
    case "product-grid":
    case "hero-bento":
      return (
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-0.5 overflow-hidden">
          {Array.from({ length: (rows ?? 2) * 2 }).map((_, i) => (
            <div
              key={i}
              className="min-h-0 rounded-sm bg-indigo-400/40"
            />
          ))}
        </div>
      );
    case "gallery":
      return <div className="min-h-0 flex-1 rounded-sm bg-purple-400/40" />;
    case "product-list":
      return (
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden">
          {Array.from({ length: rows ?? 3 }).map((_, i) => (
            <div key={i} className="min-h-0 flex-1 rounded-sm bg-indigo-400/30" />
          ))}
        </div>
      );
    case "prose":
      return (
        <>
          <div className="h-1.5 w-2/3 shrink-0 rounded-sm bg-white/60" />
          <div className="h-1 shrink-0 rounded-sm bg-white/30" />
          <div className="h-1 shrink-0 rounded-sm bg-white/30" />
          <div className="h-1 w-3/4 shrink-0 rounded-sm bg-white/30" />
          <div className="h-1 shrink-0 rounded-sm bg-white/30" />
        </>
      );
    case "buybox":
    case "summary":
    case "mini-cart":
    case "cart-items":
    case "checkout-form":
      return (
        <>
          <div className="h-3 shrink-0 rounded-sm bg-emerald-400/50" />
          <div className="h-1 shrink-0 rounded-sm bg-emerald-400/30" />
          <div className="h-1 shrink-0 rounded-sm bg-emerald-400/30" />
          <div className="h-2 shrink-0 rounded-sm bg-emerald-400/40" />
        </>
      );
    case "preview-pane":
      return (
        <>
          <div className="min-h-0 flex-1 rounded-sm bg-purple-400/40" />
          <div className="h-1 shrink-0 rounded-sm bg-white/30" />
          <div className="h-1 w-2/3 shrink-0 rounded-sm bg-white/30" />
        </>
      );
    default:
      return (
        <>
          <div className="h-1 shrink-0 rounded-sm bg-white/30" />
          <div className="h-1 shrink-0 rounded-sm bg-white/30" />
        </>
      );
  }
}