"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import ButtonClose from "@/components/ButtonClose";
import {
  PRESET_CHIPS,
  SECTION_TYPE_OPTIONS,
  THEME_OPTIONS,
} from "./aiSiteBuilderPresets";
import { useModalAiSiteBuilder } from "./useModalAiSiteBuilder";

interface ModalAiSiteBuilderProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export default function ModalAiSiteBuilder({
  isOpen,
  setIsOpen,
}: ModalAiSiteBuilderProps) {
  const {
    prompt,
    setPrompt,
    sectionType,
    setSectionType,
    selectedTheme,
    setSelectedTheme,
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    error,
    canvasTokens,
    handleGenerate,
  } = useModalAiSiteBuilder(isOpen, setIsOpen);

  const hasCanvasColors =
    !clearCanvasFirst && (canvasTokens?.colors.length ?? 0) > 0;
  const textClassesCount = !clearCanvasFirst
    ? (canvasTokens?.textClasses?.length ?? 0)
    : 0;
  const activeFontLabel =
    canvasTokens?.fontVars[0]?.name ||
    canvasTokens?.defaultFont ||
    canvasTokens?.fontFamilies?.[0];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-2xl bg-zinc-900 border border-zinc-700/80 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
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
                    Describe any section or block — choose a type and palette to
                    insert it onto your canvas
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
                      disabled={loading}
                      onClick={() => {
                        setPrompt(chip.prompt);
                        setSectionType(chip.sectionType);
                      }}
                      className="px-2.5 py-1 text-xs rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {chip.label}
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

              {/* Prompt Textarea */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex justify-between">
                  <span>Section description (prompt):</span>
                  <span className="text-zinc-500 text-[11px]">
                    Be specific about content & layout
                  </span>
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={loading}
                  rows={4}
                  placeholder="For example: Pricing section with 3 plans (Basic, Pro, Team), monthly prices, 4 bullet points each, and an accent CTA button..."
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-700/80 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-none transition-all disabled:opacity-50"
                />
                <p className="text-[11px] text-zinc-500">
                  Generated via Google Gemini API as clean ULON HtmlNode JSON.
                  Do not include personal data in the prompt.
                </p>
              </div>

              {/* Theme Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-300">
                    Select style & color palette:
                  </label>
                  {hasCanvasColors && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Synced with canvas tokens
                    </span>
                  )}
                </div>

                {hasCanvasColors && canvasTokens && (
                  <div className="p-3 rounded-lg bg-zinc-950/80 border border-emerald-500/30 space-y-2">
                    <div className="text-[11px] text-zinc-300 leading-snug">
                      Canvas already has{" "}
                      <span className="font-semibold text-emerald-300">
                        {canvasTokens.colors.length} color variable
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
                      . The new section will automatically map to these exact
                      variables.
                    </div>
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
                  </div>
                )}

                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 transition-opacity ${
                    hasCanvasColors ? "opacity-45 pointer-events-none" : ""
                  }`}
                >
                  {THEME_OPTIONS.map((theme) => {
                    const isSelected = selectedTheme === theme.id;
                    const { preview } = theme;
                    return (
                      <div
                        key={theme.id}
                        onClick={() =>
                          !loading && !hasCanvasColors && setSelectedTheme(theme.id)
                        }
                        style={{
                          background: preview.bg,
                          borderColor: isSelected
                            ? preview.accent
                            : preview.borderColor,
                          boxShadow: isSelected
                            ? `0 0 0 1px ${preview.accent}, 0 8px 20px -6px ${preview.accent}55`
                            : undefined,
                        }}
                        className={`p-3 rounded-lg border transition-all ${
                          loading
                            ? "opacity-50 cursor-not-allowed"
                            : "cursor-pointer hover:-translate-y-0.5"
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center justify-between gap-2">
                          <span style={{ color: preview.titleColor }}>
                            {theme.name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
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
                          className="text-[11px] mt-1 leading-snug"
                          style={{ color: preview.textColor }}
                        >
                          {theme.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>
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
                  <span>Appends a clean section to your canvas</span>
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
                      <span>Generate Section</span>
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
