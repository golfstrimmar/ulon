"use client";

import React, { useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/footerTemplateBuilder";
import {
  ButtonThemeMapping,
  useThemeMappingController,
} from "@/app/plaza/components/ThemeMapping";
import {
  AlertCircle,
  Globe,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  X,
} from "./builderIcons";
import {
  ARCHETYPE_OPTIONS,
  BLOCK_DISPLAY_MODES,
  HERO_LAYOUT_OPTIONS,
  LANDING_BLOCK_CATALOG,
  SECTION_LAYOUT_OPTIONS,
  TOPIC_PRESET_CHIPS,
  type BlueprintBlockItem,
} from "./aiSiteBuilderPresets";
import { HeaderBuilderControls } from "./HeaderBuilderControls";
import { FooterBuilderControls } from "./FooterBuilderControls";
import { LandingBlockPalette } from "./LandingBlockPalette";
import { LandingBlueprintMap } from "./LandingBlueprintMap";
import { LayoutVariantDiagram } from "./LayoutMiniDiagrams";
import { FullPageLivePreview, SectionLivePreview } from "./SectionLivePreview";
import { useModalAiSiteBuilder } from "./useModalAiSiteBuilder";

export interface ModalAiSiteBuilderProps {
  open?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  setIsOpen?: (open: boolean) => void;
}

export function ModalAiSiteBuilder({
  open,
  isOpen,
  onClose,
  setIsOpen,
}: ModalAiSiteBuilderProps) {
  const resolvedOpen = open ?? isOpen ?? false;

  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
    } else if (setIsOpen) {
      setIsOpen(false);
    }
  }, [onClose, setIsOpen]);

  const { mapping: themeMapping } = useThemeMappingController();

  const {
    archetype,
    setArchetype,
    prompt,
    setPrompt,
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
    handleInsertPaletteBlock,
    handleReorderBlock,
    handleMoveBlock,
    handleRemoveBlock,
    handleUpdateBlock,
    handleClearBlueprint,
    handleGenerate,
  } = useModalAiSiteBuilder({ open: resolvedOpen, onClose: handleClose });

  const selectedCatalogItem = useMemo(() => {
    if (!selectedBlock) return null;
    return (
      LANDING_BLOCK_CATALOG.find((item) => item.type === selectedBlock.type) ??
      null
    );
  }, [selectedBlock]);

  const activeTopicChip = useMemo(() => {
    const normalized = prompt.trim();
    if (!normalized) return null;
    return (
      TOPIC_PRESET_CHIPS.find((chip) => chip.prompt.trim() === normalized) ??
      null
    );
  }, [prompt]);

  const hasCustomPrompt = prompt.trim().length > 0 && !activeTopicChip;

  if (!resolvedOpen || typeof document === "undefined") return null;

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !loading) {
      handleClose();
    }
  };

  const handlePromptKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !loading) {
      event.preventDefault();
      void handleGenerate();
    }
  };

  const renderInspector = (block: BlueprintBlockItem) => {
    if (block.type === "header") {
      return (
        <HeaderBuilderControls
          options={block.headerOptions ?? DEFAULT_HEADER_OPTIONS}
          disabled={loading}
          onChange={(nextOptions) =>
            handleUpdateBlock(block.uid, { headerOptions: nextOptions })
          }
        />
      );
    }

    if (block.type === "footer") {
      return (
        <FooterBuilderControls
          options={block.footerOptions ?? DEFAULT_FOOTER_OPTIONS}
          disabled={loading}
          onChange={(nextOptions) =>
            handleUpdateBlock(block.uid, { footerOptions: nextOptions })
          }
        />
      );
    }

    if (block.type === "hero") {
      return (
        <div className="space-y-3">
          {/* Hero mode toggle */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Режим Hero
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  handleUpdateBlock(block.uid, { heroAsSlider: false })
                }
                className={[
                  "rounded-lg border px-3 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                  !block.heroAsSlider
                    ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                ].join(" ")}
              >
                <div className="text-[11px] font-medium">
                  Standard + Metrics
                </div>
                <div className="text-[10px] text-slate-400">
                  Классический первый экран с метриками
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  handleUpdateBlock(block.uid, { heroAsSlider: true })
                }
                className={[
                  "rounded-lg border px-3 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                  block.heroAsSlider
                    ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                ].join(" ")}
              >
                <div className="text-[11px] font-medium">3-Slide Slider</div>
                <div className="text-[10px] text-slate-400">
                  Интерактивный слайдер из 3 экранов
                </div>
              </button>
            </div>
          </div>

          {/* Hero layout picker */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Композиция Hero
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {HERO_LAYOUT_OPTIONS.map((option) => {
                const isActive = block.layoutVariant === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={loading}
                    title={option.desc}
                    onClick={() =>
                      handleUpdateBlock(block.uid, {
                        layoutVariant: option.id,
                      })
                    }
                    className={[
                      "flex flex-col gap-1 rounded-lg border p-1.5 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                      isActive
                        ? "border-indigo-400/80 bg-indigo-500/20 text-white font-semibold"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                    ].join(" ")}
                  >
                    <LayoutVariantDiagram
                      variant={option.id}
                      active={isActive}
                    />
                    <span className="truncate text-[10px] leading-tight">
                      {option.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    const displayModes = BLOCK_DISPLAY_MODES[block.type];
    const resolvedMode = block.displayMode ?? "default";
    const activeModeMeta = displayModes?.find((opt) => opt.id === resolvedMode);
    const hideLayoutPicker = Boolean(activeModeMeta?.hideLayoutPicker);

    return (
      <div className="space-y-3">
        {/* Display mode picker */}
        {displayModes && displayModes.length > 0 ? (
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Режим отображения (шаблон ULON)
            </span>
            <div className="space-y-1.5">
              {displayModes.map((mode) => {
                const isActive = resolvedMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      handleUpdateBlock(block.uid, { displayMode: mode.id })
                    }
                    className={[
                      "flex w-full items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                      isActive
                        ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                    ].join(" ")}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium leading-tight">
                        {mode.label}
                      </div>
                      {mode.desc ? (
                        <div className="mt-0.5 text-[10px] leading-snug text-slate-400">
                          {mode.desc}
                        </div>
                      ) : null}
                    </div>
                    {mode.templateHint ? (
                      <span className="shrink-0 rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                        {mode.templateHint}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Layout picker or notice */}
        {hideLayoutPicker ? (
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[11px] text-slate-400">
            Раскладка этого блока управляется выбранным нативным шаблоном
            {activeModeMeta?.templateHint
              ? ` (${activeModeMeta.templateHint})`
              : ""}
            .
          </div>
        ) : (
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Сетка / раскладка секции
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {SECTION_LAYOUT_OPTIONS.map((option) => {
                const isActive = block.layoutVariant === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={loading}
                    title={option.desc}
                    onClick={() =>
                      handleUpdateBlock(block.uid, {
                        layoutVariant: option.id,
                      })
                    }
                    className={[
                      "flex flex-col gap-1 rounded-lg border p-1.5 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                      isActive
                        ? "border-indigo-400/80 bg-indigo-500/20 text-white font-semibold"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                    ].join(" ")}
                  >
                    <LayoutVariantDiagram
                      variant={option.id}
                      active={isActive}
                    />
                    <span className="truncate text-[10px] leading-tight">
                      {option.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] overflow-y-auto bg-black/75 p-2 backdrop-blur-sm sm:p-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-site-builder-title"
    >
      <div
        className="flex min-h-full w-full items-start justify-center"
        onClick={handleBackdropClick}
      >
        <div className="flex w-full flex-col rounded-2xl border border-white/10 bg-[#0d111a] shadow-2xl">
          {/* Modal Header */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2
                  id="ai-site-builder-title"
                  className="text-base font-semibold leading-tight text-white"
                >
                  AI Site Builder
                </h2>
                <p className="text-[11px] text-slate-400">
                  Сборка страницы из нативных секций и шаблонов ULON
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={
                  loading ? "pointer-events-none opacity-50" : undefined
                }
              >
                <ButtonThemeMapping />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleClose}
                aria-label="Закрыть"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Body */}
          <div className="space-y-5 px-6 py-5">
            {/* 9 Archetype cards */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Тип интерфейса
                </span>
                <span className="text-[11px] text-slate-500">
                  Доступен Landing Page · остальные скоро
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9">
                {ARCHETYPE_OPTIONS.map((item) => {
                  const isAvailable = item.available;
                  const isActive = archetype === item.id && isAvailable;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!isAvailable || loading}
                      onClick={() => {
                        if (isAvailable) setArchetype(item.id);
                      }}
                      title={item.desc ?? item.label}
                      className={[
                        "relative flex flex-col items-start justify-between rounded-xl border px-3 py-2.5 text-left transition-all",
                        isActive
                          ? "border-indigo-400/80 bg-indigo-500/15 text-white ring-1 ring-indigo-400/35"
                          : isAvailable
                            ? "border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25"
                            : "cursor-not-allowed border-white/5 bg-white/[0.015] text-slate-500 opacity-65",
                      ].join(" ")}
                    >
                      <span className="line-clamp-1 text-[11px] font-medium leading-tight">
                        {item.label}
                      </span>
                      {!isAvailable ? (
                        <span className="mt-1.5 inline-block rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-medium leading-none text-slate-400">
                          Soon
                        </span>
                      ) : (
                        <span className="mt-1.5 inline-block text-[9px] font-medium text-indigo-300">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Main 2-column workspace */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left column: Palette */}
              <div className="flex flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:col-span-7 xl:col-span-8">
                <LandingBlockPalette
                  blueprint={blueprint}
                  selectedBlockUid={selectedBlockUid}
                  disabled={loading}
                  onToggleType={handleToggleType}
                  onAddBlock={handleAddBlock}
                  onSelectTypeOnMap={handleSelectTypeOnMap}
                />
              </div>

              {/* Right column: Map + Inspector */}
              <div className="flex flex-col gap-4 lg:col-span-5 xl:col-span-4">
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <LandingBlueprintMap
                    blueprint={blueprint}
                    selectedBlockUid={selectedBlockUid}
                    disabled={loading}
                    onSelectBlock={setSelectedBlockUid}
                    onMoveBlock={handleMoveBlock}
                    onRemoveBlock={handleRemoveBlock}
                    onInsertPaletteBlock={handleInsertPaletteBlock}
                    onReorderBlock={handleReorderBlock}
                    onClearBlueprint={handleClearBlueprint}
                  />
                </div>

                {/* Block Inspector */}
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-300" />
                      <h3 className="text-xs font-semibold text-white">
                        Инспектор блока
                      </h3>
                    </div>
                    {selectedCatalogItem ? (
                      <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {selectedCatalogItem.label}
                      </span>
                    ) : null}
                  </div>

                  {selectedBlock ? (
                    <div className="space-y-3">
                      <SectionLivePreview
                        block={selectedBlock}
                        theme={themeMapping}
                      />

                      {renderInspector(selectedBlock)}

                      {/* Universal custom note */}
                      <div className="space-y-1.5 border-t border-white/10 pt-3">
                        <label
                          htmlFor="block-custom-note"
                          className="block text-[11px] font-medium text-slate-300"
                        >
                          Заметка для блока (опционально)
                        </label>
                        <input
                          id="block-custom-note"
                          type="text"
                          disabled={loading}
                          value={selectedBlock.customNote ?? ""}
                          onChange={(e) =>
                            handleUpdateBlock(selectedBlock.uid, {
                              customNote: e.target.value,
                            })
                          }
                          placeholder="Например: focus on enterprise security or 4 pricing tiers"
                          className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-2 text-[12px] text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none disabled:opacity-50"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="py-4 text-center text-[11px] text-slate-500">
                      Выберите блок в палитре или на карте выше, чтобы настроить
                      шаблон, сетку или заметку.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Full-Page Live Visualization (от Header до Footer единой страницей) */}
            <FullPageLivePreview
              blueprint={blueprint}
              selectedBlockUid={selectedBlockUid}
              theme={themeMapping}
              onSelectBlock={setSelectedBlockUid}
              onMoveBlock={handleMoveBlock}
              onRemoveBlock={handleRemoveBlock}
            />

            {/* Prompt section */}
            <section
              className={[
                "space-y-2.5 rounded-xl border p-4 transition-colors",
                activeTopicChip
                  ? "border-indigo-400/40 bg-indigo-500/[0.04]"
                  : hasCustomPrompt
                    ? "border-emerald-400/30 bg-white/[0.02]"
                    : "border-white/10 bg-white/[0.02]",
              ].join(" ")}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="ai-site-global-prompt"
                    className="text-xs font-semibold text-white"
                  >
                    Описание проекта и бренда
                  </label>

                  {activeTopicChip ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/45 bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-medium text-indigo-100">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-300" />
                      Мод: {activeTopicChip.label}
                    </span>
                  ) : hasCustomPrompt ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Мод: Свой промпт
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[10px] font-medium text-slate-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                      Мод не выбран
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-medium text-indigo-200">
                  <Globe className="h-3 w-3" />
                  Generated text is English-only
                </span>
              </div>

              {/* Topic preset chips */}
              <div className="flex flex-wrap gap-2">
                {TOPIC_PRESET_CHIPS.map((chip) => {
                  const isActiveChip = activeTopicChip?.label === chip.label;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      disabled={loading}
                      aria-pressed={isActiveChip}
                      onClick={() => setPrompt(isActiveChip ? "" : chip.prompt)}
                      className={[
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] transition-all disabled:pointer-events-none disabled:opacity-40",
                        isActiveChip
                          ? "border-indigo-400/80 bg-indigo-500/25 font-medium text-white ring-1 ring-indigo-400/40 shadow-sm"
                          : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-indigo-400/50 hover:bg-indigo-500/15 hover:text-white",
                      ].join(" ")}
                    >
                      {isActiveChip ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-300" />
                      ) : null}
                      <span>{chip.label}</span>
                    </button>
                  );
                })}
              </div>

              <textarea
                id="ai-site-global-prompt"
                rows={3}
                disabled={loading}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handlePromptKeyDown}
                placeholder="Можно писать на русском или английском — например: «B2B SaaS-платформа аналитики для финтех-команд, бренд MetricPulse». Весь текст на сгенерированных блоках будет строго на английском."
                className="w-full resize-y rounded-lg border border-white/10 bg-[#090d16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none disabled:opacity-50"
              />
            </section>

            {/* Flat progress bar */}
            {loading ? (
              <div
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                className="rounded-xl border border-indigo-400/30 bg-[#090d16] px-4 py-3"
              >
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2 text-xs text-slate-200">
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-400" />
                    <span className="truncate font-medium">
                      {stepText || "Генерация страницы..."}
                    </span>
                    {totalCount > 0 ? (
                      <span className="shrink-0 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                        {completedCount}/{totalCount}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-indigo-300">
                    {progress}%
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className={[
                      "h-full rounded-full transition-[width] duration-300 ease-out",
                      progress >= 100
                        ? "bg-emerald-400"
                        : "bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400",
                    ].join(" ")}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ) : null}

            {/* Error banner */}
            {error ? (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            ) : null}
          </div>

          {/* Modal Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-white/10 bg-[#090d16]/80 px-6 py-3.5">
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
              {!loading ? (
                <span className="hidden text-[11px] text-slate-500 sm:inline">
                  Ctrl + Enter для запуска
                </span>
              ) : null}

              <button
                type="button"
                disabled={loading}
                onClick={handleClose}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40"
              >
                Отмена
              </button>

              <button
                type="button"
                disabled={loading || blueprint.length === 0}
                onClick={() => void handleGenerate()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition-colors hover:bg-indigo-400 disabled:pointer-events-none disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Генерация {progress}%...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Сгенерировать ({blueprint.length})
                  </>
                )}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default ModalAiSiteBuilder;
