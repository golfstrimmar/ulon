import type { HtmlNode } from "@/types/HtmlNode";
import {
  getNodeKey,
  ensureUniqueKeys,
  collectAllTreeKeys,
  collectAllDescendantKeys,
  findNodeInTree,
  insertNodesAdjacent,
} from "./treeUtils";
import { extractStylesAndScriptsFromNodes } from "./stylesAndScriptsUtils";

export const PLAZA_MARKER_ATTR = "data-plaza-marker";

export function isMarkerNode(node: HtmlNode | null | undefined): boolean {
  return Boolean(node?.attributes?.[PLAZA_MARKER_ATTR] === "true");
}

export function findMarkerKeyInTree(nodes: HtmlNode[]): string | null {
  if (!Array.isArray(nodes)) return null;
  for (const node of nodes) {
    if (isMarkerNode(node)) {
      return getNodeKey(node) || null;
    }
    if (Array.isArray(node.children)) {
      const found = findMarkerKeyInTree(node.children);
      if (found) return found;
    }
  }
  return null;
}

export function createMarkerNode(): HtmlNode {
  return {
    tag: "div",
    text: "",
    class: "",
    style: "",
    attributes: { [PLAZA_MARKER_ATTR]: "true" },
    children: [],
    _key: `marker_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  };
}

export function replaceMarkerWithNodes(
  nodes: HtmlNode[],
  markerKey: string,
  replacementNodes: HtmlNode[],
  keepMarker = false,
): { nextTree: HtmlNode[]; replaced: boolean } {
  let replaced = false;

  function walk(list: HtmlNode[]): HtmlNode[] {
    const nextList: HtmlNode[] = [];
    for (const node of list) {
      if (!replaced && getNodeKey(node) === markerKey) {
        replaced = true;
        nextList.push(...replacementNodes);
        if (keepMarker) {
          nextList.push(node);
        }
      } else if (Array.isArray(node.children)) {
        nextList.push({
          ...node,
          children: walk(node.children),
        });
      } else {
        nextList.push(node);
      }
    }
    return nextList;
  }

  const nextTree = walk(nodes);
  return { nextTree, replaced };
}

export function prepareAppendedNodes(
  currentTree: HtmlNode[],
  rawData: HtmlNode | HtmlNode[],
  isSplit: boolean,
  markerOptions?: {
    markerKey?: string | null;
    keepMarker?: boolean;
    markerInRightPane?: boolean;
    insertAfterKey?: string | null;
    insertAfterInRightPane?: boolean;
    existingScss?: string;
    existingJs?: string;
  },
): {
  nextTree: HtmlNode[];
  extractedScss: string;
  extractedScripts: { name: string; code: string }[];
  addedRightKeys: string[];
  replacedMarkerKey: string | null;
  insertedAfterKey: string | null;
  insertedNodeKeys: string[];
} {
  const nodes: HtmlNode[] = Array.isArray(rawData) ? rawData : [rawData];
  const { cleanNodes, extractedScss, extractedScripts } =
    extractStylesAndScriptsFromNodes(nodes, {
      existingScss: markerOptions?.existingScss,
      existingJs: markerOptions?.existingJs,
    });

  const existingKeys = collectAllTreeKeys(currentTree);
  const nodesWithUniqueKeys = ensureUniqueKeys(cleanNodes, existingKeys);
  const insertedNodeKeys = nodesWithUniqueKeys
    .map((n) => getNodeKey(n))
    .filter(Boolean);

  let nextTree: HtmlNode[];
  let replacedMarkerKey: string | null = null;
  let insertedAfterKey: string | null = null;

  if (markerOptions?.markerKey) {
    const res = replaceMarkerWithNodes(
      currentTree,
      markerOptions.markerKey,
      nodesWithUniqueKeys,
      Boolean(markerOptions.keepMarker),
    );
    if (res.replaced) {
      nextTree = res.nextTree;
      replacedMarkerKey = markerOptions.markerKey;
    } else if (
      markerOptions?.insertAfterKey &&
      findNodeInTree(currentTree, markerOptions.insertAfterKey)
    ) {
      nextTree = insertNodesAdjacent(
        currentTree,
        markerOptions.insertAfterKey,
        nodesWithUniqueKeys,
        "after",
      );
      insertedAfterKey = markerOptions.insertAfterKey;
    } else {
      nextTree = [...currentTree, ...nodesWithUniqueKeys];
    }
  } else if (
    markerOptions?.insertAfterKey &&
    findNodeInTree(currentTree, markerOptions.insertAfterKey)
  ) {
    nextTree = insertNodesAdjacent(
      currentTree,
      markerOptions.insertAfterKey,
      nodesWithUniqueKeys,
      "after",
    );
    insertedAfterKey = markerOptions.insertAfterKey;
  } else {
    nextTree = [...currentTree, ...nodesWithUniqueKeys];
  }

  const shouldAddToRight = replacedMarkerKey
    ? Boolean(markerOptions?.markerInRightPane)
    : insertedAfterKey
      ? Boolean(markerOptions?.insertAfterInRightPane)
      : isSplit;

  const addedRightKeys: string[] = [];
  if (shouldAddToRight) {
    for (const node of nodesWithUniqueKeys) {
      addedRightKeys.push(...collectAllDescendantKeys(node));
    }
  }

  return {
    nextTree,
    extractedScss,
    extractedScripts,
    addedRightKeys,
    replacedMarkerKey,
    insertedAfterKey,
    insertedNodeKeys,
  };
}
