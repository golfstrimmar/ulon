import type { CorporateBlueprintItem } from "../corporate/corporatePresets";
import type { SkeletonZoneRole } from "../skeletons/pageSkeletonPresets";
import type { BuilderPanel } from "./panelModel";
import type { ZoneLayoutVariantId } from "./zoneLayoutVariants";
import { ZONE_LABELS } from "./zoneModel";

export interface ZoneSlotSpec {
  suffix: string;
  label: string;
  weight: number;
  isCompact?: boolean;
}

export type AreaContainerKind =
  | "leaf"
  | "row"
  | "grid-2"
  | "stack"
  | "carousel";

export interface ZoneAreaNode {
  id: string;
  role: SkeletonZoneRole;
  label: string;
  layoutId: ZoneLayoutVariantId;
  containerKind: AreaContainerKind;
  weight: number;
  isCompact?: boolean;
  depth: number;
  children: ZoneAreaNode[];
}

export function getRootZoneRole(areaId: string): SkeletonZoneRole {
  return areaId.split("/")[0] as SkeletonZoneRole;
}

export function getAreaDepth(areaId: string): number {
  return areaId.split("/").length - 1;
}

export function getChildrenSpec(layoutId: ZoneLayoutVariantId): ZoneSlotSpec[] {
  switch (layoutId) {
    case "grid-2":
      return [
        { suffix: "0", label: "Column 1", weight: 50 },
        { suffix: "1", label: "Column 2", weight: 50 },
      ];
    case "grid-3":
      return [
        { suffix: "0", label: "Column 1", weight: 33.33 },
        { suffix: "1", label: "Column 2", weight: 33.33 },
        { suffix: "2", label: "Column 3", weight: 33.33 },
      ];
    case "grid-4":
      return [
        { suffix: "0", label: "Column 1", weight: 25 },
        { suffix: "1", label: "Column 2", weight: 25 },
        { suffix: "2", label: "Column 3", weight: 25 },
        { suffix: "3", label: "Column 4", weight: 25 },
      ];
    case "tiles":
      return [
        { suffix: "0", label: "Tile 1", weight: 50 },
        { suffix: "1", label: "Tile 2", weight: 50 },
        { suffix: "2", label: "Tile 3", weight: 50 },
        { suffix: "3", label: "Tile 4", weight: 50 },
      ];
    case "split-image-left":
      return [
        { suffix: "0", label: "Media (40%)", weight: 40 },
        { suffix: "1", label: "Content (60%)", weight: 60 },
      ];
    case "split-image-right":
      return [
        { suffix: "0", label: "Content (60%)", weight: 60 },
        { suffix: "1", label: "Media (40%)", weight: 40 },
      ];
    case "heading-stack":
      return [
        { suffix: "0", label: "Heading", weight: 1, isCompact: true },
        { suffix: "1", label: "Content", weight: 3, isCompact: false },
      ];
    case "accordion":
      return [
        { suffix: "0", label: "Item 1", weight: 1 },
        { suffix: "1", label: "Item 2", weight: 1 },
        { suffix: "2", label: "Item 3", weight: 1 },
      ];
    case "carousel":
      return [
        { suffix: "0", label: "Slide 1", weight: 33.33 },
        { suffix: "1", label: "Slide 2", weight: 33.33 },
        { suffix: "2", label: "Slide 3", weight: 33.33 },
      ];
    case "full-width":
    case "auto":
    default:
      return [];
  }
}

export function getAreaContainerKind(
  layoutId: ZoneLayoutVariantId,
): AreaContainerKind {
  switch (layoutId) {
    case "grid-2":
    case "grid-3":
    case "grid-4":
    case "split-image-left":
    case "split-image-right":
      return "row";
    case "tiles":
      return "grid-2";
    case "heading-stack":
    case "accordion":
      return "stack";
    case "carousel":
      return "carousel";
    case "full-width":
    case "auto":
    default:
      return "leaf";
  }
}

