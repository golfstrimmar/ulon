"use client";

import React, { useMemo, useState } from "react";
import {
  COMPOSITIONS,
  getCompositionView,
  type CompositionView,
} from "../compositions";
import type { PageSkeletonPreset } from "../../skeletons/pageSkeletonPresets";
import { PageSkeletonDiagram } from "../../skeletons/PageSkeletonDiagram";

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
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const views = useMemo(
    () =>
      COMPOSITIONS.map((c) => getCompositionView(c.id)).filter(
        (v): v is CompositionView => v !== null,
      ),
    [],
  );

  const activePreviewId = hoveredId ?? (picked ? selectedId : null);
  const previewView = useMemo(
    () =>
      activePreviewId
        ? views.find((v) => v.entry.id === activePreviewId) ?? null
        : null,
    [activePreviewId, views],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {views.map((view) => {
          const isActive = picked && view.entry.id === selectedId;
          const isHovered = hoveredId === view.entry.id;
          return (
            <button
              key={view.entry.id}
              type="button"
              onClick={() => onPick(view.entry.id)}
              onMouseEnter={() => setHoveredId(view.entry.id)}
              onMouseLeave={() => setHoveredId(null)}
              title={view.entry.label}
              aria-label={view.entry.label}
              className={[
                "cursor-pointer rounded-lg border p-1.5 transition-all",
                isActive
                  ? "border-indigo-400 bg-indigo-500/10 ring-1 ring-indigo-400/40"
                  : isHovered
                    ? "border-cyan-400/60 bg-cyan-500/[0.06]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.05]",
              ].join(" ")}
            >
              <SkeletonThumbRich preset={view.preset} />
              <div className="mt-1 truncate text-center text-[9px] font-medium text-slate-300">
                {view.entry.label}
              </div>
            </button>
          );
        })}
      </div>

      {previewView ? (
        <div className="grid min-h-[520px] flex-1 gap-6 rounded-xl border border-white/15 bg-[#090d16]/75 p-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-4 lg:col-span-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-indigo-400/35 bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-200">
                  {previewView.preset.badge}
                </span>
                <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  {previewView.preset.columnsSummary}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white">
                {previewView.entry.label} — {previewView.preset.label}
              </h3>
              <p className="text-[12px] text-slate-400">
                {previewView.preset.shortDesc}
              </p>
              <div className="font-mono text-[10px] text-cyan-300/80">
                {previewView.hint}
              </div>
            </div>

            <PageSkeletonDiagram preset={previewView.preset} active />

            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-[11px] text-slate-400">
              <span>
                Контейнер: {previewView.preset.defaultContainerMaxWidth} · gap{" "}
                {previewView.preset.defaultGapPx}px
              </span>
              <button
                type="button"
                onClick={() => onPick(previewView.entry.id)}
                className="cursor-pointer rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-400"
              >
                Выбрать каркас →
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 lg:col-span-6">
            <div className="border-b border-white/10 pb-2 text-xs font-semibold text-slate-200">
              Зоны каркаса ({previewView.preset.zones.length}) — можно
              трансформировать на этапе 3
            </div>
            <div className="space-y-2 overflow-y-auto pr-1">
              {previewView.preset.zones.map((zone, idx) => (
                <div
                  key={zone.id}
                  className="rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-4 w-4 items-center justify-center rounded bg-indigo-500/20 font-mono text-[10px] font-bold text-indigo-300">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {zone.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                        {zone.widthHint}
                      </span>
                      {zone.sticky && (
                        <span className="rounded border border-emerald-400/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] text-emerald-200">
                          sticky
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {zone.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[520px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-white/[0.01] p-6 text-center">
          <p className="text-sm font-medium text-slate-300">
            Выберите конструкцию скелетона сверху
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Наведите на любую миниатюру, чтобы увидеть детальную схему колонок и
            зон, или кликните по ней для перехода к выбору тематики и
            трансформации областей.
          </p>
        </div>
      )}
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
            <div key={i} className="min-h-0 rounded-sm bg-indigo-400/40" />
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