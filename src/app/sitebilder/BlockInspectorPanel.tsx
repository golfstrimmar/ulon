"use client";

import React from "react";
import type { ContentBlockType } from "@/actions/ai/builders/content/contentTypes";
import type { EcommerceBlockType } from "@/actions/ai/builders/ecommerce/ecommerceTypes";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
import {
  BLOCK_DISPLAY_MODES,
  HERO_LAYOUT_OPTIONS,
  SECTION_LAYOUT_OPTIONS,
  type BlueprintBlockItem,
  type LandingBlockType,
} from "./aiSiteBuilderPresets";
import {
  CONTENT_DISPLAY_MODES,
  isNativeContentBlockType,
} from "./content/contentPresets";
import {
  CORPORATE_DISPLAY_MODES,
  isNativeCorporateBlockType,
  type CorporateBlueprintItem,
} from "./corporate/corporatePresets";
import {
  ECOMMERCE_DISPLAY_MODES,
  isNativeEcommerceBlockType,
} from "./ecommerce/ecommercePresets";
import type { SkeletonZoneRole } from "./skeletons/pageSkeletonPresets";
import { FooterBuilderControls } from "./FooterBuilderControls";
import { HeaderBuilderControls } from "./HeaderBuilderControls";
import { LayoutVariantDiagram } from "./LayoutMiniDiagrams";

interface LayoutVariantOption {
  id: SectionLayoutVariant;
  name: string;
  desc: string;
}

const ZONE_ROLE_OPTIONS: Array<{ id: SkeletonZoneRole; label: string }> = [
  { id: "top-bar", label: "Top Bar" },
  { id: "hero", label: "Hero" },
  { id: "toolbar", label: "Toolbar" },
  { id: "sidebar-left", label: "Left Sidebar" },
  { id: "main", label: "Main Column" },
  { id: "sidebar-right", label: "Right Sidebar" },
  { id: "below-fold", label: "Below Fold" },
];

