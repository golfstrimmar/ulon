import type { CorporateBlueprintItem } from "../corporate/corporatePresets";
import type {
  PageSkeletonPreset,
  SkeletonZoneRole,
} from "../skeletons/pageSkeletonPresets";

export const ZONE_LABELS: Record<SkeletonZoneRole, string> = {
  "top-bar": "Top Bar",
  header: "Header Panel",
  hero: "Hero Band",
  toolbar: "Toolbar",
  "sidebar-left": "Left Column",
  main: "Main Area",
  "sidebar-right": "Right Column",
  "below-fold": "Below Fold",
  footer: "Footer Panel",
};

export const MULTI_BLOCK_ZONES = new Set<SkeletonZoneRole>([
  "top-bar",
  "header",
  "hero",
  "toolbar",
  "sidebar-left",
  "main",
  "sidebar-right",
  "below-fold",
  "footer",
]);

export function zoneIsMulti(_role: SkeletonZoneRole): boolean {
  return true;
}

export interface ZoneDisplayInfo {
  role: SkeletonZoneRole;
  label: string;
  widthHint: string;
  sticky: boolean;
  multi: boolean;
  filledCount: number;
}

const ZONE_UI_ORDER: SkeletonZoneRole[] = [
  "top-bar",
  "header",
  "hero",
  "toolbar",
  "sidebar-left",
  "main",
  "sidebar-right",
  "below-fold",
  "footer",
];

export function getZoneDisplayList(
  preset: PageSkeletonPreset,
  blueprint: CorporateBlueprintItem[],
): ZoneDisplayInfo[] {
  const counts = countBlocksByZone(blueprint);
  const present = new Set<SkeletonZoneRole>(preset.zones.map((z) => z.role));
  const list: ZoneDisplayInfo[] = [];

  for (const role of ZONE_UI_ORDER) {
    if (!present.has(role)) continue;
    const zone = preset.zones.find((z) => z.role === role);
    list.push({
      role,
      label: ZONE_LABELS[role],
      widthHint: zone?.widthHint ?? "100%",
      sticky: Boolean(zone?.sticky),
      multi: zoneIsMulti(role),
      filledCount: counts.get(role) ?? 0,
    });
  }
  return list;
}

export function groupBlueprintByZone(
  blueprint: CorporateBlueprintItem[],
): Map<SkeletonZoneRole, CorporateBlueprintItem[]> {
  const map = new Map<SkeletonZoneRole, CorporateBlueprintItem[]>();
  for (const item of blueprint) {
    const role = item.zoneRole ?? "main";
    const arr = map.get(role);
    if (arr) {
      arr.push(item);
    } else {
      map.set(role, [item]);
    }
  }
  return map;
}

export function countBlocksByZone(
  blueprint: CorporateBlueprintItem[],
): Map<SkeletonZoneRole, number> {
  const counts = new Map<SkeletonZoneRole, number>();
  for (const item of blueprint) {
    const role = item.zoneRole ?? "main";
    counts.set(role, (counts.get(role) ?? 0) + 1);
  }
  return counts;
}