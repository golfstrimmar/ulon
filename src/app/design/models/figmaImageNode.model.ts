import {
  formatBorderFromMeta,
  formatBorderRadiusFromMeta,
  formatBoxShadowFromMeta,
  type ColorVariableMap,
  type FigmaBoundsMeta,
  type FigmaHtmlNode,
  type FigmaRgbaColor,
  type FigmaShadowItem,
  type FigmaStrokeItem,
} from "./figmaTextNode.model";
import {
  extractCssBoxFromSvgString,
  extractSvgsFromJson,
} from "./figmaSvgNode.model";

export type { FigmaBoundsMeta };

export interface ImageMetadata {
  format: string;
  bytes: number;
  sizeFormatted: string;
  dimensions: string;
  width: number;
  height: number;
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

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function getBase64Size(base64: string): number {
  const clean = base64.split(",")[1] || base64;
  return Math.round((clean.length * 3) / 4);
}

export function compressSingleImage(
  srcBase64: string,
  targetQuality: number,
  mimeType: string,
): Promise<{ activeBase64: string; activeMeta: ImageMetadata }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, img.naturalWidth);
      canvas.height = Math.max(1, img.naturalHeight);
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        const fallbackBytes = getBase64Size(srcBase64);
        resolve({
          activeBase64: srcBase64,
          activeMeta: {
            format: "IMAGE",
            bytes: fallbackBytes,
            sizeFormatted: formatFileSize(fallbackBytes),
            dimensions: `${canvas.width} × ${canvas.height} px`,
            width: canvas.width,
            height: canvas.height,
          },
        });
        return;
      }

      if (mimeType === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0);

      const compressedDataUrl = canvas.toDataURL(mimeType, targetQuality);
      const bytes = getBase64Size(compressedDataUrl);
      const formatLabel = mimeType.replace("image/", "").toUpperCase();

      resolve({
        activeBase64: compressedDataUrl,
        activeMeta: {
          format: formatLabel,
          bytes,
          sizeFormatted: formatFileSize(bytes),
          dimensions: `${canvas.width} × ${canvas.height} px`,
          width: canvas.width,
          height: canvas.height,
        },
      });
    };
    img.onerror = () => {
      const fallbackBytes = getBase64Size(srcBase64);
      resolve({
        activeBase64: srcBase64,
        activeMeta: {
          format: "IMAGE",
          bytes: fallbackBytes,
          sizeFormatted: formatFileSize(fallbackBytes),
          dimensions: "0 × 0 px",
          width: 0,
          height: 0,
        },
      });
    };
    img.src = srcBase64;
  });
}

function isValidImageEntry(img: unknown): img is FigmaImageItem {
  if (!img || typeof img !== "object") return false;
  const candidate = img as Partial<FigmaImageItem>;
  return (
    typeof candidate.data === "string" &&
    candidate.data.startsWith("data:image/")
  );
}

export function extractImagesFromJson(
  input: string | unknown,
): FigmaImageItem[] {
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
    const collected: FigmaImageItem[] = [];
    for (const section of parsed) {
      if (
        section &&
        typeof section === "object" &&
        Array.isArray((section as { images?: unknown }).images)
      ) {
        for (const img of (section as { images: unknown[] }).images) {
          if (isValidImageEntry(img)) {
            collected.push(img);
          }
        }
      }
    }
    return collected;
  }

  if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as { images?: unknown }).images)
  ) {
    return (parsed as { images: unknown[] }).images.filter(isValidImageEntry);
  }

  return [];
}

export function attachSvgBoxesToImages(
  images: FigmaImageItem[],
  jsonInput: string | unknown,
): FigmaImageItem[] {
  if (!jsonInput || images.length === 0) return images;

  const svgs = extractSvgsFromJson(jsonInput);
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
    .filter(
      (
        entry,
      ): entry is {
        svg: (typeof svgs)[number];
        css: NonNullable<ReturnType<typeof extractCssBoxFromSvgString>>;
      } => entry !== null,
    );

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
): FigmaHtmlNode {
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

  const node: FigmaHtmlNode = {
    tag: "div",
    text: "",
    class: "img-box",
    style: `${sizeParts.join("; ")};`,
    attributes: {},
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

  if (item.figmaMeta) {
    node._figma = item.figmaMeta;
  }

  return node;
}
