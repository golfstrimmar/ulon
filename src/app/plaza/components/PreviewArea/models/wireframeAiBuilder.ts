import type { HtmlNode } from "@/types/HtmlNode";
import type {
  AiLayoutGroup,
  AiLayoutInputNode,
  TracingSectionContext,
} from "@/actions/generateWireframeLayoutAction";
import { getNodeKey } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  computeBoundingRect,
  isContained,
  isSameBounds,
  mergeInlineStyles,
  type LayoutRect,
  type OverlayMetrics,
  type RawFigmaNodeEntry,
  type WireframeBox,
} from "./wireframeTypes";
import {
  collectFigmaNodesFromTree,
  extractCssFromSvgNode,
} from "./wireframeFigmaCollector";
import containerJson from "../../../../../../public/json/container.json";

interface PreparedFigmaContext {
  entries: RawFigmaNodeEntry[];
  leafEntries: RawFigmaNodeEntry[];
  containerEntries: RawFigmaNodeEntry[];
  absorbedSvgByContainerKey: Map<
    string,
    { css: string; consumedKeys: string[] }
  >;
  absorbedSvgKeys: Set<string>;
  svgCssBoxesMap: Map<string, string>;
  scale: number;
  originX: number;
  originY: number;
  usePageCoords: boolean;
  toScreenRect: (e: RawFigmaNodeEntry) => LayoutRect;
}

const CONTAINER_VISUAL_PROPS = new Set([
  "background",
  "background-color",
  "background-image",
  "border",
  "border-top",
  "border-right",
  "border-bottom",
  "border-left",
  "border-color",
  "border-width",
  "border-style",
  "border-radius",
  "box-shadow",
]);

function extractVisualContainerStyles(style?: string): string {
  if (!style || !style.trim()) return "";
  const kept: string[] = [];
  for (const raw of style.split(";")) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const prop = trimmed.slice(0, idx).trim().toLowerCase();
    const val = trimmed.slice(idx + 1).trim();
    if (prop && val && CONTAINER_VISUAL_PROPS.has(prop)) {
      kept.push(`${prop}: ${val}`);
    }
  }
  return kept.length > 0 ? `${kept.join("; ")};` : "";
}

function prepareFigmaContext(
  tree: HtmlNode[],
  options: {
    containerWidth: number;
    overlayMetrics?: OverlayMetrics;
    scaleMode?: "auto" | "1x" | "2x";
    existingDonorKeys?: Set<string>;
  },
): PreparedFigmaContext | null {
  const entries = collectFigmaNodesFromTree(tree).filter(
    (e) => !options.existingDonorKeys?.has(e.key),
  );
  if (entries.length === 0) return null;

  const uniqueSections = new Set(
    entries.map((e) => e.sectionId).filter(Boolean),
  );
  const usePageCoords = uniqueSections.size > 1;

  let refWidth = 0;
  for (const e of entries) {
    const x = usePageCoords ? e.pageX : e.x;
    const right = x + e.width;
    if (right > refWidth) refWidth = right;
    if (e.sectionWidth > refWidth) {
      refWidth = e.sectionWidth;
    }
  }

  let scale = 1;
  const imgW = options.overlayMetrics?.imgWidth || 0;
  if (options.scaleMode === "2x") {
    scale = 2;
  } else if (options.scaleMode === "1x") {
    scale = 1;
  } else if (
    options.overlayMetrics?.hasActiveOverlay &&
    imgW > 0 &&
    refWidth > 0
  ) {
    const ratio = imgW / refWidth;
    if (Math.abs(ratio - 2) < 0.08) {
      scale = 2;
    } else if (ratio < 0.98) {
      scale = ratio;
    } else {
      scale = 1;
    }
  }

  let originX = 0;
  let originY = 0;

  if (options.overlayMetrics?.hasActiveOverlay) {
    originY = options.overlayMetrics.offsetY || 0;
    if (
      options.overlayMetrics.align === "center" &&
      options.containerWidth > 0
    ) {
      const targetWidth = imgW > 0 ? imgW : refWidth * scale;
      originX =
        (options.containerWidth - targetWidth) / 2 +
        (options.overlayMetrics.offsetX || 0);
    } else {
      originX = options.overlayMetrics.offsetX || 0;
    }
  }

  const toScreenRect = (e: RawFigmaNodeEntry): LayoutRect => {
    const rawX = usePageCoords ? e.pageX : e.x;
    const rawY = usePageCoords ? e.pageY : e.y;
    return {
      x: Math.round(originX + rawX * scale),
      y: Math.round(originY + rawY * scale),
      width: Math.max(2, Math.round(e.width * scale)),
      height: Math.max(2, Math.round(e.height * scale)),
    };
  };

  const tol = Math.max(4, Math.round(4 * scale));
  const absorbedSvgKeys = new Set<string>();
  const absorbedSvgByContainerKey = new Map<
    string,
    { css: string; consumedKeys: string[] }
  >();
  const svgCssBoxesMap = new Map<string, string>();

  const containerEntries = entries.filter((e) => e.isContainerNode);
  const imageEntries = entries.filter((e) => e.isImageBlock);
  const svgCssCache = new Map<string, string>();

  for (const item of entries) {
    if (!item.isSvgShape) continue;
    const css = extractCssFromSvgNode(item.node);
    if (css) svgCssCache.set(item.key, css);
  }

  // Проход 1: точное совпадение SVG-подложек с контейнерами и картинками
  for (const item of entries) {
    const extractedCss = svgCssCache.get(item.key);
    if (!extractedCss) continue;

    const itemRect = toScreenRect(item);
    const exactTarget =
      containerEntries.find((other) =>
        isSameBounds(itemRect, toScreenRect(other), tol),
      ) ||
      imageEntries.find((other) =>
        isSameBounds(itemRect, toScreenRect(other), tol),
      );

    if (exactTarget) {
      const prev = absorbedSvgByContainerKey.get(exactTarget.key) || {
        css: "",
        consumedKeys: [],
      };
      absorbedSvgByContainerKey.set(exactTarget.key, {
        css: mergeInlineStyles(prev.css, extractedCss),
        consumedKeys: [...prev.consumedKeys, item.key],
      });
      absorbedSvgKeys.add(item.key);
    }
  }

  // Проход 2: дублирующие подложки секций, групповые плашки и пустые CSS-плашки
  for (const item of entries) {
    if (absorbedSvgKeys.has(item.key)) continue;
    const extractedCss = svgCssCache.get(item.key);
    if (!extractedCss) continue;

    const itemRect = toScreenRect(item);

    const nearContainer = containerEntries.find((other) => {
      if (!other.sectionId || other.sectionId !== item.sectionId) return false;
      const oRect = toScreenRect(other);
      return (
        Math.abs(itemRect.x - oRect.x) <= tol &&
        Math.abs(itemRect.y - oRect.y) <= tol &&
        itemRect.width >= oRect.width * 0.88 &&
        itemRect.height >= oRect.height * 0.88
      );
    });

    if (nearContainer) {
      const prev = absorbedSvgByContainerKey.get(nearContainer.key) || {
        css: "",
        consumedKeys: [],
      };
      absorbedSvgByContainerKey.set(nearContainer.key, {
        css: mergeInlineStyles(extractedCss, prev.css),
        consumedKeys: [...prev.consumedKeys, item.key],
      });
      absorbedSvgKeys.add(item.key);
      continue;
    }

    const containedCount = entries.filter((other) => {
      if (
        other === item ||
        other.isContainerNode ||
        absorbedSvgKeys.has(other.key)
      ) {
        return false;
      }
      const otherRect = toScreenRect(other);
      return (
        isContained(otherRect, itemRect, tol) &&
        otherRect.width * otherRect.height <
          itemRect.width * itemRect.height * 0.9
      );
    }).length;

    if (containedCount >= 1) {
      const prev = absorbedSvgByContainerKey.get(item.key) || {
        css: "",
        consumedKeys: [],
      };
      absorbedSvgByContainerKey.set(item.key, {
        css: mergeInlineStyles(prev.css, extractedCss),
        consumedKeys: [...prev.consumedKeys, item.key],
      });
      absorbedSvgKeys.add(item.key);
    } else {
      svgCssBoxesMap.set(item.key, extractedCss);
    }
  }

  const leafEntries = entries.filter(
    (e) => !e.isContainerNode && !absorbedSvgKeys.has(e.key),
  );

  return {
    entries,
    leafEntries,
    containerEntries,
    absorbedSvgByContainerKey,
    absorbedSvgKeys,
    svgCssBoxesMap,
    scale,
    originX,
    originY,
    usePageCoords,
    toScreenRect,
  };
}

