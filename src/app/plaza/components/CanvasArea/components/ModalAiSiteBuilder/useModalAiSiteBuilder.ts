"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { generateAiSiteAction } from "@/actions/generateAiSiteAction";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { clearColorVariables } from "@/store/figmaColorStorage";

export function useModalAiSiteBuilder(
  isOpen: boolean,
  setIsOpen: (open: boolean) => void,
) {
  const [prompt, setPrompt] = useState("");
  const [selectedTheme, setSelectedTheme] = useState("emerald");
  const [clearCanvasFirst, setClearCanvasFirst] = useState(true);
  const [loading, setLoading] = useState(false);
  const [stepText, setStepText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const activeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      setError(null);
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
        "Please describe the site or pick one of the preset templates above.",
      );
      return;
    }

    setLoading(true);
    setError(null);
    setStepText("🧠 Designing structure and color palette...");

    const stepTimer1 = setTimeout(() => {
      setStepText("✍️ Generating headings, descriptions, and content...");
    }, 1200);

    const stepTimer2 = setTimeout(() => {
      setStepText("🎨 Styling modules, buttons, backgrounds, and fonts...");
    }, 2400);

    activeTimersRef.current.push(stepTimer1, stepTimer2);

    try {
      const res = await generateAiSiteAction({
        prompt: cleanPrompt,
        themeStyle: selectedTheme,
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);

      if (!res.success || !res.nodes) {
        setError(
          res.error || "Failed to generate the site. Please try again.",
        );
        setLoading(false);
        return;
      }

      setStepText("🚀 Inserting generated site onto canvas...");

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
        err instanceof Error ? err.message : "An error occurred while building.";
      setError(message);
      setLoading(false);
    }
  }, [prompt, selectedTheme, clearCanvasFirst, setIsOpen]);

  return {
    prompt,
    setPrompt,
    selectedTheme,
    setSelectedTheme,
    clearCanvasFirst,
    setClearCanvasFirst,
    loading,
    stepText,
    error,
    handleGenerate,
  };
}
