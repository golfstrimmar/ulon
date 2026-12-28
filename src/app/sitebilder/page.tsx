// @file: src/app/sitebilder/page.tsx
"use client";

import React, { useMemo } from "react";
import {
  ButtonThemeMapping,
  useThemeMappingController,
} from "@/app/plaza/components/ThemeMapping";
import {
  AlertCircle,
  Layers,
  Loader2,
  SlidersHorizontal,
  Sparkles,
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
import { CorporateBuilderWorkspace } from "./corporate/CorporateBuilderWorkspace";
import {
  CorporateFullPagePreview,
  CorporateSectionLivePreview,
} from "./corporate/CorporateLivePreview";
import {
  ECOMMERCE_BLOCK_CATALOG,
  ECOMMERCE_TOPIC_PRESETS,
} from "./ecommerce/ecommercePresets";
import { EcommerceBuilderWorkspace } from "./ecommerce/EcommerceBuilderWorkspace";
import { getPageSkeletonById } from "./skeletons/pageSkeletonPresets";
import { PageSkeletonWorkspace } from "./skeletons/PageSkeletonWorkspace";
import { BlockInspectorPanel } from "./BlockInspectorPanel";
import { LandingBlockPalette } from "./LandingBlockPalette";
import { LandingBlueprintMap } from "./LandingBlueprintMap";
import { SiteBriefSection } from "./SiteBriefSection";
import { useModalAiSiteBuilder } from "./useModalAiSiteBuilder";

export default function SitebilderPage() {
  const { mapping: themeMapping } = useThemeMappingController();

  const {
    archetype,
    setArchetype,
    builderView,
    setBuilderView,
    highlightedBlockType,
    setHighlightedBlockType,
    skeletonConfig,
    setSkeletonConfig,
    handleOpenSkeletonsTab,
    handleJumpToPalette,
    handleApplySkeletonBlocks,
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
  } = useModalAiSiteBuilder();

  const activeSkeletonPreset = useMemo(
    () => getPageSkeletonById(skeletonConfig.skeletonId),
    [skeletonConfig.skeletonId],
  );

  const selectedCatalogItem = useMemo(() => {
    if (!selectedBlock) return null;
    return (
      ECOMMERCE_BLOCK_CATALOG.find(
        (item) => item.type === selectedBlock.type,
      ) ??
      LANDING_BLOCK_CATALOG.find((item) => item.type === selectedBlock.type) ??
      CORPORATE_BLOCK_CATALOG.find(
        (item) => item.type === selectedBlock.type,
      ) ??
      CONTENT_BLOCK_CATALOG.find((item) => item.type === selectedBlock.type) ??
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
        ...ECOMMERCE_TOPIC_PRESETS,
      ].find((chip) => chip.prompt.trim() === normalized) ?? null
    );
  }, [prompt]);

  const hasCustomPrompt = prompt.trim().length > 0 && !activeTopicChip;

  const handlePromptKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !loading) {
      event.preventDefault();
      void handleGenerate();
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0d111a]">
      <header className="sticky top-0 z-30 w-full border-b border-white/10 bg-[#0d111a]/90 backdrop-blur-md">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight text-white">
                AI Site Builder
              </h1>
              <p className="text-xs text-slate-400">
                Конструктор колонок и свободная сборка секций в единую карту
                страницы
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                builderView === "skeletons"
                  ? setBuilderView("palette")
                  : handleOpenSkeletonsTab()
              }
              className={[
                "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40",
                builderView === "skeletons"
                  ? "border-cyan-400/80 bg-cyan-500/20 text-cyan-100"
                  : "border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/50 hover:bg-cyan-500/10",
              ].join(" ")}
            >
              <Layers className="h-3.5 w-3.5 text-cyan-300" />
              <span>
                {builderView === "skeletons"
                  ? "← Вернуться в палитру"
                  : `Скелетон: ${activeSkeletonPreset.badge}`}
              </span>
            </button>

            <div
              className={loading ? "pointer-events-none opacity-50" : undefined}
            >
              <ButtonThemeMapping />
            </div>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 space-y-6 px-4 py-5 sm:px-6 lg:px-8">
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Каркас и разделы палитры
            </span>
            <span className="text-[11px] text-slate-500">
              Выберите сетку колонок и комбинируйте блоки из разных разделов в
              карте справа
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-10">
            <button
              type="button"
              disabled={loading}
              onClick={handleOpenSkeletonsTab}
              title="Выбор многоколоночного скелетона и зон страницы"
              className={[
                "relative flex cursor-pointer flex-col items-start justify-between rounded-xl border px-3 py-2.5 text-left transition-all",
                builderView === "skeletons"
                  ? "border-cyan-400/85 bg-cyan-500/20 text-white ring-1 ring-cyan-400/40"
                  : "border-cyan-400/25 bg-cyan-500/[0.06] text-cyan-100 hover:border-cyan-400/55",
              ].join(" ")}
            >
              <span className="flex w-full items-center gap-1.5 text-[11px] font-semibold leading-tight">
                <span aria-hidden="true">📐</span>
                <span className="truncate">Скелетоны</span>
              </span>
              <span className="mt-1.5 inline-block max-w-full truncate font-mono text-[9px] text-cyan-300">
                {activeSkeletonPreset.badge}
              </span>
            </button>

            {ARCHETYPE_OPTIONS.map((item) => {
              const isAvailable = item.available;
              const isActive =
                builderView === "palette" &&
                archetype === item.id &&
                isAvailable;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!isAvailable || loading}
                  onClick={() => {
                    if (isAvailable) {
                      setBuilderView("palette");
                      setHighlightedBlockType(null);
                      setArchetype(item.id);
                    }
                  }}
                  title={item.desc ?? item.label}
                  className={[
                    "relative flex flex-col items-start justify-between rounded-xl border px-3 py-2.5 text-left transition-all",
                    isActive
                      ? "cursor-pointer border-indigo-400/80 bg-indigo-500/15 text-white ring-1 ring-indigo-400/35"
                      : isAvailable
                        ? "cursor-pointer border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25"
                        : "cursor-not-allowed border-white/5 bg-white/[0.015] text-slate-500 opacity-65",
                  ].join(" ")}
                >
                  <span className="flex w-full items-center gap-1.5 text-[11px] font-medium leading-tight">
                    <span aria-hidden="true">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {!isAvailable ? (
                    <span className="mt-1.5 inline-block rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-medium leading-none text-slate-400">
                      Скоро
                    </span>
                  ) : (
                    <span className="mt-1.5 inline-block text-[9px] font-medium text-indigo-300">
                      Доступно
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Палитра / Скелетоны + Карта страницы на всю ширину */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:col-span-8 xl:col-span-9">
            {builderView === "skeletons" ? (
              <PageSkeletonWorkspace
                config={skeletonConfig}
                disabled={loading}
                onChangeConfig={setSkeletonConfig}
                onApplySkeletonBlocks={handleApplySkeletonBlocks}
                onJumpToPalette={handleJumpToPalette}
              />
            ) : archetype === "ecommerce" ? (
              <EcommerceBuilderWorkspace
                blueprint={blueprint}
                selectedBlockUid={selectedBlockUid}
                skeletonConfig={skeletonConfig}
                initialHighlightType={highlightedBlockType}
                disabled={loading}
                onToggleType={handleToggleType}
                onAddBlock={handleAddBlock}
                onSelectTypeOnMap={handleSelectTypeOnMap}
                onOpenSkeletonsTab={handleOpenSkeletonsTab}
              />
            ) : archetype === "corporate" ? (
              <CorporateBuilderWorkspace
                blueprint={blueprint}
                selectedBlockUid={selectedBlockUid}
                skeletonConfig={skeletonConfig}
                initialHighlightType={highlightedBlockType}
                disabled={loading}
                onToggleType={handleToggleType}
                onAddBlock={handleAddBlock}
                onSelectTypeOnMap={handleSelectTypeOnMap}
                onOpenSkeletonsTab={handleOpenSkeletonsTab}
              />
            ) : archetype === "content" ? (
              <ContentBuilderWorkspace
                blueprint={blueprint}
                selectedBlockUid={selectedBlockUid}
                skeletonConfig={skeletonConfig}
                initialHighlightType={highlightedBlockType}
                disabled={loading}
                onToggleType={handleToggleType}
                onAddBlock={handleAddBlock}
                onSelectTypeOnMap={handleSelectTypeOnMap}
                onOpenSkeletonsTab={handleOpenSkeletonsTab}
              />
            ) : (
              <LandingBlockPalette
                blueprint={blueprint}
                selectedBlockUid={selectedBlockUid}
                skeletonConfig={skeletonConfig}
                initialHighlightType={highlightedBlockType}
                disabled={loading}
                onToggleType={handleToggleType}
                onAddBlock={handleAddBlock}
                onSelectTypeOnMap={handleSelectTypeOnMap}
                onOpenSkeletonsTab={handleOpenSkeletonsTab}
              />
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:sticky lg:top-20 lg:col-span-4 xl:col-span-3">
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
        </div>

        {/* Вынесенный на всю ширину живой предпросмотр секции + Инспектор блока */}
        <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-indigo-300" />
              <h3 className="text-sm font-semibold text-white">
                Предпросмотр и настройки выбранного блока
              </h3>
            </div>
            {selectedCatalogItem ? (
              <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200">
                {selectedCatalogItem.label}
              </span>
            ) : null}
          </div>

          {selectedBlock ? (
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
              <div className="xl:col-span-8">
                <CorporateSectionLivePreview
                  block={selectedBlock}
                  theme={themeMapping}
                  density={density}
                />
              </div>

              <div className="space-y-4 xl:col-span-4">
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
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">
              Выберите блок в палитре или на карте, чтобы увидеть крупный
              предпросмотр, настроить режим отображения, сетку, зону или
              заметку.
            </p>
          )}
        </section>

        <CorporateFullPagePreview
          blueprint={blueprint}
          selectedBlockUid={selectedBlockUid}
          theme={themeMapping}
          density={density}
          skeletonConfig={skeletonConfig}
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
            archetype === "ecommerce"
              ? ECOMMERCE_TOPIC_PRESETS
              : archetype === "corporate"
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
      </main>

      <footer className="sticky bottom-0 z-20 w-full border-t border-white/10 bg-[#090d16]/90 backdrop-blur-md">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300 select-none">
            <input
              type="checkbox"
              checked={clearCanvasFirst}
              disabled={loading}
              onChange={(e) => setClearCanvasFirst(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-white/25 bg-black/40 accent-indigo-500"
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
              disabled={loading || blueprint.length === 0}
              onClick={() => void handleGenerate()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-500 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition-colors hover:bg-indigo-400 disabled:pointer-events-none disabled:opacity-50"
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
        </div>
      </footer>
    </div>
  );
}
