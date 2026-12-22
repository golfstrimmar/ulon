"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  generateAiSectionAction,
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
import { clearColorVariables } from "@/store/figmaColorStorage";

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
  const [clearCanvasFirst, setClearCanvasFirst] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stepText, setStepText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const activeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
      activeTimersRef.current.forEach(clearTimeout);
      activeTimersRef.current = [];
      setLoading(false);
    }
    return () => {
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
          : "🎨 Building section layout from templates...",
    );

    const stepTimer1 = setTimeout(() => {
      setStepText(
        sectionType === "header"
          ? "✍️ Generating menu items, logo & buttons..."
          : sectionType === "footer"
            ? "✍️ Generating footer columns, newsletter & contacts..."
            : "✍️ Generating section copy & icons...",
      );
    }, 1500);

    const stepTimer2 = setTimeout(() => {
      setStepText("🧩 Validating HtmlNode structure...");
    }, 3500);

    activeTimersRef.current.push(stepTimer1, stepTimer2);

    try {
      const res =
        sectionType === "header"
          ? await generateAiHeaderAction({
              prompt: cleanPrompt,
              headerOptions,
            })
          : sectionType === "footer"
            ? await generateAiFooterAction({
                prompt: cleanPrompt,
                footerOptions,
              })
            : sectionType === "hero"
              ? await generateAiHeroAction({
                  prompt: cleanPrompt,
                  layoutVariant,
                })
              : await generateAiSectionAction({
                  prompt: cleanPrompt,
                  sectionType,
                  layoutVariant,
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
    sectionType,
    layoutVariant,
    headerOptions,
    footerOptions,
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
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    error,
    handleGenerate,
  };
}
