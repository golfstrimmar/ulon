"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import ButtonClose from "@/components/ButtonClose";
import {
  PRESET_CHIPS,
  SECTION_LAYOUT_OPTIONS,
  SECTION_TYPE_OPTIONS,
  THEME_OPTIONS,
  type ThemeOption,
} from "./aiSiteBuilderPresets";
import { HeaderBuilderControls } from "./HeaderBuilderControls";
import { FooterBuilderControls } from "./FooterBuilderControls";
import { useModalAiSiteBuilder } from "./useModalAiSiteBuilder";

interface ModalAiSiteBuilderProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const DARK_THEME_IDS = new Set([
  "dark",
  "glass-aurora",
  "luxury-noir",
  "purple",
]);

export default function ModalAiSiteBuilder({
  isOpen,
  setIsOpen,
}: ModalAiSiteBuilderProps) {
  const [selectedPreset, setSelectedPreset] = React.useState<string | null>(
    null,
  );
  const {
    prompt,
    setPrompt,
    sectionType,
    setSectionType,
    layoutVariant,
    setLayoutVariant,
    headerOptions,
    setHeaderOptions,
    footerOptions,
    setFooterOptions,
    selectedTheme,
    setSelectedTheme,
    useCanvasPalette,
    setUseCanvasPalette,
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    error,
    canvasTokens,
    handleGenerate,
  } = useModalAiSiteBuilder(isOpen, setIsOpen);

  const canvasHasColors =
    !clearCanvasFirst && (canvasTokens?.colors.length ?? 0) > 0;
  const isPaletteSynced = canvasHasColors && useCanvasPalette;
  const textClassesCount = isPaletteSynced
    ? (canvasTokens?.textClasses?.length ?? 0)
    : 0;
  const activeFontLabel =
    canvasTokens?.fontVars[0]?.name ||
    canvasTokens?.defaultFont ||
    canvasTokens?.fontFamilies?.[0];

  const lightThemes = THEME_OPTIONS.filter(
    (t) => t.id !== "auto" && !DARK_THEME_IDS.has(t.id),
  );
  const darkThemes = THEME_OPTIONS.filter(
    (t) => t.id !== "auto" && DARK_THEME_IDS.has(t.id),
  );
  const autoTheme = THEME_OPTIONS.find((t) => t.id === "auto");

  const renderThemeCard = (theme: ThemeOption) => {
    const isSelected = selectedTheme === theme.id;
    const { preview } = theme;
    return (
      <div
        key={theme.id}
        onClick={() => !loading && setSelectedTheme(theme.id)}
        style={{
          background: preview.bg,
          borderColor: isSelected ? preview.accent : preview.borderColor,
          borderWidth: `${preview.borderWidthPx}px`,
          borderStyle: "solid",
          borderRadius: `${Math.min(16, preview.radiusPx)}px`,
          backdropFilter: preview.backdropBlur,
          WebkitBackdropFilter: preview.backdropBlur,
          boxShadow: isSelected
            ? `0 0 0 2px ${preview.accent}, ${preview.shadow !== "none" ? preview.shadow : `0 8px 20px -6px ${preview.accent}55`}`
            : preview.shadow,
        }}
        className={`p-3 transition-all ${
          loading
            ? "opacity-50 cursor-not-allowed"
            : "cursor-pointer hover:-translate-y-0.5"
        }`}
      >
        <div className="text-xs font-bold flex items-center justify-between gap-2">
          <span className="truncate" style={{ color: preview.titleColor }}>
            {theme.name}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-tight border"
              style={{
                background: preview.cardBg,
                borderColor: preview.borderColor,
                color: preview.titleColor,
                borderRadius: `${Math.min(8, preview.radiusPx)}px`,
              }}
            >
              {theme.tag}
            </span>
            {!isPaletteSynced && (
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border"
                style={{
                  background: preview.cardBg,
                  borderColor: preview.borderColor,
                }}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ background: preview.titleColor }}
                />
                <span
                  className="size-2 rounded-full"
                  style={{ background: preview.accent }}
                />
              </span>
            )}
            {isSelected && (
              <span
                className="size-4 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                style={{ background: preview.accent }}
              >
                ✓
              </span>
            )}
          </div>
        </div>
        <div
          className="text-[11px] mt-1.5 leading-snug"
          style={{ color: preview.textColor }}
        >
          {theme.desc}
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2 }}
            className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🪄</span>
                <div>
                  <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                    AI Section Builder
                    <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                      Section / Block
                    </span>
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Describe any section or block — choose a type, layout, and
                    visual style to insert it onto your canvas
                  </p>
                </div>
              </div>
              {!loading && <ButtonClose setClose={setIsOpen} />}
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
              {/* Quick Section Presets */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Quick section presets:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      aria-pressed={selectedPreset === chip.label}
                      disabled={loading}
                      onClick={() => {
                        setSelectedPreset(chip.label);
                        setPrompt(chip.prompt);
                        setSectionType(chip.sectionType);
                        if (chip.layoutVariant) {
                          setLayoutVariant(chip.layoutVariant);
                        } else {
                          setLayoutVariant("auto");
                        }
                      }}
                      className={`px-2.5 py-1 text-xs rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                        selectedPreset === chip.label
                          ? "bg-indigo-600/25 border-indigo-400 text-indigo-200 font-semibold"
                          : "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-300"
                      }`}
                    >
                      {selectedPreset === chip.label
                        ? `✓ ${chip.label}`
                        : chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Section Type Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Section type:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SECTION_TYPE_OPTIONS.map((opt) => {
                    const isSelected = sectionType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={loading}
                        onClick={() => setSectionType(opt.id)}
                        className={`px-2.5 py-1 text-xs rounded-lg border transition-all cursor-pointer disabled:opacity-50 ${
                          isSelected
                            ? "bg-indigo-600/25 border-indigo-400 text-indigo-200 font-semibold"
                            : "bg-zinc-950/50 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Header Elements Configurator */}
              {sectionType === "header" && (
                <HeaderBuilderControls
                  options={headerOptions}
                  onChange={setHeaderOptions}
                  disabled={loading}
                />
              )}

              {/* Footer Elements Configurator */}
              {sectionType === "footer" && (
                <FooterBuilderControls
                  options={footerOptions}
                  onChange={setFooterOptions}
                  disabled={loading}
                />
              )}

              {/* Section Layout Variant Selector (for regular sections) */}
              {sectionType !== "header" && sectionType !== "footer" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-zinc-300">
                      Section layout structure:
                    </label>
                    <span className="text-[11px] text-zinc-500">
                      Varies composition & grid arrangement
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {SECTION_LAYOUT_OPTIONS.map((layout) => {
                      const isSelected = layoutVariant === layout.id;
                      return (
                        <button
                          key={layout.id}
                          type="button"
                          disabled={loading}
                          onClick={() => setLayoutVariant(layout.id)}
                          className={`p-2 rounded-lg border text-left transition-all cursor-pointer disabled:opacity-50 ${
                            isSelected
                              ? "bg-indigo-600/20 border-indigo-400 text-indigo-100 shadow-[0_0_0_1px_rgba(129,140,248,0.4)]"
                              : "bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                            <span className="flex items-center gap-1.5 truncate">
                              <span>{layout.icon}</span>
                              <span className="truncate">{layout.name}</span>
                            </span>
                            {isSelected && (
                              <span className="size-1.5 rounded-full bg-indigo-400 shrink-0" />
                            )}
                          </div>
                          <div className="text-[10px] text-zinc-400 mt-0.5 leading-snug truncate">
                            {layout.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Prompt Textarea */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex justify-between">
                  <span>
                    {sectionType === "header" || sectionType === "footer"
                      ? "Website / brand topic (prompt):"
                      : "Section description (prompt):"}
                  </span>
                  <span className="text-zinc-500 text-[11px]">
                    Be specific about content & layout
                  </span>
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={loading}
                  rows={3}
                  placeholder={
                    sectionType === "header"
                      ? "For example: Dental clinic in Berlin 'VitaSmile', clean navigation with Services dropdown, phone number, and Book Appointment button..."
                      : sectionType === "footer"
                        ? "For example: Dental clinic in Berlin 'VitaSmile' — 3 link columns (Services, Clinic, Patients), newsletter signup, phone, working hours, and privacy links..."
                        : "For example: Pricing section with 3 plans (Basic, Pro, Team), monthly prices, 4 bullet points each, and an accent CTA button..."
                  }
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-700/80 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-none transition-all disabled:opacity-50"
                />
                <p className="text-[11px] text-zinc-500">
                  Generated via Google Gemini API as clean ULON HtmlNode JSON.
                  Do not include personal data in the prompt.
                </p>
              </div>

              {/* Theme Selector: Light (left) vs Dark (right) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-300">
                    Select visual style & color palette:
                  </label>
                  {canvasHasColors && (
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px]">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => setUseCanvasPalette(true)}
                        className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                          useCanvasPalette
                            ? "bg-emerald-600/25 text-emerald-200 border border-emerald-500/40 font-semibold"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        Sync canvas colors
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => setUseCanvasPalette(false)}
                        className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                          !useCanvasPalette
                            ? "bg-indigo-600/25 text-indigo-200 border border-indigo-500/40 font-semibold"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        Own theme palette
                      </button>
                    </div>
                  )}
                </div>

                {canvasHasColors && canvasTokens && (
                  <div
                    className={`p-3 rounded-lg bg-zinc-950/80 border space-y-2 ${
                      isPaletteSynced
                        ? "border-emerald-500/30"
                        : "border-indigo-500/30"
                    }`}
                  >
                    <div className="text-[11px] text-zinc-300 leading-snug">
                      {isPaletteSynced ? (
                        <>
                          Using{" "}
                          <span className="font-semibold text-emerald-300">
                            {canvasTokens.colors.length} canvas color variable
                            {canvasTokens.colors.length === 1 ? "" : "s"}
                          </span>
                          {activeFontLabel && (
                            <>
                              {" "}
                              and font{" "}
                              <code className="text-indigo-300 font-mono">
                                {activeFontLabel}
                              </code>
                            </>
                          )}
                          {textClassesCount > 0 && (
                            <>
                              {" "}
                              +{" "}
                              <span className="font-semibold text-indigo-300">
                                {textClassesCount} text class
                                {textClassesCount === 1 ? "" : "es"}
                              </span>
                            </>
                          )}
                          . Selecting a theme below still updates corners,
                          borders, shadows &amp; glass effects.
                        </>
                      ) : (
                        <>
                          Using{" "}
                          <span className="font-semibold text-indigo-300">
                            isolated theme colors &amp; styling
                          </span>{" "}
                          from the card selected below (existing canvas{" "}
                          <code className="font-mono text-zinc-200">:root</code>{" "}
                          variables will remain untouched).
                        </>
                      )}
                    </div>

                    {isPaletteSynced && (
                      <div className="flex flex-wrap gap-1.5">
                        {canvasTokens.colors.slice(0, 12).map((c) => (
                          <span
                            key={c.name}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-300"
                            title={`${c.name}: ${c.value}`}
                          >
                            <span
                              className="size-2.5 rounded-full border border-white/15 shrink-0"
                              style={{ background: c.value }}
                            />
                            <span>{c.name}</span>
                          </span>
                        ))}
                        {canvasTokens.colors.length > 12 && (
                          <span className="text-[10px] text-zinc-500 self-center">
                            +{canvasTokens.colors.length - 12} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                  {/* Left column: Light themes */}
                  <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      <span>☀️ Light Themes</span>
                      <span>{lightThemes.length}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {lightThemes.map(renderThemeCard)}
                    </div>
                  </div>

                  {/* Right column: Dark themes */}
                  <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      <span>🌙 Dark Themes</span>
                      <span>{darkThemes.length}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {darkThemes.map(renderThemeCard)}
                    </div>
                  </div>
                </div>

                {autoTheme && <div>{renderThemeCard(autoTheme)}</div>}
              </div>

              {/* Options */}
              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={clearCanvasFirst}
                    onChange={(e) => setClearCanvasFirst(e.target.checked)}
                    disabled={loading}
                    className="rounded bg-zinc-950 border-zinc-700 text-indigo-600 focus:ring-indigo-500 size-4"
                  />
                  <span className="text-xs text-zinc-300">
                    Clear canvas before inserting (otherwise append / insert at
                    marker)
                  </span>
                </label>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-red-950/50 border border-red-500/50 rounded-lg text-xs text-red-300 flex items-center gap-2">
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-950/80 flex items-center justify-between">
              <div className="text-xs text-zinc-400">
                {loading ? (
                  <span className="flex items-center gap-2 text-indigo-400 animate-pulse font-mono">
                    <span className="size-2 rounded-full bg-indigo-400 animate-ping" />
                    {stepText}
                  </span>
                ) : (
                  <span>
                    {sectionType === "header"
                      ? "Assembles a Header from public/json templates"
                      : sectionType === "footer"
                        ? "Assembles a Footer from public/json templates"
                        : "Appends a clean section to your canvas"}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleGenerate()}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-1 h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Building...
                    </>
                  ) : (
                    <>
                      <span>⚡</span>
                      <span>
                        {sectionType === "header"
                          ? "Generate Header"
                          : sectionType === "footer"
                            ? "Generate Footer"
                            : "Generate Section"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
