"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getColorVariables } from "@/store/figmaColorStorage";
import { setPixelPerfectImage } from "@/app/plaza/components/PreviewArea/hooks/usePixelPerfect";
import { composeFigmaPreviewImage } from "@/app/design/utils/composeFigmaPreview";
import {
  buildColorMap,
  createHtmlNodeFromText,
  createHtmlNodeFromStructureItem,
  extractTextsFromJson,
  extractStructureFromJson,
  enrichStructureWithSvgAndShapes,
  type ColorVariableMap,
  type FigmaHtmlNode,
} from "../models/figmaTextNode.model";
import { appendNodesToTree } from "../models/figmaTreeAppender";
import {
  assembleButtonsInFigmaNodes,
  buildSvgWrapperNode,
} from "../models/figmaBatchImport.model";
import { extractSvgsFromJson, isCssBoxSvg } from "../models/figmaSvgNode.model";

export function useFigmaTextsController() {
  const [nodes, setNodes] = useState<FigmaHtmlNode[]>([]);
  const [colorMap, setColorMap] = useState<ColorVariableMap>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [isColorsLoaded, setIsColorsLoaded] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const appendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (appendTimerRef.current) {
        clearTimeout(appendTimerRef.current);
        appendTimerRef.current = null;
      }
    };
  }, []);

  const loadColors = useCallback(async () => {
    try {
      const vars = await getColorVariables();
      if (!isMountedRef.current) return;
      setColorMap(buildColorMap(vars || []));
      setIsColorsLoaded(true);
    } catch (err) {
      console.error("Failed to load color variables:", err);
      if (isMountedRef.current) {
        setError("Не удалось загрузить цвета из базы");
      }
    }
  }, []);

  useEffect(() => {
    void loadColors();

    const handleColorsSaved = (event: Event) => {
      const customEvent = event as CustomEvent<string[]>;
      if (customEvent.detail) {
        setColorMap(buildColorMap(customEvent.detail));
        setIsColorsLoaded(true);
      } else {
        void loadColors();
      }
    };

    window.addEventListener("figma_colors:saved", handleColorsSaved);
    return () => {
      window.removeEventListener("figma_colors:saved", handleColorsSaved);
    };
  }, [loadColors]);

  const processJson = useCallback(
    (input: string | unknown) => {
      setError(null);

      if (
        input === null ||
        input === undefined ||
        (typeof input === "string" && !input.trim())
      ) {
        setNodes([]);
        return;
      }

      try {
        const parsed = typeof input === "string" ? JSON.parse(input) : input;
        const rawStructureItems = extractStructureFromJson(parsed);
        const textItems = extractTextsFromJson(parsed);

        if (rawStructureItems.length > 0) {
          const structureItems = enrichStructureWithSvgAndShapes(
            rawStructureItems,
            parsed,
          );
          const rawGeneratedNodes = structureItems.map((item) =>
            createHtmlNodeFromStructureItem(item, colorMap),
          );
          const svgNodes = extractSvgsFromJson(parsed)
            .filter((item) => !isCssBoxSvg(item))
            .map(buildSvgWrapperNode)
            .filter((n): n is FigmaHtmlNode => n !== null);
          const { structureNodes: generatedNodes } =
            assembleButtonsInFigmaNodes(rawGeneratedNodes, svgNodes);

          const hasSectionPreviews = structureItems.some((s) =>
            Boolean(s.preview),
          );
          if (hasSectionPreviews) {
            composeFigmaPreviewImage(structureItems)
              .then((composed) => {
                if (!composed) return;
                return setPixelPerfectImage(
                  composed,
                  structureItems[0]?.name || "Figma Section Preview",
                );
              })
              .catch(() => {});
          }

          setNodes(generatedNodes);
          return;
        }

        if (textItems.length === 0) {
          setError(
            "В переданном JSON не найден массив 'structure' или 'texts'",
          );
          setNodes([]);
          return;
        }

        const generatedNodes = textItems.map((item) =>
          createHtmlNodeFromText(item, colorMap),
        );

        setNodes(generatedNodes);
      } catch (err: unknown) {
        console.error("JSON parsing error:", err);
        setError("Ошибка парсинга JSON: проверьте формат входных данных");
        setNodes([]);
      }
    },
    [colorMap],
  );

  const appendSingleNode = useCallback(async (node: FigmaHtmlNode) => {
    if (!node._key) return;
    setSavingKey(node._key);

    try {
      await appendNodesToTree(node);
      if (!isMountedRef.current) return;
      setNodes((prev) => prev.filter((n) => n._key !== node._key));
      setSavingKey(null);
    } catch (err) {
      console.error("Ошибка сохранения ноды в базу:", err);
      if (isMountedRef.current) setSavingKey(null);
    }
  }, []);

  const appendAllNodes = useCallback(async () => {
    if (nodes.length === 0) return;
    setSavingKey("all");

    try {
      await appendNodesToTree(nodes);
      if (!isMountedRef.current) return;

      if (appendTimerRef.current) clearTimeout(appendTimerRef.current);
      appendTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        setNodes([]);
        setSavingKey(null);
        appendTimerRef.current = null;
      }, 500);
    } catch (err) {
      console.error("Ошибка сохранения всех нод в базу:", err);
      if (isMountedRef.current) setSavingKey(null);
    }
  }, [nodes]);

  return {
    nodes,
    error,
    isColorsLoaded,
    colorMapSize: colorMap.size,
    savingKey,
    processJson,
    appendSingleNode,
    appendAllNodes,
  };
}
