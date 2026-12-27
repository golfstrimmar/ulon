"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/ai/builders/header/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Globe,
  Layers,
  Loader2,
  MessageSquareText,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "../builderIcons";
import {
  BG_MEDIA_MODE_OPTIONS,
  BLOCK_DISPLAY_MODES,
  HERO_LAYOUT_OPTIONS,
  MOTION_LEVEL_OPTIONS,
  PARALLAX_SCOPE_OPTIONS,
  SECTION_LAYOUT_OPTIONS,
  SITE_LANGUAGE_OPTIONS,
  SITE_TONE_OPTIONS,
  VISUAL_DENSITY_OPTIONS,
  type BlueprintBlockItem,
} from "../aiSiteBuilderPresets";
import { BlockInspectorPanel } from "../BlockInspectorPanel";
import { HeaderBuilderControls } from "../HeaderBuilderControls";
import { FooterBuilderControls } from "../FooterBuilderControls";
import { LayoutVariantDiagram } from "../LayoutMiniDiagrams";
import {
  CORPORATE_BLOCK_CATALOG,
  CORPORATE_CATEGORIES,
  CORPORATE_DISPLAY_MODES,
  CORPORATE_TOPIC_PRESETS,
  IMPORTABLE_LANDING_BLOCKS,
  isNativeCorporateBlockType,
  type CorporateBlueprintItem,
} from "./corporatePresets";
import { CorporateWireframePreview } from "./CorporateWireframePreview";
import {
  CorporateFullPagePreview,
  CorporateSectionLivePreview,
} from "./CorporateLivePreview";
import { useCorporateBuilder } from "./useCorporateBuilder";

export interface CorporateBuilderWorkspaceProps {
  open: boolean;
  themeMapping: ThemeMapping;
  onClose: () => void;
  onLoadingChange?: (loading: boolean) => void;
}

