import { create } from "zustand";
import type { CanvasState } from "./canvasStore.types";
import { createTreeHistorySlice } from "./slices/createTreeHistorySlice";
import { createMarkerSlice } from "./slices/createMarkerSlice";
import { createTemplateAndAiSlice } from "./slices/createTemplateAndAiSlice";
import { createUiAndDndSlice } from "./slices/createUiAndDndSlice";

export type {
  DropTarget,
  SelectionBox,
  PotentialDrag,
  CanvasState,
} from "./canvasStore.types";

export const useCanvasStore = create<CanvasState>()((...a) => ({
  ...createTreeHistorySlice(...a),
  ...createMarkerSlice(...a),
  ...createTemplateAndAiSlice(...a),
  ...createUiAndDndSlice(...a),
}));
