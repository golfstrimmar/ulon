"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  SparklesIcon,
  PuzzlePieceIcon,
  PhotoIcon,
  BoltIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import {
  detectSectionPatternsByImageAction,
  type DetectedLibraryModule,
  type DetectSectionPatternsResult,
} from "@/actions/detectSectionPatternsByImageAction";
import {
  generateWireframeLayoutAction,
  type AiSlotBinding,
  type WireframeLayoutDebugTrace,
} from "@/actions/generateWireframeLayoutAction";
import { composeFigmaSectionAction } from "@/actions/composeFigmaSectionAction";
import {
  hydrateWireframeLibraryAction,
  type FigmaDonorSnapshot,
} from "@/actions/hydrateWireframeLibraryAction";
import { buildFigmaSectionDonorPools } from "@/app/design/models/figmaDonorPool.model";
import { appendNodesToTree } from "@/app/design/models/figmaTreeAppender";
import { extractSectionsForAiMatching } from "@/app/design/utils/figmaWireframeMapper";
import { setPixelPerfectImage } from "@/app/plaza/components/PreviewArea/hooks/usePixelPerfect";

interface FigmaLibraryMatchPanelProps {
  parsedJson?: unknown;
}

function buildDonorsFromVisionModule(
  mod: DetectedLibraryModule,
  fallbackImages: FigmaDonorSnapshot[],
): {
  slotBindings: AiSlotBinding[];
  donorsById: Record<string, FigmaDonorSnapshot>;
} {
  const donorsById: Record<string, FigmaDonorSnapshot> = {};
  const slotBindings: AiSlotBinding[] = [];

  if (mod.extractedTitle) {
    const id = "v_title";
    donorsById[id] = { id, tag: "h2", role: "text", text: mod.extractedTitle };
    slotBindings.push({ slot: "title", donorIds: [id] });
  }
  if (mod.extractedSubtitle) {
    const id = "v_sub";
    donorsById[id] = {
      id,
      tag: "p",
      role: "text",
      text: mod.extractedSubtitle,
    };
    slotBindings.push({ slot: "subtitle", donorIds: [id] });
  }

  const primaryIds: string[] = [];
  const secondaryIds: string[] = [];

  mod.extractedItems.forEach((item, idx) => {
    if (item.primary?.trim()) {
      const pid = `v_item_p_${idx}`;
      donorsById[pid] = {
        id: pid,
        tag: "span",
        role: "text",
        text: item.primary.trim(),
      };
      primaryIds.push(pid);
    }
    if (item.secondary?.trim()) {
      const sid = `v_item_s_${idx}`;
      donorsById[sid] = {
        id: sid,
        tag: "p",
        role: "text",
        text: item.secondary.trim(),
      };
      secondaryIds.push(sid);
    }
  });

  if (primaryIds.length > 0) {
    const id = mod.templateId;
    if (id === "sections/accordion") {
      slotBindings.push({ slot: "item_titles", donorIds: primaryIds });
      if (secondaryIds.length > 0) {
        slotBindings.push({ slot: "item_bodies", donorIds: secondaryIds });
      }
    } else if (id === "sections/tabs" || id === "sections/tabs-horisontal") {
      slotBindings.push({ slot: "tab_labels", donorIds: primaryIds });
      if (secondaryIds.length > 0) {
        slotBindings.push({ slot: "tab_contents", donorIds: secondaryIds });
      }
    } else if (id === "cards/reviews") {
      slotBindings.push({ slot: "authors", donorIds: primaryIds });
      if (secondaryIds.length > 0) {
        slotBindings.push({ slot: "quotes", donorIds: secondaryIds });
      }
    } else if (id.startsWith("sliders/")) {
      slotBindings.push({ slot: "slide_titles", donorIds: primaryIds });
      if (secondaryIds.length > 0) {
        slotBindings.push({ slot: "slide_texts", donorIds: secondaryIds });
      }
    } else {
      slotBindings.push({ slot: "menu_items", donorIds: primaryIds });
      if (secondaryIds.length > 0) {
        slotBindings.push({ slot: "descriptions", donorIds: secondaryIds });
      }
    }
  }

  if (fallbackImages.length > 0) {
    const imgIds = fallbackImages.map((img) => {
      donorsById[img.id] = img;
      return img.id;
    });
    slotBindings.push({ slot: "images", donorIds: imgIds });
  }

  return { slotBindings, donorsById };
}

