import type { HtmlNode } from "@/types/HtmlNode";
import { cloneNodes, mergeInlineStyleWithNested } from "../nodeHelpers";
import { applySectionScopeModifiers, makeShortUid } from "../themeTokens";

export type SkeletonLayoutZoneRole =
  | "top-bar"
  | "header"
  | "hero"
  | "toolbar"
  | "sidebar-left"
  | "main"
  | "sidebar-right"
  | "below-fold"
  | "footer";

export interface SkeletonColumnSpec {
  role: "sidebar-left" | "main" | "sidebar-right";
  widthPct: number;
  sticky?: boolean;
}

export interface SkeletonLayoutOptions {
  skeletonId: string;
  containerMaxWidth: string;
  sidebarWidthPx: number;
  gapPx: number;
  stickySidebar: boolean;
  columns: SkeletonColumnSpec[];
}

export interface BlueprintZoneNodesEntry {
  zoneRole?: SkeletonLayoutZoneRole;
  nodes: HtmlNode[];
}

const COLUMN_ROLES = new Set<SkeletonLayoutZoneRole>([
  "sidebar-left",
  "main",
  "sidebar-right",
]);

function isScriptHtmlNode(node: HtmlNode): boolean {
  return (node.tag || "").toLowerCase() === "script";
}

function stripOuterSectionPaddingForColumn(node: HtmlNode): HtmlNode {
  const cloned = cloneNodes([node])[0];
  const tag = (cloned.tag || "").toLowerCase();
  if (tag === "section" || tag === "div" || tag === "aside") {
    cloned.style = mergeInlineStyleWithNested(
      cloned.style,
      "padding-top: 0px; padding-bottom: 0px; background: transparent; border-top: none; border-bottom: none;",
    );
    if (Array.isArray(cloned.children)) {
      for (const ch of cloned.children) {
        if (!ch || typeof ch === "string") continue;
        const classes = (ch.class || "").split(/\s+/).filter(Boolean);
        if (classes.includes("container")) {
          ch.style = mergeInlineStyleWithNested(
            ch.style,
            "width: 100%; max-width: 100%; padding-left: 0; padding-right: 0; margin: 0;",
          );
        }
      }
    }
  }
  return cloned;
}

function buildGridTemplateColumns(
  activeCols: SkeletonColumnSpec[],
  sidebarWidthPx: number,
): string {
  if (activeCols.length === 1) return "minmax(0, 1fr)";

  const hasNarrowSidebar = activeCols.some(
    (c) =>
      (c.role === "sidebar-left" || c.role === "sidebar-right") &&
      c.widthPct < 35,
  );

  if (hasNarrowSidebar) {
    return activeCols
      .map((col) => {
        if (col.role === "main") return "minmax(0, 1fr)";
        if (col.widthPct < 35) {
          const px = Math.max(200, Math.min(420, sidebarWidthPx));
          return `minmax(${Math.min(200, px)}px, ${px}px)`;
        }
        return `minmax(240px, ${col.widthPct}fr)`;
      })
      .join(" ");
  }

  return activeCols
    .map((col) => `minmax(260px, ${Math.max(15, col.widthPct)}fr)`)
    .join(" ");
}

export function composeSkeletonLayoutNodes(
  entries: BlueprintZoneNodesEntry[],
  skeleton?: SkeletonLayoutOptions | null,
): HtmlNode[] {
  if (!skeleton || !Array.isArray(skeleton.columns) || skeleton.columns.length < 2) {
    return entries.flatMap((e) => e.nodes);
  }

  const buckets: Record<"sidebar-left" | "main" | "sidebar-right", HtmlNode[]> = {
    "sidebar-left": [],
    main: [],
    "sidebar-right": [],
  };

  const beforeColumns: HtmlNode[] = [];
  const afterColumns: HtmlNode[] = [];
  const columnScripts: HtmlNode[] = [];
  let seenColumnZone = false;

  for (const entry of entries) {
    const role = entry.zoneRole;
    if (role && COLUMN_ROLES.has(role)) {
      seenColumnZone = true;
      const colKey = role as "sidebar-left" | "main" | "sidebar-right";
      for (const n of entry.nodes) {
        if (isScriptHtmlNode(n)) {
          columnScripts.push(n);
        } else {
          buckets[colKey].push(stripOuterSectionPaddingForColumn(n));
        }
      }
      continue;
    }

    if (
      role === "top-bar" ||
      role === "header" ||
      role === "hero" ||
      role === "toolbar"
    ) {
      beforeColumns.push(...entry.nodes);
    } else if (role === "below-fold" || role === "footer") {
      afterColumns.push(...entry.nodes);
    } else if (!seenColumnZone) {
      beforeColumns.push(...entry.nodes);
    } else {
      afterColumns.push(...entry.nodes);
    }
  }

  const activeCols = skeleton.columns.filter(
    (col) => buckets[col.role].length > 0,
  );

  if (activeCols.length < 2) {
    return entries.flatMap((e) => e.nodes);
  }

  const gridTemplate = buildGridTemplateColumns(
    activeCols,
    skeleton.sidebarWidthPx || 280,
  );
  const gapPx = Math.max(12, Math.min(48, skeleton.gapPx || 24));
  const maxW =
    skeleton.containerMaxWidth === "100%"
      ? "100%"
      : skeleton.containerMaxWidth || "1440px";

  const columnNodes: HtmlNode[] = activeCols.map((col) => {
    const isSticky = Boolean(col.sticky && skeleton.stickySidebar);
    const stickyCss = isSticky
      ? "position: sticky; top: 24px; align-self: start; @media (max-width: 1023px) { position: static; }"
      : "";

    return {
      tag: "div",
      text: "",
      class: `page-skeleton-col page-skeleton-col--${col.role}`,
      style: `min-width: 0; display: flex; flex-direction: column; gap: ${gapPx}px; box-sizing: border-box; ${stickyCss}`,
      attributes: { "data-skeleton-zone": col.role },
      children: buckets[col.role],
    };
  });

  const shellSection: HtmlNode = {
    tag: "section",
    text: "",
    class: "page-skeleton-shell",
    style:
      "width: 100%; padding: 32px 0px; background: var(--site-bg, #ffffff); color: var(--site-text, #0f172a); font-family: var(--site-font-body, sans-serif); box-sizing: border-box;",
    attributes: { "data-skeleton-id": skeleton.skeletonId },
    children: [
      {
        tag: "div",
        text: "",
        class: "page-skeleton-container container",
        style: `width: 100%; max-width: ${maxW}; margin: 0 auto; padding: 0 20px; box-sizing: border-box; @media (max-width: 639px) { padding: 0 12px; }`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "page-skeleton-grid",
            style: `display: grid; grid-template-columns: ${gridTemplate}; gap: ${gapPx}px; align-items: start; width: 100%; box-sizing: border-box; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 24px; }`,
            attributes: {},
            children: columnNodes,
          },
        ],
      },
    ],
  };

  const scopedShell = applySectionScopeModifiers([shellSection], makeShortUid());

  return [
    ...beforeColumns,
    ...scopedShell,
    ...columnScripts,
    ...afterColumns,
  ];
}