import type { HtmlNode } from "@/types/HtmlNode";
import { cloneNodes, mergeInlineStyleWithNested } from "../nodeHelpers";
import {
  applySectionScopeModifiers,
  getSlotContainerCss,
  makeShortUid,
  unwrapSlotContainers,
} from "../themeTokens";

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

export interface SkeletonSubLayoutNode {
  id: string;
  containerKind: "leaf" | "row" | "grid-2" | "stack" | "carousel";
  weight: number;
  isCompact?: boolean;
  children: SkeletonSubLayoutNode[];
}

export interface SkeletonLayoutOptions {
  skeletonId: string;
  containerMaxWidth: string;
  sidebarWidthPx: number;
  gapPx: number;
  stickySidebar: boolean;
  columns: SkeletonColumnSpec[];
  zoneTrees?: Partial<Record<SkeletonLayoutZoneRole, SkeletonSubLayoutNode>>;
}

export interface BlueprintZoneNodesEntry {
  zoneRole?: SkeletonLayoutZoneRole;
  zoneSlot?: string;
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
  if (tag === "section" || tag === "div" || tag === "aside" || tag === "form") {
    cloned.style = mergeInlineStyleWithNested(
      cloned.style,
      "padding-top: 0px; padding-bottom: 0px; background: transparent; border-top: none; border-bottom: none; min-width: 0; max-width: 100%;",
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
  } else if (tag === "li") {
    cloned.style = mergeInlineStyleWithNested(
      cloned.style,
      "list-style: none; width: 100%; min-width: 0; max-width: 100%;",
    );
  }
  return cloned;
}

function collectLeafIds(node: SkeletonSubLayoutNode): string[] {
  if (!node.children || node.children.length === 0) return [node.id];
  return node.children.flatMap(collectLeafIds);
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
          return `minmax(0, ${px}px)`;
        }
        return `minmax(0, ${col.widthPct}fr)`;
      })
      .join(" ");
  }

  return activeCols
    .map((col) => `minmax(0, ${Math.max(15, col.widthPct)}fr)`)
    .join(" ");
}

function renderSubTreeNode(
  node: SkeletonSubLayoutNode,
  slotBuckets: Map<string, HtmlNode[]>,
  gapPx: number,
): HtmlNode {
  if (!node.children || node.children.length === 0) {
    const slotNodes = slotBuckets.get(node.id) ?? [];
    if (slotNodes.length === 0) {
      return {
        tag: "div",
        text: "",
        class: "page-skeleton-slot page-skeleton-slot--empty",
        style: "min-width: 0; min-height: 1px; box-sizing: border-box;",
        attributes: { "data-skeleton-slot": node.id },
        children: [],
      };
    }

    return {
      tag: "div",
      text: "",
      class: "page-skeleton-slot",
      style: `min-width: 0; width: 100%; display: flex; flex-direction: column; gap: ${gapPx}px; list-style: none; box-sizing: border-box;`,
      attributes: { "data-skeleton-slot": node.id },
      children: slotNodes,
    };
  }

  const childNodes = node.children.map((ch) =>
    renderSubTreeNode(ch, slotBuckets, gapPx),
  );

  if (node.containerKind === "grid-2") {
    return {
      tag: "div",
      text: "",
      class: "page-skeleton-subgrid",
      style: `display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: ${gapPx}px; align-items: start; width: 100%; box-sizing: border-box; @media (max-width: 639px) { grid-template-columns: 1fr; }`,
      attributes: { "data-skeleton-slot": node.id },
      children: childNodes,
    };
  }

  if (node.containerKind === "stack") {
    return {
      tag: "div",
      text: "",
      class: "page-skeleton-substack",
      style: `display: flex; flex-direction: column; gap: ${gapPx}px; width: 100%; min-width: 0; box-sizing: border-box;`,
      attributes: { "data-skeleton-slot": node.id },
      children: childNodes,
    };
  }

  const subTemplate = node.children
    .map((c) => `minmax(0, ${Math.max(10, c.weight)}fr)`)
    .join(" ");

  return {
    tag: "div",
    text: "",
    class: "page-skeleton-subgrid",
    style: `display: grid; grid-template-columns: ${subTemplate}; gap: ${gapPx}px; align-items: start; width: 100%; box-sizing: border-box; @media (max-width: 639px) { grid-template-columns: 1fr; }`,
    attributes: { "data-skeleton-slot": node.id },
    children: childNodes,
  };
}

