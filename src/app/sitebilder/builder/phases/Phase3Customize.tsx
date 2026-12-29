"use client";

import React, { useMemo, useRef, useState } from "react";
import type { BuilderPanel } from "../panelModel";
import { useSkeletonLayoutStore } from "../useSkeletonLayoutStore";
import {
  ZONE_LAYOUT_VARIANTS,
  getZoneLayoutLabel,
  type ZoneLayoutVariantId,
} from "../zoneLayoutVariants";
import {
  buildZoneTree,
  findZoneNode,
  getAreaDepth,
  getNodeBreadcrumb,
  type ZoneAreaNode,
} from "../zoneTree";

interface Phase3CustomizeProps {
  panels: BuilderPanel[];
  deletedAreas: Set<string>;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  onToggleAreaDeleted: (areaId: string) => void;
  onRestoreAllAreas: () => void;
  onSetAreaLayout: (areaId: string, variantId: ZoneLayoutVariantId) => void;
  onAddPanel: () => void;
  onDuplicatePanel: (panelId: string) => void;
  onMovePanel: (panelId: string, direction: "up" | "down") => void;
  onReset: () => void;
}

export function Phase3Customize({
  panels,
  deletedAreas,
  zoneLayouts,
  onToggleAreaDeleted,
  onRestoreAllAreas,
  onSetAreaLayout,
  onAddPanel,
  onDuplicatePanel,
  onMovePanel,
  onReset,
}: Phase3CustomizeProps) {
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);

  const areaWidths = useSkeletonLayoutStore((s) => s.areaWidths);
  const areaHeights = useSkeletonLayoutStore((s) => s.areaHeights);
  const resizePair = useSkeletonLayoutStore((s) => s.resizePair);
  const setAreaHeight = useSkeletonLayoutStore((s) => s.setAreaHeight);

  const panelTrees = useMemo(() => {
    return panels
      .map((panel) => {
        const tree = buildZoneTree(
          panel.id,
          panel.role,
          panel.label,
          zoneLayouts,
          deletedAreas,
        );
        if (!tree) return null;
        return { panel, tree };
      })
      .filter((item): item is { panel: BuilderPanel; tree: ZoneAreaNode } => item !== null);
  }, [panels, zoneLayouts, deletedAreas]);

  const { selectedNode, breadcrumb } = useMemo(() => {
    if (!selectedAreaId) {
      return { selectedNode: null, breadcrumb: [] };
    }
    const rootId = selectedAreaId.split("/")[0];
    const rootEntry = panelTrees.find((entry) => entry.panel.id === rootId);
    const rootTree = rootEntry?.tree ?? null;
    const node = findZoneNode(rootTree, selectedAreaId);
    const crumb = getNodeBreadcrumb(rootTree, selectedAreaId);
    return { selectedNode: node, breadcrumb: crumb };
  }, [selectedAreaId, panelTrees]);

  const activeLayout: ZoneLayoutVariantId = selectedNode
    ? (zoneLayouts.get(selectedNode.id) ?? "auto")
    : "auto";
  const isMaxDepth = selectedNode ? getAreaDepth(selectedNode.id) >= 2 : false;

  const handleDeleteArea = (areaId: string) => {
    onToggleAreaDeleted(areaId);
    if (
      selectedAreaId &&
      (selectedAreaId === areaId || selectedAreaId.startsWith(`${areaId}/`))
    ) {
      const parts = areaId.split("/");
      setSelectedAreaId(parts.length > 1 ? parts.slice(0, -1).join("/") : null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Area Setup
          </h2>
          <p className="text-[12px] text-slate-400">
            Configure panels: add, duplicate, reorder, split into columns, and
            drag borders to resize.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddPanel}
            className="cursor-pointer rounded-lg border border-indigo-400/50 bg-indigo-500/15 px-3 py-1.5 text-[11px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
          >
            + Add Panel
          </button>

          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-1.5 text-[11px] font-medium text-rose-200 transition-colors hover:border-rose-400/60 hover:bg-rose-500/20"
            title="Reset all settings, blocks, and panels across all phases"
          >
            Reset All
          </button>

          {deletedAreas.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/20 bg-white/[0.03] px-3 py-1.5">
              <span className="text-[11px] text-slate-400">
                Deleted areas: {deletedAreas.size}
              </span>
              <button
                type="button"
                onClick={onRestoreAllAreas}
                className="cursor-pointer rounded border border-indigo-400/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-200 hover:bg-indigo-500/25"
              >
                Restore All
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div
            onMouseLeave={() => setHoveredAreaId(null)}
            className="flex min-h-[540px] flex-col gap-2 rounded-xl border border-white/20 bg-[#090d16] p-3"
          >
            {panelTrees.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-xs text-slate-400">
                <span>All panels deleted</span>
                <button
                  type="button"
                  onClick={onAddPanel}
                  className="cursor-pointer rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-3 py-1.5 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25"
                >
                  + Add Panel
                </button>
              </div>
            ) : (
              panelTrees.map(({ panel, tree }, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === panelTrees.length - 1;
                const customHeight = areaHeights[panel.id];
                const defaultFlex = panel.role === "main" ? 1 : 0;

                return (
                  <PanelWrapper
                    key={panel.id}
                    panel={panel}
                    customHeight={customHeight}
                    defaultFlex={defaultFlex}
                    onResizeHeight={(h) => setAreaHeight(panel.id, h)}
                  >
                    <AreaNodeBox
                      node={tree}
                      areaWidths={areaWidths}
                      selectedId={selectedNode?.id ?? null}
                      hoveredId={hoveredAreaId}
                      canMoveUp={!isFirst}
                      canMoveDown={!isLast}
                      onHover={setHoveredAreaId}
                      onSelect={(id) =>
                        setSelectedAreaId((prev) => (prev === id ? null : id))
                      }
                      onDelete={handleDeleteArea}
                      onDuplicate={() => onDuplicatePanel(panel.id)}
                      onMoveUp={() => onMovePanel(panel.id, "up")}
                      onMoveDown={() => onMovePanel(panel.id, "down")}
                      onResizePair={resizePair}
                    />
                  </PanelWrapper>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          {selectedNode ? (
            <div className="flex flex-col gap-3 rounded-xl border border-white/20 bg-white/[0.02] p-4">
              {breadcrumb.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 border-b border-white/20 pb-2 text-[10px]">
                  {breadcrumb.map((crumb, idx) => {
                    const isLast = idx === breadcrumb.length - 1;
                    return (
                      <React.Fragment key={crumb.id}>
                        {idx > 0 && (
                          <span className="text-slate-500">›</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedAreaId(crumb.id)}
                          className={[
                            "cursor-pointer rounded px-1.5 py-0.5 transition-colors",
                            isLast
                              ? "bg-indigo-500/20 font-semibold text-indigo-200"
                              : "text-slate-400 hover:bg-white/5 hover:text-white",
                          ].join(" ")}
                        >
                          {crumb.label}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold text-white">
                    {selectedNode.label}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Current layout: {getZoneLayoutLabel(activeLayout)}
                    {selectedNode.children.length > 0 &&
                      ` · Nested areas: ${selectedNode.children.length}`}
                  </div>
                </div>

                {selectedNode.depth > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const parts = selectedNode.id.split("/");
                      setSelectedAreaId(parts.slice(0, -1).join("/"));
                    }}
                    className="shrink-0 cursor-pointer rounded-md border border-white/20 bg-white/5 px-2 py-1 text-[10px] text-slate-300 hover:border-white/35 hover:text-white"
                  >
                    ↑ Parent zone
                  </button>
                )}
              </div>

              {isMaxDepth ? (
                <div className="rounded-lg border border-white/20 bg-white/[0.03] p-3 text-[11px] text-slate-400">
                  Maximum nesting depth reached (2 levels). Select a parent area
                  above to change splitting.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {ZONE_LAYOUT_VARIANTS.map((v) => {
                    const isActive = v.id === activeLayout;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSetAreaLayout(selectedNode.id, v.id)}
                        className={[
                          "flex cursor-pointer flex-col gap-1.5 rounded-lg border p-2.5 text-left transition-all",
                          isActive
                            ? "border-indigo-400 bg-indigo-500/10 ring-1 ring-indigo-400/40"
                            : "border-white/20 bg-white/[0.02] hover:border-white/35 hover:bg-white/[0.05]",
                        ].join(" ")}
                      >
                        <div className="flex h-10 items-center justify-center rounded bg-white/[0.03] p-1">
                          <ZoneLayoutDiagram
                            variantId={v.id}
                            active={isActive}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-white">
                          {v.label}
                        </span>
                        <span className="text-[9px] leading-snug text-slate-400">
                          {v.shortDesc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/20 bg-white/[0.02] p-5 text-center text-[12px] text-slate-300">
              Click any area on the left to choose a split or layout. Drag
              borders to resize, duplicate panels, add new panels before the
              footer, and reorder them with ↑ / ↓.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PanelWrapper({
  panel,
  customHeight,
  defaultFlex,
  onResizeHeight,
  children,
}: {
  panel: BuilderPanel;
  customHeight?: number;
  defaultFlex: number;
  onResizeHeight: (heightPx: number) => void;
  children: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = containerRef.current;
    if (!el) return;
    const startHeight = el.getBoundingClientRect().height;
    const startY = e.clientY;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      onResizeHeight(startHeight + dy);
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      ref={containerRef}
      data-panel-id={panel.id}
      style={
        customHeight !== undefined
          ? { minHeight: `${customHeight}px`, flex: "0 0 auto" }
          : defaultFlex > 0
            ? { flex: `${defaultFlex} 1 0%` }
            : undefined
      }
      className="relative flex flex-col"
    >
      <div className="flex min-h-0 flex-1">{children}</div>
      <div
        role="separator"
        aria-orientation="horizontal"
        title="Drag bottom border to resize panel height"
        onPointerDown={handlePointerDown}
        onClick={(e) => e.stopPropagation()}
        className="group flex h-2 w-full shrink-0 cursor-row-resize items-center justify-center select-none touch-none"
      >
        <div
          className={[
            "h-0.5 w-14 rounded-full transition-colors",
            dragging
              ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
              : "bg-white/20 group-hover:bg-cyan-400/80",
          ].join(" ")}
        />
      </div>
    </div>
  );
}

function ColumnResizeHandle({
  onDragDelta,
}: {
  onDragDelta: (deltaPct: number) => void;
}) {
  const handleRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const parent = handleRef.current?.parentElement;
    const containerWidth = parent?.getBoundingClientRect().width ?? 0;
    if (containerWidth <= 0) return;

    let lastX = e.clientX;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - lastX;
      lastX = ev.clientX;
      const deltaPct = (dx / containerWidth) * 100;
      if (Math.abs(deltaPct) > 0.05) {
        onDragDelta(deltaPct);
      }
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      ref={handleRef}
      role="separator"
      aria-orientation="vertical"
      title="Drag to resize column widths"
      onPointerDown={handlePointerDown}
      onClick={(e) => e.stopPropagation()}
      className="group relative flex w-2 shrink-0 cursor-col-resize items-center justify-center select-none touch-none"
    >
      <div
        className={[
          "h-10 w-0.5 rounded-full transition-colors",
          dragging
            ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
            : "bg-white/25 group-hover:bg-cyan-400/80",
        ].join(" ")}
      />
    </div>
  );
}

function AreaNodeBox({
  node,
  widthPct,
  areaWidths,
  selectedId,
  hoveredId,
  canMoveUp,
  canMoveDown,
  onHover,
  onSelect,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onResizePair,
}: {
  node: ZoneAreaNode;
  widthPct?: number;
  areaWidths: Record<string, number>;
  selectedId: string | null;
  hoveredId: string | null;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onResizePair: (
    leftId: string,
    rightId: string,
    newLeftPct: number,
    newRightPct: number,
  ) => void;
}) {
  const isSelected = selectedId === node.id;
  const isHovered = hoveredId === node.id;
  const isContainer = node.children.length > 0;
  const isRoot = node.depth === 0;

  const boxStateClasses = isSelected
    ? "border-indigo-400 bg-indigo-500/12 ring-1 ring-indigo-400/50"
    : isHovered
      ? "border-cyan-400/70 bg-cyan-500/[0.08]"
      : isContainer
        ? "border-white/25 bg-white/[0.02]"
        : "border-white/20 bg-white/[0.035]";

  const renderHorizontalChildren = (children: ZoneAreaNode[]) => {
    const totalWeight = children.reduce(
      (sum, c) => sum + (areaWidths[c.id] ?? c.weight),
      0,
    );

    return children.map((child, idx) => {
      const nextChild = children[idx + 1];
      const rawWeight = areaWidths[child.id] ?? child.weight;
      const pct =
        totalWeight > 0 ? Math.round((rawWeight / totalWeight) * 100) : undefined;

      return (
        <React.Fragment key={child.id}>
          <div style={{ flex: `${rawWeight} 1 0%` }} className="flex min-w-0">
            <AreaNodeBox
              node={child}
              widthPct={pct}
              areaWidths={areaWidths}
              selectedId={selectedId}
              hoveredId={hoveredId}
              onHover={onHover}
              onSelect={onSelect}
              onDelete={onDelete}
              onResizePair={onResizePair}
            />
          </div>
          {nextChild && (
            <ColumnResizeHandle
              onDragDelta={(deltaPct) => {
                const storeWidths = useSkeletonLayoutStore.getState().areaWidths;
                const curLeft = storeWidths[child.id] ?? child.weight;
                const curRight = storeWidths[nextChild.id] ?? nextChild.weight;
                const pairScale = totalWeight > 0 ? totalWeight / 100 : 1;
                const deltaWeight = deltaPct * pairScale;
                onResizePair(
                  child.id,
                  nextChild.id,
                  curLeft + deltaWeight,
                  curRight - deltaWeight,
                );
              }}
            />
          )}
        </React.Fragment>
      );
    });
  };

  const renderChildren = () => {
    if (node.containerKind === "grid-2") {
      return (
        <div className="grid min-h-[92px] flex-1 grid-cols-2 gap-1.5">
          {node.children.map((child) => (
            <div key={child.id} className="flex min-w-0">
              <AreaNodeBox
                node={child}
                areaWidths={areaWidths}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onHover={onHover}
                onSelect={onSelect}
                onDelete={onDelete}
                onResizePair={onResizePair}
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
              <AreaNodeBox
                node={child}
                areaWidths={areaWidths}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onHover={onHover}
                onSelect={onSelect}
                onDelete={onDelete}
                onResizePair={onResizePair}
              />
            </div>
          ))}
        </div>
      );
    }

    if (node.containerKind === "carousel") {
      return (
        <div className="flex min-h-[72px] flex-1 items-stretch gap-1">
          <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
            ‹
          </div>
          <div className="flex min-w-0 flex-1">
            {renderHorizontalChildren(node.children)}
          </div>
          <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
            ›
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-[72px] flex-1">
        {renderHorizontalChildren(node.children)}
      </div>
    );
  };

  const smallBtnClass =
    "flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[10px] leading-none text-slate-400 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25";

  return (
    <div
      onMouseOver={(e) => {
        e.stopPropagation();
        if (hoveredId !== node.id) onHover(node.id);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      className={[
        "relative flex min-w-0 flex-1 cursor-pointer flex-col rounded-lg border p-2 transition-colors",
        boxStateClasses,
      ].join(" ")}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5">
        <span
          className={[
            "truncate font-mono uppercase tracking-wider",
            isRoot ? "text-[10px]" : "text-[9px]",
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
          {widthPct !== undefined && (
            <span className="font-mono text-[9px] text-slate-500">
              {widthPct}%
            </span>
          )}

          {isRoot && onMoveUp && (
            <button
              type="button"
              disabled={!canMoveUp}
              onMouseOver={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onMoveUp();
              }}
              className={smallBtnClass}
              aria-label={`Move ${node.label} up`}
              title="Move up"
            >
              ↑
            </button>
          )}

          {isRoot && onMoveDown && (
            <button
              type="button"
              disabled={!canMoveDown}
              onMouseOver={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onMoveDown();
              }}
              className={smallBtnClass}
              aria-label={`Move ${node.label} down`}
              title="Move down"
            >
              ↓
            </button>
          )}

          {isRoot && onDuplicate && (
            <button
              type="button"
              onMouseOver={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate();
              }}
              className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[10px] leading-none text-slate-400 transition-colors hover:bg-indigo-500/20 hover:text-indigo-200"
              aria-label={`Duplicate ${node.label}`}
              title={`Duplicate "${node.label}"`}
            >
              ⧉
            </button>
          )}

          <button
            type="button"
            onMouseOver={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node.id);
            }}
            className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[11px] leading-none text-slate-500 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
            aria-label={`Delete ${node.label}`}
            title={`Delete "${node.label}"`}
          >
            ×
          </button>
        </div>
      </div>

      {isContainer ? (
        renderChildren()
      ) : (
        <div
          className={[
            "flex flex-1 items-center justify-center rounded border border-dashed px-2 py-2 text-center transition-colors",
            isSelected
              ? "border-indigo-400/40 bg-indigo-500/[0.06]"
              : isHovered
                ? "border-cyan-400/40 bg-cyan-500/[0.05]"
                : "border-white/20 bg-white/[0.015]",
          ].join(" ")}
        >
          {node.layoutId === "full-width" ? (
            <div className="flex w-full flex-col gap-1">
              <div className="h-1.5 w-full rounded-sm bg-indigo-400/40" />
              <div className="h-1 w-full rounded-sm bg-white/20" />
            </div>
          ) : (
            <span className="text-[9px] text-slate-400">
              {isSelected ? "Selected area" : "Area"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function ZoneLayoutDiagram({
  variantId,
  active,
}: {
  variantId: ZoneLayoutVariantId;
  active: boolean;
}) {
  const accent = active ? "bg-indigo-400/60" : "bg-white/40";
  const soft = active ? "bg-indigo-400/40" : "bg-white/25";
  const dim = active ? "bg-indigo-400/30" : "bg-white/15";

  switch (variantId) {
    case "full-width":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          <div className={`h-1.5 w-full rounded-sm ${accent}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
        </div>
      );
    case "grid-2":
      return (
        <div className="grid h-full w-full grid-cols-2 gap-0.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`min-h-0 rounded-sm ${soft}`} />
          ))}
        </div>
      );
    case "grid-3":
      return (
        <div className="grid h-full w-full grid-cols-3 gap-0.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`min-h-0 rounded-sm ${soft}`} />
          ))}
        </div>
      );
    case "grid-4":
      return (
        <div className="grid h-full w-full grid-cols-4 gap-0.5">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className={`min-h-0 rounded-sm ${soft}`} />
          ))}
        </div>
      );
    case "tiles":
      return (
        <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-0.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`min-h-0 rounded-sm ${i === 0 ? accent : soft}`}
            />
          ))}
        </div>
      );
    case "split-image-left":
      return (
        <div className="flex h-full w-full gap-1">
          <div className={`w-2/5 rounded-sm ${accent}`} />
          <div className="flex flex-1 flex-col justify-center gap-0.5">
            <div className={`h-1 rounded-sm ${soft}`} />
            <div className={`h-1 rounded-sm ${dim}`} />
          </div>
        </div>
      );
    case "split-image-right":
      return (
        <div className="flex h-full w-full gap-1">
          <div className="flex flex-1 flex-col justify-center gap-0.5">
            <div className={`h-1 rounded-sm ${soft}`} />
            <div className={`h-1 rounded-sm ${dim}`} />
          </div>
          <div className={`w-2/5 rounded-sm ${accent}`} />
        </div>
      );
    case "heading-stack":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1">
          <div className={`h-2 w-2/3 rounded-sm ${accent}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
        </div>
      );
    case "accordion":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-1">
              <div className={`h-1.5 flex-1 rounded-sm ${soft}`} />
              <div className={`h-1.5 w-1.5 shrink-0 rounded-sm ${accent}`} />
            </div>
          ))}
        </div>
      );
    case "carousel":
      return (
        <div className="flex h-full w-full items-center gap-1">
          <div className="h-4 w-1 shrink-0 rounded-full bg-white/30" />
          <div className="flex min-w-0 flex-1 gap-0.5">
            <div className={`h-full flex-1 rounded-sm ${accent}`} />
            <div className={`h-full flex-1 rounded-sm ${soft}`} />
            <div className={`h-full flex-1 rounded-sm ${soft}`} />
          </div>
          <div className="h-4 w-1 shrink-0 rounded-full bg-white/30" />
        </div>
      );
    case "auto":
    default:
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          <div className={`h-1.5 w-1/2 rounded-sm ${accent}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
          <div className={`h-1 w-2/3 rounded-sm ${dim}`} />
        </div>
      );
  }
}
