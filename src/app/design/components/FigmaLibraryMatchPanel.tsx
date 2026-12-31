"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  SparklesIcon,
  BoltIcon,
  ArrowPathIcon,
  ChevronDownIcon,
  RocketLaunchIcon,
} from "@heroicons/react/24/outline";
import {
  generateWireframeLayoutAction,
  type WireframeLayoutDebugTrace,
} from "@/actions/generateWireframeLayoutAction";
import { composeFigmaSectionAction } from "@/actions/composeFigmaSectionAction";
import { buildFigmaSectionDonorPools } from "@/app/design/models/figmaDonorPool.model";
import { appendNodesToTree } from "@/app/design/models/figmaTreeAppender";
import { extractStructureFromJson } from "@/app/design/models/figmaTextNode.model";
import { composeFigmaPreviewImage } from "@/app/design/utils/composeFigmaPreview";
import { extractSectionsForAiMatching } from "@/app/design/utils/figmaWireframeMapper";
import { setPixelPerfectImage } from "@/app/plaza/components/PreviewArea/hooks/usePixelPerfect";

interface FigmaLibraryMatchPanelProps {
  parsedJson?: unknown;
}

interface LibraryTemplateOption {
  id: string;
  label: string;
  title: string;
  group: "Для шапки" | "Общие";
}

const LIBRARY_TEMPLATE_OPTIONS: readonly LibraryTemplateOption[] = [
  {
    id: "features/ul-li-ul",
    label: "ul-li-ul",
    title: "Многоколоночный каталог ссылок",
    group: "Общие",
  },
  {
    id: "features/soc",
    label: "soc",
    title: "Ряд иконок соцсетей",
    group: "Общие",
  },
  {
    id: "features/menu-horisontal",
    label: "menu-horisontal",
    title: "Горизонтальное меню / ссылки",
    group: "Общие",
  },
  {
    id: "cards/cards-grid",
    label: "cards-grid",
    title: "Сетка или ряд карточек",
    group: "Общие",
  },
  {
    id: "sections/accordion",
    label: "accordion",
    title: "Аккордеон / FAQ",
    group: "Общие",
  },
  {
    id: "sections/tabs",
    label: "tabs",
    title: "Горизонтальные вкладки (табы)",
    group: "Общие",
  },
  {
    id: "features/row-img-left",
    label: "row-img-left",
    title: "Картинка слева + текст справа",
    group: "Общие",
  },
  {
    id: "features/header-menu",
    label: "header-menu",
    title: "Меню шапки + встроенный мобильный бургер",
    group: "Для шапки",
  },
  {
    id: "inputs/search-f",
    label: "search-f",
    title: "Поле поиска с кнопкой",
    group: "Для шапки",
  },
  {
    id: "inputs/search-small",
    label: "search-small",
    title: "Иконка поиска с выпадающим инпутом",
    group: "Для шапки",
  },
];

const ALL_LIBRARY_TEMPLATE_IDS = LIBRARY_TEMPLATE_OPTIONS.map((t) => t.id);

