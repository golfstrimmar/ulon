"use client";

import { useState, useEffect, useCallback } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  buildRangeNodes,
  clampRangeValue,
  type RangeThumbShape,
  type RangeUnitPosition,
} from "./rangeModel";

export function useRangeBuilder(isOpen: boolean, onClose: () => void) {
  const [mounted, setMounted] = useState(false);

  const [rangeClass, setRangeClass] = useState("js-range-wrap");
  const [inputName, setInputName] = useState("myRange");
  const [min, setMin] = useState(0);
  const [max, setMax] = useState(100);
  const [step, setStep] = useState(1);
  const [value, setValue] = useState(50);

  const [unit, setUnit] = useState("");
  const [unitPosition, setUnitPosition] = useState<RangeUnitPosition>("suffix");
  const [unitSpace, setUnitSpace] = useState(true);
  const [formatThousands, setFormatThousands] = useState(false);

  const [accentColor, setAccentColor] = useState("var(--accent, #10b981)");
  const [trackColor, setTrackColor] = useState("var(--slate-200, #e5e7eb)");
  const [textColor, setTextColor] = useState("var(--navy-900, #0f172a)");

  const [trackHeight, setTrackHeight] = useState(4);
  const [trackRadius, setTrackRadius] = useState(12);
  const [thumbShape, setThumbShape] = useState<RangeThumbShape>("solid");
  const [thumbSize, setThumbSize] = useState(16);
  const [thumbRingWidth, setThumbRingWidth] = useState(3);
  const [thumbInnerBg, setThumbInnerBg] = useState("#ffffff");
  const [valueFontSize, setValueFontSize] = useState(14);
  const [valueMarginBottom, setValueMarginBottom] = useState(4);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const safeMax = max >= min ? max : min + 100;
  const safeValue = clampRangeValue(value, min, safeMax);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const nodes = buildRangeNodes({
        rangeClass,
        inputName,
        min,
        max: safeMax,
        step,
        value: safeValue,
        unit,
        unitPosition,
        unitSpace,
        formatThousands,
        accentColor,
        trackColor,
        textColor,
        trackHeight,
        trackRadius,
        thumbShape,
        thumbSize,
        thumbRingWidth,
        thumbInnerBg,
        valueFontSize,
        valueMarginBottom,
      });

      await useCanvasStore.getState().appendRawNodes(nodes);
      onClose();
    },
    [
      rangeClass,
      inputName,
      min,
      safeMax,
      step,
      safeValue,
      unit,
      unitPosition,
      unitSpace,
      formatThousands,
      accentColor,
      trackColor,
      textColor,
      trackHeight,
      trackRadius,
      thumbShape,
      thumbSize,
      thumbRingWidth,
      thumbInnerBg,
      valueFontSize,
      valueMarginBottom,
      onClose,
    ],
  );

  return {
    mounted,
    rangeClass,
    setRangeClass,
    inputName,
    setInputName,
    min,
    setMin,
    max,
    setMax,
    safeMax,
    step,
    setStep,
    value,
    setValue,
    safeValue,
    unit,
    setUnit,
    unitPosition,
    setUnitPosition,
    unitSpace,
    setUnitSpace,
    formatThousands,
    setFormatThousands,
    accentColor,
    setAccentColor,
    trackColor,
    setTrackColor,
    textColor,
    setTextColor,
    trackHeight,
    setTrackHeight,
    trackRadius,
    setTrackRadius,
    thumbShape,
    setThumbShape,
    thumbSize,
    setThumbSize,
    thumbRingWidth,
    setThumbRingWidth,
    thumbInnerBg,
    setThumbInnerBg,
    valueFontSize,
    setValueFontSize,
    valueMarginBottom,
    setValueMarginBottom,
    handleSubmit,
  };
}
