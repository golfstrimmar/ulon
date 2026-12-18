import type { HtmlNode } from "@/types/HtmlNode";
import { getNodeKey } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  LEAF_TAGS,
  isImageWrapperNode,
  type RawFigmaNodeEntry,
} from "./wireframeTypes";

export function isSvgDonorNode(node: HtmlNode): boolean {
  const tag = (node.tag || "").trim().toLowerCase();
  const cls = (node.class || "").toLowerCase();
  const src = node.attributes?.src || "";
  if (tag === "svg") return true;
  if (
    tag === "img" &&
    (cls.includes("svg-img") || src.startsWith("data:image/svg+xml"))
  ) {
    return true;
  }
  if (tag === "i") {
    if (cls.includes("svg-wrapper")) return true;
    if (
      Array.isArray(node.children) &&
      node.children.some((c) => (c.tag || "").toLowerCase() === "svg")
    ) {
      return true;
    }
  }
  return false;
}

interface SvgNodeAdapter {
  tag: string;
  attr: (name: string) => string | undefined;
  children: () => SvgNodeAdapter[];
}

function wrapHtmlSvgNode(node: HtmlNode): SvgNodeAdapter {
  return {
    tag: (node.tag || "").trim().toLowerCase(),
    attr: (name: string) => {
      const attrs = node.attributes;
      if (!attrs) return undefined;
      if (attrs[name] !== undefined) return attrs[name];
      const lower = name.toLowerCase();
      for (const [k, v] of Object.entries(attrs)) {
        if (k.toLowerCase() === lower) return v;
      }
      return undefined;
    },
    children: () =>
      Array.isArray(node.children) ? node.children.map(wrapHtmlSvgNode) : [],
  };
}

function wrapDomSvgElement(el: Element): SvgNodeAdapter {
  return {
    tag: el.tagName.trim().toLowerCase(),
    attr: (name: string) => {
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
    },
    children: () => Array.from(el.children).map(wrapDomSvgElement),
  };
}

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

