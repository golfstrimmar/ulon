"use client";

import React, { useEffect, useMemo, useState } from "react";
import { listPresetFoldersAction } from "@/actions/presets.actions";
import {
  ELEMENT_FOLDERS,
  ROOT_TAGS,
  type ElementFolder,
} from "@/app/plaza/components/CanvasArea/lib/elementsManifest";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { BlockInspectorPanel } from "../../BlockInspectorPanel";
import { LANDING_BLOCK_CATALOG } from "../../aiSiteBuilderPresets";
import { CONTENT_BLOCK_CATALOG } from "../../content/contentPresets";
import {
  CORPORATE_BLOCK_CATALOG,
  type CorporateBlueprintItem,
  type WorkspaceBlockType,
} from "../../corporate/corporatePresets";
import { CorporateFullPagePreview } from "../../corporate/CorporateLivePreview";
import { ECOMMERCE_BLOCK_CATALOG } from "../../ecommerce/ecommercePresets";
import {
  getPageSkeletonById,
  type ActiveSkeletonConfig,
  type SkeletonZoneRole,
} from "../../skeletons/pageSkeletonPresets";
import type { ZoneLayoutVariantId } from "../zoneLayoutVariants";
import { ZONE_LABELS } from "../zoneModel";
import {
  buildZoneTree,
  collectLeafIds,
  getAreaFullLabel,
  getRootZoneRole,
  resolveBlockSlot,
} from "../zoneTree";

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

interface LeafSlotOption {
  id: string;
  role: SkeletonZoneRole;
  label: string;
}

function collectActiveLeafSlots(
  skeletonId: string,
  zoneLayouts: Map<string, ZoneLayoutVariantId>,
  deletedAreas: Set<string>,
): LeafSlotOption[] {
  const preset = getPageSkeletonById(skeletonId);
  const wf = preset.wireframe;
  const roles: SkeletonZoneRole[] = [];
  if (wf.hasAnnouncementBar) roles.push("top-bar");
  if (wf.hasHeader) roles.push("header");
  if (wf.hasHeroBand) roles.push("hero");
  if (wf.hasTopToolbar) roles.push("toolbar");
  for (const col of wf.columns) roles.push(col.role);
  if (wf.hasBelowFold) roles.push("below-fold");
  if (wf.hasFooter) roles.push("footer");

  const slots: LeafSlotOption[] = [];
  for (const role of roles) {
    const tree = buildZoneTree(
      role,
      role,
      ZONE_LABELS[role],
      zoneLayouts,
      deletedAreas,
    );
    if (!tree) continue;
    for (const leafId of collectLeafIds(tree)) {
      slots.push({
        id: leafId,
        role: getRootZoneRole(leafId),
        label: getAreaFullLabel(leafId, zoneLayouts),
      });
    }
  }
  return slots;
}

interface Phase5RefineProps {
  skeletonId: string;
  blueprint: CorporateBlueprintItem[];
  selectedUid: string | null;
  skeletonConfig: ActiveSkeletonConfig;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  deletedAreas: Set<string>;
  theme: ThemeMapping;
  density: VisualDensity;
  loading: boolean;
  onSelect: (uid: string | null) => void;
  onMoveBlock: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock: (uid: string) => void;
  onUpdateBlock: (
    uid: string,
    patch: Partial<CorporateBlueprintItem>,
  ) => void;
  onReplaceBlock: (uid: string, newType: WorkspaceBlockType) => void;
}