function ZoneRoleSelector({
  value,
  disabled,
  onChange,
}: {
  value?: SkeletonZoneRole;
  disabled: boolean;
  onChange: (role: SkeletonZoneRole) => void;
}) {
  return (
    <div className="space-y-1.5 border-t border-white/10 pt-2.5">
      <span className="text-[11px] font-medium text-slate-300">
        Зона в скелетоне страницы
      </span>
      <div className="flex flex-wrap gap-1">
        {ZONE_ROLE_OPTIONS.map((opt) => {
          const isActive = (value ?? "main") === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(opt.id)}
              className={[
                "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors disabled:opacity-45",
                isActive
                  ? "border-cyan-400/80 bg-cyan-500/20 font-semibold text-cyan-100"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white",
              ].join(" ")}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LayoutVariantGrid({
  label,
  options,
  activeId,
  disabled,
  onSelect,
}: {
  label: string;
  options: readonly LayoutVariantOption[];
  activeId: SectionLayoutVariant;
  disabled: boolean;
  onSelect: (id: SectionLayoutVariant) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-[11px] font-medium text-slate-300">{label}</span>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {options.map((option) => {
          const isActive = activeId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              title={option.desc}
              onClick={() => onSelect(option.id)}
              className={[
                "flex cursor-pointer flex-col gap-1 rounded-lg border p-1.5 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                isActive
                  ? "border-indigo-400/80 bg-indigo-500/20 font-semibold text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
              ].join(" ")}
            >
              <LayoutVariantDiagram variant={option.id} active={isActive} />
              <span className="truncate text-[10px] leading-tight">
                {option.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface BlockInspectorPanelProps {
  block: BlueprintBlockItem | CorporateBlueprintItem;
  loading: boolean;
  onUpdateBlock: (uid: string, patch: Partial<CorporateBlueprintItem>) => void;
}

export function BlockInspectorPanel({
  block,
  loading,
  onUpdateBlock,
}: BlockInspectorPanelProps) {
  if (block.type === "header") {
    return (
      <HeaderBuilderControls
        options={block.headerOptions ?? DEFAULT_HEADER_OPTIONS}
        disabled={loading}
        onChange={(nextOptions) =>
          onUpdateBlock(block.uid, { headerOptions: nextOptions })
        }
      />
    );
  }

  if (block.type === "footer") {
    return (
      <FooterBuilderControls
        options={block.footerOptions ?? DEFAULT_FOOTER_OPTIONS}
        disabled={loading}
        onChange={(nextOptions) =>
          onUpdateBlock(block.uid, { footerOptions: nextOptions })
        }
      />
    );
  }

  if (isNativeEcommerceBlockType(block.type)) {
    const ecomType = block.type as EcommerceBlockType;
    const ecomModes = ECOMMERCE_DISPLAY_MODES[ecomType];
    const resolvedEcomMode = block.displayMode ?? "default";
    const activeEcomModeMeta = ecomModes?.find(
      (opt) => opt.id === resolvedEcomMode,
    );
    const hideEcomLayout =
      ecomType !== "ecom-hero" || Boolean(activeEcomModeMeta?.hideLayoutPicker);

    return (
      <div className="space-y-3">
        {ecomModes && ecomModes.length > 0 ? (
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Режим E-commerce секции
            </span>
            <div className="space-y-1.5">
              {ecomModes.map((modeOpt) => {
                const isActive = resolvedEcomMode === modeOpt.id;
                return (
                  <button
                    key={modeOpt.id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      onUpdateBlock(block.uid, { displayMode: modeOpt.id })
                    }
                    className={[
                      "flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                      isActive
                        ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                    ].join(" ")}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium leading-tight">
                        {modeOpt.label}
                      </div>
                      {modeOpt.desc ? (
                        <div className="mt-0.5 text-[10px] leading-snug text-slate-400">
                          {modeOpt.desc}
                        </div>
                      ) : null}
                    </div>
                    <span className="shrink-0 rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                      {modeOpt.templateHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {!hideEcomLayout && (
          <LayoutVariantGrid
            label="Композиция Hero"
            options={HERO_LAYOUT_OPTIONS}
            activeId={block.layoutVariant}
            disabled={loading}
            onSelect={(id) => onUpdateBlock(block.uid, { layoutVariant: id })}
          />
        )}

        {ecomType !== "ecom-header" &&
          ecomType !== "ecom-announcement-bar" && (
            <ZoneRoleSelector
              value={block.zoneRole}
              disabled={loading}
              onChange={(zoneRole) =>
                onUpdateBlock(block.uid, { zoneRole, zoneSlot: undefined })
              }
            />
          )}
      </div>
    );
  }

  if (block.type === "hero") {
    return (
      <div className="space-y-3">
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-slate-300">
            Режим Hero
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => onUpdateBlock(block.uid, { heroAsSlider: false })}
              className={[
                "cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                !block.heroAsSlider
                  ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
              ].join(" ")}
            >
              <div className="text-[11px] font-medium">UI Showcase + Proof</div>
              <div className="text-[10px] text-slate-400">
                Экран с мокапом, метриками и отзывами
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => onUpdateBlock(block.uid, { heroAsSlider: true })}
              className={[
                "cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                block.heroAsSlider
                  ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
              ].join(" ")}
            >
              <div className="text-[11px] font-medium">3-Slide Slider</div>
              <div className="text-[10px] text-slate-400">
                Интерактивный слайдер из 3 экранов
              </div>
            </button>
          </div>
        </div>

        <LayoutVariantGrid
          label="Композиция Hero"
          options={HERO_LAYOUT_OPTIONS}
          activeId={block.layoutVariant}
          disabled={loading}
          onSelect={(id) => onUpdateBlock(block.uid, { layoutVariant: id })}
        />

        <ZoneRoleSelector
          value={block.zoneRole}
          disabled={loading}
          onChange={(zoneRole) =>
            onUpdateBlock(block.uid, { zoneRole, zoneSlot: undefined })
          }
        />
      </div>
    );
  }

  if (isNativeContentBlockType(block.type)) {
    const contentType = block.type as ContentBlockType;
    const contentModes = CONTENT_DISPLAY_MODES[contentType];
    const resolvedContentMode = block.displayMode ?? "default";
    const activeContentModeMeta = contentModes?.find(
      (opt) => opt.id === resolvedContentMode,
    );
    const hideContentLayout = Boolean(activeContentModeMeta?.hideLayoutPicker);

    return (
      <div className="space-y-3">
        {contentModes && contentModes.length > 0 ? (
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Формат контент-секции
            </span>
            <div className="space-y-1.5">
              {contentModes.map((modeOpt) => {
                const isActive = resolvedContentMode === modeOpt.id;
                return (
                  <button
                    key={modeOpt.id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      onUpdateBlock(block.uid, { displayMode: modeOpt.id })
                    }
                    className={[
                      "flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                      isActive
                        ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                    ].join(" ")}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium leading-tight">
                        {modeOpt.label}
                      </div>
                      {modeOpt.desc ? (
                        <div className="mt-0.5 text-[10px] leading-snug text-slate-400">
                          {modeOpt.desc}
                        </div>
                      ) : null}
                    </div>
                    <span className="shrink-0 rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                      {modeOpt.templateHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {hideContentLayout ? (
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[11px] text-slate-400">
            Раскладка этого блока задаётся выбранным контент-шаблоном
            {activeContentModeMeta?.templateHint
              ? ` (${activeContentModeMeta.templateHint})`
              : ""}
            .
          </div>
        ) : (
          <LayoutVariantGrid
            label="Композиция портала"
            options={
              contentType === "docs-hero"
                ? HERO_LAYOUT_OPTIONS
                : SECTION_LAYOUT_OPTIONS
            }
            activeId={block.layoutVariant}
            disabled={loading}
            onSelect={(id) => onUpdateBlock(block.uid, { layoutVariant: id })}
          />
        )}

        <ZoneRoleSelector
          value={block.zoneRole}
          disabled={loading}
          onChange={(zoneRole) =>
            onUpdateBlock(block.uid, { zoneRole, zoneSlot: undefined })
          }
        />
      </div>
    );
  }

  if (isNativeCorporateBlockType(block.type)) {
    const corpType = block.type;
    const corpModes = CORPORATE_DISPLAY_MODES[corpType];
    const resolvedCorpMode = block.displayMode ?? "default";
    const activeCorpModeMeta = corpModes?.find(
      (opt) => opt.id === resolvedCorpMode,
    );
    const hideCorpLayout = Boolean(activeCorpModeMeta?.hideLayoutPicker);

    return (
      <div className="space-y-3">
        {corpModes && corpModes.length > 0 ? (
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Вариант отображения
            </span>
            <div className="space-y-1.5">
              {corpModes.map((modeOpt) => {
                const isActive = resolvedCorpMode === modeOpt.id;
                return (
                  <button
                    key={modeOpt.id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      onUpdateBlock(block.uid, { displayMode: modeOpt.id })
                    }
                    className={[
                      "flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                      isActive
                        ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                    ].join(" ")}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium leading-tight">
                        {modeOpt.label}
                      </div>
                      {modeOpt.desc ? (
                        <div className="mt-0.5 text-[10px] leading-snug text-slate-400">
                          {modeOpt.desc}
                        </div>
                      ) : null}
                    </div>
                    <span className="shrink-0 rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                      {modeOpt.templateHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {hideCorpLayout ? (
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[11px] text-slate-400">
            Раскладка этого блока задаётся выбранным корпоративным шаблоном
            {activeCorpModeMeta?.templateHint
              ? ` (${activeCorpModeMeta.templateHint})`
              : ""}
            .
          </div>
        ) : (
          <LayoutVariantGrid
            label="Композиция секции"
            options={
              corpType === "corp-hero"
                ? HERO_LAYOUT_OPTIONS
                : SECTION_LAYOUT_OPTIONS
            }
            activeId={block.layoutVariant}
            disabled={loading}
            onSelect={(id) => onUpdateBlock(block.uid, { layoutVariant: id })}
          />
        )}

        <ZoneRoleSelector
          value={block.zoneRole}
          disabled={loading}
          onChange={(zoneRole) =>
            onUpdateBlock(block.uid, { zoneRole, zoneSlot: undefined })
          }
        />
      </div>
    );
  }

  const displayModes = BLOCK_DISPLAY_MODES[block.type as LandingBlockType];
  const resolvedMode = block.displayMode ?? "default";
  const activeModeMeta = displayModes?.find((opt) => opt.id === resolvedMode);
  const hideLayoutPicker = Boolean(activeModeMeta?.hideLayoutPicker);

  return (
    <div className="space-y-3">
      {displayModes && displayModes.length > 0 ? (
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-slate-300">
            Режим отображения
          </span>
          <div className="space-y-1.5">
            {displayModes.map((mode) => {
              const isActive = resolvedMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    onUpdateBlock(block.uid, { displayMode: mode.id })
                  }
                  className={[
                    "flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                    isActive
                      ? "border-indigo-400/80 bg-indigo-500/20 text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white",
                  ].join(" ")}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium leading-tight">
                      {mode.label}
                    </div>
                    {mode.desc ? (
                      <div className="mt-0.5 text-[10px] leading-snug text-slate-400">
                        {mode.desc}
                      </div>
                    ) : null}
                  </div>
                  {mode.templateHint ? (
                    <span className="shrink-0 rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                      {mode.templateHint}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {hideLayoutPicker ? (
        <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[11px] text-slate-400">
          Раскладка этого блока задаётся выбранным шаблоном
          {activeModeMeta?.templateHint
            ? ` (${activeModeMeta.templateHint})`
            : ""}
          .
        </div>
      ) : (
        <LayoutVariantGrid
          label="Сетка и раскладка секции"
          options={SECTION_LAYOUT_OPTIONS}
          activeId={block.layoutVariant}
          disabled={loading}
          onSelect={(id) => onUpdateBlock(block.uid, { layoutVariant: id })}
        />
      )}

      <ZoneRoleSelector
        value={block.zoneRole}
        disabled={loading}
        onChange={(zoneRole) =>
          onUpdateBlock(block.uid, { zoneRole, zoneSlot: undefined })
        }
      />
    </div>
  );
}