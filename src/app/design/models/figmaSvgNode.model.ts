import type { HtmlNode } from "@/types/HtmlNode";

export interface FigmaSvgItem {
  id: string;
  name: string;
  content: string;
  width: number;
  height: number;
  x?: number;
  y?: number;
  pageX?: number;
  pageY?: number;
  sectionId?: string;
  section?: string;
  sectionWidth?: number;
  sectionHeight?: number;
}

export interface ExtractedSvgBoxCss {
  backgroundColor?: string;
  border?: string;
  borderBottom?: string;
  borderLeft?: string;
  borderRadius?: string;
  boxShadow?: string;
  isHorizontalLine?: boolean;
  isVerticalLine?: boolean;
}

export const SVG_TAG_CASING: Record<string, string> = {
  clippath: "clipPath",
  lineargradient: "linearGradient",
  radialgradient: "radialGradient",
  textpath: "textPath",
  foreignobject: "foreignObject",
  fegaussianblur: "feGaussianBlur",
  femerge: "feMerge",
  femergenode: "feMergeNode",
  fecolormatrix: "feColorMatrix",
  fecomposite: "feComposite",
  feblend: "feBlend",
  feoffset: "feOffset",
  fedropshadow: "feDropShadow",
  animatecolor: "animateColor",
  animatemotion: "animateMotion",
  animatetransform: "animateTransform",
};

export const SVG_ATTR_CASING: Record<string, string> = {
  viewbox: "viewBox",
  preserveaspectratio: "preserveAspectRatio",
  gradientunits: "gradientUnits",
  gradienttransform: "gradientTransform",
  spreadmethod: "spreadMethod",
  patternunits: "patternUnits",
  patterntransform: "patternTransform",
  clippathunits: "clipPathUnits",
  maskcontentunits: "maskContentUnits",
  maskunits: "maskUnits",
  stddeviation: "stdDeviation",
  startoffset: "startOffset",
  textlength: "textLength",
  lengthadjust: "lengthAdjust",
  pathlength: "pathLength",
  basefrequency: "baseFrequency",
  numoctaves: "numOctaves",
};

const SVG_CSS_BOX_CACHE = new Map<string, ExtractedSvgBoxCss | null>();
const MAX_SVG_CACHE_SIZE = 300;

function svgColorWithOpacity(
  hexOrColor: string,
  opacityRaw?: string | null,
): string {
  const clean = hexOrColor.trim();
  const normalized =
    clean.toLowerCase() === "white"
      ? "#ffffff"
      : clean.toLowerCase() === "black"
        ? "#000000"
        : clean;

  const op =
    opacityRaw !== undefined && opacityRaw !== null
      ? parseFloat(opacityRaw)
      : 1;
  if (isNaN(op) || op >= 1) return normalized;

  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(normalized);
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
    return `rgba(${r}, ${g}, ${b}, ${Math.round(op * 100) / 100})`;
  }
  return normalized;
}

function getSvgAttr(el: Element, name: string): string | undefined {
  const direct = el.getAttribute(name);
  if (direct !== null) return direct;
  if (name === "xlink:href") {
    return (
      el.getAttribute("href") ??
      el.getAttributeNS("http://www.w3.org/1999/xlink", "href") ??
      undefined
    );
  }
  const lower = name.toLowerCase();
  for (let i = 0; i < el.attributes.length; i++) {
    if (el.attributes[i].name.toLowerCase() === lower) {
      return el.attributes[i].value;
    }
  }
  return undefined;
}

