import type { FigmaStructureItem } from "@/app/design/models/figmaTextNode.model";

const MAX_CANVAS_SIDE = 16384;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Склеивает превью всех секций из Figma JSON в единое цельное изображение
 * по их координатам (x, y, width, height) на макете.
 */
export async function composeFigmaPreviewImage(
  items: FigmaStructureItem[],
): Promise<string | null> {
  if (typeof window === "undefined" || !Array.isArray(items)) {
    return null;
  }

  const withPreview = items.filter(
    (s): s is FigmaStructureItem & { preview: string } =>
      typeof s.preview === "string" && s.preview.length > 0,
  );

  if (withPreview.length === 0) return null;
  if (withPreview.length === 1) return withPreview[0].preview;

  const loaded = await Promise.all(
    withPreview.map(async (item) => ({
      item,
      img: await loadImage(item.preview),
    })),
  );

  const entries = loaded
    .filter(
      (e): e is { item: FigmaStructureItem & { preview: string }; img: HTMLImageElement } =>
        e.img !== null && e.img.naturalWidth > 0 && e.img.naturalHeight > 0,
    )
    .map(({ item, img }) => {
      const x =
        typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 0;
      const y =
        typeof item.y === "number" && Number.isFinite(item.y) ? item.y : 0;
      const w =
        typeof item.width === "number" &&
        Number.isFinite(item.width) &&
        item.width > 0
          ? item.width
          : img.naturalWidth;
      const h =
        typeof item.height === "number" &&
        Number.isFinite(item.height) &&
        item.height > 0
          ? item.height
          : img.naturalHeight;
      return { img, x, y, w, h };
    });

  if (entries.length === 0) return withPreview[0].preview;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const e of entries) {
    if (e.x < minX) minX = e.x;
    if (e.y < minY) minY = e.y;
    if (e.x + e.w > maxX) maxX = e.x + e.w;
    if (e.y + e.h > maxY) maxY = e.y + e.h;
  }

  const rawWidth = Math.max(1, Math.ceil(maxX - minX));
  const rawHeight = Math.max(1, Math.ceil(maxY - minY));

  const scale =
    rawWidth > MAX_CANVAS_SIDE || rawHeight > MAX_CANVAS_SIDE
      ? Math.min(MAX_CANVAS_SIDE / rawWidth, MAX_CANVAS_SIDE / rawHeight)
      : 1;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(rawWidth * scale));
  canvas.height = Math.max(1, Math.round(rawHeight * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) return withPreview[0].preview;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const e of entries) {
    ctx.drawImage(
      e.img,
      (e.x - minX) * scale,
      (e.y - minY) * scale,
      e.w * scale,
      e.h * scale,
    );
  }

  return canvas.toDataURL("image/webp", 0.92);
}
