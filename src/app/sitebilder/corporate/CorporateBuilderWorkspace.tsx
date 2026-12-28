"use client";

import React, { useMemo, useState } from "react";
import type { CorporateWorkspaceBlockType } from "@/actions/ai/builders/corporate/corporateTypes";
import { Check, GripVertical, Plus } from "../builderIcons";
import {
  ActiveSkeletonBanner,
  getSkeletonRecommendedSet,
} from "../skeletons/ActiveSkeletonBanner";
import type { ActiveSkeletonConfig } from "../skeletons/pageSkeletonPresets";
import {
  CORPORATE_BLOCK_CATALOG,
  CORPORATE_CATEGORIES,
  CORPORATE_DISPLAY_MODES,
  type CorporateBlueprintItem,
} from "./corporatePresets";
import { CorporateWireframePreview } from "./CorporateWireframePreview";

export interface CorporateBuilderWorkspaceProps {
  blueprint: CorporateBlueprintItem[];
  selectedBlockUid: string | null;
  skeletonConfig?: ActiveSkeletonConfig;
  initialHighlightType?: string | null;
  disabled?: boolean;
  onToggleType: (type: CorporateWorkspaceBlockType) => void;
  onAddBlock: (type: CorporateWorkspaceBlockType) => void;
  onSelectTypeOnMap: (type: CorporateWorkspaceBlockType) => void;
  onOpenSkeletonsTab?: () => void;
}