function buildZoneVisualNodes(
  entries: BlueprintZoneNodesEntry[],
  subTree: SkeletonSubLayoutNode | undefined,
  gapPx: number,
  insideColumnShell: boolean,
  scriptSink: HtmlNode[],
): HtmlNode[] {
  const hasSplit = Boolean(
    subTree && subTree.children && subTree.children.length > 0,
  );

  if (!hasSplit || !subTree) {
    const out: HtmlNode[] = [];
    for (const entry of entries) {
      for (const n of entry.nodes) {
        if (isScriptHtmlNode(n)) {
          scriptSink.push(n);
        } else {
          out.push(insideColumnShell ? stripOuterSectionPaddingForColumn(n) : n);
        }
      }
    }
    return out;
  }

  const leafIds = collectLeafIds(subTree);
  const firstLeafId = leafIds[0] ?? subTree.id;
  const slotBuckets = new Map<string, HtmlNode[]>();

  for (const entry of entries) {
    const targetSlot =
      entry.zoneSlot && leafIds.includes(entry.zoneSlot)
        ? entry.zoneSlot
        : firstLeafId;
    const bucket = slotBuckets.get(targetSlot) ?? [];
    for (const n of entry.nodes) {
      if (isScriptHtmlNode(n)) {
        scriptSink.push(n);
      } else {
        bucket.push(stripOuterSectionPaddingForColumn(n));
      }
    }
    slotBuckets.set(targetSlot, bucket);
  }

  return [renderSubTreeNode(subTree, slotBuckets, gapPx)];
}

function wrapStandaloneSplitZone(
  zoneRole: SkeletonLayoutZoneRole,
  zoneNodes: HtmlNode[],
  skeleton: SkeletonLayoutOptions,
): HtmlNode[] {
  const maxW =
    skeleton.containerMaxWidth === "100%"
      ? "100%"
      : skeleton.containerMaxWidth || "1440px";

  const shell: HtmlNode = {
    tag: "section",
    text: "",
    class: "page-skeleton-shell",
    style:
      "width: 100%; padding: 32px 0px; background: var(--site-bg, #ffffff); color: var(--site-text, #0f172a); font-family: var(--site-font-body, sans-serif); box-sizing: border-box;",
    attributes: {
      "data-skeleton-id": skeleton.skeletonId,
      "data-skeleton-zone": zoneRole,
    },
    children: [
      {
        tag: "div",
        text: "",
        class: "page-skeleton-container container",
        style: `width: 100%; max-width: ${maxW}; margin: 0 auto; padding: 0 20px; box-sizing: border-box; @media (max-width: 639px) { padding: 0 12px; }`,
        attributes: {},
        children: zoneNodes,
      },
    ],
  };

  return applySectionScopeModifiers([shell], makeShortUid());
}

function renderSequentialEntries(
  entries: BlueprintZoneNodesEntry[],
  skeleton: SkeletonLayoutOptions,
  gapPx: number,
  scriptSink: HtmlNode[],
): HtmlNode[] {
  if (entries.length === 0) return [];

  const groups: Array<{
    role: SkeletonLayoutZoneRole;
    items: BlueprintZoneNodesEntry[];
  }> = [];

  for (const entry of entries) {
    const role = entry.zoneRole ?? "main";
    const last = groups[groups.length - 1];
    if (last && last.role === role) {
      last.items.push(entry);
    } else {
      groups.push({ role, items: [entry] });
    }
  }

  const out: HtmlNode[] = [];
  for (const grp of groups) {
    const subTree = skeleton.zoneTrees?.[grp.role];
    const hasSplit = Boolean(
      subTree && subTree.children && subTree.children.length > 0,
    );
    const built = buildZoneVisualNodes(
      grp.items,
      subTree,
      gapPx,
      false,
      scriptSink,
    );
    if (built.length === 0) continue;
    if (hasSplit) {
      out.push(...wrapStandaloneSplitZone(grp.role, built, skeleton));
    } else {
      out.push(...built);
    }
  }
  return out;
}

