import type { HtmlNode } from "@/types/HtmlNode";
import type { FigmaDonorSnapshot } from "@/actions/hydrateWireframeLibraryAction";
import type { FigmaHtmlNode } from "@/app/design/models/figmaTextNode.model";

export interface HtmlDonorsResult {
  donorsById: Record<string, FigmaHtmlNode>;
  donorsSnapshotById: Record<string, FigmaDonorSnapshot>;
}

interface ContainerBoxLike {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  style?: string;
  className?: string;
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

function inferRole(node: HtmlNode): FigmaDonorSnapshot["role"] {
  const tag = (node.tag || "").toLowerCase();
  if (tag === "img") return "image";
  if (tag === "svg") return "svg";
  if (tag === "a" || tag === "button") return "action";
  return "text";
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

function findEnclosingBox(
  x: number,
  y: number,
  w: number,
  h: number,
  boxes: ContainerBoxLike[],
): ContainerBoxLike | null {
  if (boxes.length === 0) return null;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const matches = boxes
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

function computePadding(
  outer: { x: number; y: number; width: number; height: number },
  inner: { x: number; y: number; w: number; h: number },
): string {
  let pt = Math.max(0, Math.round(inner.y - outer.y));
  let pb = Math.max(
    0,
    Math.round(outer.y + outer.height - (inner.y + inner.h)),
  );
  let pl = Math.max(0, Math.round(inner.x - outer.x));
  let pr = Math.max(
    0,
    Math.round(outer.x + outer.width - (inner.x + inner.w)),
  );
  if (Math.abs(pt - pb) <= 2) pt = pb = Math.round((pt + pb) / 2);
  if (Math.abs(pl - pr) <= 2) pl = pr = Math.round((pl + pr) / 2);
  if (pt === 0 && pr === 0 && pb === 0 && pl === 0) return "";
  if (pt === pb && pl === pr) {
    return pt === pl ? `${pt}px` : `${pt}px ${pl}px`;
  }
  return `${pt}px ${pr}px ${pb}px ${pl}px`;
}

function extractSvgInnerNode(node: HtmlNode): HtmlNode | undefined {
  if ((node.tag || "").toLowerCase() !== "svg") return undefined;
  const clone: HtmlNode = {
    ...node,
    attributes: node.attributes ? { ...node.attributes } : undefined,
    children: Array.isArray(node.children)
      ? node.children.map((c) =>
          typeof c === "string" ? c : { ...c },
        )
      : node.children,
  };
  return clone;
}

/**
 * Строит доноров (HtmlNode + FigmaDonorSnapshot) из HtmlNode[].
 *
 * Каждый донор — либо image/svg, либо text/action (по эвристике от тега).
 * При наличии containerBoxes донор получает boxStyle / boxPadding / boxW / boxH
 * от ближайшей объемлющей плашки — тот же формат, что и у Figma-доноров.
 */
export function htmlToDonors(
  nodes: HtmlNode[],
  options?: {
    containerBoxes?: ContainerBoxLike[];
  },
): HtmlDonorsResult {
  const donorsById: Record<string, FigmaHtmlNode> = {};
  const donorsSnapshotById: Record<string, FigmaDonorSnapshot> = {};
  const boxes = options?.containerBoxes || [];
  const seen = new Set<string>();

  function walk(node: HtmlNode, parentId?: string): void {
    const id = node._key || `html-donor-${Object.keys(donorsById).length + 1}`;
    if (seen.has(id)) return;

    const tag = (node.tag || "div").toLowerCase();
    const text = (node.text || "").trim();
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;
    const role = inferRole(node);

    const w = extractCoord(node.style || "", "width") ?? 0;
    const h = extractCoord(node.style || "", "height") ?? 0;
    const x = extractCoord(node.style || "", "left") ?? 0;
    const y = extractCoord(node.style || "", "top") ?? 0;

    const shouldBeDonor =
      role === "image" ||
      role === "svg" ||
      (role === "action" && text) ||
      (role === "text" && text);

    if (shouldBeDonor) {
      seen.add(id);

      const clonedNode: FigmaHtmlNode = {
        tag: node.tag || "div",
        text: node.text || "",
        class: node.class || "",
        style: node.style || "",
        attributes: node.attributes ? { ...node.attributes } : {},
        children: Array.isArray(node.children)
          ? node.children.map((c) =>
              typeof c === "string" ? c : { ...c },
            )
          : [],
        _key: id,
        _isNew: true,
        _figma: {
          id,
          x,
          y,
          width: w,
          height: h,
          name: node.class || undefined,
        },
      };

      donorsById[id] = clonedNode;

      const enclosing = findEnclosingBox(x, y, w, h, boxes);

      const snapshot: FigmaDonorSnapshot = {
        id,
        tag: node.tag || "div",
        role,
        text: text || undefined,
        className: node.class || undefined,
        style: node.style || undefined,
        src:
          role === "image" ? node.attributes?.src || undefined : undefined,
        alt:
          role === "image" ? node.attributes?.alt || undefined : undefined,
        href:
          role === "action" ? node.attributes?.href || undefined : undefined,
        svgNode: role === "svg" ? extractSvgInnerNode(node) : undefined,
        x,
        y,
        w,
        h,
      };

      if (enclosing) {
        snapshot.boxStyle = enclosing.style;
        snapshot.boxClassName = enclosing.className;
        snapshot.boxW = enclosing.width;
        snapshot.boxH = enclosing.height;
        const pad = computePadding(enclosing, { x, y, w, h });
        if (pad) snapshot.boxPadding = pad;
      }

      if (role === "svg") {
        const hint = `${node.class || ""} ${node.attributes?.["aria-label"] || ""}`.toLowerCase();
        let kind = "icon";
        if (/search|поиск|magnif|lupa/.test(hint)) kind = "search";
        else if (/chevron|caret|arrow-down|expand|plus|minus|toggle/.test(hint))
          kind = "chevron";
        else if (/arrow|prev|next|slick|swiper/.test(hint)) kind = "arrow";
        else if (
          /tg|telegram|vk|youtube|insta|facebook|twitter|whatsapp|linkedin|tiktok|soc/.test(
            hint,
          )
        )
          kind = "social";
        else if (/star|rating/.test(hint)) kind = "star";
        else if (/check|tick/.test(hint)) kind = "check";
        else if (/logo|brand/.test(hint)) kind = "logo";
        snapshot.svgKind = kind;
      }

      donorsSnapshotById[id] = snapshot;
    }

    if (hasChildren) {
      for (const child of node.children!) {
        if (typeof child === "string") continue;
        walk(child, id);
      }
    }
  }

  for (const node of nodes) {
    walk(node);
  }

  return { donorsById, donorsSnapshotById };
}