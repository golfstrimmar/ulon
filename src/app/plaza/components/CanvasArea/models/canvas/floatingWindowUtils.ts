export interface FloatingPos {
  x: number;
  y: number;
}

export interface FloatingSize {
  w: number;
  h: number;
}

export const MIN_GRAPH_ZOOM = 0.4;
export const MAX_GRAPH_ZOOM = 1.4;
export const MIN_FLOATING_WIDTH = 360;
export const MIN_FLOATING_HEIGHT = 220;

export function clampGraphZoom(zoom: number): number {
  return Number(
    Math.min(MAX_GRAPH_ZOOM, Math.max(MIN_GRAPH_ZOOM, zoom)).toFixed(2),
  );
}

export function getHeaderOffset(): number {
  if (typeof document === "undefined") return 56;
  const header = document.querySelector("header");
  if (!header) return 12;
  const rect = header.getBoundingClientRect();
  return Math.max(8, Math.round(rect.bottom + 8));
}

export function computeInitialFloatingBounds(
  viewportW: number,
  viewportH: number,
  isAsideFloating: boolean,
): { pos: FloatingPos; size: FloatingSize } {
  const headerTop = getHeaderOffset();
  const minX = isAsideFloating ? 240 : 12;
  const maxAvailableW = Math.max(MIN_FLOATING_WIDTH, viewportW - minX - 12);
  const targetW = Math.min(960, Math.max(780, Math.round(viewportW * 0.6)));
  const w = Math.min(maxAvailableW, targetW);

  const maxAvailableH = Math.max(MIN_FLOATING_HEIGHT, viewportH - headerTop - 16);
  const targetH = Math.min(720, Math.max(540, Math.round(maxAvailableH * 0.85)));
  const h = Math.min(maxAvailableH, targetH);

  const x = Math.max(minX, viewportW - w - 12);

  return {
    pos: { x, y: headerTop },
    size: { w, h },
  };
}

export function clampFloatingPosition(
  x: number,
  y: number,
  minTop: number,
  maxX: number,
  maxY: number,
): FloatingPos {
  return {
    x: Math.min(maxX, Math.max(8, x)),
    y: Math.min(maxY, Math.max(minTop, y)),
  };
}

export function clampFloatingSize(
  w: number,
  h: number,
  maxW: number,
  maxH: number,
): FloatingSize {
  return {
    w: Math.min(maxW, Math.max(MIN_FLOATING_WIDTH, w)),
    h: Math.min(maxH, Math.max(MIN_FLOATING_HEIGHT, h)),
  };
}

export function isPointInsideElement(
  el: HTMLElement | null,
  clientX: number,
  clientY: number,
): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return (
    clientX >= r.left &&
    clientX <= r.right &&
    clientY >= r.top &&
    clientY <= r.bottom
  );
}
