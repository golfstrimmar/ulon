"use client";

import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  collectAllDescendantKeys,
  findNodeInTree,
  isSyntheticNodeClass,
  removeNodesByKeys,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  getGlobalScss,
  saveGlobalScss,
  getPixelPerfectSettings,
} from "@/store/htmlStorage";
import { updateClassInGlobalScss } from "@/lib/scssCompiler";
import {
  getColorVariables,
  embedColorVariablesIntoScss,
} from "@/store/figmaColorStorage";
import { buildColorMap } from "@/app/design/models/figmaTextNode.model";
import {
  compileWireframeBoxesToTree,
  buildWireframeBoxesFromTree,
  countFigmaNodesInTree,
  applySectionClassAndExtractScss,
  isImageWrapperNode,
  type ListDirection,
  type ListItemPreset,
  type OverlayMetrics,
  type WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";
import { isSvgDonorNode } from "@/app/plaza/components/PreviewArea/models/wireframeFigmaCollector";
import {
  prepareAiLayoutInput,
  buildWireframeBoxesFromAiPlan,
  findFigmaPreviewImage,
  compressPreviewImageForAi,
} from "@/app/plaza/components/PreviewArea/models/wireframeAiBuilder";
import { generateWireframeLayoutAction } from "@/actions/generateWireframeLayoutAction";

const SNAP_GRID = 8;

const NON_CAPTURE_TAGS = new Set(["section", "header", "footer", "nav"]);

const CONTAINER_CANDIDATE_TAGS = new Set([
  "",
  "li",
  "div",
  "ul",
  "ol",
  "section",
  "header",
  "footer",
  "nav",
  "aside",
  "article",
  "main",
]);

const isBoxInsideUl = (
  child: WireframeBox,
  container: WireframeBox,
): boolean => {
  if (child.id === container.id) return false;
  const childArea = child.width * child.height;
  const containerArea = container.width * container.height;
  if (childArea <= 0 || containerArea <= 0 || childArea >= containerArea) {
    return false;
  }

  const cx = child.x + child.width / 2;
  const cy = child.y + child.height / 2;
  const centerInside =
    cx >= container.x &&
    cx <= container.x + container.width &&
    cy >= container.y &&
    cy <= container.y + container.height;
  if (centerInside) return true;

  const ix1 = Math.max(child.x, container.x);
  const iy1 = Math.max(child.y, container.y);
  const ix2 = Math.min(child.x + child.width, container.x + container.width);
  const iy2 = Math.min(child.y + child.height, container.y + container.height);
  if (ix2 <= ix1 || iy2 <= iy1) return false;

  const interArea = (ix2 - ix1) * (iy2 - iy1);
  return interArea / childArea >= 0.55;
};

const hasVisualBoxStyle = (style?: string): boolean => {
  if (!style) return false;
  return /(?:background|background-color|background-image|border|border-top|border-right|border-bottom|border-left|box-shadow)\s*:/i.test(
    style,
  );
};

const isSyntheticLayoutWrapperBox = (box: WireframeBox): boolean => {
  if (box.donorKey || (box.consumedDonorKeys?.length || 0) > 0) {
    return false;
  }
  if (hasVisualBoxStyle(box.style)) return false;
  return (
    Boolean(box.isLiveListWrapper) ||
    box.id.startsWith("live_li_") ||
    box.id.startsWith("li_box") ||
    box.id.startsWith("li_dir") ||
    box.id.startsWith("col_box") ||
    box.id.startsWith("row_box") ||
    box.id.startsWith("ul_box")
  );
};

const isUlOrOlTag = (box: WireframeBox, donor?: HtmlNode | null): boolean => {
  const t = (box.tag || donor?.tag || "").trim().toLowerCase();
  return t === "ul" || t === "ol";
};

const getNearestUlAncestorId = (
  b: WireframeBox,
  boxById: Map<string, WireframeBox>,
  ulIds: Set<string>,
): string | null => {
  let curParentId = b.parentId;
  const visited = new Set<string>();
  while (curParentId && !visited.has(curParentId)) {
    if (ulIds.has(curParentId)) return curParentId;
    visited.add(curParentId);
    const p = boxById.get(curParentId);
    if (!p) break;
    curParentId = p.parentId;
  }
  return null;
};

const isIconWireframeBox = (
  box: WireframeBox,
  donor?: HtmlNode | null,
): boolean => {
  const effectiveTag = (box.prevTag ?? box.tag ?? donor?.tag ?? "")
    .trim()
    .toLowerCase();
  if (effectiveTag === "svg" || effectiveTag === "i") return true;
  if (donor && isSvgDonorNode(donor)) return true;
  return false;
};

const isImageWireframeBox = (
  box: WireframeBox,
  donor?: HtmlNode | null,
): boolean => {
  const effectiveTag = (box.prevTag ?? box.tag ?? donor?.tag ?? "")
    .trim()
    .toLowerCase();
  if (effectiveTag === "img") return true;
  if (donor && (donor.tag === "img" || isImageWrapperNode(donor))) return true;
  return false;
};

const isTransformableTextBox = (
  box: WireframeBox,
  donor?: HtmlNode | null,
): boolean => {
  if (
    isIconWireframeBox(box, donor) ||
    isImageWireframeBox(box, donor) ||
    isUlOrOlTag(box, donor)
  ) {
    return false;
  }
  const effectiveTag = (box.prevTag ?? box.tag ?? donor?.tag ?? "")
    .trim()
    .toLowerCase();
  if (
    effectiveTag === "ul" ||
    effectiveTag === "ol" ||
    effectiveTag === "li" ||
    effectiveTag === "section" ||
    effectiveTag === "header" ||
    effectiveTag === "footer"
  ) {
    return false;
  }
  if (donor) {
    const donorTag = (donor.tag || "").trim().toLowerCase();
    if (
      donorTag === "p" ||
      donorTag === "span" ||
      donorTag === "a" ||
      donorTag.startsWith("h") ||
      donorTag === "label" ||
      Boolean(donor.text && donor.text.trim())
    ) {
      return true;
    }
    return false;
  }
  return (
    effectiveTag === "" ||
    effectiveTag === "p" ||
    effectiveTag === "span" ||
    effectiveTag === "a" ||
    effectiveTag === "div" ||
    effectiveTag.startsWith("h")
  );
};

const hasBoxContent = (
  box: WireframeBox,
  donor: HtmlNode | null | undefined,
  childrenByParent: Map<string, WireframeBox[]>,
): boolean => {
  if (isIconWireframeBox(box, donor) || isImageWireframeBox(box, donor)) {
    return true;
  }
  if (isUlOrOlTag(box, donor)) return true;
  if (hasVisualBoxStyle(box.style)) return true;
  if ((childrenByParent.get(box.id)?.length || 0) > 0) return true;
  if (donor) {
    if (donor.text && donor.text.trim()) return true;
    if (Array.isArray(donor.children) && donor.children.length > 0) return true;
  }
  const t = (box.tag || "").trim().toLowerCase();
  return Boolean(t && t !== "li" && t !== "div");
};

const isTransparentGroupingBox = (
  box: WireframeBox,
  donor: HtmlNode | null | undefined,
  childrenByParent: Map<string, WireframeBox[]>,
): boolean => {
  if (isSyntheticLayoutWrapperBox(box)) return true;
  if (hasVisualBoxStyle(box.style)) return false;
  if (
    isIconWireframeBox(box, donor) ||
    isImageWireframeBox(box, donor) ||
    isUlOrOlTag(box, donor)
  ) {
    return false;
  }
  if (donor?.text && donor.text.trim()) return false;
  const hasCanvasKids = (childrenByParent.get(box.id)?.length || 0) > 0;
  const t = (box.tag || donor?.tag || "").trim().toLowerCase();
  if (hasCanvasKids && (t === "" || t === "div" || t === "li")) {
    return true;
  }
  return false;
};

const getLiveTagsForPreset = (
  preset: ListItemPreset,
): { textTag: string | null; iconTag: string | null } => {
  if (preset === "a") return { textTag: "a", iconTag: null };
  if (preset === "a-i") return { textTag: "a", iconTag: "i" };
  if (preset === "i-span" || preset === "a-i-span") {
    return { textTag: "span", iconTag: "i" };
  }
  return { textTag: null, iconTag: null };
};

const removeCssProps = (style: string | undefined, props: string[]): string => {
  if (!style || !style.trim()) return "";
  const drop = new Set(props.map((p) => p.toLowerCase()));
  const kept: string[] = [];
  for (const raw of style.split(";")) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const prop = trimmed.slice(0, idx).trim().toLowerCase();
    const val = trimmed.slice(idx + 1).trim();
    if (prop && val && !drop.has(prop)) {
      kept.push(`${prop}: ${val}`);
    }
  }
  return kept.length > 0 ? `${kept.join("; ")};` : "";
};

