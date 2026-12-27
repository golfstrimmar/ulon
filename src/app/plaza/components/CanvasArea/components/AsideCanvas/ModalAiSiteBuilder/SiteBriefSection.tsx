"use client";

import React from "react";
import type {
  BgMediaMode,
  MotionLevel,
  ParallaxScope,
  SiteLanguage,
  SiteTone,
  VisualDensity,
} from "@/actions/generatePageArchitectureAction";
import { Globe } from "./builderIcons";
import {
  BG_MEDIA_MODE_OPTIONS,
  MOTION_LEVEL_OPTIONS,
  PARALLAX_SCOPE_OPTIONS,
  SITE_LANGUAGE_OPTIONS,
  SITE_TONE_OPTIONS,
  TOPIC_PRESET_CHIPS,
  VISUAL_DENSITY_OPTIONS,
  type TopicPresetChip,
} from "./aiSiteBuilderPresets";

export interface SiteBriefSectionProps {
  prompt: string;
  setPrompt: (val: string) => void;
  usp: string;
  setUsp: (val: string) => void;
  audience: string;
  setAudience: (val: string) => void;
  tone: SiteTone;
  setTone: (val: SiteTone) => void;
  language: SiteLanguage;
  setLanguage: (val: SiteLanguage) => void;
  density: VisualDensity;
  setDensity: (val: VisualDensity) => void;
  motionLevel: MotionLevel;
  setMotionLevel: (val: MotionLevel) => void;
  parallaxScope: ParallaxScope;
  setParallaxScope: (val: ParallaxScope) => void;
  bgMediaMode: BgMediaMode;
  setBgMediaMode: (val: BgMediaMode) => void;
  topicPresets?: TopicPresetChip[];
  activeTopicChip: TopicPresetChip | null;
  hasCustomPrompt: boolean;
  loading: boolean;
  applyTopicPreset: (chip: TopicPresetChip | null) => void;
  onPromptKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

export function SiteBriefSection({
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
  topicPresets = TOPIC_PRESET_CHIPS,
  activeTopicChip,
  hasCustomPrompt,
  loading,
  applyTopicPreset,
  onPromptKeyDown,
}: SiteBriefSectionProps) {
  return (
    <section
      className={[
        "space-y-3.5 rounded-xl border p-4 transition-colors",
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-white/10 bg-[#090d16] p-0.5">
            {SITE_LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={loading}
                onClick={() => setLanguage(opt.id)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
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
                title={opt.desc}
                onClick={() => setDensity(opt.id)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                  density === opt.id
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-medium text-indigo-200">
            <Globe className="h-3 w-3" />
            {language === "ru" ? "Тексты: Русский" : "Тексты: English"}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {topicPresets.map((chip) => {
          const isActiveChip = activeTopicChip?.label === chip.label;
          return (
            <button
              key={chip.label}
              type="button"
              disabled={loading}
              aria-pressed={isActiveChip}
              onClick={() => applyTopicPreset(isActiveChip ? null : chip)}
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
        onKeyDown={onPromptKeyDown}
        placeholder="Опишите бизнес, продукт и название бренда — например: «B2B SaaS-платформа аналитики для финтех-команд, бренд MetricPulse»."
        className="w-full resize-y rounded-lg border border-white/10 bg-[#090d16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none disabled:opacity-50"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="ai-site-usp"
            className="block text-[11px] font-medium text-slate-300"
          >
            Главный оффер / УТП (опционально)
          </label>
          <input
            id="ai-site-usp"
            type="text"
            disabled={loading}
            value={usp}
            onChange={(e) => setUsp(e.target.value)}
            placeholder="Например: Запуск за 1 день и рост заявок на 35%"
            className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none disabled:opacity-50"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ai-site-audience"
            className="block text-[11px] font-medium text-slate-300"
          >
            Целевая аудитория (опционально)
          </label>
          <input
            id="ai-site-audience"
            type="text"
            disabled={loading}
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            placeholder="Например: Руководители маркетинга и фаундеры SaaS"
            className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span
          className="mr-1 text-[11px] text-slate-400"
          title="Влияет только на стиль и формулировки AI-текстов (заголовки, описания, кнопки)"
        >
          Тон текстов (AI):
        </span>
        {SITE_TONE_OPTIONS.map((tOpt) => (
          <button
            key={tOpt.id}
            type="button"
            disabled={loading}
            onClick={() => setTone(tOpt.id)}
            className={`rounded-md border px-2.5 py-1 text-[11px] transition cursor-pointer ${
              tone === tOpt.id
                ? "border-indigo-400/80 bg-indigo-500/25 text-white font-semibold"
                : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white"
            }`}
          >
            {tOpt.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2.5 border-t border-white/10 pt-2.5 md:grid-cols-3">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[11px] text-slate-400">Анимации:</span>
          {MOTION_LEVEL_OPTIONS.map((mOpt) => (
            <button
              key={mOpt.id}
              type="button"
              disabled={loading}
              title={mOpt.desc}
              onClick={() => setMotionLevel(mOpt.id)}
              className={`rounded-md border px-2 py-0.5 text-[10px] transition cursor-pointer ${
                motionLevel === mOpt.id
                  ? "border-cyan-400/80 bg-cyan-500/20 text-cyan-100 font-semibold"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white"
              }`}
            >
              {mOpt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[11px] text-slate-400">Параллакс:</span>
          {PARALLAX_SCOPE_OPTIONS.map((pOpt) => (
            <button
              key={pOpt.id}
              type="button"
              disabled={loading}
              title={pOpt.desc}
              onClick={() => setParallaxScope(pOpt.id)}
              className={`rounded-md border px-2 py-0.5 text-[10px] transition cursor-pointer ${
                parallaxScope === pOpt.id
                  ? "border-violet-400/80 bg-violet-500/20 text-violet-100 font-semibold"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white"
              }`}
            >
              {pOpt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[11px] text-slate-400">
            {" "}
            Фоновые фото:
          </span>
          {BG_MEDIA_MODE_OPTIONS.map((bOpt) => (
            <button
              key={bOpt.id}
              type="button"
              disabled={loading}
              title={bOpt.desc}
              onClick={() => setBgMediaMode(bOpt.id)}
              className={`rounded-md border px-2 py-0.5 text-[10px] transition cursor-pointer ${
                bgMediaMode === bOpt.id
                  ? "border-amber-400/80 bg-amber-500/20 text-amber-100 font-semibold"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white"
              }`}
            >
              {bOpt.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}