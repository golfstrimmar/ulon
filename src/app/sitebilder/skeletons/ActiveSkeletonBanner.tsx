"use client";

import React from "react";
import { Layers } from "../builderIcons";
import {
  getPageSkeletonById,
  type ActiveSkeletonConfig,
  type PageSkeletonPreset,
} from "./pageSkeletonPresets";

export function getSkeletonRecommendedSet(
  skeletonConfig?: ActiveSkeletonConfig,
): Set<string> {
  const set = new Set<string>();
  if (!skeletonConfig) return set;
  const preset = getPageSkeletonById(skeletonConfig.skeletonId);
  for (const zone of preset.zones) {
    for (const blockType of zone.suggestedBlocks) {
      set.add(blockType);
    }
  }
  return set;
}

export interface ActiveSkeletonBannerProps {
  skeletonConfig?: ActiveSkeletonConfig;
  disabled?: boolean;
  onOpenSkeletonsTab?: () => void;
  showOnlySkeletonMatch?: boolean;
  matchingCount?: number;
  onToggleSkeletonMatch?: () => void;
}

export function ActiveSkeletonBanner({
  skeletonConfig,
  disabled = false,
  onOpenSkeletonsTab,
  showOnlySkeletonMatch,
  matchingCount,
  onToggleSkeletonMatch,
}: ActiveSkeletonBannerProps) {
  if (!skeletonConfig) return null;

  const activeSkeleton: PageSkeletonPreset = getPageSkeletonById(
    skeletonConfig.skeletonId,
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <Layers className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[11px] font-semibold text-white">
              Каркас: {activeSkeleton.label}
            </span>
            <span className="rounded border border-indigo-400/30 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-indigo-200">
              {activeSkeleton.columnsSummary}
            </span>
            <span className="rounded border border-white/10 bg-black/25 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
              {skeletonConfig.containerMaxWidth}
            </span>
          </div>
          <p className="truncate text-[10px] text-slate-400">
            Блоки со звёздочкой ★ рекомендованы для зон этого скелетона
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {onToggleSkeletonMatch && typeof matchingCount === "number" && matchingCount > 0 && (
          <button
            type="button"
            disabled={disabled}
            onClick={onToggleSkeletonMatch}
            className={[
              "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45",
              showOnlySkeletonMatch
                ? "border-amber-400/80 bg-amber-500/20 text-amber-100"
                : "border-white/10 bg-black/25 text-slate-300 hover:border-amber-400/45 hover:text-amber-100",
            ].join(" ")}
          >
            ★ Под скелетон ({matchingCount})
          </button>
        )}

        {onOpenSkeletonsTab && (
          <button
            type="button"
            disabled={disabled}
            onClick={onOpenSkeletonsTab}
            className="rounded-lg border border-indigo-400/45 bg-indigo-500/20 px-2.5 py-1 text-[11px] font-medium text-indigo-100 transition-colors hover:bg-indigo-500/35 cursor-pointer disabled:opacity-45"
          >
            Сменить скелетон
          </button>
        )}
      </div>
    </div>
  );
}
