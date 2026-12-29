"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  LANDING_BLOCK_CATALOG,
  type BlueprintBlockItem,
} from "./aiSiteBuilderPresets";
import {
  getSummaryBadges,
  type PreviewDevice,
  type SectionPreviewRenderProps,
} from "./preview/previewPrimitives";
import {
  DeviceToggle,
  PreviewZoomModal,
  ScaledStageFrame,
} from "./preview/PreviewStageChrome";
import { ChromeSectionsPreview } from "./preview/ChromeSectionsPreview";
import { MarketingSectionsPreview } from "./preview/MarketingSectionsPreview";
import { InteractiveSectionsPreview } from "./preview/InteractiveSectionsPreview";
import { SocialProofSectionsPreview } from "./preview/SocialProofSectionsPreview";

export interface SectionLivePreviewProps {
  block: BlueprintBlockItem;
  theme: ThemeMapping;
  density?: VisualDensity;
}

export interface FullPageLivePreviewProps {
  blueprint: BlueprintBlockItem[];
  selectedBlockUid: string | null;
  theme: ThemeMapping;
  density?: VisualDensity;
  onSelectBlock: (uid: string) => void;
  onMoveBlock?: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock?: (uid: string) => void;
}

const CHROME_TYPES = new Set(["header", "hero", "logos", "footer"]);
const MARKETING_TYPES = new Set([
  "stats",
  "ratings",
  "story",
  "features",
  "integrations",
  "services",
  "steps",
  "roadmap",
]);
const INTERACTIVE_TYPES = new Set([
  "tabs",
  "cases",
  "video",
  "blog",
  "pricing",
  "calculator",
  "comparison",
  "table-kpi-dashboard",
  "table-data-grid",
  "table-finance-ledger",
  "table-pricing-matrix",
  "table-schedule-sla",
]);

function renderSectionComponent(fullProps: SectionPreviewRenderProps) {
  const { type } = fullProps.block;
  if (CHROME_TYPES.has(type)) {
    return <ChromeSectionsPreview {...fullProps} />;
  }
  if (MARKETING_TYPES.has(type)) {
    return <MarketingSectionsPreview {...fullProps} />;
  }
  if (INTERACTIVE_TYPES.has(type)) {
    return <InteractiveSectionsPreview {...fullProps} />;
  }
  return <SocialProofSectionsPreview {...fullProps} />;
}

