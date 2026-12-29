"use client";

import React from "react";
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
import type { ActiveSkeletonConfig } from "../../skeletons/pageSkeletonPresets";
import { ZONE_LABELS } from "../zoneModel";

function getBlockLabel(type: WorkspaceBlockType): string {
  return (
    ECOMMERCE_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    CORPORATE_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    CONTENT_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    LANDING_BLOCK_CATALOG.find((b) => b.type === type)?.label ??
    type
  );
}

interface Phase4RefineProps {
  skeletonId: string;
  blueprint: CorporateBlueprintItem[];
  selectedUid: string | null;
  skeletonConfig: ActiveSkeletonConfig;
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
  onBack: () => void;
  onNext: () => void;
}

export function Phase4Refine({
  blueprint,
  selectedUid,
  skeletonConfig,
  theme,
  density,
  loading,
  onSelect,
  onMoveBlock,
  onRemoveBlock,
  onUpdateBlock,
  onBack,
  onNext,
}: Phase4RefineProps) {
  const selectedBlock = blueprint.find((b) => b.uid === selectedUid) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-semibold text-white">
          Доводка вида секций
        </h2>
        <p className="text-[12px] text-slate-400">
          Кликните секцию на странице слева — справа откроются варианты её
          отображения.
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
              loading={loading}
              onUpdateBlock={onUpdateBlock}
              onMoveBlock={onMoveBlock}
              onRemoveBlock={onRemoveBlock}
            />
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 text-center text-[12px] text-slate-400">
              Кликните секцию на странице слева, чтобы настроить её вид.
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
        >
          ← Назад
        </button>
        <button
          type="button"
          onClick={onNext}
          className="cursor-pointer rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition-colors hover:bg-indigo-400"
        >
          Далее →
        </button>
      </div>
    </div>
  );
}

function SectionSettingsPanel({
  block,
  blueprint,
  loading,
  onUpdateBlock,
  onMoveBlock,
  onRemoveBlock,
}: {
  block: CorporateBlueprintItem;
  blueprint: CorporateBlueprintItem[];
  loading: boolean;
  onUpdateBlock: (
    uid: string,
    patch: Partial<CorporateBlueprintItem>,
  ) => void;
  onMoveBlock: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const label = getBlockLabel(block.type);
  const zoneLabel = block.zoneRole ? ZONE_LABELS[block.zoneRole] : null;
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
          {zoneLabel ? `Зона: ${zoneLabel} · ` : ""}#{index + 1} из{" "}
          {blueprint.length}
        </span>
      </div>

      <BlockInspectorPanel
        block={block}
        loading={loading}
        onUpdateBlock={onUpdateBlock}
      />

      <div className="space-y-1.5 border-t border-white/10 pt-3">
        <label
          htmlFor="phase4-block-custom-note"
          className="block text-[11px] font-medium text-slate-300"
        >
          Заметка для блока (опционально)
        </label>
        <input
          id="phase4-block-custom-note"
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