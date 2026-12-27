import type { HtmlNode } from "@/types/HtmlNode";
import { isDescendant } from "@/store/htmlTree";
import {
  getNodeKey,
  findNodeInTree,
  collectAllDescendantKeys,
  removeNodesByKeys,
  extractNodesByKeys,
  sortKeysByTreeOrder,
  cloneTemplateWithKeyMapping,
  mutateNodeInTree,
} from "./treeUtils";
import { isSyntheticNodeClass } from "./bemGenerator";

export interface DonorItem {
  key: string;
  tag: string;
  text: string;
  className: string;
  imgSrc: string | null;
  isSvg: boolean;
  node: HtmlNode;
}

export interface TemplateFillResult {
  nextTree: HtmlNode[];
  usedCount: number;
  excessCount: number;
  remainingClonedSlotKeys: string[];
  usedDonorKeys: string[];
  warning?: string;
}

export interface TemplateDuplicateReplaceResult {
  nextTree: HtmlNode[];
  nextRightKeys: Set<string>;
  nextTemplateSlotKeys: string[];
  keyMap: Map<string, string>;
}

export function extractDonorNodes(nodes: HtmlNode[]): DonorItem[] {
  if (!Array.isArray(nodes)) return [];
  const items: DonorItem[] = [];

  function walk(list: HtmlNode[]) {
    for (const node of list) {
      const key = getNodeKey(node);
      const tag = (node.tag || "").trim().toLowerCase();
      const text = (node.text || "").trim();
      const imgSrc = tag === "img" ? node.attributes?.src || null : null;
      const isSvg = tag === "svg";

      if (key && (text || imgSrc || isSvg)) {
        items.push({
          key,
          tag: tag || "div",
          text,
          className: (node.class || "").trim(),
          imgSrc,
          isSvg,
          node,
        });
      }

      if (isSvg) continue;

      if (Array.isArray(node.children) && node.children.length > 0) {
        walk(node.children);
      }
    }
  }

  walk(nodes);
  return items;
}

export function mergeDonorIntoTarget(
  tree: HtmlNode[],
  donorKeys: string[],
  targetKey: string,
): HtmlNode[] {
  if (!tree || donorKeys.length === 0 || !targetKey) return tree;
  if (donorKeys.includes(targetKey)) return tree;

  const targetNode = findNodeInTree(tree, targetKey);
  if (!targetNode) return tree;

  const donorNodes: HtmlNode[] = [];
  for (const dKey of donorKeys) {
    const dNode = findNodeInTree(tree, dKey);
    if (dNode) donorNodes.push(dNode);
  }
  if (donorNodes.length === 0) return tree;

  let nextText = targetNode.text;
  const currentClasses = new Set<string>(
    (targetNode.class || "").trim().split(/\s+/).filter(Boolean),
  );
  const nextAttributes: Record<string, string> = {
    ...(targetNode.attributes || {}),
  };
  const appendedChildren: HtmlNode[] = [];

  for (const donor of donorNodes) {
    if (typeof donor.text === "string" && donor.text.trim() !== "") {
      nextText = donor.text;
    }

    if (donor.class) {
      donor.class
        .trim()
        .split(/\s+/)
        .filter((cls) => Boolean(cls) && !isSyntheticNodeClass(cls))
        .forEach((cls) => currentClasses.add(cls));
    }

    if (donor.attributes && typeof donor.attributes === "object") {
      Object.assign(nextAttributes, donor.attributes);
    }

    if (Array.isArray(donor.children) && donor.children.length > 0) {
      appendedChildren.push(...donor.children);
    }
  }

  const nextClass = Array.from(currentClasses).join(" ");
  const treeWithoutDonors = removeNodesByKeys(tree, new Set(donorKeys));

  return mutateNodeInTree(treeWithoutDonors, targetKey, (item) => {
    const existingChildren = Array.isArray(item.children) ? item.children : [];
    return {
      ...item,
      text: nextText,
      class: nextClass,
      attributes:
        Object.keys(nextAttributes).length > 0
          ? nextAttributes
          : item.attributes,
      children: [...existingChildren, ...appendedChildren],
    };
  });
}