const mergeCssStrings = (base?: string, extra?: string): string => {
  const map = new Map<string, string>();
  for (const raw of [base, extra]) {
    if (!raw || !raw.trim()) continue;
    for (const decl of raw.split(";")) {
      const trimmed = decl.trim();
      if (!trimmed) continue;
      const idx = trimmed.indexOf(":");
      if (idx === -1) continue;
      const prop = trimmed.slice(0, idx).trim().toLowerCase();
      const val = trimmed.slice(idx + 1).trim();
      if (prop && val) map.set(prop, val);
    }
  }
  if (map.size === 0) return "";
  return (
    Array.from(map.entries())
      .map(([p, v]) => `${p}: ${v}`)
      .join("; ") + ";"
  );
};

const boxGapDistance = (
  a: WireframeBox,
  b: WireframeBox,
): { dx: number; dy: number; dist: number } => {
  const dx = Math.max(
    0,
    Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width),
  );
  const dy = Math.max(
    0,
    Math.max(a.y, b.y) - Math.min(a.y + a.height, b.y + b.height),
  );
  return { dx, dy, dist: Math.hypot(dx, dy) };
};

const detectListDirectionFromItems = (
  items: WireframeBox[],
  donorNodeByKey: Map<string, HtmlNode>,
): "row" | "column" | "wrap" => {
  const textOrMedia = items.filter((b) => {
    const d = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
    return !isIconWireframeBox(b, d);
  });
  const sample = textOrMedia.length >= 2 ? textOrMedia : items;
  if (sample.length < 2) return "column";

  const sortedByY = [...sample].sort((a, b) => a.y - b.y || a.x - b.x);
  const yBands: WireframeBox[][] = [];
  let curBand: WireframeBox[] = [sortedByY[0]];
  let bandEnd = sortedByY[0].y + sortedByY[0].height;

  for (let i = 1; i < sortedByY.length; i++) {
    const cur = sortedByY[i];
    const overlap = Math.min(bandEnd, cur.y + cur.height) - cur.y;
    if (overlap > 2) {
      curBand.push(cur);
      if (cur.y + cur.height > bandEnd) bandEnd = cur.y + cur.height;
    } else {
      yBands.push(curBand);
      curBand = [cur];
      bandEnd = cur.y + cur.height;
    }
  }
  yBands.push(curBand);

  if (yBands.length === 1 && curBand.length >= 2) return "row";
  if (yBands.length >= 2 && yBands.some((band) => band.length >= 2)) {
    return "wrap";
  }
  return "column";
};

const measureGroupGap = (
  boxes: { x: number; y: number; width: number; height: number }[],
  axis: "x" | "y",
  scale: number,
): number => {
  if (boxes.length < 2) return 0;
  const gaps: number[] = [];
  for (let i = 0; i < boxes.length - 1; i++) {
    const a = boxes[i];
    const b = boxes[i + 1];
    const g =
      axis === "x"
        ? (b.x - (a.x + a.width)) / (scale || 1)
        : (b.y - (a.y + a.height)) / (scale || 1);
    if (g >= 0) gaps.push(Math.round(g));
  }
  if (gaps.length === 0) return 0;
  return Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length);
};

