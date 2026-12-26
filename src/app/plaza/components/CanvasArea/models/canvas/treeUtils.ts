import type { HtmlNode } from "@/types/HtmlNode";
import {
  generateNodeKey,
  findNodeByKey,
  removeNodeFromTree,
  isDescendant,
} from "@/store/htmlTree";

export const getNodeKey = (node: HtmlNode | null | undefined): string =>
  node?._key || (node as any)?.id || "";

export function findNodeInTree(
  nodes: HtmlNode[],
  key: string,
): HtmlNode | null {
  if (!Array.isArray(nodes)) return null;
  for (const n of nodes) {
    if (getNodeKey(n) === key) return n;
    if (Array.isArray(n.children)) {
      const f = findNodeInTree(n.children, key);
      if (f) return f;
    }
  }
  return null;
}

export function findRootAncestorKey(
  tree: HtmlNode[],
  targetKey: string,
): string | null {
  if (!Array.isArray(tree) || !targetKey) return null;
  for (const rootNode of tree) {
    const rootKey = getNodeKey(rootNode);
    if (rootKey === targetKey) return rootKey;
    if (
      Array.isArray(rootNode.children) &&
      Boolean(findNodeInTree(rootNode.children, targetKey))
    ) {
      return rootKey;
    }
  }
  return null;
}

export function ensureUniqueKeys(
  nodes: HtmlNode[],
  seen: Set<string> = new Set(),
): HtmlNode[] {
  return nodes.map((node) => {
    let nextKey = node._key;
    if (!nextKey || seen.has(nextKey)) {
      nextKey = generateNodeKey();
    }
    seen.add(nextKey);

    return {
      ...node,
      _key: nextKey,
      children: Array.isArray(node.children)
        ? ensureUniqueKeys(node.children, seen)
        : node.children,
    };
  });
}

export function getAllCollapsibleKeys(
  nodes: HtmlNode[] | null | undefined,
): string[] {
  if (!nodes || !Array.isArray(nodes)) return [];
  const keys: string[] = [];

  function traverse(list: HtmlNode[]) {
    for (const node of list) {
      if (Array.isArray(node.children) && node.children.length > 0) {
        if (node._key) keys.push(node._key);
        traverse(node.children);
      }
    }
  }

  traverse(nodes);
  return keys;
}

export function computeToggledCollapsedKeys(
  tree: HtmlNode[],
  currentCollapsed: Set<string>,
): Set<string> {
  const allKeys = getAllCollapsibleKeys(tree);
  if (allKeys.length === 0) return new Set();
  const allCollapsed = allKeys.every((k) => currentCollapsed.has(k));
  return allCollapsed ? new Set() : new Set(allKeys);
}

export function toggleFolderInSet(
  prev: Set<string>,
  folderName: string,
): Set<string> {
  if (prev.has(folderName)) return new Set();
  return new Set([folderName]);
}
export function hasTreeNodes(nodes: unknown): boolean {
  return Array.isArray(nodes) && nodes.length > 0;
}

export function findNodeByCriteria(
  nodes: HtmlNode[],
  criteria: {
    key?: string | null;
    className?: string;
    tag?: string;
    text?: string;
  },
): HtmlNode | null {
  const { key, className, tag, text } = criteria;

  if (key) {
    for (const root of nodes) {
      const found = findNodeByKey(root, key);
      if (found) return found;
    }
  }

  const safeClassName =
    typeof className === "string"
      ? className
      : typeof (className as any)?.baseVal === "string"
        ? (className as any).baseVal
        : "";

  const findFallback = (list: HtmlNode[]): HtmlNode | null => {
    for (const node of list) {
      if (safeClassName && node.class) {
        const classes = node.class.split(/\s+/).filter(Boolean);
        const targetClasses = safeClassName.trim().split(/\s+/).filter(Boolean);
        const specificClass = targetClasses[targetClasses.length - 1]?.replace(
          /^\./,
          "",
        );
        if (specificClass && classes.includes(specificClass)) {
          return node;
        }
      }

      if (
        text &&
        node.text?.trim() === text.trim() &&
        (!tag || node.tag === tag)
      ) {
        return node;
      }

      if (Array.isArray(node.children) && node.children.length > 0) {
        const found = findFallback(node.children);
        if (found) return found;
      }
    }
    return null;
  };

  return findFallback(nodes);
}

export function collectAllDescendantKeys(
  node: HtmlNode | null | undefined,
): string[] {
  if (!node) return [];
  const keys: string[] = [];
  function walk(n: HtmlNode) {
    const k = getNodeKey(n);
    if (k) keys.push(k);
    if (Array.isArray(n?.children)) {
      for (const child of n.children) {
        walk(child);
      }
    }
  }
  walk(node);
  return keys;
}

