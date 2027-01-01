"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import {
  ensureIsImgLayoutStyle,
  hasIsImgConstruction,
} from "@/lib/isImgWrapperRule";
import containerJson from "../../public/json/container.json";
import { applySectionScopeModifiers, makeShortUid } from "./ai/themeTokens";
import {
  cloneNodes,
  findNodeByClass,
  mergeInlineStyleWithNested,
} from "./ai/nodeHelpers";
import type {
  AiLayoutGroup,
  AiSlotBinding,
} from "./generateWireframeLayoutAction";
import {
  hydrateLibraryTemplateInternal,
  type FigmaDonorSnapshot,
} from "./hydrateWireframeLibraryAction";

export interface ComposeContainerBoxInput {
  id: string;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  style: string;
  className: string;
}

export interface ComposeFigmaSectionParams {
  sectionName: string;
  sectionStyle?: string;
  sectionClass?: string;
  groups: AiLayoutGroup[];
  donorsById: Record<
    string,
    HtmlNode & {
      _figma?: {
        x?: number;
        y?: number;
        width?: number;
        height?: number;
        id?: string;
      };
    }
  >;
  donorsSnapshotById: Record<string, FigmaDonorSnapshot>;
  containerBoxes: ComposeContainerBoxInput[];
  /** Если передан, гидратируются только разрешённые шаблоны (включая preset-маппинг) */
  allowedTemplateIds?: string[];
}

export interface ComposeFigmaSectionResult {
  success: boolean;
  nodes?: HtmlNode[];
  stats?: {
    customGroupsCount: number;
    hydratedLibraries: string[];
    totalOutputNodes: number;
  };
  error?: string;
}

interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const DEFAULT_CONTAINER_WIDTH_PX = 1490;

const PRESET_TO_TEMPLATE: Record<string, string> = {
  "header-menu": "features/header-menu",
  "menu-horisontal-active-point": "features/menu-horisontal",
  "search-f": "inputs/search-f",
  "search-small": "inputs/search-small",
};

const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

const GENERIC_FIGMA_NAME_RE =
  /^(?:frame|group|rectangle|ellipse|line|polygon|star|vector|component|instance|slice|text|box|container|auto[-_ ]?layout)[-_ ]?\d*$/i;

function slugifySemanticBlock(raw?: string, fallback = ""): string {
  const trimmed = (raw || "").trim();
  if (!trimmed || GENERIC_FIGMA_NAME_RE.test(trimmed)) return fallback;

  let latin = "";
  for (const ch of trimmed.toLowerCase()) {
    latin += CYRILLIC_TO_LATIN[ch] ?? ch;
  }

  const slug = latin
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  if (
    !slug ||
    /^\d+$/.test(slug) ||
    slug.length > 28 ||
    GENERIC_FIGMA_NAME_RE.test(slug)
  ) {
    return fallback;
  }
  return slug;
}

const STRUCTURAL_WRAPPER_CLASSES = new Set([
  "container",
  "figma-section-inner",
  "figma-header-inner",
  "figma-footer-inner",
  "figma-band-row",
  "figma-row",
  "figma-col",
  "figma-grid",
  "figma-box",
  "tabs__pane-inner",
  "tabs__pane-body",
  "tabs__content",
  "tabsG__pane-inner",
  "tabsG__pane-body",
  "tabsG__content",
  "cards-grid__row",
  "row-img-left__col",
  "row-img-left__row",
]);

const COMPONENT_BLOCK_CLASSES = new Set([
  "cards-grid",
  "row-img-left",
  "ul-li-ul",
  "tabs",
  "tabsG",
  "accordion",
  "header-menu",
  "menu-horisontal",
  "menu-vertical",
  "soc",
  "carousel-section",
  "gallery-section",
  "contact-form",
  "form-request",
  "shild",
]);

const IGNORED_BLOCK_CLASSES = new Set([
  "container",
  "is",
  "img-box",
  "svg-wrapper",
  "svg-node-wrapper",
  "figma-composed-section",
  "figma-composed-header",
  "figma-composed-footer",
  "figma-btn",
  "figma-list",
  "figma-item",
  "figma-row",
  "figma-col",
  "figma-grid",
  "figma-band-row",
  "figma-box",
  "swiper",
  "swiper-wrapper",
  "swiper-slide",
]);

function buildContainerStyle(containerWidthPx: number): string {
  const safeW = Math.max(
    1,
    Math.round(containerWidthPx || DEFAULT_CONTAINER_WIDTH_PX),
  );
  const breakpointW = safeW + 40;
  return `max-width: ${safeW}px; margin: 0 auto; width: calc(100vw - 40px); box-sizing: border-box; @media (max-width: ${breakpointW}px) { width: 100%; padding-right: 10px; padding-left: 10px; }`;
}

function buildContainerFromTemplate(
  containerWidthPx: number,
  innerChildren: HtmlNode[],
): HtmlNode {
  const tpl = cloneNodes(containerJson)[0];
  return {
    ...tpl,
    tag: tpl?.tag || "div",
    text: "",
    class: "container",
    style: buildContainerStyle(containerWidthPx),
    attributes: {},
    children: innerChildren,
  };
}

function addBemClassToNode(
  node: HtmlNode,
  bemClass: string,
  preferFirst: boolean,
): void {
  const existing = (node.class || "").split(/\s+/).filter(Boolean);
  if (existing.includes(bemClass)) return;
  if (preferFirst) {
    node.class = [bemClass, ...existing].join(" ");
  } else {
    node.class = [...existing, bemClass].join(" ");
  }
}

