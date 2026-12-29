"use client";

import React, { useMemo, useState } from "react";
import type { ContentBlockType } from "@/actions/ai/builders/content/contentTypes";
import type { EcommerceBlockType } from "@/actions/ai/builders/ecommerce/ecommerceTypes";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Layers,
  MessageSquareText,
  Trash2,
  X,
} from "./builderIcons";
import {
  BLOCK_DISPLAY_MODES,
  HERO_LAYOUT_OPTIONS,
  LANDING_BLOCK_CATALOG,
  SECTION_LAYOUT_OPTIONS,
  type LandingBlockType,
} from "./aiSiteBuilderPresets";
import {
  CONTENT_BLOCK_CATALOG,
  CONTENT_DISPLAY_MODES,
  isNativeContentBlockType,
} from "./content/contentPresets";
import {
  CORPORATE_BLOCK_CATALOG,
  CORPORATE_DISPLAY_MODES,
  isNativeCorporateBlockType,
  type CorporateBlueprintItem,
  type WorkspaceBlockType,
} from "./corporate/corporatePresets";
import { CorporateWireframePreview } from "./corporate/CorporateWireframePreview";
import {
  ECOMMERCE_BLOCK_CATALOG,
  ECOMMERCE_DISPLAY_MODES,
  isNativeEcommerceBlockType,
} from "./ecommerce/ecommercePresets";

export interface LandingBlueprintMapProps {
  blueprint: CorporateBlueprintItem[];
  selectedBlockUid: string | null;
  disabled?: boolean;
  onSelectBlock: (uid: string) => void;
  onMoveBlock: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock: (uid: string) => void;
  onInsertPaletteBlock: (
    type: WorkspaceBlockType,
    targetIndex: number,
  ) => void;
  onReorderBlock: (sourceUid: string, targetIndex: number) => void;
  onClearBlueprint: () => void;
}

const MAP_BLOCK_MIME = "application/x-ulon-map-block";
const PALETTE_BLOCK_MIME = "application/x-ulon-palette-block";

type DropPosition = "before" | "after";

interface HoverTarget {
  uid: string;
  position: DropPosition;
}

function getLayoutLabel(
  list: ReadonlyArray<{ id: string; name: string }>,
  value?: string,
): string | null {
  if (!value) return null;
  return list.find((opt) => opt.id === value)?.name ?? null;
}

