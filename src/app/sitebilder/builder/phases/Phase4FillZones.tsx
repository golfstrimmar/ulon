"use client";

import React, { useEffect, useMemo, useState } from "react";
import { listPresetFoldersAction } from "@/actions/presets.actions";
import {
  ELEMENT_FOLDERS,
  ROOT_TAGS,
  type ElementFolder,
} from "@/app/plaza/components/CanvasArea/lib/elementsManifest";
import {
  LANDING_BLOCK_CATALOG,
  type ArchetypeId,
} from "../../aiSiteBuilderPresets";
import { CONTENT_BLOCK_CATALOG } from "../../content/contentPresets";
import { CORPORATE_BLOCK_CATALOG } from "../../corporate/corporatePresets";
import { ECOMMERCE_BLOCK_CATALOG } from "../../ecommerce/ecommercePresets";
import type {
  CorporateBlueprintItem,
  WorkspaceBlockType,
} from "../../corporate/corporatePresets";
import type {
  PageSkeletonPreset,
  SkeletonZoneRole,
} from "../../skeletons/pageSkeletonPresets";
import { getCompositionView } from "../compositions";
import { zoneIsMulti, ZONE_LABELS } from "../zoneModel";
import { BlockMiniPreview } from "../BlockMiniPreview";
import { getSemanticInfo } from "../blockSemantic";
import type { ZoneLayoutVariantId } from "../zoneLayoutVariants";
import {
  buildZoneTree,
  getAreaFullLabel,
  resolveBlockSlot,
  type ZoneAreaNode,
} from "../zoneTree";

type CatalogShape = {
  type: WorkspaceBlockType;
  label: string;
  shortDesc?: string;
  sourceBadge: string;
};

const ALL_MONOLITH_BLOCKS: CatalogShape[] = (() => {
  const seen = new Set<string>();
  const result: CatalogShape[] = [];
  const sources: Array<{
    badge: string;
    items: Array<{ type: string; label: string; shortDesc?: string }>;
  }> = [
    { badge: "Landing", items: LANDING_BLOCK_CATALOG },
    { badge: "Corporate", items: CORPORATE_BLOCK_CATALOG },
    { badge: "Content", items: CONTENT_BLOCK_CATALOG },
    { badge: "E-com", items: ECOMMERCE_BLOCK_CATALOG },
  ];
  for (const src of sources) {
    for (const item of src.items) {
      if (seen.has(item.type)) continue;
      seen.add(item.type);
      result.push({
        type: item.type as WorkspaceBlockType,
        label: item.label,
        shortDesc: item.shortDesc,
        sourceBadge: src.badge,
      });
    }
  }
  return result;
})();

function getBlockLabel(block: CorporateBlueprintItem): string {
  if (block.type === "library-node") {
    return block.libraryNodeName ?? "Нода";
  }
  return (
    ECOMMERCE_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    CORPORATE_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    CONTENT_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    LANDING_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    block.type
  );
}

interface Phase4FillZonesProps {
  skeletonId: string;
  topicId: ArchetypeId;
  mixedTopics: ArchetypeId[];
  blueprint: CorporateBlueprintItem[];
  selectedAreaId: string | null;
  deletedAreas: Set<string>;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  onSelectArea: (areaId: string | null) => void;
  onAddBlock: (type: WorkspaceBlockType) => void;
  onAddLibraryNode: (node: {
    name: string;
    path: string;
    category: string;
  }) => void;
  onRemoveBlock: (uid: string) => void;
  onToggleMixedTopic: (id: ArchetypeId) => void;
}

