import type { HtmlNode } from "@/types/HtmlNode";
import type {
  AiLayoutInputNode,
  TracingSectionContext,
} from "@/actions/generateWireframeLayoutAction";
import type { RefineContainerBox } from "@/actions/ai/library/refineLibraryGroup";
import type { FigmaDonorSnapshot } from "@/actions/hydrateWireframeLibraryAction";
import {
  appendColorVariables,
  getColorVariables,
} from "@/store/figmaColorStorage";
import { parseFigmaColors } from "@/app/design/utils/figmaColorParser";
import {
  annotateFigmaPreview,
  type AnnotatableManualBox,
} from "@/app/design/utils/annotateFigmaPreview";
import {
  buildColorMap,
  createHtmlNodeFromStructureItem,
  enrichStructureWithSvgAndShapes,
  extractStructureFromJson,
  formatBorderFromMeta,
  formatBorderRadiusFromMeta,
  formatBoxShadowFromMeta,
  isTransparentColor,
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
import {
  extractSvgsFromJson,
  isCssBoxSvg,
  type FigmaSvgItem,
} from "./figmaSvgNode.model";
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
  annotatedPreviewImage?: string;
  suggestedContext: TracingSectionContext;
  sectionStyle: string;
  sectionClass: string;
  aiNodes: AiLayoutInputNode[];
  aiContainerBoxes: RefineContainerBox[];
  donorsById: Record<string, FigmaHtmlNode>;
  donorsSnapshotById: Record<string, FigmaDonorSnapshot>;
  containerBoxes: FigmaContainerBox[];
}

function guessSectionContext(
  name: string | undefined,
  height: number,
  aiNodes: AiLayoutInputNode[],
  sectionIndex: number,
  totalSections: number,
): TracingSectionContext {
  const n = (name || "").toLowerCase();
  if (/header|nav|navbar|шапк|меню/.test(n)) return "header";
  if (/hero|banner|первый экран/.test(n)) return "hero";
  if (/faq|accordion|вопрос/.test(n)) return "faq";
  if (/form|contact|request|форм|заяв/.test(n)) return "form";
  if (/gallery|cases|portfolio|галере/.test(n)) return "gallery";
  if (/slider|carousel|слайдер/.test(n)) return "slider";
  if (/footer|подвал|футер/.test(n)) return "footer";

  if (sectionIndex === 0 && height > 0 && height <= 165) {
    return "header";
  }

  const chevronHits = aiNodes.filter((node) => node.svgKind === "chevron").length;
  if (chevronHits >= 2) {
    return "faq";
  }

  const hasCopyright = aiNodes.some((node) =>
    /©|copyright|все права защищены|политика конфиденциальности/i.test(
      node.text || "",
    ),
  );
  if (sectionIndex === totalSections - 1 && hasCopyright) {
    return "footer";
  }

  return "auto";
}

function buildCompactStyleSummary(rawStyle?: string): string | undefined {
  if (!rawStyle || !rawStyle.trim()) return undefined;
  const map = new Map<string, string>();
  for (const decl of rawStyle.split(";")) {
    const idx = decl.indexOf(":");
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (prop && val) map.set(prop, val);
  }

  const parts: string[] = [];
  const fs = map.get("font-size");
  const fw = map.get("font-weight");
  if (fs || fw) {
    parts.push(`${fs || ""}${fw ? `/${fw}` : ""}`);
  }
  const color = map.get("color");
  if (color) parts.push(`c:${color}`);
  const bg = map.get("background-color") || map.get("background");
  if (bg && !isTransparentColor(bg)) parts.push(`bg:${bg}`);
  const border =
    map.get("border") || map.get("border-bottom") || map.get("border-left");
  if (border && border !== "none") parts.push(`b:${border}`);
  const shadow = map.get("box-shadow");
  if (shadow && shadow !== "none") parts.push(`sh:${shadow}`);
  const radius = map.get("border-radius");
  if (radius && radius !== "0" && radius !== "0px") parts.push(`r:${radius}`);

  return parts.length > 0 ? parts.join(" ") : undefined;
}

