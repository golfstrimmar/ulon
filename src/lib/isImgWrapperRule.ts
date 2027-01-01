import type { HtmlNode } from "@/types/HtmlNode";

function hasImgDescendant(node: HtmlNode): boolean {
  const tag = (node.tag || "").toLowerCase();
  if (tag === "img") return true;
  if (!Array.isArray(node.children)) return false;
  return node.children.some(
    (ch) => Boolean(ch) && typeof ch !== "string" && hasImgDescendant(ch),
  );
}

/**
 * Возвращает true, если узел является контейнером для конструкции `.is` + `<img>`
 * (прямой потомок имеет класс `is` и содержит внутри `<img>`).
 */
export function hasIsImgConstruction(node: HtmlNode | null | undefined): boolean {
  if (!node || typeof node === "string" || !Array.isArray(node.children)) {
    return false;
  }
  return node.children.some((child) => {
    if (!child || typeof child === "string") return false;
    const classes = (child.class || "").split(/\s+/).filter(Boolean);
    return classes.includes("is") && hasImgDescendant(child);
  });
}

function splitTopLevelStyle(rawStyle: string): {
  flatDecls: string[];
  nestedBlocks: string[];
} {
  const flatDecls: string[] = [];
  const nestedBlocks: string[] = [];
  if (!rawStyle || !rawStyle.trim()) return { flatDecls, nestedBlocks };

  const text = rawStyle.trim();
  let depth = 0;
  let start = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inSingle) {
      if (ch === "\\" && next) i++;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === "\\" && next) i++;
      else if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0) {
        const block = text.slice(start, i + 1).trim();
        if (block) nestedBlocks.push(block);
        start = i + 1;
      }
    } else if (ch === ";" && depth === 0) {
      const decl = text.slice(start, i).trim();
      if (decl) flatDecls.push(decl);
      start = i + 1;
    }
  }

  if (depth === 0 && start < text.length) {
    const tail = text.slice(start).trim();
    if (tail) flatDecls.push(tail);
  }

  return { flatDecls, nestedBlocks };
}

/**
 * Гарантирует, что на стиле блока с `.is + img` заданы `position: relative`
 * и `width` / `height`, соответствующие размерам картинки на макете (`figmaMeta`).
 */
export function ensureIsImgLayoutStyle(
  rawStyle: string | undefined,
  figmaMeta?: { width?: number; height?: number },
): string {
  const { flatDecls, nestedBlocks } = splitTopLevelStyle(rawStyle || "");
  const declMap = new Map<string, string>();

  for (const decl of flatDecls) {
    const idx = decl.indexOf(":");
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (prop && val) declMap.set(prop, val);
  }

  declMap.set("position", "relative");

  const rawW = figmaMeta?.width;
  const rawH = figmaMeta?.height;
  if (typeof rawW === "number" && Number.isFinite(rawW) && rawW > 0) {
    declMap.set("width", `${Math.round(rawW)}px`);
  }
  if (typeof rawH === "number" && Number.isFinite(rawH) && rawH > 0) {
    declMap.set("height", `${Math.round(rawH)}px`);
  }

  const flatStr = Array.from(declMap.entries())
    .map(([p, v]) => `${p}: ${v};`)
    .join(" ");

  return [flatStr, ...nestedBlocks].filter(Boolean).join(" ");
}
