import type { HtmlNode } from "@/types/HtmlNode";
import {
  formatBorderFromMeta,
  formatBorderRadiusFromMeta,
  formatBoxShadowFromMeta,
  type ColorVariableMap,
  type FigmaRgbaColor,
  type FigmaShadowItem,
  type FigmaStrokeItem,
} from "./figmaTextNode.model";
import {
  extractCssBoxFromSvgString,
  extractSvgsFromJson,
} from "./figmaSvgNode.model";

export interface FigmaBoundsMeta {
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

export interface FigmaImageItem {
  id: string;
  name: string;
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
  data: string;
  scaleMode?: string;
  border?: string;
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
}

export function buildFigmaBoundsAttributes(
  meta?: FigmaBoundsMeta,
): Record<string, string> {
  if (!meta) return {};
  const attrs: Record<string, string> = {};
  if (typeof meta.x === "number" && Number.isFinite(meta.x)) {
    attrs["data-figma-x"] = String(meta.x);
  }
  if (typeof meta.y === "number" && Number.isFinite(meta.y)) {
    attrs["data-figma-y"] = String(meta.y);
  }
  if (typeof meta.width === "number" && Number.isFinite(meta.width)) {
    attrs["data-figma-w"] = String(meta.width);
  }
  if (typeof meta.height === "number" && Number.isFinite(meta.height)) {
    attrs["data-figma-h"] = String(meta.height);
  }
  if (typeof meta.pageX === "number" && Number.isFinite(meta.pageX)) {
    attrs["data-figma-px"] = String(meta.pageX);
  }
  if (typeof meta.pageY === "number" && Number.isFinite(meta.pageY)) {
    attrs["data-figma-py"] = String(meta.pageY);
  }
  if (meta.sectionId) attrs["data-figma-sec-id"] = String(meta.sectionId);
  if (
    typeof meta.sectionWidth === "number" &&
    Number.isFinite(meta.sectionWidth)
  ) {
    attrs["data-figma-sec-w"] = String(meta.sectionWidth);
  }
  if (
    typeof meta.sectionHeight === "number" &&
    Number.isFinite(meta.sectionHeight)
  ) {
    attrs["data-figma-sec-h"] = String(meta.sectionHeight);
  }
  return attrs;
}

function isValidImageEntry(img: unknown): img is FigmaImageItem {
  if (!img || typeof img !== "object") return false;
  const candidate = img as Partial<FigmaImageItem>;
  return (
    typeof candidate.data === "string" &&
    candidate.data.startsWith("data:image/")
  );
}

export function extractImagesFromJson(rawJson: string): FigmaImageItem[] {
  if (!rawJson || !rawJson.trim()) return [];

  try {
    const parsed = JSON.parse(rawJson);

    if (Array.isArray(parsed)) {
      const collected: FigmaImageItem[] = [];
      for (const section of parsed) {
        if (section && Array.isArray(section.images)) {
          for (const img of section.images) {
            if (isValidImageEntry(img)) {
              collected.push(img);
            }
          }
        }
      }
      return collected;
    }

    if (parsed && Array.isArray(parsed.images)) {
      return parsed.images.filter(isValidImageEntry);
    }

    return [];
  } catch {
    return [];
  }
}

export function attachSvgBoxesToImages(
  images: FigmaImageItem[],
  rawJson: string,
): FigmaImageItem[] {
  if (!rawJson || images.length === 0) return images;

  const svgs = extractSvgsFromJson(rawJson);
  if (svgs.length === 0) return images;

  const svgBoxes = svgs
    .map((svg) => {
      if (
        typeof svg.x !== "number" ||
        typeof svg.y !== "number" ||
        typeof svg.width !== "number" ||
        typeof svg.height !== "number"
      ) {
        return null;
      }
      const css = extractCssBoxFromSvgString(svg.content);
      if (!css) return null;
      return { svg, css };
    })
    .filter(Boolean) as Array<{
    svg: (typeof svgs)[number];
    css: NonNullable<ReturnType<typeof extractCssBoxFromSvgString>>;
  }>;

  if (svgBoxes.length === 0) return images;

  return images.map((img) => {
    if (
      typeof img.x !== "number" ||
      typeof img.y !== "number" ||
      typeof img.width !== "number" ||
      typeof img.height !== "number"
    ) {
      return img;
    }

    const match = svgBoxes.find(({ svg }) => {
      if (img.sectionId && svg.sectionId && img.sectionId !== svg.sectionId) {
        return false;
      }
      return (
        Math.abs(img.x! - svg.x!) <= 4 &&
        Math.abs(img.y! - svg.y!) <= 4 &&
        Math.abs(img.width - svg.width) <= 8 &&
        Math.abs(img.height - svg.height) <= 8
      );
    });

    if (!match) return img;

    return {
      ...img,
      border: img.border || match.css.border,
      borderRadius: img.borderRadius || match.css.borderRadius,
      boxShadow: img.boxShadow || match.css.boxShadow,
    };
  });
}

const IMAGE_IS_INNER_STYLE =
  "overflow: hidden; position: absolute !important; width: 100%; height: 100%; top: 0; left: 0; img { height: 100% !important; width: 100% !important; object-fit: cover; object-position: top; position: absolute; top: 0; left: 0; margin: 0 0 0 0 !important; padding: 0 0 0 0 !important; }";

export function createHtmlNodeFromImage(
  item: {
    name: string;
    activeBase64: string;
    width?: number;
    height?: number;
    figmaMeta?: FigmaBoundsMeta;
    styleMeta?: FigmaImageItem;
  },
  colorMap?: ColorVariableMap,
): HtmlNode {
  const cleanAlt = item.name.replace(/\.[^/.]+$/, "").trim() || "image";
  const rawW = item.figmaMeta?.width ?? item.width;
  const rawH = item.figmaMeta?.height ?? item.height;
  const boxWidth = typeof rawW === "number" ? rawW : Number(rawW);
  const boxHeight = typeof rawH === "number" ? rawH : Number(rawH);

  const sizeParts: string[] = [];
  if (Number.isFinite(boxWidth) && boxWidth > 0) {
    sizeParts.push(`width: ${Math.round(boxWidth)}px`);
  } else {
    sizeParts.push("width: 100%");
  }
  if (Number.isFinite(boxHeight) && boxHeight > 0) {
    sizeParts.push(`height: ${Math.round(boxHeight)}px`);
  } else {
    sizeParts.push("min-height: 100px");
  }
  sizeParts.push("position: relative", "flex-shrink: 0");

  if (item.styleMeta) {
    const borderVal = formatBorderFromMeta(item.styleMeta, colorMap);
    if (borderVal) sizeParts.push(`border: ${borderVal}`);
    const radiusVal = formatBorderRadiusFromMeta(
      item.styleMeta.borderRadius,
      item.styleMeta,
    );
    if (radiusVal) {
      sizeParts.push(`border-radius: ${radiusVal}`, "overflow: hidden");
    }
    const shadowVal = formatBoxShadowFromMeta(item.styleMeta, colorMap);
    if (shadowVal) sizeParts.push(`box-shadow: ${shadowVal}`);
  }

  const stamp = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  return {
    tag: "div",
    text: "",
    class: "img-box",
    style: `${sizeParts.join("; ")};`,
    attributes: {},
    ...(item.figmaMeta ? ({ _figma: item.figmaMeta } as any) : {}),
    children: [
      {
        tag: "div",
        text: "",
        class: "is",
        style: IMAGE_IS_INNER_STYLE,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "",
            style: "",
            children: [],
            attributes: {
              alt: cleanAlt,
              src: item.activeBase64,
            },
            _key: `img_${stamp}`,
          },
        ],
        _key: `is_${stamp}`,
      },
    ],
    _key: `img_box_${stamp}`,
  };
}
