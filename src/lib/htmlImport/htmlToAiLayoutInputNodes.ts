import type { HtmlNode } from "@/types/HtmlNode";
import type { AiLayoutInputNode } from "@/actions/generateWireframeLayoutAction";

export interface HtmlLayoutInputResult {
  aiNodes: AiLayoutInputNode[];
  parentFrameByNodeId: Map<string, { id: string; name?: string }>;
}

function parsePx(value?: string | null): number | null {
  if (!value) return null;
  const m = /(-?\d+(?:\.\d+)?)\s*px/i.exec(value);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return Number.isFinite(n) ? n : null;
}

function extractCoordFromStyle(style: string, prop: string): number | null {
  if (!style) return null;
  const re = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i");
  const m = re.exec(style);
  return parsePx(m?.[1]);
}

function buildCompactStyleSummary(rawStyle?: string): string | undefined {
  if (!rawStyle || !rawStyle.trim()) return undefined;
  const map = new Map<string, string>();
  for (const decl of rawStyle.split(";")) {
    const idx = decl.indexOf(":");
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (prop && val) map.set(prop, val);
  }
  const parts: string[] = [];
  const fs = map.get("font-size");
  const fw = map.get("font-weight");
  if (fs || fw) parts.push(`${fs || ""}${fw ? `/${fw}` : ""}`);
  const color = map.get("color");
  if (color) parts.push(`c:${color}`);
  const bg = map.get("background-color") || map.get("background");
  if (bg && bg !== "transparent" && bg !== "none") parts.push(`bg:${bg}`);
  const border =
    map.get("border") || map.get("border-bottom") || map.get("border-left");
  if (border && border !== "none") parts.push(`b:${border}`);
  const shadow = map.get("box-shadow");
  if (shadow && shadow !== "none") parts.push(`sh:${shadow}`);
  const radius = map.get("border-radius");
  if (radius && radius !== "0" && radius !== "0px") parts.push(`r:${radius}`);
  return parts.length > 0 ? parts.join(" ") : undefined;
}

function classifySvgKindFromHtml(node: HtmlNode): string {
  const hint = `${node.class || ""} ${node.attributes?.["aria-label"] || ""} ${node.attributes?.alt || ""}`.toLowerCase();
  if (/search|поиск|magnif|lupa/.test(hint)) return "search";
  if (/chevron|caret|arrow-down|expand|plus|minus|toggle/.test(hint)) return "chevron";
  if (/arrow|prev|next|slick|swiper/.test(hint)) return "arrow";
  if (/tg|telegram|vk|youtube|insta|facebook|twitter|whatsapp|linkedin|tiktok|soc/.test(hint)) return "social";
  if (/star|rating/.test(hint)) return "star";
  if (/check|tick/.test(hint)) return "check";
  if (/logo|brand/.test(hint)) return "logo";
  return "icon";
}

function inferRole(node: HtmlNode): AiLayoutInputNode["role"] {
  const tag = (node.tag || "").toLowerCase();
  if (tag === "img") return "image";
  if (tag === "svg") return "svg";
  if (tag === "a" || tag === "button") return "action";
  return "text";
}

function inferSize(node: HtmlNode): { w: number; h: number } {
  const w = extractCoordFromStyle(node.style || "", "width") ?? 0;
  const h = extractCoordFromStyle(node.style || "", "height") ?? 0;
  return { w: Math.max(0, Math.round(w)), h: Math.max(0, Math.round(h)) };
}

/**
 * Строит AiLayoutInputNode[] из HtmlNode[].
 *
 * Координаты (x, y) берутся:
 *  - из style.left / style.top, если заданы;
 *  - иначе — эвристика по порядку обхода (сверху вниз, слева направо).
 *
 * Если передан manualBoxes (рамки, нарисованные на скриншоте), каждый узел
 * привязывается к ближайшей объемлющей рамке — x/y/w/h пересчитываются в
 * систему координат этой рамки. Это позволяет подать HTML в тот же AI-лейаут,
 * что и Figma-секции (без реальных координат из Figma).
 */
export function htmlToAiLayoutInputNodes(
  nodes: HtmlNode[],
  options?: {
    containerBoxes?: Array<{
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
  },
): HtmlLayoutInputResult {
  const aiNodes: AiLayoutInputNode[] = [];
  const parentFrameByNodeId = new Map<string, { id: string; name?: string }>();
  let autoY = 0;
  let autoX = 0;

  const containerBoxes = options?.containerBoxes || [];

  function findEnclosingBox(
    x: number,
    y: number,
    w: number,
    h: number,
  ): { id: string; x: number; y: number; width: number; height: number } | null {
    if (containerBoxes.length === 0) return null;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const matches = containerBoxes
      .filter(
        (b) =>
          cx >= b.x - 6 &&
          cx <= b.x + b.width + 6 &&
          cy >= b.y - 6 &&
          cy <= b.y + b.height + 6,
      )
      .sort((a, b) => a.width * a.height - b.width * b.height);
    return matches[0] || null;
  }

  function walk(node: HtmlNode, parentId?: string, parentName?: string): void {
    const id = node._key || `html-${aiNodes.length + 1}`;
    const tag = (node.tag || "div").toLowerCase();
    const text = (node.text || "").trim();
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;

    const role = inferRole(node);
    const { w, h } = inferSize(node);

    const styleLeft = extractCoordFromStyle(node.style || "", "left");
    const styleTop = extractCoordFromStyle(node.style || "", "top");
    const x = styleLeft !== null ? Math.round(styleLeft) : autoX;
    const y = styleTop !== null ? Math.round(styleTop) : autoY;

    if (styleTop === null) autoY += Math.max(8, h || 24);

    const enclosingBox = findEnclosingBox(x, y, w, h);
    if (enclosingBox) {
      parentFrameByNodeId.set(id, { id: enclosingBox.id });
    } else if (parentId) {
      parentFrameByNodeId.set(id, { id: parentId, name: parentName });
    }

    const shouldAddAsNode =
      role === "image" ||
      role === "svg" ||
      (role === "action" && text) ||
      (role === "text" && text) ||
      (tag === "div" && !hasChildren && (node.style || "").trim());

    if (shouldAddAsNode) {
      aiNodes.push({
        id,
        tag,
        role,
        text: text || undefined,
        fontClass: node.class || undefined,
        styleSummary: buildCompactStyleSummary(node.style),
        svgKind: role === "svg" ? classifySvgKindFromHtml(node) : undefined,
        parentFrameId: parentFrameByNodeId.get(id)?.id,
        parentFrameName: parentFrameByNodeId.get(id)?.name,
        hint: node.class || undefined,
        x,
        y,
        w,
        h,
      });
    }

    if (hasChildren) {
      for (const child of node.children!) {
        if (typeof child === "string") continue;
        walk(child, id, node.class || undefined);
      }
    }
  }

  for (const node of nodes) {
    walk(node);
    autoY += 8;
    autoX = 0;
  }

  aiNodes.sort((a, b) =>
    Math.abs(a.y - b.y) > 8 ? a.y - b.y : a.x - b.x,
  );

  aiNodes.forEach((n, idx) => {
    n.mark = idx + 1;
  });

  return { aiNodes, parentFrameByNodeId };
}