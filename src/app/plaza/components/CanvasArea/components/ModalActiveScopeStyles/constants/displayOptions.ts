export type DisplayMode =
  | "flex"
  | "inline-flex"
  | "grid"
  | "block"
  | "inline-block"
  | "inline"
  | "none";

export type PaneId = "flex" | "grid";

export const DISPLAY_OPTIONS: { id: DisplayMode; label: string }[] = [
  { id: "flex", label: "flex" },
  { id: "inline-flex", label: "inline-flex" },
  { id: "grid", label: "grid" },
  { id: "block", label: "block" },
  { id: "inline-block", label: "inline-block" },
  { id: "none", label: "none" },
];

export const FLEX_DIR = [
  { id: "row", label: "row" },
  { id: "column", label: "col" },
  { id: "row-reverse", label: "row-rev" },
] as const;

export const FLEX_WRAP = [
  { id: "wrap", label: "wrap" },
  { id: "nowrap", label: "nowrap" },
] as const;

export const FLEX_JUSTIFY = [
  { id: "flex-start", label: "start" },
  { id: "center", label: "center" },
  { id: "flex-end", label: "end" },
  { id: "space-between", label: "between" },
  { id: "space-around", label: "around" },
] as const;

export const FLEX_ALIGN = [
  { id: "flex-start", label: "start" },
  { id: "center", label: "center" },
  { id: "flex-end", label: "end" },
  { id: "stretch", label: "stretch" },
] as const;

export const GRID_JUSTIFY = [
  { id: "start", label: "start" },
  { id: "center", label: "center" },
  { id: "end", label: "end" },
  { id: "space-between", label: "between" },
  { id: "space-around", label: "around" },
] as const;

export const GRID_ALIGN = [
  { id: "start", label: "start" },
  { id: "center", label: "center" },
  { id: "end", label: "end" },
  { id: "stretch", label: "stretch" },
] as const;

export const GRID_COLS = [
  { id: "1fr", label: "1fr" },
  { id: "repeat(2, 1fr)", label: "2 col" },
  { id: "repeat(3, 1fr)", label: "3 col" },
  { id: "repeat(4, 1fr)", label: "4 col" },
  { id: "auto 1fr", label: "auto 1fr" },
  {
    id: "repeat(auto-fill, minmax(250px, 1fr))",
    label: "repeat(auto-fill, minmax(250px, 1fr))",
  },
] as const;

export const GRID_ROWS = [
  { id: "auto", label: "auto" },
  { id: "repeat(2, 1fr)", label: "2 row" },
  { id: "repeat(3, 1fr)", label: "3 row" },
  { id: "repeat(4, 1fr)", label: "4 row" },
] as const;

export const FLEX_PERCENT_PRESETS = [16.7, 20, 25, 33.3, 50, 66.7, 100];

export const DISPLAY_SUB_PROPS = [
  "flex-direction",
  "flex-wrap",
  "justify-content",
  "align-items",
  "grid-template-columns",
  "grid-template-rows",
] as const;