function annotateSemanticBemTree(
  nodes: HtmlNode[],
  rootBlock: string,
): HtmlNode[] {
  const roleCountsByBlock = new Map<string, Map<string, number>>();

  const nextBemElementName = (block: string, role: string): string => {
    if (role === "item") return `${block}__item`;
    let roleMap = roleCountsByBlock.get(block);
    if (!roleMap) {
      roleMap = new Map();
      roleCountsByBlock.set(block, roleMap);
    }
    const idx = roleMap.get(role) ?? 0;
    roleMap.set(role, idx + 1);
    return idx === 0 ? `${block}__${role}` : `${block}__${role}-${idx}`;
  };

  const walk = (
    node: HtmlNode,
    currentBlock: string,
    ctx: { inButton: boolean; inLink: boolean; isRootLevel: boolean },
  ): HtmlNode => {
    const tag = (node.tag || "").toLowerCase();
    if (tag === "script" || tag === "style") return node;

    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    const hasNestedStyle = (node.style || "").includes("{");
    const hasAutoFont = classes.some((c) => c.startsWith("font-"));
    const hasIsImg = hasIsImgConstruction(node);

    const isIconWrapper =
      tag === "svg" ||
      tag === "i" ||
      classes.includes("svg-wrapper") ||
      classes.includes("svg-node-wrapper");
    const isImgWrapper =
      hasIsImg || classes.includes("img-box") || tag === "img";

    const existingSemanticBem = classes.find(
      (c) =>
        c.includes("__") &&
        !STRUCTURAL_WRAPPER_CLASSES.has(c) &&
        !c.endsWith("__nav") &&
        !c.endsWith("__pane"),
    );

    const isStructuralWrapper = classes.some((c) =>
      STRUCTURAL_WRAPPER_CLASSES.has(c),
    );

    let nextBlock = currentBlock;
    const compClass = classes.find((c) => COMPONENT_BLOCK_CLASSES.has(c));
    if (compClass) {
      nextBlock = compClass === "tabsG" ? "tabs" : compClass;
    } else if (
      !isStructuralWrapper &&
      !isIconWrapper &&
      !isImgWrapper &&
      !existingSemanticBem &&
      (tag === "section" ||
        tag === "header" ||
        tag === "footer" ||
        tag === "nav" ||
        tag === "div" ||
        tag === "li" ||
        tag === "article")
    ) {
      const customBlock = classes.find(
        (c) =>
          !IGNORED_BLOCK_CLASSES.has(c) &&
          !c.startsWith("font-") &&
          !c.startsWith("_") &&
          !c.includes("__"),
      );
      if (customBlock) {
        nextBlock = customBlock;
      }
    }

    if (ctx.isRootLevel && !classes.includes(rootBlock)) {
      addBemClassToNode(node, rootBlock, true);
    }

    if (ctx.inButton && tag === "button") {
      node = { ...node, tag: "span" };
    }

    const updatedClasses = (node.class || "").split(/\s+/).filter(Boolean);

    if (!ctx.isRootLevel && (hasIsImg || (!existingSemanticBem && !isStructuralWrapper))) {
      if (hasIsImg) {
        const expectedImgClass = `${currentBlock}__img`;
        const figmaMeta = (
          node as { _figma?: { width?: number; height?: number } }
        )._figma;
        if (!updatedClasses.includes(expectedImgClass)) {
          addBemClassToNode(node, expectedImgClass, true);
        }
        node.style = ensureIsImgLayoutStyle(node.style, figmaMeta);
      } else {
        let role: string | null = null;
        if (isIconWrapper) {
          role = ctx.inButton ? "btn-icon" : "icon";
        } else if (isImgWrapper) {
          role = "img";
        } else if (tag === "button") {
          role = "btn";
        } else if (tag === "a") {
          role = "link";
        } else if (/^h[1-6]$/.test(tag)) {
          role = "title";
        } else if (tag === "p" || tag === "span" || tag === "label") {
          role = ctx.inButton
            ? "btn-text"
            : ctx.inLink
              ? "link-text"
              : "text";
        } else if (tag === "ul" || tag === "ol") {
          role = "list";
        } else if (tag === "li") {
          role = "item";
        } else if (tag === "nav") {
          role = "nav";
        } else if (tag === "input" || tag === "textarea" || tag === "select") {
          role = "input";
        } else if (
          tag === "div" &&
          (!Array.isArray(node.children) || node.children.length === 0)
        ) {
          role = "box";
        }

        if (role) {
          const bemName = nextBemElementName(currentBlock, role);
          const hasTemplatePrimary =
            hasNestedStyle &&
            updatedClasses.length > 0 &&
            !updatedClasses[0].startsWith("figma-");
          const preferFirst = !hasAutoFont && !hasTemplatePrimary;
          addBemClassToNode(node, bemName, preferFirst);
        }
      }
    }

    if (isIconWrapper || isImgWrapper) {
      return node;
    }

    const nextChildren = Array.isArray(node.children)
      ? node.children.map((ch) =>
          typeof ch === "string"
            ? ch
            : walk(ch, nextBlock, {
                inButton: ctx.inButton || tag === "button",
                inLink: ctx.inLink || tag === "a",
                isRootLevel: false,
              }),
        )
      : node.children;

    return {
      ...node,
      children: nextChildren,
    };
  };

  return nodes.map((n) =>
    walk(n, rootBlock, {
      inButton: false,
      inLink: false,
      isRootLevel: true,
    }),
  );
}

function getNodeBBox(node: HtmlNode): BBox | null {
  const f = (
    node as {
      _figma?: { x?: number; y?: number; width?: number; height?: number };
    }
  )._figma;
  if (
    !f ||
    typeof f.x !== "number" ||
    typeof f.y !== "number" ||
    typeof f.width !== "number" ||
    typeof f.height !== "number"
  ) {
    return null;
  }
  return { x: f.x, y: f.y, w: Math.max(0, f.width), h: Math.max(0, f.height) };
}

function unionBBoxes(boxes: BBox[]): BBox | null {
  if (boxes.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  }
  return {
    x: minX,
    y: minY,
    w: Math.max(1, maxX - minX),
    h: Math.max(1, maxY - minY),
  };
}

function isCenterInsideRect(
  b: BBox,
  rect: { x: number; y: number; width: number; height: number },
  tol = 6,
): boolean {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return (
    cx >= rect.x - tol &&
    cx <= rect.x + rect.width + tol &&
    cy >= rect.y - tol &&
    cy <= rect.y + rect.height + tol
  );
}

function isBBoxInsideRect(
  b: BBox,
  rect: { x: number; y: number; width: number; height: number },
  tol = 10,
): boolean {
  return (
    b.x >= rect.x - tol &&
    b.y >= rect.y - tol &&
    b.x + b.w <= rect.x + rect.width + tol &&
    b.y + b.h <= rect.y + rect.height + tol
  );
}

function computePadding(outer: BBox, inner: BBox): string {
  let pt = Math.max(0, Math.round(inner.y - outer.y));
  let pb = Math.max(0, Math.round(outer.y + outer.h - (inner.y + inner.h)));
  let pl = Math.max(0, Math.round(inner.x - outer.x));
  let pr = Math.max(0, Math.round(outer.x + outer.w - (inner.x + inner.w)));
  if (Math.abs(pt - pb) <= 2) pt = pb = Math.round((pt + pb) / 2);
  if (Math.abs(pl - pr) <= 2) pl = pr = Math.round((pl + pr) / 2);
  if (pt === 0 && pr === 0 && pb === 0 && pl === 0) return "";
  if (pt === pb && pl === pr) {
    return pt === pl ? `${pt}px` : `${pt}px ${pl}px`;
  }
  return `${pt}px ${pr}px ${pb}px ${pl}px`;
}

function isEmptyVisualBoxDonor(node: HtmlNode): boolean {
  const tag = (node.tag || "").toLowerCase();
  if (tag !== "div") return false;
  if ((node.text || "").trim()) return false;
  if (Array.isArray(node.children) && node.children.length > 0) return false;
  const cls = (node.class || "").split(/\s+/);
  if (cls.includes("img-box") || cls.includes("svg-wrapper")) return false;
  return Boolean((node.style || "").trim());
}

function computeSectionContentContainerWidth(params: {
  donorBBoxEntries: Array<{ id: string; bbox: BBox }>;
  donorsById: ComposeFigmaSectionParams["donorsById"];
  donorsSnapshotById: Record<string, FigmaDonorSnapshot>;
  boxByLeafId: Map<string, ComposeContainerBoxInput>;
  containerBoxes: ComposeContainerBoxInput[];
}): number {
  const {
    donorBBoxEntries,
    donorsById,
    donorsSnapshotById,
    boxByLeafId,
    containerBoxes,
  } = params;

  const allRawRightEdges: number[] = [];
  for (const entry of donorBBoxEntries) {
    allRawRightEdges.push(entry.bbox.x + entry.bbox.w);
  }
  for (const cb of boxByLeafId.values()) {
    allRawRightEdges.push(cb.x + cb.width);
  }
  for (const cb of containerBoxes) {
    allRawRightEdges.push(cb.x + cb.width);
  }
  const maxSpanRight =
    allRawRightEdges.length > 0 ? Math.max(...allRawRightEdges) : 0;

  const candidateBoxes: Array<{
    box: BBox;
    isTextOrAction: boolean;
    isEmptyOrDivider: boolean;
    isMedia: boolean;
  }> = [];

  for (const entry of donorBBoxEntries) {
    const snap = donorsSnapshotById[entry.id];
    const node = donorsById[entry.id];
    const cb = boxByLeafId.get(entry.id);
    const effective = cb
      ? unionBBoxes([
          entry.bbox,
          { x: cb.x, y: cb.y, w: cb.width, h: cb.height },
        ])!
      : entry.bbox;

    const hasText = Boolean((snap?.text || node?.text || "").trim());
    const isTextOrAction =
      hasText && (snap?.role === "text" || snap?.role === "action");
    const isEmpty = node ? isEmptyVisualBoxDonor(node) : false;
    const isMedia = snap?.role === "image" || snap?.role === "svg";

    candidateBoxes.push({
      box: effective,
      isTextOrAction,
      isEmptyOrDivider: isEmpty,
      isMedia,
    });
  }

  for (const cb of containerBoxes) {
    const hasDonorInside = donorBBoxEntries.some((d) =>
      isCenterInsideRect(d.bbox, cb, 6),
    );
    if (!hasDonorInside) continue;
    candidateBoxes.push({
      box: { x: cb.x, y: cb.y, w: cb.width, h: cb.height },
      isTextOrAction: false,
      isEmptyOrDivider: true,
      isMedia: false,
    });
  }

  const isWideSpan = (box: BBox): boolean =>
    maxSpanRight > 0 && box.w >= maxSpanRight * 0.85;

  // Опорные контентные объекты: все текстовые/action-ноды + любые не-полноширинные картинки, иконки и блоки
  const anchorBoxes: BBox[] = candidateBoxes
    .filter((c) => c.isTextOrAction || !isWideSpan(c.box))
    .map((c) => c.box);

  const anchorUnion = unionBBoxes(anchorBoxes);

  // Отсеиваем полноширинные фоновые картинки/SVG/плашки/разделители, если внутри них есть более узкий контент
  const finalBoxes: BBox[] = [];
  for (const c of candidateBoxes) {
    if (isWideSpan(c.box) && anchorUnion) {
      const leftInset = anchorUnion.x - c.box.x;
      const rightInset =
        c.box.x + c.box.w - (anchorUnion.x + anchorUnion.w);
      const isStrictlyWiderThanContent =
        c.box.w - anchorUnion.w >= 40 &&
        (leftInset >= 20 || rightInset >= 20);

      if ((c.isMedia || c.isEmptyOrDivider) && isStrictlyWiderThanContent) {
        continue;
      }
    }

    if (c.isEmptyOrDivider && isWideSpan(c.box)) {
      continue;
    }

    finalBoxes.push(c.box);
  }

  const finalUnion = unionBBoxes(finalBoxes);
  if (finalUnion && finalUnion.w > 0) {
    return Math.round(finalUnion.w);
  }

  if (anchorUnion && anchorUnion.w > 0) {
    return Math.round(anchorUnion.w);
  }

  const fallbackUnion = unionBBoxes(donorBBoxEntries.map((d) => d.bbox));
  if (fallbackUnion && fallbackUnion.w > 0) {
    return Math.round(fallbackUnion.w);
  }

  return DEFAULT_CONTAINER_WIDTH_PX;
}