function getBlockMetaLabel(item: CorporateBlueprintItem): string {
  if (item.type === "library-node") {
    return (
      item.libraryNodeCategory ??
      item.libraryNodePath ??
      "Нода библиотеки"
    );
  }

  if (item.type === "header") {
    const mode = item.headerOptions?.layoutMode;
    const parts: string[] = [mode === "two-row" ? "2 ряда (Topbar)" : "1 ряд"];
    if (
      item.headerOptions?.searchType &&
      item.headerOptions.searchType !== "none"
    ) {
      parts.push("поиск");
    }
    if (item.headerOptions?.includeLanguageSwitcher) {
      parts.push("языки");
    }
    return parts.join(" · ");
  }

  if (item.type === "footer") {
    const parts: string[] = [];
    const cols = item.footerOptions?.menuColumnsCount;
    if (cols) parts.push(`${cols} кол.`);
    if (
      item.footerOptions?.newsletterMode &&
      item.footerOptions.newsletterMode !== "none"
    ) {
      parts.push("подписка");
    }
    if (item.footerOptions?.includeLanguageSwitcher) {
      parts.push("языки");
    }
    return parts.length > 0 ? parts.join(" · ") : "Подвал сайта";
  }

  if (isNativeEcommerceBlockType(item.type)) {
    const ecomModes = ECOMMERCE_DISPLAY_MODES[item.type as EcommerceBlockType];
    const modeOpt = ecomModes?.find((opt) => opt.id === item.displayMode);
    const parts: string[] = [];
    if (modeOpt) parts.push(modeOpt.label);
    if (item.type === "ecom-hero" && !modeOpt?.hideLayoutPicker) {
      const layoutLabel = getLayoutLabel(
        HERO_LAYOUT_OPTIONS,
        item.layoutVariant,
      );
      if (layoutLabel) parts.push(layoutLabel);
    }
    return parts.length > 0 ? parts.join(" · ") : "E-commerce блок";
  }

  if (item.type === "hero") {
    const heroParts = [
      item.heroAsSlider ? "Слайдер (3 слайда)" : "Стандарт + метрики",
    ];
    const layoutLabel = getLayoutLabel(HERO_LAYOUT_OPTIONS, item.layoutVariant);
    if (layoutLabel) heroParts.push(layoutLabel);
    return heroParts.join(" · ");
  }

  if (isNativeContentBlockType(item.type)) {
    const contentModes = CONTENT_DISPLAY_MODES[item.type as ContentBlockType];
    const modeOpt = contentModes?.find((opt) => opt.id === item.displayMode);
    const parts: string[] = [];
    if (modeOpt) {
      parts.push(modeOpt.label);
    }
    if (!modeOpt?.hideLayoutPicker) {
      const layoutList =
        item.type === "docs-hero"
          ? HERO_LAYOUT_OPTIONS
          : SECTION_LAYOUT_OPTIONS;
      const layoutLabel = getLayoutLabel(layoutList, item.layoutVariant);
      if (layoutLabel) parts.push(layoutLabel);
    }
    return parts.length > 0 ? parts.join(" · ") : "Контент-секция";
  }

  if (isNativeCorporateBlockType(item.type)) {
    const corpModes = CORPORATE_DISPLAY_MODES[item.type];
    const modeOpt = corpModes?.find((opt) => opt.id === item.displayMode);
    const parts: string[] = [];
    if (modeOpt) {
      parts.push(modeOpt.label);
    }
    if (!modeOpt?.hideLayoutPicker) {
      const layoutList =
        item.type === "corp-hero"
          ? HERO_LAYOUT_OPTIONS
          : SECTION_LAYOUT_OPTIONS;
      const layoutLabel = getLayoutLabel(layoutList, item.layoutVariant);
      if (layoutLabel) parts.push(layoutLabel);
    }
    return parts.length > 0 ? parts.join(" · ") : "Корпоративная секция";
  }

  const modeOptions = BLOCK_DISPLAY_MODES[item.type as LandingBlockType];
  const resolvedMode = item.displayMode ?? "default";
  const modeOption = modeOptions?.find((opt) => opt.id === resolvedMode);

  const parts: string[] = [];
  if (modeOption) {
    parts.push(modeOption.label);
  }

  if (!modeOption?.hideLayoutPicker) {
    const layoutLabel = getLayoutLabel(
      SECTION_LAYOUT_OPTIONS,
      item.layoutVariant,
    );
    if (layoutLabel) {
      parts.push(layoutLabel);
    }
  }

  return parts.length > 0 ? parts.join(" · ") : "Стандартная секция";
}

function readDragPayload(dataTransfer: DataTransfer): {
  kind: "palette" | "map" | null;
  value: string | null;
} {
  const paletteMime = dataTransfer.getData(PALETTE_BLOCK_MIME);
  if (paletteMime) {
    return { kind: "palette", value: paletteMime };
  }

  const mapMime = dataTransfer.getData(MAP_BLOCK_MIME);
  if (mapMime) {
    return { kind: "map", value: mapMime };
  }

  const plain = dataTransfer.getData("text/plain");
  if (plain.startsWith("palette:")) {
    return { kind: "palette", value: plain.slice("palette:".length) };
  }
  if (plain.startsWith("map:")) {
    return { kind: "map", value: plain.slice("map:".length) };
  }

  return { kind: null, value: null };
}

function canAcceptDrop(dataTransfer: DataTransfer): boolean {
  const types = Array.from(dataTransfer.types);
  return (
    types.includes(PALETTE_BLOCK_MIME) ||
    types.includes(MAP_BLOCK_MIME) ||
    types.includes("text/plain")
  );
}