function analyzeRectPath(d: string): {
  width: number;
  height: number;
  isHorizontalLine: boolean;
  isVerticalLine: boolean;
  borderRadius: string | null;
} | null {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return null;

  let idx = 0;
  const nextNum = () => parseFloat(tokens[idx++]);
  const hasNum = () => idx < tokens.length && !/^[a-zA-Z]$/.test(tokens[idx]);

  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let subpathCount = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const pushPt = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  const curves: {
    start: { x: number; y: number };
    end: { x: number; y: number };
  }[] = [];
  let cmd = "";

  while (idx < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[idx])) {
      cmd = tokens[idx++];
    }

    switch (cmd) {
      case "M":
      case "m": {
        subpathCount++;
        if (subpathCount > 1) return null;
        const x = nextNum() + (cmd === "m" ? cx : 0);
        const y = nextNum() + (cmd === "m" ? cy : 0);
        cx = sx = x;
        cy = sy = y;
        pushPt(x, y);
        cmd = cmd === "M" ? "L" : "l";
        while (hasNum()) {
          const lx = nextNum() + (cmd === "l" ? cx : 0);
          const ly = nextNum() + (cmd === "l" ? cy : 0);
          if (Math.abs(lx - cx) > 0.6 && Math.abs(ly - cy) > 0.6) return null;
          cx = lx;
          cy = ly;
          pushPt(cx, cy);
        }
        break;
      }
      case "L":
      case "l": {
        while (hasNum()) {
          const x = nextNum() + (cmd === "l" ? cx : 0);
          const y = nextNum() + (cmd === "l" ? cy : 0);
          if (Math.abs(x - cx) > 0.6 && Math.abs(y - cy) > 0.6) return null;
          cx = x;
          cy = y;
          pushPt(cx, cy);
        }
        break;
      }
      case "H":
      case "h": {
        while (hasNum()) {
          cx = nextNum() + (cmd === "h" ? cx : 0);
          pushPt(cx, cy);
        }
        break;
      }
      case "V":
      case "v": {
        while (hasNum()) {
          cy = nextNum() + (cmd === "v" ? cy : 0);
          pushPt(cx, cy);
        }
        break;
      }
      case "C":
      case "c": {
        while (hasNum()) {
          const rx = cmd === "c" ? cx : 0;
          const ry = cmd === "c" ? cy : 0;
          nextNum();
          nextNum();
          nextNum();
          nextNum();
          const x = nextNum() + rx;
          const y = nextNum() + ry;
          curves.push({ start: { x: cx, y: cy }, end: { x, y } });
          cx = x;
          cy = y;
          pushPt(cx, cy);
        }
        break;
      }
      case "A":
      case "a": {
        while (hasNum()) {
          const rx = cmd === "a" ? cx : 0;
          const ry = cmd === "a" ? cy : 0;
          nextNum();
          nextNum();
          nextNum();
          nextNum();
          nextNum();
          const x = nextNum() + rx;
          const y = nextNum() + ry;
          curves.push({ start: { x: cx, y: cy }, end: { x, y } });
          cx = x;
          cy = y;
          pushPt(cx, cy);
        }
        break;
      }
      case "Z":
      case "z": {
        if (Math.abs(sx - cx) > 0.6 && Math.abs(sy - cy) > 0.6) return null;
        cx = sx;
        cy = sy;
        break;
      }
      default:
        return null;
    }
  }

  if (curves.length > 4) return null;

  const width = maxX - minX;
  const height = maxY - minY;
  const isHorizontalLine = curves.length === 0 && width > 4 && height <= 1.5;
  const isVerticalLine = curves.length === 0 && height > 4 && width <= 1.5;

  if (!isHorizontalLine && !isVerticalLine && (width <= 0 || height <= 0)) {
    return null;
  }

  let tl = 0;
  let tr = 0;
  let br = 0;
  let bl = 0;

  for (const c of curves) {
    const r = Math.round(
      Math.min(Math.abs(c.end.x - c.start.x), Math.abs(c.end.y - c.start.y)),
    );
    if (r <= 0) continue;

    const midX = (c.start.x + c.end.x) / 2;
    const midY = (c.start.y + c.end.y) / 2;
    const isLeft = midX - minX < maxX - midX;
    const isTop = midY - minY < maxY - midY;

    if (isTop && isLeft) tl = r;
    else if (isTop && !isLeft) tr = r;
    else if (!isTop && !isLeft) br = r;
    else bl = r;
  }

  let borderRadius: string | null = null;
  if (tl > 0 || tr > 0 || br > 0 || bl > 0) {
    if (tl === tr && tr === br && br === bl) {
      borderRadius = tl >= Math.min(width, height) / 2 - 1 ? "50%" : `${tl}px`;
    } else {
      borderRadius = `${tl}px ${tr}px ${br}px ${bl}px`;
    }
  }

  return { width, height, isHorizontalLine, isVerticalLine, borderRadius };
}

