import type { HtmlNode } from "@/types/HtmlNode";

export interface SvgMetadata {
  viewBox: string;
  width: number;
  height: number;
  aspectRatio: number;
  elementCount: number;
  bytes: number;
  sizeFormatted: string;
}

export interface SvgItem {
  id: string;
  name: string;
  rawClean: string;
  baseNode: HtmlNode;
  meta: SvgMetadata;
  selected: boolean;
}

export type SvgOutputMode = "inline-wrapper" | "image-datauri";
export type SvgColorMode = "original" | "currentcolor" | "custom";

export const PRESET_HEIGHTS = [16, 18, 20, 22, 24, 28, 32, 40, 48];

const SVG_TAG_CASING: Record<string, string> = {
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

const SVG_ATTR_CASING: Record<string, string> = {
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

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function svgToBase64(svgStr: string): string {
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

export function domToHtmlNode(el: Element): HtmlNode {
  const rawTag = el.tagName;
  const lowerTag = rawTag.toLowerCase();
  const tag = SVG_TAG_CASING[lowerTag] || rawTag;

  const attributes: Record<string, string> = {};
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    if (attr.name === "class" || attr.name === "style") continue;
    const lowerAttrName = attr.name.toLowerCase();
    // Блокируем XSS-атрибуты (onload, onclick, onerror...) и javascript:-ссылки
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
    children.push(domToHtmlNode(child));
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
    _key:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${tag}-${Math.random().toString(36).substring(2, 9)}`,
  };
}

export function parseSingleSvg(
  raw: string,
  fileName: string,
): SvgItem | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parser = new DOMParser();
    let doc = parser.parseFromString(trimmed, "image/svg+xml");
    let svgEl = doc.querySelector("svg");

    if (!svgEl || doc.querySelector("parsererror")) {
      doc = parser.parseFromString(trimmed, "text/html");
      svgEl = doc.querySelector("svg");
    }

    if (!svgEl) return null;

    if (!svgEl.getAttribute("xmlns")) {
      svgEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    }

    const viewBoxStr =
      svgEl.getAttribute("viewBox") || svgEl.getAttribute("viewbox") || "";
    let natW = 24;
    let natH = 24;

    if (viewBoxStr) {
      const parts = viewBoxStr.trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        natW = parts[2];
        natH = parts[3];
      }
    } else {
      const wAttr = parseFloat(svgEl.getAttribute("width") || "");
      const hAttr = parseFloat(svgEl.getAttribute("height") || "");
      if (!isNaN(wAttr) && !isNaN(hAttr) && wAttr > 0 && hAttr > 0) {
        natW = wAttr;
        natH = hAttr;
        svgEl.setAttribute("viewBox", `0 0 ${natW} ${natH}`);
      }
    }

    const ratio = natW / natH;
    const parsedNode = domToHtmlNode(svgEl);
    const serializer = new XMLSerializer();
    const cleanSerialized = serializer.serializeToString(svgEl);
    const bytes = new Blob([cleanSerialized]).size;

    return {
      id: `svg_item_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      name: fileName,
      rawClean: cleanSerialized,
      baseNode: parsedNode,
      meta: {
        viewBox: viewBoxStr || `0 0 ${natW} ${natH}`,
        width: natW,
        height: natH,
        aspectRatio: ratio,
        elementCount: svgEl.querySelectorAll("*").length,
        bytes,
        sizeFormatted: formatFileSize(bytes),
      },
      selected: true,
    };
  } catch {
    return null;
  }
}

export async function readSvgFiles(files: File[]): Promise<SvgItem[]> {
  const readers = files.map(
    (file) =>
      new Promise<SvgItem | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            resolve(parseSingleSvg(reader.result, file.name));
          } else {
            resolve(null);
          }
        };
        reader.onerror = () => resolve(null);
        reader.readAsText(file);
      }),
  );

  const results = await Promise.all(readers);
  return results.filter(Boolean) as SvgItem[];
}

export function buildFinalSvgNodes(params: {
  svgItems: SvgItem[];
  outputMode: SvgOutputMode;
  targetWidth: number;
  targetHeight: number;
  colorMode: SvgColorMode;
  customColor: string;
  wrapperClass: string;
}): HtmlNode[] {
  const {
    svgItems,
    outputMode,
    targetWidth,
    targetHeight,
    colorMode,
    customColor,
    wrapperClass,
  } = params;

  const selected = svgItems.filter((i) => i.selected);

  return selected.map((item): HtmlNode => {
    const key = `svg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    if (outputMode === "image-datauri") {
      return {
        tag: "img",
        text: "",
        class: "svg-img",
        style: `width: ${targetWidth}px; height: ${targetHeight}px; display: inline-block; vertical-align: middle;`,
        attributes: {
          src: svgToBase64(item.rawClean),
          alt: item.name.replace(/\.svg$/i, ""),
        },
        children: [],
        _key: key,
      };
    }

    const clonedNode: HtmlNode = JSON.parse(JSON.stringify(item.baseNode));
    clonedNode.attributes = clonedNode.attributes || {};
    clonedNode.attributes["width"] = "100%";
    clonedNode.attributes["height"] = "100%";
    clonedNode.style = "width: 100%; height: 100%; display: block;";

    if (colorMode !== "original") {
      const targetColor =
        colorMode === "currentcolor" ? "currentColor" : customColor;
      for (const attr of ["stroke", "fill"] as const) {
        const val = clonedNode.attributes[attr];
        if (val && val !== "none") {
          clonedNode.attributes[attr] = targetColor;
        }
      }
    }

    return {
      tag: "i",
      text: "",
      class: wrapperClass.trim() || "svg-wrapper",
      style: `display: inline-block; line-height: 0; vertical-align: middle; width: ${targetWidth}px; height: ${targetHeight}px;`,
      attributes: {},
      children: [clonedNode],
      _key: key,
    };
  });
}
