"use client";

import React, { useMemo, useState } from "react";
import type { SkeletonZoneRole } from "../../skeletons/pageSkeletonPresets";
import { getCompositionView } from "../compositions";
import { ZONE_LABELS } from "../zoneModel";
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
  getRootZoneRole,
  type ZoneAreaNode,
} from "../zoneTree";

interface Phase3CustomizeProps {
  skeletonId: string;
  deletedAreas: Set<string>;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  onToggleAreaDeleted: (areaId: string) => void;
  onRestoreAllAreas: () => void;
  onSetAreaLayout: (areaId: string, variantId: ZoneLayoutVariantId) => void;
}

export function Phase3Customize({
  skeletonId,
  deletedAreas,
  zoneLayouts,
  onToggleAreaDeleted,
  onRestoreAllAreas,
  onSetAreaLayout,
}: Phase3CustomizeProps) {
  const view = useMemo(() => getCompositionView(skeletonId), [skeletonId]);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);

  const wf = view?.preset.wireframe;

  const zoneTrees = useMemo(() => {
    const map = new Map<SkeletonZoneRole, ZoneAreaNode | null>();
    if (!wf) return map;

    const roles: SkeletonZoneRole[] = [];
    if (wf.hasAnnouncementBar) roles.push("top-bar");
    if (wf.hasHeader) roles.push("header");
    if (wf.hasHeroBand) roles.push("hero");
    if (wf.hasTopToolbar) roles.push("toolbar");
    for (const col of wf.columns) roles.push(col.role);
    if (wf.hasBelowFold) roles.push("below-fold");
    if (wf.hasFooter) roles.push("footer");

    for (const role of roles) {
      map.set(
        role,
        buildZoneTree(role, role, ZONE_LABELS[role], zoneLayouts, deletedAreas),
      );
    }
    return map;
  }, [wf, zoneLayouts, deletedAreas]);

  const { selectedNode, breadcrumb } = useMemo(() => {
    if (!selectedAreaId) {
      return { selectedNode: null, breadcrumb: [] };
    }
    const rootRole = getRootZoneRole(selectedAreaId);
    const rootTree = zoneTrees.get(rootRole) ?? null;
    const node = findZoneNode(rootTree, selectedAreaId);
    const crumb = getNodeBreadcrumb(rootTree, selectedAreaId);
    return { selectedNode: node, breadcrumb: crumb };
  }, [selectedAreaId, zoneTrees]);

  if (!view || !wf) {
    return (
      <div className="text-center text-xs text-slate-400">
        Скелетон не выбран
      </div>
    );
  }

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

  const renderRootZone = (role: SkeletonZoneRole, widthPct?: number) => {
    const rootTree = zoneTrees.get(role) ?? null;
    if (!rootTree) return null;
    return (
      <AreaNodeBox
        node={rootTree}
        widthPct={widthPct}
        selectedId={selectedNode?.id ?? null}
        hoveredId={hoveredAreaId}
        onHover={setHoveredAreaId}
        onSelect={(id) =>
          setSelectedAreaId((prev) => (prev === id ? null : id))
        }
        onDelete={handleDeleteArea}
      />
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Настройка скелетона
          </h2>
          <p className="text-[12px] text-slate-400">
            Кликните на любую зону или вложенную область и выберите раскладку —
            скелетон физически перерисуется на независимые области.
          </p>
        </div>

        {deletedAreas.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5">
            <span className="text-[11px] text-slate-400">
              Удалено областей: {deletedAreas.size}
            </span>
            <button
              type="button"
              onClick={onRestoreAllAreas}
              className="cursor-pointer rounded border border-indigo-400/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-200 hover:bg-indigo-500/25"
            >
              Восстановить все
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div
            onMouseLeave={() => setHoveredAreaId(null)}
            className="flex min-h-[540px] flex-col gap-2 rounded-xl border border-white/10 bg-[#090d16] p-3"
          >
            {wf.hasAnnouncementBar && renderRootZone("top-bar")}
            {wf.hasHeader && renderRootZone("header")}
            {wf.hasHeroBand && renderRootZone("hero")}
            {wf.hasTopToolbar && renderRootZone("toolbar")}

            <div className="flex flex-1 gap-2">
              {wf.columns.map((col) => {
                const tree = zoneTrees.get(col.role);
                if (!tree) return null;
                return (
                  <div
                    key={col.id}
                    style={{ flex: `${col.widthPct} 1 0%` }}
                    className="flex min-w-0"
                  >
                    {renderRootZone(col.role, col.widthPct)}
                  </div>
                );
              })}
            </div>

            {wf.hasBelowFold && renderRootZone("below-fold")}
            {wf.hasFooter && renderRootZone("footer")}
          </div>
        </div>

        <div className="lg:col-span-5">
          {selectedNode ? (
            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              {breadcrumb.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 border-b border-white/10 pb-2 text-[10px]">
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
                    Текущая раскладка: {getZoneLayoutLabel(activeLayout)}
                    {selectedNode.children.length > 0 &&
                      ` · Областей внутри: ${selectedNode.children.length}`}
                  </div>
                </div>

                {selectedNode.depth > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const parts = selectedNode.id.split("/");
                      setSelectedAreaId(parts.slice(0, -1).join("/"));
                    }}
                    className="shrink-0 cursor-pointer rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-slate-300 hover:border-white/25 hover:text-white"
                  >
                    ↑ К зоне
                  </button>
                )}
              </div>

              {isMaxDepth ? (
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-[11px] text-slate-400">
                  Достигнута максимальная глубина вложенности (2 уровня). Чтобы
                  изменить разбиение, выберите родительскую область выше.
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
                            : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05]",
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
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 text-center text-[12px] text-slate-400">
              Кликните по любой области слева — появятся варианты разбиения и
              раскладки. После разбиения каждая внутренняя колонка или плитка
              реагирует изолированно: её можно настроить, разбить ещё глубже
              или удалить кнопкой ×.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AreaNodeBox({
  node,
  widthPct,
  selectedId,
  hoveredId,
  onHover,
  onSelect,
  onDelete,
}: {
  node: ZoneAreaNode;
  widthPct?: number;
  selectedId: string | null;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const isSelected = selectedId === node.id;
  const isHovered = hoveredId === node.id;
  const isContainer = node.children.length > 0;

  const boxStateClasses = isSelected
    ? "border-indigo-400 bg-indigo-500/12 ring-1 ring-indigo-400/50"
    : isHovered
      ? "border-cyan-400/70 bg-cyan-500/[0.08]"
      : isContainer
        ? "border-white/15 bg-white/[0.02]"
        : "border-white/10 bg-white/[0.035]";

  const renderChildren = () => {
    if (node.containerKind === "grid-2") {
      return (
        <div className="grid min-h-[92px] flex-1 grid-cols-2 gap-1.5">
          {node.children.map((child) => (
            <div key={child.id} className="flex min-w-0">
              <AreaNodeBox
                node={child}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onHover={onHover}
                onSelect={onSelect}
                onDelete={onDelete}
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
                selectedId={selectedId}
                hoveredId={hoveredId}
                onHover={onHover}
                onSelect={onSelect}
                onDelete={onDelete}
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
          <div className="flex min-w-0 flex-1 gap-1.5">
            {node.children.map((child) => (
              <div
                key={child.id}
                style={{ flex: `${child.weight} 1 0%` }}
                className="flex min-w-0"
              >
                <AreaNodeBox
                  node={child}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  onHover={onHover}
                  onSelect={onSelect}
                  onDelete={onDelete}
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
      <div className="flex min-h-[72px] flex-1 gap-1.5">
        {node.children.map((child) => (
          <div
            key={child.id}
            style={{ flex: `${child.weight} 1 0%` }}
            className="flex min-w-0"
          >
            <AreaNodeBox
              node={child}
              selectedId={selectedId}
              hoveredId={hoveredId}
              onHover={onHover}
              onSelect={onSelect}
              onDelete={onDelete}
            />
          </div>
        ))}
      </div>
    );
  };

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
          {widthPct !== undefined && (
            <span className="font-mono text-[9px] text-slate-500">
              {widthPct}%
            </span>
          )}
          <button
            type="button"
            onMouseOver={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node.id);
            }}
            className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[11px] leading-none text-slate-500 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
            aria-label={`Удалить ${node.label}`}
            title={`Удалить «${node.label}»`}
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
                : "border-white/10 bg-white/[0.015]",
          ].join(" ")}
        >
          {node.layoutId === "full-width" ? (
            <div className="flex w-full flex-col gap-1">
              <div className="h-1.5 w-full rounded-sm bg-indigo-400/40" />
              <div className="h-1 w-full rounded-sm bg-white/20" />
            </div>
          ) : (
            <span className="text-[9px] text-slate-500">
              {isSelected ? "Выбрана область" : "Область"}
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