function computeRowColGaps(
  boxes: BBox[],
  direction: "row" | "column" | "wrap",
): {
  gapCss: string;
  justifyCss: string;
  alignCss: string;
  gridColMinPx: number;
} {
  if (boxes.length < 2) {
    return {
      gapCss: "",
      justifyCss: "",
      alignCss: direction === "row" ? "align-items: center;" : "",
      gridColMinPx: boxes[0] ? Math.max(180, Math.round(boxes[0].w)) : 240,
    };
  }

  if (direction === "row") {
    const sorted = [...boxes].sort((a, b) => a.x - b.x);
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const g = sorted[i].x - (sorted[i - 1].x + sorted[i - 1].w);
      if (g >= 0) gaps.push(Math.round(g));
    }
    const maxGap = gaps.length > 0 ? Math.max(...gaps) : 16;
    const minGap = gaps.length > 0 ? Math.min(...gaps) : 16;
    const useSpaceBetween = maxGap > 120 && maxGap > minGap * 2.5;
    const avgGap =
      gaps.length > 0
        ? Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length)
        : 16;

    const centersY = sorted.map((b) => b.y + b.h / 2);
    const maxCenterDiff = Math.max(...centersY) - Math.min(...centersY);
    const alignCss =
      maxCenterDiff <= 8 ? "align-items: center;" : "align-items: flex-start;";

    return {
      gapCss: `gap: ${Math.max(8, Math.min(48, useSpaceBetween ? minGap : avgGap))}px;`,
      justifyCss: useSpaceBetween ? "justify-content: space-between;" : "",
      alignCss,
      gridColMinPx: 240,
    };
  }

  if (direction === "column") {
    const sorted = [...boxes].sort((a, b) => a.y - b.y);
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const g = sorted[i].y - (sorted[i - 1].y + sorted[i - 1].h);
      if (g >= 0) gaps.push(Math.round(g));
    }
    const avgGap =
      gaps.length > 0
        ? Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length)
        : 12;

    const centersX = sorted.map((b) => b.x + b.w / 2);
    const leftsX = sorted.map((b) => b.x);
    const centerSpread = Math.max(...centersX) - Math.min(...centersX);
    const leftSpread = Math.max(...leftsX) - Math.min(...leftsX);
    const alignCss =
      centerSpread <= 8 && leftSpread > 12
        ? "align-items: center; text-align: center;"
        : "align-items: flex-start;";

    return {
      gapCss: `gap: ${Math.max(6, Math.min(64, avgGap))}px;`,
      justifyCss: "",
      alignCss,
      gridColMinPx: 240,
    };
  }

  const avgW = Math.round(
    boxes.reduce((s, b) => s + b.w, 0) / Math.max(1, boxes.length),
  );
  return {
    gapCss: "gap: 20px;",
    justifyCss: "",
    alignCss: "align-items: stretch;",
    gridColMinPx: Math.max(180, Math.min(420, avgW || 240)),
  };
}

function stripTextBgForButton(node: HtmlNode): HtmlNode {
  const tag = (node.tag || "").toLowerCase();
  const nextTag =
    tag === "p" || tag.startsWith("h") || tag === "button" || tag === "a"
      ? "span"
      : node.tag;
  const cleanedStyle = (node.style || "")
    .split(";")
    .map((s) => s.trim())
    .filter(
      (s) =>
        s &&
        !/^(?:background|background-color|border|border-radius|cursor|display|align-items|justify-content|padding)\s*:/i.test(
          s,
        ),
    )
    .join("; ");
  const nextChildren = Array.isArray(node.children)
    ? node.children.map((ch) =>
        typeof ch === "string" ? ch : stripTextBgForButton(ch),
      )
    : node.children;
  return {
    ...node,
    tag: nextTag,
    style: cleanedStyle ? `${cleanedStyle};` : "",
    children: nextChildren,
  };
}

/**
 * Разбивает элементы в наборе на горизонтальные строки (bands), только если они
 * реально лежат на одном уровне по Y и не накладываются по X.
 */
function groupItemsIntoHorizontalBands(
  items: Array<{ node: HtmlNode; bbox: BBox | null }>,
  rowClass: string,
): { children: HtmlNode[]; bandBoxes: BBox[] } {
  const sorted = [...items].sort((a, b) => {
    if (!a.bbox || !b.bbox) return 0;
    const dy = a.bbox.y - b.bbox.y;
    return Math.abs(dy) > 8 ? dy : a.bbox.x - b.bbox.x;
  });

  const bands: Array<{
    minY: number;
    maxY: number;
    items: Array<{ node: HtmlNode; bbox: BBox | null }>;
  }> = [];

  for (const item of sorted) {
    if (!item.bbox) {
      bands.push({ minY: 0, maxY: 0, items: [item] });
      continue;
    }
    const nTop = item.bbox.y;
    const nBottom = item.bbox.y + Math.max(1, item.bbox.h);
    const nLeft = item.bbox.x;
    const nRight = item.bbox.x + Math.max(1, item.bbox.w);

    const match = bands.find((b) => {
      if (b.maxY === 0 && b.minY === 0) return false;
      const yOverlap = Math.min(b.maxY, nBottom) - Math.max(b.minY, nTop);
      const sameLineByY = yOverlap > 4 || Math.abs(b.minY - nTop) <= 8;
      if (!sameLineByY) return false;

      const overlapsX = b.items.some((existing) => {
        if (!existing.bbox) return false;
        const xOv =
          Math.min(existing.bbox.x + Math.max(1, existing.bbox.w), nRight) -
          Math.max(existing.bbox.x, nLeft);
        return xOv > 8;
      });
      return !overlapsX;
    });

    if (match) {
      match.items.push(item);
      match.minY = Math.min(match.minY, nTop);
      match.maxY = Math.max(match.maxY, nBottom);
    } else {
      bands.push({ minY: nTop, maxY: nBottom, items: [item] });
    }
  }

  const bandBoxes: BBox[] = [];
  const children: HtmlNode[] = bands.map((band) => {
    band.items.sort((a, b) => (a.bbox?.x ?? 0) - (b.bbox?.x ?? 0));
    const itemBoxes = band.items
      .map((i) => i.bbox)
      .filter((b): b is BBox => b !== null);
    const bandUnion = unionBBoxes(itemBoxes);
    if (bandUnion) bandBoxes.push(bandUnion);

    if (band.items.length === 1) {
      return band.items[0].node;
    }

    const { gapCss, justifyCss, alignCss } = computeRowColGaps(
      itemBoxes,
      "row",
    );

    const isMultiColumnBlocks =
      band.items.length >= 2 &&
      band.items.every((it) => {
        const t = (it.node.tag || "").toLowerCase();
        return (
          (t === "div" || t === "ul") &&
          Array.isArray(it.node.children) &&
          it.node.children.length > 0
        );
      });

    if (isMultiColumnBlocks) {
      const colsTemplate = band.items
        .map(
          (it) => `minmax(0, ${Math.max(120, Math.round(it.bbox?.w || 1))}fr)`,
        )
        .join(" ");
      return {
        tag: "div",
        text: "",
        class: rowClass,
        style: `display: grid; grid-template-columns: ${colsTemplate}; width: 100%; ${gapCss} align-items: start; box-sizing: border-box; @media (max-width: 767px) { grid-template-columns: minmax(0, 1fr); }`,
        attributes: {},
        children: band.items.map((i) => i.node),
      };
    }

    return {
      tag: "div",
      text: "",
      class: rowClass,
      style: `display: flex; flex-direction: row; width: 100%; ${gapCss} ${justifyCss} ${alignCss} box-sizing: border-box;`,
      attributes: {},
      children: band.items.map((i) => i.node),
    };
  });

  return { children, bandBoxes };
}

