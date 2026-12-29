import type { SkeletonZoneRole } from "../skeletons/pageSkeletonPresets";

export interface BuilderPanel {
  id: string;
  role: SkeletonZoneRole;
  label: string;
}

export const DEFAULT_BUILDER_PANELS: BuilderPanel[] = [
  { id: "header", role: "header", label: "Header Panel" },
  { id: "main", role: "main", label: "Main Area" },
  { id: "footer", role: "footer", label: "Footer Panel" },
];

export function createDefaultPanels(): BuilderPanel[] {
  return DEFAULT_BUILDER_PANELS.map((p) => ({ ...p }));
}

export function getPanelRoleForArea(
  areaId: string,
  panels: BuilderPanel[],
): SkeletonZoneRole {
  const rootId = areaId.split("/")[0];
  const found = panels.find((p) => p.id === rootId);
  if (found) return found.role;
  return rootId as SkeletonZoneRole;
}