export function LandingBlueprintMap({
  blueprint,
  selectedBlockUid,
  disabled = false,
  onSelectBlock,
  onMoveBlock,
  onRemoveBlock,
  onInsertPaletteBlock,
  onReorderBlock,
  onClearBlueprint,
}: LandingBlueprintMapProps) {
  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [isEndZoneActive, setIsEndZoneActive] = useState(false);

  const catalogMap = useMemo(() => {
    const map = new Map<string, { label: string }>();
    for (const entry of LANDING_BLOCK_CATALOG) {
      map.set(entry.type, entry);
    }
    for (const entry of CORPORATE_BLOCK_CATALOG) {
      map.set(entry.type, entry);
    }
    for (const entry of CONTENT_BLOCK_CATALOG) {
      map.set(entry.type, entry);
    }
    for (const entry of ECOMMERCE_BLOCK_CATALOG) {
      map.set(entry.type, entry);
    }
    return map;
  }, []);

  const resetDragState = () => {
    setDraggingUid(null);
    setHoverTarget(null);
    setIsEndZoneActive(false);
  };

  const handleItemDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    uid: string,
  ) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    setDraggingUid(uid);
    event.dataTransfer.setData(MAP_BLOCK_MIME, uid);
    event.dataTransfer.setData("text/plain", `map:${uid}`);
    event.dataTransfer.effectAllowed = "move";
  };

  const handleItemDragOver = (
    event: React.DragEvent<HTMLDivElement>,
    uid: string,
  ) => {
    if (disabled || !canAcceptDrop(event.dataTransfer)) return;
    event.preventDefault();
    event.stopPropagation();

    const rect = event.currentTarget.getBoundingClientRect();
    const offsetY = event.clientY - rect.top;
    const position: DropPosition =
      offsetY < rect.height / 2 ? "before" : "after";

    event.dataTransfer.dropEffect = draggingUid ? "move" : "copy";
    setIsEndZoneActive(false);
    setHoverTarget((prev) =>
      prev && prev.uid === uid && prev.position === position
        ? prev
        : { uid, position },
    );
  };

  const handleItemDrop = (
    event: React.DragEvent<HTMLDivElement>,
    targetUid: string,
    index: number,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) {
      resetDragState();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const offsetY = event.clientY - rect.top;
    const position: DropPosition =
      offsetY < rect.height / 2 ? "before" : "after";
    const insertIndex = position === "before" ? index : index + 1;

    const payload = readDragPayload(event.dataTransfer);
    if (payload.kind === "palette" && payload.value) {
      if (catalogMap.has(payload.value)) {
        onInsertPaletteBlock(
          payload.value as WorkspaceBlockType,
          insertIndex,
        );
      }
    } else if (payload.kind === "map" && payload.value) {
      if (payload.value !== targetUid) {
        onReorderBlock(payload.value, insertIndex);
      }
    } else if (draggingUid && draggingUid !== targetUid) {
      onReorderBlock(draggingUid, insertIndex);
    }

    resetDragState();
  };

  const handleEndZoneDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled || !canAcceptDrop(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = draggingUid ? "move" : "copy";
    setHoverTarget(null);
    setIsEndZoneActive(true);
  };

  const handleEndZoneDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) {
      resetDragState();
      return;
    }

    const payload = readDragPayload(event.dataTransfer);
    if (payload.kind === "palette" && payload.value) {
      if (catalogMap.has(payload.value)) {
        onInsertPaletteBlock(
          payload.value as WorkspaceBlockType,
          blueprint.length,
        );
      }
    } else if (payload.kind === "map" && payload.value) {
      onReorderBlock(payload.value, blueprint.length);
    } else if (draggingUid) {
      onReorderBlock(draggingUid, blueprint.length);
    }

    resetDragState();
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-300" />
          <h3 className="text-sm font-semibold text-white">
            Общая карта страницы
          </h3>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            {blueprint.length}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled || blueprint.length === 0}
          onClick={onClearBlueprint}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 disabled:pointer-events-none disabled:opacity-40"
        >
          <Trash2 className="h-3 w-3" />
          Очистить
        </button>
      </div>

      <div
        onDragOver={handleEndZoneDragOver}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setHoverTarget(null);
            setIsEndZoneActive(false);
          }
        }}
        onDrop={handleEndZoneDrop}
        className={[
          "space-y-1.5 rounded-xl border p-2 transition-colors",
          isEndZoneActive
            ? "border-indigo-400/70 bg-indigo-500/[0.07]"
            : "border-white/10 bg-[#090d16]/80",
        ].join(" ")}
      >
        {blueprint.length === 0 ? (
          <div className="flex h-[140px] flex-col items-center justify-center rounded-lg border border-dashed border-white/15 px-4 text-center">
            <p className="text-xs font-medium text-slate-300">
              Карта страницы пуста
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Переключайтесь между разделами палитры и добавляйте секции кликом,
              чекбоксом или перетаскиванием
            </p>
          </div>
        ) : (
          blueprint.map((item, index) => {
            const meta = catalogMap.get(item.type);
            const isSelected = item.uid === selectedBlockUid;
            const isDragging = item.uid === draggingUid;
            const showDropBefore =
              hoverTarget?.uid === item.uid &&
              hoverTarget.position === "before";
            const showDropAfter =
              hoverTarget?.uid === item.uid && hoverTarget.position === "after";
            const hasNote = Boolean(item.customNote?.trim());
            const metaLabel = getBlockMetaLabel(item);
            const isLibraryNode = item.type === "library-node";
            const isEcomBlock = isNativeEcommerceBlockType(item.type);
            const isContentBlock = isNativeContentBlockType(item.type);
            const isCorpContent =
              isNativeCorporateBlockType(item.type) &&
              item.type !== "header" &&
              item.type !== "footer";
            const isLandingContent =
              !isLibraryNode &&
              !isEcomBlock &&
              !isContentBlock &&
              !isNativeCorporateBlockType(item.type);

            const displayTitle = isLibraryNode
              ? item.libraryNodeName ?? "Нода"
              : meta?.label ?? item.type;

            const showZoneBadge =
              item.zoneRole === "sidebar-left" ||
              item.zoneRole === "sidebar-right" ||
              item.zoneRole === "toolbar" ||
              item.zoneRole === "top-bar" ||
              item.zoneRole === "below-fold";

            return (
              <div
                key={item.uid}
                draggable={!disabled}
                onDragStart={(e) => handleItemDragStart(e, item.uid)}
                onDragEnd={resetDragState}
                onDragOver={(e) => handleItemDragOver(e, item.uid)}
                onDrop={(e) => handleItemDrop(e, item.uid, index)}
                onClick={() => {
                  if (!disabled) onSelectBlock(item.uid);
                }}
                role="button"
                tabIndex={disabled ? -1 : 0}
                onKeyDown={(e) => {
                  if (disabled) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectBlock(item.uid);
                  }
                }}
                className={[
                  "group relative flex items-center gap-2 rounded-lg border p-1.5 transition-all select-none",
                  disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                  isDragging ? "opacity-40" : "",
                  isSelected
                    ? "border-indigo-400/80 bg-indigo-500/15 ring-1 ring-indigo-400/35"
                    : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]",
                ].join(" ")}
              >
                {showDropBefore ? (
                  <span className="pointer-events-none absolute -top-1 left-2 right-2 h-0.5 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.9)]" />
                ) : null}
                {showDropAfter ? (
                  <span className="pointer-events-none absolute -bottom-1 left-2 right-2 h-0.5 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.9)]" />
                ) : null}

                <div className="flex shrink-0 items-center gap-1 pl-0.5">
                  <GripVertical className="h-3.5 w-3.5 text-slate-500 transition-colors group-hover:text-slate-300" />
                  <span className="w-4 text-center text-[10px] font-medium text-slate-500">
                    {index + 1}
                  </span>
                </div>

                <div className="w-[116px] shrink-0 overflow-hidden rounded border border-white/10 bg-[#05080f] p-0.5">
                  <CorporateWireframePreview
                    type={item.type}
                    displayMode={item.displayMode}
                    layoutVariant={item.layoutVariant}
                    heroAsSlider={item.heroAsSlider}
                    headerOptions={item.headerOptions}
                    footerOptions={item.footerOptions}
                    compact
                    active={isSelected}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="truncate text-[12px] font-medium text-white">
                      {displayTitle}
                    </span>
                    {isLibraryNode ? (
                      <span className="shrink-0 rounded border border-cyan-400/35 bg-cyan-500/15 px-1 py-0.5 text-[9px] font-medium leading-none text-cyan-200">
                        Node
                      </span>
                    ) : isEcomBlock ? (
                      <span className="shrink-0 rounded border border-indigo-400/35 bg-indigo-500/15 px-1 py-0.5 text-[9px] font-medium leading-none text-indigo-200">
                        Ecom
                      </span>
                    ) : isContentBlock ? (
                      <span className="shrink-0 rounded border border-emerald-400/35 bg-emerald-500/15 px-1 py-0.5 text-[9px] font-medium leading-none text-emerald-200">
                        Docs
                      </span>
                    ) : isCorpContent ? (
                      <span className="shrink-0 rounded border border-violet-400/35 bg-violet-500/15 px-1 py-0.5 text-[9px] font-medium leading-none text-violet-200">
                        Corp
                      </span>
                    ) : isLandingContent ? (
                      <span className="shrink-0 rounded border border-cyan-400/30 bg-cyan-500/15 px-1 py-0.5 text-[9px] font-medium leading-none text-cyan-200">
                        Landing
                      </span>
                    ) : null}
                    {showZoneBadge && (
                      <span className="shrink-0 rounded border border-white/10 bg-black/40 px-1 py-0.5 font-mono text-[8.5px] leading-none text-slate-300">
                        {item.zoneRole}
                      </span>
                    )}
                    {hasNote ? (
                      <span
                        title={`Заметка: ${item.customNote}`}
                        className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-400/30 bg-amber-500/15 px-1 py-0.5 text-[9px] font-medium leading-none text-amber-200"
                      >
                        <MessageSquareText className="h-2.5 w-2.5" />
                        note
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-400">
                    {metaLabel}
                  </div>
                </div>

                <div
                  className="flex shrink-0 items-center gap-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={disabled || index === 0}
                    onClick={() => onMoveBlock(item.uid, "up")}
                    title="Переместить выше"
                    aria-label="Переместить выше"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-transparent text-slate-400 transition-colors hover:border-white/10 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-25"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || index === blueprint.length - 1}
                    onClick={() => onMoveBlock(item.uid, "down")}
                    title="Переместить ниже"
                    aria-label="Переместить ниже"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-transparent text-slate-400 transition-colors hover:border-white/10 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-25"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRemoveBlock(item.uid)}
                    title="Удалить блок из карты"
                    aria-label="Удалить блок из карты"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-transparent text-slate-400 transition-colors hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-200 disabled:pointer-events-none disabled:opacity-25"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}

        {blueprint.length > 0 ? (
          <div
            onDragOver={handleEndZoneDragOver}
            onDrop={handleEndZoneDrop}
            className={[
              "rounded-lg border border-dashed py-1.5 text-center text-[10px] transition-colors",
              isEndZoneActive
                ? "border-indigo-400/80 bg-indigo-500/15 text-indigo-200"
                : "border-white/10 text-slate-500",
            ].join(" ")}
          >
            {isEndZoneActive
              ? "Отпустите, чтобы добавить в конец страницы"
              : "Перетащите блок сюда, чтобы поставить в конец страницы"}
          </div>
        ) : null}
      </div>
    </div>
  );
}