function applyLiveTransformToUl(
  prevBoxes: WireframeBox[],
  ulId: string,
  nextPreset: ListItemPreset,
  nextDirection: ListDirection,
  donorNodeByKey: Map<string, HtmlNode>,
): WireframeBox[] {
  const ulBox = prevBoxes.find((b) => b.id === ulId);
  if (!ulBox) return prevBoxes;

  const boxById = new Map(prevBoxes.map((b) => [b.id, b]));
  const ulIds = new Set(
    prevBoxes
      .filter((b) => {
        const d = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
        return (b.tag || d?.tag || "").trim().toLowerCase() === "ul";
      })
      .map((b) => b.id),
  );

  // Собираем коробки, относящиеся к этому <ul>
  const ownedIds = new Set<string>();
  for (const b of prevBoxes) {
    if (b.id === ulId) continue;
    const ancUl = getNearestUlAncestorId(b, boxById, ulIds);
    if (ancUl === ulId) {
      ownedIds.add(b.id);
    } else if (ancUl === null) {
      const donor = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
      const bTag = (b.tag || donor?.tag || "").trim().toLowerCase();
      if (!NON_CAPTURE_TAGS.has(bTag) && isBoxInsideUl(b, ulBox)) {
        ownedIds.add(b.id);
      }
    }
  }

  const childrenByParent = new Map<string, WireframeBox[]>();
  for (const b of prevBoxes) {
    if (!ownedIds.has(b.id) || !b.parentId) continue;
    const list = childrenByParent.get(b.parentId) || [];
    list.push(b);
    childrenByParent.set(b.parentId, list);
  }

  // Защищаем только реальные <li>/карточки: с вложенным <ul>, с <img> или оформленные карточкой (фон/бордер + 2+ ребёнка)
  const subtreeNeedsLiProtection = (rootBox: WireframeBox): boolean => {
    const kids = childrenByParent.get(rootBox.id) || [];
    for (const k of kids) {
      const d = k.donorKey ? donorNodeByKey.get(k.donorKey) : null;
      if (isUlOrOlTag(k, d) || isImageWireframeBox(k, d)) return true;
      if (subtreeNeedsLiProtection(k)) return true;
    }
    const isRealLi =
      (rootBox.tag || "").trim().toLowerCase() === "li" &&
      !isSyntheticLayoutWrapperBox(rootBox);
    if (isRealLi && kids.length >= 3) return true;
    if (hasVisualBoxStyle(rootBox.style) && kids.length >= 2) return true;
    return false;
  };

  const protectedWrapperIds = new Set<string>();
  const protectedDescendantIds = new Set<string>();

  const collectProtectedDescendants = (parentId: string) => {
    const kids = childrenByParent.get(parentId) || [];
    for (const k of kids) {
      protectedDescendantIds.add(k.id);
      collectProtectedDescendants(k.id);
    }
  };

  for (const b of prevBoxes) {
    if (!ownedIds.has(b.id)) continue;
    const isLiOrContainer =
      (b.tag || "").trim().toLowerCase() === "li" ||
      (b.tag || "").trim().toLowerCase() === "div" ||
      isSyntheticLayoutWrapperBox(b);
    if (!isLiOrContainer) continue;
    if (subtreeNeedsLiProtection(b)) {
      protectedWrapperIds.add(b.id);
      collectProtectedDescendants(b.id);
    }
  }

  const { textTag, iconTag } = getLiveTagsForPreset(nextPreset);

  const hasOnlyProtectedContent =
    protectedWrapperIds.size > 0 &&
    prevBoxes.every(
      (b) =>
        !ownedIds.has(b.id) ||
        protectedWrapperIds.has(b.id) ||
        protectedDescendantIds.has(b.id),
    );

  if (hasOnlyProtectedContent) {
    return prevBoxes.map((b) => {
      if (b.id === ulId) {
        return {
          ...b,
          tag: "ul",
          listItemPreset: nextPreset === "none" ? undefined : nextPreset,
          listDirection: nextDirection === "auto" ? undefined : nextDirection,
        };
      }
      if (protectedWrapperIds.has(b.id)) {
        return {
          ...b,
          tag: "li",
          parentId: ulId,
        };
      }
      if (!ownedIds.has(b.id)) return b;
      const donor = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
      if (isUlOrOlTag(b, donor)) return b;
      const effectiveSourceTag = (b.tag || donor?.tag || "").trim();
      if (nextPreset === "none") {
        return {
          ...b,
          tag: b.prevTag !== undefined ? b.prevTag : b.tag,
          prevTag: undefined,
        };
      }
      if (textTag && isTransformableTextBox(b, donor)) {
        return {
          ...b,
          prevTag: b.prevTag !== undefined ? b.prevTag : effectiveSourceTag,
          tag: textTag,
        };
      }
      if (iconTag && isIconWireframeBox(b, donor)) {
        return {
          ...b,
          prevTag: b.prevTag !== undefined ? b.prevTag : effectiveSourceTag,
          tag: iconTag,
        };
      }
      return b;
    });
  }

  // Удаляем все синтетические/прозрачные группирующие обёртки и пустые заглушки, чтобы не плодить пустых <li>
  const removedWrapperIds = new Set<string>();
  const extraConsumedDonorKeys = new Set<string>(ulBox.consumedDonorKeys || []);
  const contentItems: WireframeBox[] = [];

  for (const b of prevBoxes) {
    if (!ownedIds.has(b.id)) continue;
    if (protectedWrapperIds.has(b.id) || protectedDescendantIds.has(b.id)) {
      continue;
    }
    const donor = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
    if (isTransparentGroupingBox(b, donor, childrenByParent)) {
      removedWrapperIds.add(b.id);
      if (b.donorKey) extraConsumedDonorKeys.add(b.donorKey);
      if (b.consumedDonorKeys) {
        for (const ck of b.consumedDonorKeys) extraConsumedDonorKeys.add(ck);
      }
      continue;
    }
    if (!hasBoxContent(b, donor, childrenByParent)) {
      removedWrapperIds.add(b.id);
      if (b.donorKey) extraConsumedDonorKeys.add(b.donorKey);
      if (b.consumedDonorKeys) {
        for (const ck of b.consumedDonorKeys) extraConsumedDonorKeys.add(ck);
      }
      continue;
    }
    contentItems.push(b);
  }

  const baseItems = contentItems.map((item) => {
    const cleanPrevParent =
      item.prevParentId !== undefined
        ? item.prevParentId
        : item.parentId && !removedWrapperIds.has(item.parentId)
          ? item.parentId
          : undefined;
    const restoredTag = item.prevTag !== undefined ? item.prevTag : item.tag;
    return {
      ...item,
      prevParentId: cleanPrevParent,
      tag: restoredTag,
      prevTag: undefined,
    };
  });

  const scale = ulBox.scale || 1;
  const effDir =
    nextDirection === "auto"
      ? detectListDirectionFromItems(
          [
            ...baseItems,
            ...prevBoxes.filter((b) => protectedWrapperIds.has(b.id)),
          ],
          donorNodeByKey,
        )
      : nextDirection;

  const shouldGroupIntoLiveLi =
    nextPreset !== "none" || nextDirection !== "auto";

  const updatedItemById = new Map<string, WireframeBox>();
  const newLiveLiBoxes: WireframeBox[] = [];

  if (!shouldGroupIntoLiveLi) {
    for (const item of baseItems) {
      const donor = item.donorKey ? donorNodeByKey.get(item.donorKey) : null;
      if (isUlOrOlTag(item, donor)) {
        updatedItemById.set(item.id, {
          ...item,
          parentId: ulId,
        });
      } else {
        const restoredTag = donor && item.tag === donor.tag ? "" : item.tag;
        updatedItemById.set(item.id, {
          ...item,
          tag: restoredTag,
          parentId: ulId,
        });
      }
    }
  } else {
    const iconItems: WireframeBox[] = [];
    const textItems: WireframeBox[] = [];
    const nestedUlItems: WireframeBox[] = [];
    const otherItems: WireframeBox[] = [];

    for (const item of baseItems) {
      const donor = item.donorKey ? donorNodeByKey.get(item.donorKey) : null;
      if (isUlOrOlTag(item, donor)) {
        nestedUlItems.push(item);
      } else if (isIconWireframeBox(item, donor)) {
        iconItems.push(item);
      } else if (isTransformableTextBox(item, donor)) {
        textItems.push(item);
      } else if (hasBoxContent(item, donor, childrenByParent)) {
        otherItems.push(item);
      }
    }

    const groups: WireframeBox[][] = otherItems.map((o) => [o]);

    // Подбираем иконку к тексту
    const usedIcons = new Set<number>();
    const pairedIconForText = new Map<number, WireframeBox>();
    if (textItems.length > 0 && iconItems.length > 0) {
      const maxPairDist = 80 * scale;
      const candidates: { iIdx: number; tIdx: number; dist: number }[] = [];
      for (let iIdx = 0; iIdx < iconItems.length; iIdx++) {
        for (let tIdx = 0; tIdx < textItems.length; tIdx++) {
          const { dist } = boxGapDistance(iconItems[iIdx], textItems[tIdx]);
          if (dist <= maxPairDist) {
            candidates.push({ iIdx, tIdx, dist });
          }
        }
      }
      candidates.sort((a, b) => a.dist - b.dist);
      for (const c of candidates) {
        if (usedIcons.has(c.iIdx) || pairedIconForText.has(c.tIdx)) continue;
        usedIcons.add(c.iIdx);
        pairedIconForText.set(c.tIdx, iconItems[c.iIdx]);
      }
    }

    // Если есть плоский вложенный <ul> без своего <li>, связываем его с ближайшим заголовком сверху
    const pairedTextForNestedUl = new Map<number, number>();
    const usedTextForUl = new Set<number>();
    if (nestedUlItems.length > 0 && textItems.length > 0) {
      const ulCandidates: { uIdx: number; tIdx: number; dist: number }[] = [];
      for (let uIdx = 0; uIdx < nestedUlItems.length; uIdx++) {
        const uBox = nestedUlItems[uIdx];
        for (let tIdx = 0; tIdx < textItems.length; tIdx++) {
          const tBox = textItems[tIdx];
          const isAbove = tBox.y + tBox.height <= uBox.y + 8 * scale;
          const xOverlap =
            Math.min(tBox.x + tBox.width, uBox.x + uBox.width) -
            Math.max(tBox.x, uBox.x);
          const xClose =
            xOverlap > 0 || Math.abs(tBox.x - uBox.x) <= 32 * scale;
          const vGap = uBox.y - (tBox.y + tBox.height);
          if (isAbove && xClose && vGap <= 48 * scale) {
            ulCandidates.push({ uIdx, tIdx, dist: Math.max(0, vGap) });
          }
        }
      }
      ulCandidates.sort((a, b) => a.dist - b.dist);
      for (const c of ulCandidates) {
        if (pairedTextForNestedUl.has(c.uIdx) || usedTextForUl.has(c.tIdx)) {
          continue;
        }
        pairedTextForNestedUl.set(c.uIdx, c.tIdx);
        usedTextForUl.add(c.tIdx);
      }
    }

    for (let uIdx = 0; uIdx < nestedUlItems.length; uIdx++) {
      const uBox = nestedUlItems[uIdx];
      const pairedTIdx = pairedTextForNestedUl.get(uIdx);
      if (pairedTIdx !== undefined) {
        const icon = pairedIconForText.get(pairedTIdx);
        const tBox = textItems[pairedTIdx];
        groups.push(icon ? [icon, tBox, uBox] : [tBox, uBox]);
      } else {
        groups.push([uBox]);
      }
    }

    if (textItems.length === 0) {
      for (const ic of iconItems) groups.push([ic]);
    } else {
      for (let tIdx = 0; tIdx < textItems.length; tIdx++) {
        if (usedTextForUl.has(tIdx)) continue;
        const icon = pairedIconForText.get(tIdx);
        groups.push(icon ? [icon, textItems[tIdx]] : [textItems[tIdx]]);
      }

      for (let iIdx = 0; iIdx < iconItems.length; iIdx++) {
        if (!usedIcons.has(iIdx)) groups.push([iconItems[iIdx]]);
      }
    }

    const groupEntries = groups
      .filter((group) => group.length > 0)
      .map((group) => {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const g of group) {
          if (g.x < minX) minX = g.x;
          if (g.y < minY) minY = g.y;
          if (g.x + g.width > maxX) maxX = g.x + g.width;
          if (g.y + g.height > maxY) maxY = g.y + g.height;
        }
        return {
          group,
          rect: {
            x: minX,
            y: minY,
            width: Math.max(2, maxX - minX),
            height: Math.max(2, maxY - minY),
          },
        };
      });

    if (effDir === "row") {
      groupEntries.sort((a, b) => a.rect.x - b.rect.x || a.rect.y - b.rect.y);
    } else {
      groupEntries.sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);
    }

    const stamp = Date.now();
    let seq = 0;

    for (const { group, rect } of groupEntries) {
      const liId = `live_li_${stamp}_${seq++}`;
      let liStyle: string | undefined;
      const containsNestedUl = group.some((g) => {
        const d = g.donorKey ? donorNodeByKey.get(g.donorKey) : null;
        return isUlOrOlTag(g, d);
      });

      if (group.length === 2 && !containsNestedUl) {
        const { dx, dy } = boxGapDistance(group[0], group[1]);
        if (dy === 0 || dx > dy) {
          const gapPx = Math.max(0, Math.round(dx / scale));
          liStyle =
            gapPx > 0
              ? `display: flex; flex-direction: row; align-items: center; gap: ${gapPx}px;`
              : "display: flex; flex-direction: row; align-items: center;";
        } else {
          const gapPx = Math.max(0, Math.round(dy / scale));
          liStyle =
            gapPx > 0
              ? `display: flex; flex-direction: column; gap: ${gapPx}px;`
              : "display: flex; flex-direction: column;";
        }
      }

      newLiveLiBoxes.push({
        id: liId,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        scale,
        tag: "li",
        isLiveListWrapper: true,
        sortPriority: 1,
        parentId: ulId,
        style: liStyle,
      });

      for (const item of group) {
        const donor = item.donorKey ? donorNodeByKey.get(item.donorKey) : null;
        if (isUlOrOlTag(item, donor)) {
          updatedItemById.set(item.id, {
            ...item,
            parentId: liId,
          });
          continue;
        }
        const effectiveSourceTag = (item.tag || donor?.tag || "").trim();
        if (nextPreset === "none") {
          updatedItemById.set(item.id, {
            ...item,
            tag: donor && item.tag === donor.tag ? "" : item.tag,
            parentId: liId,
            prevTag: undefined,
          });
        } else if (textTag && isTransformableTextBox(item, donor)) {
          updatedItemById.set(item.id, {
            ...item,
            parentId: liId,
            prevTag: effectiveSourceTag,
            tag: textTag,
          });
        } else if (iconTag && isIconWireframeBox(item, donor)) {
          updatedItemById.set(item.id, {
            ...item,
            parentId: liId,
            prevTag: effectiveSourceTag,
            tag: iconTag,
          });
        } else {
          updatedItemById.set(item.id, {
            ...item,
            parentId: liId,
          });
        }
      }
    }
  }

  // Просчитываем flex-стили для самого <ul>
  const protectedTopBoxes = prevBoxes.filter((b) =>
    protectedWrapperIds.has(b.id),
  );
  const flexTargets = [
    ...protectedTopBoxes,
    ...(newLiveLiBoxes.length > 0
      ? newLiveLiBoxes
      : Array.from(updatedItemById.values())),
  ];
  const cleanedUlBase = removeCssProps(ulBox.style, [
    "display",
    "flex-direction",
    "flex-wrap",
    "align-items",
    "gap",
    "list-style",
  ]);
  let ulFlexCss = "";
  if (effDir === "row") {
    const sorted = [...flexTargets].sort((a, b) => a.x - b.x || a.y - b.y);
    const gap = measureGroupGap(sorted, "x", scale) || 16;
    const hasNested =
      protectedTopBoxes.length > 0 ||
      flexTargets.some((t) =>
        Array.from(updatedItemById.values()).some(
          (c) => c.parentId === t.id && isUlOrOlTag(c),
        ),
      );
    const align = hasNested ? "flex-start" : "center";
    ulFlexCss = `list-style: none; display: flex; flex-direction: row; align-items: ${align}; gap: ${gap}px;`;
  } else if (effDir === "wrap") {
    const gx = measureGroupGap(flexTargets, "x", scale) || 16;
    const gy = measureGroupGap(flexTargets, "y", scale) || 16;
    const gapCss = gx === gy ? `gap: ${gx}px;` : `gap: ${gy}px ${gx}px;`;
    ulFlexCss = `list-style: none; display: flex; flex-direction: row; flex-wrap: wrap; align-items: stretch; ${gapCss}`;
  } else {
    const sorted = [...flexTargets].sort((a, b) => a.y - b.y || a.x - b.x);
    const gap = measureGroupGap(sorted, "y", scale) || 12;
    ulFlexCss = `list-style: none; display: flex; flex-direction: column; gap: ${gap}px;`;
  }

  const nextBoxes: WireframeBox[] = [];
  for (const b of prevBoxes) {
    if (removedWrapperIds.has(b.id)) continue;
    if (b.id === ulId) {
      nextBoxes.push({
        ...b,
        tag: "ul",
        listItemPreset: nextPreset === "none" ? undefined : nextPreset,
        listDirection: nextDirection === "auto" ? undefined : nextDirection,
        consumedDonorKeys:
          extraConsumedDonorKeys.size > 0
            ? Array.from(extraConsumedDonorKeys)
            : undefined,
        style: mergeCssStrings(cleanedUlBase, ulFlexCss),
      });
      nextBoxes.push(...newLiveLiBoxes);
      continue;
    }
    if (protectedWrapperIds.has(b.id)) {
      nextBoxes.push({
        ...b,
        tag: "li",
        parentId: ulId,
      });
      continue;
    }
    if (protectedDescendantIds.has(b.id)) {
      const donor = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
      if (isUlOrOlTag(b, donor)) {
        nextBoxes.push(b);
      } else if (nextPreset === "none") {
        nextBoxes.push({
          ...b,
          tag: b.prevTag !== undefined ? b.prevTag : b.tag,
          prevTag: undefined,
        });
      } else if (textTag && isTransformableTextBox(b, donor)) {
        const effSource = (b.tag || donor?.tag || "").trim();
        nextBoxes.push({
          ...b,
          prevTag: b.prevTag !== undefined ? b.prevTag : effSource,
          tag: textTag,
        });
      } else if (iconTag && isIconWireframeBox(b, donor)) {
        const effSource = (b.tag || donor?.tag || "").trim();
        nextBoxes.push({
          ...b,
          prevTag: b.prevTag !== undefined ? b.prevTag : effSource,
          tag: iconTag,
        });
      } else {
        nextBoxes.push(b);
      }
      continue;
    }
    const updatedItem = updatedItemById.get(b.id);
    if (updatedItem) {
      nextBoxes.push(updatedItem);
    } else {
      nextBoxes.push(b);
    }
  }

  return nextBoxes;
}

