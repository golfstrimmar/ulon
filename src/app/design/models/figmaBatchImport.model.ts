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

export function buildSvgWrapperNode(item: FigmaSvgItem): FigmaHtmlNode | null {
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

    const figmaMeta: FigmaBoundsMeta & { name?: string } = {
      name: item.name,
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
      attributes: item.name ? { "data-name": item.name } : {},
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

function getFigmaRect(node: FigmaHtmlNode): {
  x: number;
  y: number;
  width: number;
  height: number;
  sectionId?: string;
} | null {
  const f = node._figma;
  if (
    !f ||
    typeof f.x !== "number" ||
    typeof f.y !== "number" ||
    typeof f.width !== "number" ||
    typeof f.height !== "number"
  ) {
    return null;
  }
  return {
    x: f.x,
    y: f.y,
    width: f.width,
    height: f.height,
    sectionId: f.sectionId,
  };
}

function getStylePropValue(style: string | undefined, prop: string): string {
  if (!style) return "";
  const m = style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i"));
  return m ? m[1].trim() : "";
}

function hasButtonVisualBgOrBorder(style: string | undefined): boolean {
  if (!style) return false;
  return /(?:^|;)\s*(?:background|background-color|border|border-top|border-right|border-bottom|border-left)\s*:/i.test(
    style,
  );
}

function isIconNode(node: HtmlNode): boolean {
  const cls = (node.class || "").split(/\s+/);
  const tag = (node.tag || "").toLowerCase();
  return cls.includes("svg-wrapper") || tag === "svg" || tag === "i";
}

function isShortTextLeaf(node: HtmlNode): boolean {
  const tag = (node.tag || "").toLowerCase();
  if (tag === "img" || tag === "svg" || tag === "i" || tag === "section") {
    return false;
  }
  if (Array.isArray(node.children) && node.children.length > 0) return false;
  const txt = (node.text || "").trim();
  return txt.length > 0 && txt.length <= 48;
}

function computePaddingString(
  outer: { x: number; y: number; width: number; height: number },
  inner: { x: number; y: number; width: number; height: number },
): string {
  let pt = Math.max(0, Math.round(inner.y - outer.y));
  let pb = Math.max(0, Math.round(outer.y + outer.height - (inner.y + inner.height)));
  let pl = Math.max(0, Math.round(inner.x - outer.x));
  let pr = Math.max(0, Math.round(outer.x + outer.width - (inner.x + inner.width)));
  if (Math.abs(pt - pb) <= 2) {
    const avg = Math.round((pt + pb) / 2);
    pt = avg;
    pb = avg;
  }
  if (Math.abs(pl - pr) <= 2) {
    const avg = Math.round((pl + pr) / 2);
    pl = avg;
    pr = avg;
  }
  if (pt === 0 && pr === 0 && pb === 0 && pl === 0) return "";
  if (pt === pb && pl === pr) {
    return pt === pl ? `${pt}px` : `${pt}px ${pl}px`;
  }
  return `${pt}px ${pr}px ${pb}px ${pl}px`;
}

export function assembleButtonsInFigmaNodes(
  structureNodes: FigmaHtmlNode[],
  svgNodes: FigmaHtmlNode[],
): { structureNodes: FigmaHtmlNode[]; svgNodes: FigmaHtmlNode[] } {
  const consumedKeys = new Set<string>();
  const assembledButtonKeys = new Set<string>();

  const flatAll: FigmaHtmlNode[] = [];
  const collectFlat = (list: FigmaHtmlNode[]) => {
    for (const n of list) {
      flatAll.push(n);
      if (Array.isArray(n.children) && n.children.length > 0) {
        collectFlat(n.children as FigmaHtmlNode[]);
      }
    }
  };
  collectFlat(structureNodes);
  collectFlat(svgNodes);

  for (const bgNode of flatAll) {
    if (!bgNode._key || consumedKeys.has(bgNode._key)) continue;
    if (isShortTextLeaf(bgNode)) continue;
    const bgTag = (bgNode.tag || "").toLowerCase();
    if (bgTag !== "div" && bgTag !== "button") continue;
    if (!hasButtonVisualBgOrBorder(bgNode.style)) continue;

    const bgRect = getFigmaRect(bgNode);
    if (!bgRect) continue;

    const bgChildren = Array.isArray(bgNode.children)
      ? (bgNode.children as FigmaHtmlNode[])
      : [];

    // Кандидаты внутри границ bgNode: либо его собственные дети, либо соседние/отдельные ноды (включая svgNodes)
    const insideLeafs = flatAll.filter((other) => {
      if (other === bgNode || !other._key || consumedKeys.has(other._key)) {
        return false;
      }
      if (!isShortTextLeaf(other) && !isIconNode(other)) return false;
      const r = getFigmaRect(other);
      if (!r) return false;
      if (
        bgRect.sectionId &&
        r.sectionId &&
        bgRect.sectionId !== r.sectionId
      ) {
        return false;
      }
      return (
        r.x >= bgRect.x - 4 &&
        r.y >= bgRect.y - 4 &&
        r.x + r.width <= bgRect.x + bgRect.width + 4 &&
        r.y + r.height <= bgRect.y + bgRect.height + 4
      );
    });

    const effectiveInside =
      insideLeafs.length > 0
        ? insideLeafs
        : bgChildren.filter((c) => isShortTextLeaf(c) || isIconNode(c));

    if (effectiveInside.length === 0 || effectiveInside.length > 3) continue;

    const textLeafs = effectiveInside.filter(isShortTextLeaf);
    const iconLeafs = effectiveInside.filter(isIconNode);
    if (
      textLeafs.length !== 1 ||
      textLeafs.length + iconLeafs.length !== effectiveInside.length
    ) {
      continue;
    }

    const textNode = textLeafs[0];
    const rects = effectiveInside
      .map(getFigmaRect)
      .filter((r): r is NonNullable<typeof r> => r !== null);
    if (rects.length === 0) continue;

    const minX = Math.min(...rects.map((r) => r.x));
    const minY = Math.min(...rects.map((r) => r.y));
    const maxX = Math.max(...rects.map((r) => r.x + r.width));
    const maxY = Math.max(...rects.map((r) => r.y + r.height));
    const contentRect = {
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };

    if (
      bgRect.width - contentRect.width < 4 &&
      bgRect.height - contentRect.height < 4
    ) {
      continue;
    }

    const textColor = getStylePropValue(textNode.style, "color").toLowerCase();
    const bgColor = (
      getStylePropValue(bgNode.style, "background-color") ||
      getStylePropValue(bgNode.style, "background")
    ).toLowerCase();
    if (textColor && bgColor && textColor === bgColor) continue;

    const padStr = computePaddingString(bgRect, contentRect);
    const hasBorder = /(?:^|;)\s*border(?:-top|-right|-bottom|-left)?\s*:/i.test(
      bgNode.style || "",
    );

    const extraBtnStyles: string[] = [
      "display: inline-flex",
      "align-items: center",
      "justify-content: center",
      "cursor: pointer",
    ];
    if (padStr) extraBtnStyles.push(`padding: ${padStr}`);
    if (!hasBorder) extraBtnStyles.push("border: none");

    if (effectiveInside.length === 1) {
      bgNode.tag = "button";
      bgNode.text = textNode.text || "";
      bgNode.class = [bgNode.class, textNode.class]
        .filter(Boolean)
        .join(" ")
        .trim();
      bgNode.style = [textNode.style, bgNode.style, extraBtnStyles.join("; ")]
        .filter(Boolean)
        .join("; ");
      bgNode.children = [];
      if (textNode._key && textNode._key !== bgNode._key) {
        consumedKeys.add(textNode._key);
      }
    } else {
      const sortedKids = [...effectiveInside].sort((a, b) => {
        const ra = getFigmaRect(a);
        const rb = getFigmaRect(b);
        return (ra?.x ?? 0) - (rb?.x ?? 0);
      });
      let gapPx = 0;
      if (sortedKids.length === 2) {
        const r0 = getFigmaRect(sortedKids[0]);
        const r1 = getFigmaRect(sortedKids[1]);
        if (r0 && r1) {
          gapPx = Math.max(0, Math.round(r1.x - (r0.x + r0.width)));
        }
      }
      if (gapPx > 0) extraBtnStyles.push(`gap: ${gapPx}px`);

      textNode.tag = "span";
      if (textNode.style) {
        textNode.style = textNode.style
          .split(";")
          .map((s) => s.trim())
          .filter(
            (s) =>
              s && !/^(?:background|background-color)\s*:/i.test(s),
          )
          .join("; ");
      }
      bgNode.tag = "button";
      bgNode.text = "";
      bgNode.style = [bgNode.style, extraBtnStyles.join("; ")]
        .filter(Boolean)
        .join("; ");
      bgNode.children = sortedKids.map((k) => ({ ...k }));
      if (bgNode._key) assembledButtonKeys.add(bgNode._key);
      for (const k of effectiveInside) {
        if (k._key && k._key !== bgNode._key) {
          consumedKeys.add(k._key);
        }
      }
    }
  }

  const pruneConsumed = (list: FigmaHtmlNode[]): FigmaHtmlNode[] =>
    list
      .filter((n) => !n._key || !consumedKeys.has(n._key))
      .map((n) => {
        if (n._key && assembledButtonKeys.has(n._key)) {
          return n;
        }
        return Array.isArray(n.children) && n.children.length > 0
          ? { ...n, children: pruneConsumed(n.children as FigmaHtmlNode[]) }
          : n;
      });

  return {
    structureNodes: pruneConsumed(structureNodes),
    svgNodes: pruneConsumed(svgNodes),
  };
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

  const assembled = assembleButtonsInFigmaNodes(
    structureOrTextNodes,
    svgNodes,
  );

  const allNodes: HtmlNode[] = [
    ...assembled.structureNodes,
    ...imageNodes,
    ...assembled.svgNodes,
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
