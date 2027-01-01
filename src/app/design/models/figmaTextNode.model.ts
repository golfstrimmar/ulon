import type { HtmlNode } from "@/types/HtmlNode";
import { generateNodeKey } from "@/store/htmlTree";
import { getFontBaseClassName } from "../utils/figmaCssUtils";
import {
  extractCssBoxFromSvgString,
  extractSvgsFromJson,
  type FigmaSvgItem,
} from "./figmaSvgNode.model";

export interface FigmaBoundsMeta {
  id?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  pageX?: number;
  pageY?: number;
  sectionId?: string;
  sectionWidth?: number;
  sectionHeight?: number;
}

export interface FigmaNodeMeta extends FigmaBoundsMeta {
  name?: string;
  preview?: string;
}

export interface FigmaHtmlNode extends HtmlNode {
  _figma?: FigmaNodeMeta;
  _isNew?: boolean;
  children: FigmaHtmlNode[] | string;
}

export interface FigmaRgbaColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface FigmaShadowItem {
  type?: string;
  x?: number;
  y?: number;
  offsetX?: number;
  offsetY?: number;
  offset?: { x?: number; y?: number };
  blur?: number;
  blurRadius?: number;
  radius?: number;
  spread?: number;
  spreadRadius?: number;
  color?: string | FigmaRgbaColor;
  opacity?: number;
  inset?: boolean;
  visible?: boolean;
}

export interface FigmaStrokeItem {
  type?: string;
  visible?: boolean;
  color?: string | FigmaRgbaColor;
  opacity?: number;
}

export interface FigmaStyleBase extends FigmaBoundsMeta {
  id: string;
  tag: string;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number | string;
  letterSpacing?: string | number;
  textAlign?: string;
  color?: string;
  backgroundColor?: string | null;
  border?: string;
  borderBottom?: string;
  borderLeft?: string;
  borderWidth?: number | string;
  borderStyle?: string;
  borderColor?: string | FigmaRgbaColor;
  borderRadius?: number | string | number[];
  cornerRadius?: number;
  rectangleCornerRadii?: number[];
  topLeftRadius?: number;
  topRightRadius?: number;
  bottomRightRadius?: number;
  bottomLeftRadius?: number;
  strokes?: FigmaStrokeItem[];
  strokeWeight?: number;
  dashPattern?: number[];
  boxShadow?: string;
  shadow?: string;
  shadows?: FigmaShadowItem[];
  effects?: FigmaShadowItem[];
  className?: string;
  section?: string;
}

export interface FigmaTextItem extends FigmaStyleBase {
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number | string;
  letterSpacing: string | number;
  textAlign: string;
  color: string;
  className: string;
}

export interface FigmaStructureItem extends FigmaStyleBase {
  name?: string;
  padding?: string;
  preview?: string;
  children?: FigmaStructureItem[];
}

export type ColorVariableMap = Map<string, string>;

const PRESERVED_NON_HEADING_TAGS = new Set([
  "a",
  "button",
  "label",
  "input",
  "textarea",
  "select",
  "option",
  "img",
  "svg",
  "i",
  "ul",
  "ol",
  "li",
  "nav",
  "section",
  "header",
  "footer",
  "main",
  "article",
  "aside",
  "form",
]);

export function isTransparentColor(val?: string | null): boolean {
  if (!val) return true;
  const norm = val.trim().toLowerCase();
  if (!norm || norm === "transparent" || norm === "none") return true;
  if (/^#[0-9a-f]{6}00$/i.test(norm) || /^#[0-9a-f]{3}0$/i.test(norm)) {
    return true;
  }
  const rgbaMatch = norm.match(
    /^rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)$/,
  );
  if (rgbaMatch && parseFloat(rgbaMatch[1]) <= 0) {
    return true;
  }
  return false;
}

function parseFontWeightValue(raw?: number | string): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw !== "string") return undefined;

  const normalized = raw.trim().toLowerCase();
  if (!normalized) return undefined;
  if (/^\d+$/.test(normalized)) {
    return Number(normalized);
  }
  if (normalized === "medium") return 500;
  if (
    normalized === "semibold" ||
    normalized === "semi-bold" ||
    normalized === "demibold"
  ) {
    return 600;
  }
  if (normalized === "bold") return 700;
  if (
    normalized === "extrabold" ||
    normalized === "extra-bold" ||
    normalized === "ultrabold"
  ) {
    return 800;
  }
  if (normalized === "black" || normalized === "heavy") return 900;
  if (normalized === "normal" || normalized === "regular") return 400;
  if (normalized === "light") return 300;
  return undefined;
}

function parseFontSizeValue(raw?: number | string): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw !== "string") return undefined;
  const match = raw.trim().match(/^(\d+(?:\.\d+)?)\s*(?:px)?$/i);
  return match ? Number(match[1]) : undefined;
}