function parseFigmaFilterShadows(filterEl: Element): string[] {
  const shadows: string[] = [];
  let dx = 0;
  let dy = 0;
  let blur = 0;
  let spread = 0;
  let isInset = false;

  const reset = () => {
    dx = 0;
    dy = 0;
    blur = 0;
    spread = 0;
    isInset = false;
  };

  for (const child of Array.from(filterEl.children)) {
    const t = child.tagName.toLowerCase();
    if (t === "fedropshadow") {
      const sdx = Math.round(parseFloat(getSvgAttr(child, "dx") || "0") || 0);
      const sdy = Math.round(parseFloat(getSvgAttr(child, "dy") || "0") || 0);
      const std = parseFloat(getSvgAttr(child, "stdDeviation") || "0") || 0;
      const sblur = Math.max(0, Math.round(std * 2));
      const color = svgColorWithOpacity(
        getSvgAttr(child, "flood-color") || "#000000",
        getSvgAttr(child, "flood-opacity"),
      );
      shadows.push(`${sdx}px ${sdy}px ${sblur}px ${color}`);
    } else if (t === "fecolormatrix") {
      if (getSvgAttr(child, "in") === "SourceAlpha") {
        reset();
        continue;
      }
      const vals = (getSvgAttr(child, "values") || "")
        .trim()
        .split(/\s+/)
        .map(Number);
      if (vals.length >= 20 && vals.every((n) => !Number.isNaN(n))) {
        const r = Math.round(Math.max(0, Math.min(1, vals[4])) * 255);
        const g = Math.round(Math.max(0, Math.min(1, vals[9])) * 255);
        const b = Math.round(Math.max(0, Math.min(1, vals[14])) * 255);
        const a =
          Math.round(Math.max(0, Math.min(1, vals[18] + vals[19])) * 100) / 100;
        if (a > 0) {
          const parts = [
            ...(isInset ? ["inset"] : []),
            `${dx}px`,
            `${dy}px`,
            `${blur}px`,
            ...(spread !== 0 ? [`${spread}px`] : []),
            `rgba(${r}, ${g}, ${b}, ${a})`,
          ];
          shadows.push(parts.join(" "));
        }
        reset();
      }
    } else if (t === "feoffset") {
      dx = Math.round(parseFloat(getSvgAttr(child, "dx") || "0") || 0);
      dy = Math.round(parseFloat(getSvgAttr(child, "dy") || "0") || 0);
    } else if (t === "fegaussianblur") {
      const std = parseFloat(getSvgAttr(child, "stdDeviation") || "0") || 0;
      blur = Math.max(0, Math.round(std * 2));
    } else if (t === "femorphology") {
      const rad = Math.round(
        parseFloat(getSvgAttr(child, "radius") || "0") || 0,
      );
      spread = getSvgAttr(child, "operator") === "erode" ? -rad : rad;
    } else if (t === "fecomposite") {
      if (getSvgAttr(child, "operator") === "arithmetic") isInset = true;
    } else if (t === "feblend") {
      if (
        (getSvgAttr(child, "result") || "")
          .toLowerCase()
          .includes("innershadow")
      ) {
        isInset = true;
      }
    }
  }

  return shadows;
}