function dissolveUlInBoxes(
  prevBoxes: WireframeBox[],
  ulId: string,
  removeUlBox: boolean,
  newTagIfKept?: string,
  donorNodeByKey?: Map<string, HtmlNode>,
): WireframeBox[] {
  const boxById = new Map(prevBoxes.map((b) => [b.id, b]));
  const ulIds = new Set(
    prevBoxes
      .filter((b) => {
        const d = b.donorKey ? donorNodeByKey?.get(b.donorKey) : null;
        return (b.tag || d?.tag || "").trim().toLowerCase() === "ul";
      })
      .map((b) => b.id),
  );

  const removedWrapperIds = new Set(
    prevBoxes
      .filter((b) => b.parentId === ulId && isSyntheticLayoutWrapperBox(b))
      .map((b) => b.id),
  );

  const survivingIds = new Set(
    prevBoxes
      .filter(
        (b) => !removedWrapperIds.has(b.id) && !(removeUlBox && b.id === ulId),
      )
      .map((b) => b.id),
  );

  const targetBox = boxById.get(ulId);
  const fallbackParent =
    targetBox?.prevParentId && survivingIds.has(targetBox.prevParentId)
      ? targetBox.prevParentId
      : targetBox?.parentId && survivingIds.has(targetBox.parentId)
        ? targetBox.parentId
        : undefined;

  return prevBoxes
    .filter(
      (b) => !removedWrapperIds.has(b.id) && !(removeUlBox && b.id === ulId),
    )
    .map((b) => {
      if (!removeUlBox && b.id === ulId) {
        return {
          ...b,
          tag: newTagIfKept ?? "",
          listItemPreset: undefined,
          listDirection: undefined,
          style: removeCssProps(b.style, ["list-style"]) || undefined,
        };
      }
      const isDirectOfUl = b.parentId === ulId;
      const isChildOfRemovedWrapper = Boolean(
        b.parentId && removedWrapperIds.has(b.parentId),
      );
      if (isDirectOfUl || isChildOfRemovedWrapper) {
        const donor = b.donorKey ? donorNodeByKey?.get(b.donorKey) : null;
        const nextParent =
          b.prevParentId &&
          b.prevParentId !== ulId &&
          survivingIds.has(b.prevParentId)
            ? b.prevParentId
            : fallbackParent;
        if (isUlOrOlTag(b, donor)) {
          return {
            ...b,
            parentId: nextParent,
            prevParentId: undefined,
          };
        }
        return {
          ...b,
          parentId: nextParent,
          prevParentId: undefined,
          tag: b.prevTag !== undefined ? b.prevTag : b.tag,
          prevTag: undefined,
        };
      }
      const ancUl = getNearestUlAncestorId(b, boxById, ulIds);
      if (ancUl === ulId) {
        const donor = b.donorKey ? donorNodeByKey?.get(b.donorKey) : null;
        if (!isUlOrOlTag(b, donor)) {
          return {
            ...b,
            tag: b.prevTag !== undefined ? b.prevTag : b.tag,
            prevTag: undefined,
          };
        }
      }
      return b;
    });
}

