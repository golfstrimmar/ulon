"use client";

import React, { useMemo } from "react";
import {
  ARCHETYPE_OPTIONS,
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
import { groupBlueprintByZone, zoneIsMulti, ZONE_LABELS } from "../zoneModel";
import { getCompatibleBlockTypes } from "../zoneCompatibility";
import { BlockMiniPreview } from "../BlockMiniPreview";
import { getSemanticInfo } from "../blockSemantic";

type CatalogShape = {
  type: WorkspaceBlockType;
  label: string;
  shortDesc?: string;
};

function getCatalog(topic: ArchetypeId): CatalogShape[] {
  switch (topic) {
    case "ecommerce":
      return ECOMMERCE_BLOCK_CATALOG as unknown as CatalogShape[];
    case "corporate":
      return CORPORATE_BLOCK_CATALOG as unknown as CatalogShape[];
    case "content":
      return CONTENT_BLOCK_CATALOG as unknown as CatalogShape[];
    case "landing":
    default:
      return LANDING_BLOCK_CATALOG as unknown as CatalogShape[];
  }
}

function buildTopicCatalog(
  primary: ArchetypeId,
  mixed: ArchetypeId[],
): CatalogShape[] {
  const seen = new Set<string>();
  const result: CatalogShape[] = [];
  const push = (t: ArchetypeId) => {
    for (const item of getCatalog(t)) {
      if (seen.has(item.type)) continue;
      seen.add(item.type);
      result.push(item);
    }
  };
  push(primary);
  mixed.forEach(push);
  return result;
}

function getBlockLabel(type: WorkspaceBlockType): string {
  return (
    ECOMMERCE_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    CORPORATE_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    CONTENT_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    LANDING_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    type
  );
}

interface Phase3FillZonesProps {
  skeletonId: string;
  topicId: ArchetypeId;
  mixedTopics: ArchetypeId[];
  blueprint: CorporateBlueprintItem[];
  selectedZoneRole: SkeletonZoneRole | null;
  onSelectZone: (role: SkeletonZoneRole | null) => void;
  onAddBlock: (type: WorkspaceBlockType) => void;
  onRemoveBlock: (uid: string) => void;
  onToggleMixedTopic: (id: ArchetypeId) => void;
}

export function Phase3FillZones({
  skeletonId,
  topicId,
  mixedTopics,
  blueprint,
  selectedZoneRole,
  onSelectZone,
  onAddBlock,
  onRemoveBlock,
  onToggleMixedTopic,
}: Phase3FillZonesProps) {
  const view = useMemo(() => getCompositionView(skeletonId), [skeletonId]);

  const grouped = useMemo(
    () => groupBlueprintByZone(blueprint),
    [blueprint],
  );

  const topicCatalog = useMemo(
    () => buildTopicCatalog(topicId, mixedTopics),
    [topicId, mixedTopics],
  );

  const compatibleSet = useMemo(() => {
    if (!view || !selectedZoneRole) return new Set<WorkspaceBlockType>();
    const presetZone = view.preset.zones.find(
      (z) => z.role === selectedZoneRole,
    );
    return getCompatibleBlockTypes(
      selectedZoneRole,
      presetZone?.suggestedBlocks ?? [],
    );
  }, [view, selectedZoneRole]);

  const compatibleBlocks = useMemo(() => {
    if (!selectedZoneRole) return [];
    return topicCatalog.filter((b) => compatibleSet.has(b.type));
  }, [topicCatalog, compatibleSet, selectedZoneRole]);

  const inZoneTypes = useMemo(() => {
    const map = new Map<string, number>();
    if (!selectedZoneRole) return map;
    for (const b of blueprint) {
      if (b.zoneRole === selectedZoneRole) {
        map.set(b.type, (map.get(b.type) ?? 0) + 1);
      }
    }
    return map;
  }, [blueprint, selectedZoneRole]);

  const topicLabel =
    ARCHETYPE_OPTIONS.find((t) => t.id === topicId)?.label ?? topicId;

  if (!view) {
    return (
      <div className="text-center text-xs text-slate-400">
        Каркас не выбран
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-semibold text-white">
          Наполните каркас секциями
        </h2>
        <p className="text-[12px] text-slate-400">
          Кликните зону на каркасе слева — откроются подходящие для неё блоки.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ZoneSkeletonCanvas
            preset={view.preset}
            grouped={grouped}
            selectedZoneRole={selectedZoneRole}
            onSelectZone={onSelectZone}
            onRemoveBlock={onRemoveBlock}
          />
        </div>

        <div className="lg:col-span-7">
          <div className="flex h-full flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold text-white">
                  {selectedZoneRole
                    ? `Зона: ${ZONE_LABELS[selectedZoneRole]}`
                    : "Выберите зону на каркасе"}
                </div>
                {selectedZoneRole ? (
                  <div className="text-[10px] text-slate-400">
                    Тема: {topicLabel}
                    {mixedTopics.length > 0 &&
                      ` + ${mixedTopics
                        .map(
                          (t) =>
                            ARCHETYPE_OPTIONS.find((a) => a.id === t)?.label ??
                            t,
                        )
                        .join(", ")}`}
                  </div>
                ) : (
                  <div className="text-[10px] text-slate-400">
                    Кликните по зоне слева
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ARCHETYPE_OPTIONS.filter(
                  (t) => t.id !== topicId && t.available,
                ).map((t) => {
                  const active = mixedTopics.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onToggleMixedTopic(t.id)}
                      className={[
                        "cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors",
                        active
                          ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-100"
                          : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10",
                      ].join(" ")}
                    >
                      {active ? "− " : "+ "}
                      {t.icon} {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {!selectedZoneRole ? (
              <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-white/10 py-10 text-center text-[11px] text-slate-500">
                Кликните зону на каркасе — здесь появятся подходящие блоки
              </div>
            ) : compatibleBlocks.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-white/10 py-10 text-center text-[11px] text-slate-500">
                Для этой зоны в выбранной тематике нет подходящих блоков.
                Попробуйте подмешать другую тему.
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-1 content-start gap-2.5 sm:grid-cols-2">
                {compatibleBlocks.map((b) => {
                  const semantic = getSemanticInfo(b.type);
                  const count = inZoneTypes.get(b.type) ?? 0;
                  return (
                    <button
                      key={b.type}
                      type="button"
                      onClick={() => onAddBlock(b.type)}
                      className="flex cursor-pointer gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-2.5 text-left transition-all hover:border-indigo-400/50 hover:bg-white/[0.05]"
                    >
                      <div className="w-24 shrink-0">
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
                        <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-300/70">
                          {semantic.label}
                        </div>
                        {b.shortDesc && (
                          <span className="line-clamp-2 text-[10px] leading-snug text-slate-400">
                            {b.shortDesc}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ZoneSkeletonCanvas({
  preset,
  grouped,
  selectedZoneRole,
  onSelectZone,
  onRemoveBlock,
}: {
  preset: PageSkeletonPreset;
  grouped: Map<SkeletonZoneRole, CorporateBlueprintItem[]>;
  selectedZoneRole: SkeletonZoneRole | null;
  onSelectZone: (role: SkeletonZoneRole | null) => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const wf = preset.wireframe;

  const renderZone = (role: SkeletonZoneRole, widthPct?: number) => (
    <ZoneBox
      role={role}
      widthPct={widthPct}
      blocks={grouped.get(role) ?? []}
      isSelected={selectedZoneRole === role}
      onSelect={() =>
        onSelectZone(selectedZoneRole === role ? null : role)
      }
      onRemoveBlock={onRemoveBlock}
    />
  );

  return (
    <div className="flex min-h-[500px] flex-col gap-2 rounded-xl border border-white/10 bg-[#090d16] p-3">
      {wf.hasAnnouncementBar && renderZone("top-bar")}
      {wf.hasHeader && renderZone("header")}
      {wf.hasHeroBand && renderZone("hero")}
      {wf.hasTopToolbar && renderZone("toolbar")}

      <div className="flex flex-1 gap-2">
        {wf.columns.map((col) => (
          <div
            key={col.id}
            style={{ flex: `${col.widthPct} 1 0%` }}
            className="flex"
          >
            {renderZone(col.role, col.widthPct)}
          </div>
        ))}
      </div>

      {wf.hasBelowFold && renderZone("below-fold")}
      {wf.hasFooter && renderZone("footer")}
    </div>
  );
}

function ZoneBox({
  role,
  widthPct,
  blocks,
  isSelected,
  onSelect,
  onRemoveBlock,
}: {
  role: SkeletonZoneRole;
  widthPct?: number;
  blocks: CorporateBlueprintItem[];
  isSelected: boolean;
  onSelect: () => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const multi = zoneIsMulti(role);
  return (
    <div
      onClick={onSelect}
      className={[
        "relative flex flex-1 cursor-pointer flex-col rounded-lg border p-2 transition-all",
        isSelected
          ? "border-indigo-400 bg-indigo-500/10 ring-1 ring-indigo-400/40"
          : "border-white/10 bg-white/[0.03] hover:border-white/25",
      ].join(" ")}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          {ZONE_LABELS[role]}
        </span>
        <div className="flex items-center gap-1">
          {multi && (
            <span
              title="Многосоставная зона"
              className="text-[10px] leading-none text-slate-500"
            >
              +
            </span>
          )}
          {widthPct !== undefined && (
            <span className="text-[9px] font-mono text-slate-500">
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
    <div className="flex items-center justify-between gap-1.5 rounded border border-white/10 bg-white/[0.04] px-2 py-1">
      <span className="truncate text-[10px] font-medium text-slate-200">
        {getBlockLabel(block.type)}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(block.uid);
        }}
        className="shrink-0 cursor-pointer text-[12px] leading-none text-slate-500 hover:text-rose-300"
        aria-label="Убрать блок из зоны"
      >
        ×
      </button>
    </div>
  );
}