export function parseFontMetricsFromClassName(className?: string): {
  weight?: number;
  size?: number;
} {
  if (!className || !className.trim()) return {};

  let weight: number | undefined;
  let size: number | undefined;

  const classes = className.trim().split(/\s+/);

  for (const cls of classes) {
    const weightFirstMatch = cls.match(
      /(?:^|[-_])([1-9]00)[-_](\d{1,3})(?:px)?(?:$|[-_])/i,
    );
    if (weightFirstMatch) {
      weight = Number(weightFirstMatch[1]);
      const parsedSize = Number(weightFirstMatch[2]);
      if (parsedSize >= 8 && parsedSize <= 160) {
        size = parsedSize;
      }
      continue;
    }

    const sizeFirstMatch = cls.match(
      /(?:^|[-_])(\d{1,3})(?:px)?[-_]([1-9]00)(?:$|[-_])/i,
    );
    if (sizeFirstMatch) {
      const parsedSize = Number(sizeFirstMatch[1]);
      weight = Number(sizeFirstMatch[2]);
      if (parsedSize >= 8 && parsedSize <= 160) {
        size = parsedSize;
      }
      continue;
    }

    const tokens = cls.toLowerCase().split(/[-_]+/).filter(Boolean);
    for (const token of tokens) {
      if (weight === undefined) {
        if (/^[1-9]00$/.test(token)) {
          weight = Number(token);
          continue;
        }
        if (token === "extrabold" || token === "ultrabold") {
          weight = 800;
          continue;
        }
        if (token === "semibold" || token === "demibold") {
          weight = 600;
          continue;
        }
        if (token === "bold") {
          weight = 700;
          continue;
        }
        if (token === "medium") {
          weight = 500;
          continue;
        }
        if (token === "black" || token === "heavy") {
          weight = 900;
          continue;
        }
      }

      if (size === undefined) {
        const sizeMatch = token.match(/^(\d{1,3})(?:px)?$/);
        if (sizeMatch) {
          const n = Number(sizeMatch[1]);
          if (n >= 10 && n <= 96 && n % 100 !== 0) {
            size = n;
          }
        }
      }
    }
  }

  return { weight, size };
}

export function resolveHeadingTagByFontSize(fontSize?: number): string {
  const size = fontSize ?? 16;
  if (size >= 32) return "h2";
  if (size >= 24) return "h3";
  if (size >= 20) return "h4";
  if (size >= 17) return "h5";
  return "h6";
}

export function resolveSemanticTextTag(params: {
  rawTag?: string;
  fontWeight?: number | string;
  fontSize?: number | string;
  className?: string;
  hasChildren?: boolean;
  text?: string;
  color?: string;
  backgroundColor?: string | null;
  sectionBgColor?: string;
  hasBorder?: boolean;
  hasShadow?: boolean;
  hasPadding?: boolean;
}): string {
  const rawTag = (params.rawTag || "").trim().toLowerCase();

  if (/^h[1-6]$/.test(rawTag)) {
    return rawTag;
  }

  if (PRESERVED_NON_HEADING_TAGS.has(rawTag)) {
    return rawTag;
  }

  if (params.hasChildren && rawTag !== "p" && rawTag !== "span") {
    return rawTag || "div";
  }

  const trimmedText = (params.text || "").trim();
  const bgNorm = (params.backgroundColor || "").trim().toLowerCase();
  const colorNorm = (params.color || "").trim().toLowerCase();
  const secBgNorm = (params.sectionBgColor || "").trim().toLowerCase();
  const hasDistinctButtonBg =
    !isTransparentColor(bgNorm) &&
    (!secBgNorm || bgNorm !== secBgNorm) &&
    (!colorNorm || bgNorm !== colorNorm);
  const hasButtonBoxBoundary = Boolean(
    hasDistinctButtonBg ||
      params.hasBorder ||
      (params.hasShadow && (params.hasPadding || hasDistinctButtonBg)),
  );

  if (
    !params.hasChildren &&
    trimmedText.length > 0 &&
    trimmedText.length <= 48 &&
    hasButtonBoxBoundary &&
    (rawTag === "" || rawTag === "p" || rawTag === "span")
  ) {
    return "button";
  }

  const fromClass = parseFontMetricsFromClassName(params.className);
  const effectiveWeight =
    parseFontWeightValue(params.fontWeight) ?? fromClass.weight;
  const effectiveSize = parseFontSizeValue(params.fontSize) ?? fromClass.size;

  const canPromoteToHeading =
    !params.hasChildren &&
    (rawTag === "" || rawTag === "p" || rawTag === "span");

  if (
    canPromoteToHeading &&
    effectiveWeight !== undefined &&
    effectiveWeight >= 500
  ) {
    return resolveHeadingTagByFontSize(effectiveSize);
  }

  return rawTag || (params.hasChildren ? "div" : "p");
}

