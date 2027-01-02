"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  AiLayoutInputNode,
  ManualSkeletonGroup,
  TracingSectionContext,
} from "@/actions/generateWireframeLayoutAction";
import { generateWireframeLayoutAction } from "@/actions/generateWireframeLayoutAction";
import { composeFigmaSectionAction } from "@/actions/composeFigmaSectionAction";
import { appendNodesToTree } from "@/app/design/models/figmaTreeAppender";
import type { DesignManualBox } from "@/app/design/utils/figmaWireframeMapper";
import { parseHtmlToNodes } from "./parseHtmlToNodes";
import { extractHtmlBlocks, type HtmlBlock } from "./extractHtmlBlocks";
import { htmlToAiLayoutInputNodes } from "./htmlToAiLayoutInputNodes";
import { htmlToDonors } from "./htmlToDonors";
import { htmlToContainerBoxes } from "./htmlToContainerBoxes";

export interface HtmlImportState {
  html: string;
  screenshotDataUrl: string | null;
  screenshotSize: { width: number; height: number };
  sectionName: string;
  sectionContext: TracingSectionContext;

  /** Ручная разметка на скриншоте (рамки-области). */
  manualBoxes: DesignManualBox[];

  /** Результат шага 1: разбор HTML → чистые блоки + дерево. */
  parsedNodes: HtmlNode[];
  blocks: HtmlBlock[];
  totalParsedNodes: number;
  extractedScripts: { name: string; code: string }[];
  extractedScss: string;
  isParsed: boolean;
  parseError: string | null;

  /** Результат шага 2: сборка. */
  isRunning: boolean;
  progress: number;
  stepText: string;
  error: string | null;
  status: string | null;
}

export interface HtmlImportController {
  state: HtmlImportState;
  setHtml: (html: string) => void;
  setScreenshotDataUrl: (dataUrl: string | null) => void;
  setScreenshotSize: (size: { width: number; height: number }) => void;
  setSectionName: (name: string) => void;
  setSectionContext: (ctx: TracingSectionContext) => void;
  setManualBoxes: React.Dispatch<React.SetStateAction<DesignManualBox[]>>;
  clearManualBoxes: () => void;
  reset: () => void;
  parse: () => void;
  runPipeline: () => Promise<boolean>;
}

const INITIAL_STATE: HtmlImportState = {
  html: "",
  screenshotDataUrl: null,
  screenshotSize: { width: 0, height: 0 },
  sectionName: "HTML Section",
  sectionContext: "auto",
  manualBoxes: [],

  parsedNodes: [],
  blocks: [],
  totalParsedNodes: 0,
  extractedScripts: [],
  extractedScss: "",
  isParsed: false,
  parseError: null,

  isRunning: false,
  progress: 0,
  stepText: "",
  error: null,
  status: null,
};

const DEFAULT_CONTAINER_WIDTH = 1440;

function isNodeCenterInsideBox(
  nx: number,
  ny: number,
  nw: number,
  nh: number,
  box: { x: number; y: number; width: number; height: number },
  tol = 6,
): boolean {
  const cx = nx + nw / 2;
  const cy = ny + nh / 2;
  return (
    cx >= box.x - tol &&
    cx <= box.x + box.width + tol &&
    cy >= box.y - tol &&
    cy <= box.y + box.height + tol
  );
}

/**
 * Преобразует ручные рамки (DesignManualBox, нарисованные на скриншоте 1:1)
 * в ManualSkeletonGroup[] для generateWireframeLayoutAction.
 *
 * ВАЖНО: координаты рамок УЖЕ в пикселях скриншота 1:1, и aiNodes тоже в
 * пикселях скриншота 1:1 (мы передаём containerWidth = screenshotSize.width).
 * Никакого масштабирования здесь не делаем — координаты как есть.
 */
