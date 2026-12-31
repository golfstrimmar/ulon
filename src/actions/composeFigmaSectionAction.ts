"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import { applySectionScopeModifiers, makeShortUid } from "./ai/themeTokens";
import { findNodeByClass, mergeInlineStyleWithNested } from "./ai/nodeHelpers";
import type {
  AiLayoutGroup,
  AiSlotBinding,
} from "./generateWireframeLayoutAction";
import {
  hydrateLibraryTemplateInternal,
  type FigmaDonorSnapshot,
} from "./hydrateWireframeLibraryAction";

export interface ComposeContainerBoxInput {
  id: string;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  style: string;
  className: string;
}

export interface ComposeFigmaSectionParams {
  sectionName: string;
  sectionStyle?: string;
  sectionClass?: string;
  groups: AiLayoutGroup[];
  donorsById: Record<
    string,
    HtmlNode & {
      _figma?: {
        x?: number;
        y?: number;
        width?: number;
        height?: number;
        id?: string;
      };
    }
  >;
  donorsSnapshotById: Record<string, FigmaDonorSnapshot>;
  containerBoxes: ComposeContainerBoxInput[];
  /** Если передан, гидратируются только разрешённые шаблоны (включая preset-маппинг) */
  allowedTemplateIds?: string[];
}

export interface ComposeFigmaSectionResult {
  success: boolean;
  nodes?: HtmlNode[];
  stats?: {
    customGroupsCount: number;
    hydratedLibraries: string[];
    totalOutputNodes: number;
  };
  error?: string;
}

interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PRESET_TO_TEMPLATE: Record<string, string> = {
  "header-menu": "features/header-menu",
  "menu-horisontal-active-point": "features/menu-horisontal",
  "search-f": "inputs/search-f",
  "search-small": "inputs/search-small",
};

function getNodeBBox(node: HtmlNode): BBox | null {
  const f = (
    node as {
      _figma?: { x?: number; y?: number; width?: number; height?: number };
    }
  )._figma;
  if (
    !f ||
    typeof f.x !== "number" ||
    typeof f.y !== "number" ||
    typeof f.width !== "number" ||
    typeof f.height !== "number"
  ) {
    return null;
  }
  return { x: f.x, y: f.y, w: Math.max(0, f.width), h: Math.max(0, f.height) };
}

function unionBBoxes(boxes: BBox[]): BBox | null {
  if (boxes.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  }
  return {
    x: minX,
    y: minY,
    w: Math.max(1, maxX - minX),
    h: Math.max(1, maxY - minY),
  };
}

function computePadding(outer: BBox, inner: BBox): string {
  let pt = Math.max(0, Math.round(inner.y - outer.y));
  let pb = Math.max(0, Math.round(outer.y + outer.h - (inner.y + inner.h)));
  let pl = Math.max(0, Math.round(inner.x - outer.x));
  let pr = Math.max(0, Math.round(outer.x + outer.w - (inner.x + inner.w)));
  if (Math.abs(pt - pb) <= 2) pt = pb = Math.round((pt + pb) / 2);
  if (Math.abs(pl - pr) <= 2) pl = pr = Math.round((pl + pr) / 2);
  if (pt === 0 && pr === 0 && pb === 0 && pl === 0) return "";
  if (pt === pb && pl === pr) {
    return pt === pl ? `${pt}px` : `${pt}px ${pl}px`;
  }
  return `${pt}px ${pr}px ${pb}px ${pl}px`;
}

function isEmptyVisualBoxDonor(node: HtmlNode): boolean {
  const tag = (node.tag || "").toLowerCase();
  if (tag !== "div") return false;
  if ((node.text || "").trim()) return false;
  if (Array.isArray(node.children) && node.children.length > 0) return false;
  const cls = (node.class || "").split(/\s+/);
  if (cls.includes("img-box") || cls.includes("svg-wrapper")) return false;
  return Boolean((node.style || "").trim());
}