export function FigmaLibraryMatchPanel({
  parsedJson,
}: FigmaLibraryMatchPanelProps) {
  const router = useRouter();
  const sections = useMemo(
    () => extractSectionsForAiMatching(parsedJson),
    [parsedJson],
  );

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [coreOnly, setCoreOnly] = useState(true);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isComposingPipeline, setIsComposingPipeline] = useState(false);
  const [hydratingKey, setHydratingKey] = useState<string | null>(null);
  const [result, setResult] = useState<DetectSectionPatternsResult | null>(
    null,
  );
  const [pipelineTrace, setPipelineTrace] =
    useState<WireframeLayoutDebugTrace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [stepText, setStepText] = useState("");
  const [completedCount, setCompletedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const progressCeilingRef = useRef(0);

  const isBusy = isAnalyzing || isComposingPipeline || hydratingKey !== null;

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

  useEffect(() => {
    setSelectedIdx(0);
    setResult(null);
    setError(null);
    setStatusMessage(null);
  }, [parsedJson]);

  const activeSection = sections[selectedIdx];
  const activePreview = uploadedPreview || activeSection?.previewImage || null;

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setUploadedPreview(ev.target.result);
        setResult(null);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasteImage = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
          return;
        }
      }
    }
  };

  /**
   * Полный 3-этапный движок:
   * Этап 2 (пул стилизованных нод с классами и координатами)
   * -> Этап 1 (AI-группировка + распознавание библиотечных паттернов по ID и картинке)
   * -> Этап 3 (Composer: объединение в единый HtmlNode[] и сохранение в Plaza)
   */
  const handleRunUnifiedEngine = async () => {
    if (!parsedJson || !activeSection) {
      setError(
        "Для полного конвейера нужен Figma JSON с хотя бы одной секцией",
      );
      return;
    }

    setIsComposingPipeline(true);
    setError(null);
    setStatusMessage(null);
    setPipelineTrace(null);
    startProgress(
      4,
      "Этап 2: извлечение нод-доноров и стилей Figma...",
      8,
      24,
    );

    try {
      // Этап 2: пул нод-доноров в памяти
      const pools = await buildFigmaSectionDonorPools(
        parsedJson,
        activeSection.sectionId,
      );
      const pool = pools[0];
      if (!pool || pool.aiNodes.length === 0) {
        setError("Не удалось извлечь ноды-доноры из выбранной секции");
        return;
      }

      // Этап 1: 1A грубая структура + 1B уточнение слотов шаблонов
      advanceProgress(
        1,
        coreOnly
          ? "Этап 1A/1B: структура и ядро (ul-li-ul, soc, menu-horisontal)..."
          : "Этап 1A/1B: структура и распознавание паттернов...",
        26,
        68,
      );
      const layoutRes = await generateWireframeLayoutAction({
        nodes: pool.aiNodes,
        containerWidth: pool.width,
        previewImage: pool.previewImage,
        sectionContext: pool.suggestedContext,
        matchLibrary: true,
        coreOnly,
      });

      if (layoutRes.debugTrace) {
        setPipelineTrace(layoutRes.debugTrace);
      }

      if (!layoutRes.success || !layoutRes.groups) {
        setError(layoutRes.error || "Этап 1 не вернул структуру групп");
        return;
      }

      // Этап 3: слияние Stage 1 + Stage 2 в готовые HtmlNode[]
      advanceProgress(2, "Этап 3: сборка и гидратация секции...", 70, 88);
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
      router.push("/plaza");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка 3-этапного конвейера",
      );
    } finally {
      setIsComposingPipeline(false);
    }
  };

  const handleAnalyzeByImage = async () => {
    if (!activePreview) {
      setError("Нет картинки секции для анализа");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setStatusMessage(null);
    setResult(null);
    startProgress(1, "AI анализирует скриншот секции...", 12, 88);

    try {
      const res = await detectSectionPatternsByImageAction({
        previewImage: activePreview,
        sectionName: uploadedPreview ? undefined : activeSection?.sectionName,
      });

      if (!res.success) {
        setError(res.error || "Ошибка распознавания по картинке");
        return;
      }

      advanceProgress(1, "Паттерны распознаны", 100, 100);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка запроса");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleHydrateModule = async (
    mod: DetectedLibraryModule,
    overrideTemplateId?: string,
  ) => {
    const templateId = overrideTemplateId || mod.templateId;
    const key = `${templateId}-${mod.region}`;
    setHydratingKey(key);
    setError(null);
    setStatusMessage(null);
    startProgress(2, `Собираю шаблон "${templateId}" из библиотеки...`, 15, 65);

    try {
      const fallbackImages =
        !uploadedPreview && activeSection
          ? Object.values(activeSection.donorsById).filter(
              (d) => d.role === "image" && d.src,
            )
          : [];

      const { slotBindings, donorsById } = buildDonorsFromVisionModule(
        { ...mod, templateId },
        fallbackImages,
      );

      const res = await hydrateWireframeLibraryAction({
        templateId,
        slotBindings,
        donorsById,
      });

      if (!res.success || !res.nodes) {
        setError(res.error || "Ошибка сборки шаблона из библиотеки");
        return;
      }

      advanceProgress(1, "Добавляю шаблон на канвас Plaza...", 78, 95);
      await appendNodesToTree(res.nodes);
      advanceProgress(2, "Шаблон добавлен на канвас", 100, 100);
      setStatusMessage(
        `Шаблон "${templateId}" собран по контенту с картинки и добавлен в Plaza!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка добавления");
    } finally {
      setHydratingKey(null);
    }
  };

  return (
    <section
      onPaste={handlePasteImage}
      className="flex flex-col gap-4 w-full bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 shadow-md"
    >
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <SparklesIcon className="w-5 h-5 text-violet-400" />
          <div className="flex flex-col">
            <h3 className="text-sm font-semibold text-zinc-100">
              AI Section Composer & Vision Detector
            </h3>
            <span className="text-[11px] text-zinc-400">
              Полная сборка секции (Figma стили + Layout + public/json) или
              быстрый разбор скриншота (Ctrl+V)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {sections.length > 0 && (
            <select
              value={selectedIdx}
              onChange={(e) => {
                setSelectedIdx(Number(e.target.value));
                setUploadedPreview(null);
                setResult(null);
              }}
              className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 outline-none"
            >
              {sections.map((s, idx) => (
                <option key={s.sectionId} value={idx}>
                  {s.sectionName} ({s.width}×{s.height})
                </option>
              ))}
            </select>
          )}

          {activeSection && !uploadedPreview && (
            <>
              <label className="flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={coreOnly}
                  onChange={(e) => setCoreOnly(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Ядро (ul-li-ul, soc, menu-horisontal, cards-grid)</span>
              </label>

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
            </>
          )}

          <label className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 cursor-pointer transition">
            <PhotoIcon className="w-3.5 h-3.5" />
            <span>Загрузить скрин</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageFile(file);
              }}
            />
          </label>

          {uploadedPreview && (
            <button
              type="button"
              onClick={() => {
                setUploadedPreview(null);
                setResult(null);
              }}
              className="text-xs px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 bg-zinc-800/60"
            >
              Сбросить скрин
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleAnalyzeByImage()}
            disabled={isBusy || !activePreview}
            className="flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold transition cursor-pointer"
          >
            <SparklesIcon className="w-3.5 h-3.5" />
            <span>
              {isAnalyzing ? "Смотрю на картинку..." : "Распознать по картинке"}
            </span>
          </button>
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
              Диагностика этапов ({pipelineTrace.mode === "core" ? "Ядро" : "Полная библиотека"})
            </span>
            <span className="text-zinc-400">{pipelineTrace.stage1aSummary}</span>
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
              Библиотечные паттерны не найдены — секция собрана из одиночных/кастомных нод.
            </span>
          )}
        </div>
      )}

      {result && result.success && (
        <div className="flex flex-col gap-3">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
              <span className="px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800/60">
                kind: {result.sectionKind}
              </span>
              <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                layout: {result.layoutVariant}
              </span>
              <span className="text-zinc-400">
                modules: {result.detectedModules?.length || 0}
              </span>
            </div>
            {result.summary && (
              <p className="text-xs text-zinc-300">{result.summary}</p>
            )}
          </div>

          {result.detectedModules && result.detectedModules.length > 0 ? (
            <div className="flex flex-col gap-2">
              {result.detectedModules.map((mod, idx) => {
                const key = `${mod.templateId}-${mod.region}-${idx}`;
                return (
                  <div
                    key={key}
                    className="bg-zinc-950 border border-violet-700/40 rounded-xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <PuzzlePieceIcon className="w-4 h-4 text-violet-400" />
                        <span className="font-mono text-xs font-bold text-violet-300">
                          {mod.templateId}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                            mod.confidence === "high"
                              ? "bg-emerald-950/60 text-emerald-300 border-emerald-700/60"
                              : mod.confidence === "medium"
                                ? "bg-amber-950/60 text-amber-300 border-amber-700/60"
                                : "bg-zinc-800 text-zinc-400 border-zinc-700"
                          }`}
                        >
                          {mod.confidence}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                          {mod.region}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {mod.alternatives.map((alt) => (
                          <button
                            key={alt}
                            type="button"
                            onClick={() => void handleHydrateModule(mod, alt)}
                            disabled={isBusy}
                            className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 cursor-pointer"
                            title={`Собрать альтернативу ${alt}`}
                          >
                            alt: {alt}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => void handleHydrateModule(mod)}
                          disabled={isBusy}
                          className="text-xs px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
                        >
                          {hydratingKey === `${mod.templateId}-${mod.region}`
                            ? "Собираю..."
                            : "Собрать → Plaza"}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400">{mod.visualReason}</p>

                    {(mod.extractedTitle || mod.extractedItems.length > 0) && (
                      <div className="text-[11px] font-mono text-zinc-300 bg-zinc-900/80 border border-zinc-800 rounded-lg p-2">
                        {mod.extractedTitle && (
                          <div>
                            <span className="text-zinc-500">title:</span>{" "}
                            {mod.extractedTitle}
                          </div>
                        )}
                        {mod.extractedItems.length > 0 && (
                          <div className="mt-1">
                            <span className="text-zinc-500">
                              items ({mod.extractedItems.length}):
                            </span>{" "}
                            {mod.extractedItems
                              .slice(0, 6)
                              .map((it) => it.primary)
                              .join(" · ")}
                            {mod.extractedItems.length > 6 ? " …" : ""}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-zinc-400">
              Совпадений с шаблонами библиотеки не найдено — секция распознана
              как кастомный дизайн (`custom`).
            </p>
          )}
        </div>
      )}
    </section>
  );
}