function buildManualSkeletonFromBoxes(params: {
  manualBoxes: DesignManualBox[];
  aiNodes: AiLayoutInputNode[];
}): ManualSkeletonGroup[] {
  const { manualBoxes, aiNodes } = params;
  if (manualBoxes.length === 0) return [];

  const skeleton: ManualSkeletonGroup[] = manualBoxes.map((box, idx) => {
    const x = Math.round(box.x);
    const y = Math.round(box.y);
    const w = Math.max(1, Math.round(box.width));
    const h = Math.max(1, Math.round(box.height));

    const containedNodeIds = aiNodes
      .filter((n) =>
        isNodeCenterInsideBox(
          n.x,
          n.y,
          n.w,
          n.h,
          { x, y, width: w, height: h },
          6,
        ),
      )
      .map((n) => n.id);

    return {
      id: box.id || `M${idx + 1}`,
      parentId: box.parentId || "",
      hintTag: box.tag || "auto",
      hintDirection: box.hintDirection || "auto",
      x,
      y,
      w,
      h,
      containedNodeIds,
    };
  });

  const hasExplicitParent = manualBoxes.some((b) => b.parentId);
  if (!hasExplicitParent) {
    for (let i = 0; i < skeleton.length; i++) {
      const cur = skeleton[i];
      let parentId = "";
      let bestArea = Infinity;
      for (let j = 0; j < skeleton.length; j++) {
        if (i === j) continue;
        const cand = skeleton[j];
        const isEnclosing =
          cand.x <= cur.x &&
          cand.y <= cur.y &&
          cand.x + cand.w >= cur.x + cur.w &&
          cand.y + cand.h >= cur.y + cur.h &&
          cand.w * cand.h > cur.w * cur.h;
        if (isEnclosing && cand.w * cand.h < bestArea) {
          bestArea = cand.w * cand.h;
          parentId = cand.id;
        }
      }
      cur.parentId = parentId;
    }
  }

  return skeleton;
}