function computeRowColGaps(
  boxes: BBox[],
  direction: "row" | "column" | "wrap",
): {
  gapCss: string;
  justifyCss: string;
  alignCss: string;
  gridColMinPx: number;
} {
  if (boxes.length < 2) {
    return {
      gapCss: "",
      justifyCss: "",
      alignCss: direction === "row" ? "align-items: center;" : "",
      gridColMinPx: boxes[0] ? Math.max(180, Math.round(boxes[0].w)) : 240,
    };
  }

  if (direction === "row") {
    const sorted = [...boxes].sort((a, b) => a.x - b.x);
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const g = sorted[i].x - (sorted[i - 1].x + sorted[i - 1].w);
      if (g >= 0) gaps.push(Math.round(g));
    }
    const maxGap = gaps.length > 0 ? Math.max(...gaps) : 16;
    const minGap = gaps.length > 0 ? Math.min(...gaps) : 16;
    const useSpaceBetween = maxGap > 120 && maxGap > minGap * 2.5;
    const avgGap =
      gaps.length > 0
        ? Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length)
        : 16;

    const centersY = sorted.map((b) => b.y + b.h / 2);
    const maxCenterDiff = Math.max(...centersY) - Math.min(...centersY);
    const alignCss =
      maxCenterDiff <= 8 ? "align-items: center;" : "align-items: flex-start;";

    return {
      gapCss: `gap: ${Math.max(8, Math.min(48, useSpaceBetween ? minGap : avgGap))}px;`,
      justifyCss: useSpaceBetween ? "justify-content: space-between;" : "",
      alignCss,
      gridColMinPx: 240,
    };
  }

  if (direction === "column") {
    const sorted = [...boxes].sort((a, b) => a.y - b.y);
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const g = sorted[i].y - (sorted[i - 1].y + sorted[i - 1].h);
      if (g >= 0) gaps.push(Math.round(g));
    }
    const avgGap =
      gaps.length > 0
        ? Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length)
        : 12;

    const centersX = sorted.map((b) => b.x + b.w / 2);
    const leftsX = sorted.map((b) => b.x);
    const centerSpread = Math.max(...centersX) - Math.min(...centersX);
    const leftSpread = Math.max(...leftsX) - Math.min(...leftsX);
    const alignCss =
      centerSpread <= 8 && leftSpread > 12
        ? "align-items: center; text-align: center;"
        : "align-items: flex-start;";

    return {
      gapCss: `gap: ${Math.max(6, Math.min(64, avgGap))}px;`,
      justifyCss: "",
      alignCss,
      gridColMinPx: 240,
    };
  }

  const avgW = Math.round(
    boxes.reduce((s, b) => s + b.w, 0) / Math.max(1, boxes.length),
  );
  return {
    gapCss: "gap: 20px;",
    justifyCss: "",
    alignCss: "align-items: stretch;",
    gridColMinPx: Math.max(180, Math.min(420, avgW || 240)),
  };
}

function stripTextBgForButton(node: HtmlNode): HtmlNode {
  const tag = (node.tag || "").toLowerCase();
  const nextTag = tag === "p" || tag.startsWith("h") ? "span" : node.tag;
  const cleanedStyle = (node.style || "")
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s && !/^(?:background|background-color)\s*:/i.test(s))
    .join("; ");
  return {
    ...node,
    tag: nextTag,
    style: cleanedStyle ? `${cleanedStyle};` : "",
  };
}

/**
 * Разбивает элементы в наборе на горизонтальные строки (bands), только если они
 * реально лежат на одном уровне по Y и не накладываются по X.
 */
function groupItemsIntoHorizontalBands(
  items: Array<{ node: HtmlNode; bbox: BBox | null }>,
  rowClass: string,
): { children: HtmlNode[]; bandBoxes: BBox[] } {
  const sorted = [...items].sort((a, b) => {
    if (!a.bbox || !b.bbox) return 0;
    const dy = a.bbox.y - b.bbox.y;
    return Math.abs(dy) > 8 ? dy : a.bbox.x - b.bbox.x;
  });

  const bands: Array<{
    minY: number;
    maxY: number;
    items: Array<{ node: HtmlNode; bbox: BBox | null }>;
  }> = [];

  for (const item of sorted) {
    if (!item.bbox) {
      bands.push({ minY: 0, maxY: 0, items: [item] });
      continue;
    }
    const nTop = item.bbox.y;
    const nBottom = item.bbox.y + Math.max(1, item.bbox.h);
    const nLeft = item.bbox.x;
    const nRight = item.bbox.x + Math.max(1, item.bbox.w);

    const match = bands.find((b) => {
      if (b.maxY === 0 && b.minY === 0) return false;
      const yOverlap = Math.min(b.maxY, nBottom) - Math.max(b.minY, nTop);
      const sameLineByY = yOverlap > 4 || Math.abs(b.minY - nTop) <= 8;
      if (!sameLineByY) return false;

      // Не объединяем в один ряд элементы, если они перекрываются по X (например, фон/наложение)
      const overlapsX = b.items.some((existing) => {
        if (!existing.bbox) return false;
        const xOv =
          Math.min(existing.bbox.x + Math.max(1, existing.bbox.w), nRight) -
          Math.max(existing.bbox.x, nLeft);
        return xOv > 8;
      });
      return !overlapsX;
    });

    if (match) {
      match.items.push(item);
      match.minY = Math.min(match.minY, nTop);
      match.maxY = Math.max(match.maxY, nBottom);
    } else {
      bands.push({ minY: nTop, maxY: nBottom, items: [item] });
    }
  }

  const bandBoxes: BBox[] = [];
  const children: HtmlNode[] = bands.map((band) => {
    band.items.sort((a, b) => (a.bbox?.x ?? 0) - (b.bbox?.x ?? 0));
    const itemBoxes = band.items
      .map((i) => i.bbox)
      .filter((b): b is BBox => b !== null);
    const bandUnion = unionBBoxes(itemBoxes);
    if (bandUnion) bandBoxes.push(bandUnion);

    if (band.items.length === 1) {
      return band.items[0].node;
    }

    const { gapCss, justifyCss, alignCss } = computeRowColGaps(
      itemBoxes,
      "row",
    );
    return {
      tag: "div",
      text: "",
      class: rowClass,
      style: `display: flex; flex-direction: row; flex-wrap: wrap; width: 100%; ${gapCss} ${justifyCss} ${alignCss} box-sizing: border-box;`,
      attributes: {},
      children: band.items.map((i) => i.node),
    };
  });

  return { children, bandBoxes };
}