function parseFilterShadows(filterEl: SvgNodeAdapter): string[] {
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

  for (const child of filterEl.children()) {
    const t = child.tag;
    if (t === "fedropshadow") {
      const sdx = Math.round(parseFloat(child.attr("dx") || "0") || 0);
      const sdy = Math.round(parseFloat(child.attr("dy") || "0") || 0);
      const std = parseFloat(child.attr("stdDeviation") || "0") || 0;
      const sblur = Math.max(0, Math.round(std * 2));
      const color = svgColorWithOpacity(
        child.attr("flood-color") || "#000000",
        child.attr("flood-opacity"),
      );
      shadows.push(`${sdx}px ${sdy}px ${sblur}px ${color}`);
    } else if (t === "fecolormatrix") {
      if (child.attr("in") === "SourceAlpha") {
        reset();
        continue;
      }
      const vals = (child.attr("values") || "")
        .trim()
        .split(/\s+/)
        .map(Number);
      if (vals.length >= 20 && vals.every((n) => !Number.isNaN(n))) {
        const r = Math.round(Math.max(0, Math.min(1, vals[4])) * 255);
        const g = Math.round(Math.max(0, Math.min(1, vals[9])) * 255);
        const b = Math.round(Math.max(0, Math.min(1, vals[14])) * 255);
        const a =
          Math.round(Math.max(0, Math.min(1, vals[18] + vals[19])) * 100) /
          100;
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
      dx = Math.round(parseFloat(child.attr("dx") || "0") || 0);
      dy = Math.round(parseFloat(child.attr("dy") || "0") || 0);
    } else if (t === "fegaussianblur") {
      const std = parseFloat(child.attr("stdDeviation") || "0") || 0;
      blur = Math.max(0, Math.round(std * 2));
    } else if (t === "femorphology") {
      const rad = Math.round(parseFloat(child.attr("radius") || "0") || 0);
      spread = child.attr("operator") === "erode" ? -rad : rad;
    } else if (t === "fecomposite") {
      if (child.attr("operator") === "arithmetic") isInset = true;
    } else if (t === "feblend") {
      if ((child.attr("result") || "").toLowerCase().includes("innershadow")) {
        isInset = true;
      }
    }
  }

  return shadows;
}

function extractCssFromSvgRoot(svgRoot: SvgNodeAdapter): string {
  const defsMap = new Map<string, SvgNodeAdapter>();
  const filtersMap = new Map<string, string[]>();
  const drawables: { el: SvgNodeAdapter; groupFilter?: string }[] = [];

  function indexDefs(n: SvgNodeAdapter) {
    const id = n.attr("id");
    if (id) {
      if (n.tag === "filter") {
        const sh = parseFilterShadows(n);
        if (sh.length > 0) filtersMap.set(id, sh);
      } else {
        defsMap.set(id, n);
      }
    }
    for (const ch of n.children()) indexDefs(ch);
  }

  function collectDrawables(
    n: SvgNodeAdapter,
    insideHidden = false,
    groupFilter?: string,
  ) {
    if (
      n.tag === "mask" ||
      n.tag === "defs" ||
      n.tag === "clippath" ||
      n.tag === "filter"
    ) {
      insideHidden = true;
    }

    const nextFilter = n.attr("filter") || groupFilter;

    if (
      !insideHidden &&
      (n.tag === "path" ||
        n.tag === "rect" ||
        n.tag === "circle" ||
        n.tag === "line" ||
        n.tag === "use")
    ) {
      drawables.push({ el: n, groupFilter: nextFilter });
    }

    for (const ch of n.children()) {
      collectDrawables(ch, insideHidden, nextFilter);
    }
  }

  indexDefs(svgRoot);
  collectDrawables(svgRoot);
  if (drawables.length === 0) return "";

  const isPaintColor = (val?: string) =>
    Boolean(val && val !== "none" && !val.trim().startsWith("url("));

  let bg = "";
  let border = "";
  let borderBottom = "";
  let borderLeft = "";
  let borderRadius = "";
  const shadows: string[] = [];

  for (const { el, groupFilter } of drawables) {
    let source = el;
    if (el.tag === "use") {
      const href = el.attr("xlink:href") || el.attr("href") || "";
      const refId = href.startsWith("#") ? href.slice(1) : "";
      const target = refId ? defsMap.get(refId) : undefined;
      if (!target) return "";
      source = target;
    }

    const getAttr = (name: string) => el.attr(name) ?? source.attr(name);

    let isHLine = false;
    let isVLine = false;

    if (source.tag === "rect") {
      if (!borderRadius) {
        const rx = parseFloat(source.attr("rx") || "0");
        if (rx > 0) borderRadius = `${Math.round(rx)}px`;
      }
    } else if (source.tag === "circle") {
      borderRadius = "50%";
    } else if (source.tag === "line") {
      const x1 = parseFloat(source.attr("x1") || "0");
      const y1 = parseFloat(source.attr("y1") || "0");
      const x2 = parseFloat(source.attr("x2") || "0");
      const y2 = parseFloat(source.attr("y2") || "0");
      isHLine = Math.abs(y2 - y1) <= 1.5 && Math.abs(x2 - x1) > 4;
      isVLine = Math.abs(x2 - x1) <= 1.5 && Math.abs(y2 - y1) > 4;
      if (!isHLine && !isVLine) return "";
    } else if (source.tag === "path") {
      const analyzed = analyzeRectPath(source.attr("d") || "");
      if (!analyzed) {
        return "";
      }
      isHLine = analyzed.isHorizontalLine;
      isVLine = analyzed.isVerticalLine;
      if (!borderRadius && analyzed.borderRadius) {
        borderRadius = analyzed.borderRadius;
      }
    } else {
      return "";
    }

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

      if (isHLine && !borderBottom) borderBottom = rule;
      else if (isVLine && !borderLeft) borderLeft = rule;
      else if (!border) border = rule;
    }

    const filterAttr = getAttr("filter") || groupFilter || "";
    const fm = /url\(#([^)]+)\)/.exec(filterAttr);
    if (fm) {
      const parsed = filtersMap.get(fm[1]);
      if (parsed) shadows.push(...parsed);
    }
  }

  const styles: string[] = [];
  if (bg && (bg.toLowerCase() !== "#ffffff" || border || shadows.length > 0)) {
    styles.push(`background-color: ${bg}`);
  }
  if (border) styles.push(`border: ${border}`);
  else if (borderBottom) styles.push(`border-bottom: ${borderBottom}`);
  else if (borderLeft) styles.push(`border-left: ${borderLeft}`);

  if (borderRadius) styles.push(`border-radius: ${borderRadius}`);
  if (shadows.length > 0) {
    styles.push(`box-shadow: ${Array.from(new Set(shadows)).join(", ")}`);
  }

  return styles.length > 0 ? `${styles.join("; ")};` : "";
}

export function extractCssFromSvgNode(node: HtmlNode): string {
  const tag = (node.tag || "").toLowerCase();

  if (tag === "i" && Array.isArray(node.children)) {
    const svgChild = node.children.find(
      (c) => (c.tag || "").toLowerCase() === "svg",
    );
    if (svgChild) return extractCssFromSvgRoot(wrapHtmlSvgNode(svgChild));
  } else if (tag === "svg") {
    return extractCssFromSvgRoot(wrapHtmlSvgNode(node));
  } else if (tag === "img" && typeof DOMParser !== "undefined") {
    const src = node.attributes?.src || "";
    try {
      let svgText = "";
      if (src.startsWith("data:image/svg+xml;base64,")) {
        const b64 = src.slice("data:image/svg+xml;base64,".length);
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        svgText = new TextDecoder("utf-8").decode(bytes);
      } else if (src.startsWith("data:image/svg+xml;utf8,")) {
        svgText = decodeURIComponent(
          src.slice("data:image/svg+xml;utf8,".length),
        );
      }

      if (svgText) {
        const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
        const svgEl = doc.querySelector("svg");
        if (svgEl) return extractCssFromSvgRoot(wrapDomSvgElement(svgEl));
      }
    } catch {
      return "";
    }
  }

  return "";
}

export function collectFigmaNodesFromTree(
  tree: HtmlNode[],
): RawFigmaNodeEntry[] {
  const collected: RawFigmaNodeEntry[] = [];

  function walk(list: HtmlNode[]) {
    for (const node of list) {
      const key = getNodeKey(node);
      const attrs = node.attributes;
      const figma = (node as any)._figma;
      const isImgWrap = isImageWrapperNode(node);
      const isSvgShape = isSvgDonorNode(node);

      const rawX =
        figma?.x ??
        (attrs?.["data-figma-x"] !== undefined
          ? parseFloat(attrs["data-figma-x"])
          : undefined);
      const rawY =
        figma?.y ??
        (attrs?.["data-figma-y"] !== undefined
          ? parseFloat(attrs["data-figma-y"])
          : undefined);
      const rawW =
        figma?.width ??
        (attrs?.["data-figma-w"] !== undefined
          ? parseFloat(attrs["data-figma-w"])
          : undefined);
      const rawH =
        figma?.height ??
        (attrs?.["data-figma-h"] !== undefined
          ? parseFloat(attrs["data-figma-h"])
          : undefined);

      if (
        key &&
        rawX !== undefined &&
        rawY !== undefined &&
        rawW !== undefined &&
        rawH !== undefined
      ) {
        const x = Number(rawX);
        const y = Number(rawY);
        const width = Number(rawW);
        const height = Number(rawH);
        const pageX =
          figma?.pageX ??
          (attrs?.["data-figma-px"] !== undefined
            ? parseFloat(attrs["data-figma-px"])
            : x);
        const pageY =
          figma?.pageY ??
          (attrs?.["data-figma-py"] !== undefined
            ? parseFloat(attrs["data-figma-py"])
            : y);
        const sectionWidth =
          figma?.sectionWidth ??
          (attrs?.["data-figma-sec-w"] !== undefined
            ? parseFloat(attrs["data-figma-sec-w"])
            : width);

        const tag = (node.tag || "").trim().toLowerCase();
        const hasChildren =
          Array.isArray(node.children) && node.children.length > 0;
        const isImageBlock = isImgWrap || tag === "img";
        const isButton = tag === "button";
        const isContainerNode =
          !isSvgShape &&
          !isImgWrap &&
          !isButton &&
          !LEAF_TAGS.has(tag) &&
          hasChildren;

        if (!isNaN(x) && !isNaN(y) && !isNaN(width) && !isNaN(height)) {
          collected.push({
            key,
            tag,
            node,
            isSvgShape,
            isImageBlock,
            isContainerNode,
            x,
            y,
            pageX: isNaN(pageX) ? x : pageX,
            pageY: isNaN(pageY) ? y : pageY,
            width: Math.max(1, width),
            height: Math.max(1, height),
            sectionId: figma?.sectionId || attrs?.["data-figma-sec-id"] || "",
            sectionWidth: isNaN(sectionWidth) ? width : sectionWidth,
          });
        }
      }

      if (
        isSvgShape ||
        (node.tag || "").toLowerCase() === "svg" ||
        (node.tag || "").toLowerCase() === "button" ||
        isImgWrap
      ) {
        continue;
      }

      if (Array.isArray(node.children)) {
        walk(node.children);
      }
    }
  }

  walk(tree);
  return collected;
}

export function countFigmaNodesInTree(tree: HtmlNode[]): number {
  return collectFigmaNodesFromTree(tree).length;
}