export function CorporateBuilderWorkspace({
  open,
  themeMapping,
  onClose,
  onLoadingChange,
}: CorporateBuilderWorkspaceProps) {
  const {
    prompt,
    setPrompt,
    usp,
    setUsp,
    audience,
    setAudience,
    tone,
    setTone,
    language,
    setLanguage,
    density,
    setDensity,
    motionLevel,
    setMotionLevel,
    parallaxScope,
    setParallaxScope,
    bgMediaMode,
    setBgMediaMode,
    applyTopicPreset,
    blueprint,
    selectedBlockUid,
    setSelectedBlockUid,
    selectedBlock,
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    progress,
    completedCount,
    totalCount,
    error,
    handleToggleType,
    handleAddBlock,
    handleSelectTypeOnMap,
    handleMoveBlock,
    handleRemoveBlock,
    handleUpdateBlock,
    handleClearBlueprint,
    handleGenerate,
  } = useCorporateBuilder({ open, onClose });

  const [showLandingImport, setShowLandingImport] = useState(false);

  useEffect(() => {
    onLoadingChange?.(loading);
  }, [loading, onLoadingChange]);

  const countsByType = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of blueprint) {
      map.set(item.type, (map.get(item.type) ?? 0) + 1);
    }
    return map;
  }, [blueprint]);

  const selectedMeta = useMemo(() => {
    if (!selectedBlock) return null;
    return (
      CORPORATE_BLOCK_CATALOG.find((c) => c.type === selectedBlock.type) ??
      IMPORTABLE_LANDING_BLOCKS.find((c) => c.type === selectedBlock.type) ??
      null
    );
  }, [selectedBlock]);

  const activeTopicChip = useMemo(() => {
    const normalized = prompt.trim();
    if (!normalized) return null;
    return (
      CORPORATE_TOPIC_PRESETS.find((c) => c.prompt.trim() === normalized) ??
      null
    );
  }, [prompt]);

  const selectedModeList =
    selectedBlock && isNativeCorporateBlockType(selectedBlock.type)
      ? CORPORATE_DISPLAY_MODES[selectedBlock.type]
      : undefined;
  const activeModeMeta = selectedModeList?.find(
    (m) => m.id === selectedBlock?.displayMode,
  );

  return (
    <>
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Palette */}
          <div className="flex flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:col-span-7 xl:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Палитра блоков Corporate & Portfolio
                </h3>
                <p className="text-[11px] text-slate-400">
                  Редакционная / Swiss Hairline сетка для компаний и студий +
                  возможность прихватить секции из Landing Page
                </p>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                В карте: {blueprint.length} секций
              </span>
            </div>

            <div className="space-y-4">
              {CORPORATE_CATEGORIES.map((category) => {
                const items = CORPORATE_BLOCK_CATALOG.filter(
                  (item) => item.category === category.id,
                );
                if (items.length === 0) return null;
                return (
                  <section key={category.id} className="space-y-2">
                    <div className="flex items-center justify-between border-b border-white/10 py-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                        {category.label}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">
                        {
                          items.filter(
                            (it) => (countsByType.get(it.type) ?? 0) > 0,
                          ).length
                        }
                        /{items.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                      {items.map((item) => {
                        const count = countsByType.get(item.type) ?? 0;
                        const isIncluded = count > 0;
                        const isSelected = selectedBlock?.type === item.type;
                        const activeInst =
                          selectedBlock?.type === item.type
                            ? selectedBlock
                            : blueprint.find((b) => b.type === item.type);

                        return (
                          <div
                            key={item.type}
                            onClick={() => {
                              if (!loading) handleSelectTypeOnMap(item.type);
                            }}
                            role="button"
                            tabIndex={loading ? -1 : 0}
                            className={[
                              "group relative flex cursor-pointer flex-col rounded-xl border p-2 text-left transition-all select-none",
                              isSelected
                                ? "border-indigo-400/80 bg-indigo-500/10 ring-1 ring-indigo-400/40"
                                : isIncluded
                                  ? "border-emerald-400/40 bg-white/[0.05] hover:border-indigo-400/50"
                                  : "border-white/10 bg-white/[0.025] hover:border-white/25",
                            ].join(" ")}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-1">
                              <label
                                className="relative flex h-4 w-4 cursor-pointer items-center justify-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isIncluded}
                                  disabled={loading}
                                  onChange={() => handleToggleType(item.type)}
                                  className="peer sr-only"
                                />
                                <span
                                  className={[
                                    "flex h-4 w-4 items-center justify-center rounded border transition-colors",
                                    isIncluded
                                      ? "border-indigo-400 bg-indigo-500 text-white"
                                      : "border-white/25 bg-black/30 text-transparent",
                                  ].join(" ")}
                                >
                                  <Check className="h-3 w-3 stroke-[2.75]" />
                                </span>
                              </label>

                              <div className="flex items-center gap-1">
                                {count > 1 && (
                                  <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                                    ×{count}
                                  </span>
                                )}
                                {item.repeatable && (
                                  <button
                                    type="button"
                                    disabled={loading}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleAddBlock(item.type);
                                    }}
                                    className="flex h-5 w-5 items-center justify-center rounded-md border border-white/10 bg-white/5 text-slate-300 hover:border-indigo-400/60 hover:bg-indigo-500/20 hover:text-white"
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
                                displayMode={activeInst?.displayMode}
                                headerOptions={activeInst?.headerOptions}
                                footerOptions={activeInst?.footerOptions}
                                active={isSelected}
                              />
                            </div>

                            <div className="truncate text-[12px] font-medium text-white">
                              {item.label}
                            </div>
                            <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                              {item.shortDesc}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              {/* Cross-archetype import from Landing Page */}
              <section className="space-y-3 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => setShowLandingImport((v) => !v)}
                  className="flex w-full items-center justify-between rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-left text-xs font-semibold text-cyan-100 transition hover:border-cyan-400/60 hover:bg-cyan-500/15 cursor-pointer"
                >
                  <span>
                    ➕ Прихватить секцию из Landing Page (
                    {IMPORTABLE_LANDING_BLOCKS.length})
                  </span>
                  <span className="font-mono text-[11px] text-cyan-200">
                    {showLandingImport ? "Скрыть ▲" : "Открыть ▼"}
                  </span>
                </button>

                {showLandingImport && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                    {IMPORTABLE_LANDING_BLOCKS.map((item) => {
                      const count = countsByType.get(item.type) ?? 0;
                      const isIncluded = count > 0;
                      const isSelected = selectedBlock?.type === item.type;
                      const activeInst =
                        selectedBlock?.type === item.type
                          ? selectedBlock
                          : blueprint.find((b) => b.type === item.type);

                      return (
                        <div
                          key={item.type}
                          onClick={() => {
                            if (!loading) handleSelectTypeOnMap(item.type);
                          }}
                          role="button"
                          tabIndex={loading ? -1 : 0}
                          className={[
                            "group relative flex cursor-pointer flex-col rounded-xl border p-2 text-left transition-all select-none",
                            isSelected
                              ? "border-cyan-400/80 bg-cyan-500/10 ring-1 ring-cyan-400/40"
                              : isIncluded
                                ? "border-emerald-400/40 bg-white/[0.05] hover:border-cyan-400/50"
                                : "border-white/10 bg-white/[0.025] hover:border-white/25",
                          ].join(" ")}
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-1">
                            <label
                              className="relative flex h-4 w-4 cursor-pointer items-center justify-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={isIncluded}
                                disabled={loading}
                                onChange={() => handleToggleType(item.type)}
                                className="peer sr-only"
                              />
                              <span
                                className={[
                                  "flex h-4 w-4 items-center justify-center rounded border transition-colors",
                                  isIncluded
                                    ? "border-cyan-400 bg-cyan-500 text-white"
                                    : "border-white/25 bg-black/30 text-transparent",
                                ].join(" ")}
                              >
                                <Check className="h-3 w-3 stroke-[2.75]" />
                              </span>
                            </label>

                            <div className="flex items-center gap-1">
                              {count > 1 && (
                                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                                  ×{count}
                                </span>
                              )}
                              <button
                                type="button"
                                disabled={loading}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAddBlock(item.type);
                                }}
                                className="flex h-5 w-5 items-center justify-center rounded-md border border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-white"
                                title={`Добавить ещё «${item.label}»`}
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          <div className="mb-2 overflow-hidden rounded-lg border border-white/10 bg-[#090d16] p-1">
                            <CorporateWireframePreview
                              type={item.type}
                              layoutVariant={activeInst?.layoutVariant}
                              displayMode={activeInst?.displayMode}
                              heroAsSlider={activeInst?.heroAsSlider}
                              active={isSelected}
                            />
                          </div>

                          <div className="truncate text-[12px] font-medium text-white">
                            {item.label}
                          </div>
                          <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                            {item.shortDesc}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* Blueprint Map + Inspector */}
          <div className="flex flex-col gap-4 lg:col-span-5 xl:col-span-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-300" />
                  <h3 className="text-sm font-semibold text-white">
                    Карта страницы
                  </h3>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                    {blueprint.length}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={loading || blueprint.length === 0}
                  onClick={handleClearBlueprint}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:border-rose-400/40 hover:text-rose-200 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" />
                  Очистить
                </button>
              </div>

              <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#090d16]/80 p-2 ">
                {blueprint.length === 0 ? (
                  <p className="py-6 text-center text-[11px] text-slate-500">
                    Отметьте нужные корпоративные блоки или прихватите секцию из
                    Landing Page слева
                  </p>
                ) : (
                  blueprint.map((item, idx) => {
                    const isNative = isNativeCorporateBlockType(item.type);
                    const meta =
                      CORPORATE_BLOCK_CATALOG.find(
                        (c) => c.type === item.type,
                      ) ??
                      IMPORTABLE_LANDING_BLOCKS.find(
                        (c) => c.type === item.type,
                      );
                    const isSelected = item.uid === selectedBlockUid;
                    const modeLabel = isNative
                      ? CORPORATE_DISPLAY_MODES[
                          item.type as keyof typeof CORPORATE_DISPLAY_MODES
                        ]?.find((m) => m.id === item.displayMode)?.label
                      : BLOCK_DISPLAY_MODES[
                          item.type as keyof typeof BLOCK_DISPLAY_MODES
                        ]?.find((m) => m.id === item.displayMode)?.label;

                    return (
                      <div
                        key={item.uid}
                        onClick={() =>
                          !loading && setSelectedBlockUid(item.uid)
                        }
                        className={[
                          "flex items-center gap-2 rounded-lg border p-1.5 cursor-pointer transition",
                          isSelected
                            ? "border-indigo-400/80 bg-indigo-500/15"
                            : "border-white/10 bg-white/[0.03] hover:border-white/25",
                        ].join(" ")}
                      >
                        <span className="w-4 text-center text-[10px] text-slate-500">
                          {idx + 1}
                        </span>
                        <div className="w-[52px] shrink-0 overflow-hidden rounded border border-white/10 bg-[#05080f] p-0.5">
                          <CorporateWireframePreview
                            type={item.type}
                            layoutVariant={item.layoutVariant}
                            displayMode={item.displayMode}
                            heroAsSlider={item.heroAsSlider}
                            headerOptions={item.headerOptions}
                            footerOptions={item.footerOptions}
                            compact
                            active={isSelected}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[12px] font-medium text-white">
                              {meta?.label ?? item.type}
                            </span>
                            {!isNative && (
                              <span className="rounded border border-cyan-400/30 bg-cyan-500/15 px-1 py-0.2 text-[9px] font-medium text-cyan-200 shrink-0">
                                Landing
                              </span>
                            )}
                            {item.customNote?.trim() && (
                              <MessageSquareText className="h-3 w-3 text-amber-300 shrink-0" />
                            )}
                          </div>
                          <div className="truncate text-[10px] text-slate-400">
                            {modeLabel ?? item.layoutVariant}
                          </div>
                        </div>
                        <div
                          className="flex items-center gap-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={loading || idx === 0}
                            onClick={() => handleMoveBlock(item.uid, "up")}
                            className="h-6 w-6 flex items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={loading || idx === blueprint.length - 1}
                            onClick={() => handleMoveBlock(item.uid, "down")}
                            className="h-6 w-6 flex items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => handleRemoveBlock(item.uid)}
                            className="h-6 w-6 flex items-center justify-center rounded text-slate-400 hover:bg-rose-500/15 hover:text-rose-200"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Inspector */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-300" />
                  <h3 className="text-xs font-semibold text-white">
                    Инспектор блока
                  </h3>
                </div>
                {selectedMeta && (
                  <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                    {selectedMeta.label}
                  </span>
                )}
              </div>

              {selectedBlock ? (
                <div className="space-y-3">
                  <CorporateSectionLivePreview
                    block={selectedBlock}
                    theme={themeMapping}
                    density={density}
                  />

                  {selectedBlock.type === "header" ? (
                    <HeaderBuilderControls
                      options={
                        selectedBlock.headerOptions ?? DEFAULT_HEADER_OPTIONS
                      }
                      disabled={loading}
                      onChange={(next) =>
                        handleUpdateBlock(selectedBlock.uid, {
                          headerOptions: next,
                        })
                      }
                    />
                  ) : selectedBlock.type === "footer" ? (
                    <FooterBuilderControls
                      options={
                        selectedBlock.footerOptions ?? DEFAULT_FOOTER_OPTIONS
                      }
                      disabled={loading}
                      onChange={(next) =>
                        handleUpdateBlock(selectedBlock.uid, {
                          footerOptions: next,
                        })
                      }
                    />
                  ) : !isNativeCorporateBlockType(selectedBlock.type) ? (
                    <BlockInspectorPanel
                      block={selectedBlock as unknown as BlueprintBlockItem}
                      loading={loading}
                      onUpdateBlock={(uid, patch) =>
                        handleUpdateBlock(
                          uid,
                          patch as Partial<CorporateBlueprintItem>,
                        )
                      }
                    />
                  ) : (
                    <>
                      {selectedModeList && selectedModeList.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-medium text-slate-300">
                            Вариант отображения
                          </span>
                          <div className="space-y-1.5">
                            {selectedModeList.map((modeOpt) => {
                              const isActive =
                                selectedBlock.displayMode === modeOpt.id;
                              return (
                                <button
                                  key={modeOpt.id}
                                  type="button"
                                  disabled={loading}
                                  onClick={() =>
                                    handleUpdateBlock(selectedBlock.uid, {
                                      displayMode: modeOpt.id,
                                    })
                                  }
                                  className={[
                                    "flex w-full items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition",
                                    isActive
                                      ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25",
                                  ].join(" ")}
                                >
                                  <div>
                                    <div className="text-[11px] font-medium">
                                      {modeOpt.label}
                                    </div>
                                    <div className="text-[10px] text-slate-400">
                                      {modeOpt.desc}
                                    </div>
                                  </div>
                                  <span className="shrink-0 rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                                    {modeOpt.templateHint}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {!activeModeMeta?.hideLayoutPicker && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-medium text-slate-300">
                            Композиция секции
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(selectedBlock.type === "corp-hero"
                              ? HERO_LAYOUT_OPTIONS
                              : SECTION_LAYOUT_OPTIONS
                            ).map((opt) => {
                              const isActive =
                                selectedBlock.layoutVariant === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  disabled={loading}
                                  onClick={() =>
                                    handleUpdateBlock(selectedBlock.uid, {
                                      layoutVariant: opt.id,
                                    })
                                  }
                                  className={[
                                    "flex flex-col gap-1 rounded-lg border p-1.5 text-left transition",
                                    isActive
                                      ? "border-indigo-400/80 bg-indigo-500/20 text-white font-semibold"
                                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25",
                                  ].join(" ")}
                                >
                                  <LayoutVariantDiagram
                                    variant={opt.id}
                                    active={isActive}
                                  />
                                  <span className="truncate text-[10px]">
                                    {opt.name}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <div className="space-y-1.5 border-t border-white/10 pt-3">
                    <label
                      htmlFor="corp-custom-note"
                      className="block text-[11px] font-medium text-slate-300"
                    >
                      Заметка для блока (опционально)
                    </label>
                    <input
                      id="corp-custom-note"
                      type="text"
                      disabled={loading}
                      value={selectedBlock.customNote ?? ""}
                      onChange={(e) =>
                        handleUpdateBlock(selectedBlock.uid, {
                          customNote: e.target.value,
                        })
                      }
                      placeholder="Например: фокус на финтех-кейсах или 3 офиса в Европе"
                      className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-2 text-[12px] text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <p className="py-4 text-center text-[11px] text-slate-500">
                  Выберите блок на карте для настройки
                </p>
              )}
            </div>
          </div>
        </div>

        <CorporateFullPagePreview
          blueprint={blueprint}
          selectedBlockUid={selectedBlockUid}
          theme={themeMapping}
          density={density}
          onSelectBlock={setSelectedBlockUid}
          onMoveBlock={handleMoveBlock}
          onRemoveBlock={handleRemoveBlock}
        />

        {/* Corporate Brief */}
        <section className="space-y-3.5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="corp-global-prompt"
              className="text-xs font-semibold text-white"
            >
              Бриф компании, агентства или портфолио
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg border border-white/10 bg-[#090d16] p-0.5">
                {SITE_LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={loading}
                    onClick={() => setLanguage(opt.id)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                      language === opt.id
                        ? "bg-indigo-500 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center rounded-lg border border-white/10 bg-[#090d16] p-0.5">
                {VISUAL_DENSITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={loading}
                    onClick={() => setDensity(opt.id)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                      density === opt.id
                        ? "bg-emerald-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] text-indigo-200">
                <Globe className="h-3 w-3" />
                {language === "ru" ? "Тексты: Русский" : "Тексты: English"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {CORPORATE_TOPIC_PRESETS.map((chip) => {
              const isAct = activeTopicChip?.label === chip.label;
              return (
                <button
                  key={chip.label}
                  type="button"
                  disabled={loading}
                  onClick={() => applyTopicPreset(isAct ? null : chip)}
                  className={[
                    "rounded-full border px-3 py-1 text-[11px] transition",
                    isAct
                      ? "border-indigo-400/80 bg-indigo-500/25 text-white font-medium"
                      : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-indigo-400/50",
                  ].join(" ")}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <textarea
            id="corp-global-prompt"
            rows={3}
            disabled={loading}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !loading) {
                e.preventDefault();
                void handleGenerate();
              }
            }}
            placeholder="Опишите компанию, специализацию, города присутствия и название бренда..."
            className="w-full resize-y rounded-lg border border-white/10 bg-[#090d16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              disabled={loading}
              value={usp}
              onChange={(e) => setUsp(e.target.value)}
              placeholder="Позиционирование / ключевое преимущество"
              className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none"
            />
            <input
              type="text"
              disabled={loading}
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Целевые заказчики (Enterprise CTO, Founders...)"
              className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] text-slate-400">
              Тон текстов:
            </span>
            {SITE_TONE_OPTIONS.map((tOpt) => (
              <button
                key={tOpt.id}
                type="button"
                disabled={loading}
                onClick={() => setTone(tOpt.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] cursor-pointer ${
                  tone === tOpt.id
                    ? "border-indigo-400/80 bg-indigo-500/25 text-white font-semibold"
                    : "border-white/10 bg-white/[0.03] text-slate-400"
                }`}
              >
                {tOpt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 border-t border-white/10 pt-2.5 md:grid-cols-3">
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[11px] text-slate-400">Анимации:</span>
              {MOTION_LEVEL_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={loading}
                  onClick={() => setMotionLevel(m.id)}
                  className={`rounded-md border px-2 py-0.5 text-[10px] ${
                    motionLevel === m.id
                      ? "border-cyan-400/80 bg-cyan-500/20 text-cyan-100 font-semibold"
                      : "border-white/10 bg-white/[0.03] text-slate-400"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[11px] text-slate-400">
                Параллакс:
              </span>
              {PARALLAX_SCOPE_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={loading}
                  onClick={() => setParallaxScope(p.id)}
                  className={`rounded-md border px-2 py-0.5 text-[10px] ${
                    parallaxScope === p.id
                      ? "border-violet-400/80 bg-violet-500/20 text-violet-100 font-semibold"
                      : "border-white/10 bg-white/[0.03] text-slate-400"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[11px] text-slate-400">
                Фоновые фото:
              </span>
              {BG_MEDIA_MODE_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  disabled={loading}
                  onClick={() => setBgMediaMode(b.id)}
                  className={`rounded-md border px-2 py-0.5 text-[10px] ${
                    bgMediaMode === b.id
                      ? "border-amber-400/80 bg-amber-500/20 text-amber-100 font-semibold"
                      : "border-white/10 bg-white/[0.03] text-slate-400"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {loading && (
          <div className="rounded-xl border border-indigo-400/30 bg-[#090d16] px-4 py-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-200">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                <span>{stepText}</span>
                {totalCount > 0 && (
                  <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    {completedCount}/{totalCount}
                  </span>
                )}
              </div>
              <span className="font-mono text-xs font-semibold text-indigo-300">
                {progress}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-white/10 bg-[#090d16]/80 px-6 py-3.5 -mx-6 -mb-5">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300 select-none">
          <input
            type="checkbox"
            checked={clearCanvasFirst}
            disabled={loading}
            onChange={(e) => setClearCanvasFirst(e.target.checked)}
            className="h-4 w-4 rounded border-white/25 bg-black/40 accent-indigo-500"
          />
          <span>Очистить канвас перед генерацией</span>
        </label>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            Отмена
          </button>
          <button
            type="button"
            disabled={loading || blueprint.length === 0}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-400 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Генерация {progress}%...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Сгенерировать Corporate ({blueprint.length})
              </>
            )}
          </button>
        </div>
      </footer>
    </>
  );
}
