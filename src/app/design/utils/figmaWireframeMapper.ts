// design/utils/figmaWireframeMapper.ts

import type {
  AiLayoutInputNode,
  TracingSectionContext,
} from "@/actions/generateWireframeLayoutAction";
import type { FigmaDonorSnapshot } from "@/actions/hydrateWireframeLibraryAction";
import {
  enrichStructureWithSvgAndShapes,
  extractStructureFromJson,
  type FigmaStructureItem,
} from "@/app/design/models/figmaTextNode.model";
import { extractImagesFromJson } from "@/app/design/models/figmaImageNode.model";
import {
  extractSvgsFromJson,
  isCssBoxSvg,
} from "@/app/design/models/figmaSvgNode.model";

export interface PreparedFigmaSectionForAi {
  sectionId: string;
  sectionName: string;
  width: number;
  height: number;
  previewImage?: string;
  suggestedContext: TracingSectionContext;
  nodes: AiLayoutInputNode[];
  donorsById: Record<string, FigmaDonorSnapshot>;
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

export function extractSectionsForAiMatching(
  parsedJson: unknown,
): PreparedFigmaSectionForAi[] {
  if (!parsedJson) return [];

  const rawStructure = extractStructureFromJson(parsedJson);
  if (rawStructure.length === 0) return [];

  const enriched = enrichStructureWithSvgAndShapes(rawStructure, parsedJson);
  const allImages = extractImagesFromJson(parsedJson);
  const allSvgs = extractSvgsFromJson(parsedJson).filter(
    (s) => !isCssBoxSvg(s),
  );

  return enriched.map((sec, idx) => {
    const secId = sec.id || `sec-${idx}`;
    const secOriginX = typeof sec.x === "number" ? sec.x : 0;
    const secOriginY = typeof sec.y === "number" ? sec.y : 0;

    const nodes: AiLayoutInputNode[] = [];
    const donorsById: Record<string, FigmaDonorSnapshot> = {};
    const seenIds = new Set<string>();

    const walkStruct = (item: FigmaStructureItem, isRoot = false) => {
      const hasChildren =
        Array.isArray(item.children) && item.children.length > 0;
      const text = (item.text || "").trim();

      // Пропускаем корневую секцию-контейнер — передаём листовые/контентные элементы
      if (!isRoot && (text || !hasChildren)) {
        const id = item.id || `node-${nodes.length + 1}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const tag = (item.tag || "div").toLowerCase();
          const role: AiLayoutInputNode["role"] =
            tag === "button" || tag === "a" ? "action" : "text";

          nodes.push({
            id,
            tag,
            role,
            text: text || undefined,
            fontClass: item.className || undefined,
            hint: item.name || undefined,
            x: Math.round((item.x ?? secOriginX) - secOriginX),
            y: Math.round((item.y ?? secOriginY) - secOriginY),
            w: Math.round(item.width ?? 0),
            h: Math.round(item.height ?? 0),
          });

          donorsById[id] = {
            id,
            tag,
            role,
            text,
            className: item.className,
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

    for (const img of allImages) {
      if (img.sectionId && img.sectionId !== secId) continue;
      const id = img.id || `img-${nodes.length + 1}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      nodes.push({
        id,
        tag: "img",
        role: "image",
        hint: img.name || "image",
        x: Math.round((img.x ?? secOriginX) - secOriginX),
        y: Math.round((img.y ?? secOriginY) - secOriginY),
        w: Math.round(img.width ?? 0),
        h: Math.round(img.height ?? 0),
      });

      donorsById[id] = {
        id,
        tag: "img",
        role: "image",
        src: img.data,
        alt: img.name,
      };
    }

    for (const svg of allSvgs) {
      if (svg.sectionId && svg.sectionId !== secId) continue;
      const id = svg.id || `svg-${nodes.length + 1}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      nodes.push({
        id,
        tag: "svg",
        role: "svg",
        hint: svg.name || "icon",
        x: Math.round((svg.x ?? secOriginX) - secOriginX),
        y: Math.round((svg.y ?? secOriginY) - secOriginY),
        w: Math.round(svg.width ?? 0),
        h: Math.round(svg.height ?? 0),
      });

      donorsById[id] = {
        id,
        tag: "svg",
        role: "svg",
        alt: svg.name,
      };
    }

    return {
      sectionId: secId,
      sectionName: sec.name || `Section ${idx + 1}`,
      width: Math.round(sec.width ?? 1440),
      height: Math.round(sec.height ?? 600),
      previewImage: sec.preview,
      suggestedContext: guessSectionContext(sec.name),
      nodes,
      donorsById,
    };
  });
}
