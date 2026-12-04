"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  type SvgItem,
  type SvgOutputMode,
  type SvgColorMode,
  parseSingleSvg,
  readSvgFiles,
  buildFinalSvgNodes,
} from "./svgModel";

interface UseModalAddSvgParams {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSaveNodes?: (nodes: HtmlNode[]) => void;
}

export function useModalAddSvg({
  isOpen,
  setIsOpen,
  onSaveNodes,
}: UseModalAddSvgParams) {
  const [activeTab, setActiveTab] = useState<"upload" | "paste">("upload");
  const [rawSvgInput, setRawSvgInput] = useState<string>("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [svgItems, setSvgItems] = useState<SvgItem[]>([]);

  const [outputMode, setOutputMode] = useState<SvgOutputMode>("inline-wrapper");
  const [targetHeight, setTargetHeight] = useState<number>(22);
  const [targetWidth, setTargetWidth] = useState<number>(22);
  const [lockAspectRatio, setLockAspectRatio] = useState<boolean>(true);
  const [wrapperClass, setWrapperClass] = useState<string>("svg-wrapper");

  const [colorMode, setColorMode] = useState<SvgColorMode>("original");
  const [customColor, setCustomColor] = useState<string>("#3b82f6");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleResetAll = useCallback(() => {
    setSvgItems([]);
    setRawSvgInput("");
    setParseError(null);
    setTargetHeight(22);
    setTargetWidth(22);
    setLockAspectRatio(true);
    setWrapperClass("svg-wrapper");
    setColorMode("original");
    setOutputMode("inline-wrapper");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
      handleResetAll();
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, handleResetAll]);

  const handleHeightChange = useCallback(
    (newH: number) => {
      const h = Math.max(8, newH);
      setTargetHeight(h);
      if (lockAspectRatio) setTargetWidth(h);
    },
    [lockAspectRatio],
  );

  const handleWidthChange = useCallback(
    (newW: number) => {
      const w = Math.max(8, newW);
      setTargetWidth(w);
      if (lockAspectRatio) setTargetHeight(w);
    },
    [lockAspectRatio],
  );

  const processFiles = useCallback(async (files: FileList | File[]) => {
    setParseError(null);
    const validFiles = Array.from(files).filter(
      (f) => f.type.includes("svg") || f.name.toLowerCase().endsWith(".svg"),
    );

    if (validFiles.length === 0) {
      setParseError("Please select valid .svg files.");
      return;
    }

    const added = await readSvgFiles(validFiles);
    if (added.length === 0) {
      setParseError("Could not parse any valid SVG from selected files.");
    } else {
      setSvgItems((prev) => [...prev, ...added]);
    }
  }, []);

  const processRawText = useCallback(
    (text: string) => {
      setParseError(null);
      const trimmed = text.trim();
      if (!trimmed) {
        setParseError("Please provide SVG content.");
        return;
      }

      const svgMatches = trimmed.match(/<svg[\s\S]*?<\/svg>/gi);
      if (svgMatches && svgMatches.length > 0) {
        const added = svgMatches
          .map((svgStr, idx) =>
            parseSingleSvg(svgStr, `pasted_icon_${idx + 1}.svg`),
          )
          .filter(Boolean) as SvgItem[];

        if (added.length > 0) {
          setSvgItems((prev) => [...prev, ...added]);
          setRawSvgInput("");
          return;
        }
      }

      const single = parseSingleSvg(
        trimmed,
        `icon_${svgItems.length + 1}.svg`,
      );
      if (single) {
        setSvgItems((prev) => [...prev, single]);
        setRawSvgInput("");
      } else {
        setParseError("No valid <svg> elements found in pasted text.");
      }
    },
    [svgItems.length],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        void processFiles(e.target.files);
      }
    },
    [processFiles],
  );

  const toggleItemSelect = useCallback((id: string) => {
    setSvgItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, selected: !it.selected } : it)),
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setSvgItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const selectAll = useCallback((val: boolean) => {
    setSvgItems((prev) => prev.map((it) => ({ ...it, selected: val })));
  }, []);

  const handleSave = useCallback(async () => {
    const nodesToSave = buildFinalSvgNodes({
      svgItems,
      outputMode,
      targetWidth,
      targetHeight,
      colorMode,
      customColor,
      wrapperClass,
    });
    if (nodesToSave.length === 0) return;

    const ok = await useCanvasStore.getState().appendRawNodes(nodesToSave);
    if (ok) {
      if (onSaveNodes) onSaveNodes(nodesToSave);
      setIsOpen(false);
    }
  }, [
    svgItems,
    outputMode,
    targetWidth,
    targetHeight,
    colorMode,
    customColor,
    wrapperClass,
    onSaveNodes,
    setIsOpen,
  ]);

  const selectedCount = svgItems.filter((i) => i.selected).length;

  return {
    activeTab,
    setActiveTab,
    rawSvgInput,
    setRawSvgInput,
    parseError,
    setParseError,
    svgItems,
    outputMode,
    setOutputMode,
    targetHeight,
    targetWidth,
    lockAspectRatio,
    setLockAspectRatio,
    wrapperClass,
    setWrapperClass,
    colorMode,
    setColorMode,
    customColor,
    setCustomColor,
    isDragging,
    setIsDragging,
    fileInputRef,
    selectedCount,
    handleResetAll,
    handleHeightChange,
    handleWidthChange,
    processFiles,
    processRawText,
    handleFileChange,
    toggleItemSelect,
    removeItem,
    selectAll,
    handleSave,
  };
}