function getTextPreview(node: HtmlNode): string {
  if (node.text && node.text.trim()) {
    return node.text.trim().slice(0, 60);
  }
  if (Array.isArray(node.children)) {
    for (const ch of node.children) {
      const t = getTextPreview(ch);
      if (t) return t;
    }
  }
  return "";
}

export function findFigmaPreviewImage(
  tree: HtmlNode[],
  excludeKeys?: Set<string>,
): string | undefined {
  let found: string | undefined;
  function walk(list: HtmlNode[]) {
    for (const node of list) {
      const key = getNodeKey(node);
      const previewVal =
        (node as any)._figma?.preview ||
        node.attributes?.["data-figma-preview"];
      if ((!key || !excludeKeys?.has(key)) && previewVal) {
        found = previewVal;
        return;
      }
      if (Array.isArray(node.children)) {
        walk(node.children);
        if (found) return;
      }
    }
  }
  walk(tree);
  return found;
}

/**
 * Сжимает превью-картинку перед отправкой в Server Action (чтобы не упереться
 * в лимит Next.js 1 MB и перевести PNG/SVG в компактный JPEG).
 */
export function compressPreviewImageForAi(
  dataUrl?: string,
  maxWidth = 1024,
  quality = 0.72,
): Promise<string | undefined> {
  if (!dataUrl || typeof window === "undefined") {
    return Promise.resolve(undefined);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const natW = Math.max(1, img.naturalWidth || 1024);
        const natH = Math.max(1, img.naturalHeight || 768);
        const ratio = natW > maxWidth ? maxWidth / natW : 1;
        const targetW = Math.max(1, Math.round(natW * ratio));
        const targetH = Math.max(1, Math.round(natH * ratio));

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(undefined);
          return;
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const jpegUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(jpegUrl);
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = dataUrl;
  });
}

function getFigmaLayerName(node: HtmlNode | undefined): string {
  if (!node) return "";
  const figma = (node as HtmlNode & { _figma?: { name?: string } })._figma;
  return figma?.name || node.attributes?.["data-name"] || "";
}

function isMagnifyingGlassSvg(node: HtmlNode | undefined): boolean {
  if (!node) return false;
  const cls = `${getFigmaLayerName(node)} ${node.class || ""} ${node.attributes?.["aria-label"] || ""}`.toLowerCase();
  if (
    cls.includes("search") ||
    cls.includes("magnif") ||
    cls.includes("loupe") ||
    cls.includes("find") ||
    cls.includes("поиск") ||
    cls.includes("лупа")
  ) {
    return true;
  }

  const findSvg = (n: HtmlNode): HtmlNode | null => {
    if ((n.tag || "").trim().toLowerCase() === "svg") return n;
    if (Array.isArray(n.children)) {
      for (const ch of n.children) {
        if (typeof ch !== "string") {
          const found = findSvg(ch);
          if (found) return found;
        }
      }
    }
    return null;
  };

  const svg = findSvg(node);
  if (!svg || !Array.isArray(svg.children)) return false;

  const kids = svg.children.filter(
    (ch): ch is HtmlNode => typeof ch !== "string",
  );
  if (kids.length === 0 || kids.length > 3) return false;

  const tags = kids.map((k) => (k.tag || "").trim().toLowerCase());
  const hasCircle = tags.includes("circle");
  const lines = kids.filter((k) => (k.tag || "").trim().toLowerCase() === "line");
  const paths = kids.filter((k) => (k.tag || "").trim().toLowerCase() === "path");

  // Классическая лупа: <circle> + прямая диагональная ручка (<line> или <path> без кривых C/Q/A/S/T)
  if (hasCircle && kids.length === 2) {
    if (lines.length === 1) {
      const x1 = parseFloat(lines[0].attributes?.x1 || "0");
      const y1 = parseFloat(lines[0].attributes?.y1 || "0");
      const x2 = parseFloat(lines[0].attributes?.x2 || "0");
      const y2 = parseFloat(lines[0].attributes?.y2 || "0");
      if (Math.abs(x2 - x1) >= 2 && Math.abs(y2 - y1) >= 2) {
        return true;
      }
    }
    if (paths.length === 1) {
      const d = (paths[0].attributes?.d || "").trim();
      const hasCurves = /[cqast]/i.test(d);
      // Только короткий прямой отрезок-ручка (без кривых, иначе это может быть иконка профиля/часов)
      if (!hasCurves && /^[mM]\s*[\d.-]+[\s,]+[\d.-]+\s*[lL]\s*[\d.-]+[\s,]+[\d.-]+\s*$/.test(d)) {
        return true;
      }
    }
  }

  // Heroicons / стандартный single-path поиска (m21 21...)
  const pathDs = paths.map((k) => k.attributes?.d || "");
  if (pathDs.some((d) => /^m21\s*21\b/i.test(d.trim()))) {
    return true;
  }

  return false;
}

