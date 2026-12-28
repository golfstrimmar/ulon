"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { applySectionScopeModifiers } from "@/actions/ai/themeTokens";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/ai/builders/header/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type { CorporateWorkspaceBlockType } from "@/actions/ai/builders/corporate/corporateTypes";
import { generateCorporateArchitectureAction } from "@/actions/corporate/generateCorporateArchitectureAction";
import { generateCorporateSectionAction } from "@/actions/corporate/generateCorporateSectionAction";
import type {
  BgMediaMode,
  MotionLevel,
  ParallaxScope,
  SiteBriefInput,
  SiteLanguage,
  SiteTone,
  VisualDensity,
} from "@/actions/generatePageArchitectureAction";
import { clearColorVariables } from "@/store/figmaColorStorage";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping/store/useThemeMappingStore";
import {
  LANDING_BLOCK_CATALOG,
  type TopicPresetChip,
} from "../aiSiteBuilderPresets";
import {
  CORPORATE_BLOCK_CATALOG,
  createCorporateBlueprintBlock,
  type CorporateBlueprintItem,
} from "./corporatePresets";

const SINGLETON_CHROME = new Set<CorporateWorkspaceBlockType>([
  "header",
  "footer",
]);

function getSmartInsertIndex(
  list: CorporateBlueprintItem[],
  type: CorporateWorkspaceBlockType,
): number {
  if (type === "header") return 0;
  if (type === "footer") return list.length;
  const footerIdx = list.findIndex((item) => item.type === "footer");
  return footerIdx >= 0 ? footerIdx : list.length;
}

function getCorporateLabel(type: CorporateWorkspaceBlockType): string {
  return (
    CORPORATE_BLOCK_CATALOG.find((item) => item.type === type)?.label ??
    LANDING_BLOCK_CATALOG.find((item) => item.type === type)?.label ??
    type
  );
}

function isScriptNode(node: unknown): node is Record<string, unknown> {
  if (!node || typeof node !== "object") return false;
  return (
    String((node as Record<string, unknown>).tag ?? "").toLowerCase() ===
    "script"
  );
}

function getScriptRawBody(node: Record<string, unknown>): string {
  return typeof node.text === "string"
    ? node.text
    : typeof node.content === "string"
      ? node.content
      : typeof node.innerHTML === "string"
        ? node.innerHTML
        : "";
}

function getScriptComponentTag(body: string): string | null {
  const m = /\/\*\s*@component:\s*([^\s*]+)\s*\*\//.exec(body);
  return m ? m[1].trim() : null;
}

function dedupeCorporateScripts(nodes: unknown[]): unknown[] {
  const seenScripts = new Set<string>();
  const seenComponents = new Set<string>();
  const hasInputField = nodes.some(
    (n) =>
      isScriptNode(n) &&
      getScriptComponentTag(getScriptRawBody(n)) === "input-field",
  );
  const result: unknown[] = [];

  for (const node of nodes) {
    if (isScriptNode(node)) {
      const body = getScriptRawBody(node);
      const compTag = getScriptComponentTag(body);

      if (hasInputField && compTag === "search-small") {
        continue;
      }

      if (compTag) {
        if (seenComponents.has(compTag)) continue;
        seenComponents.add(compTag);
      }

      const norm = body
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (norm) {
        if (seenScripts.has(norm)) continue;
        seenScripts.add(norm);
      }
    }
    result.push(node);
  }
  return result;
}