export function removeNodesByKeys(
  nodes: HtmlNode[],
  keys: Set<string>,
): HtmlNode[] {
  if (!Array.isArray(nodes)) return [];
  return nodes
    .filter((n) => !keys.has(getNodeKey(n)))
    .map((n) => {
      if (Array.isArray(n.children)) {
        return {
          ...n,
          children: removeNodesByKeys(n.children, keys),
        };
      }
      return n;
    });
}

export function extractNodesByKeys(
  nodes: HtmlNode[],
  keys: Set<string>,
): HtmlNode[] {
  if (!Array.isArray(nodes)) return [];
  const found: HtmlNode[] = [];
  function walk(list: HtmlNode[]) {
    for (const item of list) {
      if (keys.has(getNodeKey(item))) {
        found.push(item);
      } else if (Array.isArray(item.children)) {
        walk(item.children);
      }
    }
  }
  walk(nodes);
  return found;
}

export function isRowContainer(node: HtmlNode): boolean {
  const rawClass = (node.class || "").toLowerCase();
  const rawStyle = (node.style || "").toLowerCase();

  if (rawStyle.includes("flex-direction: row")) return true;
  if (rawStyle.includes("flex-direction: column")) return false;

  const cls = rawClass.replace(/[-_]/g, " ");
  if (
    rawClass.includes("flex-col") ||
    rawClass.includes("flex-column") ||
    cls.includes("flex col")
  ) {
    return false;
  }

  if (
    rawClass.includes("flex-row") ||
    cls.includes("flex row") ||
    rawClass.includes("grid")
  ) {
    return true;
  }

  return rawClass.includes("flex") || rawStyle.includes("display: flex");
}

export function normalizeSelectedKeys(
  tree: HtmlNode[],
  selectedKeys: Set<string>,
): string[] {
  if (!tree || selectedKeys.size === 0) return [];
  const result: string[] = [];

  function traverse(list: HtmlNode[]) {
    for (const node of list) {
      const key = getNodeKey(node);
      if (key && selectedKeys.has(key)) {
        result.push(key);
      } else if (Array.isArray(node.children) && node.children.length > 0) {
        traverse(node.children);
      }
    }
  }

  traverse(tree);
  return result;
}

export function insertNodesAdjacent(
  nodes: HtmlNode[],
  targetKey: string,
  nodesToInsert: HtmlNode[],
  position: "before" | "after",
): HtmlNode[] {
  const result: HtmlNode[] = [];
  for (const node of nodes) {
    if (getNodeKey(node) === targetKey) {
      if (position === "before") {
        result.push(...nodesToInsert, node);
      } else {
        result.push(node, ...nodesToInsert);
      }
    } else if (Array.isArray(node.children)) {
      result.push({
        ...node,
        children: insertNodesAdjacent(
          node.children,
          targetKey,
          nodesToInsert,
          position,
        ),
      });
    } else {
      result.push(node);
    }
  }
  return result;
}

export function insertNodesInside(
  nodes: HtmlNode[],
  targetKey: string,
  nodesToInsert: HtmlNode[],
): HtmlNode[] {
  return nodes.map((node) => {
    if (getNodeKey(node) === targetKey) {
      return {
        ...node,
        children: [
          ...(Array.isArray(node.children) ? node.children : []),
          ...nodesToInsert,
        ],
      };
    }
    if (Array.isArray(node.children)) {
      return {
        ...node,
        children: insertNodesInside(node.children, targetKey, nodesToInsert),
      };
    }
    return node;
  });
}

export function moveNodesGroup(
  tree: HtmlNode[],
  sourceKeys: string[],
  targetKey: string,
  position: "before" | "after" | "inside",
): HtmlNode[] {
  if (!tree || sourceKeys.length === 0 || !targetKey) return tree;
  if (sourceKeys.includes(targetKey)) return tree;

  for (const key of sourceKeys) {
    const node = findNodeInTree(tree, key);
    if (node && isDescendant(node, targetKey)) {
      return tree;
    }
  }

  let currentTree = tree;
  const nodesToMove: HtmlNode[] = [];

  for (const key of sourceKeys) {
    const { updatedNodes, removedNode } = removeNodeFromTree(currentTree, key);
    if (removedNode) {
      nodesToMove.push(removedNode);
      currentTree = updatedNodes;
    }
  }

  if (nodesToMove.length === 0) return tree;

  if (position === "inside") {
    return insertNodesInside(currentTree, targetKey, nodesToMove);
  }
  return insertNodesAdjacent(currentTree, targetKey, nodesToMove, position);
}

