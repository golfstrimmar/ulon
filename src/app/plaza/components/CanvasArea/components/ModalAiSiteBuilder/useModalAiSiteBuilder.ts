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
        "Пожалуйста, опишите сайт или выберите один из готовых шаблонов выше.",
      );
      return;
    }

    setLoading(true);
    setError(null);
    setStepText("🧠 Проектирую структуру и цветовую палитру...");

    const stepTimer1 = setTimeout(() => {
      setStepText("✍️ Генерирую заголовки, описания и контент...");
    }, 1200);

    const stepTimer2 = setTimeout(() => {
      setStepText("🎨 Стилизую модули, кнопки, фоны и шрифты...");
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
          res.error || "Не удалось сгенерировать сайт. Попробуйте снова.",
        );
        setLoading(false);
        return;
      }

      setStepText("🚀 Вставляю готовый сайт на холст...");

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
        err instanceof Error ? err.message : "Произошла ошибка при сборке.";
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
