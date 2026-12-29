import type { PageSkeletonPreset } from "../skeletons/pageSkeletonPresets";
import { getPageSkeletonById } from "../skeletons/pageSkeletonPresets";
import { ZONE_LABELS } from "./zoneModel";

export interface CompositionEntry {
  id: string;
  label: string;
}

export const COMPOSITIONS: CompositionEntry[] = [
  { id: "landing-single-flow", label: "Лента" },
  { id: "store-classic-stack", label: "Лента с полосами" },
  { id: "store-mega-bento", label: "Bento-мозаика" },
  { id: "order-tracking-portal", label: "Колонка слева" },
  { id: "store-sidebar-categories", label: "Колонка слева + низ" },
  { id: "catalog-list-rows", label: "Колонка + список" },
  { id: "editorial-2col-feed", label: "Колонка справа" },
  { id: "catalog-right-sidebar", label: "Рельс справа" },
  { id: "checkout-2col-express", label: "Чистый сплит" },
  { id: "cart-split-summary", label: "Сплит 65/35" },
  { id: "pdp-gallery-stack", label: "Сплит 60/40" },
  { id: "store-editorial-lookbook", label: "Сплит с героем" },
  { id: "pdp-classic-2col", label: "Сплит 50/50" },
  { id: "catalog-top-filters", label: "Панель + Контент" },
  { id: "docs-holy-grail", label: "Три колонки" },
  { id: "pdp-3col-marketplace", label: "Три колонки с низом" },
];

export const DEFAULT_COMPOSITION_ID: string = "landing-single-flow";

export interface CompositionView {
  entry: CompositionEntry;
  preset: PageSkeletonPreset;
  hint: string;
}

export function findComposition(id: string): CompositionEntry | null {
  return COMPOSITIONS.find((c) => c.id === id) ?? null;
}

function buildHint(preset: PageSkeletonPreset): string {
  const colWidthByRole = new Map<string, number>(
    preset.wireframe.columns.map((c) => [c.role, c.widthPct]),
  );

  return preset.zones
    .map((zone) => {
      const width = colWidthByRole.get(zone.role);
      const label = ZONE_LABELS[zone.role];
      return width !== undefined ? `${label} ${width}%` : label;
    })
    .join(" · ");
}

export function getCompositionView(id: string): CompositionView | null {
  const entry = findComposition(id);
  if (!entry) return null;

  const preset = getPageSkeletonById(entry.id);
  if (preset.id !== entry.id) return null;

  return { entry, preset, hint: buildHint(preset) };
}