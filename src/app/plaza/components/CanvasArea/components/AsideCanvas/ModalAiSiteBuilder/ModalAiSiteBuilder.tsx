"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import ButtonClose from "@/components/ButtonClose";
import {
  PRESET_CHIPS,
  SECTION_LAYOUT_OPTIONS,
  SECTION_TYPE_OPTIONS,
} from "./aiSiteBuilderPresets";
import { HeaderBuilderControls } from "./HeaderBuilderControls";
import { FooterBuilderControls } from "./FooterBuilderControls";
import { useModalAiSiteBuilder } from "./useModalAiSiteBuilder";

interface ModalAiSiteBuilderProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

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
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    error,
    handleGenerate,
  } = useModalAiSiteBuilder(isOpen, setIsOpen);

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
                    Describe any section or block — choose a type and layout to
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
                  Assembled from public/json templates using --site-* tokens
                  (theme can be switched on the canvas via ThemeMapping).
                </p>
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
                        : "Assembles a section from public/json templates"}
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
