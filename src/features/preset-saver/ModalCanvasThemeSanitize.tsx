"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { HtmlNode } from "@/types/HtmlNode";
import { getGlobalScss, saveGlobalScss } from "@/store/htmlStorage";
import { getColorVariables } from "@/store/figmaColorStorage";
import { styleHistory } from "@/lib/styleHistory";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping";
import {
  applyCanvasSanitizePlan,
  buildCanvasSanitizePlan,
  prepareCanvasSanitizeContext,
} from "./canvasThemeSanitizer";
import { SITE_TOKEN_OPTIONS } from "./themeMapper";
import type { MappingOverrideEntry, ThemeConfig } from "./types";

interface ModalCanvasThemeSanitizeProps {
  isOpen: boolean;
  onClose: () => void;
  /** Узлы из текущего выделения (или вся сцена, если ничего не выделено) */
  selectedNodes: HtmlNode[];
  /** Вся сцена канваса (currentJson) */
  allCanvasNodes: HtmlNode[];
  selectionLabel?: string;
}

const slugPrefix = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function ModalCanvasThemeSanitize({
  isOpen,
  onClose,
  selectedNodes,
  allCanvasNodes,
  selectionLabel,
}: ModalCanvasThemeSanitizeProps) {
  const activeMapping = useThemeMappingStore((s) => s.mapping);
  const initThemeMapping = useThemeMappingStore((s) => s.init);

  const [mounted, setMounted] = useState(false);
  const [scopeMode, setScopeMode] = useState<"selection" | "all">("selection");
  const [generateLocalVars, setGenerateLocalVars] = useState<boolean>(true);
  const [varPrefix, setVarPrefix] = useState<string>("");
  const [overrides, setOverrides] = useState<
    Record<string, MappingOverrideEntry>
  >({});

  const [globalScss, setGlobalScss] = useState<string>("");
  const [colorVars, setColorVars] = useState<string[]>([]);
  const [applying, setApplying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasSeparateSelection =
    selectedNodes.length > 0 && selectedNodes !== allCanvasNodes;

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setOverrides({});
    setScopeMode(hasSeparateSelection ? "selection" : "all");

    Promise.all([
      getGlobalScss().catch(() => ""),
      getColorVariables().catch(() => []),
      initThemeMapping(),
    ])
      .then(([scss, colors]) => {
        const normColors = Array.isArray(colors)
          ? colors
          : Array.isArray((colors as any)?.variables)
            ? (colors as any).variables
            : [];
        setGlobalScss(scss || "");
        setColorVars(normColors);
      })
      .catch(() => setError("Не удалось загрузить текущие стили канваса"));
  }, [isOpen, hasSeparateSelection, initThemeMapping]);

  const targetNodes = useMemo(
    () =>
      scopeMode === "selection" && hasSeparateSelection
        ? selectedNodes
        : allCanvasNodes,
    [scopeMode, hasSeparateSelection, selectedNodes, allCanvasNodes],
  );

  const effectiveTheme = useMemo<ThemeConfig | null>(() => {
    if (!activeMapping) return null;
    return {
      id: activeMapping.id,
      name: activeMapping.name,
      colors: { ...activeMapping.colors },
      typography: { ...activeMapping.typography },
      shape: { ...activeMapping.shape },
    };
  }, [activeMapping]);

  const sanitizeCtx = useMemo(() => {
    if (!isOpen || targetNodes.length === 0) return null;
    return prepareCanvasSanitizeContext(targetNodes, globalScss, colorVars);
  }, [isOpen, targetNodes, globalScss, colorVars]);

  useEffect(() => {
    if (sanitizeCtx) {
      setVarPrefix(sanitizeCtx.defaultPrefix);
    }
  }, [sanitizeCtx]);

  const cleanPrefix =
    slugPrefix(varPrefix) || sanitizeCtx?.defaultPrefix || "block";

  const mappingPlan = useMemo(() => {
    if (!sanitizeCtx) return [];
    return buildCanvasSanitizePlan(sanitizeCtx, effectiveTheme, {
      prefix: cleanPrefix,
      generateLocalVars,
    });
  }, [sanitizeCtx, effectiveTheme, cleanPrefix, generateLocalVars]);

  const previewResult = useMemo(() => {
    if (!sanitizeCtx) return null;
    return applyCanvasSanitizePlan({
      ctx: sanitizeCtx,
      plan: mappingPlan,
      overrides,
      theme: effectiveTheme,
      globalScss,
      currentTree: allCanvasNodes,
      prefix: cleanPrefix,
      generateLocalVars,
    });
  }, [
    sanitizeCtx,
    mappingPlan,
    overrides,
    effectiveTheme,
    globalScss,
    allCanvasNodes,
    cleanPrefix,
    generateLocalVars,
  ]);

  if (!isOpen || !mounted) return null;

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!previewResult) return;

    setApplying(true);
    setError(null);

    try {
      const store = useCanvasStore.getState();
      const prevScss = globalScss;
      const { nextScss, nextTree, changes } = previewResult;

      if (nextScss !== prevScss) {
        styleHistory.record(nextScss);
        await saveGlobalScss(nextScss);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("plaza-styles-updated", { detail: nextScss }),
          );
        }
      }

      if (nextTree !== allCanvasNodes || nextScss !== prevScss) {
        await store.persist(nextTree, true, {
          scss: nextScss !== prevScss ? prevScss : undefined,
        });
      }

      store.showHud(
        changes.length > 0
          ? `Адаптировано под тему: ${changes.length} стил. свойств`
          : "Стили уже совместимы с темой",
        "success",
      );
      onClose();
    } catch (err: any) {
      setError(err?.message || "Ошибка применения стилей");
    } finally {
      setApplying(false);
    }
  }

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleApply}
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto custom-scrollbar rounded-xl bg-zinc-900 border border-zinc-700/80 p-5 text-zinc-100 shadow-2xl space-y-4 font-mono"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>🎨 Привести стили канваса к теме (--site-*)</span>
              {effectiveTheme && (
                <span className="px-2 py-0.5 rounded bg-teal-950/60 border border-teal-600/50 text-teal-200 text-[10px]">
                  {effectiveTheme.name}
                </span>
              )}
            </h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Преобразует сырые цвета, Figma-токены и размеры прямо в globalScss
              с поддержкой Ctrl+Z
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Область действия + режим переменных */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 space-y-2">
            <span className="block text-[11px] text-zinc-400">
              Область санации:
            </span>
            <div className="flex flex-wrap gap-3 text-xs">
              <label
                className={`flex items-center gap-1.5 cursor-pointer ${
                  !hasSeparateSelection ? "opacity-40 cursor-not-allowed" : ""
                }`}
              >
                <input
                  type="radio"
                  disabled={!hasSeparateSelection}
                  checked={scopeMode === "selection"}
                  onChange={() => {
                    setScopeMode("selection");
                    setOverrides({});
                  }}
                  className="accent-teal-500"
                />
                <span>
                  Выделенное {selectionLabel ? `(${selectionLabel})` : ""}
                </span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={scopeMode === "all"}
                  onChange={() => {
                    setScopeMode("all");
                    setOverrides({});
                  }}
                  className="accent-teal-500"
                />
                <span>Весь канвас ({allCanvasNodes.length})</span>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={generateLocalVars}
                onChange={(e) => {
                  setGenerateLocalVars(e.target.checked);
                  setOverrides({});
                }}
                className="accent-emerald-500"
              />
              <span>
                Выносить локальные переменные (--{cleanPrefix}-*, --btn-*)
              </span>
            </label>

            {generateLocalVars && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-zinc-400">Префикс:</span>
                <input
                  type="text"
                  value={varPrefix}
                  onChange={(e) => {
                    setVarPrefix(e.target.value);
                    setOverrides({});
                  }}
                  placeholder="card"
                  className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-emerald-300 outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>
        </div>

        {/* Таблица маппинга */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300 font-semibold">
              Найденные свойства ({mappingPlan.length})
            </span>
            <span className="text-[11px] text-zinc-400">
              Будет обновлено вхождений: {previewResult?.changes.length ?? 0}
            </span>
          </div>

          {mappingPlan.length > 0 ? (
            <div className="max-h-72 overflow-y-auto custom-scrollbar rounded-lg border border-zinc-800 bg-zinc-900/70">
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-zinc-900 text-zinc-400 border-b border-zinc-800 z-10">
                  <tr>
                    <th className="px-3 py-2">Значение сейчас</th>
                    {generateLocalVars && (
                      <th className="px-3 py-2">Локальная переменная</th>
                    )}
                    <th className="px-3 py-2">Привязка к теме (--site-*)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {mappingPlan.map((item) => {
                    const ov = overrides[item.id];
                    const currentLocalVar =
                      ov && Object.prototype.hasOwnProperty.call(ov, "localVar")
                        ? (ov.localVar ?? "")
                        : (item.suggestedLocalVar ?? "");

                    const currentCssVar =
                      ov && Object.prototype.hasOwnProperty.call(ov, "cssVar")
                        ? (ov.cssVar ?? "")
                        : (item.suggestedCssVar ?? "");

                    const availableOptions = SITE_TOKEN_OPTIONS.filter(
                      (opt) => opt.category === item.category,
                    );

                    return (
                      <tr key={item.id}>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            {item.category === "color" && (
                              <span
                                className="inline-block h-3.5 w-3.5 shrink-0 rounded border border-white/20"
                                style={{ backgroundColor: item.originalValue }}
                              />
                            )}
                            <span
                              className="max-w-[160px] truncate text-zinc-200"
                              title={item.originalValue}
                            >
                              {item.originalValue}
                            </span>
                            {item.confidence === "exact" && (
                              <span className="rounded bg-emerald-950/70 border border-emerald-600/50 px-1 py-0.2 text-[9px] text-emerald-300">
                                Точное
                              </span>
                            )}
                            {item.confidence === "guessed" && (
                              <span className="rounded bg-amber-950/70 border border-amber-600/50 px-1 py-0.2 text-[9px] text-amber-300">
                                Авто
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-zinc-500 truncate">
                            {item.scope === "button" ? "[button] " : ""}
                            {item.isHover ? "hover: " : ""}
                            {item.properties.join(", ")}
                          </div>
                        </td>

                        {generateLocalVars && (
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={currentLocalVar}
                              onChange={(e) => {
                                const val = e.target.value;
                                setOverrides((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    ...prev[item.id],
                                    localVar: val === "" ? null : val,
                                  },
                                }));
                              }}
                              placeholder="напрямую --site-*"
                              className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-emerald-300 placeholder:text-zinc-600 outline-none focus:border-emerald-500"
                            />
                          </td>
                        )}

                        <td className="px-3 py-2">
                          <select
                            value={currentCssVar}
                            onChange={(e) => {
                              const val = e.target.value;
                              setOverrides((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...prev[item.id],
                                  cssVar: val === "" ? null : val,
                                },
                              }));
                            }}
                            className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-teal-500"
                          >
                            <option value="">
                              Оставить фиксированным (без --site-*)
                            </option>
                            {availableOptions.map((opt) => (
                              <option key={opt.cssVar} value={opt.cssVar}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[11px] text-emerald-400/90 py-2">
              Все стили выбранных элементов уже используют переменные темы
              --site-* или локальные переменные.
            </p>
          )}
        </div>

        {error && (
          <div className="rounded-lg bg-rose-950/60 border border-rose-700/60 px-3 py-2 text-xs text-rose-300">
            ⚠️ {error}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-zinc-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700 cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={applying || (previewResult?.changes.length ?? 0) === 0}
            className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-40 cursor-pointer"
          >
            {applying
              ? "Применение..."
              : `Применить к канвасу (${previewResult?.changes.length ?? 0})`}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