export function CorporateBuilderWorkspace({
  blueprint,
  selectedBlockUid,
  skeletonConfig,
  initialHighlightType,
  disabled = false,
  onToggleType,
  onAddBlock,
  onSelectTypeOnMap,
  onOpenSkeletonsTab,
}: CorporateBuilderWorkspaceProps) {
  const [onlySkeletonMatch, setOnlySkeletonMatch] = useState(false);

  const recommendedSet = useMemo(
    () => getSkeletonRecommendedSet(skeletonConfig),
    [skeletonConfig],
  );

  const matchingCount = useMemo(
    () =>
      CORPORATE_BLOCK_CATALOG.filter((item) => recommendedSet.has(item.type))
        .length,
    [recommendedSet],
  );

  const { countsByType, activeInstanceByType, selectedType } = useMemo(() => {
    const counts = new Map<string, number>();
    const firstInstance = new Map<string, CorporateBlueprintItem>();
    let currentSelectedType: string | null = null;
    let selectedInstance: CorporateBlueprintItem | null = null;

    for (const item of blueprint) {
      counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
      if (!firstInstance.has(item.type)) {
        firstInstance.set(item.type, item);
      }
      if (item.uid === selectedBlockUid) {
        currentSelectedType = item.type;
        selectedInstance = item;
      }
    }

    if (selectedInstance) {
      firstInstance.set(selectedInstance.type, selectedInstance);
    }

    return {
      countsByType: counts,
      activeInstanceByType: firstInstance,
      selectedType: currentSelectedType,
    };
  }, [blueprint, selectedBlockUid]);

  const totalSelectedTypes = useMemo(() => {
    let total = 0;
    for (const item of CORPORATE_BLOCK_CATALOG) {
      if ((countsByType.get(item.type) ?? 0) > 0) {
        total += 1;
      }
    }
    return total;
  }, [countsByType]);

  const handleDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    type: CorporateWorkspaceBlockType,
  ) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData("application/x-ulon-palette-block", type);
    event.dataTransfer.setData("text/plain", `palette:${type}`);
    event.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Палитра блоков Corporate & Portfolio
          </h3>
          <p className="text-[11px] text-slate-400">
            Отмечайте, кликайте или перетаскивайте блоки в карту страницы справа
            — секции из разных разделов можно свободно комбинировать
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300">
          Выбрано: {totalSelectedTypes} / {CORPORATE_BLOCK_CATALOG.length}
        </span>
      </div>

      <ActiveSkeletonBanner
        skeletonConfig={skeletonConfig}
        disabled={disabled}
        onOpenSkeletonsTab={onOpenSkeletonsTab}
        showOnlySkeletonMatch={onlySkeletonMatch}
        matchingCount={matchingCount}
        onToggleSkeletonMatch={() => setOnlySkeletonMatch((prev) => !prev)}
      />

      <div className="space-y-4">
        {CORPORATE_CATEGORIES.map((category) => {
          const items = CORPORATE_BLOCK_CATALOG.filter((item) => {
            if (item.category !== category.id) return false;
            if (onlySkeletonMatch && matchingCount > 0) {
              return recommendedSet.has(item.type);
            }
            return true;
          });
          if (items.length === 0) return null;

          const activeInCategory = items.filter(
            (it) => (countsByType.get(it.type) ?? 0) > 0,
          ).length;

          return (
            <section key={category.id} className="space-y-2">
              <div className="flex items-center justify-between border-b border-white/10 py-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  {category.label}
                </span>
                <span className="text-[10px] font-medium text-slate-400">
                  {activeInCategory}/{items.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {items.map((item) => {
                  const count = countsByType.get(item.type) ?? 0;
                  const isIncluded = count > 0;
                  const isSelected = selectedType === item.type;
                  const isHighlighted = initialHighlightType === item.type;
                  const isRecommended = recommendedSet.has(item.type);
                  const activeInst = activeInstanceByType.get(item.type);

                  const resolvedDisplayMode =
                    activeInst?.displayMode ??
                    item.defaultDisplayMode ??
                    "default";
                  const modeOptions = CORPORATE_DISPLAY_MODES[item.type];
                  const activeModeOption = modeOptions?.find(
                    (opt) => opt.id === resolvedDisplayMode,
                  );

                  return (
                    <div
                      key={item.type}
                      draggable={!disabled}
                      onDragStart={(e) => handleDragStart(e, item.type)}
                      onClick={() => {
                        if (!disabled) onSelectTypeOnMap(item.type);
                      }}
                      role="button"
                      tabIndex={disabled ? -1 : 0}
                      onKeyDown={(e) => {
                        if (disabled) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectTypeOnMap(item.type);
                        }
                      }}
                      className={[
                        "group relative flex cursor-pointer flex-col rounded-xl border p-2 text-left transition-all select-none",
                        disabled ? "cursor-not-allowed opacity-60" : "",
                        isSelected
                          ? "border-indigo-400/80 bg-indigo-500/10 ring-1 ring-indigo-400/40"
                          : isHighlighted
                            ? "border-amber-400/75 bg-amber-500/10 ring-1 ring-amber-400/35"
                            : isIncluded
                              ? "border-emerald-400/40 bg-white/[0.05] hover:border-indigo-400/50 hover:bg-white/[0.07]"
                              : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]",
                      ].join(" ")}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <label
                            className="relative flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isIncluded}
                              disabled={Boolean(disabled)}
                              onChange={() => onToggleType(item.type)}
                              aria-label={`Включить блок ${item.label}`}
                              className="peer sr-only"
                            />
                            <span
                              className={[
                                "flex h-4 w-4 items-center justify-center rounded border transition-colors",
                                isIncluded
                                  ? "border-indigo-400 bg-indigo-500 text-white"
                                  : "border-white/25 bg-black/30 text-transparent group-hover:border-white/40",
                              ].join(" ")}
                            >
                              <Check className="h-3 w-3 stroke-[2.75]" />
                            </span>
                          </label>

                          <span
                            title="Перетащить в общую карту"
                            className="text-slate-500 transition-colors group-hover:text-slate-300"
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>

                          {isRecommended && (
                            <span
                              title="Рекомендовано для выбранного скелетона"
                              className="text-[10px] leading-none text-amber-300"
                            >
                              ★
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {count > 1 && (
                            <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-indigo-200">
                              ×{count}
                            </span>
                          )}
                          {item.repeatable && (
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddBlock(item.type);
                              }}
                              aria-label={`Добавить ещё ${item.label}`}
                              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/20 hover:text-white disabled:pointer-events-none disabled:opacity-40"
                              title={`Добавить ещё «${item.label}»`}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mb-2 overflow-hidden rounded-lg border border-white/10 bg-[#090d16] p-1">
                        <CorporateWireframePreview
                          type={item.type}
                          layoutVariant={activeInst?.layoutVariant}
                          displayMode={resolvedDisplayMode}
                          headerOptions={activeInst?.headerOptions}
                          footerOptions={activeInst?.footerOptions}
                          active={isSelected}
                        />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
                        <div>
                          <div className="truncate text-[12px] font-medium leading-tight text-white">
                            {item.label}
                          </div>
                          <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                            {item.shortDesc}
                          </div>
                        </div>

                        {activeModeOption && (
                          <div className="pt-0.5">
                            <span className="inline-block max-w-full truncate rounded border border-indigo-400/25 bg-indigo-500/10 px-1.5 py-0.5 text-[9px] font-medium text-indigo-200">
                              {activeModeOption.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export const CorporateBlockPalette = CorporateBuilderWorkspace;