export function sortKeysByTreeOrder(
  tree: HtmlNode[],
  keys: Set<string> | string[],
): string[] {
  const keySet = keys instanceof Set ? keys : new Set(keys);
  const ordered: string[] = [];

  function traverse(nodes: HtmlNode[]) {
    for (const node of nodes) {
      const k = getNodeKey(node);
      if (k && keySet.has(k)) {
        ordered.push(k);
      }
      if (Array.isArray(node.children)) {
        traverse(node.children);
      }
    }
  }

  traverse(tree);
  return ordered;
}

export function cloneTemplateWithKeyMapping(
  node: HtmlNode,
  keyMap: Map<string, string>,
): HtmlNode {
  const oldKey = getNodeKey(node);
  const newKey = generateNodeKey();
  if (oldKey) {
    keyMap.set(oldKey, newKey);
  }

  const { id: _unusedId, ...rest } = node as any;

  return {
    ...rest,
    _key: newKey,
    children: Array.isArray(node.children)
      ? node.children.map((child) => cloneTemplateWithKeyMapping(child, keyMap))
      : node.children,
  };
}

export function duplicateNodesGroup(
  tree: HtmlNode[],
  sourceKeys: string[],
): HtmlNode[] {
  if (!tree || sourceKeys.length === 0) return tree;

  const orderedKeys = sortKeysByTreeOrder(tree, sourceKeys);
  if (orderedKeys.length === 0) return tree;

  const keyMap = new Map<string, string>();
  const clonedNodes: HtmlNode[] = [];

  for (const key of orderedKeys) {
    const orig = findNodeInTree(tree, key);
    if (orig) {
      clonedNodes.push(cloneTemplateWithKeyMapping(orig, keyMap));
    }
  }

  if (clonedNodes.length === 0) return tree;

  const anchorKey = orderedKeys[orderedKeys.length - 1];
  return insertNodesAdjacent(tree, anchorKey, clonedNodes, "after");
}

export function collectAllTreeKeys(nodes: HtmlNode[]): Set<string> {
  const keys = new Set<string>();
  function walk(list: HtmlNode[]) {
    for (const node of list) {
      const k = getNodeKey(node);
      if (k) keys.add(k);
      if (Array.isArray(node.children)) {
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return keys;
}

export function findNewCollapsibleRootKeys(
  nodes: HtmlNode[],
  existingKeys: Set<string>,
): string[] {
  const result: string[] = [];
  function walk(list: HtmlNode[]) {
    for (const node of list) {
      const k = getNodeKey(node);
      if (k && !existingKeys.has(k)) {
        if (Array.isArray(node.children) && node.children.length > 0) {
          result.push(k);
        }
        continue;
      }
      if (Array.isArray(node.children)) {
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return result;
}

export function mutateNodeInTree(
  nodes: HtmlNode[],
  targetKey: string,
  updater: (node: HtmlNode) => HtmlNode,
): HtmlNode[] {
  return nodes.map((node) => {
    if (getNodeKey(node) === targetKey) {
      return updater(node);
    }
    if (Array.isArray(node.children)) {
      return {
        ...node,
        children: mutateNodeInTree(node.children, targetKey, updater),
      };
    }
    return node;
  });
}

export function splitWorkspaceNodes(
  currentJson: HtmlNode[],
  rightKeys: Set<string>,
  isSplit: boolean,
): { leftNodes: HtmlNode[]; rightNodes: HtmlNode[] } {
  if (!isSplit || rightKeys.size === 0) {
    return { leftNodes: currentJson, rightNodes: [] };
  }
  return {
    leftNodes: removeNodesByKeys(currentJson, rightKeys),
    rightNodes: extractNodesByKeys(currentJson, rightKeys),
  };
}

/**
 * Resolves the visible nodes when a section/node is isolated on the canvas,
 * including any extra nodes inserted right after it during isolation.
 */
export function resolveIsolatedNodes(
  nodes: HtmlNode[],
  activeSectionKey: string | null,
  isolatedExtraKeys: string[] = [],
): HtmlNode[] | null {
  if (!activeSectionKey) return null;
  const isolated = findNodeInTree(nodes, activeSectionKey);
  if (!isolated) return null;

  if (!isolatedExtraKeys || isolatedExtraKeys.length === 0) {
    return [isolated];
  }

  const includedKeys = new Set<string>(collectAllDescendantKeys(isolated));
  const result: HtmlNode[] = [isolated];

  for (const key of isolatedExtraKeys) {
    if (!key || includedKeys.has(key)) continue;
    const extra = findNodeInTree(nodes, key);
    if (!extra) continue;
    result.push(extra);
    for (const descKey of collectAllDescendantKeys(extra)) {
      includedKeys.add(descKey);
    }
  }

  return result;
}