export function prepareAiLayoutInput(
  tree: HtmlNode[],
  options: {
    containerWidth: number;
    overlayMetrics?: OverlayMetrics;
    scaleMode?: "auto" | "1x" | "2x";
    existingDonorKeys?: Set<string>;
  },
): AiLayoutInputNode[] {
  const ctx = prepareFigmaContext(tree, options);
  if (!ctx) return [];

  return ctx.leafEntries.map((e) => {
    const rawX = ctx.usePageCoords ? e.pageX : e.x;
    const rawY = ctx.usePageCoords ? e.pageY : e.y;
    const role: AiLayoutInputNode["role"] = e.isImageBlock
      ? "image"
      : e.isSvgShape
        ? "svg"
        : e.tag === "a" || e.tag === "button"
          ? "action"
          : "text";

    const fontClass = (e.node.class || "")
      .split(/\s+/)
      .find((c) => c.startsWith("font-"));

    return {
      id: e.key,
      tag: e.isImageBlock ? "img" : e.isSvgShape ? "svg" : e.tag || "p",
      role,
      text:
        role === "text" || role === "action"
          ? getTextPreview(e.node)
          : undefined,
      fontClass,
      hint: e.isSvgShape
        ? isMagnifyingGlassSvg(e.node)
          ? "search-icon"
          : getFigmaLayerName(e.node) || undefined
        : undefined,
      x: Math.round(rawX),
      y: Math.round(rawY),
      w: Math.round(e.width),
      h: Math.round(e.height),
    };
  });
}