export function applyDonorToSlot(
  slotNode: HtmlNode,
  donorNode: HtmlNode,
): HtmlNode {
  const nextTag =
    slotNode.tag && slotNode.tag.trim() ? slotNode.tag : donorNode.tag || "div";

  let nextText = slotNode.text;
  if (typeof donorNode.text === "string" && donorNode.text.trim() !== "") {
    nextText = donorNode.text;
  }

  const classes = new Set<string>(
    (slotNode.class || "")
      .trim()
      .split(/\s+/)
      .filter((c) => Boolean(c) && !isSyntheticNodeClass(c)),
  );
  if (donorNode.class) {
    donorNode.class
      .trim()
      .split(/\s+/)
      .filter((c) => Boolean(c) && !isSyntheticNodeClass(c))
      .forEach((c) => classes.add(c));
  }
  const nextClass = Array.from(classes).join(" ");

  const nextAttributes: Record<string, string> = {
    ...(slotNode.attributes || {}),
  };
  if (donorNode.attributes && typeof donorNode.attributes === "object") {
    Object.assign(nextAttributes, donorNode.attributes);
  }

  let nextChildren = slotNode.children;
  if (
    (!slotNode.children || slotNode.children.length === 0) &&
    Array.isArray(donorNode.children) &&
    donorNode.children.length > 0
  ) {
    const childMap = new Map<string, string>();
    nextChildren = donorNode.children.map((c) =>
      cloneTemplateWithKeyMapping(c, childMap),
    );
  }

  return {
    ...slotNode,
    tag: nextTag,
    text: nextText,
    class: nextClass,
    attributes:
      Object.keys(nextAttributes).length > 0 ? nextAttributes : undefined,
    style: donorNode.style || slotNode.style,
    children: nextChildren,
  };
}

function collectAddedRightKeysForSlot(
  slotNode: HtmlNode,
  nextSlotNode: HtmlNode,
): string[] {
  if (
    (!slotNode.children || slotNode.children.length === 0) &&
    Array.isArray(nextSlotNode.children) &&
    nextSlotNode.children.length > 0
  ) {
    const keys: string[] = [];
    for (const child of nextSlotNode.children) {
      keys.push(...collectAllDescendantKeys(child));
    }
    return keys;
  }
  return [];
}

function replaceNodesByKeyMap(
  nodes: HtmlNode[],
  replacementByOldKey: Map<string, HtmlNode>,
): HtmlNode[] {
  return nodes.map((node) => {
    const k = getNodeKey(node);
    const replacement = k ? replacementByOldKey.get(k) : undefined;
    if (replacement) return replacement;
    if (Array.isArray(node.children)) {
      return {
        ...node,
        children: replaceNodesByKeyMap(node.children, replacementByOldKey),
      };
    }
    return node;
  });
}

export function replaceTemplateWithDuplicate(
  tree: HtmlNode[],
  rightKeys: Set<string>,
  slotKeys: string[],
): TemplateDuplicateReplaceResult | null {
  if (!tree || tree.length === 0 || rightKeys.size === 0) return null;

  const templateRoots = extractNodesByKeys(tree, rightKeys);
  if (templateRoots.length === 0) return null;

  const keyMap = new Map<string, string>();
  const replacementByOldKey = new Map<string, HtmlNode>();

  for (const root of templateRoots) {
    const oldKey = getNodeKey(root);
    if (!oldKey) continue;
    const clonedRoot = cloneTemplateWithKeyMapping(root, keyMap);
    replacementByOldKey.set(oldKey, clonedRoot);
  }

  if (replacementByOldKey.size === 0) return null;

  const nextTree = replaceNodesByKeyMap(tree, replacementByOldKey);

  const nextRightKeys = new Set<string>();
  for (const k of rightKeys) {
    if (!keyMap.has(k)) {
      nextRightKeys.add(k);
    }
  }
  for (const newKey of keyMap.values()) {
    nextRightKeys.add(newKey);
  }

  const nextTemplateSlotKeys = slotKeys
    .map((k) => keyMap.get(k))
    .filter((k): k is string => Boolean(k));

  return {
    nextTree,
    nextRightKeys,
    nextTemplateSlotKeys,
    keyMap,
  };
}

