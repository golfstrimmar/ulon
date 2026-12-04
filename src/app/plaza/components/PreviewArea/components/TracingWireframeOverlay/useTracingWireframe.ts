"use client";

import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  collectAllDescendantKeys,
  findNodeInTree,
  isSyntheticNodeClass,
  removeNodesByKeys,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  getGlobalScss,
  saveGlobalScss,
  getPixelPerfectSettings,
} from "@/store/htmlStorage";
import { updateClassInGlobalScss } from "@/lib/scssCompiler";
import {
  getColorVariables,
  embedColorVariablesIntoScss,
} from "@/store/figmaColorStorage";
import { buildColorMap } from "@/app/design/models/figmaTextNode.model";
import {
  compileWireframeBoxesToTree,
  buildWireframeBoxesFromTree,
  countFigmaNodesInTree,
  applySectionClassAndExtractScss,
  type ListDirection,
  type ListItemPreset,
  type OverlayMetrics,
  type WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";
import {
  prepareAiLayoutInput,
  buildWireframeBoxesFromAiPlan,
  findFigmaPreviewImage,
  compressPreviewImageForAi,
} from "@/app/plaza/components/PreviewArea/models/wireframeAiBuilder";
import { generateWireframeLayoutAction } from "@/actions/generateWireframeLayoutAction";

const SNAP_GRID = 8;

interface UseTracingWireframeParams {
  viewportWidth: number | string;
  boxes: WireframeBox[];
  setBoxes: React.Dispatch<React.SetStateAction<WireframeBox[]>>;
  selectedBoxId: string | null;
  setSelectedBoxId: React.Dispatch<React.SetStateAction<string | null>>;
  overlayMetrics?: OverlayMetrics;
  onClose: () => void;
}

export function useTracingWireframe({
  viewportWidth,
  boxes,
  setBoxes,
  selectedBoxId,
  setSelectedBoxId,
  overlayMetrics,
  onClose,
}: UseTracingWireframeParams) {
  const [isDrawing, setIsDrawing] = useState(false);
  const [useSnap, setUseSnap] = useState(true);
  const [figmaScaleMode, setFigmaScaleMode] = useState<"auto" | "1x" | "2x">(
    "auto",
  );
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [isAiTracing, setIsAiTracing] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [sectionClassInput, setSectionClassInput] = useState("");
  const [isCommitting, setIsCommitting] = useState(false);

  const [currentBox, setCurrentBox] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentJson = useCanvasStore((s) => s.currentJson);
  const armedDonorKey = useCanvasStore((s) => s.armedDonorKey);
  const setArmedDonorKey = useCanvasStore((s) => s.setArmedDonorKey);

  useEffect(() => {
    setMounted(true);
  }, []);

  const figmaNodesCount = useMemo(
    () => countFigmaNodesInTree(currentJson),
    [currentJson],
  );

  const donorNodeByKey = useMemo(() => {
    const map = new Map<string, HtmlNode>();
    for (const box of boxes) {
      if (box.donorKey) {
        const found = findNodeInTree(currentJson, box.donorKey);
        if (found) map.set(box.donorKey, found);
      }
    }
    return map;
  }, [boxes, currentJson]);

  const ulBoxes = useMemo(() => {
    return boxes.filter((box) => {
      const donor = box.donorKey ? donorNodeByKey.get(box.donorKey) : null;
      const effectiveTag = (box.tag || donor?.tag || "").trim().toLowerCase();
      return effectiveTag === "ul";
    });
  }, [boxes, donorNodeByKey]);

  const configuredUlCount = useMemo(
    () =>
      ulBoxes.filter(
        (b) =>
          (b.listItemPreset && b.listItemPreset !== "none") ||
          (b.listDirection && b.listDirection !== "auto"),
      ).length,
    [ulBoxes],
  );

  const snap = useCallback(
    (val: number) =>
      useSnap ? Math.round(val / SNAP_GRID) * SNAP_GRID : Math.round(val),
    [useSnap],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || isClassModalOpen || isListModalOpen) return;
      const target = e.target as HTMLElement;
      if (target.closest("[data-wireframe-ui]")) return;

      const container = containerRef.current;
      if (!container) return;

      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {}

      const rect = container.getBoundingClientRect();
      const x = snap(e.clientX - rect.left);
      const y = snap(e.clientY - rect.top);

      setIsDrawing(true);
      setCurrentBox({ startX: x, startY: y, curX: x, curY: y });
      setSelectedBoxId(null);
    },
    [isClassModalOpen, isListModalOpen, snap, setSelectedBoxId],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDrawing || !currentBox || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const curX = snap(e.clientX - rect.left);
      const curY = snap(e.clientY - rect.top);
      setCurrentBox((prev) => (prev ? { ...prev, curX, curY } : null));
    },
    [isDrawing, currentBox, snap],
  );

  const finishDrawing = useCallback(
    (e?: React.PointerEvent<HTMLDivElement>) => {
      if (e) {
        try {
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {}
      }

      if (!isDrawing || !currentBox) return;
      setIsDrawing(false);

      const x = Math.min(currentBox.startX, currentBox.curX);
      const y = Math.min(currentBox.startY, currentBox.curY);
      const width = Math.abs(currentBox.curX - currentBox.startX);
      const height = Math.abs(currentBox.curY - currentBox.startY);

      setCurrentBox(null);

      if (width >= 16 && height >= 16) {
        const currentArmed = useCanvasStore.getState().armedDonorKey;
        const newBox: WireframeBox = {
          id: `box_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          x,
          y,
          width,
          height,
          tag: "",
          donorKey: currentArmed || undefined,
        };
        if (currentArmed) setArmedDonorKey(null);
        setBoxes((prev) => [...prev, newBox]);
        setSelectedBoxId(newBox.id);
      }
    },
    [isDrawing, currentBox, setArmedDonorKey, setBoxes, setSelectedBoxId],
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {}
      setIsDrawing(false);
      setCurrentBox(null);
    },
    [],
  );

  const collectExistingDonorKeys = useCallback(() => {
    const existingDonorKeys = new Set<string>();
    for (const b of boxes) {
      if (b.donorKey) existingDonorKeys.add(b.donorKey);
      if (b.consumedDonorKeys) {
        for (const ck of b.consumedDonorKeys) existingDonorKeys.add(ck);
      }
    }
    return existingDonorKeys;
  }, [boxes]);

  const handleAutoTraceFigma = useCallback(() => {
    const containerWidth =
      containerRef.current?.clientWidth ||
      (typeof viewportWidth === "number" ? viewportWidth : 1440);

    const autoBoxes = buildWireframeBoxesFromTree(currentJson, {
      containerWidth,
      overlayMetrics,
      scaleMode: figmaScaleMode,
      existingDonorKeys: collectExistingDonorKeys(),
    });

    if (autoBoxes.length === 0) return;

    setBoxes((prev) => [...prev, ...autoBoxes]);
    setSelectedBoxId(autoBoxes[0].id);
  }, [
    viewportWidth,
    currentJson,
    overlayMetrics,
    figmaScaleMode,
    collectExistingDonorKeys,
    setBoxes,
    setSelectedBoxId,
  ]);

  const handleAiTraceFigma = useCallback(async () => {
    if (isAiTracing) return;

    const containerWidth =
      containerRef.current?.clientWidth ||
      (typeof viewportWidth === "number" ? viewportWidth : 1440);
    const existingDonorKeys = collectExistingDonorKeys();

    const aiNodes = prepareAiLayoutInput(currentJson, {
      containerWidth,
      overlayMetrics,
      scaleMode: figmaScaleMode,
      existingDonorKeys,
    });

    if (aiNodes.length === 0) return;

    const store = useCanvasStore.getState();
    setIsAiTracing(true);
    try {
      let rawPreviewImage = findFigmaPreviewImage(
        currentJson,
        existingDonorKeys,
      );
      if (!rawPreviewImage && overlayMetrics?.overlayImage) {
        rawPreviewImage = overlayMetrics.overlayImage;
      }
      if (!rawPreviewImage) {
        try {
          const pp = await getPixelPerfectSettings();
          if (pp?.image) rawPreviewImage = pp.image;
        } catch {}
      }

      const previewImage = await compressPreviewImageForAi(rawPreviewImage);

      const res = await generateWireframeLayoutAction({
        nodes: aiNodes,
        containerWidth,
        previewImage,
      });

      if (!res.success || !res.groups || res.groups.length === 0) {
        store.showHud(
          res.error || "AI не смог разобрать структуру секции",
          "warning",
        );
        return;
      }

      const aiBoxes = buildWireframeBoxesFromAiPlan(currentJson, res.groups, {
        containerWidth,
        overlayMetrics,
        scaleMode: figmaScaleMode,
        existingDonorKeys,
      });

      if (aiBoxes.length === 0) return;

      setBoxes((prev) => [...prev, ...aiBoxes]);
      setSelectedBoxId(aiBoxes[0].id);
      store.showHud(
        `AI разметил ${aiBoxes.length} блоков (включая списки)`,
        "success",
      );
    } catch (err: unknown) {
      console.error("[TracingWireframeOverlay] AI Trace error:", err);
      const msg = err instanceof Error ? err.message : "Ошибка AI разметки";
      store.showHud(msg, "warning");
    } finally {
      setIsAiTracing(false);
    }
  }, [
    isAiTracing,
    viewportWidth,
    collectExistingDonorKeys,
    currentJson,
    overlayMetrics,
    figmaScaleMode,
    setBoxes,
    setSelectedBoxId,
  ]);

  const deleteBox = useCallback(
    (id: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setBoxes((prev) => prev.filter((b) => b.id !== id));
      if (selectedBoxId === id) setSelectedBoxId(null);
    },
    [selectedBoxId, setBoxes, setSelectedBoxId],
  );

  const updateBoxTag = useCallback(
    (id: string, tag: string) => {
      setBoxes((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                tag,
                listItemPreset: tag === "ul" ? b.listItemPreset : undefined,
                listDirection: tag === "ul" ? b.listDirection : undefined,
              }
            : b,
        ),
      );
    },
    [setBoxes],
  );

  const updateBoxListPreset = useCallback(
    (id: string, preset: ListItemPreset) => {
      setBoxes((prev) =>
        prev.map((b) =>
          b.id === id
            ? { ...b, listItemPreset: preset === "none" ? undefined : preset }
            : b,
        ),
      );
    },
    [setBoxes],
  );

  const applyListPresetToAll = useCallback(
    (preset: ListItemPreset) => {
      const ulIds = new Set(ulBoxes.map((b) => b.id));
      setBoxes((prev) =>
        prev.map((b) =>
          ulIds.has(b.id)
            ? { ...b, listItemPreset: preset === "none" ? undefined : preset }
            : b,
        ),
      );
    },
    [ulBoxes, setBoxes],
  );

  const updateBoxListDirection = useCallback(
    (id: string, direction: ListDirection) => {
      setBoxes((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                listDirection: direction === "auto" ? undefined : direction,
              }
            : b,
        ),
      );
    },
    [setBoxes],
  );

  const applyListDirectionToAll = useCallback(
    (direction: ListDirection) => {
      const ulIds = new Set(ulBoxes.map((b) => b.id));
      setBoxes((prev) =>
        prev.map((b) =>
          ulIds.has(b.id)
            ? {
                ...b,
                listDirection: direction === "auto" ? undefined : direction,
              }
            : b,
        ),
      );
    },
    [ulBoxes, setBoxes],
  );

  const toggleBoxFlex = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setBoxes((prev) =>
        prev.map((b) => {
          if (b.id !== id) return b;
          const currentStyle = b.style || "";
          const hasFlex = /display\s*:\s*flex/i.test(currentStyle);
          if (hasFlex) {
            const cleaned = currentStyle
              .replace(/display\s*:\s*flex\s*;?/gi, "")
              .replace(/flex-direction\s*:\s*row\s*;?/gi, "")
              .replace(/align-items\s*:\s*[^;]+;?/gi, "")
              .replace(/gap\s*:\s*[^;]+;?/gi, "")
              .trim();
            return { ...b, style: cleaned || undefined };
          }
          const prefix = currentStyle
            ? `${currentStyle.replace(/;?$/, ";")} `
            : "";
          return {
            ...b,
            tag: b.tag || "div",
            style:
              `${prefix}display: flex; flex-direction: row; align-items: flex-start;`.trim(),
          };
        }),
      );
    },
    [setBoxes],
  );

  const detachBoxDonor = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setBoxes((prev) =>
        prev.map((b) => (b.id === id ? { ...b, donorKey: undefined } : b)),
      );
    },
    [setBoxes],
  );

  const assignArmedDonorToBox = useCallback(
    (boxId: string) => {
      if (armedDonorKey) {
        setBoxes((prev) =>
          prev.map((b) =>
            b.id === boxId ? { ...b, donorKey: armedDonorKey } : b,
          ),
        );
        setArmedDonorKey(null);
      }
      setSelectedBoxId(boxId);
    },
    [armedDonorKey, setArmedDonorKey, setBoxes, setSelectedBoxId],
  );

  const executeCommit = useCallback(
    async (sectionClassName: string) => {
      if (boxes.length === 0 || isCommitting) return;
      setIsCommitting(true);

      try {
        const store = useCanvasStore.getState();
        const currentTree = store.currentJson;

        const usedDonorKeys = new Set<string>();
        const donorMap = new Map<string, HtmlNode>();
        const donorSyntheticClasses = new Set<string>();

        const collectDonorSynthetic = (n: HtmlNode) => {
          (n.class || "")
            .trim()
            .split(/\s+/)
            .filter((c) => c && isSyntheticNodeClass(c))
            .forEach((c) => donorSyntheticClasses.add(c));
          if (Array.isArray(n.children)) {
            n.children.forEach(collectDonorSynthetic);
          }
        };

        for (const box of boxes) {
          if (box.donorKey) {
            const donorNode = findNodeInTree(currentTree, box.donorKey);
            if (donorNode) {
              donorMap.set(box.donorKey, donorNode);
              usedDonorKeys.add(box.donorKey);
              collectDonorSynthetic(donorNode);
            }
          }
          if (box.consumedDonorKeys) {
            for (const ck of box.consumedDonorKeys) {
              usedDonorKeys.add(ck);
            }
          }
        }

        let generatedNodes = compileWireframeBoxesToTree(boxes, donorMap);

        if (generatedNodes.length === 0) {
          store.showHud("Compilation produced empty tree — aborted.", "warning");
          setIsCommitting(false);
          return;
        }

        let generatedClassesCount = 0;
        const pendingScssMap = new Map<string, string>();
        let colorVarsForEmbed: string[] = [];

        if (sectionClassName.trim()) {
          colorVarsForEmbed = await getColorVariables().catch(() => []);
          const colorMap = buildColorMap(colorVarsForEmbed || []);

          const { nodes: bemNodes, classStylesMap } =
            applySectionClassAndExtractScss(
              generatedNodes,
              sectionClassName,
              colorMap,
            );
          generatedNodes = bemNodes;
          generatedClassesCount = classStylesMap.size;
          classStylesMap.forEach((v, k) => pendingScssMap.set(k, v));
        }

        const treeWithoutDonors =
          usedDonorKeys.size > 0
            ? removeNodesByKeys(currentTree, usedDonorKeys)
            : currentTree;

        const nextTree = [...treeWithoutDonors, ...generatedNodes];

        if (pendingScssMap.size > 0 || donorSyntheticClasses.size > 0) {
          const rawScss = (await getGlobalScss().catch(() => "")) || "";
          let currentScss = rawScss;

          if (colorVarsForEmbed.length > 0) {
            currentScss = embedColorVariablesIntoScss(
              currentScss,
              colorVarsForEmbed,
            );
          }

          for (const [cls, scssProps] of pendingScssMap.entries()) {
            const fullSnippet = `.${cls} {\n${scssProps}\n}`;
            currentScss = updateClassInGlobalScss(currentScss, cls, fullSnippet);
          }

          if (donorSyntheticClasses.size > 0) {
            const usedInNextTree = new Set<string>();
            const collectUsed = (list: HtmlNode[]) => {
              for (const n of list) {
                (n.class || "")
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .forEach((c) => usedInNextTree.add(c));
                if (Array.isArray(n.children)) collectUsed(n.children);
              }
            };
            collectUsed(nextTree);

            for (const synCls of donorSyntheticClasses) {
              if (!usedInNextTree.has(synCls)) {
                currentScss = updateClassInGlobalScss(currentScss, synCls, "");
              }
            }
          }

          if (currentScss !== rawScss) {
            await saveGlobalScss(currentScss);
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("plaza-styles-updated", { detail: currentScss }),
              );
            }
          }
        }

        if (store.isSplit) {
          const newKeys: string[] = [];
          for (const node of generatedNodes) {
            newKeys.push(...collectAllDescendantKeys(node));
          }
          store.setRightKeys((prev) => {
            const next = new Set(prev);
            usedDonorKeys.forEach((k) => next.delete(k));
            newKeys.forEach((k) => next.add(k));
            return next;
          });
          store.showHud(
            `Created ${boxes.length} frame(s)${
              generatedClassesCount > 0
                ? ` + ${generatedClassesCount} SCSS class(es)`
                : ""
            } in Template Pane 2!`,
            "success",
          );
        } else {
          store.showHud(
            `Created ${boxes.length} frame(s)${
              generatedClassesCount > 0
                ? ` + ${generatedClassesCount} SCSS class(es)`
                : ""
            } on Canvas!`,
            "success",
          );
        }

        setArmedDonorKey(null);
        setIsListModalOpen(false);
        setBoxes([]);
        setSelectedBoxId(null);
        setIsClassModalOpen(false);
        setSectionClassInput("");
        await store.persist(nextTree);
        onClose();
      } catch (err) {
        console.error("[TracingWireframeOverlay] Commit error:", err);
      } finally {
        setIsCommitting(false);
      }
    },
    [boxes, isCommitting, setArmedDonorKey, setBoxes, setSelectedBoxId, onClose],
  );

  const handleOpenCommitModal = useCallback(() => {
    if (boxes.length === 0) return;
    setIsListModalOpen(false);
    setSectionClassInput("");
    setIsClassModalOpen(true);
  }, [boxes.length]);

  const handleClearAll = useCallback(() => {
    setIsListModalOpen(false);
    setBoxes([]);
    setSelectedBoxId(null);
  }, [setBoxes, setSelectedBoxId]);

  const handleExit = useCallback(() => {
    setIsListModalOpen(false);
    setArmedDonorKey(null);
    onClose();
  }, [setArmedDonorKey, onClose]);

  return {
    containerRef,
    mounted,
    useSnap,
    setUseSnap,
    figmaScaleMode,
    setFigmaScaleMode,
    isListModalOpen,
    setIsListModalOpen,
    isAiTracing,
    isClassModalOpen,
    setIsClassModalOpen,
    sectionClassInput,
    setSectionClassInput,
    isCommitting,
    currentBox,
    figmaNodesCount,
    donorNodeByKey,
    ulBoxes,
    configuredUlCount,
    handlePointerDown,
    handlePointerMove,
    finishDrawing,
    handlePointerCancel,
    handleAutoTraceFigma,
    handleAiTraceFigma,
    deleteBox,
    updateBoxTag,
    updateBoxListPreset,
    applyListPresetToAll,
    updateBoxListDirection,
    applyListDirectionToAll,
    toggleBoxFlex,
    detachBoxDonor,
    assignArmedDonorToBox,
    executeCommit,
    handleOpenCommitModal,
    handleClearAll,
    handleExit,
  };
}