export function useCorporateBuilder({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [usp, setUsp] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState<SiteTone>("editorial");
  const [language, setLanguage] = useState<SiteLanguage>("en");
  const [density, setDensity] = useState<VisualDensity>("rich");
  const [motionLevel, setMotionLevel] = useState<MotionLevel>("expressive");
  const [parallaxScope, setParallaxScope] =
    useState<ParallaxScope>("hero-only");
  const [bgMediaMode, setBgMediaMode] = useState<BgMediaMode>("hero-only");

  const [blueprint, setBlueprint] = useState<CorporateBlueprintItem[]>(() => [
    createCorporateBlueprintBlock("header"),
    createCorporateBlueprintBlock("corp-hero"),
    createCorporateBlueprintBlock("about-mission"),
    createCorporateBlueprintBlock("portfolio-showcase"),
    createCorporateBlueprintBlock("practice-areas"),
    createCorporateBlueprintBlock("leadership"),
    createCorporateBlueprintBlock("offices-contact"),
    createCorporateBlueprintBlock("footer"),
  ]);

  const [selectedBlockUid, setSelectedBlockUid] = useState<string | null>(
    () => blueprint[1]?.uid ?? null,
  );
  const [clearCanvasFirst, setClearCanvasFirst] = useState(true);
  const [loading, setLoading] = useState(false);
  const [stepText, setStepText] = useState("");
  const [progress, setProgress] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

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

  const applyTopicPreset = useCallback((chip: TopicPresetChip | null) => {
    setError(null);
    if (!chip) {
      setPrompt("");
      setUsp("");
      setAudience("");
      return;
    }
    setPrompt(chip.prompt);
    setUsp(chip.usp ?? "");
    setAudience(chip.audience ?? "");
    if (chip.tone) setTone(chip.tone);
  }, []);

  const handleToggleType = useCallback((type: CorporateWorkspaceBlockType) => {
    setError(null);
    setBlueprint((prev) => {
      if (prev.some((item) => item.type === type)) {
        return prev.filter((item) => item.type !== type);
      }
      const created = createCorporateBlueprintBlock(type);
      const next = [...prev];
      next.splice(getSmartInsertIndex(prev, type), 0, created);
      setSelectedBlockUid(created.uid);
      return next;
    });
  }, []);

  const handleAddBlock = useCallback((type: CorporateWorkspaceBlockType) => {
    setError(null);
    setBlueprint((prev) => {
      if (SINGLETON_CHROME.has(type)) {
        const existing = prev.find((item) => item.type === type);
        if (existing) {
          setSelectedBlockUid(existing.uid);
          return prev;
        }
      }
      const created = createCorporateBlueprintBlock(type);
      const next = [...prev];
      next.splice(getSmartInsertIndex(prev, type), 0, created);
      setSelectedBlockUid(created.uid);
      return next;
    });
  }, []);

  const handleSelectTypeOnMap = useCallback(
    (type: CorporateWorkspaceBlockType) => {
      setError(null);
      setBlueprint((prev) => {
        const existing = prev.find((item) => item.type === type);
        if (existing) {
          setSelectedBlockUid(existing.uid);
          return prev;
        }
        const created = createCorporateBlueprintBlock(type);
        const next = [...prev];
        next.splice(getSmartInsertIndex(prev, type), 0, created);
        setSelectedBlockUid(created.uid);
        return next;
      });
    },
    [],
  );

  const handleMoveBlock = useCallback(
    (uid: string, direction: "up" | "down") => {
      setBlueprint((prev) => {
        const idx = prev.findIndex((b) => b.uid === uid);
        if (idx < 0) return prev;
        const swapIdx = direction === "up" ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= prev.length) return prev;
        const next = [...prev];
        const tmp = next[idx];
        next[idx] = next[swapIdx];
        next[swapIdx] = tmp;
        return next;
      });
    },
    [],
  );

  const handleRemoveBlock = useCallback((uid: string) => {
    setBlueprint((prev) => prev.filter((item) => item.uid !== uid));
  }, []);

  const handleUpdateBlock = useCallback(
    (uid: string, patch: Partial<CorporateBlueprintItem>) => {
      setBlueprint((prev) =>
        prev.map((item) => (item.uid === uid ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const handleClearBlueprint = useCallback(() => {
    setError(null);
    setBlueprint([]);
    setSelectedBlockUid(null);
  }, []);

  const handleGenerate = useCallback(async () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError("Опишите компанию, студию или портфолио перед генерацией.");
      return;
    }
    if (blueprint.length === 0) {
      setError("Добавьте хотя бы один корпоративный блок в карту страницы.");
      return;
    }

    setError(null);
    setLoading(true);
    const total = blueprint.length;
    let completed = 0;

    setTotalCount(total);
    setCompletedCount(0);
    setProgress(5);
    setStepText("Корпоративный архитектор выстраивает структуру и якоря...");

    try {
      const themeState = useThemeMappingStore.getState();
      const activeThemeMapping = themeState.isLoaded
        ? themeState.mapping
        : await themeState.init();
      const themeStyle = activeThemeMapping.id;

      const brief: SiteBriefInput = {
        prompt: trimmedPrompt,
        usp: usp.trim(),
        audience: audience.trim(),
        tone,
        language,
        density,
        motionLevel,
        parallaxScope,
        bgMediaMode,
      };

      const architecture = await generateCorporateArchitectureAction({
        brief,
        sections: blueprint.map((b) => ({
          uid: b.uid,
          type: b.type,
          customNote: b.customNote,
        })),
      });

      const slotByUid = new Map(architecture.sections.map((s) => [s.uid, s]));

      const editorialOrderByUid = new Map<string, number>();
      let edCounter = 0;
      for (const b of blueprint) {
        if (
          b.type !== "header" &&
          b.type !== "footer" &&
          b.type !== "corp-hero" &&
          b.type !== "hero"
        ) {
          edCounter += 1;
          editorialOrderByUid.set(b.uid, edCounter);
        }
      }

      if (isMountedRef.current) {
        setProgress(14);
        setStepText(
          `Бренд «${architecture.brandName}» готов. Генерируем секции (0 / ${total})...`,
        );
      }

      const resultsByIndex: unknown[][] = new Array(total).fill([]);
      const concurrency = Math.min(2, total);
      let cursor = 0;

      const runWorker = async () => {
        while (cursor < total) {
          const currentIdx = cursor;
          cursor += 1;

          const item = blueprint[currentIdx];
          const slot = slotByUid.get(item.uid);
          const label = getCorporateLabel(item.type);
          const blockPrompt = item.customNote?.trim()
            ? `${trimmedPrompt}\nBlock requirements: ${item.customNote.trim()}`
            : trimmedPrompt;

          if (isMountedRef.current) {
            setStepText(
              `Генерация секции «${label}» (${completed + 1} / ${total})...`,
            );
          }

          const res = await generateCorporateSectionAction({
            prompt: blockPrompt,
            themeStyle,
            themeMapping: activeThemeMapping,
            sectionType: item.type,
            layoutVariant: item.layoutVariant,
            displayMode: item.displayMode,
            heroAsSlider: item.heroAsSlider,
            sectionIndex: editorialOrderByUid.get(item.uid) ?? currentIdx + 1,
            headerOptions: item.headerOptions ?? DEFAULT_HEADER_OPTIONS,
            footerOptions: item.footerOptions ?? DEFAULT_FOOTER_OPTIONS,
            brief,
            anchorId: slot?.anchorId,
            surfaceTone: slot?.surfaceTone,
            density,
            animPreset: slot?.animPreset,
            parallaxSpeed: slot?.parallaxSpeed,
            hasBgImage: slot?.hasBgImage,
            bgOverlayOpacity: slot?.bgOverlayOpacity,
            countUpStats: slot?.countUpStats,
            focusAngle: slot?.focusAngle,
            brandName: architecture.brandName,
            navLinks: architecture.navLinks,
            primaryCtaLabel: architecture.primaryCtaLabel,
            primaryCtaHref: architecture.primaryCtaHref,
            secondaryCtaLabel: architecture.secondaryCtaLabel,
            secondaryCtaHref: architecture.secondaryCtaHref,
          });

          if (!res.success) {
            throw new Error(res.error || `Ошибка генерации блока «${label}»`);
          }

          resultsByIndex[currentIdx] = Array.isArray(res.nodes)
            ? res.nodes
            : [];
          completed += 1;

          if (isMountedRef.current) {
            setCompletedCount(completed);
            setProgress(
              Math.min(92, 14 + Math.round((completed / total) * 78)),
            );
            setStepText(`Готово блоков: ${completed} / ${total}...`);
          }
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => runWorker()));

      const scopedNodes = applySectionScopeModifiers(resultsByIndex.flat());
      const mergedNodes = dedupeCorporateScripts(scopedNodes);
      if (mergedNodes.length === 0) {
        throw new Error("Не удалось получить узлы ни для одной секции.");
      }

      if (isMountedRef.current) {
        setProgress(96);
        setStepText("Размещение Corporate & Portfolio на канвасе...");
      }

      if (clearCanvasFirst) {
        await useCanvasStore.getState().clearCanvasTree();
        await clearColorVariables();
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
      if (isMountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Произошла ошибка при генерации Corporate & Portfolio.",
        );
        setStepText("");
        setProgress(0);
        setCompletedCount(0);
        setTotalCount(0);
        setLoading(false);
      }
    }
  }, [
    prompt,
    usp,
    audience,
    tone,
    language,
    density,
    motionLevel,
    parallaxScope,
    bgMediaMode,
    blueprint,
    clearCanvasFirst,
    onClose,
  ]);

  return {
    prompt,
    setPrompt,
    usp,
    setUsp,
    audience,
    setAudience,
    tone,
    setTone,
    language,
    setLanguage,
    density,
    setDensity,
    motionLevel,
    setMotionLevel,
    parallaxScope,
    setParallaxScope,
    bgMediaMode,
    setBgMediaMode,
    applyTopicPreset,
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
    handleToggleType,
    handleAddBlock,
    handleSelectTypeOnMap,
    handleMoveBlock,
    handleRemoveBlock,
    handleUpdateBlock,
    handleClearBlueprint,
    handleGenerate,
  };
}