function classifySvgKind(svg: FigmaSvgItem): string {
  const name = (svg.name || "").toLowerCase();
  const content = (svg.content || "").toLowerCase();
  const w = Math.round(svg.width ?? 0);
  const h = Math.round(svg.height ?? 0);

  if (/search|поиск|magnif|lupa/.test(name)) return "search";
  if (/chevron|caret|arrow-down|expand|plus|minus|toggle/.test(name)) {
    return "chevron";
  }
  if (/arrow|prev|next|slick|swiper/.test(name)) return "arrow";
  if (
    /tg|telegram|vk|youtube|insta|instagram|facebook|twitter|whatsapp|viber|linkedin|tiktok|dzen|rutube|soc/.test(
      name,
    )
  ) {
    return "social";
  }
  if (/star|rating/.test(name)) return "star";
  if (/check|tick/.test(name)) return "check";
  if (/logo|brand/.test(name)) return "logo";

  if (w <= 42 && h <= 42) {
    if (content.includes("<circle") && content.includes("<path")) {
      return "search";
    }
    return "icon";
  }

  return "graphic";
}

function cleanBoxClassName(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  const isTextSlug =
    trimmed.includes("--") ||
    (/\d/.test(trimmed) &&
      trimmed.includes("-") &&
      !trimmed.startsWith("font-"));
  return isTextSlug ? "" : trimmed;
}