export async function composeFigmaSectionAction(
  params: ComposeFigmaSectionParams,
): Promise<ComposeFigmaSectionResult> {
  try {
    const {
      sectionName,
      sectionStyle = "",
      sectionClass = "",
      groups,
      donorsById,
      donorsSnapshotById,
      containerBoxes,
    } = params;

    if (!Array.isArray(groups) || groups.length === 0) {
      return { success: false, error: "Нет групп разметки от Этапа 1" };
    }

    const childrenByParent = new Map<string, AiLayoutGroup[]>();
    for (const g of groups) {
      const pid = g.parentId || "";
      const list = childrenByParent.get(pid) || [];
      list.push(g);
      childrenByParent.set(pid, list);
    }

    const collectSubtreeDonorIds = (group: AiLayoutGroup): string[] => {
      const ids = [...(group.childDonorIds || [])];
      const subGroups = childrenByParent.get(group.id) || [];
      for (const sg of subGroups) {
        ids.push(...collectSubtreeDonorIds(sg));
      }
      return ids;
    };

    const allowedTemplateSet = Array.isArray(params.allowedTemplateIds)
      ? new Set(
          params.allowedTemplateIds.map((id) => id.trim()).filter(Boolean),
        )
      : null;

    const resolveEffectiveTemplateId = (group: AiLayoutGroup): string => {
      if (
        group.libraryTemplateId &&
        group.libraryTemplateId !== "none" &&
        group.libraryConfidence !== "none"
      ) {
        if (
          !allowedTemplateSet ||
          allowedTemplateSet.has(group.libraryTemplateId)
        ) {
          return group.libraryTemplateId;
        }
        return "none";
      }
      if (group.componentPreset && PRESET_TO_TEMPLATE[group.componentPreset]) {
        const presetTpl = PRESET_TO_TEMPLATE[group.componentPreset];
        if (!allowedTemplateSet || allowedTemplateSet.has(presetTpl)) {
          return presetTpl;
        }
      }
      return "none";
    };

    // ── Детерминированное распределение containerBoxes без гонок между подгруппами и родителем ──
    const depthByGroupId = new Map<string, number>();
    const subtreeIdsByGroupId = new Map<string, Set<string>>();
    const subtreeBBoxByGroupId = new Map<string, BBox | null>();

    const computeGroupMeta = (group: AiLayoutGroup, depth: number) => {
      depthByGroupId.set(group.id, depth);
      const ids = new Set(collectSubtreeDonorIds(group));
      subtreeIdsByGroupId.set(group.id, ids);
      const bboxes: BBox[] = [];
      for (const did of ids) {
        const dn = donorsById[did];
        const b = dn ? getNodeBBox(dn) : null;
        if (b) bboxes.push(b);
      }
      subtreeBBoxByGroupId.set(group.id, unionBBoxes(bboxes));

      for (const sg of childrenByParent.get(group.id) || []) {
        computeGroupMeta(sg, depth + 1);
      }
    };

    const rootGroups = childrenByParent.get("") || [groups[0]];
    for (const rg of rootGroups) {
      computeGroupMeta(rg, 0);
    }

    const donorBBoxEntries: Array<{ id: string; bbox: BBox }> = [];
    for (const [did, node] of Object.entries(donorsById)) {
      const b = getNodeBBox(node);
      if (b) donorBBoxEntries.push({ id: did, bbox: b });
    }

    const boxesByGroupId = new Map<string, ComposeContainerBoxInput[]>();
    const boxByLeafId = new Map<string, ComposeContainerBoxInput>();
    const consumedContainerBoxIds = new Set<string>();
    const sectionHasOwnBg =
      /(?:^|;)\s*(?:background|background-color|border)\s*:/i.test(
        sectionStyle,
      );

    for (const cb of containerBoxes) {
      const insideIds = donorBBoxEntries
        .filter((d) => isCenterInsideRect(d.bbox, cb, 6))
        .map((d) => d.id);

      if (insideIds.length === 0) continue;

      const candidateGroups = groups
        .filter((g) => {
          const isRootGroup = !g.parentId;
          if (isRootGroup && sectionHasOwnBg) return false;

          const subIds = subtreeIdsByGroupId.get(g.id);
          const subBox = subtreeBBoxByGroupId.get(g.id);
          if (!subIds || subIds.size === 0 || !subBox) return false;
          if (!isBBoxInsideRect(subBox, cb, 12)) return false;

          if (insideIds.length === 1) {
            return subIds.size === 1 && subIds.has(insideIds[0]);
          }

          let covered = 0;
          for (const id of insideIds) {
            if (subIds.has(id)) covered += 1;
          }
          return covered / insideIds.length >= 0.85;
        })
        .sort((a, b) => {
          const dDiff =
            (depthByGroupId.get(b.id) ?? 0) - (depthByGroupId.get(a.id) ?? 0);
          if (dDiff !== 0) return dDiff;
          const ba = subtreeBBoxByGroupId.get(a.id);
          const bb = subtreeBBoxByGroupId.get(b.id);
          return (ba ? ba.w * ba.h : 0) - (bb ? bb.w * bb.h : 0);
        });

      const ownerGroup = candidateGroups[0];
      if (ownerGroup) {
        const list = boxesByGroupId.get(ownerGroup.id) || [];
        list.push(cb);
        boxesByGroupId.set(ownerGroup.id, list);
        consumedContainerBoxIds.add(cb.id);
      } else if (insideIds.length === 1) {
        const leafId = insideIds[0];
        const prev = boxByLeafId.get(leafId);
        if (!prev || cb.width * cb.height < prev.width * prev.height) {
          boxByLeafId.set(leafId, cb);
          consumedContainerBoxIds.add(cb.id);
        }
      }
    }

    const sectionContainerWidth = computeSectionContentContainerWidth({
      donorBBoxEntries,
      donorsById,
      donorsSnapshotById,
      boxByLeafId,
      containerBoxes,
    });

    const resolveGroupBox = (
      groupId: string,
    ): ComposeContainerBoxInput | null => {
      const list = boxesByGroupId.get(groupId);
      if (!list || list.length === 0) return null;
      const sorted = [...list].sort(
        (a, b) => b.width * b.height - a.width * a.height,
      );
      if (sorted.length === 1) return sorted[0];

      let mergedStyle = "";
      for (const item of sorted) {
        mergedStyle = mergeInlineStyleWithNested(mergedStyle, item.style);
      }
      return {
        ...sorted[0],
        style: mergedStyle,
      };
    };

    const findResidualEnclosingBox = (
      contentBox: BBox | null,
      ownerNodeIds: Set<string>,
    ): ComposeContainerBoxInput | null => {
      if (!contentBox) return null;
      const matches = containerBoxes
        .filter((cb) => {
          if (consumedContainerBoxIds.has(cb.id)) return false;
          if (!isBBoxInsideRect(contentBox, cb, 10)) return false;
          const insideIds = donorBBoxEntries
            .filter((d) => isCenterInsideRect(d.bbox, cb, 6))
            .map((d) => d.id);
          if (insideIds.length === 0) return false;
          const covered = insideIds.filter((id) => ownerNodeIds.has(id)).length;
          return covered / insideIds.length >= 0.85;
        })
        .sort((a, b) => b.width * b.height - a.width * a.height);

      if (matches[0]) {
        consumedContainerBoxIds.add(matches[0].id);
        return matches[0];
      }
      return null;
    };

    const getDecoratedLeafBBox = (
      donorId: string | undefined,
      leafBox: BBox | null,
    ): BBox | null => {
      if (!donorId) return leafBox;
      const cb = boxByLeafId.get(donorId);
      if (!cb) return leafBox;
      const cbRect: BBox = {
        x: cb.x,
        y: cb.y,
        w: cb.width,
        h: cb.height,
      };
      return leafBox ? unionBBoxes([leafBox, cbRect]) : cbRect;
    };

    const decorateLeafNode = (donorId: string, leaf: HtmlNode): HtmlNode => {
      const cb = boxByLeafId.get(donorId);
      if (!cb || isEmptyVisualBoxDonor(leaf)) return leaf;

      const tag = (leaf.tag || "").toLowerCase();
      const cls = (leaf.class || "").split(/\s+/);
      if (tag === "div" && cls.includes("img-box")) {
        return {
          ...leaf,
          style: mergeInlineStyleWithNested(leaf.style, cb.style),
        };
      }

      const leafBox = getNodeBBox(leaf);
      const padCss = leafBox
        ? computePadding(
            { x: cb.x, y: cb.y, w: cb.width, h: cb.height },
            leafBox,
          )
        : "";
      const isIcon = cls.includes("svg-wrapper") || tag === "svg" || tag === "i";
      const sizeCss = isIcon
        ? `width: ${Math.max(16, Math.round(cb.width))}px; height: ${Math.max(16, Math.round(cb.height))}px; flex-shrink: 0;`
        : padCss
          ? `padding: ${padCss};`
          : "";

      const boxNameCls = slugifySemanticBlock(cb.name, "");
      return {
        tag: "div",
        text: "",
        class: [cb.className, boxNameCls, "figma-box"]
          .filter(Boolean)
          .join(" "),
        style: mergeInlineStyleWithNested(
          `display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; ${sizeCss}`,
          cb.style,
        ),
        attributes: {},
        children: [leaf],
      };
    };

    const hydratedLibraries: string[] = [];
    const hoistedScripts: HtmlNode[] = [];
    const seenScriptSigs = new Set<string>();
    let customGroupsCount = 0;

    const pushScripts = (list: HtmlNode[]) => {
      for (const scr of list) {
        if ((scr.tag || "").toLowerCase() !== "script") continue;
        const sig = (scr.text || "").slice(0, 90);
        if (sig && !seenScriptSigs.has(sig)) {
          seenScriptSigs.add(sig);
          hoistedScripts.push(scr);
        }
      }
    };

    const layoutItemsIntoBands = (
      rawLeafNodes: HtmlNode[],
      prebuiltItems: Array<{ node: HtmlNode; bbox: BBox | null }> = [],
      rowClass = "figma-band-row",
      ownerDonorIds?: Set<string>,
    ) => {
      const contentList: Array<{ node: HtmlNode; bbox: BBox | null }> = [];
      const bgCandidates: Array<{ node: HtmlNode; bbox: BBox }> = [];

      for (const leaf of rawLeafNodes) {
        const b = getNodeBBox(leaf);
        const did = (leaf as { _figma?: { id?: string } })._figma?.id;
        if (
          isEmptyVisualBoxDonor(leaf) &&
          b &&
          (rawLeafNodes.length > 1 || prebuiltItems.length > 0)
        ) {
          bgCandidates.push({ node: leaf, bbox: b });
        } else {
          const decorated = did ? decorateLeafNode(did, leaf) : leaf;
          contentList.push({
            node: decorated,
            bbox: getDecoratedLeafBBox(did, b),
          });
        }
      }

      for (const pre of prebuiltItems) {
        contentList.push(pre);
      }

      const contentBoxes = contentList
        .map((c) => c.bbox)
        .filter((b): b is BBox => b !== null);
      const contentUnion = unionBBoxes(contentBoxes);

      let outerBoxStyle = "";
      let outerBox: BBox | null = null;
      for (const bg of bgCandidates) {
        if (
          contentUnion &&
          contentUnion.x >= bg.bbox.x - 6 &&
          contentUnion.y >= bg.bbox.y - 6 &&
          contentUnion.x + contentUnion.w <= bg.bbox.x + bg.bbox.w + 6 &&
          contentUnion.y + contentUnion.h <= bg.bbox.y + bg.bbox.h + 6
        ) {
          outerBoxStyle = bg.node.style || "";
          outerBox = bg.bbox;
        } else {
          contentList.push({ node: bg.node, bbox: bg.bbox });
        }
      }

      const enclosing =
        !outerBox && ownerDonorIds
          ? findResidualEnclosingBox(contentUnion, ownerDonorIds)
          : null;
      if (!outerBox && enclosing) {
        outerBoxStyle = enclosing.style;
        outerBox = {
          x: enclosing.x,
          y: enclosing.y,
          w: enclosing.width,
          h: enclosing.height,
        };
      }

      const { children, bandBoxes } = groupItemsIntoHorizontalBands(
        contentList,
        rowClass,
      );

      const { gapCss, alignCss } = computeRowColGaps(bandBoxes, "column");
      const padCss =
        outerBox && contentUnion ? computePadding(outerBox, contentUnion) : "";

      return {
        children,
        outerBox,
        contentUnion,
        outerBoxStyle,
        gapCss,
        alignCss,
        padCss,
      };
    };

    const buildGroupNodes = async (
      group: AiLayoutGroup,
      isSingleRoot = false,
      inButtonContext = false,
    ): Promise<{
      nodes: HtmlNode[];
      bbox: BBox | null;
      isWrappedInRootTag?: boolean;
    }> => {
      const effectiveGroupTag =
        inButtonContext && group.tag === "button" ? "div" : group.tag || "div";
      const tplId = inButtonContext
        ? "none"
        : resolveEffectiveTemplateId(group);

      // ── Ветка А: Библиотечный шаблон (Stage 1 match + Stage 2 donors/styles) ──
      if (tplId !== "none") {
        const subGroups = childrenByParent.get(group.id) || [];
        const hasNestedSubgroups = subGroups.length > 0;
        const useDirectIdsOnly =
          hasNestedSubgroups &&
          (tplId === "features/row-img-left" || tplId === "sections/tabs");

        const relevantDonorIds = useDirectIdsOnly
          ? group.childDonorIds || []
          : collectSubtreeDonorIds(group);
        const allSubtreeDonorIds = collectSubtreeDonorIds(group);

        const scopedDonors: Record<string, FigmaDonorSnapshot> = {};
        const bboxes: BBox[] = [];

        for (const did of allSubtreeDonorIds) {
          const dn = donorsById[did];
          const b = dn ? getNodeBBox(dn) : null;
          const eff = getDecoratedLeafBBox(did, b);
          if (eff) bboxes.push(eff);
        }
        for (const did of relevantDonorIds) {
          if (donorsSnapshotById[did]) {
            scopedDonors[did] = donorsSnapshotById[did];
          }
        }

        const union = unionBBoxes(bboxes);
        const enclosingBox = !isSingleRoot ? resolveGroupBox(group.id) : null;

        let bindings: AiSlotBinding[] = (group.slotBindings || []).filter(
          (sb) => sb.donorIds.length > 0,
        );
        if (bindings.length === 0 && relevantDonorIds.length > 0) {
          const svgIds = relevantDonorIds.filter(
            (id) => scopedDonors[id]?.role === "svg",
          );
          const textIds = relevantDonorIds.filter(
            (id) =>
              scopedDonors[id]?.role === "text" ||
              scopedDonors[id]?.role === "action",
          );
          const imgIds = relevantDonorIds.filter(
            (id) => scopedDonors[id]?.role === "image",
          );
          if (tplId === "features/soc" || tplId === "soc") {
            bindings =
              svgIds.length > 0 ? [{ slot: "icons", donorIds: svgIds }] : [];
          } else {
            bindings = [
              ...(textIds.length > 0
                ? [{ slot: "menu_items", donorIds: textIds }]
                : []),
              ...(imgIds.length > 0
                ? [{ slot: "images", donorIds: imgIds }]
                : []),
            ];
          }
        }

        const rawButtonPadding =
          tplId.startsWith("buttons/") && enclosingBox && union
            ? computePadding(
                {
                  x: enclosingBox.x,
                  y: enclosingBox.y,
                  w: enclosingBox.width,
                  h: enclosingBox.height,
                },
                union,
              )
            : undefined;

        const hydrated = await hydrateLibraryTemplateInternal({
          templateId: tplId,
          slotBindings: bindings,
          donorsById: scopedDonors,
          gridColumns: group.gridColumns,
          activeDonorId: group.activeDonorId || undefined,
          containerBoxStyle: enclosingBox?.style,
          containerBoxPadding: rawButtonPadding || undefined,
          containerBoxRect: enclosingBox
            ? { w: enclosingBox.width, h: enclosingBox.height }
            : undefined,
        });

        if (hydrated.success && hydrated.nodes && hydrated.nodes.length > 0) {
          hydratedLibraries.push(tplId);
          pushScripts(hydrated.nodes);
          const visualNodes = hydrated.nodes.filter(
            (n) => (n.tag || "").toLowerCase() !== "script",
          );
          const extraEdgeBoxes: BBox[] = [];

          if (tplId === "features/row-img-left") {
            const leftUsedIds = new Set(
              bindings
                .filter((b) => b.slot === "image" || b.slot === "row_bg")
                .flatMap((b) => b.donorIds),
            );
            const builtSubGroups = hasNestedSubgroups
              ? await Promise.all(
                  subGroups.map((sg) => buildGroupNodes(sg, false)),
                )
              : [];

            const consumedBySub = new Set<string>();
            for (const sg of subGroups) {
              for (const id of collectSubtreeDonorIds(sg)) {
                consumedBySub.add(id);
              }
            }

            const flatRightIds = (group.childDonorIds || []).filter(
              (id) => !leftUsedIds.has(id) && !consumedBySub.has(id),
            );
            const flatRightNodes = flatRightIds
              .map((id) => donorsById[id])
              .filter((n): n is NonNullable<typeof n> => Boolean(n));

            const prebuiltSubItems: Array<{
              node: HtmlNode;
              bbox: BBox | null;
            }> = [];
            for (const sub of builtSubGroups) {
              if (sub.bbox) extraEdgeBoxes.push(sub.bbox);
              for (const n of sub.nodes) {
                prebuiltSubItems.push({ node: n, bbox: sub.bbox });
              }
            }

            const hasComplexFlatRight =
              flatRightNodes.some((n) => {
                const t = (n.tag || "").toLowerCase();
                const cls = n.class || "";
                return (
                  t === "img" ||
                  t === "svg" ||
                  cls.includes("img-box") ||
                  cls.includes("svg-wrapper")
                );
              }) || flatRightNodes.length >= 2;

            if (hasNestedSubgroups || hasComplexFlatRight) {
              const textCol = findNodeByClass(visualNodes, "row-img-left__col");
              if (
                textCol &&
                (flatRightNodes.length > 0 || prebuiltSubItems.length > 0)
              ) {
                const builtRight = layoutItemsIntoBands(
                  flatRightNodes,
                  prebuiltSubItems,
                  "row-img-left__row",
                  new Set(flatRightIds),
                );
                if (builtRight.outerBox) extraEdgeBoxes.push(builtRight.outerBox);
                const colPatch = [
                  builtRight.gapCss,
                  "justify-content: flex-start;",
                ]
                  .filter(Boolean)
                  .join(" ");
                if (colPatch) {
                  textCol.style = mergeInlineStyleWithNested(
                    textCol.style,
                    colPatch,
                  );
                }
                textCol.children = builtRight.children;
              }
            }
          }

          if (tplId === "cards/cards-grid") {
            const cardBindings = bindings.filter((b) =>
              /^card_\d+_nodes$/.test(b.slot),
            );
            const ulRoot = visualNodes.find(
              (n) => (n.tag || "").toLowerCase() === "ul",
            );
            if (
              ulRoot &&
              Array.isArray(ulRoot.children) &&
              cardBindings.length > 0
            ) {
              const cardBBoxes: BBox[] = [];

              ulRoot.children = ulRoot.children.map((liNode, idx) => {
                if (typeof liNode === "string") return liNode;
                const donorIds = cardBindings[idx]?.donorIds || [];
                const rawCardNodes = donorIds
                  .map((id) => donorsById[id])
                  .filter((n): n is NonNullable<typeof n> => Boolean(n));
                if (rawCardNodes.length === 0) return liNode;

                const builtCard = layoutItemsIntoBands(
                  rawCardNodes,
                  [],
                  "cards-grid__row",
                  new Set(donorIds),
                );
                const effectiveCardBox =
                  builtCard.outerBox || builtCard.contentUnion;
                if (effectiveCardBox) {
                  cardBBoxes.push(effectiveCardBox);
                  extraEdgeBoxes.push(effectiveCardBox);
                }

                const resetCardBase =
                  "background: transparent; background-color: transparent; border: none; box-shadow: none; border-radius: 0; padding: 0;";
                const liPatch = [
                  resetCardBase,
                  builtCard.outerBoxStyle,
                  builtCard.gapCss,
                  builtCard.alignCss,
                  builtCard.padCss ? `padding: ${builtCard.padCss};` : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return {
                  ...liNode,
                  style: mergeInlineStyleWithNested(liNode.style, liPatch),
                  children: builtCard.children,
                };
              });

              if (cardBBoxes.length >= 2) {
                const sortedByY = [...cardBBoxes].sort((a, b) => a.y - b.y);
                const rows: BBox[][] = [];
                for (const cb of sortedByY) {
                  const row = rows.find((r) => {
                    const top = r[0].y;
                    const bottom = r[0].y + r[0].h;
                    const overlap =
                      Math.min(bottom, cb.y + cb.h) - Math.max(top, cb.y);
                    return overlap > 10 || Math.abs(top - cb.y) <= 20;
                  });
                  if (row) row.push(cb);
                  else rows.push([cb]);
                }

                const colGaps: number[] = [];
                for (const r of rows) {
                  if (r.length < 2) continue;
                  r.sort((a, b) => a.x - b.x);
                  for (let i = 1; i < r.length; i++) {
                    const g = Math.round(r[i].x - (r[i - 1].x + r[i - 1].w));
                    if (g >= 0 && g <= 160) colGaps.push(g);
                  }
                }

                const rowGaps: number[] = [];
                if (rows.length >= 2) {
                  const rowBounds = rows.map((r) => ({
                    minY: Math.min(...r.map((b) => b.y)),
                    maxY: Math.max(...r.map((b) => b.y + b.h)),
                  }));
                  for (let i = 1; i < rowBounds.length; i++) {
                    const g = Math.round(
                      rowBounds[i].minY - rowBounds[i - 1].maxY,
                    );
                    if (g >= 0 && g <= 160) rowGaps.push(g);
                  }
                }

                const colGap =
                  colGaps.length > 0
                    ? Math.round(
                        colGaps.reduce((s, v) => s + v, 0) / colGaps.length,
                      )
                    : 24;
                const rowGap =
                  rowGaps.length > 0
                    ? Math.round(
                        rowGaps.reduce((s, v) => s + v, 0) / rowGaps.length,
                      )
                    : colGap;

                ulRoot.style = mergeInlineStyleWithNested(
                  ulRoot.style,
                  `gap: ${rowGap}px ${colGap}px;`,
                );
              }
            }
          }

          if (
            tplId === "sections/tabs" ||
            tplId === "sections/tabs-horisontal"
          ) {
            const tabButtonIds = new Set<string>();
            for (const b of bindings) {
              if (
                b.slot === "tab_labels" ||
                /^tab_\d+_(?:icon|box)$/.test(b.slot)
              ) {
                for (const id of b.donorIds) tabButtonIds.add(id);
              }
            }

            const contentSubGroups = subGroups.filter((sg) => {
              const sgIds = collectSubtreeDonorIds(sg);
              return (
                sgIds.length > 0 && !sgIds.every((id) => tabButtonIds.has(id))
              );
            });

            const consumedBySubgroups = new Set<string>();
            for (const sg of contentSubGroups) {
              for (const id of collectSubtreeDonorIds(sg)) {
                consumedBySubgroups.add(id);
              }
            }

            const builtSubGroups = await Promise.all(
              contentSubGroups.map((sg) => buildGroupNodes(sg, false)),
            );
            const prebuiltPaneItems: Array<{
              node: HtmlNode;
              bbox: BBox | null;
            }> = [];
            for (const sub of builtSubGroups) {
              if (sub.bbox) extraEdgeBoxes.push(sub.bbox);
              for (const n of sub.nodes) {
                prebuiltPaneItems.push({ node: n, bbox: sub.bbox });
              }
            }

            const paneBindingIds = bindings
              .filter(
                (b) =>
                  b.slot === "tab_pane_nodes" || b.slot === "tab_contents",
              )
              .flatMap((b) => b.donorIds);
            const rawPaneIds =
              paneBindingIds.length > 0
                ? paneBindingIds
                : allSubtreeDonorIds.filter((id) => !tabButtonIds.has(id));

            const leftoverPaneIds = Array.from(new Set(rawPaneIds)).filter(
              (id) => !tabButtonIds.has(id) && !consumedBySubgroups.has(id),
            );
            const leftoverPaneNodes = leftoverPaneIds
              .map((id) => donorsById[id])
              .filter((n): n is NonNullable<typeof n> => Boolean(n));

            if (
              leftoverPaneNodes.length > 0 ||
              prebuiltPaneItems.length > 0
            ) {
              const paneLayout = layoutItemsIntoBands(
                leftoverPaneNodes,
                prebuiltPaneItems,
                "tabs__pane-row",
                new Set(leftoverPaneIds),
              );
              if (paneLayout.outerBox) extraEdgeBoxes.push(paneLayout.outerBox);

              const contentWrap =
                findNodeByClass(visualNodes, "tabs__content") ||
                findNodeByClass(visualNodes, "tabsG__content");
              const panes = Array.isArray(contentWrap?.children)
                ? contentWrap.children.filter(
                    (c): c is HtmlNode => typeof c !== "string",
                  )
                : [];
              const activePane =
                panes.find((p) =>
                  (p.class || "").split(/\s+/).includes("_is-active"),
                ) || panes[0];

              if (activePane && paneLayout.children.length > 0) {
                const inner =
                  findNodeByClass([activePane], "tabs__pane-inner") ||
                  findNodeByClass([activePane], "tabsG__pane-inner");
                const targetWrap = inner || activePane;
                targetWrap.text = "";

                const paneBodyPatch = [
                  paneLayout.outerBoxStyle,
                  "display: flex; flex-direction: column; width: 100%; box-sizing: border-box;",
                  paneLayout.gapCss,
                  paneLayout.alignCss,
                  paneLayout.outerBoxStyle && paneLayout.padCss
                    ? `padding: ${paneLayout.padCss};`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                targetWrap.children = [
                  {
                    tag: "div",
                    text: "",
                    class: "tabs__pane-body",
                    style: paneBodyPatch,
                    attributes: {},
                    children: paneLayout.children,
                  },
                ];
              }
            }
          }

          const effectiveBBox = unionBBoxes([
            ...(union ? [union] : []),
            ...extraEdgeBoxes,
            ...(enclosingBox
              ? [
                  {
                    x: enclosingBox.x,
                    y: enclosingBox.y,
                    w: enclosingBox.width,
                    h: enclosingBox.height,
                  },
                ]
              : []),
          ]);

          return {
            nodes: visualNodes,
            bbox: effectiveBBox,
            isWrappedInRootTag: false,
          };
        }
      }

      // ── Ветка Б: Кастомная группа (Stage 2 ноды + вычисленный flex/grid по координатам) ──
      customGroupsCount += 1;

      const subGroups = childrenByParent.get(group.id) || [];
      const isButtonGroup = effectiveGroupTag === "button";
      const builtSubGroups = await Promise.all(
        subGroups.map((sg) =>
          buildGroupNodes(sg, false, inButtonContext || isButtonGroup),
        ),
      );

      const rawLeafNodes = (group.childDonorIds || [])
        .map((id) => donorsById[id])
        .filter((n): n is NonNullable<typeof n> => Boolean(n));

      const contentItems: Array<{ node: HtmlNode; bbox: BBox | null }> = [];
      const candidateBgLeafs: Array<{ node: HtmlNode; bbox: BBox }> = [];

      for (const leaf of rawLeafNodes) {
        const b = getNodeBBox(leaf);
        const did = (leaf as { _figma?: { id?: string } })._figma?.id;
        if (
          isEmptyVisualBoxDonor(leaf) &&
          b &&
          (rawLeafNodes.length > 1 || builtSubGroups.length > 0)
        ) {
          candidateBgLeafs.push({ node: leaf, bbox: b });
        } else {
          const decorated =
            did && !isButtonGroup ? decorateLeafNode(did, leaf) : leaf;
          contentItems.push({
            node: decorated,
            bbox: getDecoratedLeafBBox(did, b),
          });
        }
      }

      for (const sub of builtSubGroups) {
        for (const n of sub.nodes) {
          contentItems.push({ node: n, bbox: sub.bbox });
        }
      }

      contentItems.sort((a, b) => {
        if (!a.bbox || !b.bbox) return 0;
        if (group.direction === "row") {
          return a.bbox.x - b.bbox.x;
        }
        const dy = a.bbox.y - b.bbox.y;
        return Math.abs(dy) > 8 ? dy : a.bbox.x - b.bbox.x;
      });

      const contentBBoxes = contentItems
        .map((c) => c.bbox)
        .filter((b): b is BBox => b !== null);
      const contentUnion = unionBBoxes(contentBBoxes);

      let absorbedBgStyle = "";
      let absorbedBgBBox: BBox | null = null;
      for (const bgLeaf of candidateBgLeafs) {
        if (
          contentUnion &&
          contentUnion.x >= bgLeaf.bbox.x - 6 &&
          contentUnion.y >= bgLeaf.bbox.y - 6 &&
          contentUnion.x + contentUnion.w <=
            bgLeaf.bbox.x + bgLeaf.bbox.w + 6 &&
          contentUnion.y + contentUnion.h <= bgLeaf.bbox.y + bgLeaf.bbox.h + 6
        ) {
          absorbedBgStyle = bgLeaf.node.style || "";
          absorbedBgBBox = bgLeaf.bbox;
        } else {
          contentItems.push({ node: bgLeaf.node, bbox: bgLeaf.bbox });
        }
      }

      const singleLeafId =
        isButtonGroup && rawLeafNodes.length === 1
          ? (rawLeafNodes[0] as { _figma?: { id?: string } })._figma?.id
          : undefined;
      const singleLeafBox = singleLeafId
        ? boxByLeafId.get(singleLeafId)
        : undefined;
      const enclosingBox = resolveGroupBox(group.id) || singleLeafBox || null;
      const outerBox =
        absorbedBgBBox ||
        (enclosingBox
          ? {
              x: enclosingBox.x,
              y: enclosingBox.y,
              w: enclosingBox.width,
              h: enclosingBox.height,
            }
          : null);

      const boxStyle = absorbedBgStyle || enclosingBox?.style || "";
      const padCss =
        outerBox && contentUnion ? computePadding(outerBox, contentUnion) : "";

      const tag = effectiveGroupTag;
      const dir = group.direction === "none" ? "column" : group.direction;

      let finalChildren: HtmlNode[];
      let effectiveGapBoxes = contentBBoxes;
      if (
        dir === "column" &&
        tag !== "button" &&
        tag !== "ul" &&
        contentItems.length >= 2
      ) {
        const banded = groupItemsIntoHorizontalBands(
          contentItems,
          "figma-band-row",
        );
        finalChildren = banded.children;
        if (banded.bandBoxes.length > 0) {
          effectiveGapBoxes = banded.bandBoxes;
        }
      } else {
        finalChildren = contentItems.map((c) => c.node);
      }

      const { gapCss, justifyCss, alignCss, gridColMinPx } = computeRowColGaps(
        effectiveGapBoxes,
        dir,
      );

      let layoutCss = "";
      if (tag === "button") {
        const hasBorder =
          /(?:^|;)\s*border(?:-top|-right|-bottom|-left)?\s*:/i.test(boxStyle);
        layoutCss = `display: inline-flex; align-items: center; justify-content: center; cursor: pointer; ${gapCss} ${
          padCss ? `padding: ${padCss};` : ""
        } ${!hasBorder ? "border: none;" : ""}`;
      } else if (dir === "wrap") {
        layoutCss = `display: grid; grid-template-columns: repeat(auto-fit, minmax(min(${gridColMinPx}px, 100%), 1fr)); ${gapCss} ${alignCss} width: 100%; box-sizing: border-box;`;
      } else if (dir === "row") {
        layoutCss = `display: flex; flex-direction: row; ${gapCss} ${justifyCss} ${alignCss} box-sizing: border-box;`;
      } else {
        layoutCss = `display: flex; flex-direction: column; ${gapCss} ${alignCss} box-sizing: border-box;`;
      }

      if (tag === "ul") {
        layoutCss += " list-style: none; margin: 0; padding: 0;";
      }

      if (tag !== "button" && !isSingleRoot && padCss) {
        layoutCss += ` padding: ${padCss};`;
      }

      let buttonDirectText = "";
      let buttonTextClass = "";
      let buttonTextStyle = "";

      if (tag === "button") {
        if (
          finalChildren.length === 1 &&
          (!Array.isArray(finalChildren[0].children) ||
            finalChildren[0].children.length === 0) &&
          Boolean((finalChildren[0].text || "").trim())
        ) {
          const cleanedLeaf = stripTextBgForButton(finalChildren[0]);
          buttonDirectText = cleanedLeaf.text || "";
          buttonTextClass = cleanedLeaf.class || "";
          buttonTextStyle = cleanedLeaf.style || "";
          finalChildren = [];
        } else {
          finalChildren = finalChildren.map(stripTextBgForButton);
        }
      }

      if (
        isSingleRoot &&
        (tag === "section" || tag === "header" || tag === "footer")
      ) {
        const innerContentWrap: HtmlNode = {
          tag: "div",
          text: "",
          class: `figma-${tag}-inner`,
          style: `width: 100%; ${layoutCss}`,
          attributes: {},
          children: finalChildren,
        };

        const containerNode = buildContainerFromTemplate(sectionContainerWidth, [
          innerContentWrap,
        ]);

        const rootPad = tag === "section" ? "" : "padding: 16px 0;";
        const rootStyle = mergeInlineStyleWithNested(
          `width: 100%; ${rootPad ? `${rootPad} ` : ""}box-sizing: border-box;`,
          sectionStyle || boxStyle,
        );

        return {
          nodes: [
            {
              tag,
              text: "",
              class: [sectionClass, `figma-composed-${tag}`]
                .filter(Boolean)
                .join(" "),
              style: rootStyle,
              attributes: {},
              children: [containerNode],
            },
          ],
          bbox: outerBox || contentUnion,
          isWrappedInRootTag: true,
        };
      }

      const semanticClass =
        tag === "button"
          ? "figma-btn"
          : tag === "ul"
            ? "figma-list"
            : tag === "li"
              ? "figma-item"
              : dir === "row"
                ? "figma-row"
                : dir === "wrap"
                  ? "figma-grid"
                  : "figma-col";

      const boxSemanticBlock = slugifySemanticBlock(enclosingBox?.name, "");
      const combinedStyle = mergeInlineStyleWithNested(
        mergeInlineStyleWithNested(layoutCss, boxStyle),
        buttonTextStyle,
      );

      return {
        nodes: [
          {
            tag,
            text: buttonDirectText,
            class: [
              enclosingBox?.className,
              boxSemanticBlock,
              buttonTextClass,
              semanticClass,
            ]
              .filter(Boolean)
              .join(" "),
            style: combinedStyle,
            attributes: tag === "button" ? { type: "button" } : {},
            children: finalChildren,
          },
        ],
        bbox: outerBox || contentUnion,
        isWrappedInRootTag: false,
      };
    };

    const isSingleRoot = rootGroups.length === 1;
    const rootResults = await Promise.all(
      rootGroups.map((rg) => buildGroupNodes(rg, isSingleRoot)),
    );

    rootResults.sort((a, b) => {
      if (!a.bbox || !b.bbox) return 0;
      const dy = a.bbox.y - b.bbox.y;
      return Math.abs(dy) > 10 ? dy : a.bbox.x - b.bbox.x;
    });

    let rawVisualRootNodes: HtmlNode[];

    if (isSingleRoot && rootResults[0]?.isWrappedInRootTag) {
      rawVisualRootNodes = rootResults[0].nodes;
    } else {
      const builtNodes = rootResults.flatMap((r) => r.nodes);
      const firstBuiltTag = (builtNodes[0]?.tag || "").toLowerCase();
      const firstGroupTag = rootGroups[0]?.tag;
      const resolvedRootTag: "section" | "header" | "footer" =
        firstGroupTag === "header" || firstGroupTag === "footer"
          ? firstGroupTag
          : firstBuiltTag === "header" || firstBuiltTag === "footer"
            ? (firstBuiltTag as "header" | "footer")
            : "section";

      const existingContainer =
        builtNodes.length === 1 &&
        (firstBuiltTag === "section" ||
          firstBuiltTag === "header" ||
          firstBuiltTag === "footer")
          ? findNodeByClass(builtNodes, "container")
          : null;

      if (existingContainer) {
        existingContainer.class = "container";
        existingContainer.style = buildContainerStyle(sectionContainerWidth);
        if (sectionStyle) {
          builtNodes[0].style = mergeInlineStyleWithNested(
            builtNodes[0].style,
            sectionStyle,
          );
        }
        rawVisualRootNodes = builtNodes;
      } else {
        const innerContentWrap: HtmlNode = {
          tag: "div",
          text: "",
          class: `figma-${resolvedRootTag}-inner`,
          style: "width: 100%; display: flex; flex-direction: column; gap: 24px;",
          attributes: {},
          children: builtNodes,
        };
        const containerNode = buildContainerFromTemplate(sectionContainerWidth, [
          innerContentWrap,
        ]);
        const rootPad =
          resolvedRootTag === "section" ? "" : "padding: 16px 0;";
        const rootStyle = mergeInlineStyleWithNested(
          `width: 100%; ${rootPad ? `${rootPad} ` : ""}box-sizing: border-box;`,
          sectionStyle,
        );

        rawVisualRootNodes = [
          {
            tag: resolvedRootTag,
            text: "",
            class: [sectionClass, `figma-composed-${resolvedRootTag}`]
              .filter(Boolean)
              .join(" "),
            style: rootStyle,
            attributes: {},
            children: [containerNode],
          },
        ];
      }
    }

    const firstRootTag = (
      rawVisualRootNodes[0]?.tag || "section"
    ).toLowerCase();
    const fallbackRootBlock =
      firstRootTag === "header" || firstRootTag === "footer"
        ? firstRootTag
        : "section";
    const rootBlockName = slugifySemanticBlock(
      sectionClass || sectionName,
      fallbackRootBlock,
    );

    const visualRootNodes = annotateSemanticBemTree(
      rawVisualRootNodes,
      rootBlockName,
    );
    const combined = [...visualRootNodes, ...hoistedScripts];
    const scoped = applySectionScopeModifiers(combined, makeShortUid());

    return {
      success: true,
      nodes: scoped,
      stats: {
        customGroupsCount,
        hydratedLibraries: Array.from(new Set(hydratedLibraries)),
        totalOutputNodes: scoped.length,
      },
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Ошибка объединения Stage 1 + Stage 2",
    };
  }
}