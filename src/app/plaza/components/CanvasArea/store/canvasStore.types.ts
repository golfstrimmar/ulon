import type { HtmlNode } from "@/types/HtmlNode";
import type { BreakpointId } from "@/app/plaza/components/PreviewArea/types/breakpoints";

export interface DropTarget {
  key: string;
  position: "self" | "before" | "after" | "inside" | "donor";
}

export interface SelectionBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export interface PotentialDrag {
  key: string;
  startX: number;
  startY: number;
}

export interface LiveContainerDraft {
  maxWidth: number;
  vwOffset: number;
  sidePadding: number;
}

export interface FontsSettingsSnapshot {
  fonts: string[];
  defaultFont: string;
}

export interface TreeHistorySnapshot {
  nodes: HtmlNode[];
  scss?: string;
  js?: string;
  fontsSettings?: FontsSettingsSnapshot;
  rightKeys?: string[];
  templateSlotKeys?: string[];
  activeCloneSlotKeys?: string[];
}

export interface TreeHistorySlice {
  currentJson: HtmlNode[];
  historyStack: TreeHistorySnapshot[];
  futureStack: TreeHistorySnapshot[];
  canUndo: boolean;
  canRedo: boolean;

  setCurrentJson: (nodes: HtmlNode[]) => void;
  persist: (
    next: HtmlNode[],
    recordHistory?: boolean,
    bundles?: { scss?: string; js?: string },
  ) => Promise<void>;
  deleteNode: (key: string) => Promise<void>;
  deleteSelectedNodes: () => Promise<void>;
  recordSnapshot: (bundles?: {
    scss?: string;
    js?: string;
    fontsSettings?: FontsSettingsSnapshot;
    rightKeys?: string[];
    templateSlotKeys?: string[];
    activeCloneSlotKeys?: string[];
  }) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  clearCanvasTree: (options?: { preserveFonts?: boolean }) => Promise<void>;
  appendNodesFromPath: (path: string) => Promise<boolean>;
  appendRawNodes: (raw: HtmlNode | HtmlNode[]) => Promise<boolean>;
}

export interface MarkerSlice {
  isArmingMarker: boolean;
  keepMarkerAfterInsert: boolean;
  toggleArmingMarker: () => void;
  setArmingMarker: (val: boolean) => void;
  placeMarkerAtNode: (targetKey: string) => Promise<void>;
  toggleKeepMarkerAfterInsert: () => void;
  insertMarkerNode: () => Promise<void>;
  removeMarkerNode: () => Promise<void>;
}

export interface TemplateAndAiSlice {
  isSplit: boolean;
  rightKeys: Set<string>;
  isDonorMode: boolean;

  isTemplateMode: boolean;
  templateSlotKeys: string[];
  activeCloneSlotKeys: string[];

  toggleSplitMode: () => void;
  toggleDonorMode: () => void;
  setDonorMode: (val: boolean) => void;
  setRightKeys: (
    keys: Set<string> | ((prev: Set<string>) => Set<string>),
  ) => void;
  moveKeysToRightPane: (keys: string[]) => void;
  moveKeysToLeftPane: (keys: string[]) => void;

  toggleTemplateMode: () => void;
  toggleTemplateSlot: (key: string) => void;
  clearTemplateSlots: () => void;
  fillTemplateFromDonors: (donorKeys: string[]) => Promise<boolean>;
  fillNextTemplateSlot: (donorKey: string) => Promise<boolean>;
  fillTemplateSlotsBatch: (donorKeys: string[]) => Promise<boolean>;

  armedDonorKey: string | null;
  setArmedDonorKey: (key: string | null) => void;
  applyArmedDonorToTarget: (targetKey: string) => Promise<boolean>;
}

export interface UiAndDndSlice {
  collapsedKeys: Set<string>;
  clickedKey: string | null;
  hoveredKey: string | null;
  activeSectionKey: string | null;
  isolatedExtraKeys: string[];
  hudMessage: { text: string; type: "info" | "warning" | "success" } | null;

  activeBreakpointId: BreakpointId;
  customBreakpointWidth: number | null;
  customBreakpointHeight: number | null;
  isBreakpointRotated: boolean;
  previewMeasuredWidth: number | null;

  selectionBox: SelectionBox | null;
  selectedKeys: Set<string>;

  isAsideFloating: boolean;
  isCanvasFloating: boolean;

  liveContainerDraft: LiveContainerDraft | null;
  setLiveContainerDraft: (draft: LiveContainerDraft | null) => void;

  potentialDrag: PotentialDrag | null;
  draggedKeys: string[];
  isDragging: boolean;
  dropTarget: DropTarget | null;
  dragMousePos: { x: number; y: number } | null;

  setClickedKey: (key: string | null) => void;
  setHoveredKey: (key: string | null) => void;
  setActiveSectionKey: (key: string | null) => void;
  toggleCollapseKey: (key: string) => void;
  setCollapsedKeys: (keys: Set<string>) => void;
  collapseAll: (keys: string[]) => void;
  toggleCollapseAll: () => void;
  showHud: (text: string, type?: "info" | "warning" | "success") => void;

  selectBreakpoint: (id: BreakpointId) => void;
  setCustomBreakpointWidth: (width: number) => void;
  setCustomBreakpointHeight: (height: number | null) => void;
  toggleBreakpointRotate: () => void;
  setPreviewMeasuredWidth: (width: number | null) => void;

  setSelectionBox: (box: SelectionBox | null) => void;
  setSelectedKeys: (
    keys: Set<string> | ((prev: Set<string>) => Set<string>),
  ) => void;
  clearSelection: () => void;

  toggleCanvasFloating: () => void;
  setCanvasFloating: (val: boolean) => void;
  toggleAsideFloating: () => void;
  setAsideFloating: (val: boolean) => void;

  startDragNode: (key: string, clientX: number, clientY: number) => void;
  setPotentialDrag: (drag: PotentialDrag | null) => void;
  setDraggedKeys: (keys: string[]) => void;
  setIsDragging: (val: boolean) => void;
  setDropTarget: (target: DropTarget | null) => void;
  setDragMousePos: (pos: { x: number; y: number } | null) => void;
  commitDrop: () => Promise<void>;
  cancelDrag: () => void;
}

export type CanvasState = TreeHistorySlice &
  MarkerSlice &
  TemplateAndAiSlice &
  UiAndDndSlice;