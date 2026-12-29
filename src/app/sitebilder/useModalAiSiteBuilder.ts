"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  generateAiSectionAction,
  type SectionDisplayMode,
  type SectionType,
} from "@/actions/generateAiSiteAction";
import { generateAiHeroAction } from "@/actions/generateAiHeroAction";
import { generateAiHeaderAction } from "@/actions/generateAiHeaderAction";
import { generateAiFooterAction } from "@/actions/generateAiFooterAction";
import {
  generatePageArchitectureAction,
  type BgMediaMode,
  type MotionLevel,
  type ParallaxScope,
  type SiteBriefInput,
  type SiteLanguage,
  type SiteTone,
  type VisualDensity,
} from "@/actions/generatePageArchitectureAction";
import { generateCorporateArchitectureAction } from "@/actions/corporate/generateCorporateArchitectureAction";
import { generateCorporateSectionAction } from "@/actions/corporate/generateCorporateSectionAction";
import { generateContentArchitectureAction } from "@/actions/content/generateContentArchitectureAction";
import { generateContentSectionAction } from "@/actions/content/generateContentSectionAction";
import { generateEcommerceArchitectureAction } from "@/actions/ecommerce/generateEcommerceArchitectureAction";
import { generateEcommerceSectionAction } from "@/actions/ecommerce/generateEcommerceSectionAction";
import { composeSkeletonLayoutNodes } from "@/actions/ai/builders/skeletonLayoutComposer";
import { applySectionScopeModifiers } from "@/actions/ai/themeTokens";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/ai/builders/header/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import { clearColorVariables } from "@/store/figmaColorStorage";
import { useSkeletonLayoutStore } from "./builder/useSkeletonLayoutStore";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping/store/useThemeMappingStore";
import {
  LANDING_BLOCK_CATALOG,
  type ArchetypeId,
  type TopicPresetChip,
} from "./aiSiteBuilderPresets";
import type { ZoneLayoutVariantId } from "./builder/zoneLayoutVariants";
import type { BuilderPanel } from "./builder/panelModel";
import { composeTransformedZones } from "./builder/zoneTransformComposer";
import {
  CONTENT_BLOCK_CATALOG,
  isNativeContentBlockType,
} from "./content/contentPresets";
import {
  CORPORATE_BLOCK_CATALOG,
  createCorporateBlueprintBlock,
  isNativeCorporateBlockType,
  type CorporateBlueprintItem,
  type WorkspaceBlockType,
} from "./corporate/corporatePresets";
import {
  ECOMMERCE_BLOCK_CATALOG,
  isNativeEcommerceBlockType,
} from "./ecommerce/ecommercePresets";
import {
  createDefaultSkeletonConfig,
  getPageSkeletonById,
  type ActiveSkeletonConfig,
  type PageSkeletonPreset,
} from "./skeletons/pageSkeletonPresets";

export type BuilderWorkspaceView = "skeletons" | "palette";

export interface UseModalAiSiteBuilderOptions {
  onComplete?: () => void;
}

export interface GenerateTransformOptions {
  zoneLayouts?: Map<string, ZoneLayoutVariantId>;
  deletedAreas?: Set<string>;
  panels?: BuilderPanel[];
}

type ActionResultShape = {
  ok?: boolean;
  success?: boolean;
  nodes?: unknown[];
  error?: string;
};

const SINGLETON_CHROME_TYPES = new Set<string>([
  "header",
  "footer",
  "ecom-announcement-bar",
  "ecom-header",
  "ecom-filter-sidebar",
  "ecom-category-sidebar",
  "ecom-mini-cart-rail",
  "ecom-cart-items",
  "ecom-order-summary",
  "ecom-checkout-form",
]);

const SINGLE_CHOICE_ZONE_ROLES = new Set([
  "top-bar",
  "header",
  "hero",
  "toolbar",
  "sidebar-left",
  "sidebar-right",
  "footer",
]);

const ALL_CATALOG_TYPES = new Set<string>([
  ...LANDING_BLOCK_CATALOG.map((i) => i.type),
  ...CORPORATE_BLOCK_CATALOG.map((i) => i.type),
  ...CONTENT_BLOCK_CATALOG.map((i) => i.type),
  ...ECOMMERCE_BLOCK_CATALOG.map((i) => i.type),
]);

