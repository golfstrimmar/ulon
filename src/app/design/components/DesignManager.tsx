"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowPathIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { FigmaJsonInput } from "@/app/design/components/FigmaJsonInput";
import { FigmaColorsViewer } from "@/app/design/components/FigmaColorsViewer";
import { FigmaTextsViewer } from "@/app/design/components/FigmaTextsViewer";
import { FigmaLibraryMatchPanel } from "@/app/design/components/FigmaLibraryMatchPanel";
import { HtmlSourceInput } from "@/app/design/components/HtmlSourceInput";
import { parseFigmaJsonSafe } from "@/app/design/utils/figmaCssUtils";
import {
  computePagePreviewBounds,
  extractSectionsForAiMatching,
  mapPageManualBoxesToSection,
  type DesignManualBox,
} from "@/app/design/utils/figmaWireframeMapper";
import {
  generateWireframeLayoutAction,
  type WireframeLayoutDebugTrace,
} from "@/actions/generateWireframeLayoutAction";
import { composeFigmaSectionAction } from "@/actions/composeFigmaSectionAction";
import { buildFigmaSectionDonorPools } from "@/app/design/models/figmaDonorPool.model";
import { appendNodesToTree } from "@/app/design/models/figmaTreeAppender";
import { extractStructureFromJson } from "@/app/design/models/figmaTextNode.model";
import { composeFigmaPreviewImage } from "@/app/design/utils/composeFigmaPreview";
import { setPixelPerfectImage } from "@/app/plaza/components/PreviewArea/hooks/usePixelPerfect";

