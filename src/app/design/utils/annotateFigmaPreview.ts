export interface AnnotatablePreviewNode {
  mark: number;
  role: "image" | "svg" | "action" | "text";
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AnnotatablePreviewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AnnotatableManualBox {
  label: string;
  hint?: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_OUTPUT_SIDE = 2000;

const ROLE_COLORS: Record<AnnotatablePreviewNode["role"], string> = {
  text: "#2563eb",
  action: "#7c3aed",
  image: "#059669",
  svg: "#d97706",
};

const MANUAL_BOX_COLOR = "#db2777";

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Создаёт Set-of-Mark (SoM) копию превью секции:
 * наносит поверх скриншота полупрозрачные рамки контейнеров (пунктир),
 * цветные рамки нод с номерами `mark` (1, 2, 3...) и при наличии —
 * ручные рамки скелета пользователя (`M1`, `M2`, ...) для точного Vision-сопоставления.
 */
export async function annotateFigmaPreview(params: {
  previewDataUrl?: string;
  sectionWidth: number;
  sectionHeight: number;
  nodes: AnnotatablePreviewNode[];
  boxes?: AnnotatablePreviewBox[];
  manualBoxes?: AnnotatableManualBox[];
}): Promise<string | undefined> {
  if (typeof window === "undefined" || !params.previewDataUrl) {
    return undefined;
  }

  const img = await loadHtmlImage(params.previewDataUrl);
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return undefined;
  }

  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  const downscale = longest > MAX_OUTPUT_SIDE ? MAX_OUTPUT_SIDE / longest : 1;

  const canvasW = Math.max(1, Math.round(img.naturalWidth * downscale));
  const canvasH = Math.max(1, Math.round(img.naturalHeight * downscale));

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;

  ctx.drawImage(img, 0, 0, canvasW, canvasH);

  const scaleX = canvasW / Math.max(1, params.sectionWidth);
  const scaleY = canvasH / Math.max(1, params.sectionHeight);

  // 1. Пунктирные рамки контейнеров / плашек из Figma
  if (Array.isArray(params.boxes) && params.boxes.length > 0) {
    ctx.save();
    ctx.strokeStyle = "rgba(100, 116, 139, 0.65)";
    ctx.lineWidth = Math.max(1, Math.round(scaleX));
    ctx.setLineDash([4, 3]);
    for (const box of params.boxes) {
      if (box.w <= 4 || box.h <= 4) continue;
      const bx = Math.round(box.x * scaleX);
      const by = Math.round(box.y * scaleY);
      const bw = Math.max(2, Math.round(box.w * scaleX));
      const bh = Math.max(2, Math.round(box.h * scaleY));
      ctx.strokeRect(bx + 0.5, by + 0.5, bw, bh);
    }
    ctx.restore();
  }

  // 2. Цветные рамки нод и контрастные числовые метки
  const fontSize = Math.max(
    10,
    Math.min(13, Math.round(11 * Math.min(scaleX, 1.25))),
  );
  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  const placedBadges: Array<{ x: number; y: number; w: number; h: number }> = [];

  for (const node of params.nodes) {
    const color = ROLE_COLORS[node.role] || "#2563eb";
    const x = Math.round(node.x * scaleX);
    const y = Math.round(node.y * scaleY);
    const w = Math.max(4, Math.round(node.w * scaleX));
    const h = Math.max(4, Math.round(node.h * scaleY));

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);

    const label = String(node.mark);
    const textW = ctx.measureText(label).width;
    const badgeW = Math.max(16, Math.ceil(textW + 8));
    const badgeH = fontSize + 4;

    let badgeX = Math.max(0, Math.min(canvasW - badgeW, x));
    let badgeY = y - badgeH >= 0 ? y - badgeH : Math.min(canvasH - badgeH, y);

    for (let shift = 0; shift < 4; shift++) {
      const overlaps = placedBadges.some(
        (b) =>
          badgeX < b.x + b.w &&
          badgeX + badgeW > b.x &&
          badgeY < b.y + b.h &&
          badgeY + badgeH > b.y,
      );
      if (!overlaps) break;
      badgeX = Math.min(canvasW - badgeW, badgeX + badgeW + 2);
    }

    placedBadges.push({ x: badgeX, y: badgeY, w: badgeW, h: badgeH });

    ctx.fillStyle = color;
    ctx.fillRect(badgeX, badgeY, badgeW, badgeH);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
    ctx.restore();
  }

  // 3. Ручные рамки скелета пользователя (M1, M2...)
  if (Array.isArray(params.manualBoxes) && params.manualBoxes.length > 0) {
    const mFontSize = Math.max(11, fontSize + 1);
    ctx.save();
    ctx.font = `800 ${mFontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    for (const mb of params.manualBoxes) {
      if (mb.w <= 4 || mb.h <= 4) continue;
      const mx = Math.round(mb.x * scaleX);
      const my = Math.round(mb.y * scaleY);
      const mw = Math.max(4, Math.round(mb.w * scaleX));
      const mh = Math.max(4, Math.round(mb.h * scaleY));

      ctx.strokeStyle = MANUAL_BOX_COLOR;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 4]);
      ctx.strokeRect(mx + 1, my + 1, Math.max(1, mw - 2), Math.max(1, mh - 2));

      ctx.fillStyle = "rgba(219, 39, 119, 0.06)";
      ctx.fillRect(mx, my, mw, mh);

      const badgeText = mb.hint ? `${mb.label} (${mb.hint})` : mb.label;
      const textW = ctx.measureText(badgeText).width;
      const badgeW = Math.ceil(textW + 10);
      const badgeH = mFontSize + 6;
      const bx = Math.max(0, Math.min(canvasW - badgeW, mx));
      const by = Math.max(0, Math.min(canvasH - badgeH, my));

      ctx.setLineDash([]);
      ctx.fillStyle = MANUAL_BOX_COLOR;
      ctx.fillRect(bx, by, badgeW, badgeH);

      ctx.fillStyle = "#ffffff";
      ctx.fillText(badgeText, bx + 5, by + badgeH / 2 + 0.5);
    }

    ctx.restore();
  }

  return canvas.toDataURL("image/webp", 0.9);
}