export function buildZoneTree(
  id: string,
  role: SkeletonZoneRole,
  label: string,
  zoneLayouts: Map<string, ZoneLayoutVariantId>,
  deletedAreas: Set<string>,
  weight = 100,
  isCompact = false,
  depth = 0,
): ZoneAreaNode | null {
  if (deletedAreas.has(id)) return null;

  const rawLayout = zoneLayouts.get(id) ?? "auto";
  const layoutId: ZoneLayoutVariantId = depth >= 2 ? "auto" : rawLayout;
  const specs = getChildrenSpec(layoutId);

  if (specs.length === 0) {
    return {
      id,
      role,
      label,
      layoutId,
      containerKind: "leaf",
      weight,
      isCompact,
      depth,
      children: [],
    };
  }

  const children = specs
    .map((spec) =>
      buildZoneTree(
        `${id}/${spec.suffix}`,
        role,
        spec.label,
        zoneLayouts,
        deletedAreas,
        spec.weight,
        Boolean(spec.isCompact),
        depth + 1,
      ),
    )
    .filter((child): child is ZoneAreaNode => child !== null);

  if (children.length === 0) {
    return null;
  }

  return {
    id,
    role,
    label,
    layoutId,
    containerKind: getAreaContainerKind(layoutId),
    weight,
    isCompact,
    depth,
    children,
  };
}

export function findZoneNode(
  node: ZoneAreaNode | null,
  targetId: string,
): ZoneAreaNode | null {
  if (!node) return null;
  if (node.id === targetId) return node;
  for (const child of node.children) {
    const found = findZoneNode(child, targetId);
    if (found) return found;
  }
  return null;
}

export function getNodeBreadcrumb(
  root: ZoneAreaNode | null,
  targetId: string,
): Array<{ id: string; label: string }> {
  if (!root) return [];
  if (root.id === targetId) return [{ id: root.id, label: root.label }];
  for (const child of root.children) {
    const sub = getNodeBreadcrumb(child, targetId);
    if (sub.length > 0) {
      return [{ id: root.id, label: root.label }, ...sub];
    }
  }
  return [];
}

export function collectLeafIds(node: ZoneAreaNode | null): string[] {
  if (!node) return [];
  if (node.children.length === 0) return [node.id];
  return node.children.flatMap(collectLeafIds);
}

export function resolveBlockSlot(
  block: CorporateBlueprintItem,
  zoneLayouts: Map<string, ZoneLayoutVariantId>,
  deletedAreas: Set<string>,
  panels?: BuilderPanel[],
): string | null {
  const slotRoot = block.zoneSlot?.split("/")[0];
  const matchedPanel =
    (slotRoot ? panels?.find((p) => p.id === slotRoot) : undefined) ??
    panels?.find((p) => p.role === (block.zoneRole ?? "main"));

  const rootId = matchedPanel?.id ?? block.zoneRole ?? "main";
  const role = matchedPanel?.role ?? block.zoneRole ?? "main";
  const label = matchedPanel?.label ?? ZONE_LABELS[role];

  const tree = buildZoneTree(
    rootId,
    role,
    label,
    zoneLayouts,
    deletedAreas,
  );
  if (!tree) return null;
  const leafIds = collectLeafIds(tree);
  if (leafIds.length === 0) return null;
  if (block.zoneSlot && leafIds.includes(block.zoneSlot)) {
    return block.zoneSlot;
  }
  return leafIds[0];
}

export function getAreaFullLabel(
  areaId: string,
  zoneLayouts: Map<string, ZoneLayoutVariantId>,
  panels?: BuilderPanel[],
): string {
  const rootId = areaId.split("/")[0];
  const matchedPanel = panels?.find((p) => p.id === rootId);
  const role = matchedPanel?.role ?? getRootZoneRole(areaId);
  const rootLabel = matchedPanel?.label ?? ZONE_LABELS[role] ?? role;
  const tree = buildZoneTree(rootId, role, rootLabel, zoneLayouts, new Set());
  const trail = getNodeBreadcrumb(tree, areaId);
  if (trail.length === 0) return rootLabel;
  return trail.map((t) => t.label).join(" › ");
}