export function DesignManager() {
  const router = useRouter();
  const [activeSource, setActiveSource] = useState<"figma" | "html">("figma");
  const [rawJson, setRawJson] = useState("");
  const [showRawInspector, setShowRawInspector] = useState(false);

  const parsedJson = useMemo(() => parseFigmaJsonSafe(rawJson), [rawJson]);
  const sections = useMemo(
    () => extractSectionsForAiMatching(parsedJson),
    [parsedJson],
  );
  const pageBounds = useMemo(
    () => computePagePreviewBounds(parsedJson),
    [parsedJson],
  );

  const [manualBoxes, setManualBoxes] = useState<DesignManualBox[]>([]);
  const [mainCanvasSize, setMainCanvasSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });
  const [selectedIdx, setSelectedIdx] = useState(0);

  const [isRunningPipeline, setIsRunningPipeline] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stepText, setStepText] = useState("");
  const [completedCount, setCompletedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [pipelineStatus, setPipelineStatus] = useState<string | null>(null);
  const [pipelineTrace, setPipelineTrace] =
    useState<WireframeLayoutDebugTrace | null>(null);

  const progressCeilingRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [prevParsedJson, setPrevParsedJson] = useState(parsedJson);
  if (parsedJson !== prevParsedJson) {
    setPrevParsedJson(parsedJson);
    setManualBoxes([]);
    setSelectedIdx(0);
    setPipelineError(null);
    setPipelineStatus(null);
    setPipelineTrace(null);
  }

  useEffect(() => {
    if (!isRunningPipeline) {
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
  }, [isRunningPipeline]);

  const startProgress = useCallback(
    (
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
    },
    [],
  );

  const advanceProgress = useCallback(
    (completed: number, text: string, pct: number, ceilingPct: number) => {
      setCompletedCount(completed);
      setStepText(text);
      setProgress((prev) => Math.max(prev, pct));
      progressCeilingRef.current = ceilingPct;
    },
    [],
  );

  const handleRunAllSectionsToPlaza = useCallback(async () => {
    if (
      !parsedJson ||
      sections.length === 0 ||
      manualBoxes.length === 0 ||
      isRunningPipeline
    ) {
      if (manualBoxes.length === 0) {
        setPipelineError(
          "Сначала разметьте области руками на главном скриншоте.",
        );
      }
      return;
    }

    setIsRunningPipeline(true);
    setPipelineError(null);
    setPipelineStatus(null);
    setPipelineTrace(null);

    const totalSections = sections.length;
    const stepsPerSection = 4;
    const totalSteps = totalSections * stepsPerSection;

    startProgress(
      totalSteps,
      `Запуск полного пайплайна (${totalSections} секц., рамок: ${manualBoxes.length})...`,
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

        const prelimManual =
          pageBounds && mainCanvasSize.width > 10
            ? mapPageManualBoxesToSection({
                pageBounds,
                sectionId: sec.sectionId,
                manualBoxes,
                canvasSize: mainCanvasSize,
                sectionNodes: sec.nodes,
              })
            : null;

        const pools = await buildFigmaSectionDonorPools(
          parsedJson,
          sec.sectionId,
          prelimManual?.annotatableManualBoxes,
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

        const finalManual =
          pageBounds && mainCanvasSize.width > 10
            ? mapPageManualBoxesToSection({
                pageBounds,
                sectionId: sec.sectionId,
                manualBoxes,
                canvasSize: mainCanvasSize,
                sectionNodes: pool.aiNodes,
              })
            : null;

        advanceProgress(
          baseStep + 1,
          finalManual
            ? `[${i + 1}/${totalSections}] Этап 1A/1B: прогон по всей библиотеке "${sec.sectionName}" (${finalManual.manualSkeleton.length} рам.)...`
            : `[${i + 1}/${totalSections}] Этап 1A/1B: анализ "${sec.sectionName}" по всей библиотеке...`,
          pct(1),
          ceil(2.2),
        );

        const layoutRes = await generateWireframeLayoutAction({
          nodes: pool.aiNodes,
          containerWidth: pool.width,
          previewImage: pool.previewImage,
          annotatedPreviewImage: pool.annotatedPreviewImage,
          containerBoxes: pool.aiContainerBoxes,
          manualSkeleton: finalManual?.manualSkeleton,
          sectionContext: pool.suggestedContext,
          matchLibrary: true,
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
      setPipelineStatus(
        `Все секции (${totalSections}) собраны и отправлены на канвас!${fallbackNote}`,
      );

      router.push("/plaza");
    } catch (err) {
      if (isMountedRef.current) {
        setPipelineError(
          err instanceof Error
            ? err.message
            : "Ошибка пакетной сборки секций",
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsRunningPipeline(false);
      }
    }
  }, [
    parsedJson,
    sections,
    manualBoxes,
    isRunningPipeline,
    pageBounds,
    mainCanvasSize,
    startProgress,
    advanceProgress,
    router,
  ]);

  const handleRunSingleSection = useCallback(
    async (sectionId: string, selectedTemplates: string[]) => {
      if (!parsedJson || manualBoxes.length === 0 || isRunningPipeline) {
        if (manualBoxes.length === 0) {
          setPipelineError(
            "Сначала разметьте области руками на главном скриншоте.",
          );
        }
        return;
      }

      const targetSection = sections.find((s) => s.sectionId === sectionId);
      if (!targetSection) return;

      setIsRunningPipeline(true);
      setPipelineError(null);
      setPipelineStatus(null);
      setPipelineTrace(null);
      startProgress(
        4,
        `Этап 2: извлечение "${targetSection.sectionName}"...`,
        8,
        24,
      );

      try {
        const prelimManual =
          pageBounds && mainCanvasSize.width > 10
            ? mapPageManualBoxesToSection({
                pageBounds,
                sectionId,
                manualBoxes,
                canvasSize: mainCanvasSize,
                sectionNodes: targetSection.nodes,
              })
            : null;

        const pools = await buildFigmaSectionDonorPools(
          parsedJson,
          sectionId,
          prelimManual?.annotatableManualBoxes,
        );
        const pool = pools[0];
        if (!pool || pool.aiNodes.length === 0) {
          setPipelineError("Не удалось извлечь ноды-доноры из выбранной секции");
          return;
        }

        const finalManual =
          pageBounds && mainCanvasSize.width > 10
            ? mapPageManualBoxesToSection({
                pageBounds,
                sectionId,
                manualBoxes,
                canvasSize: mainCanvasSize,
                sectionNodes: pool.aiNodes,
              })
            : null;

        const effectiveAllowedIds =
          selectedTemplates.length > 0 ? selectedTemplates : undefined;

        advanceProgress(
          1,
          finalManual
            ? `Этап 1A/1B: прогон "${pool.sectionName}" (${finalManual.manualSkeleton.length} рам.)...`
            : effectiveAllowedIds
              ? `Этап 1A/1B: структура и сверка по выбранным шаблонам...`
              : `Этап 1A/1B: полный прогон по всей библиотеке...`,
          26,
          68,
        );

        const layoutRes = await generateWireframeLayoutAction({
          nodes: pool.aiNodes,
          containerWidth: pool.width,
          previewImage: pool.previewImage,
          annotatedPreviewImage: pool.annotatedPreviewImage,
          containerBoxes: pool.aiContainerBoxes,
          manualSkeleton: finalManual?.manualSkeleton,
          sectionContext: pool.suggestedContext,
          matchLibrary: true,
          allowedTemplateIds: effectiveAllowedIds,
        });

        if (layoutRes.debugTrace && isMountedRef.current) {
          setPipelineTrace(layoutRes.debugTrace);
        }

        if (!layoutRes.success || !layoutRes.groups) {
          setPipelineError(
            layoutRes.error || "Этап 1 не вернул структуру групп",
          );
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
          allowedTemplateIds: effectiveAllowedIds,
        });

        if (!composed.success || !composed.nodes) {
          setPipelineError(composed.error || "Этап 3 не смог собрать секцию");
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
          ? " [Внимание: Gemini ответил 503, сработал геометрический авто-лейаут]"
          : "";

        setPipelineStatus(
          `Секция "${pool.sectionName}" собрана (custom-групп: ${composed.stats?.customGroupsCount ?? 0}, библиотека: ${libs}) и добавлена в Plaza!${fallbackNote}`,
        );
      } catch (err) {
        if (isMountedRef.current) {
          setPipelineError(
            err instanceof Error ? err.message : "Ошибка 3-этапного конвейера",
          );
        }
      } finally {
        if (isMountedRef.current) {
          setIsRunningPipeline(false);
        }
      }
    },
    [
      parsedJson,
      manualBoxes,
      isRunningPipeline,
      sections,
      pageBounds,
      mainCanvasSize,
      startProgress,
      advanceProgress,
    ],
  );

  return (
    <div className="flex flex-col gap-8 mx-auto p-6 pt-3">
      {/* Source switcher: Figma JSON vs HTML / Screenshot */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveSource("figma")}
          className={`px-4 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
            activeSource === "figma"
              ? "bg-indigo-600 border-indigo-400 text-white font-bold shadow-md shadow-indigo-950/40"
              : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          }`}
        >
          📐 Figma JSON
        </button>
        <button
          type="button"
          onClick={() => setActiveSource("html")}
          className={`px-4 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
            activeSource === "html"
              ? "bg-indigo-600 border-indigo-400 text-white font-bold shadow-md shadow-indigo-950/40"
              : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          }`}
        >
          🌐 HTML / Screenshot
        </button>
      </div>

      {/* Прогресс-бар над самым верхним краем — отображает прогресс по всему процессу */}
      {activeSource === "figma" && isRunningPipeline && (
        <div
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="sticky top-2 z-50 rounded-xl border border-indigo-400/40 bg-[#090d16]/95 backdrop-blur-md px-4 py-3 shadow-xl shadow-black/60"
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
      )}

      {/* ── FIGMA JSON SOURCE ─────────────────────────────────────────── */}
      {activeSource === "figma" && (
        <>
          <FigmaJsonInput
            section="top"
            value={rawJson}
            parsedJson={parsedJson}
            onChange={setRawJson}
            onClear={() => setRawJson("")}
            manualBoxes={manualBoxes}
            onChangeManualBoxes={setManualBoxes}
            onCanvasSizeChange={setMainCanvasSize}
            onRunAllSections={() => void handleRunAllSectionsToPlaza()}
            isRunningPipeline={isRunningPipeline}
            pipelineProgress={progress}
            sectionsCount={sections.length}
            pipelineError={pipelineError}
            pipelineStatus={pipelineStatus}
          />

          <FigmaLibraryMatchPanel
            parsedJson={parsedJson}
            manualBoxes={manualBoxes}
            mainCanvasSize={mainCanvasSize}
            isBusy={isRunningPipeline}
            pipelineTrace={pipelineTrace}
            error={pipelineError}
            statusMessage={pipelineStatus}
            selectedIdx={selectedIdx}
            onChangeSelectedIdx={setSelectedIdx}
            onRunSingleSection={handleRunSingleSection}
          />

          <div className="border border-zinc-800 rounded-2xl bg-zinc-900/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRawInspector((prev) => !prev)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/80 transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {showRawInspector ? (
                  <ChevronDownIcon className="w-4 h-4" />
                ) : (
                  <ChevronRightIcon className="w-4 h-4" />
                )}
                <span>Figma Plugin JSON, Colors & Texts (инспектор)</span>
              </span>
              <span className="text-[11px] text-zinc-500">
                {showRawInspector ? "Скрыть" : "Показать"}
              </span>
            </button>

            {showRawInspector && (
              <div className="flex flex-col gap-8 p-4 pt-2 border-t border-zinc-800/80">
                <FigmaJsonInput
                  section="json"
                  value={rawJson}
                  parsedJson={parsedJson}
                  onChange={setRawJson}
                  onClear={() => setRawJson("")}
                />
                <FigmaColorsViewer rawJson={rawJson} parsedJson={parsedJson} />
                <FigmaTextsViewer rawJson={rawJson} parsedJson={parsedJson} />
              </div>
            )}
          </div>
        </>
      )}

      {/* ── HTML / SCREENSHOT SOURCE ──────────────────────────────────── */}
      {activeSource === "html" && <HtmlSourceInput />}
    </div>
  );
}