export type ZoneLayoutVariantId =
  | "auto"
  | "full-width"
  | "grid-2"
  | "grid-3"
  | "grid-4"
  | "tiles"
  | "split-image-left"
  | "split-image-right"
  | "heading-stack"
  | "accordion"
  | "carousel";

export interface ZoneLayoutVariant {
  id: ZoneLayoutVariantId;
  label: string;
  shortDesc: string;
}

export const ZONE_LAYOUT_VARIANTS: ZoneLayoutVariant[] = [
  { id: "auto", label: "Auto", shortDesc: "Standard layout" },
  { id: "full-width", label: "Full Width", shortDesc: "Single full-width column" },
  { id: "grid-2", label: "2 Columns", shortDesc: "2-column grid" },
  { id: "grid-3", label: "3 Columns", shortDesc: "3-column grid" },
  { id: "grid-4", label: "4 Columns", shortDesc: "Dense 4-column grid" },
  { id: "tiles", label: "Tiles", shortDesc: "2x2 square tiles" },
  { id: "split-image-left", label: "Image Left", shortDesc: "Media left, content right" },
  { id: "split-image-right", label: "Image Right", shortDesc: "Content left, media right" },
  { id: "heading-stack", label: "Heading + Stack", shortDesc: "Large heading on top" },
  { id: "accordion", label: "Accordion", shortDesc: "Collapsible items" },
  { id: "carousel", label: "Carousel", shortDesc: "Horizontal slide track" },
];

export function getZoneLayoutLabel(
  id: ZoneLayoutVariantId | undefined,
): string {
  if (!id) return "Auto";
  return ZONE_LAYOUT_VARIANTS.find((v) => v.id === id)?.label ?? "Auto";
}
