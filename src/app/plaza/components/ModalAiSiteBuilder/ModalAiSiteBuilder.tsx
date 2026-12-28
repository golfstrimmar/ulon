"use client";

import React, { useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  ButtonThemeMapping,
  useThemeMappingController,
} from "@/app/plaza/components/ThemeMapping";
import {
  AlertCircle,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  X,
} from "./builderIcons";
import {
  ARCHETYPE_OPTIONS,
  LANDING_BLOCK_CATALOG,
  TOPIC_PRESET_CHIPS,
} from "./aiSiteBuilderPresets";
import {
  CONTENT_BLOCK_CATALOG,
  CONTENT_TOPIC_PRESETS,
} from "./content/contentPresets";
import { ContentBuilderWorkspace } from "./content/ContentBuilderWorkspace";
import {
  CORPORATE_BLOCK_CATALOG,
  CORPORATE_TOPIC_PRESETS,
} from "./corporate/corporatePresets";
import { BlockInspectorPanel } from "./BlockInspectorPanel";
import { LandingBlockPalette } from "./LandingBlockPalette";
import { LandingBlueprintMap } from "./LandingBlueprintMap";
import {
  CorporateFullPagePreview,
  CorporateSectionLivePreview,
} from "./corporate/CorporateLivePreview";
import { SiteBriefSection } from "./SiteBriefSection";
import { useModalAiSiteBuilder } from "./useModalAiSiteBuilder";
import { CorporateBuilderWorkspace } from "./corporate/CorporateBuilderWorkspace";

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
    if (onClose) onClose();
    else if (setIsOpen) setIsOpen(false);
  }, [onClose, setIsOpen]);

  const { mapping: themeMapping } = useThemeMappingController();

  const {
    archetype,
    setArchetype,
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
      CORPORATE_BLOCK_CATALOG.find(
        (item) => item.type === selectedBlock.type,
      ) ??
      CONTENT_BLOCK_CATALOG.find(
        (item) => item.type === selectedBlock.type,
      ) ??
      null
    );
  }, [selectedBlock]);

  const activeTopicChip = useMemo(() => {
    const normalized = prompt.trim();
    if (!normalized) return null;
    return (
      [
        ...TOPIC_PRESET_CHIPS,
        ...CORPORATE_TOPIC_PRESETS,
        ...CONTENT_TOPIC_PRESETS,
      ].find((chip) => chip.prompt.trim() === normalized) ?? null
    );
  }, [prompt]);

  const hasCustomPrompt = prompt.trim().length > 0 && !activeTopicChip;

  if (!resolvedOpen || typeof document === "undefined") return null;

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !loading) handleClose();
  };

  const handlePromptKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !loading) {
      event.preventDefault();
      void handleGenerate();
    }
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
                  Единый Page Architect + свободный набор секций из разных
                  разделов в общую структуру страницы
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

          <div className="space-y-5 px-6 py-5">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Разделы палитры (шведский стол)
                </span>
                <span className="text-[11px] text-slate-500">
                  Переключайте вкладки и набирайте любые секции в общую карту
                  справа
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

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="flex flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:col-span-7 xl:col-span-8">
                {archetype === "corporate" ? (
                  <CorporateBuilderWorkspace
                    blueprint={blueprint}
                    selectedBlockUid={selectedBlockUid}
                    disabled={loading}
                    onToggleType={handleToggleType}
                    onAddBlock={handleAddBlock}
                    onSelectTypeOnMap={handleSelectTypeOnMap}
                  />
                ) : archetype === "content" ? (
                  <ContentBuilderWorkspace
                    blueprint={blueprint}
                    selectedBlockUid={selectedBlockUid}
                    disabled={loading}
                    onToggleType={handleToggleType}
                    onAddBlock={handleAddBlock}
                    onSelectTypeOnMap={handleSelectTypeOnMap}
                  />
                ) : (
                  <LandingBlockPalette
                    blueprint={blueprint}
                    selectedBlockUid={selectedBlockUid}
                    disabled={loading}
                    onToggleType={handleToggleType}
                    onAddBlock={handleAddBlock}
                    onSelectTypeOnMap={handleSelectTypeOnMap}
                  />
                )}
              </div>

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
                      <CorporateSectionLivePreview
                        block={selectedBlock}
                        theme={themeMapping}
                        density={density}
                      />
                      <BlockInspectorPanel
                        block={selectedBlock}
                        loading={loading}
                        onUpdateBlock={handleUpdateBlock}
                      />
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
                          placeholder="Например: упор на корпоративную безопасность или 4 тарифа"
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

            <CorporateFullPagePreview
              blueprint={blueprint}
              selectedBlockUid={selectedBlockUid}
              theme={themeMapping}
              density={density}
              onSelectBlock={setSelectedBlockUid}
              onMoveBlock={handleMoveBlock}
              onRemoveBlock={handleRemoveBlock}
            />

            <SiteBriefSection
              prompt={prompt}
              setPrompt={setPrompt}
              usp={usp}
              setUsp={setUsp}
              audience={audience}
              setAudience={setAudience}
              tone={tone}
              setTone={setTone}
              language={language}
              setLanguage={setLanguage}
              density={density}
              setDensity={setDensity}
              motionLevel={motionLevel}
              setMotionLevel={setMotionLevel}
              parallaxScope={parallaxScope}
              setParallaxScope={setParallaxScope}
              bgMediaMode={bgMediaMode}
              setBgMediaMode={setBgMediaMode}
              topicPresets={
                archetype === "corporate"
                  ? CORPORATE_TOPIC_PRESETS
                  : archetype === "content"
                    ? CONTENT_TOPIC_PRESETS
                    : TOPIC_PRESET_CHIPS
              }
              activeTopicChip={activeTopicChip}
              hasCustomPrompt={hasCustomPrompt}
              loading={loading}
              applyTopicPreset={applyTopicPreset}
              onPromptKeyDown={handlePromptKeyDown}
            />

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

            {error ? (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            ) : null}
          </div>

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