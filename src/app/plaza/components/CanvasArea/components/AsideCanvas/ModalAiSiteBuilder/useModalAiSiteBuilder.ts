"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  generateAiSectionAction,
  type SectionType,
} from "@/actions/generateAiSiteAction";
import { generateAiHeroAction } from "@/actions/generateAiHeroAction";
import { generateAiHeaderAction } from "@/actions/generateAiHeaderAction";
import { generateAiFooterAction } from "@/actions/generateAiFooterAction";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/footerTemplateBuilder";
import { clearColorVariables } from "@/store/figmaColorStorage";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping/store/useThemeMappingStore";
import {
  LANDING_BLOCK_CATALOG,
  LANDING_BLUEPRINT_PRESETS,
  createBlueprintBlock,
  type ArchetypeId,
  type BlueprintBlockItem,
  type LandingBlockType,
} from "./aiSiteBuilderPresets";

export interface UseModalAiSiteBuilderOptions {
  open: boolean;
  onClose: () => void;
}

type ActionResultShape = {
  ok?: boolean;
  success?: boolean;
  nodes?: unknown[];
  error?: string;
};

const SINGLETON_CHROME_TYPES = new Set<LandingBlockType>(["header", "footer"]);

function getBlockLabel(type: LandingBlockType): string {
  return (
    LANDING_BLOCK_CATALOG.find((item) => item.type === type)?.label ?? type
  );
}

function isScriptNode(node: unknown): node is Record<string, unknown> {
  if (!node || typeof node !== "object") return false;
  const tag = String((node as Record<string, unknown>).tag ?? "").toLowerCase();
  return tag === "script";
}

function getScriptDedupKey(node: Record<string, unknown>): string | null {
  const attrs = (node.attrs ?? node.attributes) as
    Record<string, unknown> | undefined;
  const src = typeof attrs?.src === "string" ? attrs.src.trim() : "";
  if (src) return `src:${src}`;

  const body =
    typeof node.text === "string"
      ? node.text
      : typeof node.content === "string"
        ? node.content
        : typeof node.innerHTML === "string"
          ? node.innerHTML
          : "";
  const normalized = body.replace(/\s+/g, " ").trim();
  if (normalized) return `inline:${normalized}`;

  return null;
}

function dedupeScriptNodes(nodes: unknown[]): unknown[] {
  const seenScripts = new Set<string>();
  const result: unknown[] = [];

  for (const node of nodes) {
    if (isScriptNode(node)) {
      const key = getScriptDedupKey(node);
      if (key) {
        if (seenScripts.has(key)) continue;
        seenScripts.add(key);
      }
    }
    result.push(node);
  }

  return result;
}

function extractNodes(result: unknown, label: string): unknown[] {
  if (!result || typeof result !== "object") {
    throw new Error(`Пустой ответ при генерации блока «${label}».`);
  }
  const shape = result as ActionResultShape;
  if (shape.ok === false || shape.success === false) {
    throw new Error(shape.error || `Не удалось сгенерировать блок «${label}».`);
  }
  return Array.isArray(shape.nodes) ? shape.nodes : [];
}

function buildBlockPrompt(
  basePrompt: string,
  item: BlueprintBlockItem,
): string {
  const parts: string[] = [basePrompt.trim()];

  const customNote = item.customNote?.trim();
  if (customNote) {
    parts.push(`Block requirements: ${customNote}`);
  }

  if (item.type === "hero" && item.heroAsSlider) {
    parts.push("— render as a 3-slide hero slider");
  }

  return parts.filter(Boolean).join("\n");
}

function getSmartInsertIndex(
  list: BlueprintBlockItem[],
  type: LandingBlockType,
): number {
  if (type === "header") return 0;
  if (type === "footer") return list.length;

  const footerIndex = list.findIndex((item) => item.type === "footer");
  return footerIndex >= 0 ? footerIndex : list.length;
}

function instantiatePresetBlocks(presetId: string): BlueprintBlockItem[] {
  const preset = LANDING_BLUEPRINT_PRESETS.find((p) => p.id === presetId);
  if (!preset) return [];

  return preset.blocks.map((entry) => {
    if (typeof entry === "string") {
      return createBlueprintBlock(entry as LandingBlockType);
    }
    return createBlueprintBlock(entry.type, entry);
  });
}

function buildInitialBlueprint(): BlueprintBlockItem[] {
  const defaultPreset = LANDING_BLUEPRINT_PRESETS[0];
  if (defaultPreset) {
    return instantiatePresetBlocks(defaultPreset.id);
  }
  return [
    createBlueprintBlock("header"),
    createBlueprintBlock("hero"),
    createBlueprintBlock("services"),
    createBlueprintBlock("cta"),
    createBlueprintBlock("footer"),
  ];
}