export function Phase5Refine({
  skeletonId,
  blueprint,
  selectedUid,
  skeletonConfig,
  zoneLayouts,
  deletedAreas,
  theme,
  density,
  loading,
  onSelect,
  onMoveBlock,
  onRemoveBlock,
  onUpdateBlock,
  onReplaceBlock,
}: Phase5RefineProps) {
  const selectedBlock = blueprint.find((b) => b.uid === selectedUid) ?? null;

  const leafSlots = useMemo(
    () => collectActiveLeafSlots(skeletonId, zoneLayouts, deletedAreas),
    [skeletonId, zoneLayouts, deletedAreas],
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-semibold text-white">
          Доводка и трансформация секций
        </h2>
        <p className="text-[12px] text-slate-400">
          Кликните секцию или ноду на странице слева — справа можно изменить
          слот в скелетоне, вариант отображения или заменить элемент.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[7fr_3fr]">
        <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <CorporateFullPagePreview
            blueprint={blueprint}
            selectedBlockUid={selectedUid}
            theme={theme}
            density={density}
            skeletonConfig={skeletonConfig}
            zoneLayouts={zoneLayouts}
            deletedAreas={deletedAreas}
            onSelectBlock={onSelect}
            onMoveBlock={onMoveBlock}
            onRemoveBlock={onRemoveBlock}
          />
        </div>

        <div className="min-w-0 lg:sticky lg:top-20">
          {selectedBlock ? (
            <SectionSettingsPanel
              block={selectedBlock}
              blueprint={blueprint}
              leafSlots={leafSlots}
              zoneLayouts={zoneLayouts}
              deletedAreas={deletedAreas}
              loading={loading}
              onUpdateBlock={onUpdateBlock}
              onMoveBlock={onMoveBlock}
              onRemoveBlock={onRemoveBlock}
              onReplaceBlock={onReplaceBlock}
            />
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 text-center text-[12px] text-slate-400">
              Кликните секцию на странице слева, чтобы настроить её вид или
              трансформировать в другой блок.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionSettingsPanel({
  block,
  blueprint,
  leafSlots,
  zoneLayouts,
  deletedAreas,
  loading,
  onUpdateBlock,
  onMoveBlock,
  onRemoveBlock,
  onReplaceBlock,
}: {
  block: CorporateBlueprintItem;
  blueprint: CorporateBlueprintItem[];
  leafSlots: LeafSlotOption[];
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  deletedAreas: Set<string>;
  loading: boolean;
  onUpdateBlock: (
    uid: string,
    patch: Partial<CorporateBlueprintItem>,
  ) => void;
  onMoveBlock: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock: (uid: string) => void;
  onReplaceBlock: (uid: string, newType: WorkspaceBlockType) => void;
}) {
  const label = getBlockLabel(block);
  const resolvedSlot = resolveBlockSlot(block, zoneLayouts, deletedAreas);
  const areaKey = resolvedSlot ?? block.zoneSlot ?? block.zoneRole;
  const zoneLabel = areaKey ? getAreaFullLabel(areaKey, zoneLayouts) : null;
  const index = blueprint.findIndex((b) => b.uid === block.uid);
  const canMoveUp = index > 0;
  const canMoveDown = index >= 0 && index < blueprint.length - 1;

  const ctrlBtn =
    "flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-[12px] font-semibold text-slate-300 transition-colors hover:border-white/25 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex flex-col gap-1 border-b border-white/10 pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[13px] font-semibold text-white">
            {label}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={!canMoveUp || loading}
              onClick={() => onMoveBlock(block.uid, "up")}
              className={ctrlBtn}
              title="Переместить выше"
              aria-label="Переместить выше"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={!canMoveDown || loading}
              onClick={() => onMoveBlock(block.uid, "down")}
              className={ctrlBtn}
              title="Переместить ниже"
              aria-label="Переместить ниже"
            >
              ↓
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onRemoveBlock(block.uid)}
              className={`${ctrlBtn} hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200`}
              title="Удалить секцию"
              aria-label="Удалить секцию"
            >
              ×
            </button>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          {zoneLabel ? `Область: ${zoneLabel} · ` : ""}#{index + 1} из{" "}
          {blueprint.length}
        </span>
      </div>

      {leafSlots.length > 1 && (
        <div className="space-y-1.5">
          <label
            htmlFor="phase5-slot-select"
            className="block text-[11px] font-medium text-slate-300"
          >
            Область / Слот в скелетоне
          </label>
          <select
            id="phase5-slot-select"
            disabled={loading}
            value={resolvedSlot ?? ""}
            onChange={(e) => {
              const slotId = e.target.value;
              const match = leafSlots.find((s) => s.id === slotId);
              if (!match) return;
              onUpdateBlock(block.uid, {
                zoneRole: match.role,
                zoneSlot: match.id,
              });
            }}
            className="w-full cursor-pointer rounded-lg border border-white/10 bg-[#090d16] px-2.5 py-2 text-[11px] text-white focus:border-indigo-400/70 focus:outline-none disabled:opacity-50"
          >
            {leafSlots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {block.type === "library-node" ? (
        <div className="space-y-2 rounded-lg border border-cyan-400/25 bg-cyan-500/[0.06] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-cyan-200">
              Нода библиотеки
            </span>
            {block.libraryNodeCategory && (
              <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[9px] text-cyan-100">
                {block.libraryNodeCategory}
              </span>
            )}
          </div>
          {block.libraryNodePath && (
            <div className="truncate font-mono text-[10px] text-slate-400">
              {block.libraryNodePath}
            </div>
          )}
        </div>
      ) : (
        <BlockInspectorPanel
          block={block}
          loading={loading}
          onUpdateBlock={onUpdateBlock}
        />
      )}

      <ReplaceBlockPicker
        block={block}
        loading={loading}
        onReplaceMonolith={(newType) => onReplaceBlock(block.uid, newType)}
        onReplaceLibraryNode={(node) =>
          onUpdateBlock(block.uid, {
            type: "library-node",
            sourceSection: "library",
            libraryNodePath: node.path,
            libraryNodeName: node.name,
            libraryNodeCategory: node.category,
            layoutVariant: "auto",
            displayMode: "default",
          })
        }
      />

      <div className="space-y-1.5 border-t border-white/10 pt-3">
        <label
          htmlFor="phase5-block-custom-note"
          className="block text-[11px] font-medium text-slate-300"
        >
          Заметка для блока (опционально)
        </label>
        <input
          id="phase5-block-custom-note"
          type="text"
          disabled={loading}
          value={block.customNote ?? ""}
          onChange={(e) =>
            onUpdateBlock(block.uid, { customNote: e.target.value })
          }
          placeholder="Например: упор на безопасность или 4 тарифа"
          className="w-full rounded-lg border border-white/10 bg-[#090d16] px-3 py-2 text-[12px] text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none disabled:opacity-50"
        />
      </div>
    </div>
  );
}

const ALL_MONOLITH_CANDIDATES: Array<{
  type: WorkspaceBlockType;
  label: string;
  badge: string;
}> = (() => {
  const seen = new Set<string>();
  const out: Array<{ type: WorkspaceBlockType; label: string; badge: string }> =
    [];
  const sources: Array<{
    badge: string;
    items: Array<{ type: string; label: string }>;
  }> = [
    { badge: "Landing", items: LANDING_BLOCK_CATALOG },
    { badge: "Corp", items: CORPORATE_BLOCK_CATALOG },
    { badge: "Docs", items: CONTENT_BLOCK_CATALOG },
    { badge: "Ecom", items: ECOMMERCE_BLOCK_CATALOG },
  ];
  for (const src of sources) {
    for (const item of src.items) {
      if (seen.has(item.type)) continue;
      seen.add(item.type);
      out.push({
        type: item.type as WorkspaceBlockType,
        label: item.label,
        badge: src.badge,
      });
    }
  }
  return out;
})();

function ReplaceBlockPicker({
  block,
  loading,
  onReplaceMonolith,
  onReplaceLibraryNode,
}: {
  block: CorporateBlueprintItem;
  loading: boolean;
  onReplaceMonolith: (newType: WorkspaceBlockType) => void;
  onReplaceLibraryNode: (node: {
    name: string;
    path: string;
    category: string;
  }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"monoliths" | "nodes">(() =>
    block.type === "library-node" ? "nodes" : "monoliths",
  );
  const [query, setQuery] = useState("");
  const [diskFolders, setDiskFolders] = useState<ElementFolder[]>([]);

  useEffect(() => {
    if (!open || diskFolders.length > 0) return;
    let active = true;
    listPresetFoldersAction()
      .then((res) => {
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
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [open, diskFolders.length]);

  const libraryItems = useMemo(() => {
    const map = new Map<
      string,
      { name: string; path: string; category: string }
    >();
    for (const item of ROOT_TAGS) {
      map.set(item.path, {
        name: item.name,
        path: item.path,
        category: "Базовые ноды (root)",
      });
    }
    for (const folder of ELEMENT_FOLDERS) {
      for (const item of folder.items) {
        map.set(item.path, {
          name: item.name,
          path: item.path,
          category: folder.name,
        });
      }
    }
    for (const folder of diskFolders) {
      for (const item of folder.items) {
        if (!map.has(item.path)) {
          map.set(item.path, {
            name: item.name,
            path: item.path,
            category: folder.name,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [diskFolders]);

  const q = query.trim().toLowerCase();

  const filteredMonoliths = useMemo(
    () =>
      ALL_MONOLITH_CANDIDATES.filter((c) => {
        if (c.type === block.type) return false;
        if (!q) return true;
        return (
          c.label.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q) ||
          c.badge.toLowerCase().includes(q)
        );
      }),
    [block.type, q],
  );

  const filteredNodes = useMemo(
    () =>
      libraryItems.filter((n) => {
        if (block.type === "library-node" && block.libraryNodePath === n.path) {
          return false;
        }
        if (!q) return true;
        return (
          n.name.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q)
        );
      }),
    [libraryItems, block.type, block.libraryNodePath, q],
  );

  return (
    <div className="border-t border-white/10 pt-3">
      <button
        type="button"
        disabled={loading}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10 disabled:opacity-50"
      >
        <span>Трансформировать / Заменить</span>
        <span className="font-mono">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="mt-2 space-y-2 rounded-lg border border-white/10 bg-[#090d16] p-2">
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setTab("monoliths")}
              className={`cursor-pointer rounded px-2 py-1 text-[10px] font-semibold transition-colors ${
                tab === "monoliths"
                  ? "bg-indigo-500/25 text-indigo-100"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Монолиты ({filteredMonoliths.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("nodes")}
              className={`cursor-pointer rounded px-2 py-1 text-[10px] font-semibold transition-colors ${
                tab === "nodes"
                  ? "bg-cyan-500/25 text-cyan-100"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Ноды ({filteredNodes.length})
            </button>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Фильтр..."
            className="w-full rounded border border-white/10 bg-black/40 px-2.5 py-1 text-[11px] text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none"
          />

          <div className="max-h-60 space-y-1 overflow-y-auto pr-0.5">
            {tab === "monoliths"
              ? filteredMonoliths.map((c) => (
                  <button
                    key={c.type}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      onReplaceMonolith(c.type);
                      setOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-[11px] text-slate-300 transition-colors hover:bg-indigo-500/20 hover:text-white disabled:opacity-50"
                  >
                    <span className="truncate">{c.label}</span>
                    <span className="shrink-0 font-mono text-[9px] text-slate-500">
                      {c.badge}
                    </span>
                  </button>
                ))
              : filteredNodes.map((n) => (
                  <button
                    key={n.path}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      onReplaceLibraryNode(n);
                      setOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-[11px] text-slate-300 transition-colors hover:bg-cyan-500/20 hover:text-white disabled:opacity-50"
                  >
                    <span className="truncate">{n.name}</span>
                    <span className="shrink-0 font-mono text-[9px] text-slate-500">
                      {n.category}
                    </span>
                  </button>
                ))}
          </div>
        </div>
      )}
    </div>
  );
}