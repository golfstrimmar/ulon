"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  generateAiSectionAction,
  type CanvasTextClass,
  type CanvasTokens,
  type CanvasTokenVar,
  type SectionLayoutVariant,
  type SectionType,
} from "@/actions/generateAiSiteAction";
import { generateAiHeaderAction } from "@/actions/generateAiHeaderAction";
import {
  DEFAULT_HEADER_OPTIONS,
  type HeaderBuilderOptions,
} from "@/actions/headerTemplateBuilder";
import { generateAiFooterAction } from "@/actions/generateAiFooterAction";
import { generateAiHeroAction } from "@/actions/generateAiHeroAction";
import {
  DEFAULT_FOOTER_OPTIONS,
  type FooterBuilderOptions,
} from "@/actions/footerTemplateBuilder";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  clearColorVariables,
  extractColorVariablesFromScss,
  getColorVariables,
} from "@/store/figmaColorStorage";
import { getFontsSettings, getGlobalScss } from "@/store/htmlStorage";
import { extractFontFamilies } from "@/app/plaza/components/PreviewArea/models/previewModel";

function normalizeDbColorList(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw;
  if (
    raw &&
    typeof raw === "object" &&
    Array.isArray((raw as { variables?: unknown }).variables)
  ) {
    return (raw as { variables: string[] }).variables;
  }
  return [];
}

function parseColorVarEntries(entries: string[]): CanvasTokenVar[] {
  const result: CanvasTokenVar[] = [];
  for (const entry of entries) {
    if (typeof entry !== "string") continue;
    const m = entry.trim().match(/^(\$|--)?([a-zA-Z0-9_-]+)\s*:\s*([^;/\n]+)/);
    if (m) {
      result.push({
        name: `--${m[2].trim()}`,
        value: m[3].trim(),
      });
    }
  }
  return result;
}

function extractFontVarsFromScss(scss: string): CanvasTokenVar[] {
  if (!scss) return [];
  const result: CanvasTokenVar[] = [];
  const seen = new Set<string>();
  const rootRegex = /:root\s*\{([\s\S]*?)\}/gi;
  let rootMatch: RegExpExecArray | null;
  while ((rootMatch = rootRegex.exec(scss)) !== null) {
    const propRegex =
      /(--[a-zA-Z0-9_-]*font[a-zA-Z0-9_-]*)\s*:\s*([^;}\n]+);?/gi;
    let propMatch: RegExpExecArray | null;
    while ((propMatch = propRegex.exec(rootMatch[1])) !== null) {
      const name = propMatch[1].trim();
      const value = propMatch[2].trim();
      if (value && !seen.has(name)) {
        seen.add(name);
        result.push({ name, value });
      }
    }
  }
  return result;
}

function extractTextClassesFromScss(scss: string): CanvasTextClass[] {
  if (!scss) return [];
  const result: CanvasTextClass[] = [];
  const seen = new Set<string>();
  const ruleRegex = /\.(font-[a-zA-Z0-9_-]+)\s*\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;

  while ((match = ruleRegex.exec(scss)) !== null) {
    const className = match[1].trim();
    if (seen.has(className)) continue;
    const body = match[2];

    const sizeMatch = body.match(/font-size\s*:\s*([\d.]+)px/i);
    const weightMatch = body.match(/font-weight\s*:\s*(\d{3})/i);
    const familyMatch = body.match(/font-family\s*:\s*([^;}\n]+)/i);
    const colorMatch = body.match(/(?:^|;|\s)color\s*:\s*([^;}\n]+)/i);
    const alignMatch = body.match(/text-align\s*:\s*([^;}\n]+)/i);

    if (!sizeMatch && !weightMatch && !familyMatch) continue;

    seen.add(className);
    result.push({
      className,
      fontSizePx: sizeMatch ? Number(sizeMatch[1]) : undefined,
      fontWeight: weightMatch ? Number(weightMatch[1]) : undefined,
      fontFamily: familyMatch ? familyMatch[1].trim() : undefined,
      color: colorMatch ? colorMatch[1].trim() : undefined,
      textAlign: alignMatch ? alignMatch[1].trim() : undefined,
    });
  }

  return result;
}

async function loadCanvasTokens(): Promise<CanvasTokens> {
  const [rawDbColors, globalScss, dbFonts] = await Promise.all([
    getColorVariables().catch(() => [] as string[]),
    getGlobalScss().catch(() => ""),
    getFontsSettings().catch(() => ({
      fonts: [] as string[],
      defaultFont: "",
    })),
  ]);

  const colorMap = new Map<string, string>();
  for (const c of parseColorVarEntries(normalizeDbColorList(rawDbColors))) {
    if (!colorMap.has(c.name)) colorMap.set(c.name, c.value);
  }
  for (const c of parseColorVarEntries(
    extractColorVariablesFromScss(globalScss),
  )) {
    if (!colorMap.has(c.name)) colorMap.set(c.name, c.value);
  }

  const colors: CanvasTokenVar[] = Array.from(colorMap.entries()).map(
    ([name, value]) => ({ name, value }),
  );
  const fontVars = extractFontVarsFromScss(globalScss);
  const fontFamilies = extractFontFamilies(dbFonts.fonts || []);
  const textClasses = extractTextClassesFromScss(globalScss);

  return {
    colors,
    fontVars,
    defaultFont: dbFonts.defaultFont || undefined,
    fontFamilies,
    textClasses,
  };
}