function getBlockLabel(type: WorkspaceBlockType): string {
  return (
    ECOMMERCE_BLOCK_CATALOG.find((item) => item.type === type)?.label ??
    CORPORATE_BLOCK_CATALOG.find((item) => item.type === type)?.label ??
    CONTENT_BLOCK_CATALOG.find((item) => item.type === type)?.label ??
    LANDING_BLOCK_CATALOG.find((item) => item.type === type)?.label ??
    type
  );
}

function isScriptNode(node: unknown): node is Record<string, unknown> {
  if (!node || typeof node !== "object") return false;
  const tag = String((node as Record<string, unknown>).tag ?? "").toLowerCase();
  return tag === "script";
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

function getScriptDedupKey(node: Record<string, unknown>): string | null {
  const attrs = (node.attrs ?? node.attributes) as
    | Record<string, unknown>
    | undefined;
  const src = typeof attrs?.src === "string" ? attrs.src.trim() : "";
  if (src) return `src:${src}`;

  const body = getScriptRawBody(node);
  const withoutComments = body
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .trim();
  return withoutComments ? `inline:${withoutComments}` : null;
}

function dedupeScriptNodes(nodes: unknown[]): unknown[] {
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
  item: CorporateBlueprintItem,
): string {
  const parts: string[] = [basePrompt.trim()];
  if (item.customNote?.trim()) {
    parts.push(`Block requirements: ${item.customNote.trim()}`);
  }
  if (item.type === "hero" && item.heroAsSlider) {
    parts.push("— render as a 3-slide hero slider");
  }
  return parts.filter(Boolean).join("\n");
}

function getSmartInsertIndex(
  list: CorporateBlueprintItem[],
  type: WorkspaceBlockType,
): number {
  if (type === "ecom-announcement-bar") return 0;
  if (type === "header" || type === "ecom-header") {
    const annIdx = list.findIndex((i) => i.type === "ecom-announcement-bar");
    return annIdx >= 0 ? annIdx + 1 : 0;
  }
  if (type === "footer") return list.length;
  const footerIndex = list.findIndex((item) => item.type === "footer");
  return footerIndex >= 0 ? footerIndex : list.length;
}

function createBlockForSkeleton(
  type: WorkspaceBlockType,
  skeletonId: string,
  overrides?: Partial<CorporateBlueprintItem>,
): CorporateBlueprintItem {
  const preset = getPageSkeletonById(skeletonId);
  const matchedZone = preset.zones.find((z) =>
    z.suggestedBlocks.includes(type),
  );
  return createCorporateBlueprintBlock(type, {
    ...(matchedZone ? { zoneRole: matchedZone.role } : {}),
    ...(overrides ?? {}),
  });
}

export function useModalAiSiteBuilder(
  options: UseModalAiSiteBuilderOptions = {},
) {
  const { onComplete } = options;
  const router = useRouter();
  const [archetype, setArchetype] = useState<ArchetypeId>("landing");
  const [builderView, setBuilderView] =
    useState<BuilderWorkspaceView>("palette");
  const [highlightedBlockType, setHighlightedBlockType] = useState<
    string | null
  >(null);
  const [skeletonConfig, setSkeletonConfig] = useState<ActiveSkeletonConfig>(
    () => createDefaultSkeletonConfig("geo-top-1col-bottom"),
  );

  const [prompt, setPrompt] = useState<string>("");
  const [usp, setUsp] = useState<string>("");
  const [audience, setAudience] = useState<string>("");
  const [tone, setTone] = useState<SiteTone>("saas");
  const [language, setLanguage] = useState<SiteLanguage>("en");
  const [density, setDensity] = useState<VisualDensity>("rich");
  const [motionLevel, setMotionLevel] = useState<MotionLevel>("expressive");
  const [parallaxScope, setParallaxScope] =
    useState<ParallaxScope>("hero-only");
  const [bgMediaMode, setBgMediaMode] = useState<BgMediaMode>("hero-only");

  const [blueprint, setBlueprint] = useState<CorporateBlueprintItem[]>([]);
  const [selectedBlockUid, setSelectedBlockUid] = useState<string | null>(null);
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

  const handleOpenSkeletonsTab = useCallback(() => {
    setBuilderView("skeletons");
    setHighlightedBlockType(null);
  }, []);

  const handleJumpToPalette = useCallback((suggestedBlockType?: string) => {
    if (suggestedBlockType) {
      if (isNativeEcommerceBlockType(suggestedBlockType)) {
        setArchetype("ecommerce");
      } else if (isNativeContentBlockType(suggestedBlockType)) {
        setArchetype("content");
      } else if (
        isNativeCorporateBlockType(suggestedBlockType as WorkspaceBlockType) &&
        suggestedBlockType !== "header" &&
        suggestedBlockType !== "footer"
      ) {
        setArchetype("corporate");
      } else {
        setArchetype("landing");
      }
      setHighlightedBlockType(suggestedBlockType);
    } else {
      setHighlightedBlockType(null);
    }
    setBuilderView("palette");
  }, []);

  const handleApplySkeletonBlocks = useCallback(
    (preset: PageSkeletonPreset, config: ActiveSkeletonConfig) => {
      setError(null);
      setSkeletonConfig(config);

      const nextBlueprint: CorporateBlueprintItem[] = [];
      const addedSingletons = new Set<string>();

      for (const zone of preset.zones) {
        if (zone.role === "top-bar" && !config.includeAnnouncementBar) continue;
        if (zone.role === "toolbar" && !config.includeTopToolbar) continue;
        if (zone.role === "below-fold" && !config.includeBelowFold) continue;

        const blockTypes = SINGLE_CHOICE_ZONE_ROLES.has(zone.role)
          ? zone.suggestedBlocks.slice(0, 1)
          : zone.suggestedBlocks;

        for (const rawType of blockTypes) {
          if (!ALL_CATALOG_TYPES.has(rawType)) continue;
          const bType = rawType as WorkspaceBlockType;
          if (SINGLETON_CHROME_TYPES.has(bType)) {
            if (addedSingletons.has(bType)) continue;
            addedSingletons.add(bType);
          }

          const overrides: Partial<CorporateBlueprintItem> = {
            zoneRole: zone.role,
          };

          if (
            bType === "ecom-catalog-toolbar" &&
            preset.category === "product-detail"
          ) {
            overrides.displayMode = "toolbar-breadcrumbs-only";
          } else if (
            bType === "ecom-product-grid" &&
            (preset.id === "catalog-top-filters" ||
              preset.id === "catalog-drawer-minimal" ||
              preset.id === "store-flash-deals")
          ) {
            overrides.displayMode = "grid-4col-compact";
          } else if (
            bType === "ecom-product-grid" &&
            (preset.id === "store-editorial-lookbook" ||
              preset.id === "catalog-split-preview")
          ) {
            overrides.displayMode = "grid-2col-editorial";
          } else if (
            bType === "ecom-product-gallery" &&
            preset.id === "pdp-gallery-stack"
          ) {
            overrides.displayMode = "pdp-gallery-2x2";
          }

          nextBlueprint.push(createCorporateBlueprintBlock(bType, overrides));
        }
      }

      setBlueprint(nextBlueprint);
      const firstContent =
        nextBlueprint.find(
          (b) =>
            b.type !== "header" &&
            b.type !== "ecom-header" &&
            b.type !== "ecom-announcement-bar" &&
            b.type !== "footer",
        ) ?? nextBlueprint[0];
      setSelectedBlockUid(firstContent?.uid ?? null);

      const recommended = preset.recommendedArchetypes[0];
      if (recommended) {
        setArchetype(recommended);
      }
      setHighlightedBlockType(null);
      setBuilderView("palette");
    },
    [],
  );

  const handleToggleType = useCallback(
    (type: WorkspaceBlockType) => {
      setError(null);
      setHighlightedBlockType(null);
      setBlueprint((prev) => {
        const hasType = prev.some((item) => item.type === type);
        if (hasType) return prev.filter((item) => item.type !== type);
        const created = createBlockForSkeleton(
          type,
          skeletonConfig.skeletonId,
        );
        const insertIndex = getSmartInsertIndex(prev, type);
        const next = [...prev];
        next.splice(insertIndex, 0, created);
        setSelectedBlockUid(created.uid);
        return next;
      });
    },
    [skeletonConfig.skeletonId],
  );

  const handleAddBlock = useCallback(
    (
      type: WorkspaceBlockType,
      overrides?: Partial<CorporateBlueprintItem>,
    ) => {
      setError(null);
      setHighlightedBlockType(null);
      setBlueprint((prev) => {
        if (SINGLETON_CHROME_TYPES.has(type)) {
          const existing = prev.find((item) => item.type === type);
          if (existing) {
            setSelectedBlockUid(existing.uid);
            return prev;
          }
        }
        const created = createBlockForSkeleton(
          type,
          skeletonConfig.skeletonId,
          overrides,
        );
        const insertIndex = getSmartInsertIndex(prev, type);
        const next = [...prev];
        next.splice(insertIndex, 0, created);
        setSelectedBlockUid(created.uid);
        return next;
      });
    },
    [skeletonConfig.skeletonId],
  );

  const handleSelectTypeOnMap = useCallback(
    (type: WorkspaceBlockType) => {
      setError(null);
      setHighlightedBlockType(null);
      setBlueprint((prev) => {
        const existing = prev.find((item) => item.type === type);
        if (existing) {
          setSelectedBlockUid(existing.uid);
          return prev;
        }
        const created = createBlockForSkeleton(
          type,
          skeletonConfig.skeletonId,
        );
        const insertIndex = getSmartInsertIndex(prev, type);
        const next = [...prev];
        next.splice(insertIndex, 0, created);
        setSelectedBlockUid(created.uid);
        return next;
      });
    },
    [skeletonConfig.skeletonId],
  );

  const handleInsertPaletteBlock = useCallback(
    (type: WorkspaceBlockType, targetIndex: number) => {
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
        const created = createBlockForSkeleton(
          type,
          skeletonConfig.skeletonId,
        );
        const next = [...prev];
        next.splice(clamped, 0, created);
        setSelectedBlockUid(created.uid);
        return next;
      });
    },
    [skeletonConfig.skeletonId],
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
        next.splice(Math.max(0, Math.min(adjusted, next.length)), 0, moved);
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

  const handleGenerate = useCallback(
    async (genOpts?: GenerateTransformOptions) => {
      const trimmedPrompt = prompt.trim();
      const onlyLibraryNodes =
        blueprint.length > 0 &&
        blueprint.every((b) => b.type === "library-node");
      if (!trimmedPrompt && !onlyLibraryNodes) {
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
      setStepText(
        "Архитектор строит общую структуру страницы, якоря и ритм фонов...",
      );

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

        const hasEcommerceBlocks = blueprint.some((b) =>
          isNativeEcommerceBlockType(b.type),
        );
        const hasContentBlocks = blueprint.some((b) =>
          isNativeContentBlockType(b.type),
        );
        const hasCorporateBlocks = blueprint.some(
          (b) =>
            isNativeCorporateBlockType(b.type) &&
            b.type !== "header" &&
            b.type !== "footer",
        );

        const aiBlueprint = blueprint.filter((b) => b.type !== "library-node");
        const archPayload = {
          brief,
          sections: aiBlueprint.map((b) => ({
            uid: b.uid,
            type: b.type,
            customNote: b.customNote,
          })),
        };

        const architecture =
          aiBlueprint.length === 0
            ? {
                brandName: "Ulon",
                navLinks: [],
                primaryCtaLabel: "Начать",
                primaryCtaHref: "#start",
                secondaryCtaLabel: "Подробнее",
                secondaryCtaHref: "#more",
                sections: [],
              }
            : hasEcommerceBlocks ||
                (archetype === "ecommerce" &&
                  !hasContentBlocks &&
                  !hasCorporateBlocks)
              ? await generateEcommerceArchitectureAction(archPayload)
              : (archetype === "content" && !hasCorporateBlocks) ||
                  (hasContentBlocks && !hasCorporateBlocks)
                ? await generateContentArchitectureAction(archPayload)
                : hasCorporateBlocks
                  ? await generateCorporateArchitectureAction(archPayload)
                  : await generatePageArchitectureAction(archPayload);

        const slotByUid = new Map(architecture.sections.map((s) => [s.uid, s]));

        const editorialOrderByUid = new Map<string, number>();
        let edCounter = 0;
        for (const b of blueprint) {
          if (
            b.type !== "header" &&
            b.type !== "ecom-header" &&
            b.type !== "ecom-announcement-bar" &&
            b.type !== "footer" &&
            b.type !== "corp-hero" &&
            b.type !== "docs-hero" &&
            b.type !== "ecom-hero" &&
            b.type !== "hero"
          ) {
            edCounter += 1;
            editorialOrderByUid.set(b.uid, edCounter);
          }
        }

        if (isMountedRef.current) {
          setProgress(12);
          setStepText(
            `Бренд «${architecture.brandName}» готов. Генерируем блоки (0 / ${total})...`,
          );
        }

        const resultsByIndex: unknown[][] = new Array(total).fill([]);
        const concurrency = Math.min(2, total);
        let cursor = 0;

        const runWorker = async () => {
          while (cursor < total) {
            const currentIndex = cursor;
            cursor += 1;

            const item = blueprint[currentIndex];
            const slot = slotByUid.get(item.uid);
            const label =
              item.type === "library-node"
                ? item.libraryNodeName ?? "Нода"
                : getBlockLabel(item.type);
            const blockPrompt = buildBlockPrompt(trimmedPrompt, item);

            if (isMountedRef.current) {
              setStepText(
                `Генерация блока «${label}» (${completed + 1} / ${total})...`,
              );
            }

            let rawResponse: unknown;
            if (item.type === "library-node" && item.libraryNodePath) {
              const res = await fetch(item.libraryNodePath);
              if (!res.ok) {
                throw new Error(
                  `Не удалось загрузить ноду «${label}» (${res.status})`,
                );
              }
              const parsed = (await res.json()) as unknown;
              const nodesArray = Array.isArray(parsed) ? parsed : [parsed];
              rawResponse = { ok: true, nodes: nodesArray };
            } else if (item.type === "header") {
              rawResponse = await generateAiHeaderAction({
                prompt: blockPrompt,
                themeStyle,
                themeMapping: activeThemeMapping,
                headerOptions: item.headerOptions ?? DEFAULT_HEADER_OPTIONS,
                language,
                tone,
                brandName: architecture.brandName,
                navLinks: architecture.navLinks,
                primaryCtaLabel: architecture.primaryCtaLabel,
                primaryCtaHref: architecture.primaryCtaHref,
                anchorId: slot?.anchorId,
              });
            } else if (item.type === "footer") {
              rawResponse = await generateAiFooterAction({
                prompt: blockPrompt,
                themeStyle,
                themeMapping: activeThemeMapping,
                footerOptions: item.footerOptions ?? DEFAULT_FOOTER_OPTIONS,
                language,
                tone,
                brandName: architecture.brandName,
                navLinks: architecture.navLinks,
                anchorId: slot?.anchorId,
              });
            } else if (item.type === "hero") {
              rawResponse = await generateAiHeroAction({
                prompt: blockPrompt,
                themeStyle,
                themeMapping: activeThemeMapping,
                layoutVariant: item.layoutVariant,
                heroAsSlider: item.heroAsSlider,
                brief,
                anchorId: slot?.anchorId,
                surfaceTone: slot?.surfaceTone,
                density,
                animPreset: slot?.animPreset,
                parallaxSpeed: slot?.parallaxSpeed,
                hasBgImage: slot?.hasBgImage,
                bgOverlayOpacity: slot?.bgOverlayOpacity,
                countUpStats: slot?.countUpStats,
                primaryCtaLabel: architecture.primaryCtaLabel,
                primaryCtaHref: architecture.primaryCtaHref,
                secondaryCtaLabel: architecture.secondaryCtaLabel,
                secondaryCtaHref: architecture.secondaryCtaHref,
              });
            } else if (isNativeEcommerceBlockType(item.type)) {
              rawResponse = await generateEcommerceSectionAction({
                prompt: blockPrompt,
                themeStyle,
                themeMapping: activeThemeMapping,
                sectionType: item.type,
                layoutVariant: item.layoutVariant,
                displayMode: item.displayMode,
                zoneRole: item.zoneRole,
                sectionIndex:
                  editorialOrderByUid.get(item.uid) ?? currentIndex + 1,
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
            } else if (isNativeContentBlockType(item.type)) {
              rawResponse = await generateContentSectionAction({
                prompt: blockPrompt,
                themeStyle,
                themeMapping: activeThemeMapping,
                sectionType: item.type,
                layoutVariant: item.layoutVariant,
                displayMode: item.displayMode,
                sectionIndex:
                  editorialOrderByUid.get(item.uid) ?? currentIndex + 1,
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
            } else if (isNativeCorporateBlockType(item.type)) {
              rawResponse = await generateCorporateSectionAction({
                prompt: blockPrompt,
                themeStyle,
                themeMapping: activeThemeMapping,
                sectionType: item.type,
                layoutVariant: item.layoutVariant,
                displayMode: item.displayMode as SectionDisplayMode,
                sectionIndex:
                  editorialOrderByUid.get(item.uid) ?? currentIndex + 1,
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
            } else {
              rawResponse = await generateAiSectionAction({
                prompt: blockPrompt,
                themeStyle,
                themeMapping: activeThemeMapping,
                sectionType: item.type as SectionType,
                layoutVariant: item.layoutVariant,
                displayMode:
                  (item.displayMode as SectionDisplayMode) ?? "default",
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
                primaryCtaLabel: architecture.primaryCtaLabel,
                primaryCtaHref: architecture.primaryCtaHref,
              });
            }

            resultsByIndex[currentIndex] = extractNodes(rawResponse, label);
            completed += 1;

            const nextProgress = Math.min(
              92,
              12 + Math.round((completed / total) * 80),
            );

            if (isMountedRef.current) {
              setCompletedCount(completed);
              setProgress(nextProgress);
              setStepText(`Готово блоков: ${completed} / ${total}...`);
            }
          }
        };

        await Promise.all(Array.from({ length: concurrency }, () => runWorker()));

        const activeSkeleton = getPageSkeletonById(skeletonConfig.skeletonId);
        const areaWidths = useSkeletonLayoutStore.getState().areaWidths;
        const resizedColumns = activeSkeleton.wireframe.columns.map((c) => ({
          ...c,
          widthPct: areaWidths[c.id] ?? c.widthPct,
        }));
        const { zoneEntries, activeColumns, extractedScripts } =
          composeTransformedZones({
            blueprint,
            resultsByIndex,
            zoneLayouts: genOpts?.zoneLayouts,
            deletedAreas: genOpts?.deletedAreas,
            panels: genOpts?.panels,
            areaWidths,
            gapPx: skeletonConfig.gapPx,
            columns: resizedColumns,
          });

        const composedNodes = composeSkeletonLayoutNodes(zoneEntries, {
          skeletonId: activeSkeleton.id,
          containerMaxWidth: skeletonConfig.containerMaxWidth,
          sidebarWidthPx: skeletonConfig.sidebarWidthPx,
          gapPx: skeletonConfig.gapPx,
          stickySidebar: skeletonConfig.stickySidebar,
          columns: activeColumns,
        });

        const scopedNodes = applySectionScopeModifiers([
          ...composedNodes,
          ...extractedScripts,
        ]);
        const mergedNodes = dedupeScriptNodes(scopedNodes);
        if (mergedNodes.length === 0) {
          throw new Error("Не удалось получить узлы ни для одной секции.");
        }

        if (isMountedRef.current) {
          setProgress(96);
          setStepText("Сборка и размещение блоков на канвасе...");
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
          if (onComplete) {
            onComplete();
          } else {
            router.push("/plaza");
          }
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
    },
    [
      archetype,
      skeletonConfig,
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
      onComplete,
      router,
    ],
  );

  return {
    archetype,
    setArchetype,
    builderView,
    setBuilderView,
    highlightedBlockType,
    setHighlightedBlockType,
    skeletonConfig,
    setSkeletonConfig,
    handleOpenSkeletonsTab,
    handleJumpToPalette,
    handleApplySkeletonBlocks,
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
    setError,
    handleToggleType,
    handleAddBlock,
    handleSelectTypeOnMap,
    handleInsertPaletteBlock,
    handleReorderBlock,
    handleMoveBlock,
    handleRemoveBlock,
    handleUpdateBlock,
    handleClearBlueprint,
    handleGenerate,
  };
}