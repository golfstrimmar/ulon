import type { HtmlNode } from "@/types/HtmlNode";

export interface ImageMetadata {
  format: string;
  bytes: number;
  sizeFormatted: string;
  dimensions: string;
  width: number;
  height: number;
}

export interface ImageItem {
  id: string;
  name: string;
  originalBase64: string;
  originalMeta: ImageMetadata;
  activeBase64: string;
  activeMeta: ImageMetadata;
  selected: boolean;
  isCropped?: boolean;
}

export interface CropBox {
  x: number; // Percentage 0 - 100
  y: number; // Percentage 0 - 100
  width: number; // Percentage 0 - 100
  height: number; // Percentage 0 - 100
}

export type AspectRatioPreset = "free" | "1:1" | "16:9" | "4:3";

export const DEFAULT_CROP: CropBox = { x: 10, y: 10, width: 80, height: 80 };

export const CROP_PRESET_BOXES: Record<AspectRatioPreset, CropBox> = {
  free: { x: 10, y: 10, width: 80, height: 80 },
  "1:1": { x: 15, y: 15, width: 70, height: 70 },
  "16:9": { x: 10, y: 22, width: 80, height: 45 },
  "4:3": { x: 10, y: 20, width: 80, height: 60 },
};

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
    img.src = srcBase64;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        const bytes = getBase64Size(srcBase64);
        resolve({
          activeBase64: srcBase64,
          activeMeta: {
            format: "IMAGE",
            bytes,
            sizeFormatted: formatFileSize(bytes),
            dimensions: `${img.naturalWidth} × ${img.naturalHeight} px`,
            width: img.naturalWidth,
            height: img.naturalHeight,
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
  });
}

export function cropImageFromBase64(
  originalBase64: string,
  crop: CropBox,
  outputFormat: string,
  quality: number,
): Promise<{ activeBase64: string; activeMeta: ImageMetadata } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = originalBase64;
    img.onload = () => {
      const pixelX = Math.round((crop.x / 100) * img.naturalWidth);
      const pixelY = Math.round((crop.y / 100) * img.naturalHeight);
      const pixelW = Math.max(
        1,
        Math.round((crop.width / 100) * img.naturalWidth),
      );
      const pixelH = Math.max(
        1,
        Math.round((crop.height / 100) * img.naturalHeight),
      );

      const canvas = document.createElement("canvas");
      canvas.width = pixelW;
      canvas.height = pixelH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }

      if (outputFormat === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, pixelW, pixelH);
      }

      ctx.drawImage(img, pixelX, pixelY, pixelW, pixelH, 0, 0, pixelW, pixelH);

      const croppedBase64 = canvas.toDataURL(outputFormat, quality);
      const bytes = getBase64Size(croppedBase64);
      const formatLabel = outputFormat.replace("image/", "").toUpperCase();

      resolve({
        activeBase64: croppedBase64,
        activeMeta: {
          format: formatLabel,
          bytes,
          sizeFormatted: formatFileSize(bytes),
          dimensions: `${pixelW} × ${pixelH} px`,
          width: pixelW,
          height: pixelH,
        },
      });
    };
    img.onerror = () => resolve(null);
  });
}

export async function readImageFiles(
  files: File[],
  quality: number,
  outputFormat: string,
): Promise<ImageItem[]> {
  const readers = files.map(
    (file) =>
      new Promise<ImageItem | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result !== "string") {
            resolve(null);
            return;
          }
          const dataUrl = reader.result;
          const img = new Image();
          img.src = dataUrl;
          img.onload = async () => {
            const format = file.type
              .replace("image/", "")
              .replace("+xml", "")
              .toUpperCase();

            const origMeta: ImageMetadata = {
              format: format || "IMAGE",
              bytes: file.size,
              sizeFormatted: formatFileSize(file.size),
              dimensions: `${img.naturalWidth} × ${img.naturalHeight} px`,
              width: img.naturalWidth,
              height: img.naturalHeight,
            };

            const { activeBase64, activeMeta } = await compressSingleImage(
              dataUrl,
              quality,
              outputFormat,
            );

            resolve({
              id: `img_item_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
              name: file.name,
              originalBase64: dataUrl,
              originalMeta: origMeta,
              activeBase64,
              activeMeta,
              selected: true,
              isCropped: false,
            });
          };
          img.onerror = () => resolve(null);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      }),
  );

  const results = await Promise.all(readers);
  return results.filter(Boolean) as ImageItem[];
}

export function buildImageNodes(selected: ImageItem[]): HtmlNode[] {
  return selected.map((item) => {
    const key = `img_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const cleanAlt = item.name.replace(/\.[^/.]+$/, "");

    return {
      tag: "img",
      text: "",
      class: "",
      style:
        "max-width: 100%; height: auto; display: inline-block; vertical-align: middle;",
      children: [],
      attributes: {
        alt: cleanAlt || "image",
        src: item.activeBase64,
        width: item.activeMeta.width.toString(),
        height: item.activeMeta.height.toString(),
      },
      _key: key,
    };
  });
}