export function FigmaLibraryMatchPanel({
  parsedJson,
}: FigmaLibraryMatchPanelProps) {
  const router = useRouter();
  const sections = useMemo(
    () => extractSectionsForAiMatching(parsedJson),
    [parsedJson],
  );

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedTemplates, setSelectedTemplates] = useState<string[]>([]);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isComposingPipeline, setIsComposingPipeline] = useState(false);
  const [isBatchComposing, setIsBatchComposing] = useState(false);
  const [pipelineTrace, setPipelineTrace] =
    useState<WireframeLayoutDebugTrace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [stepText, setStepText] = useState("");
  const [completedCount, setCompletedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const progressCeilingRef = useRef(0);
  const templatesDropdownRef = useRef<HTMLDivElement | null>(null);
  const isMountedRef = useRef(true);

  const isBusy = isComposingPipeline || isBatchComposing;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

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

  useEffect(() => {
    if (!isBusy) {
      progressCeilingRef.current = 0;
      return;
    }

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const ceiling = progressCeilingRef.current;
        if (prev >= ceiling) return prev;
        const remaining = ceiling - prev;
        const step = Math.max(1, Math.ceil(remaining * 0.12));
        return Math.min(ceiling, prev + step);
      });
    }, 350);

    return () => window.clearInterval(timer);
  }, [isBusy]);

  const startProgress = (
    totalSteps: number,
    initialText: string,
    initialPct = 8,
    ceilingPct = 22,
  ) => {
    setCompletedCount(0);
    setTotalCount(totalSteps);
    setStepText(initialText);
    setProgress(initialPct);
    progressCeilingRef.current = ceilingPct;
  };

  const advanceProgress = (
    completed: number,
    text: string,
    pct: number,
    ceilingPct: number,
  ) => {
    setCompletedCount(completed);
    setStepText(text);
    setProgress((prev) => Math.max(prev, pct));
    progressCeilingRef.current = ceilingPct;
  };

  const [prevParsedJson, setPrevParsedJson] = useState(parsedJson);
  if (parsedJson !== prevParsedJson) {
    setPrevParsedJson(parsedJson);
    setSelectedIdx(0);
    setError(null);
    setStatusMessage(null);
  }

  const activeSection = sections[selectedIdx];
  const activePreview = activeSection?.previewImage || null;

  const toggleTemplate = (templateId: string) => {
    setSelectedTemplates((prev) =>
      prev.includes(templateId)
        ? prev.filter((id) => id !== templateId)
        : [...prev, templateId],
    );
  };

  /**
   * Полный 3-этапный движок для одной выбранной секции:
   * Этап 2 (пул стилизованных нод с классами, стилями, иерархией и Set-of-Mark разметкой)
   * -> Этап 1 (AI-группировка + распознавание библиотечных паттернов по ID и картинкам)
   * -> Этап 3 (Composer: объединение в единый HtmlNode[] и сохранение в Plaza)
   */
  const handleRunUnifiedEngine = async () => {
    if (!parsedJson || !activeSection || isBusy) {
      if (!parsedJson || !activeSection) {
        setError(
          "Для полного конвейера нужен Figma JSON с хотя бы одной секцией",
        );
      }
      return;
    }

    setIsTemplatesOpen(false);
    setIsComposingPipeline(true);
    setError(null);
    setStatusMessage(null);
    setPipelineTrace(null);
    startProgress(4, "Этап 2: извлечение нод-доноров и стилей Figma...", 8, 24);

    try {
      const pools = await buildFigmaSectionDonorPools(
        parsedJson,
        activeSection.sectionId,
      );
      const pool = pools[0];
      if (!pool || pool.aiNodes.length === 0) {
        setError("Не удалось извлечь ноды-доноры из выбранной секции");
        return;
      }

      advanceProgress(
        1,
        selectedTemplates.length > 0
          ? `Этап 1A/1B: структура и сверка (${selectedTemplates.map((id) => id.split("/").pop()).join(", ")})...`
          : "Этап 1A: структура секции (без шаблонов библиотеки)...",
        26,
        68,
      );
      const layoutRes = await generateWireframeLayoutAction({
        nodes: pool.aiNodes,
        containerWidth: pool.width,
        previewImage: pool.previewImage,
        annotatedPreviewImage: pool.annotatedPreviewImage,
        containerBoxes: pool.aiContainerBoxes,
        sectionContext: pool.suggestedContext,
        matchLibrary: selectedTemplates.length > 0,
        allowedTemplateIds: selectedTemplates,
      });

      if (layoutRes.debugTrace) {
        setPipelineTrace(layoutRes.debugTrace);
      }

      if (!layoutRes.success || !layoutRes.groups) {
        setError(layoutRes.error || "Этап 1 не вернул структуру групп");
        return;
      }

      advanceProgress(2, "Этап 3: сборка и гидратация секции...", 70, 88);
      const composed = await composeFigmaSectionAction({
        sectionName: pool.sectionName,
        sectionStyle: pool.sectionStyle,
        sectionClass: pool.sectionClass,
        groups: layoutRes.groups,
        donorsById: pool.donorsById,
        donorsSnapshotById: pool.donorsSnapshotById,
        containerBoxes: pool.containerBoxes,
        allowedTemplateIds: selectedTemplates,
      });

      if (!composed.success || !composed.nodes) {
        setError(composed.error || "Этап 3 не смог собрать секцию");
        return;
      }

      advanceProgress(3, "Сохранение секции на канвас Plaza...", 90, 98);
      if (pool.previewImage) {
        await setPixelPerfectImage(pool.previewImage, pool.sectionName).catch(
          () => {},
        );
      }

      await appendNodesToTree(composed.nodes);
      advanceProgress(4, "Готово! Секция добавлена на канвас", 100, 100);

      const libs = composed.stats?.hydratedLibraries?.length
        ? composed.stats.hydratedLibraries.join(", ")
        : "нет (только custom layout)";
      const fallbackNote = layoutRes.usedFallback
        ? ` [Внимание: Gemini ответил 503, сработал геометрический авто-лейаут]`
        : "";

      setStatusMessage(
        `Секция "${pool.sectionName}" собрана (custom-групп: ${composed.stats?.customGroupsCount ?? 0}, библиотека: ${libs}) и добавлена в Plaza!${fallbackNote}`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка 3-этапного конвейера",
      );
    } finally {
      if (isMountedRef.current) {
        setIsComposingPipeline(false);
      }
    }
  };

  /**
   * Последовательный прогон всех загруженных секций через весь 3-этапный пайплайн
   * со всеми включёнными шаблонами библиотеки, сохранением по одной на канвас
   * и переходом на /plaza только после последней секции.
   */
  const handleRunAllSectionsToPlaza = async () => {
    if (!parsedJson || sections.length === 0 || isBusy) {
      if (!parsedJson || sections.length === 0) {
        setError("Нет загруженных секций для пакетной сборки");
      }
      return;
    }

    const allTemplates = [...ALL_LIBRARY_TEMPLATE_IDS];
    setSelectedTemplates(allTemplates);
    setIsTemplatesOpen(false);
    setIsBatchComposing(true);
    setError(null);
    setStatusMessage(null);
    setPipelineTrace(null);

    const totalSections = sections.length;
    const stepsPerSection = 4;
    const totalSteps = totalSections * stepsPerSection;

    startProgress(
      totalSteps,
      `Подготовка пакетной сборки (${totalSections} секц.)...`,
      4,
      10,
    );

    let lastPreviewFallback: { src: string; name: string } | null = null;
    const fallbackSections: string[] = [];

    try {
      for (let i = 0; i < totalSections; i++) {
        if (!isMountedRef.current) return;

        const sec = sections[i];
        setSelectedIdx(i);

        const baseStep = i * stepsPerSection;
        const pct = (offset: number) =>
          Math.min(
            98,
            Math.max(5, Math.round(((baseStep + offset) / totalSteps) * 95)),
          );
        const ceil = (offset: number) =>
          Math.min(
            99,
            Math.max(
              pct(offset) + 4,
              Math.round(((baseStep + offset + 0.9) / totalSteps) * 95),
            ),
          );

        advanceProgress(
          baseStep,
          `[${i + 1}/${totalSections}] Этап 2: извлечение "${sec.sectionName}"...`,
          pct(0.2),
          ceil(0.8),
        );

        const pools = await buildFigmaSectionDonorPools(
          parsedJson,
          sec.sectionId,
        );
        const pool = pools[0];
        if (!pool || pool.aiNodes.length === 0) {
          throw new Error(
            `[${i + 1}/${totalSections}] Не удалось извлечь ноды-доноры из секции "${sec.sectionName}"`,
          );
        }

        if (pool.previewImage) {
          lastPreviewFallback = {
            src: pool.previewImage,
            name: pool.sectionName,
          };
        }

        advanceProgress(
          baseStep + 1,
          `[${i + 1}/${totalSections}] Этап 1A/1B: "${sec.sectionName}" (все шаблоны)...`,
          pct(1),
          ceil(2.2),
        );

        const layoutRes = await generateWireframeLayoutAction({
          nodes: pool.aiNodes,
          containerWidth: pool.width,
          previewImage: pool.previewImage,
          annotatedPreviewImage: pool.annotatedPreviewImage,
          containerBoxes: pool.aiContainerBoxes,
          sectionContext: pool.suggestedContext,
          matchLibrary: true,
          allowedTemplateIds: allTemplates,
        });

        if (layoutRes.debugTrace && isMountedRef.current) {
          setPipelineTrace(layoutRes.debugTrace);
        }

        if (!layoutRes.success || !layoutRes.groups) {
          throw new Error(
            `[${i + 1}/${totalSections}] ${layoutRes.error || `Этап 1 не вернул структуру для "${sec.sectionName}"`}`,
          );
        }

        if (layoutRes.usedFallback) {
          fallbackSections.push(sec.sectionName);
        }

        advanceProgress(
          baseStep + 2,
          `[${i + 1}/${totalSections}] Этап 3: сборка и гидратация "${sec.sectionName}"...`,
          pct(2.6),
          ceil(3.4),
        );

        const composed = await composeFigmaSectionAction({
          sectionName: pool.sectionName,
          sectionStyle: pool.sectionStyle,
          sectionClass: pool.sectionClass,
          groups: layoutRes.groups,
          donorsById: pool.donorsById,
          donorsSnapshotById: pool.donorsSnapshotById,
          containerBoxes: pool.containerBoxes,
          allowedTemplateIds: allTemplates,
        });

        if (!composed.success || !composed.nodes) {
          throw new Error(
            `[${i + 1}/${totalSections}] ${composed.error || `Этап 3 не смог собрать "${sec.sectionName}"`}`,
          );
        }

        advanceProgress(
          baseStep + 3,
          `[${i + 1}/${totalSections}] Отправка "${sec.sectionName}" на канвас...`,
          pct(3.5),
          ceil(3.9),
        );

        await appendNodesToTree(composed.nodes);
      }

      if (!isMountedRef.current) return;

      advanceProgress(
        totalSteps,
        "Сохранение подложки Pixel Perfect и переход на /plaza...",
        98,
        100,
      );

      let savedCompositePreview = false;
      const structureItems = extractStructureFromJson(parsedJson);
      if (structureItems.some((s) => Boolean(s.preview))) {
        const composedPreview = await composeFigmaPreviewImage(
          structureItems,
        ).catch(() => null);
        if (composedPreview) {
          await setPixelPerfectImage(
            composedPreview,
            structureItems[0]?.name || "Figma Full Page Preview",
          ).catch(() => {});
          savedCompositePreview = true;
        }
      }

      if (!savedCompositePreview && lastPreviewFallback) {
        await setPixelPerfectImage(
          lastPreviewFallback.src,
          lastPreviewFallback.name,
        ).catch(() => {});
        savedCompositePreview = true;
      }

      if (savedCompositePreview) {
        await new Promise((r) => setTimeout(r, 300));
      }

      if (!isMountedRef.current) return;

      setProgress(100);
      const fallbackNote =
        fallbackSections.length > 0
          ? ` (геометрический авто-лейаут сработал для: ${fallbackSections.join(", ")})`
          : "";
      setStatusMessage(
        `Все секции (${totalSections}) собраны и отправлены на канвас!${fallbackNote}`,
      );

      router.push("/plaza");
    } catch (err) {
      if (isMountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Ошибка пакетной сборки секций",
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsBatchComposing(false);
      }
    }
  };

  return (
    <section className="flex flex-col gap-4 w-full bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 shadow-md">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <SparklesIcon className="w-5 h-5 text-violet-400" />
          <div className="flex flex-col">
            <h3 className="text-sm font-semibold text-zinc-100">
              AI Section Composer
            </h3>
            <span className="text-[11px] text-zinc-400">
              Полная сборка секции (Figma стили + Layout + public/json)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {sections.length > 0 && (
            <select
              value={selectedIdx}
              disabled={isBusy}
              onChange={(e) => {
                setSelectedIdx(Number(e.target.value));
              }}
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

                    {(["Для шапки", "Общие"] as const).map((groupName) => (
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

              <button
                type="button"
                onClick={() => void handleRunUnifiedEngine()}
                disabled={isBusy}
                className="flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold transition cursor-pointer shadow-md shadow-emerald-950/50"
              >
                {isComposingPipeline ? (
                  <>
                    <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
                    <span>Собираю {progress}%...</span>
                  </>
                ) : (
                  <>
                    <BoltIcon className="w-3.5 h-3.5" />
                    <span>Собрать секцию на канвас</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleRunAllSectionsToPlaza()}
                disabled={isBusy}
                title="Включить все шаблоны, последовательно прогнать все секции через пайплайн на канвас и перейти на /plaza"
                className="flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold transition cursor-pointer shadow-md shadow-indigo-950/50"
              >
                {isBatchComposing ? (
                  <>
                    <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
                    <span>Все секции {progress}%...</span>
                  </>
                ) : (
                  <>
                    <RocketLaunchIcon className="w-3.5 h-3.5" />
                    <span>
                      Собрать все ({sections.length}) → /plaza
                    </span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {activePreview && (
        <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-2 flex items-center justify-center max-h-48 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activePreview}
            alt="Target section preview"
            className="max-h-44 max-w-full object-contain rounded"
          />
        </div>
      )}

      {isBusy ? (
        <div
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="rounded-xl border border-indigo-400/30 bg-[#090d16] px-4 py-3"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-200">
              <ArrowPathIcon className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-400" />
              <span className="truncate font-medium">
                {stepText || "Генерация..."}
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