export function buildColorMap(variables: string[]): ColorVariableMap {
  const map = new Map<string, string>();
  variables.forEach((entry) => {
    const match = entry.match(
      /^(\$[a-zA-Z0-9_-]+|--[a-zA-Z0-9_-]+)\s*:\s*(#[a-zA-Z0-9]+)\s*;?$/,
    );
    if (match) {
      const [, rawName, hex] = match;
      const varName = rawName.trim();
      const cssValue = varName.startsWith("--") ? `var(${varName})` : varName;
      map.set(hex.trim().toLowerCase(), cssValue);
    }
  });
  return map;
}

export function resolveColorWithMap(
  rawColor: string,
  colorMap: ColorVariableMap,
): string {
  const hex = rawColor.trim().toLowerCase();
  return colorMap.get(hex) ?? rawColor;
}

function normalizeAnyColor(
  raw: string | FigmaRgbaColor | undefined,
  extraOpacity?: number,
  colorMap?: ColorVariableMap,
): string | null {
  if (!raw) return null;
  if (typeof raw === "object") {
    const r = Math.round(Math.max(0, Math.min(1, raw.r ?? 0)) * 255);
    const g = Math.round(Math.max(0, Math.min(1, raw.g ?? 0)) * 255);
    const b = Math.round(Math.max(0, Math.min(1, raw.b ?? 0)) * 255);
    const a =
      Math.round(
        Math.max(0, Math.min(1, (raw.a ?? 1) * (extraOpacity ?? 1))) * 100,
      ) / 100;
    if (a >= 1) {
      const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
      return colorMap ? resolveColorWithMap(hex, colorMap) : hex;
    }
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  const str = String(raw).trim();
  if (!str || str.toLowerCase() === "none") return null;
  if (extraOpacity !== undefined && extraOpacity < 1) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str);
    if (m) {
      const h =
        m[1].length === 3
          ? m[1]
              .split("")
              .map((c) => c + c)
              .join("")
          : m[1];
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${Math.round(extraOpacity * 100) / 100})`;
    }
  }
  return colorMap
    ? str.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) =>
        resolveColorWithMap(hex, colorMap),
      )
    : str;
}

function getVisualCoord(
  item: FigmaStructureItem,
  axis: "x" | "y",
): number | null {
  const pageVal = axis === "y" ? item.pageY : item.pageX;
  if (typeof pageVal === "number" && Number.isFinite(pageVal)) return pageVal;
  const localVal = axis === "y" ? item.y : item.x;
  if (typeof localVal === "number" && Number.isFinite(localVal)) return localVal;
  return null;
}

function sortStructureByVisualPosition(
  items: FigmaStructureItem[],
): FigmaStructureItem[] {
  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const ay = getVisualCoord(a.item, "y");
      const by = getVisualCoord(b.item, "y");
      if (ay !== null && by !== null && Math.abs(ay - by) > 10) {
        return ay - by;
      }

      const ax = getVisualCoord(a.item, "x");
      const bx = getVisualCoord(b.item, "x");
      if (ax !== null && bx !== null && Math.abs(ax - bx) > 10) {
        return ax - bx;
      }

      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

function formatLineHeight(lh: number | string): string {
  if (typeof lh === "number") return `${lh}px`;
  const trimmed = String(lh).trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return `${trimmed}px`;
  return trimmed;
}

export function createHtmlNodeFromText(
  item: FigmaTextItem,
  colorMap: ColorVariableMap,
): FigmaHtmlNode {
  return createHtmlNodeFromStructureItem(item, colorMap);
}

export function formatBorderFromMeta(
  item: {
    border?: string;
    borderWidth?: number | string;
    borderStyle?: string;
    borderColor?: string | FigmaRgbaColor;
    strokes?: FigmaStrokeItem[];
    strokeWeight?: number;
    dashPattern?: number[];
  },
  colorMap?: ColorVariableMap,
): string | null {
  if (typeof item.border === "string" && item.border.trim()) {
    const raw = item.border.trim();
    if (raw.toLowerCase() === "none" || raw === "0" || raw === "0px") {
      return null;
    }
    return colorMap
      ? raw.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) =>
          resolveColorWithMap(hex, colorMap),
        )
      : raw;
  }

  const visibleStroke = Array.isArray(item.strokes)
    ? item.strokes.find((s) => s && s.visible !== false && s.color)
    : undefined;

  const rawWidth = item.borderWidth ?? item.strokeWeight;
  const numericWidth =
    typeof rawWidth === "number"
      ? rawWidth
      : typeof rawWidth === "string"
        ? parseFloat(rawWidth)
        : undefined;

  if (
    numericWidth !== undefined &&
    (!Number.isFinite(numericWidth) || numericWidth <= 0)
  ) {
    return null;
  }

  if (
    numericWidth !== undefined ||
    item.borderColor !== undefined ||
    visibleStroke !== undefined
  ) {
    const w =
      numericWidth !== undefined && Number.isFinite(numericWidth)
        ? `${Math.max(1, Math.round(numericWidth))}px`
        : "1px";

    const style =
      item.borderStyle?.trim() ||
      (Array.isArray(item.dashPattern) && item.dashPattern.length > 0
        ? "dashed"
        : "solid");

    if (style.toLowerCase() === "none") return null;

    const color =
      normalizeAnyColor(item.borderColor, undefined, colorMap) ??
      (visibleStroke
        ? normalizeAnyColor(
            visibleStroke.color,
            visibleStroke.opacity,
            colorMap,
          )
        : null) ??
      "#000000";

    return `${w} ${style} ${color}`;
  }

  return null;
}

export function formatBorderRadiusFromMeta(
  raw?: number | string | number[],
  item?: {
    cornerRadius?: number;
    rectangleCornerRadii?: number[];
    topLeftRadius?: number;
    topRightRadius?: number;
    bottomRightRadius?: number;
    bottomLeftRadius?: number;
  },
): string | null {
  const source = raw ?? item?.cornerRadius ?? item?.rectangleCornerRadii;

  if (Array.isArray(source) && source.length === 4) {
    const [tl, tr, br, bl] = source.map((n) =>
      Math.max(0, Math.round(Number(n) || 0)),
    );
    if (tl === 0 && tr === 0 && br === 0 && bl === 0) return null;
    if (tl === tr && tr === br && br === bl) return `${tl}px`;
    return `${tl}px ${tr}px ${br}px ${bl}px`;
  }

  if (
    source === undefined &&
    item &&
    (item.topLeftRadius !== undefined ||
      item.topRightRadius !== undefined ||
      item.bottomRightRadius !== undefined ||
      item.bottomLeftRadius !== undefined)
  ) {
    const tl = Math.max(0, Math.round(item.topLeftRadius || 0));
    const tr = Math.max(0, Math.round(item.topRightRadius || 0));
    const br = Math.max(0, Math.round(item.bottomRightRadius || 0));
    const bl = Math.max(0, Math.round(item.bottomLeftRadius || 0));
    if (tl === 0 && tr === 0 && br === 0 && bl === 0) return null;
    if (tl === tr && tr === br && br === bl) return `${tl}px`;
    return `${tl}px ${tr}px ${br}px ${bl}px`;
  }

  if (source === undefined || source === null || source === "") return null;
  if (typeof source === "number") {
    return source > 0 ? `${Math.round(source)}px` : null;
  }

  const trimmed = String(source).trim();
  if (!trimmed || trimmed === "0" || trimmed === "0px") return null;
  if (/^\d+(?:\.\d+)?$/.test(trimmed))
    return `${Math.round(Number(trimmed))}px`;
  if (/^(?:\d+(?:\.\d+)?\s+){1,3}\d+(?:\.\d+)?$/.test(trimmed)) {
    return trimmed
      .split(/\s+/)
      .map((n) => `${Math.round(Number(n))}px`)
      .join(" ");
  }
  return trimmed;
}

export function formatBoxShadowFromMeta(
  item: {
    boxShadow?: string;
    shadow?: string;
    shadows?: FigmaShadowItem[];
    effects?: FigmaShadowItem[];
  },
  colorMap?: ColorVariableMap,
): string | null {
  const rawDirect =
    typeof item.boxShadow === "string"
      ? item.boxShadow
      : typeof item.shadow === "string"
        ? item.shadow
        : "";
  const direct = rawDirect.trim();
  if (direct && direct !== "none") {
    return colorMap
      ? direct.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) =>
          resolveColorWithMap(hex, colorMap),
        )
      : direct;
  }

  const list =
    Array.isArray(item.shadows) && item.shadows.length > 0
      ? item.shadows
      : Array.isArray(item.effects)
        ? item.effects
        : [];

  const parts: string[] = [];
  for (const s of list) {
    if (!s || s.visible === false) continue;
    const type = (s.type || "").replace(/-/g, "_").toUpperCase();
    if (type && type !== "DROP_SHADOW" && type !== "INNER_SHADOW") continue;

    const x = Math.round(s.offset?.x ?? s.offsetX ?? s.x ?? 0);
    const y = Math.round(s.offset?.y ?? s.offsetY ?? s.y ?? 0);
    const blur = Math.max(
      0,
      Math.round(s.blur ?? s.blurRadius ?? s.radius ?? 0),
    );
    const spread = Math.round(s.spread ?? s.spreadRadius ?? 0);
    const color =
      normalizeAnyColor(s.color, s.opacity, colorMap) || "rgba(0, 0, 0, 0.25)";
    const inset = s.inset || type === "INNER_SHADOW" ? "inset " : "";

    parts.push(
      spread !== 0
        ? `${inset}${x}px ${y}px ${blur}px ${spread}px ${color}`
        : `${inset}${x}px ${y}px ${blur}px ${color}`,
    );
  }

  return parts.length > 0 ? parts.join(", ") : null;
}

export function createHtmlNodeFromStructureItem(
  item: FigmaStructureItem,
  colorMap: ColorVariableMap,
  sectionBgColor?: string,
): FigmaHtmlNode {
  const styles: string[] = [];
  const hasChildren = Array.isArray(item.children) && item.children.length > 0;
  const rawBg =
    item.backgroundColor ??
    (item as { fill?: string }).fill ??
    (item as { background?: string }).background ??
    undefined;
  const cleanBg = !isTransparentColor(rawBg) ? rawBg!.trim() : undefined;

  const cleanSectionBgProp = !isTransparentColor(sectionBgColor)
    ? sectionBgColor!.trim().toLowerCase()
    : undefined;
  const effectiveSectionBg =
    cleanSectionBgProp ??
    (hasChildren && cleanBg ? cleanBg.toLowerCase() : undefined);

  if (item.fontFamily) {
    styles.push(`font-family: '${item.fontFamily}', sans-serif`);
  }
  if (item.fontSize !== undefined) {
    styles.push(`font-size: ${item.fontSize}px`);
  }
  if (item.fontWeight !== undefined) {
    styles.push(`font-weight: ${item.fontWeight}`);
  }
  if (item.lineHeight !== undefined) {
    styles.push(`line-height: ${formatLineHeight(item.lineHeight)}`);
  }
  if (item.letterSpacing !== undefined) {
    styles.push(`letter-spacing: ${item.letterSpacing}`);
  }
  if (item.textAlign) {
    styles.push(`text-align: ${item.textAlign}`);
  }
  if (item.color) {
    styles.push(`color: ${resolveColorWithMap(item.color, colorMap)}`);
  }
  const isLeafText = !hasChildren && Boolean((item.text || "").trim());
  const skipRedundantSectionBg =
    isLeafText &&
    effectiveSectionBg &&
    cleanBg &&
    cleanBg.toLowerCase() === effectiveSectionBg;
  if (cleanBg && !skipRedundantSectionBg) {
    styles.push(`background-color: ${resolveColorWithMap(cleanBg, colorMap)}`);
  }

  const borderVal = formatBorderFromMeta(item, colorMap);
  if (borderVal) {
    styles.push(`border: ${borderVal}`);
  } else if (item.borderBottom) {
    styles.push(
      `border-bottom: ${
        colorMap
          ? item.borderBottom.replace(/#[0-9a-fA-F]{3,8}\b/g, (h) =>
              resolveColorWithMap(h, colorMap),
            )
          : item.borderBottom
      }`,
    );
  } else if (item.borderLeft) {
    styles.push(
      `border-left: ${
        colorMap
          ? item.borderLeft.replace(/#[0-9a-fA-F]{3,8}\b/g, (h) =>
              resolveColorWithMap(h, colorMap),
            )
          : item.borderLeft
      }`,
    );
  }

  const radiusVal = formatBorderRadiusFromMeta(item.borderRadius, item);
  if (radiusVal) {
    styles.push(`border-radius: ${radiusVal}`);
  }
  const shadowVal = formatBoxShadowFromMeta(item, colorMap);
  if (shadowVal) {
    styles.push(`box-shadow: ${shadowVal}`);
  }
  if (item.padding) {
    styles.push(`padding: ${item.padding}`);
  }

  const resolvedTag = resolveSemanticTextTag({
    rawTag: item.tag,
    fontWeight: item.fontWeight,
    fontSize: item.fontSize,
    className: item.className,
    hasChildren,
    text: item.text,
    color: item.color,
    backgroundColor: cleanBg,
    sectionBgColor: effectiveSectionBg,
    hasBorder: Boolean(borderVal),
    hasShadow: Boolean(shadowVal),
    hasPadding: Boolean(item.padding),
  });

  if (
    resolvedTag === "button" ||
    (item.tag || "").toLowerCase() === "button"
  ) {
    styles.push(
      "display: inline-flex; align-items: center; justify-content: center; cursor: pointer",
    );
    if (!borderVal && !item.borderBottom && !item.borderLeft) {
      styles.push("border: none");
    }
  }

  const inlineStyles = styles.length > 0 ? styles.join("; ") + ";" : "";

  const children: FigmaHtmlNode[] = Array.isArray(item.children)
    ? sortStructureByVisualPosition(item.children).map((child) =>
        createHtmlNodeFromStructureItem(child, colorMap, effectiveSectionBg),
      )
    : [];

  const figmaMeta: FigmaNodeMeta = {};
  if (item.id) figmaMeta.id = item.id;
  if (item.name) figmaMeta.name = item.name;
  if (item.preview) figmaMeta.preview = item.preview;
  if (typeof item.x === "number" && Number.isFinite(item.x))
    figmaMeta.x = item.x;
  if (typeof item.y === "number" && Number.isFinite(item.y))
    figmaMeta.y = item.y;
  if (typeof item.width === "number" && Number.isFinite(item.width))
    figmaMeta.width = item.width;
  if (typeof item.height === "number" && Number.isFinite(item.height))
    figmaMeta.height = item.height;
  if (typeof item.pageX === "number" && Number.isFinite(item.pageX))
    figmaMeta.pageX = item.pageX;
  if (typeof item.pageY === "number" && Number.isFinite(item.pageY))
    figmaMeta.pageY = item.pageY;
  if (item.sectionId) figmaMeta.sectionId = item.sectionId;
  if (
    typeof item.sectionWidth === "number" &&
    Number.isFinite(item.sectionWidth)
  ) {
    figmaMeta.sectionWidth = item.sectionWidth;
  }
  if (
    typeof item.sectionHeight === "number" &&
    Number.isFinite(item.sectionHeight)
  ) {
    figmaMeta.sectionHeight = item.sectionHeight;
  }

  const rawClass = (item.className || "").trim();
  const isTextSlugClass =
    rawClass.includes("--") ||
    (/\d/.test(rawClass) &&
      rawClass.includes("-") &&
      !rawClass.startsWith("font-"));
  const cleanRawClass = isTextSlugClass ? "" : rawClass;
  const resolvedClass = cleanRawClass
    ? cleanRawClass
    : item.fontSize !== undefined || item.fontWeight !== undefined
      ? getFontBaseClassName({
          fontSize: item.fontSize,
          fontWeight: item.fontWeight,
        })
      : "";

  const node: FigmaHtmlNode = {
    tag: resolvedTag,
    text: item.text || "",
    class: resolvedClass,
    style: inlineStyles,
    attributes: {},
    _key: generateNodeKey(),
    _isNew: true,
    children,
  };

  if (Object.keys(figmaMeta).length > 0) {
    node._figma = figmaMeta;
  }

  return node;
}

interface RawBoxCandidate {
  id: string;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  pageX?: number;
  pageY?: number;
  sectionId?: string;
  backgroundColor?: string;
  border?: string;
  borderBottom?: string;
  borderLeft?: string;
  borderRadius?: string;
  boxShadow?: string;
}

function isSameRect(
  a: { x?: number; y?: number; width?: number; height?: number },
  b: { x: number; y: number; width: number; height: number },
  tol = 4,
): boolean {
  if (
    a.x === undefined ||
    a.y === undefined ||
    a.width === undefined ||
    a.height === undefined
  ) {
    return false;
  }
  return (
    Math.abs(a.x - b.x) <= tol &&
    Math.abs(a.y - b.y) <= tol &&
    Math.abs(a.width - b.width) <= tol * 2 &&
    Math.abs(a.height - b.height) <= tol * 2
  );
}

function applyBoxCssToStructureItem(
  target: FigmaStructureItem,
  box: RawBoxCandidate,
  overwrite: boolean,
) {
  if (
    box.backgroundColor &&
    !isTransparentColor(box.backgroundColor) &&
    (overwrite || isTransparentColor(target.backgroundColor))
  ) {
    target.backgroundColor = box.backgroundColor;
  }
  if (box.border && (overwrite || !target.border)) {
    target.border = box.border;
  }
  if (box.borderBottom && (overwrite || !target.borderBottom)) {
    target.borderBottom = box.borderBottom;
  }
  if (box.borderLeft && (overwrite || !target.borderLeft)) {
    target.borderLeft = box.borderLeft;
  }
  if (box.borderRadius && (overwrite || !target.borderRadius)) {
    target.borderRadius = box.borderRadius;
  }
  if (box.boxShadow && (overwrite || !target.boxShadow)) {
    target.boxShadow = box.boxShadow;
  }
}

function cloneStructureItems(
  items: FigmaStructureItem[],
): FigmaStructureItem[] {
  return items.map((item) => ({
    ...item,
    children: Array.isArray(item.children)
      ? cloneStructureItems(item.children)
      : item.children,
  }));
}

function parseInputJson(input: string | unknown): unknown | null {
  if (typeof input === "string") {
    if (!input.trim()) return null;
    try {
      return JSON.parse(input);
    } catch {
      return null;
    }
  }
  return input ?? null;
}

function extractRawImagesBounds(parsed: unknown): Array<{
  x: number;
  y: number;
  width: number;
  height: number;
  sectionId?: string;
}> {
  if (!parsed) return [];
  const list: unknown[] = Array.isArray(parsed)
    ? parsed.flatMap((s) =>
        s &&
        typeof s === "object" &&
        Array.isArray((s as { images?: unknown }).images)
          ? (s as { images: unknown[] }).images
          : [],
      )
    : typeof parsed === "object" &&
        Array.isArray((parsed as { images?: unknown }).images)
      ? (parsed as { images: unknown[] }).images
      : [];

  const bounds: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
    sectionId?: string;
  }> = [];

  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const img = raw as Partial<FigmaBoundsMeta>;
    if (
      typeof img.x === "number" &&
      typeof img.y === "number" &&
      typeof img.width === "number" &&
      typeof img.height === "number"
    ) {
      bounds.push({
        x: img.x,
        y: img.y,
        width: img.width,
        height: img.height,
        sectionId: img.sectionId,
      });
    }
  }
  return bounds;
}

function extractShapesCandidates(parsed: unknown): RawBoxCandidate[] {
  if (!parsed) return [];
  const rawShapes: unknown[] = Array.isArray(parsed)
    ? parsed.flatMap((s) =>
        s &&
        typeof s === "object" &&
        Array.isArray((s as { shapes?: unknown }).shapes)
          ? (s as { shapes: unknown[] }).shapes
          : [],
      )
    : typeof parsed === "object" &&
        Array.isArray((parsed as { shapes?: unknown }).shapes)
      ? (parsed as { shapes: unknown[] }).shapes
      : [];

  const result: RawBoxCandidate[] = [];
  for (const raw of rawShapes) {
    if (!raw || typeof raw !== "object") continue;
    const sh = raw as FigmaStructureItem & {
      fill?: string;
      background?: string;
    };
    const border = formatBorderFromMeta(sh) || undefined;
    const borderRadius =
      formatBorderRadiusFromMeta(sh.borderRadius, sh) || undefined;
    const boxShadow = formatBoxShadowFromMeta(sh) || undefined;
    const rawBg =
      typeof sh.backgroundColor === "string"
        ? sh.backgroundColor
        : typeof sh.fill === "string"
          ? sh.fill
          : typeof sh.background === "string"
            ? sh.background
            : undefined;
    const bg = !isTransparentColor(rawBg) ? rawBg!.trim() : undefined;
    if (!bg && !border && !boxShadow) continue;
    if (
      typeof sh.x !== "number" ||
      typeof sh.y !== "number" ||
      typeof sh.width !== "number" ||
      typeof sh.height !== "number"
    ) {
      continue;
    }
    result.push({
      id: sh.id || `shape_${result.length}`,
      name: sh.name,
      x: sh.x,
      y: sh.y,
      width: sh.width,
      height: sh.height,
      pageX: sh.pageX,
      pageY: sh.pageY,
      sectionId: sh.sectionId,
      backgroundColor: bg,
      border,
      borderRadius,
      boxShadow,
    });
  }
  return result;
}

export function enrichStructureWithSvgAndShapes(
  structureItems: FigmaStructureItem[],
  jsonInput: string | unknown,
): FigmaStructureItem[] {
  const parsed = parseInputJson(jsonInput);
  if (!parsed || structureItems.length === 0) return structureItems;

  const cloned = cloneStructureItems(structureItems);
  const svgItems: FigmaSvgItem[] = extractSvgsFromJson(parsed);
  const shapeCandidates = extractShapesCandidates(parsed);
  const imageBounds = extractRawImagesBounds(parsed);

  const candidates: RawBoxCandidate[] = [...shapeCandidates];
  for (const svg of svgItems) {
    if (
      typeof svg.x !== "number" ||
      typeof svg.y !== "number" ||
      typeof svg.width !== "number" ||
      typeof svg.height !== "number"
    ) {
      continue;
    }
    const extracted = extractCssBoxFromSvgString(svg.content);
    if (!extracted) continue;

    const cleanBg =
      extracted.backgroundColor &&
      !isTransparentColor(extracted.backgroundColor)
        ? extracted.backgroundColor
        : undefined;

    candidates.push({
      id: svg.id,
      name: svg.name,
      x: svg.x,
      y: svg.y,
      width: svg.width,
      height: svg.height,
      pageX: svg.pageX,
      pageY: svg.pageY,
      sectionId: svg.sectionId,
      backgroundColor: cleanBg,
      border: extracted.border,
      borderBottom: extracted.borderBottom,
      borderLeft: extracted.borderLeft,
      borderRadius: extracted.borderRadius,
      boxShadow: extracted.boxShadow,
    });
  }

  if (candidates.length === 0) return cloned;

  const flatNodes: Array<{
    item: FigmaStructureItem;
    rootId: string;
    isContainer: boolean;
  }> = [];

  function walkStruct(items: FigmaStructureItem[], rootId?: string) {
    for (const it of items) {
      const rId = rootId || it.id;
      const tag = (it.tag || "").toLowerCase();
      const isContainer =
        tag === "div" ||
        tag === "section" ||
        (Array.isArray(it.children) && it.children.length > 0);
      flatNodes.push({ item: it, rootId: rId, isContainer });
      if (Array.isArray(it.children) && it.children.length > 0) {
        walkStruct(it.children, rId);
      }
    }
  }
  walkStruct(cloned);

  const consumedIds = new Set<string>();

  for (const box of candidates) {
    const exactMatches = flatNodes
      .filter(({ item, rootId, isContainer }) => {
        if (!isContainer) return false;
        if (
          box.sectionId &&
          rootId !== box.sectionId &&
          item.id !== box.sectionId
        ) {
          return false;
        }
        return isSameRect(item, box, 4);
      })
      .sort(
        (a, b) =>
          Math.abs(
            box.width * box.height -
              (a.item.width ?? 0) * (a.item.height ?? 0),
          ) -
          Math.abs(
            box.width * box.height -
              (b.item.width ?? 0) * (b.item.height ?? 0),
          ),
      );

    if (exactMatches[0]) {
      applyBoxCssToStructureItem(exactMatches[0].item, box, true);
      consumedIds.add(box.id);
    }
  }

  for (const box of candidates) {
    if (consumedIds.has(box.id)) continue;

    const nearMatches = flatNodes
      .filter(({ item, rootId, isContainer }) => {
        if (!isContainer) return false;
        if (
          !box.sectionId ||
          (rootId !== box.sectionId && item.id !== box.sectionId)
        ) {
          return false;
        }
        if (
          item.x === undefined ||
          item.y === undefined ||
          item.width === undefined ||
          item.height === undefined
        ) {
          return false;
        }
        return (
          Math.abs(box.x - item.x) <= 4 &&
          Math.abs(box.y - item.y) <= 4 &&
          box.width >= item.width * 0.88 &&
          box.width <= item.width * 1.12 &&
          box.height >= item.height * 0.88 &&
          box.height <= item.height * 1.12
        );
      })
      .sort(
        (a, b) =>
          Math.abs(
            box.width * box.height -
              (a.item.width ?? 0) * (a.item.height ?? 0),
          ) -
          Math.abs(
            box.width * box.height -
              (b.item.width ?? 0) * (b.item.height ?? 0),
          ),
      );

    if (nearMatches[0]) {
      applyBoxCssToStructureItem(nearMatches[0].item, box, false);
      consumedIds.add(box.id);
    }
  }

  for (const box of candidates) {
    if (consumedIds.has(box.id)) continue;
    const matchesImg = imageBounds.some(
      (img) =>
        (!box.sectionId || !img.sectionId || box.sectionId === img.sectionId) &&
        isSameRect(img, box, 4),
    );
    if (matchesImg) {
      consumedIds.add(box.id);
    }
  }

  for (const box of candidates) {
    if (consumedIds.has(box.id)) continue;

    const divNode: FigmaStructureItem = {
      id: box.id,
      name: box.name || "box",
      tag: "div",
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      pageX: box.pageX,
      pageY: box.pageY,
      sectionId: box.sectionId,
      backgroundColor: box.backgroundColor,
      border: box.border,
      borderBottom: box.borderBottom,
      borderLeft: box.borderLeft,
      borderRadius: box.borderRadius,
      boxShadow: box.boxShadow,
      children: [],
    };

    const parentSection = box.sectionId
      ? cloned.find((s) => s.id === box.sectionId)
      : undefined;

    if (parentSection) {
      parentSection.children = parentSection.children || [];
      parentSection.children.unshift(divNode);
    } else {
      cloned.push(divNode);
    }
  }

  return cloned;
}

export function extractStructureFromJson(
  input: string | unknown,
): FigmaStructureItem[] {
  const parsed = parseInputJson(input);
  if (!parsed) return [];

  if (Array.isArray(parsed)) {
    const structBlock = parsed.find(
      (block): block is { structure: FigmaStructureItem[] } =>
        Boolean(
          block &&
          typeof block === "object" &&
          Array.isArray((block as { structure?: unknown }).structure),
        ),
    );
    return sortStructureByVisualPosition(structBlock?.structure ?? []);
  }

  if (
    typeof parsed === "object" &&
    Array.isArray((parsed as { structure?: unknown }).structure)
  ) {
    return sortStructureByVisualPosition([
      ...(parsed as { structure: FigmaStructureItem[] }).structure,
    ]);
  }

  return [];
}

export function extractTextsFromJson(input: string | unknown): FigmaTextItem[] {
  const parsed = parseInputJson(input);
  if (!parsed) return [];

  if (Array.isArray(parsed)) {
    const textBlock = parsed.find(
      (block): block is { texts: FigmaTextItem[] } =>
        Boolean(
          block &&
          typeof block === "object" &&
          Array.isArray((block as { texts?: unknown }).texts),
        ),
    );
    return textBlock?.texts ?? [];
  }

  if (
    typeof parsed === "object" &&
    Array.isArray((parsed as { texts?: unknown }).texts)
  ) {
    return (parsed as { texts: FigmaTextItem[] }).texts;
  }

  return [];
}