function parseCssBoxFromSvg(svgText: string): ExtractedSvgBoxCss | null {
  if (!svgText || typeof DOMParser === "undefined") return null;

  try {
    const doc = new DOMParser().parseFromString(
      svgText.trim(),
      "image/svg+xml",
    );
    const svgEl = doc.querySelector("svg");
    if (!svgEl || doc.querySelector("parsererror")) return null;

    const defsMap = new Map<string, Element>();
    svgEl.querySelectorAll("defs [id]").forEach((el) => {
      const id = el.getAttribute("id");
      if (id) defsMap.set(id, el);
    });

    const filtersMap = new Map<string, string[]>();
    svgEl.querySelectorAll("filter[id]").forEach((filterEl) => {
      const id = filterEl.getAttribute("id");
      if (id) {
        const sh = parseFigmaFilterShadows(filterEl);
        if (sh.length > 0) filtersMap.set(id, sh);
      }
    });

    const candidates = Array.from(
      svgEl.querySelectorAll("path, rect, circle, line, use"),
    ).filter((el) => !el.closest("mask, defs, clipPath, filter"));

    if (candidates.length === 0) return null;

    const isPaintColor = (val?: string) =>
      Boolean(val && val !== "none" && !val.trim().startsWith("url("));

    let bg = "";
    let border = "";
    let borderBottom = "";
    let borderLeft = "";
    let borderRadius = "";
    let isHorizontalLine = false;
    let isVerticalLine = false;
    const shadows: string[] = [];

    for (const el of candidates) {
      let source: Element = el;
      if (el.tagName.toLowerCase() === "use") {
        const href =
          getSvgAttr(el, "xlink:href") || getSvgAttr(el, "href") || "";
        const refId = href.startsWith("#") ? href.slice(1) : "";
        const target = refId ? defsMap.get(refId) : undefined;
        if (!target) return null;
        source = target;
      }

      const getAttr = (name: string) =>
        getSvgAttr(el, name) ??
        getSvgAttr(source, name) ??
        (el.closest("g") ? getSvgAttr(el.closest("g")!, name) : undefined);

      const sTag = source.tagName.toLowerCase();
      let curHLine = false;
      let curVLine = false;

      if (sTag === "rect") {
        if (!borderRadius) {
          const rx = parseFloat(getSvgAttr(source, "rx") || "0");
          if (rx > 0) borderRadius = `${Math.round(rx)}px`;
        }
      } else if (sTag === "circle") {
        borderRadius = "50%";
      } else if (sTag === "line") {
        const x1 = parseFloat(getSvgAttr(source, "x1") || "0");
        const y1 = parseFloat(getSvgAttr(source, "y1") || "0");
        const x2 = parseFloat(getSvgAttr(source, "x2") || "0");
        const y2 = parseFloat(getSvgAttr(source, "y2") || "0");
        curHLine = Math.abs(y2 - y1) <= 1.5 && Math.abs(x2 - x1) > 4;
        curVLine = Math.abs(x2 - x1) <= 1.5 && Math.abs(y2 - y1) > 4;
        if (!curHLine && !curVLine) return null;
      } else if (sTag === "path") {
        const analyzed = analyzeRectPath(getSvgAttr(source, "d") || "");
        if (!analyzed) {
          return null;
        }
        curHLine = analyzed.isHorizontalLine;
        curVLine = analyzed.isVerticalLine;
        if (!borderRadius && analyzed.borderRadius) {
          borderRadius = analyzed.borderRadius;
        }
      } else {
        return null;
      }

      isHorizontalLine = isHorizontalLine || curHLine;
      isVerticalLine = isVerticalLine || curVLine;

      const fill = getAttr("fill");
      if (!bg && isPaintColor(fill)) {
        bg = svgColorWithOpacity(fill!, getAttr("fill-opacity"));
      }

      const stroke = getAttr("stroke");
      if (isPaintColor(stroke)) {
        const sw = parseFloat(getAttr("stroke-width") || "1");
        const hasMask = Boolean(getAttr("mask"));
        const finalWidth = Math.max(
          1,
          Math.round(hasMask && sw >= 2 ? sw / 2 : sw),
        );
        const dash = getAttr("stroke-dasharray");
        const lineStyle = dash && dash !== "none" ? "dashed" : "solid";
        const strokeColor = svgColorWithOpacity(
          stroke!,
          getAttr("stroke-opacity"),
        );
        const rule = `${finalWidth}px ${lineStyle} ${strokeColor}`;

        if (curHLine && !borderBottom) borderBottom = rule;
        else if (curVLine && !borderLeft) borderLeft = rule;
        else if (!border) border = rule;
      }

      const filterAttr = getAttr("filter") || "";
      const fm = /url\(#([^)]+)\)/.exec(filterAttr);
      if (fm) {
        const parsed = filtersMap.get(fm[1]);
        if (parsed) shadows.push(...parsed);
      }
    }

    const boxShadow =
      shadows.length > 0 ? Array.from(new Set(shadows)).join(", ") : undefined;

    if (!bg && !border && !borderBottom && !borderLeft && !boxShadow) {
      return null;
    }

    return {
      backgroundColor: bg || undefined,
      border: border || undefined,
      borderBottom: borderBottom || undefined,
      borderLeft: borderLeft || undefined,
      borderRadius: borderRadius || undefined,
      boxShadow,
      isHorizontalLine,
      isVerticalLine,
    };
  } catch {
    return null;
  }
}

export function extractCssBoxFromSvgString(
  svgText: string,
): ExtractedSvgBoxCss | null {
  if (!svgText || typeof DOMParser === "undefined") return null;

  const cached = SVG_CSS_BOX_CACHE.get(svgText);
  if (cached !== undefined) return cached;

  const result = parseCssBoxFromSvg(svgText);
  if (SVG_CSS_BOX_CACHE.size >= MAX_SVG_CACHE_SIZE) {
    const firstKey = SVG_CSS_BOX_CACHE.keys().next().value;
    if (firstKey !== undefined) SVG_CSS_BOX_CACHE.delete(firstKey);
  }
  SVG_CSS_BOX_CACHE.set(svgText, result);
  return result;
}

export function isCssBoxSvg(item: Pick<FigmaSvgItem, "content">): boolean {
  return extractCssBoxFromSvgString(item.content) !== null;
}

function isValidSvgItem(item: unknown): item is FigmaSvgItem {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Partial<FigmaSvgItem>;
  return (
    typeof candidate.content === "string" && candidate.content.includes("<svg")
  );
}

export function extractSvgsFromJson(input: string | unknown): FigmaSvgItem[] {
  let parsed: unknown;

  if (typeof input === "string") {
    if (!input.trim()) return [];
    try {
      parsed = JSON.parse(input);
    } catch {
      return [];
    }
  } else {
    if (!input) return [];
    parsed = input;
  }

  if (Array.isArray(parsed)) {
    const collected: FigmaSvgItem[] = [];
    for (const section of parsed) {
      if (
        section &&
        typeof section === "object" &&
        Array.isArray((section as { svgs?: unknown }).svgs)
      ) {
        for (const item of (section as { svgs: unknown[] }).svgs) {
          if (isValidSvgItem(item)) {
            collected.push(item);
          }
        }
      }
    }
    return collected;
  }

  if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as { svgs?: unknown }).svgs)
  ) {
    return (parsed as { svgs: unknown[] }).svgs.filter(isValidSvgItem);
  }

  return [];
}