function extractBoxOnlyStyle(
  item: FigmaStructureItem,
  colorMap: ColorVariableMap,
): string {
  const parts: string[] = [];
  const rawBg =
    item.backgroundColor ??
    (item as { fill?: string }).fill ??
    (item as { background?: string }).background ??
    undefined;
  if (rawBg && !isTransparentColor(rawBg)) {
    parts.push(
      `background-color: ${resolveColorWithMap(rawBg.trim(), colorMap)}`,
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

function mergeStyleStrings(base: string, extra: string): string {
  if (!base) return extra;
  if (!extra) return base;
  const map = new Map<string, string>();
  for (const raw of [base, extra]) {
    for (const decl of raw.split(";")) {
      const idx = decl.indexOf(":");
      if (idx === -1) continue;
      const prop = decl.slice(0, idx).trim().toLowerCase();
      const val = decl.slice(idx + 1).trim();
      if (prop && val && !map.has(prop)) {
        map.set(prop, val);
      }
    }
  }
  const joined = Array.from(map.entries())
    .map(([p, v]) => `${p}: ${v}`)
    .join("; ");
  return joined ? `${joined};` : "";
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

function isNodeCenterInsideBox(
  nx: number,
  ny: number,
  nw: number,
  nh: number,
  box: { x: number; y: number; width: number; height: number },
  tol = 6,
): boolean {
  const cx = nx + nw / 2;
  const cy = ny + nh / 2;
  return (
    cx >= box.x - tol &&
    cx <= box.x + box.width + tol &&
    cy >= box.y - tol &&
    cy <= box.y + box.height + tol
  );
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
  manualBoxes?: AnnotatableManualBox[],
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
    const secWidth = Math.round(sec.width ?? 1440);
    const secHeight = Math.round(sec.height ?? 600);

    const aiNodes: AiLayoutInputNode[] = [];
    const donorsById: Record<string, FigmaHtmlNode> = {};
    const donorsSnapshotById: Record<string, FigmaDonorSnapshot> = {};
    const containerBoxes: FigmaContainerBox[] = [];
    const pendingEmptyShapes: Array<{
      id: string;
      item: FigmaStructureItem;
      box: FigmaContainerBox;
      parentFrameId?: string;
      parentFrameName?: string;
    }> = [];
    const parentFrameByNodeId = new Map<
      string,
      { id: string; name?: string }
    >();
    const seenIds = new Set<string>();

    const walkStruct = (
      item: FigmaStructureItem,
      isRoot = false,
      parentFrameId?: string,
      parentFrameName?: string,
    ) => {
      const hasChildren =
        Array.isArray(item.children) && item.children.length > 0;
      const text = (item.text || "").trim();
      const relX = Math.round((item.x ?? secOriginX) - secOriginX);
      const relY = Math.round((item.y ?? secOriginY) - secOriginY);
      const w = Math.round(item.width ?? 0);
      const h = Math.round(item.height ?? 0);

      if (item.id && parentFrameId) {
        parentFrameByNodeId.set(item.id, {
          id: parentFrameId,
          name: parentFrameName,
        });
      }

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
            className: cleanBoxClassName(item.className),
          });
        }
      }

      if (!isRoot && !hasChildren && !text) {
        const id = item.id || `shape-${pendingEmptyShapes.length + 1}`;
        const boxStyle = extractBoxOnlyStyle(item, colorMap);
        const effW =
          w === 0 && h > 0 && boxStyle
            ? Math.max(1, Math.round(item.strokeWeight ?? 2))
            : w;
        const effH =
          h === 0 && w > 0 && boxStyle
            ? Math.max(1, Math.round(item.strokeWeight ?? 2))
            : h;
        if (boxStyle && effW > 0 && effH > 0) {
          pendingEmptyShapes.push({
            id,
            item,
            box: {
              id,
              name: item.name,
              x: relX,
              y: relY,
              width: effW,
              height: effH,
              style: boxStyle,
              className: cleanBoxClassName(item.className),
            },
            parentFrameId,
            parentFrameName,
          });
        }
      } else if (!isRoot && text) {
        const id = item.id || `node-${aiNodes.length + 1}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);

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
            text,
            fontClass: styledNode.class || undefined,
            styleSummary: buildCompactStyleSummary(styledNode.style),
            parentFrameId,
            parentFrameName,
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
        const nextParentId = isRoot ? undefined : item.id || parentFrameId;
        const nextParentName = isRoot
          ? undefined
          : item.name || parentFrameName;
        for (const ch of item.children!) {
          walkStruct(ch, false, nextParentId, nextParentName);
        }
      }
    };

    walkStruct(sec, true);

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
      if (seenIds.has(id)) continue;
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

      const pFrame = parentFrameByNodeId.get(id);
      aiNodes.push({
        id,
        tag: "img",
        role: "image",
        styleSummary: buildCompactStyleSummary(imgNode.style),
        parentFrameId: pFrame?.id,
        parentFrameName: pFrame?.name,
        hint: raw.name || "image",
        x: relX,
        y: relY,
        w,
        h,
      });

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

    const secSvgs = rawSvgs.filter(
      (svg) => !svg.sectionId || svg.sectionId === secId,
    );
    for (const svg of secSvgs) {
      const id = svg.id || `svg-${aiNodes.length + 1}`;
      if (seenIds.has(id)) continue;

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

      const pFrame = parentFrameByNodeId.get(id);
      aiNodes.push({
        id,
        tag: "svg",
        role: "svg",
        svgKind: classifySvgKind(svg),
        parentFrameId: pFrame?.id,
        parentFrameName: pFrame?.name,
        hint: svg.name || "icon",
        x: relX,
        y: relY,
        w,
        h,
      });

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

    // Распределяем пустые фигуры (RECTANGLE / shapes):
    // 1) полноширинный фон секции -> в sectionStyle
    // 2) фоновая плашка, внутри которой есть контент -> в containerBoxes
    // 3) самостоятельный декоративный элемент (разделитель/точка/плашка без текста) -> в aiNodes/donorsById
    let sectionStyle = extractBoxOnlyStyle(sec, colorMap);

    for (const entry of pendingEmptyShapes) {
      if (seenIds.has(entry.id)) continue;

      const isFullSectionBg =
        entry.box.width >= secWidth * 0.92 &&
        entry.box.height >= secHeight * 0.85 &&
        entry.box.x <= 16 &&
        entry.box.y <= 16;

      if (isFullSectionBg) {
        if (
          !sectionStyle.includes("background-color") &&
          entry.box.style.includes("background-color")
        ) {
          sectionStyle = mergeStyleStrings(sectionStyle, entry.box.style);
        }
        continue;
      }

      const enclosedCount = aiNodes.filter((n) =>
        isNodeCenterInsideBox(n.x, n.y, n.w, n.h, entry.box, 6),
      ).length;

      if (enclosedCount >= 1 && entry.box.width >= 16 && entry.box.height >= 14) {
        containerBoxes.push(entry.box);
        continue;
      }

      seenIds.add(entry.id);
      const styledNode = createHtmlNodeFromStructureItem(
        { ...entry.item, children: [] },
        colorMap,
        sec.backgroundColor ?? undefined,
      );
      const sizeParts: string[] = [];
      if (entry.box.height <= 6) {
        sizeParts.push(
          `width: 100%; max-width: ${entry.box.width}px; height: ${Math.max(1, entry.box.height)}px; flex-shrink: 0;`,
        );
      } else if (entry.box.width <= 6) {
        sizeParts.push(
          `width: ${Math.max(1, entry.box.width)}px; height: ${entry.box.height}px; flex-shrink: 0;`,
        );
      } else {
        sizeParts.push(
          `width: ${entry.box.width}px; height: ${entry.box.height}px; flex-shrink: 0;`,
        );
      }
      styledNode.style = mergeStyleStrings(
        styledNode.style || entry.box.style,
        sizeParts.join(" "),
      );
      styledNode._figma = {
        ...(styledNode._figma || {}),
        id: entry.id,
        x: entry.box.x,
        y: entry.box.y,
        width: entry.box.width,
        height: entry.box.height,
        sectionId: secId,
      };

      aiNodes.push({
        id: entry.id,
        tag: "div",
        role: "text",
        styleSummary: buildCompactStyleSummary(styledNode.style),
        parentFrameId: entry.parentFrameId,
        parentFrameName: entry.parentFrameName,
        hint: entry.item.name || "shape",
        x: entry.box.x,
        y: entry.box.y,
        w: entry.box.width,
        h: entry.box.height,
      });

      donorsById[entry.id] = styledNode;
      donorsSnapshotById[entry.id] = {
        id: entry.id,
        tag: "div",
        role: "text",
        className: styledNode.class,
        style: styledNode.style,
        x: entry.box.x,
        y: entry.box.y,
        w: entry.box.width,
        h: entry.box.height,
      };
    }

    // Привязываем к каждому snapshot (и к aiNode) ближайший обнимающий containerBox
    if (containerBoxes.length > 0) {
      for (const n of aiNodes) {
        const enclosing = containerBoxes
          .filter((b) => isPointInsideBox(n.x, n.y, n.w, n.h, b))
          .sort((a, b) => a.width * a.height - b.width * b.height);
        if (enclosing[0]) {
          if (!n.parentFrameId) {
            n.parentFrameId = enclosing[0].id;
            n.parentFrameName = enclosing[0].name;
          }
          const boxSummary = buildCompactStyleSummary(enclosing[0].style);
          if (boxSummary) {
            n.styleSummary = [n.styleSummary, `box(${boxSummary})`]
              .filter(Boolean)
              .join(" ");
          }
          if (donorsSnapshotById[n.id]) {
            donorsSnapshotById[n.id].boxStyle = enclosing[0].style;
            donorsSnapshotById[n.id].boxClassName = enclosing[0].className;
            donorsSnapshotById[n.id].boxW = enclosing[0].width;
            donorsSnapshotById[n.id].boxH = enclosing[0].height;
            let pt = Math.max(0, Math.round(n.y - enclosing[0].y));
            let pb = Math.max(
              0,
              Math.round(enclosing[0].y + enclosing[0].height - (n.y + n.h)),
            );
            let pl = Math.max(0, Math.round(n.x - enclosing[0].x));
            let pr = Math.max(
              0,
              Math.round(enclosing[0].x + enclosing[0].width - (n.x + n.w)),
            );
            if (Math.abs(pt - pb) <= 2) pt = pb = Math.round((pt + pb) / 2);
            if (Math.abs(pl - pr) <= 2) pl = pr = Math.round((pl + pr) / 2);
            if (pt > 0 || pr > 0 || pb > 0 || pl > 0) {
              donorsSnapshotById[n.id].boxPadding =
                pt === pb && pl === pr
                  ? pt === pl
                    ? `${pt}px`
                    : `${pt}px ${pl}px`
                  : `${pt}px ${pr}px ${pb}px ${pl}px`;
            }
          }
        }
      }
    }

    // Сортируем ноды в визуальном порядке чтения (сверху вниз, слева направо)
    aiNodes.sort((a, b) => (Math.abs(a.y - b.y) > 8 ? a.y - b.y : a.x - b.x));

    // Проставляем сквозные метки mark для Set-of-Mark разметки
    aiNodes.forEach((n, index) => {
      n.mark = index + 1;
    });

    const aiContainerBoxes: RefineContainerBox[] = containerBoxes.map((cb) => ({
      id: cb.id,
      name: cb.name,
      x: cb.x,
      y: cb.y,
      w: cb.width,
      h: cb.height,
      styleSummary: buildCompactStyleSummary(cb.style),
    }));

    const annotatedPreviewImage = await annotateFigmaPreview({
      previewDataUrl: sec.preview,
      sectionWidth: secWidth,
      sectionHeight: secHeight,
      nodes: aiNodes.map((n) => ({
        mark: n.mark!,
        role: n.role,
        x: n.x,
        y: n.y,
        w: n.w,
        h: n.h,
      })),
      boxes: aiContainerBoxes.map((b) => ({
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
      })),
      manualBoxes,
    }).catch(() => undefined);

    pools.push({
      sectionId: secId,
      sectionName: sec.name || `Section ${idx + 1}`,
      width: secWidth,
      height: secHeight,
      previewImage: sec.preview,
      annotatedPreviewImage,
      suggestedContext: guessSectionContext(
        sec.name,
        secHeight,
        aiNodes,
        idx,
        sectionsToProcess.length,
      ),
      sectionStyle,
      sectionClass: cleanBoxClassName(sec.className),
      aiNodes,
      aiContainerBoxes,
      donorsById,
      donorsSnapshotById,
      containerBoxes,
    });
  }

  return pools;
}