export function buildWireframeBoxesFromAiPlan(
  tree: HtmlNode[],
  aiGroups: AiLayoutGroup[],
  options: {
    containerWidth: number;
    overlayMetrics?: OverlayMetrics;
    scaleMode?: "auto" | "1x" | "2x";
    existingDonorKeys?: Set<string>;
    sectionContext?: TracingSectionContext;
  },
): WireframeBox[] {
  const ctx = prepareFigmaContext(tree, options);
  if (!ctx) return [];

  const stamp = Date.now();
  let seq = 0;
  const nextId = (prefix: string) =>
    `${prefix}_${stamp}_${seq++}_${Math.random().toString(36).substring(2, 6)}`;

  // 1. Создаём WireframeBox для всех листовых элементов (SVG-плашки сразу превращаем в div со стилями)
  const leafBoxByKey = new Map<string, WireframeBox>();
  for (const e of ctx.leafEntries) {
    const rect = ctx.toScreenRect(e);
    const cssBoxStyle = ctx.svgCssBoxesMap.get(e.key);
    leafBoxByKey.set(e.key, {
      id: nextId(cssBoxStyle ? "ai_css_box" : "ai_leaf"),
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      scale: ctx.scale,
      tag: cssBoxStyle ? "div" : "",
      style: cssBoxStyle || undefined,
      donorKey: cssBoxStyle ? undefined : e.key,
      consumedDonorKeys: cssBoxStyle ? [e.key] : undefined,
      sortPriority: 0,
    });
  }

  // 2. Маппинг ID групп от ИИ в уникальные WireframeBox ID
  const groupIdMap = new Map<string, string>();
  const validGroups: AiLayoutGroup[] = [];
  for (const g of aiGroups) {
    if (!g || !g.id || groupIdMap.has(g.id)) continue;
    groupIdMap.set(g.id, nextId(`ai_${g.tag || "box"}`));
    validGroups.push(g);
  }

  const assignedLeafKeys = new Set<string>();
  const groupBoxByRealId = new Map<string, WireframeBox>();
  const childrenRectsByGroupId = new Map<string, LayoutRect[]>();

  const pushRectToGroup = (groupId: string, rect: LayoutRect) => {
    const arr = childrenRectsByGroupId.get(groupId) || [];
    arr.push(rect);
    childrenRectsByGroupId.set(groupId, arr);
  };

  for (const g of validGroups) {
    const realId = groupIdMap.get(g.id)!;
    const mappedParentId =
      g.parentId && groupIdMap.has(g.parentId) && g.parentId !== g.id
        ? groupIdMap.get(g.parentId)
        : undefined;

    let style = "";
    if (g.direction === "row") {
      style = "display: flex; flex-direction: row; align-items: flex-start;";
    } else if (g.direction === "column") {
      style = "display: flex; flex-direction: column;";
    } else if (g.direction === "wrap") {
      style =
        "display: flex; flex-direction: row; flex-wrap: wrap; align-items: stretch; gap: 16px;";
    }

    const hasMenuPreset =
      g.componentPreset === "header-menu" ||
      g.componentPreset === "burger" ||
      g.componentPreset === "menu-horisontal-active-point";
    const hasSearchPreset =
      g.componentPreset === "search-f" ||
      g.componentPreset === "search-small";
    const resolvedTag = hasMenuPreset
      ? "ul"
      : hasSearchPreset
        ? "div"
        : g.tag || "div";
    const isUl = resolvedTag === "ul";
    const isLi = resolvedTag === "li";
    const sortPriority =
      resolvedTag === "section" ||
      resolvedTag === "header" ||
      resolvedTag === "footer"
        ? 3
        : isLi
          ? 1
          : 2;

    const groupBox: WireframeBox = {
      id: realId,
      x: 0,
      y: 0,
      width: 2,
      height: 2,
      scale: ctx.scale,
      tag: resolvedTag,
      style: style || undefined,
      sortPriority,
      parentId: mappedParentId,
      listItemPreset: hasMenuPreset
        ? "a"
        : isUl && g.listPreset && g.listPreset !== "none"
          ? g.listPreset
          : undefined,
      componentPreset:
        (isUl || hasSearchPreset) &&
        g.componentPreset &&
        g.componentPreset !== "none"
          ? g.componentPreset
          : undefined,
      activeDonorKey:
        isUl && g.activeDonorId && g.activeDonorId.trim()
          ? g.activeDonorId.trim()
          : undefined,
    };

    if (Array.isArray(g.childDonorIds)) {
      for (const donorId of g.childDonorIds) {
        if (assignedLeafKeys.has(donorId)) continue;
        const leafBox = leafBoxByKey.get(donorId);
        if (!leafBox) continue;

        assignedLeafKeys.add(donorId);
        leafBox.parentId = realId;
        pushRectToGroup(realId, {
          x: leafBox.x,
          y: leafBox.y,
          width: leafBox.width,
          height: leafBox.height,
        });
      }
    }

    groupBoxByRealId.set(realId, groupBox);
  }

  // 3. Страховка от пропущенных нод
  const groupBoxesList = Array.from(groupBoxByRealId.values());
  const rootGroups = groupBoxesList.filter((b) => !b.parentId);

  for (const [key, leafBox] of leafBoxByKey.entries()) {
    if (assignedLeafKeys.has(key)) continue;
    assignedLeafKeys.add(key);
    if (rootGroups.length === 1) {
      leafBox.parentId = rootGroups[0].id;
      pushRectToGroup(rootGroups[0].id, {
        x: leafBox.x,
        y: leafBox.y,
        width: leafBox.width,
        height: leafBox.height,
      });
    }
  }

  // 4. Вычисляем bounding rect для каждой группы снизу вверх
  const childrenMap = new Map<string, WireframeBox[]>();
  for (const gb of groupBoxesList) {
    if (gb.parentId) {
      const list = childrenMap.get(gb.parentId) || [];
      list.push(gb);
      childrenMap.set(gb.parentId, list);
    }
  }

  const resolvedBounds = new Map<string, LayoutRect>();
  const visiting = new Set<string>();

  function computeGroupBounds(groupId: string): LayoutRect | null {
    if (resolvedBounds.has(groupId)) return resolvedBounds.get(groupId)!;
    if (visiting.has(groupId)) return null;
    visiting.add(groupId);

    const rects: LayoutRect[] = [
      ...(childrenRectsByGroupId.get(groupId) || []),
    ];
    const childGroups = childrenMap.get(groupId) || [];
    for (const cg of childGroups) {
      const r = computeGroupBounds(cg.id);
      if (r) rects.push(r);
    }

    visiting.delete(groupId);
    if (rects.length === 0) return null;

    const bbox = computeBoundingRect(rects.map((rect) => ({ rect })));
    resolvedBounds.set(groupId, bbox);

    const gb = groupBoxByRealId.get(groupId);
    if (gb) {
      gb.x = bbox.x;
      gb.y = bbox.y;
      gb.width = bbox.width;
      gb.height = bbox.height;
    }
    return bbox;
  }

  for (const gb of groupBoxesList) {
    computeGroupBounds(gb.id);
  }

  const nonEmptyGroupBoxes = groupBoxesList.filter((gb) =>
    resolvedBounds.has(gb.id),
  );

  const fallbackAnchor =
    nonEmptyGroupBoxes.find((b) => !b.parentId) ||
    nonEmptyGroupBoxes[0] ||
    Array.from(leafBoxByKey.values())[0];

  // 5. Подтягиваем стили фоновых SVG-подложек к контейнерам и картинкам
  const tol = Math.max(4, Math.round(4 * ctx.scale));
  for (const [key, svgInfo] of ctx.absorbedSvgByContainerKey.entries()) {
    const entry = ctx.entries.find((e) => e.key === key);
    if (!entry) continue;

    if (entry.isImageBlock) {
      const leafImg = leafBoxByKey.get(key);
      if (leafImg) {
        if (svgInfo.css) {
          leafImg.style = mergeInlineStyles(leafImg.style, svgInfo.css);
          if (/border-radius\s*:/i.test(svgInfo.css)) {
            leafImg.style = mergeInlineStyles(
              leafImg.style,
              "overflow: hidden;",
            );
          }
        }
        leafImg.consumedDonorKeys = [
          ...(leafImg.consumedDonorKeys || []),
          ...svgInfo.consumedKeys,
        ];
        continue;
      }
    }

    const entryRect = ctx.toScreenRect(entry);
    const matchingGroup = nonEmptyGroupBoxes.find((gb) =>
      isSameBounds(entryRect, gb, tol),
    );
    const targetBox = matchingGroup || fallbackAnchor;
    if (targetBox) {
      if (matchingGroup && svgInfo.css) {
        targetBox.style = mergeInlineStyles(targetBox.style, svgInfo.css);
      }
      targetBox.consumedDonorKeys = [
        ...(targetBox.consumedDonorKeys || []),
        ...svgInfo.consumedKeys,
      ];
    }
  }

  // 6. Переносим визуальные стили (background/border) исходных Figma-контейнеров и помечаем их на удаление
  for (const containerEntry of ctx.containerEntries) {
    const entryRect = ctx.toScreenRect(containerEntry);
    const matchingGroup = nonEmptyGroupBoxes.find((gb) =>
      isSameBounds(entryRect, gb, tol),
    );
    const targetBox = matchingGroup || fallbackAnchor;

    if (targetBox) {
      if (matchingGroup) {
        const visualCss = extractVisualContainerStyles(
          containerEntry.node.style,
        );
        if (visualCss) {
          matchingGroup.style = mergeInlineStyles(
            visualCss,
            matchingGroup.style,
          );
        }
      }
      targetBox.consumedDonorKeys = [
        ...(targetBox.consumedDonorKeys || []),
        containerEntry.key,
      ];
    }
  }

  // 7. Для <li> с 2+ детьми в одну горизонтальную линию проставляем flex-row
  for (const gb of nonEmptyGroupBoxes) {
    if (gb.tag === "li") {
      const leafKids = Array.from(leafBoxByKey.values()).filter(
        (lb) => lb.parentId === gb.id,
      );
      if (leafKids.length >= 2) {
        const yOverlap = leafKids.every((k) => {
          const first = leafKids[0];
          const overlap =
            Math.min(first.y + first.height, k.y + k.height) -
            Math.max(first.y, k.y);
          return overlap > 2;
        });
        if (yOverlap) {
          gb.style = mergeInlineStyles(
            gb.style,
            "display: flex; flex-direction: row; align-items: center;",
          );
        }
      }
    }
  }

  const allLeafBoxes = Array.from(leafBoxByKey.values());

  // 8. Для контекста header: детерминированно опознаём горизонтальный ряд текстовых нод
  // с одинаковыми типографическими свойствами и заменяем на menu-horisontal-active-point
  if (
    options.sectionContext === "header" &&
    !nonEmptyGroupBoxes.some(
      (gb) =>
        gb.componentPreset === "header-menu" ||
        gb.componentPreset === "burger" ||
        gb.componentPreset === "menu-horisontal-active-point",
    )
  ) {
    const entryByKey = new Map(ctx.leafEntries.map((e) => [e.key, e]));

    const getStyleProp = (style: string | undefined, prop: string): string => {
      if (!style) return "";
      const m = style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i"));
      return m ? m[1].trim().toLowerCase() : "";
    };

    const hasButtonChrome = (style: string | undefined): boolean => {
      if (!style) return false;
      return /(?:background|background-color|border|border-radius|box-shadow)\s*:/i.test(
        style,
      );
    };

    const getMenuTextProps = (box: WireframeBox) => {
      if (!box.donorKey) return null;
      const entry = entryByKey.get(box.donorKey);
      if (
        !entry ||
        entry.isImageBlock ||
        entry.isSvgShape ||
        entry.tag === "button"
      ) {
        return null;
      }
      const text = getTextPreview(entry.node).trim();
      if (!text || text.length > 42) return null;
      if (hasButtonChrome(entry.node.style) || hasButtonChrome(box.style)) {
        return null;
      }
      const fontCls =
        (entry.node.class || "")
          .split(/\s+/)
          .find((c) => c.startsWith("font-")) || "";
      const fontSize = getStyleProp(entry.node.style, "font-size");
      const fontFamily = getStyleProp(entry.node.style, "font-family");
      const color = getStyleProp(entry.node.style, "color");
      const typoKey = fontCls || `${fontSize}|${fontFamily}`;
      if (!typoKey || typoKey === "|") return null;
      return { typoKey, color };
    };

    const detectActiveDonorKey = (
      candidates: Array<{ box: WireframeBox; color: string }>,
    ): string | undefined => {
      const colorCounts = new Map<string, number>();
      for (const c of candidates) {
        if (!c.color) continue;
        colorCounts.set(c.color, (colorCounts.get(c.color) || 0) + 1);
      }
      if (colorCounts.size < 2) return undefined;
      let dominantColor = "";
      let maxCount = 0;
      for (const [col, cnt] of colorCounts.entries()) {
        if (cnt > maxCount) {
          maxCount = cnt;
          dominantColor = col;
        }
      }
      const outlier = candidates.find(
        (c) => c.color && c.color !== dominantColor,
      );
      return outlier?.box.donorKey;
    };

    let promoted = false;
    const yTol = Math.max(10, Math.round(12 * ctx.scale));

    // Сначала проверяем уже выделенные AI контейнеры (ul / nav / div)
    for (const gb of nonEmptyGroupBoxes) {
      if (gb.tag !== "ul" && gb.tag !== "nav" && gb.tag !== "div") continue;
      const directLeafKids = allLeafBoxes.filter((lb) => lb.parentId === gb.id);
      const childGroups = nonEmptyGroupBoxes.filter((cg) => cg.parentId === gb.id);

      let candidateBoxes: WireframeBox[] = [];
      if (
        directLeafKids.length >= 2 &&
        childGroups.length === 0
      ) {
        candidateBoxes = directLeafKids;
      } else if (
        gb.tag === "ul" &&
        directLeafKids.length === 0 &&
        childGroups.length >= 2 &&
        childGroups.every((cg) => cg.tag === "li")
      ) {
        candidateBoxes = childGroups
          .map((li) => {
            const kids = allLeafBoxes.filter((lb) => lb.parentId === li.id);
            return kids.length === 1 ? kids[0] : null;
          })
          .filter((b): b is WireframeBox => b !== null);
        if (candidateBoxes.length !== childGroups.length) {
          candidateBoxes = [];
        }
      }

      if (candidateBoxes.length < 2) continue;
      const infos = candidateBoxes.map((box) => ({
        box,
        meta: getMenuTextProps(box),
      }));
      if (infos.some((i) => !i.meta)) continue;

      const firstTypo = infos[0].meta!.typoKey;
      const firstCenterY = infos[0].box.y + infos[0].box.height / 2;
      const allSameTypoAndRow = infos.every(
        (i) =>
          i.meta!.typoKey === firstTypo &&
          Math.abs(i.box.y + i.box.height / 2 - firstCenterY) <= yTol,
      );
      if (!allSameTypoAndRow) continue;

      gb.tag = "ul";
      gb.listItemPreset = "a";
      gb.componentPreset = "header-menu";
      gb.style = mergeInlineStyles(
        gb.style,
        "display: flex; flex-direction: row; align-items: center;",
      );
      const activeKey = detectActiveDonorKey(
        infos.map((i) => ({ box: i.box, color: i.meta!.color })),
      );
      if (activeKey) gb.activeDonorKey = activeKey;
      promoted = true;
      break;
    }

    // Если AI не обернул ряд в контейнер, ищем максимальный горизонтальный ряд одинаковых текстовых нод в одном родителе
    if (!promoted) {
      const byParent = new Map<string, WireframeBox[]>();
      for (const lb of allLeafBoxes) {
        const meta = getMenuTextProps(lb);
        if (!meta) continue;
        const pKey = lb.parentId || "__root__";
        const arr = byParent.get(pKey) || [];
        arr.push(lb);
        byParent.set(pKey, arr);
      }

      let bestRun: Array<{ box: WireframeBox; typoKey: string; color: string }> =
        [];
      let bestParentId: string | undefined;

      for (const [pKey, boxesInParent] of byParent.entries()) {
        if (boxesInParent.length < 2) continue;
        const sorted = [...boxesInParent].sort((a, b) => a.x - b.x);
        const byTypo = new Map<
          string,
          Array<{ box: WireframeBox; typoKey: string; color: string }>
        >();
        for (const box of sorted) {
          const meta = getMenuTextProps(box);
          if (!meta) continue;
          const list = byTypo.get(meta.typoKey) || [];
          list.push({ box, typoKey: meta.typoKey, color: meta.color });
          byTypo.set(meta.typoKey, list);
        }

        for (const group of byTypo.values()) {
          if (group.length < 2) continue;
          // Берём самую длинную горизонтальную цепочку на одной линии y
          for (const anchor of group) {
            const anchorY = anchor.box.y + anchor.box.height / 2;
            const rowItems = group.filter(
              (item) =>
                Math.abs(item.box.y + item.box.height / 2 - anchorY) <= yTol,
            );
            if (rowItems.length > bestRun.length) {
              bestRun = rowItems;
              bestParentId = pKey === "__root__" ? undefined : pKey;
            }
          }
        }
      }

      if (bestRun.length >= 2) {
        // Если родительский контейнер — одиночный <nav> без других детей, разворачиваем его,
        // чтобы div.header-menu (уже содержащий <nav class="header-menu__drawer">) не оборачивался в двойной <nav>
        let targetParentId = bestParentId;
        if (targetParentId) {
          const parentGroup = nonEmptyGroupBoxes.find(
            (gb) => gb.id === targetParentId,
          );
          if (parentGroup && parentGroup.tag === "nav") {
            const siblingGroups = nonEmptyGroupBoxes.filter(
              (gb) => gb.parentId === parentGroup.id,
            );
            const siblingLeaves = allLeafBoxes.filter(
              (lb) =>
                lb.parentId === parentGroup.id &&
                !bestRun.some((r) => r.box.id === lb.id),
            );
            if (siblingGroups.length === 0 && siblingLeaves.length === 0) {
              targetParentId = parentGroup.parentId;
            }
          }
        }

        const bbox = computeBoundingRect(
          bestRun.map((r) => ({
            rect: {
              x: r.box.x,
              y: r.box.y,
              width: r.box.width,
              height: r.box.height,
            },
          })),
        );
        const menuUlId = nextId("ai_ul_menu");
        const menuUlBox: WireframeBox = {
          id: menuUlId,
          x: bbox.x,
          y: bbox.y,
          width: bbox.width,
          height: bbox.height,
          scale: ctx.scale,
          tag: "ul",
          style: "display: flex; flex-direction: row; align-items: center;",
          sortPriority: 2,
          parentId: targetParentId,
          listItemPreset: "a",
          componentPreset: "header-menu",
          activeDonorKey: detectActiveDonorKey(
            bestRun.map((r) => ({ box: r.box, color: r.color })),
          ),
        };
        for (const r of bestRun) {
          r.box.parentId = menuUlId;
        }
        nonEmptyGroupBoxes.push(menuUlBox);
      }
    }
  }

  // 9. Универсальное распознавание кнопок при любом контексте:
  // цветной/окантованный фон больше текста -> tag: "button" с padding и border-radius
  const entryByKeyForButtons = new Map(ctx.leafEntries.map((e) => [e.key, e]));
  const removedLeafIds = new Set<string>();

  const hasVisibleFillOrBorder = (style?: string): boolean => {
    if (!style) return false;
    return /(?:^|;)\s*(?:background|background-color|border|border-top|border-right|border-bottom|border-left)\s*:/i.test(
      style,
    );
  };

  const extractButtonVisualCss = (style?: string): string => {
    if (!style) return "";
    const keep = new Set([
      "background",
      "background-color",
      "background-image",
      "border",
      "border-top",
      "border-right",
      "border-bottom",
      "border-left",
      "border-radius",
      "box-shadow",
    ]);
    const parts: string[] = [];
    for (const raw of style.split(";")) {
      const t = raw.trim();
      if (!t) continue;
      const idx = t.indexOf(":");
      if (idx === -1) continue;
      const prop = t.slice(0, idx).trim().toLowerCase();
      const val = t.slice(idx + 1).trim();
      if (prop && val && keep.has(prop)) {
        parts.push(`${prop}: ${val}`);
      }
    }
    return parts.join("; ");
  };

  const computeButtonPaddingCss = (
    outer: LayoutRect,
    inner: LayoutRect,
    scale: number,
  ): string => {
    const s = scale || 1;
    let pt = Math.max(0, Math.round((inner.y - outer.y) / s));
    let pb = Math.max(
      0,
      Math.round((outer.y + outer.height - (inner.y + inner.height)) / s),
    );
    let pl = Math.max(0, Math.round((inner.x - outer.x) / s));
    let pr = Math.max(
      0,
      Math.round((outer.x + outer.width - (inner.x + inner.width)) / s),
    );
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
      return pt === pl ? `padding: ${pt}px;` : `padding: ${pt}px ${pl}px;`;
    }
    return `padding: ${pt}px ${pr}px ${pb}px ${pl}px;`;
  };

  const isShortButtonTextBox = (box: WireframeBox): boolean => {
    if (!box.donorKey) return false;
    const entry = entryByKeyForButtons.get(box.donorKey);
    if (!entry || entry.isImageBlock || entry.isSvgShape) return false;
    const text = getTextPreview(entry.node).trim();
    return text.length > 0 && text.length <= 48;
  };

  const isButtonIconBox = (box: WireframeBox): boolean => {
    if (!box.donorKey) return false;
    const entry = entryByKeyForButtons.get(box.donorKey);
    return Boolean(entry && entry.isSvgShape);
  };

  const extractColorVal = (style?: string): string => {
    if (!style) return "";
    const m = style.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    return m ? m[1].trim().toLowerCase() : "";
  };

  const extractBgVal = (style?: string): string => {
    if (!style) return "";
    const m = style.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
    return m ? m[1].trim().toLowerCase() : "";
  };

  // Случай А: svgCssBoxesMap-плашка (div без donorKey с фоном/бордером) + текст (и опционально иконка) поверх неё
  const btnTol = Math.max(4, Math.round(4 * ctx.scale));
  const minPadPx = Math.max(4, Math.round(4 * ctx.scale));

  for (const bgBox of allLeafBoxes) {
    if (removedLeafIds.has(bgBox.id)) continue;
    if (bgBox.donorKey || bgBox.tag !== "div") continue;
    if (!hasVisibleFillOrBorder(bgBox.style)) continue;

    const insideItems = allLeafBoxes.filter(
      (other) =>
        other.id !== bgBox.id &&
        !removedLeafIds.has(other.id) &&
        isContained(other, bgBox, btnTol),
    );
    if (insideItems.length === 0 || insideItems.length > 2) continue;

    const textItems = insideItems.filter(isShortButtonTextBox);
    const iconItems = insideItems.filter(isButtonIconBox);
    if (
      textItems.length !== 1 ||
      textItems.length + iconItems.length !== insideItems.length
    ) {
      continue;
    }

    const textBox = textItems[0];
    if (iconItems.length > 0 && (!textBox.tag || textBox.tag === "")) {
      textBox.tag = "span";
    }
    const contentRect = computeBoundingRect(
      insideItems.map((it) => ({ rect: it })),
    );
    const isLargerThanContent =
      bgBox.width - contentRect.width >= minPadPx ||
      bgBox.height - contentRect.height >= minPadPx;
    if (!isLargerThanContent) continue;

    const textEntry = textBox.donorKey
      ? entryByKeyForButtons.get(textBox.donorKey)
      : undefined;
    const textColor = extractColorVal(textEntry?.node.style);
    const bgColor = extractBgVal(bgBox.style);
    if (textColor && bgColor && textColor === bgColor) continue;

    const visualCss = extractButtonVisualCss(bgBox.style);
    const paddingCss = computeButtonPaddingCss(bgBox, contentRect, ctx.scale);
    const hasBorder = /(?:^|;)\s*border(?:-top|-right|-bottom|-left)?\s*:/i.test(
      visualCss,
    );
    const baseBtnCss = [
      visualCss,
      paddingCss,
      "display: inline-flex; align-items: center; justify-content: center; cursor: pointer;",
      hasBorder ? "" : "border: none;",
    ]
      .filter(Boolean)
      .join(" ");

    if (insideItems.length === 1) {
      textBox.tag = "button";
      textBox.x = bgBox.x;
      textBox.y = bgBox.y;
      textBox.width = bgBox.width;
      textBox.height = bgBox.height;
      textBox.parentId = bgBox.parentId || textBox.parentId;
      textBox.style = mergeInlineStyles(textBox.style, baseBtnCss);
      textBox.consumedDonorKeys = [
        ...(textBox.consumedDonorKeys || []),
        ...(bgBox.consumedDonorKeys || []),
      ];
      removedLeafIds.add(bgBox.id);
    } else {
      bgBox.tag = "button";
      bgBox.sortPriority = 2;
      bgBox.style = mergeInlineStyles(
        bgBox.style,
        `${baseBtnCss} flex-direction: row;`,
      );
      for (const child of insideItems) {
        child.parentId = bgBox.id;
      }
      nonEmptyGroupBoxes.push(bgBox);
      removedLeafIds.add(bgBox.id);
    }
  }

  // Случай Б: AI уже сгруппировал кнопку в groupBox (button или div с фоном и 1 текстом внутри)
  for (const gb of nonEmptyGroupBoxes) {
    if (gb.tag !== "button" && gb.tag !== "div") continue;
    if (gb.componentPreset && gb.componentPreset !== "none") continue;
    if (gb.tag === "div" && !hasVisibleFillOrBorder(gb.style)) continue;

    const childGroups = nonEmptyGroupBoxes.filter((cg) => cg.parentId === gb.id);
    if (childGroups.length > 0) continue;

    const directKids = allLeafBoxes.filter(
      (lb) => lb.parentId === gb.id && !removedLeafIds.has(lb.id),
    );
    if (directKids.length === 0 || directKids.length > 2) continue;

    const textItems = directKids.filter(isShortButtonTextBox);
    const iconItems = directKids.filter(isButtonIconBox);
    if (
      textItems.length !== 1 ||
      textItems.length + iconItems.length !== directKids.length
    ) {
      continue;
    }

    const textBox = textItems[0];
    if (iconItems.length > 0 && (!textBox.tag || textBox.tag === "")) {
      textBox.tag = "span";
    }
    const contentRect = computeBoundingRect(
      directKids.map((it) => ({ rect: it })),
    );
    if (
      gb.tag === "div" &&
      gb.width - contentRect.width < minPadPx &&
      gb.height - contentRect.height < minPadPx
    ) {
      continue;
    }

    const paddingCss = computeButtonPaddingCss(gb, contentRect, ctx.scale);
    const hasBorder = /(?:^|;)\s*border(?:-top|-right|-bottom|-left)?\s*:/i.test(
      gb.style || "",
    );

    gb.tag = "button";
    gb.style = mergeInlineStyles(
      gb.style,
      [
        paddingCss,
        "display: inline-flex; align-items: center; justify-content: center; cursor: pointer;",
        hasBorder ? "" : "border: none;",
      ]
        .filter(Boolean)
        .join(" "),
    );

    if (directKids.length === 1 && !gb.donorKey && textBox.donorKey) {
      gb.donorKey = textBox.donorKey;
      if (textBox.style) {
        gb.style = mergeInlineStyles(textBox.style, gb.style);
      }
      gb.consumedDonorKeys = [
        ...(gb.consumedDonorKeys || []),
        ...(textBox.consumedDonorKeys || []),
      ];
      removedLeafIds.add(textBox.id);
    } else if (directKids.length === 2) {
      gb.style = mergeInlineStyles(gb.style, "flex-direction: row;");
    }
  }

  // Случай В: подложки из absorbedSvgByContainerKey и containerEntries (которые были скрыты от AI или не совпали с groupBox)
  const usedRectKeys = new Set<string>();
  const bgRectCandidates: Array<{
    rect: LayoutRect;
    visualCss: string;
    consumedKeys: string[];
    parentId?: string;
  }> = [];

  for (const [key, svgInfo] of ctx.absorbedSvgByContainerKey.entries()) {
    const entry = ctx.entries.find((e) => e.key === key);
    if (!entry || entry.isImageBlock || !svgInfo.css) continue;
    const entryRect = ctx.toScreenRect(entry);
    const alreadyMatchedGroup = nonEmptyGroupBoxes.some((gb) =>
      isSameBounds(entryRect, gb, tol),
    );
    if (alreadyMatchedGroup) continue;
    if (!hasVisibleFillOrBorder(svgInfo.css)) continue;
    usedRectKeys.add(key);
    bgRectCandidates.push({
      rect: entryRect,
      visualCss: svgInfo.css,
      consumedKeys: [key, ...svgInfo.consumedKeys],
    });
  }

  for (const containerEntry of ctx.containerEntries) {
    if (usedRectKeys.has(containerEntry.key)) continue;
    const visualCss = extractVisualContainerStyles(containerEntry.node.style);
    if (!visualCss || !hasVisibleFillOrBorder(visualCss)) continue;
    const entryRect = ctx.toScreenRect(containerEntry);
    const alreadyMatchedGroup = nonEmptyGroupBoxes.some((gb) =>
      isSameBounds(entryRect, gb, tol),
    );
    if (alreadyMatchedGroup) continue;
    bgRectCandidates.push({
      rect: entryRect,
      visualCss,
      consumedKeys: [containerEntry.key],
    });
  }

  for (const cand of bgRectCandidates) {
    const insideItems = allLeafBoxes.filter(
      (other) =>
        !removedLeafIds.has(other.id) &&
        other.tag !== "button" &&
        isContained(other, cand.rect, btnTol),
    );
    if (insideItems.length === 0 || insideItems.length > 2) continue;

    const textItems = insideItems.filter(isShortButtonTextBox);
    const iconItems = insideItems.filter(isButtonIconBox);
    if (
      textItems.length !== 1 ||
      textItems.length + iconItems.length !== insideItems.length
    ) {
      continue;
    }

    const textBox = textItems[0];
    if (iconItems.length > 0 && (!textBox.tag || textBox.tag === "")) {
      textBox.tag = "span";
    }
    const contentRect = computeBoundingRect(
      insideItems.map((it) => ({ rect: it })),
    );
    const isLargerThanContent =
      cand.rect.width - contentRect.width >= minPadPx ||
      cand.rect.height - contentRect.height >= minPadPx;
    if (!isLargerThanContent) continue;

    const textEntry = textBox.donorKey
      ? entryByKeyForButtons.get(textBox.donorKey)
      : undefined;
    const textColor = extractColorVal(textEntry?.node.style);
    const bgColor = extractBgVal(cand.visualCss);
    if (textColor && bgColor && textColor === bgColor) continue;

    const visualCss = extractButtonVisualCss(cand.visualCss);
    if (!visualCss) continue;
    const paddingCss = computeButtonPaddingCss(
      cand.rect,
      contentRect,
      ctx.scale,
    );
    const hasBorder = /(?:^|;)\s*border(?:-top|-right|-bottom|-left)?\s*:/i.test(
      visualCss,
    );
    const baseBtnCss = [
      visualCss,
      paddingCss,
      "display: inline-flex; align-items: center; justify-content: center; cursor: pointer;",
      hasBorder ? "" : "border: none;",
    ]
      .filter(Boolean)
      .join(" ");

    if (insideItems.length === 1) {
      textBox.tag = "button";
      textBox.x = cand.rect.x;
      textBox.y = cand.rect.y;
      textBox.width = cand.rect.width;
      textBox.height = cand.rect.height;
      textBox.style = mergeInlineStyles(textBox.style, baseBtnCss);
      textBox.consumedDonorKeys = [
        ...(textBox.consumedDonorKeys || []),
        ...cand.consumedKeys,
      ];
    } else {
      const btnId = nextId("ai_btn");
      const btnBox: WireframeBox = {
        id: btnId,
        x: cand.rect.x,
        y: cand.rect.y,
        width: cand.rect.width,
        height: cand.rect.height,
        scale: ctx.scale,
        tag: "button",
        sortPriority: 2,
        parentId: textBox.parentId,
        style: `${baseBtnCss} flex-direction: row;`,
        consumedDonorKeys: [...cand.consumedKeys],
      };
      for (const child of insideItems) {
        child.parentId = btnId;
      }
      nonEmptyGroupBoxes.push(btnBox);
    }
  }

  const finalLeafBoxes = allLeafBoxes.filter(
    (lb) => !removedLeafIds.has(lb.id),
  );

  // 9.7. Fallback-детект поиска (search-f / search-small), если AI сгруппировал элементы в обычный div или оставил лупу голым листом
  const leafEntryByKey = new Map(ctx.leafEntries.map((e) => [e.key, e]));
  const groupById = new Map(nonEmptyGroupBoxes.map((gb) => [gb.id, gb]));

  for (const gb of nonEmptyGroupBoxes) {
    if (gb.tag !== "div") continue;
    if (gb.componentPreset && gb.componentPreset !== "none") continue;
    if (nonEmptyGroupBoxes.some((cg) => cg.parentId === gb.id)) continue;

    const directKids = finalLeafBoxes.filter((lb) => lb.parentId === gb.id);
    if (directKids.length === 0 || directKids.length > 4) continue;

    const hasSearchText = directKids.some((k) => {
      const donorNode = k.donorKey ? leafEntryByKey.get(k.donorKey)?.node : undefined;
      const txt = (donorNode?.text || "").trim().toLowerCase();
      return /^(search|поиск|найти|что ищете)/.test(txt);
    });
    const hasSearchSvgOrClass = directKids.some((k) => {
      const donorNode = k.donorKey ? leafEntryByKey.get(k.donorKey)?.node : undefined;
      const cls = `${getFigmaLayerName(donorNode)} ${k.boxClass || ""} ${donorNode?.class || ""}`.toLowerCase();
      return (
        cls.includes("search") ||
        cls.includes("magnif") ||
        cls.includes("поиск") ||
        isMagnifyingGlassSvg(donorNode)
      );
    });

    if (!hasSearchText && !hasSearchSvgOrClass) continue;

    const scale = ctx.scale || 1;
    const w1x = gb.width / scale;
    const aspect = gb.height > 0 ? gb.width / gb.height : 1;

    if (
      (hasSearchText || hasVisibleFillOrBorder(gb.style)) &&
      w1x >= 100 &&
      aspect >= 2.0
    ) {
      gb.componentPreset = "search-f";
    } else if (!hasSearchText && w1x <= 64 && aspect < 1.6) {
      gb.componentPreset = "search-small";
    }
  }

  // Если иконка лупы осталась голым листом внутри header/actions div — оборачиваем её в отдельный div.search-small
  for (const lb of finalLeafBoxes) {
    const donorEntry = lb.donorKey ? leafEntryByKey.get(lb.donorKey) : undefined;
    if (!donorEntry?.isSvgShape || !isMagnifyingGlassSvg(donorEntry.node)) {
      continue;
    }

    const parentGroup = lb.parentId ? groupById.get(lb.parentId) : undefined;
    if (
      parentGroup &&
      (parentGroup.componentPreset === "search-f" ||
        parentGroup.componentPreset === "search-small" ||
        parentGroup.componentPreset === "header-menu" ||
        parentGroup.componentPreset === "burger" ||
        parentGroup.tag === "button")
    ) {
      continue;
    }

    const scale = ctx.scale || 1;
    const w1x = lb.width / scale;
    const aspect = lb.height > 0 ? lb.width / lb.height : 1;
    if (w1x > 64 || aspect >= 1.6) continue;

    const searchBoxId = nextId("ai_search");
    const searchGroup: WireframeBox = {
      id: searchBoxId,
      x: lb.x,
      y: lb.y,
      width: lb.width,
      height: lb.height,
      scale: ctx.scale,
      tag: "div",
      sortPriority: 2,
      parentId: lb.parentId,
      componentPreset: "search-small",
    };
    lb.parentId = searchBoxId;
    nonEmptyGroupBoxes.push(searchGroup);
    groupById.set(searchBoxId, searchGroup);
  }

  // 10. Определяем ширину .container по крайним границам самой левой и самой правой нод
  const rootGroup =
    nonEmptyGroupBoxes.find((gb) => !gb.parentId) || nonEmptyGroupBoxes[0];

  if (rootGroup && !nonEmptyGroupBoxes.some((gb) => gb.boxClass === "container")) {
    const scale = ctx.scale || 1;
    const sectionWidth1x =
      ctx.leafEntries[0]?.sectionWidth ||
      ctx.containerEntries[0]?.sectionWidth ||
      Math.round(rootGroup.width / scale);

    const contentBoxesForWidth = [
      ...finalLeafBoxes,
      ...nonEmptyGroupBoxes.filter((gb) => gb !== rootGroup && gb.tag === "button"),
    ].filter((b) => {
      const w1x = b.width / scale;
      // Исключаем полноширинные линии/фоны (например, 1920px на 1920px секции)
      return w1x > 1 && w1x < sectionWidth1x * 0.92;
    });

    if (contentBoxesForWidth.length >= 2) {
      const minLeft1x = Math.min(
        ...contentBoxesForWidth.map((b) => b.x / scale),
      );
      const maxRight1x = Math.max(
        ...contentBoxesForWidth.map((b) => (b.x + b.width) / scale),
      );
      const containerMaxWidth = Math.max(
        320,
        Math.round(maxRight1x - minLeft1x),
      );

      const directChildGroups = nonEmptyGroupBoxes.filter(
        (gb) => gb.parentId === rootGroup.id,
      );
      const directChildLeaves = finalLeafBoxes.filter(
        (lb) => lb.parentId === rootGroup.id,
      );
      const directChildren = [...directChildGroups, ...directChildLeaves];

      if (directChildren.length > 0) {
        const tplContainer = (containerJson as unknown as HtmlNode[])[0];
        const tplStyle =
          tplContainer?.style ||
          "max-width: 1790px; margin: 0 auto; width: calc(100vw - 40px);";
        const containerStyle = /max-width\s*:/i.test(tplStyle)
          ? tplStyle.replace(
              /max-width\s*:\s*[^;]+/i,
              `max-width: ${containerMaxWidth}px`,
            )
          : `max-width: ${containerMaxWidth}px; ${tplStyle}`;

        const cRect = computeBoundingRect(
          directChildren.map((ch) => ({
            rect: {
              x: ch.x,
              y: ch.y,
              width: ch.width,
              height: ch.height,
            },
          })),
        );

        const containerBoxId = nextId("ai_container");
        const containerBox: WireframeBox = {
          id: containerBoxId,
          x: cRect.x,
          y: cRect.y,
          width: cRect.width,
          height: cRect.height,
          scale: ctx.scale,
          tag: tplContainer?.tag || "div",
          boxClass: tplContainer?.class || "container",
          style: containerStyle,
          sortPriority: 2,
          parentId: rootGroup.id,
        };

        for (const ch of directChildren) {
          ch.parentId = containerBoxId;
        }
        nonEmptyGroupBoxes.push(containerBox);
      }
    }
  }

  return [...nonEmptyGroupBoxes, ...finalLeafBoxes];
}