export function useModalAiSiteBuilder({
  open,
  onClose,
}: UseModalAiSiteBuilderOptions) {
  const [archetype, setArchetype] = useState<ArchetypeId>("landing");
  const [prompt, setPrompt] = useState<string>("");
  const [blueprint, setBlueprint] = useState<BlueprintBlockItem[]>(() =>
    buildInitialBlueprint(),
  );
  const [selectedBlockUid, setSelectedBlockUid] = useState<string | null>(
    () => blueprint[1]?.uid ?? blueprint[0]?.uid ?? null,
  );
  const [clearCanvasFirst, setClearCanvasFirst] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [stepText, setStepText] = useState<string>("");
  const [progress, setProgress] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onClose]);

  const selectedBlock = useMemo(
    () => blueprint.find((item) => item.uid === selectedBlockUid) ?? null,
    [blueprint, selectedBlockUid],
  );

  useEffect(() => {
    if (
      selectedBlockUid &&
      !blueprint.some((item) => item.uid === selectedBlockUid)
    ) {
      setSelectedBlockUid(blueprint[0]?.uid ?? null);
    }
  }, [blueprint, selectedBlockUid]);

  const handleToggleType = useCallback((type: LandingBlockType) => {
    setError(null);
    setBlueprint((prev) => {
      const hasType = prev.some((item) => item.type === type);
      if (hasType) {
        return prev.filter((item) => item.type !== type);
      }
      const created = createBlueprintBlock(type);
      const insertIndex = getSmartInsertIndex(prev, type);
      const next = [...prev];
      next.splice(insertIndex, 0, created);
      setSelectedBlockUid(created.uid);
      return next;
    });
  }, []);

  const handleAddBlock = useCallback((type: LandingBlockType) => {
    setError(null);
    setBlueprint((prev) => {
      if (SINGLETON_CHROME_TYPES.has(type)) {
        const existing = prev.find((item) => item.type === type);
        if (existing) {
          setSelectedBlockUid(existing.uid);
          return prev;
        }
      }
      const created = createBlueprintBlock(type);
      const insertIndex = getSmartInsertIndex(prev, type);
      const next = [...prev];
      next.splice(insertIndex, 0, created);
      setSelectedBlockUid(created.uid);
      return next;
    });
  }, []);

  const handleSelectTypeOnMap = useCallback((type: LandingBlockType) => {
    setError(null);
    setBlueprint((prev) => {
      const existing = prev.find((item) => item.type === type);
      if (existing) {
        setSelectedBlockUid(existing.uid);
        return prev;
      }
      const created = createBlueprintBlock(type);
      const insertIndex = getSmartInsertIndex(prev, type);
      const next = [...prev];
      next.splice(insertIndex, 0, created);
      setSelectedBlockUid(created.uid);
      return next;
    });
  }, []);

  const handleInsertPaletteBlock = useCallback(
    (type: LandingBlockType, targetIndex: number) => {
      setError(null);
      setBlueprint((prev) => {
        const clamped = Math.max(0, Math.min(targetIndex, prev.length));

        if (SINGLETON_CHROME_TYPES.has(type)) {
          const existingIndex = prev.findIndex((item) => item.type === type);
          if (existingIndex >= 0) {
            const next = [...prev];
            const [moved] = next.splice(existingIndex, 1);
            const adjusted = existingIndex < clamped ? clamped - 1 : clamped;
            next.splice(Math.max(0, Math.min(adjusted, next.length)), 0, moved);
            setSelectedBlockUid(moved.uid);
            return next;
          }
        }

        const created = createBlueprintBlock(type);
        const next = [...prev];
        next.splice(clamped, 0, created);
        setSelectedBlockUid(created.uid);
        return next;
      });
    },
    [],
  );

  const handleReorderBlock = useCallback(
    (sourceUid: string, targetIndex: number) => {
      setBlueprint((prev) => {
        const sourceIndex = prev.findIndex((item) => item.uid === sourceUid);
        if (sourceIndex < 0) return prev;

        const next = [...prev];
        const [moved] = next.splice(sourceIndex, 1);
        const adjusted =
          sourceIndex < targetIndex ? targetIndex - 1 : targetIndex;
        const clamped = Math.max(0, Math.min(adjusted, next.length));
        next.splice(clamped, 0, moved);
        return next;
      });
    },
    [],
  );

  const handleMoveBlock = useCallback(
    (uid: string, direction: "up" | "down") => {
      setBlueprint((prev) => {
        const index = prev.findIndex((item) => item.uid === uid);
        if (index < 0) return prev;

        const swapIndex = direction === "up" ? index - 1 : index + 1;
        if (swapIndex < 0 || swapIndex >= prev.length) return prev;

        const next = [...prev];
        const temp = next[index];
        next[index] = next[swapIndex];
        next[swapIndex] = temp;
        return next;
      });
    },
    [],
  );

  const handleRemoveBlock = useCallback((uid: string) => {
    setBlueprint((prev) => prev.filter((item) => item.uid !== uid));
  }, []);

  const handleUpdateBlock = useCallback(
    (uid: string, patch: Partial<BlueprintBlockItem>) => {
      setBlueprint((prev) =>
        prev.map((item) => (item.uid === uid ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const handleApplyPreset = useCallback((presetId: string) => {
    setError(null);
    const blocks = instantiatePresetBlocks(presetId);
    setBlueprint(blocks);
    const preferred =
      blocks.find((b) => b.type === "hero") ?? blocks[0] ?? null;
    setSelectedBlockUid(preferred?.uid ?? null);
  }, []);

  const handleClearBlueprint = useCallback(() => {
    setError(null);
    setBlueprint([]);
    setSelectedBlockUid(null);
  }, []);

  const handleGenerate = useCallback(async () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError("Опишите тему, продукт или бренд перед генерацией.");
      return;
    }
    if (blueprint.length === 0) {
      setError("Добавьте хотя бы один блок в карту страницы.");
      return;
    }

    setError(null);
    setLoading(true);
    const total = blueprint.length;
    let completed = 0;

    setTotalCount(total);
    setCompletedCount(0);
    setProgress(5);
    setStepText(`Подготовка генерации: 0 / ${total}...`);

    try {
      const themeState = useThemeMappingStore.getState();
      const activeThemeMapping = themeState.isLoaded
        ? themeState.mapping
        : await themeState.init();
      const themeStyle = activeThemeMapping.id;

      const resultsByIndex: unknown[][] = new Array(total).fill([]);
      const concurrency = Math.min(2, total);
      let cursor = 0;

      const runWorker = async () => {
        while (cursor < total) {
          const currentIndex = cursor;
          cursor += 1;

          const item = blueprint[currentIndex];
          const label = getBlockLabel(item.type);
          const blockPrompt = buildBlockPrompt(trimmedPrompt, item);

          if (isMountedRef.current) {
            setStepText(
              `Генерация блока «${label}» (${completed + 1} / ${total})...`,
            );
          }

          let rawResponse: unknown;
          if (item.type === "header") {
            rawResponse = await generateAiHeaderAction({
              prompt: blockPrompt,
              themeStyle,
              themeMapping: activeThemeMapping,
              headerOptions: item.headerOptions ?? DEFAULT_HEADER_OPTIONS,
            });
          } else if (item.type === "footer") {
            rawResponse = await generateAiFooterAction({
              prompt: blockPrompt,
              themeStyle,
              themeMapping: activeThemeMapping,
              footerOptions: item.footerOptions ?? DEFAULT_FOOTER_OPTIONS,
            });
          } else if (item.type === "hero") {
            rawResponse = await generateAiHeroAction({
              prompt: blockPrompt,
              themeStyle,
              themeMapping: activeThemeMapping,
              layoutVariant: item.layoutVariant,
              heroAsSlider: item.heroAsSlider,
            });
          } else {
            rawResponse = await generateAiSectionAction({
              prompt: blockPrompt,
              themeStyle,
              themeMapping: activeThemeMapping,
              sectionType: item.type as SectionType,
              layoutVariant: item.layoutVariant,
              displayMode: item.displayMode ?? "default",
            });
          }

          resultsByIndex[currentIndex] = extractNodes(rawResponse, label);
          completed += 1;

          const nextProgress = Math.min(
            92,
            Math.max(5, Math.round((completed / total) * 92)),
          );

          if (isMountedRef.current) {
            setCompletedCount(completed);
            setProgress(nextProgress);
            setStepText(`Готово блоков: ${completed} / ${total}...`);
          }
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => runWorker()));

      const mergedNodes = dedupeScriptNodes(resultsByIndex.flat());

      if (mergedNodes.length === 0) {
        throw new Error("Не удалось получить узлы ни для одного блока.");
      }

      if (isMountedRef.current) {
        setProgress(96);
        setStepText("Сборка и размещение блоков на канвасе...");
      }

      if (clearCanvasFirst) {
        await useCanvasStore.getState().clearCanvasTree();
        clearColorVariables();
        window.dispatchEvent(
          new CustomEvent("figma_colors:saved", { detail: [] }),
        );
      }

      await useCanvasStore.getState().appendRawNodes(mergedNodes as never);

      if (isMountedRef.current) {
        setProgress(100);
        setStepText("Готово!");
        await new Promise((resolve) => setTimeout(resolve, 160));
      }

      if (isMountedRef.current) {
        setStepText("");
        setProgress(0);
        setCompletedCount(0);
        setTotalCount(0);
        setLoading(false);
        onClose();
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Произошла ошибка при генерации страницы.";
      if (isMountedRef.current) {
        setError(message);
        setStepText("");
        setProgress(0);
        setCompletedCount(0);
        setTotalCount(0);
        setLoading(false);
      }
    }
  }, [prompt, blueprint, clearCanvasFirst, onClose]);

  return {
    archetype,
    setArchetype,
    prompt,
    setPrompt,
    blueprint,
    selectedBlockUid,
    setSelectedBlockUid,
    selectedBlock,
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    progress,
    completedCount,
    totalCount,
    error,
    setError,
    handleToggleType,
    handleAddBlock,
    handleSelectTypeOnMap,
    handleInsertPaletteBlock,
    handleReorderBlock,
    handleMoveBlock,
    handleRemoveBlock,
    handleUpdateBlock,
    handleApplyPreset,
    handleClearBlueprint,
    handleGenerate,
  };
}
