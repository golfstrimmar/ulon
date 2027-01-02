import type { HtmlNode } from "@/types/HtmlNode";

export interface HtmlContainerBox {
  id: string;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  style: string;
  className: string;
}

function parsePx(value?: string | null): number | null {
  if (!value) return null;
  const m = /(-?\d+(?:\.\d+)?)\s*px/i.exec(value);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return Number.isFinite(n) ? n : null;
}

function extractCoord(style: string, prop: string): number | null {
  if (!style) return null;
  const re = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i");
  return parsePx(re.exec(style)?.[1]);
}

function hasVisualBoxStyle(style: string): boolean {
  if (!style || !style.trim()) return false;
  return /(?:^|;)\s*(?:background(?:-color)?|border(?:-[a-z]+)?|box-shadow)\s*:/i.test(
    style,
  );
}

function extractBoxOnlyStyle(style: string): string {
  if (!style || !style.trim()) return "";
  const parts: string[] = [];
  for (const raw of style.split(";")) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const prop = trimmed.slice(0, idx).trim().toLowerCase();
    const val = trimmed.slice(idx + 1).trim();
    if (!prop || !val) continue;
    if (
      prop === "background" ||
      prop === "background-color" ||
      prop === "border" ||
      prop.startsWith("border-") ||
      prop === "border-radius" ||
      prop === "box-shadow"
    ) {
      parts.push(`${prop}: ${val}`);
    }
  }
  return parts.length > 0 ? `${parts.join("; ")};` : "";
}

function hasTextContent(node: HtmlNode): boolean {
  if ((node.text || "").trim()) return true;
  if (!Array.isArray(node.children)) return false;
  for (const ch of node.children) {
    if (typeof ch === "string") {
      if (ch.trim()) return true;
      continue;
    }
    const tag = (ch.tag || "").toLowerCase();
    if (
      tag === "img" ||
      tag === "svg" ||
      tag === "a" ||
      tag === "button" ||
      tag === "input" ||
      tag === "textarea" ||
      tag === "select"
    ) {
      return true;
    }
    if (hasTextContent(ch)) return true;
  }
  return false;
}

function cleanBoxClassName(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (trimmed.includes("--")) return "";
  if (/\d/.test(trimmed) && trimmed.includes("-") && !trimmed.startsWith("font-")) {
    return "";
  }
  return trimmed;
}

/**
 * Строит список containerBoxes (фоновые плашки) из HtmlNode[].
 *
 * Эвристика: div (или section/article/header/footer/nav), у которого
 * в inline-style есть background / border / box-shadow, но НЕТ текстового
 * содержимого (ни текста, ни img/svg/input/button внутри) → это контейнер-плашка.
 *
 * Координаты берутся из style.left/top/width/height. Если их нет — плашка
 * пропускается (у HTML без координат нет смысла в containerBoxes — AI-лейаут
 * всё равно будет работать по эвристике).
 */
export function htmlToContainerBoxes(nodes: HtmlNode[]): HtmlContainerBox[] {
  const result: HtmlContainerBox[] = [];
  const seen = new Set<string>();

  function walk(node: HtmlNode): void {
    const tag = (node.tag || "div").toLowerCase();
    const isBoxTag =
      tag === "div" ||
      tag === "section" ||
      tag === "article" ||
      tag === "header" ||
      tag === "footer" ||
      tag === "nav" ||
      tag === "aside" ||
      tag === "main";

    if (isBoxTag && node.style && hasVisualBoxStyle(node.style)) {
      const boxStyle = extractBoxOnlyStyle(node.style);
      if (boxStyle && !hasTextContent(node)) {
        const w = extractCoord(node.style, "width") ?? 0;
        const h = extractCoord(node.style, "height") ?? 0;
        const x = extractCoord(node.style, "left") ?? 0;
        const y = extractCoord(node.style, "top") ?? 0;

        if (w > 0 && h > 0) {
          const id = node._key || `html-box-${result.length + 1}`;
          if (!seen.has(id)) {
            seen.add(id);
            result.push({
              id,
              name: node.class || undefined,
              x: Math.round(x),
              y: Math.round(y),
              width: Math.round(w),
              height: Math.round(h),
              style: boxStyle,
              className: cleanBoxClassName(node.class),
            });
          }
        }
      }
    }

    if (Array.isArray(node.children)) {
      for (const ch of node.children) {
        if (typeof ch === "string") continue;
        walk(ch);
      }
    }
  }

  for (const node of nodes) {
    walk(node);
  }

  return result;
}