export function SectionMarkupPreview(
  props: Omit<SectionPreviewRenderProps, "pillBox" | "inputBox">,
) {
  const { theme } = props;
  const pillBox: React.CSSProperties = {
    backgroundColor: theme.colors.surfaceAlt,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: theme.shape.radiusBtn,
  };
  const inputBox: React.CSSProperties = {
    backgroundColor: theme.colors.bg,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: theme.shape.radiusBtn,
    color: theme.colors.textMuted,
  };
  const fullProps: SectionPreviewRenderProps = { ...props, pillBox, inputBox };
  const density = props.density ?? "rich";

  const content = renderSectionComponent(fullProps);

  if (props.block.type === "header" || props.block.type === "footer") {
    return content;
  }

  const lineColor = `color-mix(in srgb, ${theme.colors.border} 22%, transparent)`;
  const diagStops = `${lineColor} 0, transparent 0.65px, transparent calc(50% - 0.65px), ${lineColor} 50%, transparent calc(50% + 0.65px), transparent calc(100% - 0.65px), ${lineColor} 100%`;

  return (
    <div
      className="relative overflow-hidden"
      style={{
        paddingTop:
          density === "maximal" ? "14px" : density === "clean" ? "0px" : "4px",
        paddingBottom:
          density === "maximal" ? "14px" : density === "clean" ? "0px" : "4px",
        background:
          density === "maximal"
            ? `radial-gradient(540px circle at 84% 12%, color-mix(in srgb, ${theme.colors.primary} 24%, transparent), transparent 68%), radial-gradient(460px circle at 12% 86%, color-mix(in srgb, ${theme.colors.accent} 20%, transparent), transparent 68%), radial-gradient(340px circle at 50% 45%, color-mix(in srgb, ${theme.colors.primary} 10%, transparent), transparent 72%)`
            : density === "rich"
              ? `radial-gradient(420px circle at 85% 15%, color-mix(in srgb, ${theme.colors.primary} 11%, transparent), transparent 70%), radial-gradient(360px circle at 10% 85%, color-mix(in srgb, ${theme.colors.accent} 8%, transparent), transparent 70%)`
              : "none",
      }}
    >
      {density === "maximal" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(45deg, ${diagStops}), linear-gradient(-45deg, ${diagStops})`,
            backgroundSize: "36px 36px",
          }}
        />
      )}
      <div className="relative z-[1]">{content}</div>
    </div>
  );
}

export function SectionLivePreview({
  block,
  theme,
  density = "rich",
}: SectionLivePreviewProps) {
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [isZoomed, setIsZoomed] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    setActiveSlide(0);
    setActiveTab(0);
    setOpenFaq(0);
  }, [block.uid]);

  const catalogMeta = useMemo(
    () => LANDING_BLOCK_CATALOG.find((item) => item.type === block.type),
    [block.type],
  );
  const badges = useMemo(() => getSummaryBadges(block), [block]);

  const stage = (
    <ScaledStageFrame device={device} theme={theme} watchKey={block}>
      <SectionMarkupPreview
        key={block.uid}
        block={block}
        theme={theme}
        density={density}
        isMobile={device === "mobile"}
        activeSlide={activeSlide}
        setActiveSlide={setActiveSlide}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        openFaq={openFaq}
        setOpenFaq={setOpenFaq}
        interactive
      />
    </ScaledStageFrame>
  );

  return (
    <div className="rounded-xl border border-indigo-400/30 bg-[#070a12] overflow-hidden shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5 flex-wrap">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-[11px] font-semibold text-white truncate">
            {catalogMeta?.label ?? block.type}
          </span>
          {badges.slice(0, 3).map((b) => (
            <span
              key={b}
              className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-mono text-indigo-200"
            >
              {b}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <DeviceToggle device={device} onChange={setDevice} compact />
          <button
            type="button"
            onClick={() => setIsZoomed(true)}
            className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-200 hover:border-indigo-400/60 hover:bg-indigo-500/20 cursor-pointer"
          >
            🔍 Крупно
          </button>
        </div>
      </div>

      <div className="p-2 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12),transparent_65%)] flex justify-center">
        <div
          className={`overflow-hidden rounded-lg border border-white/15 shadow-lg ${
            device === "mobile" ? "w-[190px]" : "w-full max-w-[1040px]"
          }`}
        >
          {stage}
        </div>
      </div>

      <PreviewZoomModal
        open={isZoomed}
        onClose={() => setIsZoomed(false)}
        title={`${catalogMeta?.label ?? block.type} — Live Preview`}
        themeName={theme.name}
        device={device}
        onDeviceChange={setDevice}
        maxWidthClass="max-w-[1080px]"
      >
        {stage}
      </PreviewZoomModal>
    </div>
  );
}

export function FullPageLivePreview({
  blueprint,
  selectedBlockUid,
  theme,
  density = "rich",
  onSelectBlock,
  onMoveBlock,
  onRemoveBlock,
}: FullPageLivePreviewProps) {
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [isZoomed, setIsZoomed] = useState(false);
  const [slidesByUid, setSlidesByUid] = useState<Record<string, number>>({});
  const [tabsByUid, setTabsByUid] = useState<Record<string, number>>({});
  const [faqsByUid, setFaqsByUid] = useState<Record<string, number>>({});

  const catalogMap = useMemo(() => {
    const map = new Map<string, (typeof LANDING_BLOCK_CATALOG)[number]>();
    for (const item of LANDING_BLOCK_CATALOG) map.set(item.type, item);
    return map;
  }, []);

  const makeSetter =
    (
      uid: string,
      setMap: React.Dispatch<React.SetStateAction<Record<string, number>>>,
    ): React.Dispatch<React.SetStateAction<number>> =>
    (action) => {
      setMap((prev) => {
        const cur = prev[uid] ?? 0;
        const next = typeof action === "function" ? action(cur) : action;
        return { ...prev, [uid]: next };
      });
    };

  const fullPageStage = (
    <ScaledStageFrame
      device={device}
      theme={theme}
      initialOuterWidth={device === "mobile" ? 320 : 1040}
      initialInnerHeight={400}
      minScale={0.2}
      minHeight={120}
      watchKey={blueprint}
    >
      {blueprint.map((block, index) => {
        const isSelected = block.uid === selectedBlockUid;
        const meta = catalogMap.get(block.type);
        return (
          <div
            key={block.uid}
            onClick={() => onSelectBlock(block.uid)}
            className={`group relative cursor-pointer transition-shadow ${
              isSelected
                ? "ring-2 ring-inset ring-indigo-500 z-10"
                : "hover:ring-1 hover:ring-inset hover:ring-indigo-400/70"
            }`}
          >
            <SectionMarkupPreview
              block={block}
              theme={theme}
              density={density}
              isMobile={device === "mobile"}
              activeSlide={slidesByUid[block.uid] ?? 0}
              setActiveSlide={makeSetter(block.uid, setSlidesByUid)}
              activeTab={tabsByUid[block.uid] ?? 0}
              setActiveTab={makeSetter(block.uid, setTabsByUid)}
              openFaq={faqsByUid[block.uid] ?? 0}
              setOpenFaq={makeSetter(block.uid, setFaqsByUid)}
              interactive
            />

            <div
              className={`pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between transition-opacity ${
                isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            >
              <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm shadow">
                <span className="font-mono text-indigo-300">#{index + 1}</span>
                <span>{meta?.label ?? block.type}</span>
              </span>

              {(onMoveBlock || onRemoveBlock) && (
                <div
                  className="pointer-events-auto flex items-center gap-1 rounded-md border border-white/15 bg-black/80 p-0.5 text-[11px] backdrop-blur-sm shadow"
                  onClick={(e) => e.stopPropagation()}
                >
                  {onMoveBlock && (
                    <>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => onMoveBlock(block.uid, "up")}
                        title="Переместить выше"
                        className="h-5 w-5 rounded text-slate-200 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={index === blueprint.length - 1}
                        onClick={() => onMoveBlock(block.uid, "down")}
                        title="Переместить ниже"
                        className="h-5 w-5 rounded text-slate-200 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                      >
                        ↓
                      </button>
                    </>
                  )}
                  {onRemoveBlock && (
                    <button
                      type="button"
                      onClick={() => onRemoveBlock(block.uid)}
                      title="Удалить секцию"
                      className="h-5 w-5 rounded text-slate-200 hover:bg-rose-500/40 hover:text-rose-200 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </ScaledStageFrame>
  );

  return (
    <section className="rounded-xl border border-indigo-400/25 bg-[#070a12] overflow-hidden shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
          <h3 className="text-xs font-semibold text-white">
            Сквозной предпросмотр всей страницы
          </h3>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            Секций: {blueprint.length}
          </span>
          <span className="rounded border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[10px] text-indigo-200">
            Тема: {theme.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <DeviceToggle device={device} onChange={setDevice} />
          <button
            type="button"
            disabled={blueprint.length === 0}
            onClick={() => setIsZoomed(true)}
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-indigo-400/60 hover:bg-indigo-500/20 disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            🔍 На весь экран
          </button>
        </div>
      </div>

      <div className="p-3 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12),transparent_65%)] flex justify-center">
        {blueprint.length === 0 ? (
          <div className="flex h-[150px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-4 text-center">
            <p className="text-xs font-medium text-slate-300">
              Пока нет выбранных секций
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Выберите блоки в палитре выше — здесь сразу построится сквозная
              визуализация всей страницы
            </p>
          </div>
        ) : (
          <div
            className={`overflow-hidden rounded-xl border border-white/15 shadow-2xl ${
              device === "mobile"
                ? "w-[320px] max-w-full"
                : "w-full max-w-[1040px]"
            }`}
          >
            {fullPageStage}
          </div>
        )}
      </div>

      <PreviewZoomModal
        open={isZoomed}
        onClose={() => setIsZoomed(false)}
        title={`Вся страница целиком — Live Preview (${blueprint.length} блоков)`}
        themeName={theme.name}
        device={device}
        onDeviceChange={setDevice}
        maxWidthClass="max-w-[1120px]"
      >
        {fullPageStage}
      </PreviewZoomModal>
    </section>
  );
}
