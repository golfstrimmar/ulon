"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SparklesIcon,
  BoltIcon,
  ArrowPathIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import type { WireframeLayoutDebugTrace } from "@/actions/generateWireframeLayoutAction";
import {
  computePagePreviewBounds,
  extractSectionsForAiMatching,
  LIBRARY_TEMPLATE_OPTIONS,
  ALL_LIBRARY_TEMPLATE_IDS,
  mapPageManualBoxesToSection,
  type DesignManualBox,
} from "@/app/design/utils/figmaWireframeMapper";

interface FigmaLibraryMatchPanelProps {
  parsedJson?: unknown;
  manualBoxes?: DesignManualBox[];
  mainCanvasSize?: { width: number; height: number };
  isBusy?: boolean;
  pipelineTrace?: WireframeLayoutDebugTrace | null;
  error?: string | null;
  statusMessage?: string | null;
  selectedIdx?: number;
  onChangeSelectedIdx?: (idx: number) => void;
  onRunSingleSection?: (
    sectionId: string,
    selectedTemplates: string[],
  ) => Promise<void> | void;
}

export function FigmaLibraryMatchPanel({
  parsedJson,
  manualBoxes = [],
  mainCanvasSize = { width: 0, height: 0 },
  isBusy = false,
  pipelineTrace = null,
  error = null,
  statusMessage = null,
  selectedIdx: externalSelectedIdx,
  onChangeSelectedIdx,
  onRunSingleSection,
}: FigmaLibraryMatchPanelProps) {
  const sections = useMemo(
    () => extractSectionsForAiMatching(parsedJson),
    [parsedJson],
  );
  const pageBounds = useMemo(
    () => computePagePreviewBounds(parsedJson),
    [parsedJson],
  );

  const [internalSelectedIdx, setInternalSelectedIdx] = useState(0);
  const selectedIdx = externalSelectedIdx ?? internalSelectedIdx;
  const setSelectedIdx = onChangeSelectedIdx ?? setInternalSelectedIdx;

  const [selectedTemplates, setSelectedTemplates] = useState<string[]>([]);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const templatesDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isTemplatesOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (
        templatesDropdownRef.current &&
        !templatesDropdownRef.current.contains(e.target as Node)
      ) {
        setIsTemplatesOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsTemplatesOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isTemplatesOpen]);

  const [prevParsedJson, setPrevParsedJson] = useState(parsedJson);
  if (parsedJson !== prevParsedJson) {
    setPrevParsedJson(parsedJson);
    setInternalSelectedIdx(0);
  }

  const activeSection = sections[selectedIdx];
  const activePreview = activeSection?.previewImage || null;
  const isManualMarkupReady = manualBoxes.length > 0;

  const activeSectionMapped = useMemo(() => {
    if (!pageBounds || !activeSection || manualBoxes.length === 0) return null;
    return mapPageManualBoxesToSection({
      pageBounds,
      sectionId: activeSection.sectionId,
      manualBoxes,
      canvasSize: mainCanvasSize,
      sectionNodes: activeSection.nodes,
    });
  }, [pageBounds, activeSection, manualBoxes, mainCanvasSize]);

  const toggleTemplate = (templateId: string) => {
    setSelectedTemplates((prev) =>
      prev.includes(templateId)
        ? prev.filter((id) => id !== templateId)
        : [...prev, templateId],
    );
  };

  return (
    <section className="flex flex-col gap-4 w-full bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 shadow-md">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <SparklesIcon className="w-5 h-5 text-violet-400" />
          <div className="flex flex-col">
            <h3 className="text-sm font-semibold text-zinc-100">
              AI Section Composer (настройка секций и диагностика)
            </h3>
            <span className="text-[11px] text-zinc-400">
              Точечный запуск одной секции по разметке с главного скриншота
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {sections.length > 0 && (
            <select
              value={selectedIdx}
              disabled={isBusy}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 outline-none disabled:opacity-50"
            >
              {sections.map((s, idx) => (
                <option key={s.sectionId} value={idx}>
                  {s.sectionName} ({s.width}×{s.height})
                </option>
              ))}
            </select>
          )}

          {activeSection && (
            <>
              {isManualMarkupReady ? (
                <span className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-600/60 text-emerald-200 font-medium">
                  ✓ Разметка:{" "}
                  {activeSectionMapped?.manualSkeleton.length ?? 0} рам. в
                  секции
                </span>
              ) : (
                <span className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-500/60 text-amber-200 font-medium">
                  ⚠️ Сначала разметьте области на верхнем скриншоте
                </span>
              )}

              <div ref={templatesDropdownRef} className="relative">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setIsTemplatesOpen((prev) => !prev)}
                  aria-expanded={isTemplatesOpen}
                  className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg border transition cursor-pointer disabled:opacity-50 ${
                    selectedTemplates.length > 0
                      ? "bg-emerald-950/60 border-emerald-600/70 text-emerald-200 hover:bg-emerald-950/80"
                      : "bg-zinc-950 border-zinc-700 text-zinc-300 hover:text-zinc-100 hover:border-zinc-600"
                  }`}
                >
                  <span>
                    {selectedTemplates.length > 0
                      ? `Шаблоны: ${selectedTemplates.length}`
                      : "Шаблоны (0)"}
                  </span>
                  <ChevronDownIcon
                    className={`w-3.5 h-3.5 transition-transform ${
                      isTemplatesOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isTemplatesOpen && (
                  <div className="absolute right-0 top-full mt-1.5 z-30 w-80 max-h-96 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-950 p-2 shadow-xl shadow-black/60 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between px-2 py-1 border-b border-zinc-800/80">
                      <span className="text-[11px] font-medium text-zinc-300">
                        Сверка с библиотекой
                      </span>
                      {selectedTemplates.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setSelectedTemplates([])}
                          className="text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                        >
                          Сбросить
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTemplates(ALL_LIBRARY_TEMPLATE_IDS)
                          }
                          className="text-[11px] text-emerald-400 hover:text-emerald-300 cursor-pointer"
                        >
                          Выбрать все
                        </button>
                      )}
                    </div>

                    {(
                      ["Для шапки", "Общие", "Формы и инпуты", "Кнопки"] as const
                    ).map((groupName) => (
                      <div key={groupName} className="flex flex-col gap-1">
                        <span className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          {groupName}
                        </span>
                        {LIBRARY_TEMPLATE_OPTIONS.filter(
                          (tpl) => tpl.group === groupName,
                        ).map((tpl) => {
                          const checked = selectedTemplates.includes(tpl.id);
                          return (
                            <label
                              key={tpl.id}
                              className={`flex items-start gap-2.5 px-2.5 py-2 rounded-lg border cursor-pointer select-none transition ${
                                checked
                                  ? "bg-emerald-950/50 border-emerald-600/60 text-emerald-100"
                                  : "bg-zinc-900/60 border-zinc-800/80 text-zinc-300 hover:bg-zinc-900 hover:border-zinc-700"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTemplate(tpl.id)}
                                className="mt-0.5 accent-emerald-500 shrink-0"
                              />
                              <div className="flex flex-col min-w-0">
                                <span className="font-mono text-xs font-medium">
                                  {tpl.label}
                                </span>
                                <span className="text-[11px] text-zinc-400 leading-tight">
                                  {tpl.title}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {onRunSingleSection && (
                <button
                  type="button"
                  onClick={() => {
                    setIsTemplatesOpen(false);
                    void onRunSingleSection(
                      activeSection.sectionId,
                      selectedTemplates,
                    );
                  }}
                  disabled={!isManualMarkupReady || isBusy}
                  title={
                    isManualMarkupReady
                      ? "Собрать выбранную секцию на канвас"
                      : "Сначала разметьте области на верхнем скриншоте"
                  }
                  className="flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:border disabled:border-zinc-700 text-white font-bold transition cursor-pointer disabled:cursor-not-allowed shadow-md shadow-emerald-950/50"
                >
                  {isBusy ? (
                    <>
                      <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
                      <span>Выполняется...</span>
                    </>
                  ) : (
                    <>
                      <BoltIcon className="w-3.5 h-3.5" />
                      <span>Собрать секцию на канвас</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {activePreview && activeSection && (
        <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-2 flex items-center justify-center max-h-48 overflow-hidden">
          <div className="relative inline-block max-h-44">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePreview}
              alt="Target section preview"
              className="max-h-44 max-w-full object-contain rounded block"
            />
            {activeSectionMapped &&
              activeSectionMapped.annotatableManualBoxes.length > 0 && (
                <div className="absolute inset-0 pointer-events-none">
                  {activeSectionMapped.annotatableManualBoxes.map((mb) => (
                    <div
                      key={mb.label}
                      style={{
                        left: `${(mb.x / Math.max(1, activeSection.width)) * 100}%`,
                        top: `${(mb.y / Math.max(1, activeSection.height)) * 100}%`,
                        width: `${(mb.w / Math.max(1, activeSection.width)) * 100}%`,
                        height: `${(mb.h / Math.max(1, activeSection.height)) * 100}%`,
                      }}
                      className="absolute border-2 border-dashed border-pink-500/90 bg-pink-500/10"
                    >
                      <span className="inline-block px-1 py-0.2 bg-pink-600 text-white text-[9px] font-mono font-bold leading-none">
                        {mb.label}
                        {mb.hint ? ` · ${mb.hint}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-400 bg-red-950/40 border border-red-900/50 rounded-lg p-2.5">
          ⚠️ {error}
        </p>
      )}

      {statusMessage && (
        <p className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/50 rounded-lg p-2.5">
          ✅ {statusMessage}
        </p>
      )}

      {pipelineTrace && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 flex flex-col gap-2 text-[11px] text-zinc-300">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-zinc-200">
              Диагностика этапов (
              {pipelineTrace.mode === "custom"
                ? "Без шаблонов (custom)"
                : pipelineTrace.mode === "selected"
                  ? `Выбрано: ${pipelineTrace.selectedTemplates?.map((id) => id.split("/").pop()).join(", ") || "нет"}`
                  : pipelineTrace.mode === "core"
                    ? "Ядро"
                    : "Полная библиотека"}
              )
            </span>
            <span className="text-zinc-400">
              {pipelineTrace.stage1aSummary}
            </span>
          </div>
          {pipelineTrace.stage1bRefined.length > 0 ? (
            <div className="flex flex-col gap-1">
              {pipelineTrace.stage1bRefined.map((item) => (
                <div
                  key={`${item.groupId}-${item.templateId}`}
                  className="flex items-center justify-between gap-2 rounded bg-zinc-900/90 px-2 py-1 border border-zinc-800/80"
                >
                  <span className="font-mono text-zinc-200">
                    {item.groupId} → {item.templateId}
                  </span>
                  <span
                    className={
                      item.valid ? "text-emerald-400" : "text-amber-400"
                    }
                  >
                    {item.summary}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-zinc-500">
              {pipelineTrace.mode === "custom"
                ? "Сверка с библиотекой отключена — секция собрана из кастомных нод."
                : "Библиотечные паттерны не найдены — секция собрана из одиночных/кастомных нод."}
            </span>
          )}
        </div>
      )}
    </section>
  );
}