export function useHtmlImportController(): HtmlImportController {
  const [state, setState] = useState<HtmlImportState>(INITIAL_STATE);
  const mountedRef = useRef(true);
  const runningRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const setHtml = useCallback((html: string) => {
    setState((prev) => ({
      ...prev,
      html,
      parseError: null,
      error: null,
      isParsed: false,
      parsedNodes: [],
      blocks: [],
      totalParsedNodes: 0,
      extractedScripts: [],
      extractedScss: "",
    }));
  }, []);

  const setScreenshotDataUrl = useCallback((dataUrl: string | null) => {
    setState((prev) => ({ ...prev, screenshotDataUrl: dataUrl }));
  }, []);

  const setScreenshotSize = useCallback(
    (size: { width: number; height: number }) => {
      setState((prev) => ({ ...prev, screenshotSize: size }));
    },
    [],
  );

  const setSectionName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, sectionName: name }));
  }, []);

  const setSectionContext = useCallback((ctx: TracingSectionContext) => {
    setState((prev) => ({ ...prev, sectionContext: ctx }));
  }, []);

  const setManualBoxes: React.Dispatch<
    React.SetStateAction<DesignManualBox[]>
  > = useCallback((updater) => {
    setState((prev) => ({
      ...prev,
      manualBoxes:
        typeof updater === "function"
          ? (updater as (prev: DesignManualBox[]) => DesignManualBox[])(
              prev.manualBoxes,
            )
          : updater,
    }));
  }, []);

  const clearManualBoxes = useCallback(() => {
    setState((prev) => ({ ...prev, manualBoxes: [] }));
  }, []);

  const reset = useCallback(() => {
    runningRef.current = false;
    setState(INITIAL_STATE);
  }, []);

  const parse = useCallback(() => {
    const html = state.html;
    if (!html || !html.trim()) {
      setState((prev) => ({
        ...prev,
        parseError: "Вставьте HTML-код (outerHTML) — пусто.",
        isParsed: false,
      }));
      return;
    }

    try {
      const parsed = parseHtmlToNodes(html);
      if (parsed.nodes.length === 0) {
        setState((prev) => ({
          ...prev,
          parseError:
            "Не удалось извлечь чистые блоки. Проверьте, что это outerHTML корневого элемента.",
          isParsed: false,
          parsedNodes: [],
          blocks: [],
          totalParsedNodes: 0,
        }));
        return;
      }

      const extracted = extractHtmlBlocks(parsed.nodes);

      setState((prev) => ({
        ...prev,
        parsedNodes: parsed.nodes,
        blocks: extracted.blocks,
        totalParsedNodes: extracted.totalNodes,
        extractedScripts: parsed.extractedScripts,
        extractedScss: parsed.extractedScss,
        isParsed: true,
        parseError: null,
        error: null,
        status: null,
      }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        parseError:
          err instanceof Error ? err.message : "Ошибка разбора HTML",
        isParsed: false,
      }));
    }
  }, [state.html]);

  const runPipeline = useCallback(async (): Promise<boolean> => {
    if (runningRef.current) return false;

    const current = state;
    if (!current.isParsed || current.parsedNodes.length === 0) {
      setState((prev) => ({
        ...prev,
        error: "Сначала разберите HTML (шаг 1) — нажмите «Разобрать».",
      }));
      return false;
    }

    runningRef.current = true;
    setState((prev) => ({
      ...prev,
      isRunning: true,
      progress: 8,
      stepText: "Сбор container-боксов…",
      error: null,
      status: null,
    }));

    try {
      const containerWidth =
        current.screenshotSize.width > 0
          ? current.screenshotSize.width
          : DEFAULT_CONTAINER_WIDTH;

      const containerBoxes = htmlToContainerBoxes(current.parsedNodes);

      const { aiNodes } = htmlToAiLayoutInputNodes(current.parsedNodes, {
        containerBoxes: containerBoxes.map((b) => ({
          id: b.id,
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
        })),
      });

      if (aiNodes.length === 0) {
        throw new Error(
          "Не удалось извлечь доноров (text / image / svg / action) из HTML.",
        );
      }

      if (mountedRef.current) {
        setState((prev) => ({
          ...prev,
          progress: 24,
          stepText: `Найдено ${aiNodes.length} доноров. Подготовка ручного скелета…`,
        }));
      }

      const manualSkeleton = buildManualSkeletonFromBoxes({
        manualBoxes: current.manualBoxes ?? [],
        aiNodes,
      });

      if (mountedRef.current) {
        setState((prev) => ({
          ...prev,
          progress: 32,
          stepText:
            manualSkeleton.length > 0
              ? `Ручной скелет: ${manualSkeleton.length} рам. Запуск AI-лейаута…`
              : "Ручной скелет не задан. Запуск AI-лейаута (полный автолейаут)…",
        }));
      }

      const { donorsById, donorsSnapshotById } = htmlToDonors(
        current.parsedNodes,
        {
          containerBoxes: containerBoxes.map((b) => ({
            id: b.id,
            x: b.x,
            y: b.y,
            width: b.width,
            height: b.height,
            style: b.style,
            className: b.className,
          })),
        },
      );

      const layoutRes = await generateWireframeLayoutAction({
        nodes: aiNodes,
        containerWidth,
        previewImage: current.screenshotDataUrl || undefined,
        annotatedPreviewImage: undefined,
        containerBoxes: containerBoxes.map((b) => ({
          id: b.id,
          name: b.name,
          x: b.x,
          y: b.y,
          w: b.width,
          h: b.height,
          styleSummary: b.style,
        })),
        manualSkeleton:
          manualSkeleton.length > 0 ? manualSkeleton : undefined,
        sectionContext: current.sectionContext,
        matchLibrary: true,
      });

      if (
        !layoutRes.success ||
        !layoutRes.groups ||
        layoutRes.groups.length === 0
      ) {
        throw new Error(layoutRes.error || "AI-лейаут не вернул группы.");
      }

      if (mountedRef.current) {
        setState((prev) => ({
          ...prev,
          progress: 62,
          stepText: `AI-лейаут: ${layoutRes.groups!.length} групп. Композит секции…`,
        }));
      }

      const composed = await composeFigmaSectionAction({
        sectionName: current.sectionName || "HTML Section",
        sectionStyle: "",
        sectionClass: "",
        groups: layoutRes.groups,
        donorsById: donorsById as never,
        donorsSnapshotById,
        containerBoxes: containerBoxes.map((b) => ({
          id: b.id,
          name: b.name,
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          style: b.style,
          className: b.className,
        })),
      });

      if (!composed.success || !composed.nodes || composed.nodes.length === 0) {
        throw new Error(composed.error || "Композит секции не вернул узлы.");
      }

      if (mountedRef.current) {
        setState((prev) => ({
          ...prev,
          progress: 88,
          stepText: "Отправка на канвас /plaza…",
        }));
      }

      await appendNodesToTree(composed.nodes);

      if (mountedRef.current) {
        setState((prev) => ({
          ...prev,
          isRunning: false,
          progress: 100,
          stepText: "Готово!",
          status: `Секция «${current.sectionName}» собрана (${composed.nodes!.length} узлов) и добавлена на канвас.`,
        }));
      }

      return true;
    } catch (err) {
      if (mountedRef.current) {
        setState((prev) => ({
          ...prev,
          isRunning: false,
          progress: 0,
          stepText: "",
          error: err instanceof Error ? err.message : "Ошибка HTML-импорта",
        }));
      }
      return false;
    } finally {
      runningRef.current = false;
    }
  }, [
    state.parsedNodes,
    state.isParsed,
    state.screenshotDataUrl,
    state.screenshotSize,
    state.manualBoxes,
    state.sectionName,
    state.sectionContext,
  ]);

  return {
    state,
    setHtml,
    setScreenshotDataUrl,
    setScreenshotSize,
    setSectionName,
    setSectionContext,
    setManualBoxes,
    clearManualBoxes,
    reset,
    parse,
    runPipeline,
  };
}