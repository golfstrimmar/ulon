"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ButtonClose from "@/components/ButtonClose";
import Spinner from "@/components/Spinner";
import {
  DEFAULT_THEME_MAPPING,
  THEME_MAPPING_PRESETS,
  normalizeThemeMapping,
  type ThemeMapping,
  type ThemeMappingColors,
  type ThemeMappingShape,
  type ThemeMappingTypography,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping/store/useThemeMappingStore";
import { listThemesAction } from "@/actions/presets.actions";
import type { ThemeConfig } from "@/features/preset-saver/types";
import {
  deleteCustomTheme,
  listCustomThemes,
  saveCustomTheme,
} from "@/store/themeMappingStorage";
import { getGlobalScss } from "@/store/htmlStorage";
import {
  extractRootBlock,
  parseTokensFromRootText,
} from "@/app/plaza/components/CanvasArea/components/ModalTokens/tokensModel";
import {
  COLOR_FIELDS,
  COLOR_FIELD_GROUPS,
  FONT_FAMILY_OPTIONS,
  FONT_MONO_OPTIONS,
  FONT_SIZE_OPTIONS,
  LINE_HEIGHT_OPTIONS,
  SHAPE_FIELDS,
  SHAPE_QUICK_PRESETS,
  TYPOGRAPHY_FIELDS,
  createDefaultThemeDraft,
  extractHexFallback,
  generatePaletteFromSeeds,
  themeMappingToDraft,
  type ThemeDraft,
  type TypographyFieldKind,
  type TypographyOption,
} from "./themeGeneratorModel";

interface ModalThemeGeneratorProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

type EditorTab = "colors" | "typography" | "shape";

const BUILTIN_IDS = new Set([
  DEFAULT_THEME_MAPPING.id,
  ...THEME_MAPPING_PRESETS.map((p) => p.id),
]);

function slugifyThemeName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `custom-theme-${Date.now().toString(36)}`;
}

