"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Layers,
  SlidersHorizontal,
  Sparkles,
} from "../builderIcons";
import {
  PAGE_SKELETON_PRESETS,
  SKELETON_CATEGORIES,
  getPageSkeletonById,
  type ActiveSkeletonConfig,
  type PageSkeletonPreset,
  type SkeletonCategoryId,
  type SkeletonZoneDefinition,
} from "./pageSkeletonPresets";
import { PageSkeletonDiagram } from "./PageSkeletonDiagram";

export interface PageSkeletonWorkspaceProps {
  config: ActiveSkeletonConfig;
  disabled?: boolean;
  onChangeConfig: (next: ActiveSkeletonConfig) => void;
  onApplySkeletonBlocks: (
    preset: PageSkeletonPreset,
    config: ActiveSkeletonConfig,
  ) => void;
  onJumpToPalette?: (suggestedBlockType?: string) => void;
}

const CONTAINER_WIDTH_OPTIONS: Array<
  ActiveSkeletonConfig["containerMaxWidth"]
> = ["1280px", "1440px", "1600px", "100%"];

const SIDEBAR_WIDTH_OPTIONS = [220, 240, 260, 280, 320] as const;
const GAP_OPTIONS = [16, 20, 24, 32] as const;

export function PageSkeletonWorkspace({
  config,
  disabled = false,
  onChangeConfig,
  onApplySkeletonBlocks,
  onJumpToPalette,
}: PageSkeletonWorkspaceProps) {
  const [activeCategory, setActiveCategory] = useState<
    SkeletonCategoryId | "all"
  >("all");

  const activePreset = useMemo(
    () => getPageSkeletonById(config.skeletonId),
    [config.skeletonId],
  );

  const visiblePresets = useMemo(() => {
    if (activeCategory === "all") return PAGE_SKELETON_PRESETS;
    return PAGE_SKELETON_PRESETS.filter(
      (preset) => preset.category === activeCategory,
    );
  }, [activeCategory]);

  const activeZones = useMemo(() => {
    return activePreset.zones.filter((zone) => {
      if (zone.role === "top-bar" && !config.includeAnnouncementBar) {
        return false;
      }
      if (zone.role === "toolbar" && !config.includeTopToolbar) {
        return false;
      }
      if (zone.role === "below-fold" && !config.includeBelowFold) {
        return false;
      }
      return true;
    });
  }, [
    activePreset,
    config.includeAnnouncementBar,
    config.includeTopToolbar,
    config.includeBelowFold,
  ]);

  const handleSelectPreset = (preset: PageSkeletonPreset) => {
    if (disabled) return;
    onChangeConfig({
      skeletonId: preset.id,
      containerMaxWidth: preset.defaultContainerMaxWidth,
      sidebarWidthPx: preset.defaultSidebarWidthPx,
      gapPx: preset.defaultGapPx,
      stickySidebar: preset.wireframe.columns.some((c) => Boolean(c.sticky)),
      includeAnnouncementBar: Boolean(preset.wireframe.hasAnnouncementBar),
      includeTopToolbar: Boolean(preset.wireframe.hasTopToolbar),
      includeBelowFold: Boolean(preset.wireframe.hasBelowFold),
    });
  };

  const hasAdjustableSidebar =
    activePreset.supportsSidebarToggle ||
    activePreset.wireframe.columns.some(
      (c) =>
        (c.role === "sidebar-left" || c.role === "sidebar-right") &&
        c.widthPct < 35,
    );

  const hasAnyStickyCandidate = activePreset.wireframe.columns.some((c) =>
    Boolean(c.sticky),
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              1. Выбор конструкции и скелетона колонок страницы
            </h3>
            <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-200">
              {PAGE_SKELETON_PRESETS.length} конструкций
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Сначала задайте архитектурный каркас (колонки, сайдбары фильтров,
            липкие зоны, панели сортировки), а затем наполните зоны секциями.
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onApplySkeletonBlocks(activePreset, config)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition-colors hover:bg-indigo-400 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Применить каркас и заполнить карту секциями
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 pb-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setActiveCategory("all")}
          className={[
            "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
            activeCategory === "all"
              ? "border-indigo-400/80 bg-indigo-500/20 text-white"
              : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
          ].join(" ")}
        >
          Все ({PAGE_SKELETON_PRESETS.length})
        </button>
        {SKELETON_CATEGORIES.map((cat) => {
          const count = PAGE_SKELETON_PRESETS.filter(
            (p) => p.category === cat.id,
          ).length;
          const isAct = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              disabled={disabled}
              title={cat.desc}
              onClick={() => setActiveCategory(cat.id)}
              className={[
                "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                isAct
                  ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
              ].join(" ")}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Skeleton Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visiblePresets.map((preset) => {
          const isSelected = preset.id === activePreset.id;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => handleSelectPreset(preset)}
              className={[
                "group relative flex flex-col rounded-xl border p-2.5 text-left transition-all cursor-pointer select-none",
                disabled ? "cursor-not-allowed opacity-60" : "",
                isSelected
                  ? "border-indigo-400/85 bg-indigo-500/15 ring-1 ring-indigo-400/45"
                  : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]",
              ].join(" ")}
            >
              <div className="mb-2 flex items-center justify-between gap-1.5">
                <span className="rounded border border-white/10 bg-black/40 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-indigo-200">
                  {preset.badge}
                </span>

                <span
                  className={[
                    "flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
                    isSelected
                      ? "border-indigo-400 bg-indigo-500 text-white"
                      : "border-white/20 bg-black/30 text-transparent group-hover:border-white/40",
                  ].join(" ")}
                >
                  <Check className="h-2.5 w-2.5 stroke-[2.75]" />
                </span>
              </div>

              <div className="mb-2">
                <PageSkeletonDiagram
                  preset={preset}
                  config={isSelected ? config : undefined}
                  active={isSelected}
                />
              </div>

              <div className="flex flex-1 flex-col justify-between gap-1">
                <div>
                  <div className="text-[12px] font-semibold leading-snug text-white">
                    {preset.label}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                    {preset.shortDesc}
                  </div>
                </div>
                <div className="pt-1.5 font-mono text-[9px] text-slate-400">
                  {preset.columnsSummary}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Skeleton Configurator & Zones Map */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-indigo-400/25 bg-[#090d16]/85 p-4 lg:grid-cols-12">
        {/* Left: Parameters */}
        <div className="space-y-3.5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-300" />
            <span className="text-xs font-semibold text-white">
              Параметры конструкции: {activePreset.label}
            </span>
          </div>

          <div className="rounded-lg border border-white/10 bg-black/30 p-2">
            <PageSkeletonDiagram
              preset={activePreset}
              config={config}
              active
            />
          </div>

          {/* Container Max Width */}
          <div className="space-y-1">
            <span className="block text-[11px] font-medium text-slate-300">
              Ширина контейнера страницы:
            </span>
            <div className="grid grid-cols-4 gap-1">
              {CONTAINER_WIDTH_OPTIONS.map((w) => (
                <button
                  key={w}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChangeConfig({ ...config, containerMaxWidth: w })
                  }
                  className={[
                    "rounded-md border py-1 font-mono text-[10px] transition-colors cursor-pointer",
                    config.containerMaxWidth === w
                      ? "border-indigo-400 bg-indigo-500/25 font-semibold text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white",
                  ].join(" ")}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Sidebar width */}
          {hasAdjustableSidebar && (
            <div className="space-y-1">
              <span className="block text-[11px] font-medium text-slate-300">
                Ширина сайдбара (фильтры / меню):
              </span>
              <div className="grid grid-cols-5 gap-1">
                {SIDEBAR_WIDTH_OPTIONS.map((px) => (
                  <button
                    key={px}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChangeConfig({ ...config, sidebarWidthPx: px })
                    }
                    className={[
                      "rounded-md border py-1 font-mono text-[10px] transition-colors cursor-pointer",
                      config.sidebarWidthPx === px
                        ? "border-indigo-400 bg-indigo-500/25 font-semibold text-white"
                        : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white",
                    ].join(" ")}
                  >
                    {px}px
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Column Gap */}
          <div className="space-y-1">
            <span className="block text-[11px] font-medium text-slate-300">
              Отступ между колонками (Gap):
            </span>
            <div className="grid grid-cols-4 gap-1">
              {GAP_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeConfig({ ...config, gapPx: g })}
                  className={[
                    "rounded-md border py-1 font-mono text-[10px] transition-colors cursor-pointer",
                    config.gapPx === g
                      ? "border-indigo-400 bg-indigo-500/25 font-semibold text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white",
                  ].join(" ")}
                >
                  {g}px
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {hasAnyStickyCandidate && (
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    stickySidebar: !config.stickySidebar,
                  })
                }
                className={[
                  "rounded-md border px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                  config.stickySidebar
                    ? "border-emerald-400/70 bg-emerald-500/15 font-semibold text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25",
                ].join(" ")}
              >
                {config.stickySidebar ? "✓ " : ""}Sticky сайдбар
              </button>
            )}

            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onChangeConfig({
                  ...config,
                  includeAnnouncementBar: !config.includeAnnouncementBar,
                })
              }
              className={[
                "rounded-md border px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                config.includeAnnouncementBar
                  ? "border-indigo-400/70 bg-indigo-500/20 font-semibold text-indigo-100"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25",
              ].join(" ")}
            >
              {config.includeAnnouncementBar ? "✓ " : ""}Промо-полоса
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onChangeConfig({
                  ...config,
                  includeTopToolbar: !config.includeTopToolbar,
                })
              }
              className={[
                "rounded-md border px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                config.includeTopToolbar
                  ? "border-indigo-400/70 bg-indigo-500/20 font-semibold text-indigo-100"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25",
              ].join(" ")}
            >
              {config.includeTopToolbar ? "✓ " : ""}Панель сортировки
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onChangeConfig({
                  ...config,
                  includeBelowFold: !config.includeBelowFold,
                })
              }
              className={[
                "rounded-md border px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                config.includeBelowFold
                  ? "border-indigo-400/70 bg-indigo-500/20 font-semibold text-indigo-100"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25",
              ].join(" ")}
            >
              {config.includeBelowFold ? "✓ " : ""}Нижние полки
            </button>
          </div>
        </div>

        {/* Right: Active Zones Breakdown */}
        <div className="flex flex-col justify-between gap-3 lg:col-span-7">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-indigo-300" />
                <span className="text-xs font-semibold text-white">
                  Зоны конструкции для наполнения секциями ({activeZones.length})
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {config.containerMaxWidth} · gap {config.gapPx}px
              </span>
            </div>

            <div className="space-y-2">
              {activeZones.map((zone: SkeletonZoneDefinition, idx: number) => {
                const isSidebar =
                  zone.role === "sidebar-left" ||
                  zone.role === "sidebar-right";
                const resolvedWidth =
                  isSidebar && hasAdjustableSidebar
                    ? `${config.sidebarWidthPx}px`
                    : zone.widthHint;
                const resolvedSticky =
                  isSidebar || zone.role === "header" || zone.role === "toolbar"
                    ? zone.sticky &&
                      (zone.role === "header" ? true : config.stickySidebar)
                    : zone.sticky;

                return (
                  <div
                    key={zone.id}
                    className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-4 w-4 items-center justify-center rounded bg-indigo-500/20 font-mono text-[10px] font-bold text-indigo-300">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-white">
                          {zone.label}
                        </span>
                        <span className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                          {resolvedWidth}
                        </span>
                        {resolvedSticky && (
                          <span className="rounded border border-emerald-400/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-medium text-emerald-200">
                            sticky
                          </span>
                        )}
                      </div>

                      {onJumpToPalette && (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() =>
                            onJumpToPalette(zone.suggestedBlocks[0])
                          }
                          className="text-[10px] font-medium text-indigo-300 hover:text-indigo-200 cursor-pointer"
                        >
                          Подобрать блок →
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] leading-snug text-slate-400">
                      {zone.description}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {zone.suggestedBlocks.map((blk) => (
                        <button
                          key={blk}
                          type="button"
                          disabled={disabled || !onJumpToPalette}
                          onClick={() => onJumpToPalette?.(blk)}
                          className="rounded border border-indigo-400/25 bg-indigo-500/10 px-1.5 py-0.5 font-mono text-[9px] text-indigo-200 transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/20 cursor-pointer disabled:cursor-default"
                        >
                          + {blk}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
            <span className="text-[11px] text-slate-400">
              После применения вы сможете свободно менять, добавлять и
              перетаскивать любые блоки в каждой зоне.
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onApplySkeletonBlocks(activePreset, config)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/60 bg-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-100 transition-colors hover:bg-indigo-500/35 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Заполнить карту по скелетону
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}