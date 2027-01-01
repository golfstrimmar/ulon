export interface TracerBoxBase {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tag?: string;
  parentId?: string;
  style?: string;
}

export interface DrawingRect {
  startX: number;
  startY: number;
  curX: number;
  curY: number;
}

export type ResizeHandle = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

export interface TracerNodeRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  role?: "image" | "svg" | "action" | "text";
  label?: string;
}

export interface GeometricNestingResult<
  TBox extends TracerBoxBase = TracerBoxBase,
> {
  sortedBoxes: TBox[];
  parentByBoxId: Map<string, string | undefined>;
  childBoxIdsByBoxId: Map<string, string[]>;
  depthByBoxId: Map<string, number>;
  directNodeIdsByBoxId: Map<string, string[]>;
  totalNodeCountByBoxId: Map<string, number>;
  unassignedNodeIds: string[];
}