export type {
  TracerBoxBase,
  DrawingRect,
  ResizeHandle,
  TracerNodeRect,
  GeometricNestingResult,
} from "./types";

export {
  type RectLike,
  isGeometricallyInside,
  screenRectToSource,
  sourceRectToScreen,
  computeGeometricNesting,
} from "./geometry";

export {
  useWireframeTracer,
  type UseWireframeTracerParams,
} from "./useWireframeTracer";

export {
  WireframeBoxItem,
  DEFAULT_TRACER_TAGS,
  type WireframeBoxItemProps,
} from "./WireframeBoxItem";

export {
  WireframeTracerOverlay,
  type WireframeTracerOverlayProps,
} from "./WireframeTracerOverlay";