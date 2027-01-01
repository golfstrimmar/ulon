import type {
  GeometricNestingResult,
  TracerBoxBase,
  TracerNodeRect,
} from "./types";

export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function isGeometricallyInside(
  inner: RectLike,
  outer: RectLike,
  tolerance = 4,
): boolean {
  const innerArea = inner.width * inner.height;
  const outerArea = outer.width * outer.height;
  if (innerArea <= 0 || outerArea <= 0) return false;

  const fullInside =
    inner.x >= outer.x - tolerance &&
    inner.y >= outer.y - tolerance &&
    inner.x + inner.width <= outer.x + outer.width + tolerance &&
    inner.y + inner.height <= outer.y + outer.height + tolerance;
  if (fullInside) return true;

  const cx = inner.x + inner.width / 2;
  const cy = inner.y + inner.height / 2;
  const centerInside =
    cx >= outer.x - tolerance &&
    cx <= outer.x + outer.width + tolerance &&
    cy >= outer.y - tolerance &&
    cy <= outer.y + outer.height + tolerance;
  if (!centerInside) return false;

  const ix1 = Math.max(inner.x, outer.x);
  const iy1 = Math.max(inner.y, outer.y);
  const ix2 = Math.min(inner.x + inner.width, outer.x + outer.width);
  const iy2 = Math.min(inner.y + inner.height, outer.y + outer.height);
  if (ix2 <= ix1 || iy2 <= iy1) return false;

  return ((ix2 - ix1) * (iy2 - iy1)) / innerArea >= 0.5;
}

export function screenRectToSource(
  rect: RectLike,
  options: { scale?: number; originX?: number; originY?: number } = {},
): RectLike {
  const scale = options.scale && options.scale > 0 ? options.scale : 1;
  const originX = options.originX || 0;
  const originY = options.originY || 0;
  return {
    x: Math.round((rect.x - originX) / scale),
    y: Math.round((rect.y - originY) / scale),
    width: Math.max(2, Math.round(rect.width / scale)),
    height: Math.max(2, Math.round(rect.height / scale)),
  };
}

export function sourceRectToScreen(
  rect: RectLike,
  options: { scale?: number; originX?: number; originY?: number } = {},
): RectLike {
  const scale = options.scale && options.scale > 0 ? options.scale : 1;
  const originX = options.originX || 0;
  const originY = options.originY || 0;
  return {
    x: Math.round(originX + rect.x * scale),
    y: Math.round(originY + rect.y * scale),
    width: Math.max(2, Math.round(rect.width * scale)),
    height: Math.max(2, Math.round(rect.height * scale)),
  };
}

export function computeGeometricNesting<TBox extends TracerBoxBase>(
  boxes: TBox[],
  nodes: TracerNodeRect[] = [],
): GeometricNestingResult<TBox> {
  // От больших к меньшим: меньшая вложенная рамка всегда рендерится выше объемлющей
  const sortedBoxes = [...boxes].sort(
    (a, b) => b.width * b.height - a.width * a.height,
  );

  const parentByBoxId = new Map<string, string | undefined>();
  const childBoxIdsByBoxId = new Map<string, string[]>();
  for (const box of sortedBoxes) {
    childBoxIdsByBoxId.set(box.id, []);
  }

  for (let i = 0; i < sortedBoxes.length; i++) {
    const child = sortedBoxes[i];
    let immediateParent: TBox | undefined;

    for (let j = 0; j < i; j++) {
      const candidate = sortedBoxes[j];
      if (candidate.width * candidate.height <= child.width * child.height) {
        continue;
      }
      if (isGeometricallyInside(child, candidate)) {
        if (
          !immediateParent ||
          candidate.width * candidate.height <=
            immediateParent.width * immediateParent.height
        ) {
          immediateParent = candidate;
        }
      }
    }

    parentByBoxId.set(child.id, immediateParent?.id);
    if (immediateParent) {
      childBoxIdsByBoxId.get(immediateParent.id)?.push(child.id);
    }
  }

  const depthByBoxId = new Map<string, number>();
  const resolveDepth = (id: string, visited = new Set<string>()): number => {
    if (depthByBoxId.has(id)) return depthByBoxId.get(id)!;
    if (visited.has(id)) return 0;
    visited.add(id);
    const pid = parentByBoxId.get(id);
    const depth = pid ? resolveDepth(pid, visited) + 1 : 0;
    depthByBoxId.set(id, depth);
    return depth;
  };
  for (const box of sortedBoxes) {
    resolveDepth(box.id);
  }

  const directNodeIdsByBoxId = new Map<string, string[]>();
  for (const box of sortedBoxes) {
    directNodeIdsByBoxId.set(box.id, []);
  }
  const unassignedNodeIds: string[] = [];

  for (const node of nodes) {
    let targetBox: TBox | undefined;
    for (let i = sortedBoxes.length - 1; i >= 0; i--) {
      if (isGeometricallyInside(node, sortedBoxes[i])) {
        targetBox = sortedBoxes[i];
        break;
      }
    }
    if (targetBox) {
      directNodeIdsByBoxId.get(targetBox.id)!.push(node.id);
    } else {
      unassignedNodeIds.push(node.id);
    }
  }

  const totalNodeCountByBoxId = new Map<string, number>();
  const countNodes = (id: string): number => {
    if (totalNodeCountByBoxId.has(id)) return totalNodeCountByBoxId.get(id)!;
    let total = directNodeIdsByBoxId.get(id)?.length ?? 0;
    for (const childId of childBoxIdsByBoxId.get(id) ?? []) {
      total += countNodes(childId);
    }
    totalNodeCountByBoxId.set(id, total);
    return total;
  };
  for (const box of sortedBoxes) {
    countNodes(box.id);
  }

  return {
    sortedBoxes,
    parentByBoxId,
    childBoxIdsByBoxId,
    depthByBoxId,
    directNodeIdsByBoxId,
    totalNodeCountByBoxId,
    unassignedNodeIds,
  };
}