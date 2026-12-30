import type { HtmlNode } from "@/types/HtmlNode";
import type {
  AiLayoutInputNode,
  TracingSectionContext,
} from "@/actions/generateWireframeLayoutAction";
import type { FigmaDonorSnapshot } from "@/actions/hydrateWireframeLibraryAction";
import {
  appendColorVariables,
  getColorVariables,
} from "@/store/figmaColorStorage";
import { parseFigmaColors } from "@/app/design/utils/figmaColorParser";
import {
  buildColorMap,
  createHtmlNodeFromStructureItem,
  enrichStructureWithSvgAndShapes,
  extractStructureFromJson,
  formatBorderFromMeta,
  formatBorderRadiusFromMeta,
  formatBoxShadowFromMeta,
  resolveColorWithMap,
  type ColorVariableMap,
  type FigmaHtmlNode,
  type FigmaStructureItem,
} from "./figmaTextNode.model";
import {
  attachSvgBoxesToImages,
  compressSingleImage,
  createHtmlNodeFromImage,
  extractImagesFromJson,
} from "./figmaImageNode.model";
import { extractSvgsFromJson, isCssBoxSvg } from "./figmaSvgNode.model";
import { buildSvgWrapperNode } from "./figmaBatchImport.model";

export interface FigmaContainerBox {
  id: string;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  style: string;
  className: string;
}

export interface FigmaSectionDonorPool {
  sectionId: string;
  sectionName: string;
  width: number;
  height: number;
  previewImage?: string;
  suggestedContext: TracingSectionContext;
  sectionStyle: string;
  sectionClass: string;
  aiNodes: AiLayoutInputNode[];
  donorsById: Record<string, FigmaHtmlNode>;
  donorsSnapshotById: Record<string, FigmaDonorSnapshot>;
  containerBoxes: FigmaContainerBox[];
}

function guessSectionContext(name?: string): TracingSectionContext {
  const n = (name || "").toLowerCase();
  if (/header|nav|navbar|шапк|меню/.test(n)) return "header";
  if (/hero|banner|первый экран/.test(n)) return "hero";
  if (/faq|accordion|вопрос/.test(n)) return "faq";
  if (/form|contact|request|форм|заяв/.test(n)) return "form";
  if (/gallery|cases|portfolio|галере/.test(n)) return "gallery";
  if (/slider|carousel|слайдер/.test(n)) return "slider";
  if (/footer|подвал|футер/.test(n)) return "footer";
  return "auto";
}