export function useModalAiSiteBuilder(
  isOpen: boolean,
  setIsOpen: (open: boolean) => void,
) {
  const [prompt, setPrompt] = useState("");
  const [sectionType, setSectionType] = useState<SectionType>("auto");
  const [layoutVariant, setLayoutVariant] =
    useState<SectionLayoutVariant>("auto");
  const [headerOptions, setHeaderOptions] = useState<HeaderBuilderOptions>(
    DEFAULT_HEADER_OPTIONS,
  );
  const [footerOptions, setFooterOptions] = useState<FooterBuilderOptions>(
    DEFAULT_FOOTER_OPTIONS,
  );
  const [selectedTheme, setSelectedTheme] = useState("light-blue");
  const [useCanvasPalette, setUseCanvasPalette] = useState(true);
  const [clearCanvasFirst, setClearCanvasFirst] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stepText, setStepText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [canvasTokens, setCanvasTokens] = useState<CanvasTokens | null>(null);
  const activeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (isOpen) {
      document.body.style.overflow = "hidden";
      void loadCanvasTokens().then((tokens) => {
        if (!cancelled) setCanvasTokens(tokens);
      });
    } else {
      document.body.style.overflow = "unset";
      activeTimersRef.current.forEach(clearTimeout);
      activeTimersRef.current = [];
      setLoading(false);
    }
    return () => {
      cancelled = true;
      document.body.style.overflow = "unset";
      activeTimersRef.current.forEach(clearTimeout);
      activeTimersRef.current = [];
    };
  }, [isOpen]);

  const handleGenerate = useCallback(async () => {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      setError(
        "Please describe the section or block, or pick one of the presets above.",
      );
      return;
    }

    setLoading(true);
    setError(null);
    setStepText(
      sectionType === "header"
        ? "🧭 Assembling header from public/json templates..."
        : sectionType === "footer"
          ? "📌 Assembling footer from public/json templates..."
          : "🎨 Designing section layout and palette...",
    );

    const stepTimer1 = setTimeout(() => {
      setStepText(
        sectionType === "header"
          ? "✍️ Adapting menu items, logo & theme styles..."
          : sectionType === "footer"
            ? "✍️ Adapting footer columns, newsletter & contacts..."
            : "✍️ Writing section copy and clean CSS...",
      );
    }, 1500);

    const stepTimer2 = setTimeout(() => {
      setStepText("🧩 Validating HtmlNode structure...");
    }, 3500);

    activeTimersRef.current.push(stepTimer1, stepTimer2);

    try {
      const freshTokens = await loadCanvasTokens();
      const hasExistingColors = freshTokens.colors.length > 0;
      const shouldSyncColors = !clearCanvasFirst && useCanvasPalette;
      const isolatePalette =
        !clearCanvasFirst && !useCanvasPalette && hasExistingColors;

      const tokensForGeneration: CanvasTokens = shouldSyncColors
        ? freshTokens
        : {
            colors: [],
            fontVars: freshTokens.fontVars,
            defaultFont: freshTokens.defaultFont,
            fontFamilies: freshTokens.fontFamilies,
            textClasses: [],
          };

      const res =
        sectionType === "header"
          ? await generateAiHeaderAction({
              prompt: cleanPrompt,
              themeStyle: selectedTheme,
              canvasTokens: tokensForGeneration,
              headerOptions,
              isolatePalette,
            })
          : sectionType === "footer"
            ? await generateAiFooterAction({
                prompt: cleanPrompt,
                themeStyle: selectedTheme,
                canvasTokens: tokensForGeneration,
                footerOptions,
                isolatePalette,
              })
            : sectionType === "hero"
              ? await generateAiHeroAction({
                  prompt: cleanPrompt,
                  themeStyle: selectedTheme,
                  layoutVariant,
                  canvasTokens: tokensForGeneration,
                  isolatePalette,
                })
              : await generateAiSectionAction({
                prompt: cleanPrompt,
                themeStyle: selectedTheme,
                sectionType,
                layoutVariant,
                canvasTokens: tokensForGeneration,
                isolatePalette,
              });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);

      if (!res.success || !res.nodes || res.nodes.length === 0) {
        setError(
          res.error || "Failed to generate the section. Please try again.",
        );
        setLoading(false);
        return;
      }

      setStepText("⚡ Inserting section onto canvas...");

      if (clearCanvasFirst) {
        await useCanvasStore.getState().clearCanvasTree();
        await clearColorVariables();
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("figma_colors:saved", { detail: [] }),
          );
        }
      }

      await useCanvasStore.getState().appendRawNodes(res.nodes);

      setLoading(false);
      setIsOpen(false);
    } catch (err: unknown) {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while building.";
      setError(message);
      setLoading(false);
    }
  }, [
    prompt,
    selectedTheme,
    sectionType,
    layoutVariant,
    headerOptions,
    footerOptions,
    useCanvasPalette,
    clearCanvasFirst,
    setIsOpen,
  ]);

  return {
    prompt,
    setPrompt,
    sectionType,
    setSectionType,
    layoutVariant,
    setLayoutVariant,
    headerOptions,
    setHeaderOptions,
    footerOptions,
    setFooterOptions,
    selectedTheme,
    setSelectedTheme,
    useCanvasPalette,
    setUseCanvasPalette,
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    error,
    canvasTokens,
    handleGenerate,
  };
}
