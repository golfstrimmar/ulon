import type { HtmlNode } from "@/types/HtmlNode";
import {
  appendColorVariables,
  getColorVariables,
} from "@/store/figmaColorStorage";
import { setPixelPerfectImage } from "@/app/plaza/components/PreviewArea/hooks/usePixelPerfect";
import { parseFigmaColors } from "@/app/design/utils/figmaColorParser";
import { composeFigmaPreviewImage } from "@/app/design/utils/composeFigmaPreview";
import {
  buildColorMap,
  createHtmlNodeFromStructureItem,
  createHtmlNodeFromText,
  enrichStructureWithSvgAndShapes,
  extractStructureFromJson,
  extractTextsFromJson,
  type FigmaBoundsMeta,
  type FigmaHtmlNode,
} from "./figmaTextNode.model";
import {
  attachSvgBoxesToImages,
  compressSingleImage,
  createHtmlNodeFromImage,
  extractImagesFromJson,
} from "./figmaImageNode.model";
import {
  domToSvgHtmlNode,
  extractSvgsFromJson,
  isCssBoxSvg,
  sanitizeSvgForPreview,
  type FigmaSvgItem,
} from "./figmaSvgNode.model";
import { appendNodesToTree } from "./figmaTreeAppender";

export interface FigmaImportSummary {
  nodesCount: number;
  imagesCount: number;
  svgsCount: number;
  colorsCount: number;
  total: number;
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  fallback: T,
): Promise<T> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);

    promise
      .then((val) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

export function countImportableFigmaItems(
  parsedJson: unknown,
): FigmaImportSummary {
  if (!parsedJson) {
    return {
      nodesCount: 0,
      imagesCount: 0,
      svgsCount: 0,
      colorsCount: 0,
      total: 0,
    };
  }

  const structureCount = extractStructureFromJson(parsedJson).length;
  const textsCount =
    structureCount > 0 ? 0 : extractTextsFromJson(parsedJson).length;
  const nodesCount = structureCount || textsCount;
  const imagesCount = extractImagesFromJson(parsedJson).length;
  const svgsCount = extractSvgsFromJson(parsedJson).filter(
    (item) => !isCssBoxSvg(item),
  ).length;
  const colorsCount = parseFigmaColors(parsedJson).tokens.length;

  return {
    nodesCount,
    imagesCount,
    svgsCount,
    colorsCount,
    total: nodesCount + imagesCount + svgsCount,
  };
}

function buildSvgWrapperNode(item: FigmaSvgItem): FigmaHtmlNode | null {
  if (typeof DOMParser === "undefined") return null;

  try {
    const parser = new DOMParser();
    let doc = parser.parseFromString(item.content.trim(), "image/svg+xml");
    let svgEl = doc.querySelector("svg");

    if (!svgEl || doc.querySelector("parsererror")) {
      doc = parser.parseFromString(item.content.trim(), "text/html");
      svgEl = doc.querySelector("svg");
    }

    if (!svgEl) return null;

    if (!svgEl.getAttribute("xmlns")) {
      svgEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    }

    const viewBoxStr =
      svgEl.getAttribute("viewBox") || svgEl.getAttribute("viewbox") || "";
    if (!viewBoxStr) {
      const wAttr = parseFloat(svgEl.getAttribute("width") || "");
      const hAttr = parseFloat(svgEl.getAttribute("height") || "");
      if (!isNaN(wAttr) && !isNaN(hAttr) && wAttr > 0 && hAttr > 0) {
        svgEl.setAttribute("viewBox", `0 0 ${wAttr} ${hAttr}`);
      }
    }

    const parsedNode = domToSvgHtmlNode(svgEl);
    const serializer = new XMLSerializer();
    const cleanSerialized = sanitizeSvgForPreview(
      serializer.serializeToString(svgEl),
    );
    if (!cleanSerialized) return null;

    parsedNode.class = "svg-wrapper__icon";
    parsedNode.attributes = parsedNode.attributes || {};
    parsedNode.attributes["width"] = "100%";
    parsedNode.attributes["height"] = "100%";
    parsedNode.style = "width: 100%; height: 100%; display: block;";

    const itemW =
      typeof item.width === "number" && item.width > 0
        ? Math.max(1, Math.round(item.width))
        : 24;
    const itemH =
      typeof item.height === "number" && item.height > 0
        ? Math.max(1, Math.round(item.height))
        : 24;

    const figmaMeta: FigmaBoundsMeta = {
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      pageX: item.pageX,
      pageY: item.pageY,
      sectionId: item.sectionId,
      sectionWidth: item.sectionWidth,
      sectionHeight: item.sectionHeight,
    };

    const key = `svg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const wrapperNode: FigmaHtmlNode = {
      tag: "i",
      text: "",
      class: "svg-wrapper",
      style: `display: inline-block; line-height: 0; vertical-align: middle; width: ${itemW}px; height: ${itemH}px;`,
      attributes: {},
      children: [parsedNode],
      _key: key,
    };

    if (
      typeof figmaMeta.x === "number" ||
      typeof figmaMeta.y === "number" ||
      typeof figmaMeta.width === "number" ||
      typeof figmaMeta.height === "number"
    ) {
      wrapperNode._figma = figmaMeta;
    }

    return wrapperNode;
  } catch {
    return null;
  }
}

export async function importAllFigmaJsonToPlaza(
  parsedJson: unknown,
): Promise<{ addedCount: number }> {
  if (!parsedJson) {
    throw new Error("JSON не выбран или имеет неверный формат");
  }

  // 1. Цвета: сохраняем в базу и строим актуальную карту переменных
  const { tokens } = parseFigmaColors(parsedJson);
  let colorVars = await getColorVariables().catch(() => []);
  if (tokens.length > 0) {
    colorVars = await appendColorVariables(tokens);
  }
  const colorMap = buildColorMap(colorVars || []);

  // 2. Ноды структуры / тексты + подложка Pixel Perfect
  const rawStructureItems = extractStructureFromJson(parsedJson);
  let structureOrTextNodes: FigmaHtmlNode[] = [];
  let hasPreviewImage = false;

  if (rawStructureItems.length > 0) {
    const enriched = enrichStructureWithSvgAndShapes(
      rawStructureItems,
      parsedJson,
    );
    structureOrTextNodes = enriched.map((item) =>
      createHtmlNodeFromStructureItem(item, colorMap),
    );

    const hasSectionPreviews = enriched.some((s) => Boolean(s.preview));
    if (hasSectionPreviews) {
      const composedPreview = await withTimeout(
        composeFigmaPreviewImage(enriched),
        5000,
        enriched.find((s) => s.preview)?.preview ?? null,
      );
      if (composedPreview) {
        hasPreviewImage = true;
        await withTimeout(
          setPixelPerfectImage(
            composedPreview,
            enriched[0]?.name || "Figma Section Preview",
          ),
          2500,
          undefined,
        );
      }
    }
  } else {
    const textItems = extractTextsFromJson(parsedJson);
    structureOrTextNodes = textItems.map((item) =>
      createHtmlNodeFromText(item, colorMap),
    );
  }

  // 3. Картинки (сжимаем в WebP 85% с таймаут-страховкой)
  const rawImages = attachSvgBoxesToImages(
    extractImagesFromJson(parsedJson),
    parsedJson,
  );
  const imageNodes: FigmaHtmlNode[] = await Promise.all(
    rawImages.map(async (raw) => {
      const fallbackResult = {
        activeBase64: raw.data,
        activeMeta: {
          format: "IMAGE",
          bytes: 0,
          sizeFormatted: "0 B",
          dimensions: `${raw.width} × ${raw.height} px`,
          width: raw.width,
          height: raw.height,
        },
      };

      const { activeBase64, activeMeta } = await withTimeout(
        compressSingleImage(raw.data, 0.85, "image/webp"),
        4000,
        fallbackResult,
      );

      return createHtmlNodeFromImage(
        {
          name: raw.name || "Figma Image",
          activeBase64,
          width: activeMeta.width || raw.width,
          height: activeMeta.height || raw.height,
          figmaMeta: {
            x: raw.x,
            y: raw.y,
            width: raw.width,
            height: raw.height,
            pageX: raw.pageX,
            pageY: raw.pageY,
            sectionId: raw.sectionId,
            sectionWidth: raw.sectionWidth,
            sectionHeight: raw.sectionHeight,
          },
          styleMeta: raw,
        },
        colorMap,
      );
    }),
  );

  // 4. SVG-иконки (кроме SVG-подложек контейнеров)
  const rawSvgs = extractSvgsFromJson(parsedJson).filter(
    (item) => !isCssBoxSvg(item),
  );
  const svgNodes: FigmaHtmlNode[] = rawSvgs
    .map(buildSvgWrapperNode)
    .filter((n): n is FigmaHtmlNode => n !== null);

  const allNodes: HtmlNode[] = [
    ...structureOrTextNodes,
    ...imageNodes,
    ...svgNodes,
  ];

  if (allNodes.length === 0) {
    throw new Error("В выбранном JSON нет элементов для добавления на канвас");
  }

  await appendNodesToTree(allNodes);

  // Даём debounced-сохранению подложки Pixel Perfect (250ms) успеть записаться в IndexedDB до перехода
  if (hasPreviewImage) {
    await new Promise((r) => setTimeout(r, 300));
  }

  return { addedCount: allNodes.length };
}
