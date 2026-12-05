"use client";

import { useState, useMemo, useCallback } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import { getColorVariables } from "@/store/figmaColorStorage";
import {
  attachSvgBoxesToImages,
  extractImagesFromJson,
  type FigmaImageItem,
} from "../models/figmaImageNode.model";
import {
  buildColorMap,
  resolveColorWithMap,
} from "../models/figmaTextNode.model";
import { appendNodesToTree } from "../models/figmaTreeAppender";

export function useFigmaImagesController(
  rawJson: string,
  parsedJson?: unknown,
) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const images: FigmaImageItem[] = useMemo(() => {
    const source = parsedJson !== undefined ? parsedJson : rawJson;
    const raw = extractImagesFromJson(source);
    return attachSvgBoxesToImages(raw, source);
  }, [rawJson, parsedJson]);

  const saveImagesToTree = useCallback(async (nodes: HtmlNode[]) => {
    if (nodes.length === 0) return;
    try {
      const vars = await getColorVariables().catch(() => []);
      const colorMap = buildColorMap(vars || []);

      const preparedNodes =
        colorMap.size > 0
          ? nodes.map((n) => ({
              ...n,
              style: n.style
                ? n.style.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) =>
                    resolveColorWithMap(hex, colorMap),
                  )
                : n.style,
            }))
          : nodes;

      await appendNodesToTree(preparedNodes);
    } catch (err) {
      console.error(
        "[useFigmaImagesController] Failed to append nodes to tree:",
        err,
      );
    }
  }, []);

  return {
    images,
    imagesCount: images.length,
    hasImages: images.length > 0,
    isModalOpen,
    setIsModalOpen,
    saveImagesToTree,
  };
}