export async function composeFigmaSectionAction(
  params: ComposeFigmaSectionParams,
): Promise<ComposeFigmaSectionResult> {
  try {
    const {
      sectionStyle = "",
      sectionClass = "",
      groups,
      donorsById,
      donorsSnapshotById,
      containerBoxes,
    } = params;

    if (!Array.isArray(groups) || groups.length === 0) {
      return { success: false, error: "Нет групп разметки от Этапа 1" };
    }

    const childrenByParent = new Map<string, AiLayoutGroup[]>();
    for (const g of groups) {
      const pid = g.parentId || "";
      const list = childrenByParent.get(pid) || [];
      list.push(g);
      childrenByParent.set(pid, list);
    }

    const collectSubtreeDonorIds = (group: AiLayoutGroup): string[] => {
      const ids = [...(group.childDonorIds || [])];
      const subGroups = childrenByParent.get(group.id) || [];
      for (const sg of subGroups) {
        ids.push(...collectSubtreeDonorIds(sg));
      }
      return ids;
    };

    const allowedTemplateSet = Array.isArray(params.allowedTemplateIds)
      ? new Set(params.allowedTemplateIds.map((id) => id.trim()).filter(Boolean))
      : null;

    const resolveEffectiveTemplateId = (group: AiLayoutGroup): string => {
      if (
        group.libraryTemplateId &&
        group.libraryTemplateId !== "none" &&
        group.libraryConfidence !== "none"
      ) {
        if (!allowedTemplateSet || allowedTemplateSet.has(group.libraryTemplateId)) {
          return group.libraryTemplateId;
        }
        return "none";
      }
      if (group.componentPreset && PRESET_TO_TEMPLATE[group.componentPreset]) {
        const presetTpl = PRESET_TO_TEMPLATE[group.componentPreset];
        if (!allowedTemplateSet || allowedTemplateSet.has(presetTpl)) {
          return presetTpl;
        }
      }
      return "none";
    };

    const consumedContainerBoxIds = new Set<string>();
    const findEnclosingContainerBox = (
      contentBox: BBox | null,
    ): ComposeContainerBoxInput | null => {
      if (!contentBox) return null;
      const tol = 8;
      const matches = containerBoxes
        .filter((cb) => {
          if (consumedContainerBoxIds.has(cb.id)) return false;
          return (
            contentBox.x >= cb.x - tol &&
            contentBox.y >= cb.y - tol &&
            contentBox.x + contentBox.w <= cb.x + cb.width + tol &&
            contentBox.y + contentBox.h <= cb.y + cb.height + tol
          );
        })
        .sort((a, b) => a.width * a.height - b.width * b.height);

      if (matches[0]) {
        consumedContainerBoxIds.add(matches[0].id);
        return matches[0];
      }
      return null;
    };

    const hydratedLibraries: string[] = [];
    const hoistedScripts: HtmlNode[] = [];
    const seenScriptSigs = new Set<string>();
    let customGroupsCount = 0;

    const pushScripts = (list: HtmlNode[]) => {
      for (const scr of list) {
        if ((scr.tag || "").toLowerCase() !== "script") continue;
        const sig = (scr.text || "").slice(0, 90);
        if (sig && !seenScriptSigs.has(sig)) {
          seenScriptSigs.add(sig);
          hoistedScripts.push(scr);
        }
      }
    };

    const layoutItemsIntoBands = (
      rawLeafNodes: HtmlNode[],
      prebuiltItems: Array<{ node: HtmlNode; bbox: BBox | null }> = [],
      rowClass = "figma-band-row",
    ) => {
      const contentList: Array<{ node: HtmlNode; bbox: BBox | null }> = [];
      const bgCandidates: Array<{ node: HtmlNode; bbox: BBox }> = [];

      for (const leaf of rawLeafNodes) {
        const b = getNodeBBox(leaf);
        if (
          isEmptyVisualBoxDonor(leaf) &&
          b &&
          (rawLeafNodes.length > 1 || prebuiltItems.length > 0)
        ) {
          bgCandidates.push({ node: leaf, bbox: b });
        } else {
          contentList.push({ node: leaf, bbox: b });
        }
      }

      for (const pre of prebuiltItems) {
        contentList.push(pre);
      }

      const contentBoxes = contentList
        .map((c) => c.bbox)
        .filter((b): b is BBox => b !== null);
      const contentUnion = unionBBoxes(contentBoxes);

      let outerBoxStyle = "";
      let outerBox: BBox | null = null;
      for (const bg of bgCandidates) {
        if (
          contentUnion &&
          contentUnion.x >= bg.bbox.x - 6 &&
          contentUnion.y >= bg.bbox.y - 6 &&
          contentUnion.x + contentUnion.w <= bg.bbox.x + bg.bbox.w + 6 &&
          contentUnion.y + contentUnion.h <= bg.bbox.y + bg.bbox.h + 6
        ) {
          outerBoxStyle = bg.node.style || "";
          outerBox = bg.bbox;
        } else {
          contentList.push({ node: bg.node, bbox: bg.bbox });
        }
      }

      const enclosing = findEnclosingContainerBox(contentUnion);
      if (!outerBox && enclosing) {
        outerBoxStyle = enclosing.style;
        outerBox = {
          x: enclosing.x,
          y: enclosing.y,
          w: enclosing.width,
          h: enclosing.height,
        };
      }

      const { children, bandBoxes } = groupItemsIntoHorizontalBands(
        contentList,
        rowClass,
      );

      const { gapCss, alignCss } = computeRowColGaps(bandBoxes, "column");
      const padCss =
        outerBox && contentUnion ? computePadding(outerBox, contentUnion) : "";

      return {
        children,
        outerBox,
        contentUnion,
        outerBoxStyle,
        gapCss,
        alignCss,
        padCss,
      };
    };

    const buildGroupNodes = async (
      group: AiLayoutGroup,
      isRoot = false,
    ): Promise<{ nodes: HtmlNode[]; bbox: BBox | null }> => {
      const tplId = resolveEffectiveTemplateId(group);

      // ── Ветка А: Библиотечный шаблон (Stage 1 match + Stage 2 donors/styles) ──
      if (tplId !== "none") {
        const subGroups = childrenByParent.get(group.id) || [];
        const hasNestedSubgroups = subGroups.length > 0;
        const useDirectIdsOnly =
          hasNestedSubgroups &&
          (tplId === "features/row-img-left" || tplId === "sections/tabs");

        const relevantDonorIds = useDirectIdsOnly
          ? group.childDonorIds || []
          : collectSubtreeDonorIds(group);
        const allSubtreeDonorIds = collectSubtreeDonorIds(group);

        const scopedDonors: Record<string, FigmaDonorSnapshot> = {};
        const bboxes: BBox[] = [];

        for (const did of allSubtreeDonorIds) {
          const dn = donorsById[did];
          const b = dn ? getNodeBBox(dn) : null;
          if (b) bboxes.push(b);
        }
        for (const did of relevantDonorIds) {
          if (donorsSnapshotById[did]) {
            scopedDonors[did] = donorsSnapshotById[did];
          }
        }

        const union = unionBBoxes(bboxes);
        const enclosingBox = !isRoot ? findEnclosingContainerBox(union) : null;

        let bindings: AiSlotBinding[] = (group.slotBindings || []).filter(
          (sb) => sb.donorIds.length > 0,
        );
        if (bindings.length === 0 && relevantDonorIds.length > 0) {
          const svgIds = relevantDonorIds.filter(
            (id) => scopedDonors[id]?.role === "svg",
          );
          const textIds = relevantDonorIds.filter(
            (id) =>
              scopedDonors[id]?.role === "text" ||
              scopedDonors[id]?.role === "action",
          );
          const imgIds = relevantDonorIds.filter(
            (id) => scopedDonors[id]?.role === "image",
          );
          if (tplId === "features/soc" || tplId === "soc") {
            bindings =
              svgIds.length > 0 ? [{ slot: "icons", donorIds: svgIds }] : [];
          } else {
            bindings = [
              ...(textIds.length > 0
                ? [{ slot: "menu_items", donorIds: textIds }]
                : []),
              ...(imgIds.length > 0
                ? [{ slot: "images", donorIds: imgIds }]
                : []),
            ];
          }
        }

        const hydrated = await hydrateLibraryTemplateInternal({
          templateId: tplId,
          slotBindings: bindings,
          donorsById: scopedDonors,
          gridColumns: group.gridColumns,
          activeDonorId: group.activeDonorId || undefined,
          containerBoxStyle: enclosingBox?.style,
        });

        if (hydrated.success && hydrated.nodes && hydrated.nodes.length > 0) {
          hydratedLibraries.push(tplId);
          pushScripts(hydrated.nodes);
          const visualNodes = hydrated.nodes.filter(
            (n) => (n.tag || "").toLowerCase() !== "script",
          );

          // Для features/row-img-left при наличии вложенных дочерних групп (например ul-li-ul, soc в футере)
          // монтируем их внутрь правой колонки .row-img-left__col вместе с плоскими правыми элементами.
          if (tplId === "features/row-img-left" && hasNestedSubgroups) {
            const leftUsedIds = new Set(
              bindings
                .filter((b) => b.slot === "image" || b.slot === "row_bg")
                .flatMap((b) => b.donorIds),
            );
            const builtSubGroups = await Promise.all(
              subGroups.map((sg) => buildGroupNodes(sg, false)),
            );

            const consumedBySub = new Set<string>();
            for (const sg of subGroups) {
              for (const id of collectSubtreeDonorIds(sg)) {
                consumedBySub.add(id);
              }
            }

            const flatRightNodes = (group.childDonorIds || [])
              .filter(
                (id) => !leftUsedIds.has(id) && !consumedBySub.has(id),
              )
              .map((id) => donorsById[id])
              .filter((n): n is NonNullable<typeof n> => Boolean(n));

            const prebuiltSubItems: Array<{
              node: HtmlNode;
              bbox: BBox | null;
            }> = [];
            for (const sub of builtSubGroups) {
              for (const n of sub.nodes) {
                prebuiltSubItems.push({ node: n, bbox: sub.bbox });
              }
            }

            const textCol = findNodeByClass(visualNodes, "row-img-left__col");
            if (
              textCol &&
              (flatRightNodes.length > 0 || prebuiltSubItems.length > 0)
            ) {
              const builtRight = layoutItemsIntoBands(
                flatRightNodes,
                prebuiltSubItems,
                "row-img-left__row",
              );
              const colPatch = [
                builtRight.gapCss,
                "justify-content: flex-start;",
              ]
                .filter(Boolean)
                .join(" ");
              if (colPatch) {
                textCol.style = mergeInlineStyleWithNested(
                  textCol.style,
                  colPatch,
                );
              }
              textCol.children = builtRight.children;
            }
          }

          // Для cards/cards-grid заполняем каждую пустую <li>-оболочку живыми Figma-нодами этой карточки
          if (tplId === "cards/cards-grid") {
            const cardBindings = bindings.filter((b) =>
              /^card_\d+_nodes$/.test(b.slot),
            );
            const ulRoot = visualNodes.find(
              (n) => (n.tag || "").toLowerCase() === "ul",
            );
            if (
              ulRoot &&
              Array.isArray(ulRoot.children) &&
              cardBindings.length > 0
            ) {
              const cardBBoxes: BBox[] = [];

              ulRoot.children = ulRoot.children.map((liNode, idx) => {
                if (typeof liNode === "string") return liNode;
                const donorIds = cardBindings[idx]?.donorIds || [];
                const rawCardNodes = donorIds
                  .map((id) => donorsById[id])
                  .filter((n): n is NonNullable<typeof n> => Boolean(n));
                if (rawCardNodes.length === 0) return liNode;

                const builtCard = layoutItemsIntoBands(
                  rawCardNodes,
                  [],
                  "cards-grid__row",
                );
                const effectiveCardBox =
                  builtCard.outerBox || builtCard.contentUnion;
                if (effectiveCardBox) {
                  cardBBoxes.push(effectiveCardBox);
                }

                const liPatch = [
                  builtCard.outerBoxStyle,
                  builtCard.gapCss,
                  builtCard.alignCss,
                  builtCard.padCss ? `padding: ${builtCard.padCss};` : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return {
                  ...liNode,
                  style: liPatch
                    ? mergeInlineStyleWithNested(liNode.style, liPatch)
                    : liNode.style,
                  children: builtCard.children,
                };
              });

              if (cardBBoxes.length >= 2) {
                const sortedByY = [...cardBBoxes].sort((a, b) => a.y - b.y);
                const rows: BBox[][] = [];
                for (const cb of sortedByY) {
                  const row = rows.find((r) => {
                    const top = r[0].y;
                    const bottom = r[0].y + r[0].h;
                    const overlap =
                      Math.min(bottom, cb.y + cb.h) - Math.max(top, cb.y);
                    return overlap > 10 || Math.abs(top - cb.y) <= 20;
                  });
                  if (row) row.push(cb);
                  else rows.push([cb]);
                }

                const colGaps: number[] = [];
                for (const r of rows) {
                  if (r.length < 2) continue;
                  r.sort((a, b) => a.x - b.x);
                  for (let i = 1; i < r.length; i++) {
                    const g = Math.round(r[i].x - (r[i - 1].x + r[i - 1].w));
                    if (g >= 0 && g <= 160) colGaps.push(g);
                  }
                }

                const rowGaps: number[] = [];
                if (rows.length >= 2) {
                  const rowBounds = rows.map((r) => ({
                    minY: Math.min(...r.map((b) => b.y)),
                    maxY: Math.max(...r.map((b) => b.y + b.h)),
                  }));
                  for (let i = 1; i < rowBounds.length; i++) {
                    const g = Math.round(
                      rowBounds[i].minY - rowBounds[i - 1].maxY,
                    );
                    if (g >= 0 && g <= 160) rowGaps.push(g);
                  }
                }

                const colGap =
                  colGaps.length > 0
                    ? Math.round(
                        colGaps.reduce((s, v) => s + v, 0) / colGaps.length,
                      )
                    : 24;
                const rowGap =
                  rowGaps.length > 0
                    ? Math.round(
                        rowGaps.reduce((s, v) => s + v, 0) / rowGaps.length,
                      )
                    : colGap;

                ulRoot.style = mergeInlineStyleWithNested(
                  ulRoot.style,
                  `gap: ${rowGap}px ${colGap}px;`,
                );
              }
            }
          }

          // Для sections/tabs наполняем активную вкладку живыми нодами и вложенными группами
          if (
            tplId === "sections/tabs" ||
            tplId === "sections/tabs-horisontal"
          ) {
            const tabButtonIds = new Set<string>();
            for (const b of bindings) {
              if (
                b.slot === "tab_labels" ||
                /^tab_\d+_(?:icon|box)$/.test(b.slot)
              ) {
                for (const id of b.donorIds) tabButtonIds.add(id);
              }
            }

            const contentSubGroups = subGroups.filter((sg) => {
              const sgIds = collectSubtreeDonorIds(sg);
              return (
                sgIds.length > 0 && !sgIds.every((id) => tabButtonIds.has(id))
              );
            });

            const consumedBySubgroups = new Set<string>();
            for (const sg of contentSubGroups) {
              for (const id of collectSubtreeDonorIds(sg)) {
                consumedBySubgroups.add(id);
              }
            }

            const builtSubGroups = await Promise.all(
              contentSubGroups.map((sg) => buildGroupNodes(sg, false)),
            );
            const prebuiltPaneItems: Array<{
              node: HtmlNode;
              bbox: BBox | null;
            }> = [];
            for (const sub of builtSubGroups) {
              for (const n of sub.nodes) {
                prebuiltPaneItems.push({ node: n, bbox: sub.bbox });
              }
            }

            const paneBindingIds = bindings
              .filter(
                (b) =>
                  b.slot === "tab_pane_nodes" || b.slot === "tab_contents",
              )
              .flatMap((b) => b.donorIds);
            const rawPaneIds =
              paneBindingIds.length > 0
                ? paneBindingIds
                : allSubtreeDonorIds.filter((id) => !tabButtonIds.has(id));

            const leftoverPaneNodes = Array.from(new Set(rawPaneIds))
              .filter(
                (id) => !tabButtonIds.has(id) && !consumedBySubgroups.has(id),
              )
              .map((id) => donorsById[id])
              .filter((n): n is NonNullable<typeof n> => Boolean(n));

            if (
              leftoverPaneNodes.length > 0 ||
              prebuiltPaneItems.length > 0
            ) {
              const paneLayout = layoutItemsIntoBands(
                leftoverPaneNodes,
                prebuiltPaneItems,
                "tabs__pane-row",
              );

              const contentWrap =
                findNodeByClass(visualNodes, "tabs__content") ||
                findNodeByClass(visualNodes, "tabsG__content");
              const panes = Array.isArray(contentWrap?.children)
                ? contentWrap.children.filter(
                    (c): c is HtmlNode => typeof c !== "string",
                  )
                : [];
              const activePane =
                panes.find((p) =>
                  (p.class || "").split(/\s+/).includes("_is-active"),
                ) || panes[0];

              if (activePane && paneLayout.children.length > 0) {
                const inner =
                  findNodeByClass([activePane], "tabs__pane-inner") ||
                  findNodeByClass([activePane], "tabsG__pane-inner");
                const targetWrap = inner || activePane;
                targetWrap.text = "";

                const paneBodyPatch = [
                  paneLayout.outerBoxStyle,
                  "display: flex; flex-direction: column; width: 100%; box-sizing: border-box;",
                  paneLayout.gapCss,
                  paneLayout.alignCss,
                  paneLayout.outerBoxStyle && paneLayout.padCss
                    ? `padding: ${paneLayout.padCss};`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                targetWrap.children = [
                  {
                    tag: "div",
                    text: "",
                    class: "tabs__pane-body",
                    style: paneBodyPatch,
                    attributes: {},
                    children: paneLayout.children,
                  },
                ];
              }
            }
          }

          return { nodes: visualNodes, bbox: union };
        }
      }

      // ── Ветка Б: Кастомная группа (Stage 2 ноды + вычисленный flex/grid по координатам) ──
      customGroupsCount += 1;

      const subGroups = childrenByParent.get(group.id) || [];
      const builtSubGroups = await Promise.all(
        subGroups.map((sg) => buildGroupNodes(sg, false)),
      );

      const rawLeafNodes = (group.childDonorIds || [])
        .map((id) => donorsById[id])
        .filter((n): n is NonNullable<typeof n> => Boolean(n));

      const contentItems: Array<{ node: HtmlNode; bbox: BBox | null }> = [];
      const candidateBgLeafs: Array<{ node: HtmlNode; bbox: BBox }> = [];

      for (const leaf of rawLeafNodes) {
        const b = getNodeBBox(leaf);
        if (
          isEmptyVisualBoxDonor(leaf) &&
          b &&
          (rawLeafNodes.length > 1 || builtSubGroups.length > 0)
        ) {
          candidateBgLeafs.push({ node: leaf, bbox: b });
        } else {
          contentItems.push({ node: leaf, bbox: b });
        }
      }

      for (const sub of builtSubGroups) {
        for (const n of sub.nodes) {
          contentItems.push({ node: n, bbox: sub.bbox });
        }
      }

      contentItems.sort((a, b) => {
        if (!a.bbox || !b.bbox) return 0;
        if (group.direction === "row") {
          return a.bbox.x - b.bbox.x;
        }
        const dy = a.bbox.y - b.bbox.y;
        return Math.abs(dy) > 8 ? dy : a.bbox.x - b.bbox.x;
      });

      const contentBBoxes = contentItems
        .map((c) => c.bbox)
        .filter((b): b is BBox => b !== null);
      const contentUnion = unionBBoxes(contentBBoxes);

      let absorbedBgStyle = "";
      let absorbedBgBBox: BBox | null = null;
      for (const bgLeaf of candidateBgLeafs) {
        if (
          contentUnion &&
          contentUnion.x >= bgLeaf.bbox.x - 6 &&
          contentUnion.y >= bgLeaf.bbox.y - 6 &&
          contentUnion.x + contentUnion.w <=
            bgLeaf.bbox.x + bgLeaf.bbox.w + 6 &&
          contentUnion.y + contentUnion.h <= bgLeaf.bbox.y + bgLeaf.bbox.h + 6
        ) {
          absorbedBgStyle = bgLeaf.node.style || "";
          absorbedBgBBox = bgLeaf.bbox;
        } else {
          contentItems.push({ node: bgLeaf.node, bbox: bgLeaf.bbox });
        }
      }

      const enclosingBox = !isRoot
        ? findEnclosingContainerBox(contentUnion)
        : null;
      const outerBox =
        absorbedBgBBox ||
        (enclosingBox
          ? {
              x: enclosingBox.x,
              y: enclosingBox.y,
              w: enclosingBox.width,
              h: enclosingBox.height,
            }
          : null);

      const boxStyle = absorbedBgStyle || enclosingBox?.style || "";
      const padCss =
        outerBox && contentUnion ? computePadding(outerBox, contentUnion) : "";

      const tag = group.tag || "div";
      const dir = group.direction === "none" ? "column" : group.direction;

      // Для column-контейнеров с 2+ элементами проверяем горизонтальные пары (bands),
      // чтобы стоящие рядом блоки (картинка слева + контент справа и т.п.) не сваливались в стопку
      let finalChildren: HtmlNode[];
      let effectiveGapBoxes = contentBBoxes;
      if (dir === "column" && tag !== "button" && tag !== "ul" && contentItems.length >= 2) {
        const banded = groupItemsIntoHorizontalBands(
          contentItems,
          "figma-band-row",
        );
        finalChildren = banded.children;
        if (banded.bandBoxes.length > 0) {
          effectiveGapBoxes = banded.bandBoxes;
        }
      } else {
        finalChildren = contentItems.map((c) => c.node);
      }

      const { gapCss, justifyCss, alignCss, gridColMinPx } = computeRowColGaps(
        effectiveGapBoxes,
        dir,
      );

      let layoutCss = "";
      if (tag === "button") {
        const hasBorder =
          /(?:^|;)\s*border(?:-top|-right|-bottom|-left)?\s*:/i.test(boxStyle);
        layoutCss = `display: inline-flex; align-items: center; justify-content: center; cursor: pointer; ${gapCss} ${
          padCss ? `padding: ${padCss};` : ""
        } ${!hasBorder ? "border: none;" : ""}`;
      } else if (dir === "wrap") {
        layoutCss = `display: grid; grid-template-columns: repeat(auto-fit, minmax(min(${gridColMinPx}px, 100%), 1fr)); ${gapCss} ${alignCss} width: 100%; box-sizing: border-box;`;
      } else if (dir === "row") {
        layoutCss = `display: flex; flex-direction: row; flex-wrap: wrap; ${gapCss} ${justifyCss} ${alignCss} box-sizing: border-box;`;
      } else {
        layoutCss = `display: flex; flex-direction: column; ${gapCss} ${alignCss} box-sizing: border-box;`;
      }

      if (tag === "ul") {
        layoutCss += " list-style: none; margin: 0; padding: 0;";
      }

      if (tag !== "button" && padCss) {
        layoutCss += ` padding: ${padCss};`;
      }

      if (tag === "button") {
        finalChildren = finalChildren.map(stripTextBgForButton);
      }

      if (
        isRoot &&
        (tag === "section" || tag === "header" || tag === "footer")
      ) {
        const innerWrap: HtmlNode = {
          tag: "div",
          text: "",
          class: `figma-${tag}-inner container`,
          style: `width: 100%; max-width: 1320px; margin: 0 auto; padding: 0 20px; ${layoutCss}`,
          attributes: {},
          children: finalChildren,
        };

        const rootPad =
          tag === "section" ? "padding: 56px 0;" : "padding: 16px 0;";
        const rootStyle = mergeInlineStyleWithNested(
          `width: 100%; ${rootPad} box-sizing: border-box;`,
          sectionStyle || boxStyle,
        );

        return {
          nodes: [
            {
              tag,
              text: "",
              class: [sectionClass, `figma-composed-${tag}`]
                .filter(Boolean)
                .join(" "),
              style: rootStyle,
              attributes: {},
              children: [innerWrap],
            },
          ],
          bbox: outerBox || contentUnion,
        };
      }

      const semanticClass =
        tag === "button"
          ? "figma-btn"
          : tag === "ul"
            ? "figma-list"
            : tag === "li"
              ? "figma-item"
              : dir === "row"
                ? "figma-row"
                : dir === "wrap"
                  ? "figma-grid"
                  : "figma-col";

      const combinedStyle = mergeInlineStyleWithNested(layoutCss, boxStyle);

      return {
        nodes: [
          {
            tag,
            text: "",
            class: [enclosingBox?.className, semanticClass]
              .filter(Boolean)
              .join(" "),
            style: combinedStyle,
            attributes: {},
            children: finalChildren,
          },
        ],
        bbox: outerBox || contentUnion,
      };
    };

    const rootGroups = childrenByParent.get("") || [groups[0]];
    const rootResults = await Promise.all(
      rootGroups.map((rg) => buildGroupNodes(rg, true)),
    );

    const visualRootNodes = rootResults.flatMap((r) => r.nodes);
    const combined = [...visualRootNodes, ...hoistedScripts];
    const scoped = applySectionScopeModifiers(combined, makeShortUid());

    return {
      success: true,
      nodes: scoped,
      stats: {
        customGroupsCount,
        hydratedLibraries: Array.from(new Set(hydratedLibraries)),
        totalOutputNodes: scoped.length,
      },
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Ошибка объединения Stage 1 + Stage 2",
    };
  }
}