export function Phase4FillZones({
  skeletonId,
  blueprint,
  selectedAreaId,
  deletedAreas,
  zoneLayouts,
  onSelectArea,
  onAddBlock,
  onAddLibraryNode,
  onRemoveBlock,
}: Phase4FillZonesProps) {
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [diskFolders, setDiskFolders] = useState<ElementFolder[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set(),
  );
  const view = useMemo(() => getCompositionView(skeletonId), [skeletonId]);

  useEffect(() => {
    let active = true;
    const loadDiskPresets = async () => {
      try {
        const res = await listPresetFoldersAction();
        if (active && res.success && Array.isArray(res.folders)) {
          setDiskFolders(
            res.folders.map((folder) => ({
              name: folder.name,
              items: folder.files.map((file) => ({
                name: file.replace(/\.json$/i, ""),
                path: `/json/${folder.name}/${file}`,
              })),
            })),
          );
        }
      } catch {
        // ignore
      }
    };
    void loadDiskPresets();
    return () => {
      active = false;
    };
  }, []);

  const libraryGroups = useMemo<ElementFolder[]>(() => {
    const map = new Map<string, Map<string, string>>();

    const rootMap = new Map<string, string>();
    for (const item of ROOT_TAGS) {
      rootMap.set(item.path, item.name);
    }
    map.set("Базовые ноды (root)", rootMap);

    for (const folder of ELEMENT_FOLDERS) {
      const itemsMap = map.get(folder.name) ?? new Map<string, string>();
      for (const item of folder.items) {
        itemsMap.set(item.path, item.name);
      }
      map.set(folder.name, itemsMap);
    }

    for (const folder of diskFolders) {
      const itemsMap = map.get(folder.name) ?? new Map<string, string>();
      for (const item of folder.items) {
        if (!itemsMap.has(item.path)) {
          itemsMap.set(item.path, item.name);
        }
      }
      map.set(folder.name, itemsMap);
    }

    return Array.from(map.entries()).map(([name, itemsMap]) => ({
      name,
      items: Array.from(itemsMap.entries()).map(([path, itemName]) => ({
        name: itemName,
        path,
      })),
    }));
  }, [diskFolders]);

  const blocksBySlot = useMemo(() => {
    const map = new Map<string, CorporateBlueprintItem[]>();
    for (const item of blueprint) {
      const slot = resolveBlockSlot(item, zoneLayouts, deletedAreas);
      if (!slot) continue;
      const arr = map.get(slot);
      if (arr) arr.push(item);
      else map.set(slot, [item]);
    }
    return map;
  }, [blueprint, zoneLayouts, deletedAreas]);

  const inAreaTypes = useMemo(() => {
    const map = new Map<string, number>();
    if (!selectedAreaId) return map;
    for (const b of blocksBySlot.get(selectedAreaId) ?? []) {
      const key =
        b.type === "library-node" && b.libraryNodePath
          ? `node:${b.libraryNodePath}`
          : b.type;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [blocksBySlot, selectedAreaId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredLibraryGroups = useMemo(() => {
    if (!normalizedQuery) return libraryGroups;
    return libraryGroups
      .map((g) => ({
        name: g.name,
        items: g.items.filter(
          (item) =>
            item.name.toLowerCase().includes(normalizedQuery) ||
            g.name.toLowerCase().includes(normalizedQuery),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [libraryGroups, normalizedQuery]);

  const filteredMonoliths = useMemo(() => {
    if (!normalizedQuery) return ALL_MONOLITH_BLOCKS;
    return ALL_MONOLITH_BLOCKS.filter(
      (b) =>
        b.label.toLowerCase().includes(normalizedQuery) ||
        b.type.toLowerCase().includes(normalizedQuery) ||
        (b.shortDesc?.toLowerCase().includes(normalizedQuery) ?? false),
    );
  }, [normalizedQuery]);

  const totalLibraryNodesCount = useMemo(
    () => libraryGroups.reduce((acc, g) => acc + g.items.length, 0),
    [libraryGroups],
  );

  const selectedAreaTitle = selectedAreaId
    ? getAreaFullLabel(selectedAreaId, zoneLayouts)
    : null;

  const toggleGroup = (name: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  if (!view) {
    return (
      <div className="text-center text-xs text-slate-400">
        Скелетон не выбран
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-semibold text-white">
          Наполните скелетон нодами и секциями
        </h2>
        <p className="text-[12px] text-slate-400">
          Кликните любую область или колонку на скелетоне слева — справа
          доступны все ноды библиотеки и все готовые монолиты секций.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <ZoneSkeletonCanvas
            preset={view.preset}
            blocksBySlot={blocksBySlot}
            selectedAreaId={selectedAreaId}
            hoveredAreaId={hoveredAreaId}
            deletedAreas={deletedAreas}
            zoneLayouts={zoneLayouts}
            onHoverArea={setHoveredAreaId}
            onSelectArea={onSelectArea}
            onRemoveBlock={onRemoveBlock}
          />
        </div>

        <div className="lg:col-span-8">
          <div className="flex h-full flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="text-[13px] font-semibold text-white">
                  {selectedAreaTitle
                    ? `Область: ${selectedAreaTitle}`
                    : "Выберите область на скелетоне слева"}
                </div>
                <div className="text-[10px] text-slate-400">
                  {selectedAreaId
                    ? "Клик по ноде или секции сразу добавит её в выбранную область"
                    : "Показаны все доступные варианты; для добавления кликните зону слева"}
                </div>
              </div>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по нодам и секциям..."
                className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-1.5 text-[12px] text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none sm:w-64"
              />
            </div>

            <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
              {/* Колонка 1: Все ноды библиотеки */}
              <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-white/10 bg-[#090d16]/60 p-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-[12px] font-semibold text-cyan-200">
                    Ноды библиотеки
                  </span>
                  <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
                    {totalLibraryNodesCount}
                  </span>
                </div>

                <div className="flex max-h-[560px] flex-col gap-3 overflow-y-auto pr-1">
                  {filteredLibraryGroups.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-500">
                      Ноды по запросу не найдены
                    </div>
                  ) : (
                    filteredLibraryGroups.map((group) => {
                      const isCollapsed =
                        !normalizedQuery && collapsedGroups.has(group.name);
                      return (
                        <div key={group.name} className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleGroup(group.name)}
                            className="flex cursor-pointer items-center justify-between rounded bg-white/[0.03] px-2 py-1 text-left text-[10px] font-mono uppercase tracking-wider text-slate-300 hover:bg-white/[0.06]"
                          >
                            <span className="truncate">
                              {isCollapsed ? "▸ " : "▾ "}
                              {group.name}
                            </span>
                            <span className="text-slate-500">
                              {group.items.length}
                            </span>
                          </button>

                          {!isCollapsed && (
                            <div className="flex flex-wrap gap-1.5">
                              {group.items.map((item) => {
                                const count =
                                  inAreaTypes.get(`node:${item.path}`) ?? 0;
                                return (
                                  <button
                                    key={item.path}
                                    type="button"
                                    disabled={!selectedAreaId}
                                    onClick={() =>
                                      onAddLibraryNode({
                                        name: item.name,
                                        path: item.path,
                                        category: group.name,
                                      })
                                    }
                                    title={item.path}
                                    className={[
                                      "flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-mono transition-colors",
                                      selectedAreaId
                                        ? "cursor-pointer border-white/10 bg-white/[0.03] text-slate-200 hover:border-cyan-400/60 hover:bg-cyan-500/10 hover:text-white"
                                        : "cursor-not-allowed border-white/5 bg-white/[0.015] text-slate-500 opacity-60",
                                    ].join(" ")}
                                  >
                                    <span className="truncate">
                                      {item.name}
                                    </span>
                                    {count > 0 && (
                                      <span className="rounded bg-cyan-500/20 px-1 py-0.2 text-[9px] font-semibold text-cyan-200">
                                        ×{count}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Колонка 2: Все монолиты секций */}
              <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-white/10 bg-[#090d16]/60 p-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-[12px] font-semibold text-indigo-200">
                    Монолиты секций
                  </span>
                  <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] text-indigo-200">
                    {ALL_MONOLITH_BLOCKS.length}
                  </span>
                </div>

                <div className="flex max-h-[560px] flex-col gap-2 overflow-y-auto pr-1">
                  {filteredMonoliths.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-500">
                      Секции по запросу не найдены
                    </div>
                  ) : (
                    filteredMonoliths.map((b) => {
                      const semantic = getSemanticInfo(b.type);
                      const count = inAreaTypes.get(b.type) ?? 0;
                      return (
                        <button
                          key={b.type}
                          type="button"
                          disabled={!selectedAreaId}
                          onClick={() => onAddBlock(b.type)}
                          className={[
                            "flex gap-2.5 rounded-lg border p-2 text-left transition-all",
                            selectedAreaId
                              ? "cursor-pointer border-white/10 bg-white/[0.02] hover:border-indigo-400/50 hover:bg-white/[0.05]"
                              : "cursor-not-allowed border-white/5 bg-white/[0.015] opacity-60",
                          ].join(" ")}
                        >
                          <div className="w-20 shrink-0">
                            <BlockMiniPreview type={b.type} />
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-[12px] font-semibold text-white">
                                {b.label}
                              </span>
                              {count > 0 && (
                                <span className="shrink-0 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-indigo-200">
                                  ×{count}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-wider">
                              <span className="text-indigo-300/80">
                                {semantic.label}
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-400">
                                {b.sourceBadge}
                              </span>
                            </div>
                            {b.shortDesc && (
                              <span className="line-clamp-2 text-[10px] leading-snug text-slate-400">
                                {b.shortDesc}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ZoneSkeletonCanvas({
  preset,
  blocksBySlot,
  selectedAreaId,
  hoveredAreaId,
  deletedAreas,
  zoneLayouts,
  onHoverArea,
  onSelectArea,
  onRemoveBlock,
}: {
  preset: PageSkeletonPreset;
  blocksBySlot: Map<string, CorporateBlueprintItem[]>;
  selectedAreaId: string | null;
  hoveredAreaId: string | null;
  deletedAreas: Set<string>;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  onHoverArea: (areaId: string | null) => void;
  onSelectArea: (areaId: string | null) => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const wf = preset.wireframe;

  const renderZone = (role: SkeletonZoneRole, widthPct?: number) => {
    const tree = buildZoneTree(
      role,
      role,
      ZONE_LABELS[role],
      zoneLayouts,
      deletedAreas,
    );
    if (!tree) return null;

    return (
      <FillAreaNodeBox
        node={tree}
        widthPct={widthPct}
        blocksBySlot={blocksBySlot}
        selectedAreaId={selectedAreaId}
        hoveredAreaId={hoveredAreaId}
        onHoverArea={onHoverArea}
        onSelectArea={onSelectArea}
        onRemoveBlock={onRemoveBlock}
      />
    );
  };

  return (
    <div
      onMouseLeave={() => onHoverArea(null)}
      className="flex min-h-[500px] flex-col gap-2 rounded-xl border border-white/10 bg-[#090d16] p-3"
    >
      {wf.hasAnnouncementBar && renderZone("top-bar")}
      {wf.hasHeader && renderZone("header")}
      {wf.hasHeroBand && renderZone("hero")}
      {wf.hasTopToolbar && renderZone("toolbar")}

      <div className="flex flex-1 gap-2">
        {wf.columns.map((col) => {
          const tree = buildZoneTree(
            col.role,
            col.role,
            ZONE_LABELS[col.role],
            zoneLayouts,
            deletedAreas,
          );
          if (!tree) return null;
          return (
            <div
              key={col.id}
              style={{ flex: `${col.widthPct} 1 0%` }}
              className="flex min-w-0"
            >
              {renderZone(col.role, col.widthPct)}
            </div>
          );
        })}
      </div>

      {wf.hasBelowFold && renderZone("below-fold")}
      {wf.hasFooter && renderZone("footer")}
    </div>
  );
}

function FillAreaNodeBox({
  node,
  widthPct,
  blocksBySlot,
  selectedAreaId,
  hoveredAreaId,
  onHoverArea,
  onSelectArea,
  onRemoveBlock,
}: {
  node: ZoneAreaNode;
  widthPct?: number;
  blocksBySlot: Map<string, CorporateBlueprintItem[]>;
  selectedAreaId: string | null;
  hoveredAreaId: string | null;
  onHoverArea: (areaId: string | null) => void;
  onSelectArea: (areaId: string | null) => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const isContainer = node.children.length > 0;

  if (isContainer) {
    const renderChildren = () => {
      if (node.containerKind === "grid-2") {
        return (
          <div className="grid min-h-[84px] flex-1 grid-cols-2 gap-1.5">
            {node.children.map((child) => (
              <div key={child.id} className="flex min-w-0">
                <FillAreaNodeBox
                  node={child}
                  blocksBySlot={blocksBySlot}
                  selectedAreaId={selectedAreaId}
                  hoveredAreaId={hoveredAreaId}
                  onHoverArea={onHoverArea}
                  onSelectArea={onSelectArea}
                  onRemoveBlock={onRemoveBlock}
                />
              </div>
            ))}
          </div>
        );
      }

      if (node.containerKind === "stack") {
        return (
          <div className="flex flex-1 flex-col gap-1.5">
            {node.children.map((child) => (
              <div
                key={child.id}
                className={
                  child.isCompact ? "flex flex-none" : "flex min-h-[44px] flex-1"
                }
              >
                <FillAreaNodeBox
                  node={child}
                  blocksBySlot={blocksBySlot}
                  selectedAreaId={selectedAreaId}
                  hoveredAreaId={hoveredAreaId}
                  onHoverArea={onHoverArea}
                  onSelectArea={onSelectArea}
                  onRemoveBlock={onRemoveBlock}
                />
              </div>
            ))}
          </div>
        );
      }

      if (node.containerKind === "carousel") {
        return (
          <div className="flex min-h-[68px] flex-1 items-stretch gap-1">
            <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
              ‹
            </div>
            <div className="flex min-w-0 flex-1 gap-1.5">
              {node.children.map((child) => (
                <div
                  key={child.id}
                  style={{ flex: `${child.weight} 1 0%` }}
                  className="flex min-w-0"
                >
                  <FillAreaNodeBox
                    node={child}
                    blocksBySlot={blocksBySlot}
                    selectedAreaId={selectedAreaId}
                    hoveredAreaId={hoveredAreaId}
                    onHoverArea={onHoverArea}
                    onSelectArea={onSelectArea}
                    onRemoveBlock={onRemoveBlock}
                  />
                </div>
              ))}
            </div>
            <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
              ›
            </div>
          </div>
        );
      }

      return (
        <div className="flex min-h-[68px] flex-1 gap-1.5">
          {node.children.map((child) => (
            <div
              key={child.id}
              style={{ flex: `${child.weight} 1 0%` }}
              className="flex min-w-0"
            >
              <FillAreaNodeBox
                node={child}
                blocksBySlot={blocksBySlot}
                selectedAreaId={selectedAreaId}
                hoveredAreaId={hoveredAreaId}
                onHoverArea={onHoverArea}
                onSelectArea={onSelectArea}
                onRemoveBlock={onRemoveBlock}
              />
            </div>
          ))}
        </div>
      );
    };

    return (
      <div className="flex min-w-0 flex-1 flex-col rounded-lg border border-white/10 bg-white/[0.015] p-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span
            className={[
              "truncate font-mono uppercase tracking-wider text-slate-500",
              node.depth === 0 ? "text-[10px]" : "text-[9px]",
            ].join(" ")}
          >
            {node.label}
          </span>
          {widthPct !== undefined && (
            <span className="font-mono text-[9px] text-slate-500">
              {widthPct}%
            </span>
          )}
        </div>
        {renderChildren()}
      </div>
    );
  }

  const isSelected = selectedAreaId === node.id;
  const isHovered = hoveredAreaId === node.id;
  const multi = zoneIsMulti(node.role);
  const blocks = blocksBySlot.get(node.id) ?? [];

  return (
    <div
      onMouseOver={(e) => {
        e.stopPropagation();
        if (hoveredAreaId !== node.id) onHoverArea(node.id);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelectArea(isSelected ? null : node.id);
      }}
      className={[
        "relative flex min-w-0 flex-1 cursor-pointer flex-col rounded-lg border p-2 transition-colors",
        isSelected
          ? "border-indigo-400 bg-indigo-500/12 ring-1 ring-indigo-400/50"
          : isHovered
            ? "border-cyan-400/70 bg-cyan-500/[0.08]"
            : "border-white/10 bg-white/[0.03]",
      ].join(" ")}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5">
        <span
          className={[
            "truncate font-mono uppercase tracking-wider",
            node.depth === 0 ? "text-[10px]" : "text-[9px]",
            isSelected
              ? "font-semibold text-indigo-200"
              : isHovered
                ? "text-cyan-200"
                : "text-slate-400",
          ].join(" ")}
        >
          {node.label}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          {multi && (
            <span
              title="Можно добавить несколько секций"
              className="text-[10px] leading-none text-slate-500"
            >
              +
            </span>
          )}
          {widthPct !== undefined && (
            <span className="font-mono text-[9px] text-slate-500">
              {widthPct}%
            </span>
          )}
        </div>
      </div>

      {blocks.length > 0 ? (
        <div className="space-y-1">
          {blocks.map((b) => (
            <BlockChip key={b.uid} block={b} onRemove={onRemoveBlock} />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center py-2 text-center text-[10px] italic text-slate-500">
          {isSelected ? "Выберите блок справа" : "Пусто"}
        </div>
      )}
    </div>
  );
}

function BlockChip({
  block,
  onRemove,
}: {
  block: CorporateBlueprintItem;
  onRemove: (uid: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-1.5 rounded border border-white/10 bg-white/[0.05] px-2 py-1">
      <span className="truncate text-[10px] font-medium text-slate-200">
        {getBlockLabel(block)}
      </span>
      <button
        type="button"
        onMouseOver={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onRemove(block.uid);
        }}
        className="shrink-0 cursor-pointer text-[12px] leading-none text-slate-500 hover:text-rose-300"
        aria-label="Убрать блок из области"
      >
        ×
      </button>
    </div>
  );
}