export function sanitizeSvgForPreview(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export function domToSvgHtmlNode(el: Element): HtmlNode {
  const rawTag = el.tagName;
  const lowerTag = rawTag.toLowerCase();
  const tag = SVG_TAG_CASING[lowerTag] || rawTag;

  const attributes: Record<string, string> = {};
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    if (attr.name === "class" || attr.name === "style") continue;
    const lowerAttrName = attr.name.toLowerCase();
    if (lowerAttrName.startsWith("on")) continue;
    if (/^\s*javascript:/i.test(attr.value)) continue;
    const attrName = SVG_ATTR_CASING[lowerAttrName] || attr.name;
    attributes[attrName] = attr.value;
  }

  const children: HtmlNode[] = [];
  for (let i = 0; i < el.children.length; i++) {
    const child = el.children[i];
    const childTag = child.tagName.toLowerCase();
    if (childTag === "script" || childTag === "foreignobject") continue;
    children.push(domToSvgHtmlNode(child));
  }

  let text = "";
  if (children.length === 0 && el.textContent) {
    const trimmed = el.textContent.trim();
    if (trimmed) text = trimmed;
  }

  const rawClass = el.getAttribute("class") || "";
  const cleanClass = rawClass.replace(/\bsvg-custom\b/g, "").trim();

  return {
    tag,
    text,
    class: cleanClass,
    style: el.getAttribute("style") || "",
    attributes,
    children,
    _key: `svg_node_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
  };
}

export function svgStringToBase64(svgStr: string): string {
  try {
    const clean = svgStr.trim();
    const utf8Bytes = new TextEncoder().encode(clean);
    let binary = "";
    for (let i = 0; i < utf8Bytes.length; i++) {
      binary += String.fromCharCode(utf8Bytes[i]);
    }
    return `data:image/svg+xml;base64,${btoa(binary)}`;
  } catch {
    return `data:image/svg+xml;utf8,${encodeURIComponent(svgStr)}`;
  }
}