function extractBoxOnlyStyle(
  item: FigmaStructureItem,
  colorMap: ColorVariableMap,
): string {
  const parts: string[] = [];
  if (item.backgroundColor) {
    parts.push(
      `background-color: ${resolveColorWithMap(item.backgroundColor, colorMap)}`,
    );
  }
  const borderVal = formatBorderFromMeta(item, colorMap);
  if (borderVal) {
    parts.push(`border: ${borderVal}`);
  } else if (item.borderBottom) {
    parts.push(
      `border-bottom: ${item.borderBottom.replace(/#[0-9a-fA-F]{3,8}\b/g, (h) => resolveColorWithMap(h, colorMap))}`,
    );
  } else if (item.borderLeft) {
    parts.push(
      `border-left: ${item.borderLeft.replace(/#[0-9a-fA-F]{3,8}\b/g, (h) => resolveColorWithMap(h, colorMap))}`,
    );
  }
  const radiusVal = formatBorderRadiusFromMeta(item.borderRadius, item);
  if (radiusVal) parts.push(`border-radius: ${radiusVal}`);
  const shadowVal = formatBoxShadowFromMeta(item, colorMap);
  if (shadowVal) parts.push(`box-shadow: ${shadowVal}`);
  return parts.length > 0 ? `${parts.join("; ")};` : "";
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

function isPointInsideBox(
  nx: number,
  ny: number,
  nw: number,
  nh: number,
  box: FigmaContainerBox,
  tol = 4,
): boolean {
  return (
    nx >= box.x - tol &&
    ny >= box.y - tol &&
    nx + nw <= box.x + box.width + tol &&
    ny + nh <= box.y + box.height + tol
  );
}

/**
 * Этап 2: формирует в памяти пул стилизованных Figma-нод-доноров (без записи в БД),
 * готовых к объединению со структурным выводом Stage 1.
 */
export async function buildFigmaSectionDonorPools(
  parsedJson: unknown,
  targetSectionId?: string,
): Promise<FigmaSectionDonorPool[]> {
  if (!parsedJson) return [];

  const { tokens } = parseFigmaColors(parsedJson);
  let colorVars = await getColorVariables().catch(() => []);
  if (tokens.length > 0) {
    colorVars = await appendColorVariables(tokens).catch(() => colorVars);
  }
  const colorMap = buildColorMap(colorVars || []);

  const rawStructure = extractStructureFromJson(parsedJson);
  if (rawStructure.length === 0) return [];

  const enriched = enrichStructureWithSvgAndShapes(rawStructure, parsedJson);
  const sectionsToProcess = targetSectionId
    ? enriched.filter((s) => s.id === targetSectionId)
    : enriched;

  if (sectionsToProcess.length === 0) return [];

  const rawImages = attachSvgBoxesToImages(
    extractImagesFromJson(parsedJson),
    parsedJson,
  );
  const rawSvgs = extractSvgsFromJson(parsedJson).filter(
    (s) => !isCssBoxSvg(s),
  );

  const pools: FigmaSectionDonorPool[] = [];

  for (let idx = 0; idx < sectionsToProcess.length; idx++) {
    const sec = sectionsToProcess[idx];
    const secId = sec.id || `sec-${idx}`;
    const secOriginX = typeof sec.x === "number" ? sec.x : 0;
    const secOriginY = typeof sec.y === "number" ? sec.y : 0;

    const aiNodes: AiLayoutInputNode[] = [];
    const donorsById: Record<string, FigmaHtmlNode> = {};
    const donorsSnapshotById: Record<string, FigmaDonorSnapshot> = {};
    const containerBoxes: FigmaContainerBox[] = [];
    const seenIds = new Set<string>();

    const walkStruct = (item: FigmaStructureItem, isRoot = false) => {
      const hasChildren =
        Array.isArray(item.children) && item.children.length > 0;
      const text = (item.text || "").trim();
      const relX = Math.round((item.x ?? secOriginX) - secOriginX);
      const relY = Math.round((item.y ?? secOriginY) - secOriginY);
      const w = Math.round(item.width ?? 0);
      const h = Math.round(item.height ?? 0);

      if (!isRoot && hasChildren && !text) {
        const boxStyle = extractBoxOnlyStyle(item, colorMap);
        if (boxStyle && w > 0 && h > 0) {
          containerBoxes.push({
            id: item.id || `box-${containerBoxes.length + 1}`,
            name: item.name,
            x: relX,
            y: relY,
            width: w,
            height: h,
            style: boxStyle,
            className: (item.className || "").trim(),
          });
        }
      }

      if (!isRoot && (text || !hasChildren)) {
        const id = item.id || `node-${aiNodes.length + 1}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);

          // Создаём стилизованную ноду-донора через пассивную ветку
          const styledNode = createHtmlNodeFromStructureItem(
            { ...item, children: [] },
            colorMap,
            sec.backgroundColor ?? undefined,
          );
          styledNode._figma = {
            ...(styledNode._figma || {}),
            id,
            x: relX,
            y: relY,
            width: w,
            height: h,
            sectionId: secId,
          };

          const tag = (styledNode.tag || "div").toLowerCase();
          const role: AiLayoutInputNode["role"] =
            tag === "button" || tag === "a" ? "action" : "text";

          aiNodes.push({
            id,
            tag,
            role,
            text: text || undefined,
            fontClass: styledNode.class || undefined,
            hint: item.name || undefined,
            x: relX,
            y: relY,
            w,
            h,
          });

          donorsById[id] = styledNode;
          donorsSnapshotById[id] = {
            id,
            tag,
            role,
            text,
            className: styledNode.class,
            style: styledNode.style,
            x: relX,
            y: relY,
            w,
            h,
          };
        }
      }

      if (hasChildren) {
        for (const ch of item.children!) {
          walkStruct(ch, false);
        }
      }
    };

    walkStruct(sec, true);

    // Картинки секции (со сжатием WebP)
    const secImages = rawImages.filter(
      (img) => !img.sectionId || img.sectionId === secId,
    );

    const compressedImages = await Promise.all(
      secImages.map(async (raw) => {
        const fallback = {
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
        const compressed = await withTimeout(
          compressSingleImage(raw.data, 0.85, "image/webp"),
          4000,
          fallback,
        );
        return { raw, compressed };
      }),
    );

    for (const { raw, compressed } of compressedImages) {
      const id = raw.id || `img-${aiNodes.length + 1}`;
      const existingAiIdx = aiNodes.findIndex((n) => n.id === id);
      const isEmptyPlaceholder =
        existingAiIdx !== -1 &&
        !aiNodes[existingAiIdx].text &&
        aiNodes[existingAiIdx].role === "text";
      if (seenIds.has(id) && !isEmptyPlaceholder) continue;
      seenIds.add(id);

      const relX = Math.round((raw.x ?? secOriginX) - secOriginX);
      const relY = Math.round((raw.y ?? secOriginY) - secOriginY);
      const w = Math.round(raw.width || compressed.activeMeta.width || 0);
      const h = Math.round(raw.height || compressed.activeMeta.height || 0);

      const imgNode = createHtmlNodeFromImage(
        {
          name: raw.name || "Figma Image",
          activeBase64: compressed.activeBase64,
          width: w,
          height: h,
          figmaMeta: {
            id,
            x: relX,
            y: relY,
            width: w,
            height: h,
            sectionId: secId,
          },
          styleMeta: raw,
        },
        colorMap,
      );

      const nextAiNode: AiLayoutInputNode = {
        id,
        tag: "img",
        role: "image",
        hint: raw.name || "image",
        x: relX,
        y: relY,
        w,
        h,
      };
      if (existingAiIdx !== -1) {
        aiNodes[existingAiIdx] = nextAiNode;
      } else {
        aiNodes.push(nextAiNode);
      }

      donorsById[id] = imgNode;
      donorsSnapshotById[id] = {
        id,
        tag: "img",
        role: "image",
        src: compressed.activeBase64,
        alt: raw.name,
        style: imgNode.style,
        x: relX,
        y: relY,
        w,
        h,
      };
    }

    // SVG-иконки секции
    const secSvgs = rawSvgs.filter(
      (svg) => !svg.sectionId || svg.sectionId === secId,
    );
    for (const svg of secSvgs) {
      const id = svg.id || `svg-${aiNodes.length + 1}`;
      const existingAiIdx = aiNodes.findIndex((n) => n.id === id);
      const isEmptyPlaceholder =
        existingAiIdx !== -1 &&
        !aiNodes[existingAiIdx].text &&
        aiNodes[existingAiIdx].role === "text";
      if (seenIds.has(id) && !isEmptyPlaceholder) continue;

      const wrapper = buildSvgWrapperNode(svg);
      if (!wrapper) continue;

      seenIds.add(id);
      const relX = Math.round((svg.x ?? secOriginX) - secOriginX);
      const relY = Math.round((svg.y ?? secOriginY) - secOriginY);
      const w = Math.round(svg.width ?? 24);
      const h = Math.round(svg.height ?? 24);

      wrapper._figma = {
        ...(wrapper._figma || {}),
        id,
        x: relX,
        y: relY,
        width: w,
        height: h,
        sectionId: secId,
      };

      const nextAiNode: AiLayoutInputNode = {
        id,
        tag: "svg",
        role: "svg",
        hint: svg.name || "icon",
        x: relX,
        y: relY,
        w,
        h,
      };
      if (existingAiIdx !== -1) {
        aiNodes[existingAiIdx] = nextAiNode;
      } else {
        aiNodes.push(nextAiNode);
      }

      donorsById[id] = wrapper;
      const innerSvg = Array.isArray(wrapper.children)
        ? (wrapper.children[0] as HtmlNode | undefined)
        : undefined;
      donorsSnapshotById[id] = {
        id,
        tag: "svg",
        role: "svg",
        alt: svg.name,
        style: wrapper.style,
        svgNode: innerSvg,
        x: relX,
        y: relY,
        w,
        h,
      };
    }

    // Привязываем к каждому snapshot ближайший обнимающий containerBox (для переноса стилей в библиотечные слоты)
    if (containerBoxes.length > 0) {
      for (const n of aiNodes) {
        const enclosing = containerBoxes
          .filter((b) => isPointInsideBox(n.x, n.y, n.w, n.h, b))
          .sort((a, b) => a.width * a.height - b.width * b.height);
        if (enclosing[0] && donorsSnapshotById[n.id]) {
          donorsSnapshotById[n.id].boxStyle = enclosing[0].style;
          donorsSnapshotById[n.id].boxClassName = enclosing[0].className;
        }
      }
    }

    pools.push({
      sectionId: secId,
      sectionName: sec.name || `Section ${idx + 1}`,
      width: Math.round(sec.width ?? 1440),
      height: Math.round(sec.height ?? 600),
      previewImage: sec.preview,
      suggestedContext: guessSectionContext(sec.name),
      sectionStyle: extractBoxOnlyStyle(sec, colorMap),
      sectionClass: (sec.className || "").trim(),
      aiNodes,
      donorsById,
      donorsSnapshotById,
      containerBoxes,
    });
  }

  return pools;
}
