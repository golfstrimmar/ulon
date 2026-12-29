"use client";

import React, { useMemo } from "react";
import { AlertCircle, Loader2, Sparkles } from "../../builderIcons";
import type { ArchetypeId, TopicPresetChip } from "../../aiSiteBuilderPresets";
import { TOPIC_PRESET_CHIPS } from "../../aiSiteBuilderPresets";
import { CONTENT_TOPIC_PRESETS } from "../../content/contentPresets";
import { CORPORATE_TOPIC_PRESETS } from "../../corporate/corporatePresets";
import { ECOMMERCE_TOPIC_PRESETS } from "../../ecommerce/ecommercePresets";
import type {
  BgMediaMode,
  MotionLevel,
  ParallaxScope,
  SiteLanguage,
  SiteTone,
  VisualDensity,
} from "@/actions/generatePageArchitectureAction";
import { SiteBriefSection } from "../../SiteBriefSection";

function getTopicPresets(topicId: ArchetypeId): TopicPresetChip[] {
  switch (topicId) {
    case "ecommerce":
      return ECOMMERCE_TOPIC_PRESETS;
    case "corporate":
      return CORPORATE_TOPIC_PRESETS;
    case "content":
      return CONTENT_TOPIC_PRESETS;
    case "landing":
    default:
      return TOPIC_PRESET_CHIPS;
  }
}

interface Phase5GenerateProps {
  topicId: ArchetypeId;
  blueprintLength: number;

  prompt: string;
  setPrompt: (value: string) => void;
  usp: string;
  setUsp: (value: string) => void;
  audience: string;
  setAudience: (value: string) => void;
  tone: SiteTone;
  setTone: (value: SiteTone) => void;
  language: SiteLanguage;
  setLanguage: (value: SiteLanguage) => void;
  density: VisualDensity;
  setDensity: (value: VisualDensity) => void;
  motionLevel: MotionLevel;
  setMotionLevel: (value: MotionLevel) => void;
  parallaxScope: ParallaxScope;
  setParallaxScope: (value: ParallaxScope) => void;
  bgMediaMode: BgMediaMode;
  setBgMediaMode: (value: BgMediaMode) => void;
  applyTopicPreset: (chip: TopicPresetChip | null) => void;

  clearCanvasFirst: boolean;
  setClearCanvasFirst: (value: boolean) => void;

  loading: boolean;
  stepText: string;
  progress: number;
  completedCount: number;
  totalCount: number;
  error: string | null;

  onGenerate: () => void | Promise<void>;
  onBack: () => void;
}

export function Phase5Generate({
  topicId,
  blueprintLength,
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
  clearCanvasFirst,
  setClearCanvasFirst,
  loading,
  stepText,
  progress,
  completedCount,
  totalCount,
  error,
  onGenerate,
  onBack,
}: Phase5GenerateProps) {
  const topicPresets = useMemo(() => getTopicPresets(topicId), [topicId]);

  const activeTopicChip = useMemo(() => {
    const normalized = prompt.trim();
    if (!normalized) return null;
    return (
      topicPresets.find((chip) => chip.prompt.trim() === normalized) ?? null
    );
  }, [prompt, topicPresets]);

  const hasCustomPrompt = prompt.trim().length > 0 && !activeTopicChip;

  const handlePromptKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !loading) {
      event.preventDefault();
      void onGenerate();
    }
  };

  const canGenerate =
    !loading && blueprintLength > 0 && prompt.trim().length > 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Бриф и запуск генерации
          </h2>
          <p className="text-[12px] text-slate-400">
            Опишите проект и настройте стиль. Каркас и секции уже собраны —
            можно генерировать страницу на канвасе.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={onBack}
          className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40"
        >
          ← Назад
        </button>
      </div>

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
        topicPresets={topicPresets}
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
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
            disabled={!canGenerate}
            onClick={() => void onGenerate()}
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
                Сгенерировать ({blueprintLength})
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}