export function composeSkeletonLayoutNodes(
  entries: BlueprintZoneNodesEntry[],
  skeleton?: SkeletonLayoutOptions | null,
): HtmlNode[] {
  if (!skeleton) {
    return entries.flatMap((e) => e.nodes);
  }

  const gapPx = Math.max(12, Math.min(48, skeleton.gapPx || 24));
  const hasAnySplitZone = Boolean(
    skeleton.zoneTrees &&
      Object.values(skeleton.zoneTrees).some(
        (t) => t && t.children && t.children.length > 0,
      ),
  );
  const hasMultiOuterCols =
    Array.isArray(skeleton.columns) && skeleton.columns.length >= 2;

  if (!hasMultiOuterCols && !hasAnySplitZone) {
    return entries.flatMap((e) => e.nodes);
  }

  const allScripts: HtmlNode[] = [];

  if (!hasMultiOuterCols) {
    const seq = renderSequentialEntries(entries, skeleton, gapPx, allScripts);
    return [...seq, ...allScripts];
  }

  const buckets: Record<
    "sidebar-left" | "main" | "sidebar-right",
    BlueprintZoneNodesEntry[]
  > = {
    "sidebar-left": [],
    main: [],
    "sidebar-right": [],
  };

  const beforeColumns: BlueprintZoneNodesEntry[] = [];
  const afterColumns: BlueprintZoneNodesEntry[] = [];
  let seenColumnZone = false;

  for (const entry of entries) {
    const role = entry.zoneRole;
    if (role && COLUMN_ROLES.has(role)) {
      seenColumnZone = true;
      buckets[role as "sidebar-left" | "main" | "sidebar-right"].push(entry);
      continue;
    }

    if (
      role === "top-bar" ||
      role === "header" ||
      role === "hero" ||
      role === "toolbar"
    ) {
      beforeColumns.push(entry);
    } else if (role === "below-fold" || role === "footer") {
      afterColumns.push(entry);
    } else if (!seenColumnZone) {
      beforeColumns.push(entry);
    } else {
      afterColumns.push(entry);
    }
  }

  const activeCols = skeleton.columns.filter(
    (col) => buckets[col.role].length > 0,
  );

  const beforeNodes = renderSequentialEntries(
    beforeColumns,
    skeleton,
    gapPx,
    allScripts,
  );
  const afterNodes = renderSequentialEntries(
    afterColumns,
    skeleton,
    gapPx,
    allScripts,
  );

  if (activeCols.length < 2) {
    const colEntries = activeCols.flatMap((col) => buckets[col.role]);
    const middleNodes = renderSequentialEntries(
      colEntries,
      skeleton,
      gapPx,
      allScripts,
    );
    return [...beforeNodes, ...middleNodes, ...afterNodes, ...allScripts];
  }

  const gridTemplate = buildGridTemplateColumns(
    activeCols,
    skeleton.sidebarWidthPx || 280,
  );
  const maxW =
    skeleton.containerMaxWidth === "100%"
      ? "100%"
      : skeleton.containerMaxWidth || "1440px";

  const columnNodes: HtmlNode[] = activeCols.map((col) => {
    const isSticky = Boolean(col.sticky && skeleton.stickySidebar);
    const stickyCss = isSticky
      ? "position: sticky; top: 24px; align-self: start; @media (max-width: 639px) { position: static; }"
      : "";

    const colChildren = unwrapSlotContainers(
      buildZoneVisualNodes(
        buckets[col.role],
        skeleton.zoneTrees?.[col.role],
        gapPx,
        true,
        allScripts,
      ),
    );

    return {
      tag: "div",
      text: "",
      class: `page-skeleton-col page-skeleton-col--${col.role}`,
      style: `${getSlotContainerCss()} display: flex; flex-direction: column; gap: ${gapPx}px; ${stickyCss}`,
      attributes: { "data-skeleton-zone": col.role },
      children: colChildren,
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
            style: `display: grid; grid-template-columns: ${gridTemplate}; gap: ${gapPx}px; align-items: start; width: 100%; box-sizing: border-box; @media (max-width: 639px) { grid-template-columns: 1fr; gap: 20px; }`,
            attributes: {},
            children: columnNodes,
          },
        ],
      },
    ],
  };

  const scopedShell = applySectionScopeModifiers([shellSection], makeShortUid());

  return [...beforeNodes, ...scopedShell, ...afterNodes, ...allScripts];
}