export function fillTemplateWithDonors(
  tree: HtmlNode[],
  rightKeys: Set<string>,
  slotKeys: string[],
  rawDonorKeys: string[],
): TemplateFillResult | null {
  if (
    !tree ||
    tree.length === 0 ||
    rightKeys.size === 0 ||
    slotKeys.length === 0
  ) {
    return null;
  }

  const templateRoots = extractNodesByKeys(tree, rightKeys);
  if (templateRoots.length === 0) return null;

  const validDonorKeys = rawDonorKeys.filter((k) => !rightKeys.has(k));
  if (validDonorKeys.length === 0) return null;

  const orderedDonors = sortKeysByTreeOrder(tree, validDonorKeys);
  if (orderedDonors.length === 0) return null;

  const keyMap = new Map<string, string>();
  let clonedRoots = templateRoots.map((root) =>
    cloneTemplateWithKeyMapping(root, keyMap),
  );

  const validSlotPairs = slotKeys
    .map((origKey) => ({
      origKey,
      clonedKey: keyMap.get(origKey),
    }))
    .filter((pair): pair is { origKey: string; clonedKey: string } =>
      Boolean(pair.clonedKey),
    );

  if (validSlotPairs.length === 0) return null;

  const slotsCount = validSlotPairs.length;
  const donorsToUse = orderedDonors.slice(0, slotsCount);
  const excessCount = Math.max(0, orderedDonors.length - slotsCount);

  const usedDonorSet = new Set<string>();
  donorsToUse.forEach((donorKey, idx) => {
    usedDonorSet.add(donorKey);
    const clonedSlotKey = validSlotPairs[idx].clonedKey;

    const donorNode = findNodeInTree(tree, donorKey);
    if (!donorNode) return;

    clonedRoots = mutateNodeInTree(clonedRoots, clonedSlotKey, (target) =>
      applyDonorToSlot(target, donorNode),
    );
  });

  const remainingClonedSlotKeys = validSlotPairs
    .slice(donorsToUse.length)
    .map((p) => p.clonedKey);

  const treeWithoutUsedDonors = removeNodesByKeys(tree, usedDonorSet);
  const nextTree = [...treeWithoutUsedDonors, ...clonedRoots];

  return {
    nextTree,
    usedCount: donorsToUse.length,
    excessCount,
    remainingClonedSlotKeys,
    usedDonorKeys: Array.from(usedDonorSet),
    warning:
      excessCount > 0
        ? `Filled ${donorsToUse.length} slots. ${excessCount} excess donor(s) skipped.`
        : undefined,
  };
}

export function fillSingleSlotInPlace(
  tree: HtmlNode[],
  rightKeys: Set<string>,
  targetSlotKey: string,
  donorKey: string,
): {
  nextTree: HtmlNode[];
  addedRightKeys: string[];
} | null {
  if (!tree || tree.length === 0 || !targetSlotKey || !donorKey) return null;
  if (rightKeys.has(donorKey)) return null;

  const slotNode = findNodeInTree(tree, targetSlotKey);
  const donorNode = findNodeInTree(tree, donorKey);
  if (!slotNode || !donorNode) return null;

  if (
    isDescendant(donorNode, targetSlotKey) ||
    isDescendant(slotNode, donorKey)
  ) {
    return null;
  }

  const nextSlotNode = applyDonorToSlot(slotNode, donorNode);
  const addedRightKeys = collectAddedRightKeysForSlot(slotNode, nextSlotNode);
  const updatedTree = mutateNodeInTree(tree, targetSlotKey, () => nextSlotNode);
  const nextTree = removeNodesByKeys(updatedTree, new Set([donorKey]));

  return { nextTree, addedRightKeys };
}

export function fillMultipleSlotsInPlace(
  tree: HtmlNode[],
  rightKeys: Set<string>,
  slotKeys: string[],
  rawDonorKeys: string[],
): {
  nextTree: HtmlNode[];
  filledCount: number;
  remainingSlotKeys: string[];
  addedRightKeys: string[];
  usedDonorKeys: string[];
  excessCount: number;
} | null {
  if (!tree || tree.length === 0 || slotKeys.length === 0) return null;

  const validDonorKeys = rawDonorKeys.filter((k) => !rightKeys.has(k));
  if (validDonorKeys.length === 0) return null;

  const orderedDonors = sortKeysByTreeOrder(tree, validDonorKeys);
  if (orderedDonors.length === 0) return null;

  const count = Math.min(slotKeys.length, orderedDonors.length);
  const excessCount = Math.max(0, orderedDonors.length - slotKeys.length);

  let currentTree = tree;
  const addedRightKeys: string[] = [];
  const usedDonorKeys: string[] = [];
  const filledSlotSet = new Set<string>();

  for (let i = 0; i < count; i++) {
    const targetSlotKey = slotKeys[i];
    const donorKey = orderedDonors[i];

    const slotNode = findNodeInTree(currentTree, targetSlotKey);
    const donorNode = findNodeInTree(currentTree, donorKey);
    if (!slotNode || !donorNode) continue;

    if (
      isDescendant(donorNode, targetSlotKey) ||
      isDescendant(slotNode, donorKey)
    ) {
      continue;
    }

    const nextSlotNode = applyDonorToSlot(slotNode, donorNode);
    addedRightKeys.push(
      ...collectAddedRightKeysForSlot(slotNode, nextSlotNode),
    );

    currentTree = mutateNodeInTree(
      currentTree,
      targetSlotKey,
      () => nextSlotNode,
    );
    usedDonorKeys.push(donorKey);
    filledSlotSet.add(targetSlotKey);
  }

  if (usedDonorKeys.length === 0) return null;

  const nextTree = removeNodesByKeys(currentTree, new Set(usedDonorKeys));
  const remainingSlotKeys = slotKeys.filter((k) => !filledSlotSet.has(k));

  return {
    nextTree,
    filledCount: usedDonorKeys.length,
    remainingSlotKeys,
    addedRightKeys,
    usedDonorKeys,
    excessCount,
  };
}