interface UseTracingWireframeParams {
  viewportWidth: number | string;
  boxes: WireframeBox[];
  setBoxes: React.Dispatch<React.SetStateAction<WireframeBox[]>>;
  selectedBoxId: string | null;
  setSelectedBoxId: React.Dispatch<React.SetStateAction<string | null>>;
  overlayMetrics?: OverlayMetrics;
  onClose: () => void;
}

export function useTracingWireframe({
  viewportWidth,
  boxes,
  setBoxes,
  selectedBoxId,
  setSelectedBoxId,
  overlayMetrics,
  onClose,
}: UseTracingWireframeParams) {
  const [isDrawing, setIsDrawing] = useState(false);
  const [useSnap, setUseSnap] = useState(true);
  const [figmaScaleMode, setFigmaScaleMode] = useState<"auto" | "1x" | "2x">(
    "auto",
  );
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [isAiTracing, setIsAiTracing] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [sectionClassInput, setSectionClassInput] = useState("");
  const [isCommitting, setIsCommitting] = useState(false);

  const [currentBox, setCurrentBox] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentJson = useCanvasStore((s) => s.currentJson);
  const armedDonorKey = useCanvasStore((s) => s.armedDonorKey);
  const setArmedDonorKey = useCanvasStore((s) => s.setArmedDonorKey);

  useEffect(() => {
    setMounted(true);
  }, []);

  const figmaNodesCount = useMemo(
    () => countFigmaNodesInTree(currentJson),
    [currentJson],
  );

  const donorNodeByKey = useMemo(() => {
    const map = new Map<string, HtmlNode>();
    for (const box of boxes) {
      if (box.donorKey) {
        const found = findNodeInTree(currentJson, box.donorKey);
        if (found) map.set(box.donorKey, found);
      }
    }
    return map;
  }, [boxes, currentJson]);

  const ulBoxes = useMemo(() => {
    return boxes.filter((box) => {
      const donor = box.donorKey ? donorNodeByKey.get(box.donorKey) : null;
      const effectiveTag = (box.tag || donor?.tag || "").trim().toLowerCase();
      return effectiveTag === "ul";
    });
  }, [boxes, donorNodeByKey]);

  const configuredUlCount = useMemo(
    () =>
      ulBoxes.filter(
        (b) =>
          (b.listItemPreset && b.listItemPreset !== "none") ||
          (b.listDirection && b.listDirection !== "auto"),
      ).length,
    [ulBoxes],
  );

  const snap = useCallback(
    (val: number) =>
      useSnap ? Math.round(val / SNAP_GRID) * SNAP_GRID : Math.round(val),
    [useSnap],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || isClassModalOpen || isListModalOpen) return;
      const target = e.target as HTMLElement;
      if (target.closest("[data-wireframe-ui]")) return;

      const container = containerRef.current;
      if (!container) return;

      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {}

      const rect = container.getBoundingClientRect();
      const x = snap(e.clientX - rect.left);
      const y = snap(e.clientY - rect.top);

      setIsDrawing(true);
      setCurrentBox({ startX: x, startY: y, curX: x, curY: y });
      setSelectedBoxId(null);
    },
    [isClassModalOpen, isListModalOpen, snap, setSelectedBoxId],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDrawing || !currentBox || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const curX = snap(e.clientX - rect.left);
      const curY = snap(e.clientY - rect.top);
      setCurrentBox((prev) => (prev ? { ...prev, curX, curY } : null));
    },
    [isDrawing, currentBox, snap],
  );

  const finishDrawing = useCallback(
    (e?: React.PointerEvent<HTMLDivElement>) => {
      if (e) {
        try {
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {}
      }

      if (!isDrawing || !currentBox) return;
      setIsDrawing(false);

      const x = Math.min(currentBox.startX, currentBox.curX);
      const y = Math.min(currentBox.startY, currentBox.curY);
      const width = Math.abs(currentBox.curX - currentBox.startX);
      const height = Math.abs(currentBox.curY - currentBox.startY);

      setCurrentBox(null);

      if (width >= 16 && height >= 16) {
        const currentArmed = useCanvasStore.getState().armedDonorKey;
        const newBox: WireframeBox = {
          id: `box_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          x,
          y,
          width,
          height,
          tag: "",
          donorKey: currentArmed || undefined,
        };
        if (currentArmed) setArmedDonorKey(null);
        setBoxes((prev) => [...prev, newBox]);
        setSelectedBoxId(newBox.id);
      }
    },
    [isDrawing, currentBox, setArmedDonorKey, setBoxes, setSelectedBoxId],
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {}
      setIsDrawing(false);
      setCurrentBox(null);
    },
    [],
  );

  const collectExistingDonorKeys = useCallback(() => {
    const existingDonorKeys = new Set<string>();
    for (const b of boxes) {
      if (b.donorKey) existingDonorKeys.add(b.donorKey);
      if (b.consumedDonorKeys) {
        for (const ck of b.consumedDonorKeys) existingDonorKeys.add(ck);
      }
    }
    return existingDonorKeys;
  }, [boxes]);

  const handleAutoTraceFigma = useCallback(() => {
    const containerWidth =
      containerRef.current?.clientWidth ||
      (typeof viewportWidth === "number" ? viewportWidth : 1440);

    const autoBoxes = buildWireframeBoxesFromTree(currentJson, {
      containerWidth,
      overlayMetrics,
      scaleMode: figmaScaleMode,
      existingDonorKeys: collectExistingDonorKeys(),
    });

    if (autoBoxes.length === 0) return;

    setBoxes((prev) => [...prev, ...autoBoxes]);
    setSelectedBoxId(autoBoxes[0].id);
  }, [
    viewportWidth,
    currentJson,
    overlayMetrics,
    figmaScaleMode,
    collectExistingDonorKeys,
    setBoxes,
    setSelectedBoxId,
  ]);

  const handleAiTraceFigma = useCallback(async () => {
    if (isAiTracing) return;

    const containerWidth =
      containerRef.current?.clientWidth ||
      (typeof viewportWidth === "number" ? viewportWidth : 1440);
    const existingDonorKeys = collectExistingDonorKeys();

    const aiNodes = prepareAiLayoutInput(currentJson, {
      containerWidth,
      overlayMetrics,
      scaleMode: figmaScaleMode,
      existingDonorKeys,
    });

    if (aiNodes.length === 0) return;

    const store = useCanvasStore.getState();
    setIsAiTracing(true);
    try {
      let rawPreviewImage = findFigmaPreviewImage(
        currentJson,
        existingDonorKeys,
      );
      if (!rawPreviewImage && overlayMetrics?.overlayImage) {
        rawPreviewImage = overlayMetrics.overlayImage;
      }
      if (!rawPreviewImage) {
        try {
          const pp = await getPixelPerfectSettings();
          if (pp?.image) rawPreviewImage = pp.image;
        } catch {}
      }

      const previewImage = await compressPreviewImageForAi(rawPreviewImage);

      const res = await generateWireframeLayoutAction({
        nodes: aiNodes,
        containerWidth,
        previewImage,
      });

      if (!res.success || !res.groups || res.groups.length === 0) {
        store.showHud(
          res.error || "AI не смог разобрать структуру секции",
          "warning",
        );
        return;
      }

      const aiBoxes = buildWireframeBoxesFromAiPlan(currentJson, res.groups, {
        containerWidth,
        overlayMetrics,
        scaleMode: figmaScaleMode,
        existingDonorKeys,
      });

      if (aiBoxes.length === 0) return;

      setBoxes((prev) => [...prev, ...aiBoxes]);
      setSelectedBoxId(aiBoxes[0].id);
      store.showHud(
        `AI разметил ${aiBoxes.length} блоков (включая списки)`,
        "success",
      );
    } catch (err: unknown) {
      console.error("[TracingWireframeOverlay] AI Trace error:", err);
      const msg = err instanceof Error ? err.message : "Ошибка AI разметки";
      store.showHud(msg, "warning");
    } finally {
      setIsAiTracing(false);
    }
  }, [
    isAiTracing,
    viewportWidth,
    collectExistingDonorKeys,
    currentJson,
    overlayMetrics,
    figmaScaleMode,
    setBoxes,
    setSelectedBoxId,
  ]);

  const selectedUlBox = useMemo(() => {
    if (!selectedBoxId) return null;
    const box = boxes.find((b) => b.id === selectedBoxId);
    if (!box) return null;
    const donor = box.donorKey ? donorNodeByKey.get(box.donorKey) : null;
    const effectiveTag = (box.tag || donor?.tag || "").trim().toLowerCase();
    return effectiveTag === "ul" ? box : null;
  }, [selectedBoxId, boxes, donorNodeByKey]);

  const selectedUlChildrenCount = useMemo(() => {
    if (!selectedUlBox) return 0;
    const directLis = boxes.filter(
      (b) =>
        b.parentId === selectedUlBox.id &&
        (b.tag || "").trim().toLowerCase() === "li",
    );
    if (directLis.length > 0) return directLis.length;

    const boxById = new Map(boxes.map((b) => [b.id, b]));
    const ulIdSet = new Set(ulBoxes.map((b) => b.id));
    return boxes.filter((b) => {
      if (b.id === selectedUlBox.id || isSyntheticLayoutWrapperBox(b)) {
        return false;
      }
      const ancUl = getNearestUlAncestorId(b, boxById, ulIdSet);
      if (ancUl === selectedUlBox.id) return true;
      if (ancUl !== null) return false;
      const donor = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
      const t = (b.tag || donor?.tag || "").trim().toLowerCase();
      if (NON_CAPTURE_TAGS.has(t)) return false;
      return isBoxInsideUl(b, selectedUlBox);
    }).length;
  }, [selectedUlBox, boxes, ulBoxes, donorNodeByKey]);

  const deleteBox = useCallback(
    (id: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setBoxes((prev) =>
        dissolveUlInBoxes(prev, id, true, undefined, donorNodeByKey),
      );
      if (selectedBoxId === id) setSelectedBoxId(null);
    },
    [selectedBoxId, setBoxes, setSelectedBoxId, donorNodeByKey],
  );

  const updateBoxTag = useCallback(
    (id: string, tag: string) => {
      setBoxes((prev) => {
        const targetBox = prev.find((b) => b.id === id);
        if (!targetBox) return prev;

        if (tag === "ul") {
          const boxById = new Map(prev.map((b) => [b.id, b]));
          const ulIds = new Set(
            prev
              .filter((b) => {
                const d = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
                return (b.tag || d?.tag || "").trim().toLowerCase() === "ul";
              })
              .map((b) => b.id),
          );

          let enclosingParentId = targetBox.parentId;
          if (!enclosingParentId) {
            let bestParent: WireframeBox | null = null;
            for (const cand of prev) {
              if (cand.id === id) continue;
              const d = cand.donorKey
                ? donorNodeByKey.get(cand.donorKey)
                : null;
              const candTag = (cand.tag || d?.tag || "").trim().toLowerCase();
              if (cand.donorKey && !CONTAINER_CANDIDATE_TAGS.has(candTag)) {
                continue;
              }
              if (!CONTAINER_CANDIDATE_TAGS.has(candTag)) continue;
              if (isBoxInsideUl(targetBox, cand)) {
                if (
                  !bestParent ||
                  cand.width * cand.height <=
                    bestParent.width * bestParent.height
                ) {
                  bestParent = cand;
                }
              }
            }
            if (bestParent) {
              enclosingParentId = bestParent.id;
            }
          }

          const ancestorUlIds = new Set<string>();
          let walkPid = enclosingParentId;
          const walkVisited = new Set<string>();
          while (walkPid && !walkVisited.has(walkPid)) {
            walkVisited.add(walkPid);
            if (ulIds.has(walkPid)) ancestorUlIds.add(walkPid);
            walkPid = boxById.get(walkPid)?.parentId;
          }

          const hasChildUl = (wrapperId: string): boolean => {
            for (const b of prev) {
              if (b.parentId !== wrapperId) continue;
              const d = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
              if (isUlOrOlTag(b, d)) return true;
              if (hasChildUl(b.id)) return true;
            }
            return false;
          };

          const droppedSyntheticIds = new Set<string>();
          const droppedDonorKeys = new Set<string>(
            targetBox.consumedDonorKeys || [],
          );
          for (const b of prev) {
            if (b.id === id) continue;
            const d = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
            const isTransparentGroup =
              isSyntheticLayoutWrapperBox(b) ||
              (!hasVisualBoxStyle(b.style) &&
                !isUlOrOlTag(b, d) &&
                !isIconWireframeBox(b, d) &&
                !isImageWireframeBox(b, d) &&
                !(d?.text && d.text.trim()) &&
                ((b.tag || d?.tag || "").trim().toLowerCase() === "div" ||
                  (b.tag || d?.tag || "").trim().toLowerCase() === "") &&
                prev.some((ch) => ch.parentId === b.id));
            if (!isTransparentGroup) continue;
            const ancUl = getNearestUlAncestorId(b, boxById, ulIds);
            if (ancUl && ancUl !== id && !ancestorUlIds.has(ancUl)) continue;
            if (hasChildUl(b.id)) continue;
            if (isBoxInsideUl(b, targetBox)) {
              droppedSyntheticIds.add(b.id);
              if (b.donorKey) droppedDonorKeys.add(b.donorKey);
              if (b.consumedDonorKeys) {
                for (const ck of b.consumedDonorKeys) droppedDonorKeys.add(ck);
              }
            }
          }

          const capturedContent: WireframeBox[] = [];
          const next = prev
            .filter((b) => !droppedSyntheticIds.has(b.id))
            .map((b) => {
              if (b.id === id) {
                return {
                  ...b,
                  tag: "ul",
                  parentId: enclosingParentId,
                  prevParentId:
                    b.prevParentId !== undefined
                      ? b.prevParentId
                      : targetBox.parentId,
                  consumedDonorKeys:
                    droppedDonorKeys.size > 0
                      ? Array.from(droppedDonorKeys)
                      : undefined,
                };
              }
              if (b.id === enclosingParentId) return b;

              const donor = b.donorKey ? donorNodeByKey.get(b.donorKey) : null;
              const t = (b.tag || donor?.tag || "").trim().toLowerCase();
              if (NON_CAPTURE_TAGS.has(t)) return b;

              const parentWasDropped = Boolean(
                b.parentId && droppedSyntheticIds.has(b.parentId),
              );
              const ancUl = getNearestUlAncestorId(b, boxById, ulIds);
              const alreadyInOtherUl =
                ancUl !== null && ancUl !== id && !ancestorUlIds.has(ancUl);

              if (alreadyInOtherUl) return b;

              const parentBox = b.parentId ? boxById.get(b.parentId) : null;
              const parentIsInsideTarget =
                parentBox &&
                parentBox.id !== id &&
                !droppedSyntheticIds.has(parentBox.id) &&
                isBoxInsideUl(parentBox, targetBox);

              if (parentIsInsideTarget) {
                return b;
              }

              if (parentWasDropped || isBoxInsideUl(b, targetBox)) {
                const updated: WireframeBox = {
                  ...b,
                  prevParentId:
                    b.prevParentId !== undefined
                      ? b.prevParentId
                      : parentWasDropped
                        ? undefined
                        : b.parentId,
                  parentId: id,
                };
                capturedContent.push(updated);
                return updated;
              }
              return b;
            });

          if (capturedContent.length >= 2 && !targetBox.listDirection) {
            const autoDir = detectListDirectionFromItems(
              capturedContent,
              donorNodeByKey,
            );
            return applyLiveTransformToUl(
              next,
              id,
              targetBox.listItemPreset || "none",
              autoDir,
              donorNodeByKey,
            );
          }

          return next;
        }

        return dissolveUlInBoxes(prev, id, false, tag, donorNodeByKey);
      });
    },
    [setBoxes, donorNodeByKey],
  );

  const updateBoxListPreset = useCallback(
    (id: string, preset: ListItemPreset) => {
      setBoxes((prev) => {
        const ulBox = prev.find((b) => b.id === id);
        if (!ulBox) return prev;
        return applyLiveTransformToUl(
          prev,
          id,
          preset,
          ulBox.listDirection || "auto",
          donorNodeByKey,
        );
      });
    },
    [setBoxes, donorNodeByKey],
  );

  const applyListPresetToAll = useCallback(
    (preset: ListItemPreset) => {
      const ulIds = ulBoxes.map((b) => b.id);
      setBoxes((prev) => {
        let next = prev;
        for (const ulId of ulIds) {
          const ulBox = next.find((b) => b.id === ulId);
          if (!ulBox) continue;
          next = applyLiveTransformToUl(
            next,
            ulId,
            preset,
            ulBox.listDirection || "auto",
            donorNodeByKey,
          );
        }
        return next;
      });
    },
    [ulBoxes, setBoxes, donorNodeByKey],
  );

  const updateBoxListDirection = useCallback(
    (id: string, direction: ListDirection) => {
      setBoxes((prev) => {
        const ulBox = prev.find((b) => b.id === id);
        if (!ulBox) return prev;
        return applyLiveTransformToUl(
          prev,
          id,
          ulBox.listItemPreset || "none",
          direction,
          donorNodeByKey,
        );
      });
    },
    [setBoxes, donorNodeByKey],
  );

  const applyListDirectionToAll = useCallback(
    (direction: ListDirection) => {
      const ulIds = ulBoxes.map((b) => b.id);
      setBoxes((prev) => {
        let next = prev;
        for (const ulId of ulIds) {
          const ulBox = next.find((b) => b.id === ulId);
          if (!ulBox) continue;
          next = applyLiveTransformToUl(
            next,
            ulId,
            ulBox.listItemPreset || "none",
            direction,
            donorNodeByKey,
          );
        }
        return next;
      });
    },
    [ulBoxes, setBoxes, donorNodeByKey],
  );

  const toggleBoxFlex = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setBoxes((prev) =>
        prev.map((b) => {
          if (b.id !== id) return b;
          const currentStyle = b.style || "";
          const hasFlex = /display\s*:\s*flex/i.test(currentStyle);
          if (hasFlex) {
            const cleaned = currentStyle
              .replace(/display\s*:\s*flex\s*;?/gi, "")
              .replace(/flex-direction\s*:\s*row\s*;?/gi, "")
              .replace(/align-items\s*:\s*[^;]+;?/gi, "")
              .replace(/gap\s*:\s*[^;]+;?/gi, "")
              .trim();
            return { ...b, style: cleaned || undefined };
          }
          const prefix = currentStyle
            ? `${currentStyle.replace(/;?$/, ";")} `
            : "";
          return {
            ...b,
            tag: b.tag || "div",
            style:
              `${prefix}display: flex; flex-direction: row; align-items: flex-start;`.trim(),
          };
        }),
      );
    },
    [setBoxes],
  );

  const detachBoxDonor = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setBoxes((prev) =>
        prev.map((b) => (b.id === id ? { ...b, donorKey: undefined } : b)),
      );
    },
    [setBoxes],
  );

  const assignArmedDonorToBox = useCallback(
    (boxId: string) => {
      if (armedDonorKey) {
        setBoxes((prev) =>
          prev.map((b) =>
            b.id === boxId ? { ...b, donorKey: armedDonorKey } : b,
          ),
        );
        setArmedDonorKey(null);
      }
      setSelectedBoxId(boxId);
    },
    [armedDonorKey, setArmedDonorKey, setBoxes, setSelectedBoxId],
  );

  const executeCommit = useCallback(
    async (sectionClassName: string) => {
      if (boxes.length === 0 || isCommitting) return;
      setIsCommitting(true);

      try {
        const store = useCanvasStore.getState();
        const currentTree = store.currentJson;

        const usedDonorKeys = new Set<string>();
        const donorMap = new Map<string, HtmlNode>();
        const donorSyntheticClasses = new Set<string>();

        const collectDonorSynthetic = (n: HtmlNode) => {
          (n.class || "")
            .trim()
            .split(/\s+/)
            .filter((c) => c && isSyntheticNodeClass(c))
            .forEach((c) => donorSyntheticClasses.add(c));
          if (Array.isArray(n.children)) {
            n.children.forEach(collectDonorSynthetic);
          }
        };

        for (const box of boxes) {
          if (box.donorKey) {
            const donorNode = findNodeInTree(currentTree, box.donorKey);
            if (donorNode) {
              donorMap.set(box.donorKey, donorNode);
              usedDonorKeys.add(box.donorKey);
              collectDonorSynthetic(donorNode);
            }
          }
          if (box.consumedDonorKeys) {
            for (const ck of box.consumedDonorKeys) {
              usedDonorKeys.add(ck);
            }
          }
        }

        let generatedNodes = compileWireframeBoxesToTree(boxes, donorMap);

        if (generatedNodes.length === 0) {
          store.showHud(
            "Compilation produced empty tree — aborted.",
            "warning",
          );
          setIsCommitting(false);
          return;
        }

        let generatedClassesCount = 0;
        const pendingScssMap = new Map<string, string>();
        let colorVarsForEmbed: string[] = [];

        if (sectionClassName.trim()) {
          colorVarsForEmbed = await getColorVariables().catch(() => []);
          const colorMap = buildColorMap(colorVarsForEmbed || []);

          const { nodes: bemNodes, classStylesMap } =
            applySectionClassAndExtractScss(
              generatedNodes,
              sectionClassName,
              colorMap,
            );
          generatedNodes = bemNodes;
          generatedClassesCount = classStylesMap.size;
          classStylesMap.forEach((v, k) => pendingScssMap.set(k, v));
        }

        const treeWithoutDonors =
          usedDonorKeys.size > 0
            ? removeNodesByKeys(currentTree, usedDonorKeys)
            : currentTree;

        const nextTree = [...treeWithoutDonors, ...generatedNodes];

        if (pendingScssMap.size > 0 || donorSyntheticClasses.size > 0) {
          const rawScss = (await getGlobalScss().catch(() => "")) || "";
          let currentScss = rawScss;

          if (colorVarsForEmbed.length > 0) {
            currentScss = embedColorVariablesIntoScss(
              currentScss,
              colorVarsForEmbed,
            );
          }

          for (const [cls, scssProps] of pendingScssMap.entries()) {
            const fullSnippet = `.${cls} {\n${scssProps}\n}`;
            currentScss = updateClassInGlobalScss(
              currentScss,
              cls,
              fullSnippet,
            );
          }

          if (donorSyntheticClasses.size > 0) {
            const usedInNextTree = new Set<string>();
            const collectUsed = (list: HtmlNode[]) => {
              for (const n of list) {
                (n.class || "")
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .forEach((c) => usedInNextTree.add(c));
                if (Array.isArray(n.children)) collectUsed(n.children);
              }
            };
            collectUsed(nextTree);

            for (const synCls of donorSyntheticClasses) {
              if (!usedInNextTree.has(synCls)) {
                currentScss = updateClassInGlobalScss(currentScss, synCls, "");
              }
            }
          }

          if (currentScss !== rawScss) {
            await saveGlobalScss(currentScss);
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("plaza-styles-updated", {
                  detail: currentScss,
                }),
              );
            }
          }
        }

        if (store.isSplit) {
          const newKeys: string[] = [];
          for (const node of generatedNodes) {
            newKeys.push(...collectAllDescendantKeys(node));
          }
          store.setRightKeys((prev) => {
            const next = new Set(prev);
            usedDonorKeys.forEach((k) => next.delete(k));
            newKeys.forEach((k) => next.add(k));
            return next;
          });
          store.showHud(
            `Created ${boxes.length} frame(s)${
              generatedClassesCount > 0
                ? ` + ${generatedClassesCount} SCSS class(es)`
                : ""
            } in Template Pane 2!`,
            "success",
          );
        } else {
          store.showHud(
            `Created ${boxes.length} frame(s)${
              generatedClassesCount > 0
                ? ` + ${generatedClassesCount} SCSS class(es)`
                : ""
            } on Canvas!`,
            "success",
          );
        }

        setArmedDonorKey(null);
        setIsListModalOpen(false);
        setBoxes([]);
        setSelectedBoxId(null);
        setIsClassModalOpen(false);
        setSectionClassInput("");
        await store.persist(nextTree);
        onClose();
      } catch (err) {
        console.error("[TracingWireframeOverlay] Commit error:", err);
      } finally {
        setIsCommitting(false);
      }
    },
    [
      boxes,
      isCommitting,
      setArmedDonorKey,
      setBoxes,
      setSelectedBoxId,
      onClose,
    ],
  );

  const handleOpenCommitModal = useCallback(() => {
    if (boxes.length === 0) return;
    setIsListModalOpen(false);
    setSectionClassInput("");
    setIsClassModalOpen(true);
  }, [boxes.length]);

  const handleClearAll = useCallback(() => {
    setIsListModalOpen(false);
    setBoxes([]);
    setSelectedBoxId(null);
  }, [setBoxes, setSelectedBoxId]);

  const handleExit = useCallback(() => {
    setIsListModalOpen(false);
    setArmedDonorKey(null);
    onClose();
  }, [setArmedDonorKey, onClose]);

  return {
    containerRef,
    mounted,
    useSnap,
    setUseSnap,
    figmaScaleMode,
    setFigmaScaleMode,
    isListModalOpen,
    setIsListModalOpen,
    isAiTracing,
    isClassModalOpen,
    setIsClassModalOpen,
    sectionClassInput,
    setSectionClassInput,
    isCommitting,
    currentBox,
    figmaNodesCount,
    donorNodeByKey,
    ulBoxes,
    configuredUlCount,
    selectedUlBox,
    selectedUlChildrenCount,
    handlePointerDown,
    handlePointerMove,
    finishDrawing,
    handlePointerCancel,
    handleAutoTraceFigma,
    handleAiTraceFigma,
    deleteBox,
    updateBoxTag,
    updateBoxListPreset,
    applyListPresetToAll,
    updateBoxListDirection,
    applyListDirectionToAll,
    toggleBoxFlex,
    detachBoxDonor,
    assignArmedDonorToBox,
    executeCommit,
    handleOpenCommitModal,
    handleClearAll,
    handleExit,
  };
}