export default function ModalThemeGenerator({
  isOpen,
  setIsOpen,
}: ModalThemeGeneratorProps) {
  const activeMapping = useThemeMappingStore((s) => s.mapping);
  const initThemeMapping = useThemeMappingStore((s) => s.init);
  const applyPreset = useThemeMappingStore((s) => s.applyPreset);
  const resetActiveTheme = useThemeMappingStore((s) => s.reset);

  const [draft, setDraft] = useState<ThemeDraft>(() =>
    createDefaultThemeDraft(),
  );
  const [history, setHistory] = useState<ThemeDraft[]>([]);
  const [redoStack, setRedoStack] = useState<ThemeDraft[]>([]);

  const [activeTab, setActiveTab] = useState<EditorTab>("colors");
  const [builtinThemes, setBuiltinThemes] = useState<ThemeConfig[]>([]);
  const [customThemes, setCustomThemes] = useState<ThemeMapping[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("");
  const [rootFontVars, setRootFontVars] = useState<TypographyOption[]>([]);
  const [rootSizeVars, setRootSizeVars] = useState<TypographyOption[]>([]);
  const [rootLineHeightVars, setRootLineHeightVars] = useState<
    TypographyOption[]
  >([]);

  // Seed colors for quick palette generation
  const [seedBg, setSeedBg] = useState<string>("#f8fafc");
  const [seedPrimary, setSeedPrimary] = useState<string>("#2563eb");
  const [seedAccent, setSeedAccent] = useState<string>("#0ea5e9");

  // Save-as-new-theme prompt modal state
  const [isNamePromptOpen, setIsNamePromptOpen] = useState<boolean>(false);
  const [newThemeName, setNewThemeName] = useState<string>("");
  const [nameError, setNameError] = useState<string | null>(null);

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [isSavingDb, setIsSavingDb] = useState<boolean>(false);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const syncSeedsFromDraft = useCallback((d: ThemeDraft) => {
    setSeedBg(extractHexFallback(d.colors.bg, "#f8fafc"));
    setSeedPrimary(extractHexFallback(d.colors.primary, "#2563eb"));
    setSeedAccent(extractHexFallback(d.colors.accent, "#0ea5e9"));
  }, []);

  const refreshCustomThemes = useCallback(async () => {
    try {
      const list = await listCustomThemes();
      setCustomThemes(list);
    } catch {
      setCustomThemes([]);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setStatusMsg(null);
    setIsNamePromptOpen(false);
    setNameError(null);

    void initThemeMapping().then((loaded) => {
      const initial = themeMappingToDraft(loaded || DEFAULT_THEME_MAPPING);
      setDraft(initial);
      setHistory([]);
      setRedoStack([]);
      syncSeedsFromDraft(initial);
      setSelectedPresetId(initial.id);
    });

    void listThemesAction().then((themes) => {
      setBuiltinThemes(themes);
    });

    void refreshCustomThemes();

    void getGlobalScss()
      .then((scss) => {
        const root = extractRootBlock(scss || "");
        if (!root) return;
        const parsed = parseTokensFromRootText(root.rootText);
        const fonts: TypographyOption[] = [];
        const sizes: TypographyOption[] = [];
        const lineHeights: TypographyOption[] = [];

        for (const t of parsed) {
          const opt: TypographyOption = {
            label: `${t.name} (${t.value})`,
            value: `var(${t.name}, ${t.value})`,
          };
          if (t.name.startsWith("--font-size") || t.name.includes("size")) {
            sizes.push(opt);
          } else if (t.name.includes("line-height")) {
            lineHeights.push(opt);
          } else if (t.name.startsWith("--font")) {
            fonts.push(opt);
          }
        }
        setRootFontVars(fonts);
        setRootSizeVars(sizes);
        setRootLineHeightVars(lineHeights);
      })
      .catch(() => {});
  }, [isOpen, initThemeMapping, syncSeedsFromDraft, refreshCustomThemes]);

  const commitDraft = useCallback((updater: (prev: ThemeDraft) => ThemeDraft) => {
    setDraft((prev) => {
      const next = updater(prev);
      setHistory((h) => [...h.slice(-29), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [draft, ...r]);
    setDraft(prev);
    syncSeedsFromDraft(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const [next, ...rest] = redoStack;
    setRedoStack(rest);
    setHistory((h) => [...h, draft]);
    setDraft(next);
    syncSeedsFromDraft(next);
  };

  const handleLoadPreset = (value: string) => {
    setSelectedPresetId(value);
    setStatusMsg(null);

    if (value === "__default__") {
      const def = createDefaultThemeDraft();
      commitDraft(() => def);
      syncSeedsFromDraft(def);
      return;
    }

    if (value.startsWith("custom:")) {
      const id = value.slice("custom:".length);
      const foundCustom = customThemes.find((t) => t.id === id);
      if (!foundCustom) return;
      const nextDraft = themeMappingToDraft(foundCustom);
      commitDraft(() => nextDraft);
      syncSeedsFromDraft(nextDraft);
      return;
    }

    const foundBuiltin = builtinThemes.find((t) => t.id === value);
    if (!foundBuiltin) return;

    const normalized = normalizeThemeMapping({
      id: foundBuiltin.id || value,
      name: foundBuiltin.name || value,
      colors: foundBuiltin.colors as Partial<ThemeMappingColors> | undefined,
      typography: foundBuiltin.typography as
        | Partial<ThemeMappingTypography>
        | undefined,
      shape: foundBuiltin.shape as Partial<ThemeMappingShape> | undefined,
    });
    const nextDraft = themeMappingToDraft(normalized);
    commitDraft(() => nextDraft);
    syncSeedsFromDraft(nextDraft);
  };

  const handleResetDefault = () => {
    const def = createDefaultThemeDraft();
    commitDraft(() => def);
    syncSeedsFromDraft(def);
    setSelectedPresetId("__default__");
    setStatusMsg(null);
  };

  const handleGeneratePalette = () => {
    const generated = generatePaletteFromSeeds({
      bg: seedBg,
      primary: seedPrimary,
      accent: seedAccent,
    });
    commitDraft((prev) => ({
      ...prev,
      colors: generated,
    }));
    setStatusMsg({
      type: "success",
      text: "Generated 17 theme colors from seed palette.",
    });
  };

  const handleColorChange = (key: keyof ThemeMappingColors, value: string) => {
    commitDraft((prev) => ({
      ...prev,
      colors: { ...prev.colors, [key]: value },
    }));
  };

  const handleTypographyChange = (
    key: keyof ThemeMappingTypography,
    value: string,
  ) => {
    commitDraft((prev) => ({
      ...prev,
      typography: { ...prev.typography, [key]: value },
    }));
  };

  const handleShapeChange = (key: keyof ThemeMappingShape, value: string) => {
    commitDraft((prev) => ({
      ...prev,
      shape: { ...prev.shape, [key]: value },
    }));
  };

  const handleApplyPreviewOnly = async () => {
    setIsApplying(true);
    setStatusMsg(null);
    try {
      await applyPreset({
        id: draft.id.trim() || "custom-theme",
        name: draft.name.trim() || "Custom Theme",
        colors: draft.colors,
        typography: draft.typography,
        shape: draft.shape,
      });
      setStatusMsg({
        type: "success",
        text: `Applied to preview (--site-*). Click "Save as New Theme" to store it in local DB.`,
      });
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to apply theme",
      });
    } finally {
      setIsApplying(false);
    }
  };

  const handleOpenSavePrompt = () => {
    setNameError(null);
    const isBuiltin =
      BUILTIN_IDS.has(draft.id) ||
      builtinThemes.some((b) => b.id === draft.id);
    setNewThemeName(isBuiltin ? "" : draft.name);
    setIsNamePromptOpen(true);
  };

  const handleConfirmSaveNewTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newThemeName.trim();
    if (!trimmedName) {
      setNameError("Please enter a theme name.");
      return;
    }

    const baseSlug = slugifyThemeName(trimmedName);
    if (
      BUILTIN_IDS.has(baseSlug) ||
      builtinThemes.some((b) => b.id === baseSlug)
    ) {
      setNameError(
        `ID "${baseSlug}" is reserved by a built-in theme. Please choose another name.`,
      );
      return;
    }

    // Ensure unique ID if another custom theme has the same slug
    let finalId = baseSlug;
    if (customThemes.some((t) => t.id === finalId)) {
      let counter = 2;
      while (customThemes.some((t) => t.id === `${baseSlug}-${counter}`)) {
        counter += 1;
      }
      finalId = `${baseSlug}-${counter}`;
    }

    setIsSavingDb(true);
    setNameError(null);
    setStatusMsg(null);
    try {
      const saved = await saveCustomTheme({
        id: finalId,
        name: trimmedName,
        colors: draft.colors,
        typography: draft.typography,
        shape: draft.shape,
      });

      await applyPreset(saved);
      await refreshCustomThemes();

      const nextDraft = themeMappingToDraft(saved);
      setDraft(nextDraft);
      setSelectedPresetId(`custom:${saved.id}`);
      setIsNamePromptOpen(false);
      setStatusMsg({
        type: "success",
        text: `Theme "${saved.name}" (${saved.id}) saved to local IndexedDB and activated.`,
      });
    } catch (err) {
      setNameError(
        err instanceof Error ? err.message : "Failed to save theme to local DB",
      );
    } finally {
      setIsSavingDb(false);
    }
  };

  const handleDeleteSelectedCustom = async () => {
    if (!selectedPresetId.startsWith("custom:")) return;
    const id = selectedPresetId.slice("custom:".length);
    await deleteCustomTheme(id);
    if (activeMapping.id === id) {
      await resetActiveTheme();
    }
    await refreshCustomThemes();
    handleResetDefault();
    setStatusMsg({
      type: "success",
      text: `Deleted local theme "${id}" from database.`,
    });
  };

  const jsonPreview = useMemo(
    () =>
      JSON.stringify(
        {
          id: draft.id.trim() || "custom-theme",
          name: draft.name.trim() || "Custom Theme",
          colors: draft.colors,
          typography: draft.typography,
          shape: draft.shape,
        },
        null,
        2,
      ),
    [draft],
  );

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonPreview);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const isSelectedCustom = selectedPresetId.startsWith("custom:");

  return (
    <AnimatePresence initial={false} mode="wait">
      {isOpen && (
        <motion.section
          key="modal-theme-generator"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed inset-0 w-screen h-screen z-[1000] bg-zinc-950/95 backdrop-blur-md flex flex-col p-4 select-none"
        >
          {/* ══ Header ══ */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800 mb-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-mono font-bold text-zinc-200 flex items-center gap-2">
                <span className="text-teal-400">🎨</span>
                <span>Theme Generator</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-950/70 border border-teal-700/60 text-teal-300 font-mono">
                  active: {activeMapping.name}
                </span>
              </span>

              {/* Preset Loader */}
              <div className="flex items-center gap-1.5 pl-2 border-l border-zinc-800">
                <span className="text-[11px] font-mono text-zinc-400">
                  Base:
                </span>
                <select
                  value={selectedPresetId}
                  onChange={(e) => handleLoadPreset(e.target.value)}
                  className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs font-mono text-zinc-200 focus:outline-none focus:border-teal-500 cursor-pointer max-w-[220px]"
                >
                  <option value="__default__">
                    Base Design System (Default)
                  </option>
                  {customThemes.length > 0 && (
                    <optgroup label="💾 Local Custom Themes (IndexedDB)">
                      {customThemes.map((t) => (
                        <option key={`custom:${t.id}`} value={`custom:${t.id}`}>
                          ★ {t.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="📦 Built-in Templates (Read-only)">
                    {builtinThemes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name || t.id}
                      </option>
                    ))}
                  </optgroup>
                </select>

                {isSelectedCustom && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteSelectedCustom()}
                    title="Delete selected theme from local DB"
                    className="w-6 h-6 rounded bg-zinc-900 hover:bg-rose-600 border border-zinc-700 hover:border-rose-500 text-xs font-bold text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Undo / Redo / Reset */}
              <div className="flex items-center gap-1 pl-2 border-l border-zinc-800">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs font-mono text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  ↶ Undo
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs font-mono text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  ↷ Redo
                </button>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs font-mono text-zinc-300 hover:bg-zinc-800 transition cursor-pointer"
                >
                  ↺ Defaults
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleApplyPreviewOnly()}
                disabled={isApplying}
                className="px-3 py-1.5 rounded text-xs font-mono font-semibold bg-indigo-600 hover:bg-indigo-500 border border-indigo-400 text-white transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {isApplying ? <Spinner size={14} /> : "Apply Preview"}
              </button>

              <button
                type="button"
                onClick={handleOpenSavePrompt}
                className="px-3 py-1.5 rounded text-xs font-mono font-semibold bg-teal-600 hover:bg-teal-500 border border-teal-400 text-white transition cursor-pointer flex items-center gap-1.5"
              >
                + Save as New Theme
              </button>

              <ButtonClose setClose={setIsOpen} />
            </div>
          </div>

          {statusMsg && (
            <div
              className={`mb-3 px-3 py-1.5 rounded-lg border text-xs font-mono shrink-0 ${
                statusMsg.type === "success"
                  ? "bg-emerald-950/60 border-emerald-700/70 text-emerald-300"
                  : "bg-rose-950/60 border-rose-700/70 text-rose-300"
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {/* ══ Main 2-column body ══ */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Generator & Variables (7 cols) */}
            <div className="lg:col-span-7 flex flex-col min-h-0 bg-zinc-900/50 border border-zinc-800 rounded-xl p-3 gap-3">
              {/* Quick Seed Palette Generator */}
              <div className="p-2.5 rounded-lg bg-zinc-950/80 border border-zinc-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-mono font-bold text-teal-300">
                    ⚡ Palette Generator:
                  </span>
                  <label className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-300 cursor-pointer">
                    <input
                      type="color"
                      value={seedBg}
                      onChange={(e) => setSeedBg(e.target.value)}
                      className="w-6 h-6 rounded border border-zinc-700 bg-transparent cursor-pointer"
                    />
                    <span>bg</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-300 cursor-pointer">
                    <input
                      type="color"
                      value={seedPrimary}
                      onChange={(e) => setSeedPrimary(e.target.value)}
                      className="w-6 h-6 rounded border border-zinc-700 bg-transparent cursor-pointer"
                    />
                    <span>primary</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-300 cursor-pointer">
                    <input
                      type="color"
                      value={seedAccent}
                      onChange={(e) => setSeedAccent(e.target.value)}
                      className="w-6 h-6 rounded border border-zinc-700 bg-transparent cursor-pointer"
                    />
                    <span>accent</span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleGeneratePalette}
                  className="px-2.5 py-1 rounded-md bg-teal-600/20 hover:bg-teal-600/35 border border-teal-500/60 text-[11px] font-mono font-semibold text-teal-200 transition cursor-pointer"
                >
                  Generate 17 Colors
                </button>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2 shrink-0">
                {(
                  [
                    { id: "colors", label: "Colors (17)" },
                    { id: "typography", label: "Typography (11)" },
                    { id: "shape", label: "Shape (4)" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono transition cursor-pointer border ${
                      activeTab === tab.id
                        ? "bg-teal-950/70 text-teal-200 border-teal-500/60"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Scrollable Fields */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 space-y-4">
                {activeTab === "colors" &&
                  COLOR_FIELD_GROUPS.map((group) => (
                    <div key={group.id} className="space-y-2">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-bold">
                        {group.title}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {COLOR_FIELDS.filter((f) => f.group === group.id).map(
                          (field) => {
                            const val = draft.colors[field.key];
                            const hexVal = extractHexFallback(val, "#3b82f6");
                            return (
                              <div
                                key={field.key}
                                className="flex items-center gap-2 p-2 rounded-lg bg-zinc-950/80 border border-zinc-800 hover:border-zinc-700 transition"
                              >
                                <label className="relative w-7 h-7 rounded-md border border-zinc-700 overflow-hidden shrink-0 cursor-pointer">
                                  <span
                                    className="absolute inset-0"
                                    style={{ background: val }}
                                  />
                                  <input
                                    type="color"
                                    value={hexVal}
                                    onChange={(e) =>
                                      handleColorChange(
                                        field.key,
                                        e.target.value,
                                      )
                                    }
                                    className="opacity-0 w-0 h-0 absolute"
                                  />
                                </label>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-mono font-semibold text-teal-300 truncate">
                                      {field.label}
                                    </span>
                                    <span className="text-[9px] font-sans text-zinc-500 truncate">
                                      {field.hint}
                                    </span>
                                  </div>
                                  <input
                                    type="text"
                                    value={val}
                                    onChange={(e) =>
                                      handleColorChange(
                                        field.key,
                                        e.target.value,
                                      )
                                    }
                                    className="mt-1 w-full bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5 text-[11px] font-mono text-zinc-200 focus:outline-none focus:border-teal-500"
                                  />
                                </div>
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  ))}

                {activeTab === "typography" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {TYPOGRAPHY_FIELDS.map((field) => {
                      const val = draft.typography[field.key];
                      const getOptions = (
                        kind: TypographyFieldKind,
                      ): TypographyOption[] => {
                        if (kind === "font") {
                          return [...FONT_FAMILY_OPTIONS, ...rootFontVars];
                        }
                        if (kind === "mono") {
                          return [...FONT_MONO_OPTIONS, ...rootFontVars];
                        }
                        if (kind === "size") {
                          return [...FONT_SIZE_OPTIONS, ...rootSizeVars];
                        }
                        return [...LINE_HEIGHT_OPTIONS, ...rootLineHeightVars];
                      };
                      const options = getOptions(field.kind);
                      const isPresetMatch = options.some(
                        (o) => o.value === val,
                      );

                      return (
                        <div
                          key={field.key}
                          className="p-2.5 rounded-lg bg-zinc-950/80 border border-zinc-800 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono font-semibold text-indigo-300">
                              {field.label}
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              {field.hint}
                            </span>
                          </div>
                          <select
                            value={isPresetMatch ? val : "__custom__"}
                            onChange={(e) => {
                              if (e.target.value !== "__custom__") {
                                handleTypographyChange(
                                  field.key,
                                  e.target.value,
                                );
                              }
                            }}
                            className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-[11px] font-mono text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
                          >
                            {!isPresetMatch && (
                              <option value="__custom__">
                                Custom value ({val})
                              </option>
                            )}
                            {options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={val}
                            onChange={(e) =>
                              handleTypographyChange(field.key, e.target.value)
                            }
                            className="bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs font-mono text-zinc-100 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeTab === "shape" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-mono uppercase text-zinc-400 mr-1">
                        Presets:
                      </span>
                      {SHAPE_QUICK_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            commitDraft((prev) => ({
                              ...prev,
                              shape: { ...preset.shape },
                            }))
                          }
                          className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-700 hover:border-teal-500 text-[11px] font-mono text-zinc-200 cursor-pointer transition"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {SHAPE_FIELDS.map((field) => (
                        <div
                          key={field.key}
                          className="p-2.5 rounded-lg bg-zinc-950/80 border border-zinc-800 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono font-semibold text-amber-300">
                              {field.label}
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              {field.hint}
                            </span>
                          </div>
                          <input
                            type="text"
                            value={draft.shape[field.key]}
                            onChange={(e) =>
                              handleShapeChange(field.key, e.target.value)
                            }
                            className="bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs font-mono text-zinc-100 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Live UI Preview & JSON Output (5 cols) */}
            <div className="lg:col-span-5 flex flex-col min-h-0 gap-3">
              {/* Live Preview Card */}
              <div
                className="flex-[1.2] min-h-0 overflow-y-auto custom-scrollbar p-4 rounded-xl border border-zinc-800 transition-all space-y-3"
                style={{
                  background: draft.colors.bg,
                  color: draft.colors.text,
                  fontFamily: draft.typography.fontBody,
                  fontSize: draft.typography.sizeBody,
                  lineHeight: draft.typography.lineHeightBody,
                }}
              >
                {/* Header bar */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5"
                    style={{
                      background: draft.colors.surfaceAlt,
                      color: draft.colors.accent,
                      borderRadius: draft.shape.radiusBtn,
                      border: `${draft.shape.borderWidth} solid ${draft.colors.border}`,
                    }}
                  >
                    Live Preview (bg + surfaceAlt)
                  </span>
                  <span
                    style={{
                      color: draft.colors.textMuted,
                      fontSize: draft.typography.sizeSm,
                    }}
                  >
                    {draft.name || draft.id}
                  </span>
                </div>

                {/* Main Surface Card: Typography Scale */}
                <div
                  className="p-4 space-y-2.5"
                  style={{
                    background: draft.colors.surface,
                    borderRadius: draft.shape.radius,
                    border: `${draft.shape.borderWidth} solid ${draft.colors.border}`,
                    boxShadow: draft.shape.shadow,
                  }}
                >
                  <div
                    className="font-bold truncate"
                    style={{
                      fontFamily: draft.typography.fontDisplay,
                      fontSize: draft.typography.sizeDisplay,
                      lineHeight: draft.typography.lineHeightHeading,
                    }}
                  >
                    Display
                  </div>
                  <h1
                    className="font-bold"
                    style={{
                      fontFamily: draft.typography.fontDisplay,
                      fontSize: draft.typography.sizeH1,
                      lineHeight: draft.typography.lineHeightHeading,
                    }}
                  >
                    Title H1
                  </h1>
                  <h2
                    className="font-bold"
                    style={{
                      fontFamily: draft.typography.fontDisplay,
                      fontSize: draft.typography.sizeH2,
                      lineHeight: draft.typography.lineHeightHeading,
                    }}
                  >
                    Title H2
                  </h2>
                  <h3
                    className="font-semibold"
                    style={{
                      fontFamily: draft.typography.fontDisplay,
                      fontSize: draft.typography.sizeH3,
                      lineHeight: draft.typography.lineHeightHeading,
                    }}
                  >
                    Title H3
                  </h3>

                  <p
                    style={{
                      fontFamily: draft.typography.fontBody,
                      fontSize: draft.typography.sizeBody,
                      lineHeight: draft.typography.lineHeightBody,
                      color: draft.colors.text,
                    }}
                  >
                    Body text — primary paragraph copy to verify readability,
                    text color, and body line-height.
                  </p>

                  <p
                    style={{
                      fontFamily: draft.typography.fontBody,
                      fontSize: draft.typography.sizeSm,
                      lineHeight: draft.typography.lineHeightBody,
                      color: draft.colors.textMuted,
                    }}
                  >
                    Small / Muted text (sizeSm + textMuted) — captions and
                    secondary descriptions.
                  </p>

                  <div
                    className="px-2.5 py-1.5"
                    style={{
                      fontFamily: draft.typography.fontMono,
                      fontSize: draft.typography.sizeSm,
                      background: draft.colors.surfaceAlt,
                      borderRadius: draft.shape.radiusBtn,
                      border: `${draft.shape.borderWidth} solid ${draft.colors.border}`,
                    }}
                  >
                    Mono font: --site-font-mono (surfaceAlt + border)
                  </div>
                </div>

                {/* Buttons, Accent & Input */}
                <div
                  className="p-3.5 space-y-2.5"
                  style={{
                    background: draft.colors.surface,
                    borderRadius: draft.shape.radius,
                    border: `${draft.shape.borderWidth} solid ${draft.colors.border}`,
                    boxShadow: draft.shape.shadow,
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="px-3 py-1.5 font-semibold transition"
                      style={{
                        background: draft.colors.primary,
                        color: draft.colors.onPrimary,
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    >
                      Primary
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1.5 font-semibold transition"
                      style={{
                        background: draft.colors.primaryHover,
                        color: draft.colors.onPrimary,
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    >
                      Primary Hover
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1.5 font-semibold transition"
                      style={{
                        background: draft.colors.secondary,
                        color: "#ffffff",
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    >
                      Secondary
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1.5 font-semibold transition"
                      style={{
                        background: draft.colors.secondaryHover,
                        color: "#ffffff",
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    >
                      Secondary Hover
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="px-2.5 py-1 font-semibold"
                      style={{
                        background: draft.colors.accent,
                        color: draft.colors.onPrimary,
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    >
                      Accent
                    </span>
                    <span
                      className="px-2.5 py-1 font-semibold"
                      style={{
                        background: draft.colors.accentHover,
                        color: draft.colors.onPrimary,
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    >
                      Accent Hover
                    </span>
                    <input
                      type="text"
                      readOnly
                      value="Input (border + radiusBtn)"
                      className="flex-1 min-w-[140px] px-2.5 py-1 outline-none"
                      style={{
                        background: draft.colors.bg,
                        color: draft.colors.text,
                        border: `${draft.shape.borderWidth} solid ${draft.colors.border}`,
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    />
                  </div>

                  {/* Status + Overlay */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div
                      className="flex flex-wrap items-center gap-1.5 font-semibold"
                      style={{ fontSize: draft.typography.sizeSm }}
                    >
                      <span
                        className="px-2 py-0.5"
                        style={{
                          background: draft.colors.surfaceAlt,
                          color: draft.colors.success,
                          borderRadius: draft.shape.radiusBtn,
                        }}
                      >
                        ● Success
                      </span>
                      <span
                        className="px-2 py-0.5"
                        style={{
                          background: draft.colors.surfaceAlt,
                          color: draft.colors.warning,
                          borderRadius: draft.shape.radiusBtn,
                        }}
                      >
                        ● Warning
                      </span>
                      <span
                        className="px-2 py-0.5"
                        style={{
                          background: draft.colors.surfaceAlt,
                          color: draft.colors.error,
                          borderRadius: draft.shape.radiusBtn,
                        }}
                      >
                        ● Error
                      </span>
                    </div>

                    <div
                      className="px-2.5 py-1 text-white font-semibold"
                      style={{
                        background: draft.colors.overlay,
                        borderRadius: draft.shape.radiusBtn,
                        fontSize: draft.typography.sizeSm,
                      }}
                    >
                      Overlay
                    </div>
                  </div>
                </div>
              </div>

              {/* JSON Output */}
              <div className="flex-[0.8] min-h-0 flex flex-col bg-zinc-900/50 border border-zinc-800 rounded-xl p-3">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800 mb-2 shrink-0">
                  <span className="text-[11px] font-mono text-zinc-400">
                    Local DB Preview ({customThemes.length} saved)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyJson()}
                    className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-mono text-zinc-200 cursor-pointer transition"
                  >
                    {copiedJson ? "Copied ✓" : "Copy JSON"}
                  </button>
                </div>
                <pre className="flex-1 min-h-0 overflow-auto custom-scrollbar text-[11px] font-mono text-zinc-300 leading-relaxed select-text">
                  {jsonPreview}
                </pre>
              </div>
            </div>
          </div>

          {/* ══ Name Prompt Overlay for Creating New Theme ══ */}
          {isNamePromptOpen && (
            <div className="fixed inset-0 z-[1010] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <form
                onSubmit={(e) => void handleConfirmSaveNewTheme(e)}
                className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl p-5 shadow-2xl space-y-4 font-mono"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">
                    Create New Theme in Local DB
                  </h3>
                  <p className="text-[11px] text-zinc-400 font-sans">
                    Built-in systems cannot be overwritten. Enter a name for
                    your new theme — it will be saved to local IndexedDB and
                    activated immediately.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                    Theme Name
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={newThemeName}
                    onChange={(e) => setNewThemeName(e.target.value)}
                    placeholder="e.g. My Brand Dark"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-teal-500"
                  />
                  {newThemeName.trim() && (
                    <div className="text-[10px] text-zinc-500">
                      ID: {slugifyThemeName(newThemeName)}
                    </div>
                  )}
                </div>

                {nameError && (
                  <div className="px-2.5 py-1.5 rounded bg-rose-950/60 border border-rose-700/70 text-[11px] text-rose-300">
                    {nameError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsNamePromptOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-300 cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingDb}
                    className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 border border-teal-400 text-xs font-semibold text-white cursor-pointer transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isSavingDb ? <Spinner size={14} /> : "Save & Apply"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
