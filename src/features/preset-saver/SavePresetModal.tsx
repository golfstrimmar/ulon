"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { HtmlNode } from "@/types/HtmlNode";
import { getGlobalScss, getGlobalJs } from "@/store/htmlStorage";
import { getColorVariables } from "@/store/figmaColorStorage";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping";
import {
  listPresetFoldersAction,
  savePresetAction,
} from "@/actions/presets.actions";
import {
  extractMatchingScriptsFromBundle,
  hydrateNodesWithScss,
  type ExtractedScriptBlock,
} from "./hydratePlazaNodes";
import { resolveCanvasVarsOnNodes } from "./resolveCanvasVars";
import { sanitizeHtmlNodes } from "./sanitizeNodes";
import {
  applyMappingPlanToNodes,
  buildMappingPlan,
  inferComponentVarPrefix,
  SITE_TOKEN_OPTIONS,
} from "./themeMapper";
import type {
  MappingOverrideEntry,
  PresetFolderInfo,
  ThemeConfig,
} from "./types";

interface SavePresetModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvasNodes: HtmlNode[];
  selectionLabel?: string;
  onSaved?: (relativePath: string) => void;
}

const slugPreview = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/\.json$/i, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function SavePresetModal({
  isOpen,
  onClose,
  canvasNodes,
  selectionLabel,
  onSaved,
}: SavePresetModalProps) {
  const activeMapping = useThemeMappingStore((s) => s.mapping);
  const initThemeMapping = useThemeMappingStore((s) => s.init);

  const [mounted, setMounted] = useState(false);
  const [folders, setFolders] = useState<PresetFolderInfo[]>([]);
  const [folderMode, setFolderMode] = useState<"existing" | "new">("existing");
  const [selectedFolder, setSelectedFolder] = useState<string>("inputs");
  const [newFolderName, setNewFolderName] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [varPrefix, setVarPrefix] = useState<string>("");

  const [mapThemeVars, setMapThemeVars] = useState<boolean>(true);
  const [generateLocalVars, setGenerateLocalVars] = useState<boolean>(true);
  const [overrides, setOverrides] = useState<
    Record<string, MappingOverrideEntry>
  >({});
  const [overwrite, setOverwrite] = useState<boolean>(false);
  const [showJsonPreview, setShowJsonPreview] = useState<boolean>(false);

  const [globalScss, setGlobalScss] = useState<string>("");
  const [colorVars, setColorVars] = useState<string[]>([]);
  const [scriptBlocks, setScriptBlocks] = useState<ExtractedScriptBlock[]>([]);
  const [selectedScriptNames, setSelectedScriptNames] = useState<Set<string>>(
    new Set(),
  );

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setOverrides({});

    const autoPrefix = inferComponentVarPrefix(canvasNodes);
    setVarPrefix(autoPrefix);
    if (!fileName) {
      setFileName(autoPrefix !== "preset" ? autoPrefix : "");
    }

    Promise.all([
      listPresetFoldersAction(),
      getGlobalScss().catch(() => ""),
      getGlobalJs().catch(() => ""),
      getColorVariables().catch(() => []),
      initThemeMapping(),
    ])
      .then(([foldersRes, scss, js, colors]) => {
        if (!foldersRes.success) {
          setError(foldersRes.error || "Ошибка чтения public/json");
        }
        const list = foldersRes.folders || [];
        setFolders(list);
        if (list.length > 0 && !list.some((f) => f.name === selectedFolder)) {
          setSelectedFolder(list[0].name);
        }
        if (list.length === 0) {
          setFolderMode("new");
        }

        const normColors = Array.isArray(colors)
          ? colors
          : Array.isArray((colors as any)?.variables)
            ? (colors as any).variables
            : [];

        setGlobalScss(scss || "");
        setColorVars(normColors);

        const extractedScripts = extractMatchingScriptsFromBundle(
          canvasNodes,
          js || "",
        );
        setScriptBlocks(extractedScripts);
        setSelectedScriptNames(
          new Set(extractedScripts.filter((s) => s.matched).map((s) => s.name)),
        );
      })
      .catch(() => setError("Не удалось загрузить данные редактора"));
  }, [isOpen, canvasNodes, initThemeMapping]);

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

  const cleanPrefix = useMemo(
    () =>
      slugPreview(varPrefix) || inferComponentVarPrefix(canvasNodes, fileName),
    [varPrefix, canvasNodes, fileName],
  );

  // 1. Достаём стили из globalScss в node.style + резолвим чужие var(--...) + чистим _key/_isNew
  const cleanHydratedNodes = useMemo(() => {
    if (!isOpen || canvasNodes.length === 0) return [];
    const hydrated = hydrateNodesWithScss(canvasNodes, globalScss, colorVars);
    const resolved = resolveCanvasVarsOnNodes(hydrated);
    return sanitizeHtmlNodes(resolved);
  }, [isOpen, canvasNodes, globalScss, colorVars]);

  // 2. План локальных переменных (--card-*, --btn-*) и маппинга в --site-*
  const mappingPlan = useMemo(() => {
    if (!isOpen || cleanHydratedNodes.length === 0) return [];
    return buildMappingPlan(cleanHydratedNodes, effectiveTheme, {
      prefix: cleanPrefix,
      generateLocalVars,
    });
  }, [
    isOpen,
    cleanHydratedNodes,
    effectiveTheme,
    cleanPrefix,
    generateLocalVars,
  ]);

  // 3. Применяем маппинг + выбранные <script> узлы
  const { preparedNodes, mappingChanges } = useMemo(() => {
    const mapped = mapThemeVars
      ? applyMappingPlanToNodes(
          cleanHydratedNodes,
          mappingPlan,
          overrides,
          effectiveTheme,
          {
            prefix: cleanPrefix,
            generateLocalVars,
          },
        )
      : { nodes: cleanHydratedNodes, changes: [] };

    const attachedScripts: HtmlNode[] = scriptBlocks
      .filter((s) => selectedScriptNames.has(s.name))
      .map((s) => ({
        tag: "script",
        text: s.fullBlock,
        class: "",
        style: "",
        attributes: {},
        children: [],
      }));

    return {
      preparedNodes: [...mapped.nodes, ...attachedScripts],
      mappingChanges: mapped.changes,
    };
  }, [
    cleanHydratedNodes,
    mappingPlan,
    overrides,
    effectiveTheme,
    mapThemeVars,
    cleanPrefix,
    generateLocalVars,
    scriptBlocks,
    selectedScriptNames,
  ]);

  if (!isOpen || !mounted) return null;

  const targetFolder = folderMode === "new" ? newFolderName : selectedFolder;
  const safeFolderPreview = slugPreview(targetFolder) || "...";
  const safeFilePreview = slugPreview(fileName) || "...";

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await savePresetAction({
        folderName: targetFolder,
        fileName,
        nodes: preparedNodes,
        overwrite,
      });

      if (!res.success) {
        throw new Error(res.error || "Ошибка сохранения пресета");
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("plaza-presets-updated", {
            detail: res.relativePath,
          }),
        );
      }

      if (res.relativePath) {
        onSaved?.(res.relativePath);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || "Ошибка сохранения");
    } finally {
      setLoading(false);
    }
  }

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSave}
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto custom-scrollbar rounded-xl bg-zinc-900 border border-zinc-700/80 p-5 text-zinc-100 shadow-2xl space-y-4 font-mono"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>💾 Сохранить пресет в библиотеку</span>
              {selectionLabel && (
                <span className="px-2 py-0.5 rounded bg-indigo-950 border border-indigo-600/60 text-indigo-300 text-[10px]">
                  {selectionLabel}
                </span>
              )}
            </h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              public/json/{safeFolderPreview}/{safeFilePreview}.json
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

        {/* Папка, имя файла и префикс локальных переменных */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <div className="flex gap-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-200">
                <input
                  type="radio"
                  checked={folderMode === "existing"}
                  onChange={() => setFolderMode("existing")}
                  disabled={folders.length === 0}
                  className="accent-indigo-500"
                />
                Выбрать папку
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-200">
                <input
                  type="radio"
                  checked={folderMode === "new"}
                  onChange={() => setFolderMode("new")}
                  className="accent-indigo-500"
                />
                Новая папка
              </label>
            </div>

            {folderMode === "existing" ? (
              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 outline-none"
              >
                {folders.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name} ({f.files.length} файлов)
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Например: cards, hero, custom"
                required
                className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 outline-none"
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-zinc-300">
              Имя файла пресета
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="card"
                required
                className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 outline-none"
              />
              <span className="text-xs text-zinc-500">.json</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-zinc-300">
              Префикс переменных (--{cleanPrefix}-*)
            </label>
            <input
              type="text"
              value={varPrefix}
              onChange={(e) => {
                setVarPrefix(e.target.value);
                setOverrides({});
              }}
              placeholder="card"
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs text-emerald-300 focus:border-emerald-500 outline-none"
            />
          </div>
        </div>

        {/* Блок настройки переменных компонента + темы */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mapThemeVars}
                  onChange={(e) => setMapThemeVars(e.target.checked)}
                  className="accent-teal-500"
                />
                <span>Привязать к теме (--site-*)</span>
              </label>

              {mapThemeVars && (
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
                    Создавать редактируемые переменные (--{cleanPrefix}-*,
                    --btn-*)
                  </span>
                </label>
              )}
            </div>

            {effectiveTheme && (
              <span className="rounded bg-teal-950/60 border border-teal-600/50 px-2 py-0.5 text-[11px] text-teal-200">
                Тема: {effectiveTheme.name}
              </span>
            )}
          </div>

          {mapThemeVars && mappingPlan.length > 0 && (
            <div className="max-h-64 overflow-y-auto custom-scrollbar rounded-lg border border-zinc-800 bg-zinc-900/70">
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-zinc-900 text-zinc-400 border-b border-zinc-800 z-10">
                  <tr>
                    <th className="px-3 py-2">Найдено на канвасе</th>
                    <th className="px-3 py-2">Локальная переменная</th>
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
                              Фиксированное значение (без --site-*)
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
          )}

          {mapThemeVars && mappingPlan.length === 0 && (
            <p className="text-[11px] text-zinc-500">
              Стили для маппинга не обнаружены (или уже используют переменные).
            </p>
          )}
        </div>

        {/* Скрипты из globalJs */}
        {scriptBlocks.length > 0 && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-2">
            <div className="text-xs font-semibold text-amber-300">
              ⚡ Скрипты из bundle (приложить к пресету):
            </div>
            <div className="flex flex-wrap gap-2">
              {scriptBlocks.map((blk) => {
                const checked = selectedScriptNames.has(blk.name);
                return (
                  <label
                    key={blk.name}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] cursor-pointer ${
                      checked
                        ? "bg-amber-950/50 border-amber-500/60 text-amber-200"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setSelectedScriptNames((prev) => {
                          const next = new Set(prev);
                          if (next.has(blk.name)) next.delete(blk.name);
                          else next.add(blk.name);
                          return next;
                        });
                      }}
                      className="accent-amber-500"
                    />
                    <span>{blk.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="flex items-center gap-2 text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              checked={overwrite}
              onChange={(e) => setOverwrite(e.target.checked)}
              className="accent-indigo-500"
            />
            Перезаписать файл, если он уже есть
          </label>

          <button
            type="button"
            onClick={() => setShowJsonPreview((v) => !v)}
            className="text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            {showJsonPreview
              ? "Скрыть JSON"
              : `Показать итоговый JSON (${mappingChanges.length} замен)`}
          </button>
        </div>

        {showJsonPreview && (
          <pre className="max-h-60 overflow-auto custom-scrollbar rounded-lg bg-black border border-zinc-800 p-3 text-[11px] text-emerald-300">
            {JSON.stringify(preparedNodes, null, 2)}
          </pre>
        )}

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
            disabled={loading || canvasNodes.length === 0}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Сохранение..." : "Сохранить в public/json"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
