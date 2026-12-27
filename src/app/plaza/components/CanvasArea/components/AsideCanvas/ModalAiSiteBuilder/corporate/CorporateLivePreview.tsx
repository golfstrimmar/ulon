"use client";

import React, { useMemo, useState } from "react";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  CORPORATE_BLOCK_CATALOG,
  CORPORATE_DISPLAY_MODES,
  type CorporateBlueprintItem,
} from "./corporatePresets";
import {
  Btn,
  Card,
  Heading,
  SplitWrap,
  type PreviewDevice,
} from "../preview/previewPrimitives";
import {
  DeviceToggle,
  PreviewZoomModal,
  ScaledStageFrame,
} from "../preview/PreviewStageChrome";
import { ChromeSectionsPreview } from "../preview/ChromeSectionsPreview";
import type { BlueprintBlockItem } from "../aiSiteBuilderPresets";

function CorporateBlockMarkup({
  block,
  theme,
  density = "rich",
  isMobile,
}: {
  block: CorporateBlueprintItem;
  theme: ThemeMapping;
  density?: VisualDensity;
  isMobile: boolean;
}) {
  const [dummySlide, setDummySlide] = useState(0);
  const [dummyTab, setDummyTab] = useState(0);
  const [dummyFaq, setDummyFaq] = useState(0);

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

  if (block.type === "header" || block.type === "footer") {
    return (
      <ChromeSectionsPreview
        block={block as unknown as BlueprintBlockItem}
        theme={theme}
        density={density}
        isMobile={isMobile}
        activeSlide={dummySlide}
        setActiveSlide={setDummySlide}
        activeTab={dummyTab}
        setActiveTab={setDummyTab}
        openFaq={dummyFaq}
        setOpenFaq={setDummyFaq}
        interactive={false}
        pillBox={pillBox}
        inputBox={inputBox}
      />
    );
  }

  const mode = block.displayMode;
  const layout = block.layoutVariant;

  if (block.type === "corp-hero") {
    const isStatement = mode === "agency-statement" || layout === "centered";
    const copy = (
      <div
        className={
          isStatement
            ? "text-center max-w-[660px] mx-auto space-y-3"
            : "space-y-3"
        }
      >
        <span
          className="inline-block px-2.5 py-1 text-[10px] font-mono font-bold"
          style={{ ...pillBox, color: theme.colors.primary }}
        >
          Digital Consultancy · Est. 2016 · Berlin
        </span>
        <h3
          className="text-[28px] font-bold leading-tight"
          style={{ fontFamily: theme.typography.fontDisplay }}
        >
          NorthCraft crafts flagship digital products & brand systems
        </h3>
        <p className="text-[13px]" style={{ color: theme.colors.textMuted }}>
          Senior partner-led teams delivering strategy, design systems, and
          production platforms.
        </p>
        <div
          className={`flex flex-wrap gap-2.5 pt-1 ${
            isStatement ? "justify-center" : ""
          }`}
        >
          <Btn theme={theme} label="Start a Project" />
          <Btn theme={theme} label="Selected Work" secondary />
        </div>
        <div
          className={`grid gap-3 pt-3 ${
            isMobile ? "grid-cols-1" : "grid-cols-3"
          }`}
          style={{ borderTop: `1px solid ${theme.colors.border}` }}
        >
          {[
            ["10+", "Years"],
            ["160+", "Platforms"],
            ["94%", "Retention"],
          ].map(([v, l]) => (
            <div key={l}>
              <div
                className="text-[18px] font-bold"
                style={{ color: theme.colors.primary }}
              >
                {v}
              </div>
              <div
                className="text-[10px]"
                style={{ color: theme.colors.textMuted }}
              >
                {l}
              </div>
            </div>
          ))}
        </div>
      </div>
    );

    const caseCard = (
      <Card theme={theme} active className="p-4 space-y-2.5">
        <div
          className="h-32 overflow-hidden flex items-center justify-center"
          style={pillBox}
        >
          <img
            src="/demo/demo.webp"
            alt="Featured case"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div
              className="text-[10px] font-mono font-bold"
              style={{ color: theme.colors.primary }}
            >
              LedgerFlow · Featured Case
            </div>
            <div className="text-[14px] font-bold">
              Global Treasury Platform
            </div>
          </div>
          <span
            className="px-2 py-0.5 text-[10px] font-mono font-bold"
            style={{ ...pillBox, color: theme.colors.primary }}
          >
            +68%
          </span>
        </div>
      </Card>
    );

    return (
      <div className="px-7 py-8">
        {isStatement ? (
          <div className="space-y-6">
            {copy}
            {density !== "clean" && (
              <div className="max-w-[460px] mx-auto">{caseCard}</div>
            )}
          </div>
        ) : (
          <div
            className={`grid gap-7 items-center ${
              isMobile ? "grid-cols-1" : "grid-cols-12"
            }`}
          >
            <div
              className={`${isMobile ? "" : "col-span-7"} ${
                layout === "split-right" && !isMobile ? "order-2" : "order-1"
              }`}
            >
              {copy}
            </div>
            <div
              className={`${isMobile ? "" : "col-span-5"} ${
                layout === "split-right" && !isMobile ? "order-1" : "order-2"
              }`}
            >
              {caseCard}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (block.type === "about-mission") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="About & Mission"
          title="Built for enduring clarity and craft"
          subtitle="Senior multidisciplinary teams embedded with your leadership."
        >
          {mode === "company-timeline" ? (
            <div
              className="pl-4 space-y-2.5"
              style={{ borderLeft: `2px solid ${theme.colors.primary}` }}
            >
              {[
                ["2016", "Founded in Berlin"],
                ["2020", "Zurich Studio & Enterprise Practice"],
                ["2026", "160+ Flagship Platforms Delivered"],
              ].map(([y, t]) => (
                <Card key={y} theme={theme} className="p-3.5">
                  <div
                    className="text-[11px] font-mono font-bold"
                    style={{ color: theme.colors.primary }}
                  >
                    {y}
                  </div>
                  <div className="text-[13px] font-bold">{t}</div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <Card
                theme={theme}
                className="p-4"
                style={{
                  borderLeftWidth: "3px",
                  borderLeftColor: theme.colors.primary,
                }}
              >
                <div className="text-[12px]">
                  Every engagement is led directly by senior partners with
                  transparent milestones and measurable outcomes.
                </div>
              </Card>
              <div
                className={`grid gap-2.5 ${
                  isMobile ? "grid-cols-1" : "grid-cols-2"
                }`}
              >
                {[
                  ["01", "Clarity Over Noise"],
                  ["02", "Principal-Led"],
                  ["03", "Built to Scale"],
                  ["04", "Predictable Cadence"],
                ].map(([n, t]) => (
                  <Card key={n} theme={theme} className="p-3">
                    <span
                      className="text-[10px] font-mono font-bold"
                      style={{ color: theme.colors.primary }}
                    >
                      {n}
                    </span>
                    <div className="text-[13px] font-bold">{t}</div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "portfolio-showcase") {
    const cases = [
      ["LedgerFlow · 2025", "Treasury & Spend Platform", "+68% Activation"],
      ["NovaHealth · 2025", "Connected Care Portal", "2.9× Bookings"],
      ["Vertex · 2024", "Enterprise Brand Web", "99/100 Speed"],
    ];
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Selected Work"
          title="Case studies & measurable outcomes"
          subtitle="Enterprise platforms and brand systems for category leaders."
        />
        {mode === "filter-gallery" && (
          <div className="flex justify-center gap-2 flex-wrap">
            {["All", "Fintech", "HealthTech", "Enterprise"].map((c, idx) => (
              <span
                key={c}
                className="px-3 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor:
                    idx === 0 ? theme.colors.primary : theme.colors.surface,
                  color: idx === 0 ? theme.colors.onPrimary : theme.colors.text,
                  border: `1px solid ${
                    idx === 0 ? theme.colors.primary : theme.colors.border
                  }`,
                  borderRadius: theme.shape.radiusBtn,
                }}
              >
                {c}
              </span>
            ))}
          </div>
        )}
        <div
          className={`grid gap-3.5 ${
            isMobile
              ? "grid-cols-1"
              : mode === "featured-spotlight"
                ? "grid-cols-2"
                : "grid-cols-3"
          }`}
        >
          {cases.map(([client, title, metric], idx) => (
            <Card
              key={title}
              theme={theme}
              active={mode === "featured-spotlight" && idx === 0}
              className="overflow-hidden"
            >
              <div
                className="h-24 overflow-hidden"
                style={{
                  backgroundColor: theme.colors.surfaceAlt,
                  borderBottom: `1px solid ${theme.colors.border}`,
                }}
              >
                <img
                  src={`/demo/demo-${(idx % 4) + 1}.webp`}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span style={{ color: theme.colors.primary }}>{client}</span>
                  <span className="px-1.5 py-0.5" style={pillBox}>
                    {metric}
                  </span>
                </div>
                <div className="text-[13px] font-bold">{title}</div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "client-impact") {
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Client Impact"
          title="Trusted by industry leaders"
          subtitle="Measured by adoption, speed, and revenue impact."
        />
        <div
          className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {[
            ["LedgerFlow", "$4.2B vol", "Cut onboarding from 6 days to 40m."],
            ["Vertex", "+115% RFP", "Doubled qualified enterprise RFPs."],
            ["NovaHealth", "4.9★ CSAT", "Unified 14 clinic portals."],
          ].map(([name, m, desc], idx) => (
            <Card key={name} theme={theme} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-7 w-7 p-1 inline-flex items-center justify-center"
                    style={pillBox}
                  >
                    <img
                      src={`/demo/group-${idx + 1}.svg`}
                      alt={name}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="text-[13px] font-bold">{name}</span>
                </div>
                <span
                  className="px-2 py-0.5 text-[10px] font-mono font-bold"
                  style={{ ...pillBox, color: theme.colors.primary }}
                >
                  {m}
                </span>
              </div>
              {mode !== "logo-wall" && (
                <p
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {desc}
                </p>
              )}
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "practice-areas") {
    const items = [
      ["01 · Strategy", "Product Strategy & Discovery", "Book Discovery"],
      ["02 · Design", "Brand Systems & Product UX", "Explore Design"],
      ["03 · Engineering", "Frontend & Platform Build", "Scope Build"],
    ];
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Practice Areas"
          title="End-to-end capabilities"
          subtitle="Structured practices from discovery to production."
        />
        <div
          className={`grid gap-3.5 ${
            isMobile || mode === "engagement-rows"
              ? "grid-cols-1"
              : "grid-cols-3"
          }`}
        >
          {items.map(([badge, title, cta]) => (
            <Card
              key={title}
              theme={theme}
              className={`p-4 ${
                mode === "engagement-rows"
                  ? "flex items-center justify-between gap-4 flex-wrap"
                  : "space-y-2.5"
              }`}
            >
              <div>
                <span
                  className="text-[10px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {badge}
                </span>
                <div className="text-[14px] font-bold mt-0.5">{title}</div>
              </div>
              <Btn theme={theme} label={cta} secondary small />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "leadership") {
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Leadership"
          title="Managing Partners"
          subtitle="Senior practitioners leading every engagement personally."
        />
        <div
          className={`grid gap-3.5 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {[
            ["Elena Vance", "Managing Partner · 14 yrs"],
            ["Marcus Klein", "Design Partner · Ex-Klarna"],
            ["Sofia Lindqvist", "VP of Engineering"],
          ].map(([name, role], idx) => (
            <Card
              key={name}
              theme={theme}
              className={`p-4 ${
                mode === "partner-rows"
                  ? "flex items-center gap-3"
                  : "space-y-2"
              }`}
            >
              <img
                src={
                  idx % 2 === 0 ? "/demo/avatar.webp" : "/demo/avatar-1.webp"
                }
                alt={name}
                className={
                  mode === "partner-rows"
                    ? "h-12 w-12 rounded-full object-cover shrink-0"
                    : "h-24 w-full object-cover object-top rounded-lg"
                }
              />
              <div>
                <div className="text-[13px] font-bold">{name}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.primary }}
                >
                  {role}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "awards-press") {
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Awards & Press"
          title="Recognized for craft and impact"
          subtitle="Independent recognition from design and tech publications."
        />
        <div
          className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-4"}`}
        >
          {[
            ["Awwwards", "2025", "Site of the Day"],
            ["Clutch", "2025", "Top B2B Partner"],
            ["ISO 27001", "Certified", "Security Ready"],
            ["Fast Co.", "2024", "Design Honoree"],
          ].map(([issuer, yr, title]) => (
            <Card key={title} theme={theme} className="p-3.5 space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono">
                <span style={{ color: theme.colors.primary }}>{issuer}</span>
                <span style={{ color: theme.colors.textMuted }}>{yr}</span>
              </div>
              <div className="text-[13px] font-bold">{title}</div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "careers-culture") {
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Careers & Culture"
          title="Build meaningful work with senior peers"
          subtitle="Remote-friendly hubs and high autonomy."
        />
        <div className="space-y-2.5">
          {[
            ["Senior Product Designer", "Design · Berlin / Remote"],
            ["Staff Frontend Engineer", "Engineering · Zurich / Remote"],
          ].map(([title, meta]) => (
            <Card
              key={title}
              theme={theme}
              className="p-4 flex items-center justify-between gap-3 flex-wrap"
            >
              <div>
                <div className="text-[14px] font-bold">{title}</div>
                <div
                  className="text-[11px] font-mono"
                  style={{ color: theme.colors.primary }}
                >
                  {meta}
                </div>
              </div>
              <Btn theme={theme} label="Apply Now" secondary small />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="px-7 py-7 space-y-5">
      <Heading
        theme={theme}
        eyebrow="Offices & RFP"
        title="Start a conversation with our team"
        subtitle="Business and RFP inquiries answered within 1 business day."
      />
      <div
        className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
      >
        <div
          className={`${isMobile ? "" : "col-span-5"} flex flex-col gap-2.5`}
        >
          {[
            ["Berlin HQ", "Torstraße 112 · +49 30 555 0148"],
            ["Zurich Studio", "Bahnhofstrasse 42 · +41 44 555 0190"],
          ].map(([city, addr]) => (
            <Card key={city} theme={theme} className="p-3.5">
              <div className="text-[13px] font-bold">{city}</div>
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                {addr}
              </div>
            </Card>
          ))}
        </div>
        <Card
          theme={theme}
          active
          className={`${isMobile ? "" : "col-span-7"} p-4 space-y-2.5`}
        >
          <div className="px-3 py-2 text-[11px]" style={inputBox}>
            Your Name / Company
          </div>
          <div className="px-3 py-2 text-[11px]" style={inputBox}>
            Business Email
          </div>
          <div className="px-3 py-2 h-12 text-[11px]" style={inputBox}>
            Project Scope or RFP...
          </div>
          <Btn theme={theme} label="Submit Inquiry" small />
        </Card>
      </div>
    </div>
  );
}

export function CorporateSectionLivePreview({
  block,
  theme,
  density = "rich",
}: {
  block: CorporateBlueprintItem;
  theme: ThemeMapping;
  density?: VisualDensity;
}) {
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [isZoomed, setIsZoomed] = useState(false);

  const meta = useMemo(
    () => CORPORATE_BLOCK_CATALOG.find((c) => c.type === block.type),
    [block.type],
  );
  const modeLabel = CORPORATE_DISPLAY_MODES[block.type]?.find(
    (m) => m.id === block.displayMode,
  )?.label;

  const stage = (
    <ScaledStageFrame device={device} theme={theme} watchKey={block}>
      <CorporateBlockMarkup
        block={block}
        theme={theme}
        density={density}
        isMobile={device === "mobile"}
      />
    </ScaledStageFrame>
  );

  return (
    <div className="rounded-xl border border-indigo-400/30 bg-[#070a12] overflow-hidden shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5 flex-wrap">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-[11px] font-semibold text-white truncate">
            {meta?.label ?? block.type}
          </span>
          {modeLabel && (
            <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-mono text-indigo-200">
              {modeLabel}
            </span>
          )}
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
        title={`${meta?.label ?? block.type} — Corporate Preview`}
        themeName={theme.name}
        device={device}
        onDeviceChange={setDevice}
      >
        {stage}
      </PreviewZoomModal>
    </div>
  );
}

export function CorporateFullPagePreview({
  blueprint,
  selectedBlockUid,
  theme,
  density = "rich",
  onSelectBlock,
  onMoveBlock,
  onRemoveBlock,
}: {
  blueprint: CorporateBlueprintItem[];
  selectedBlockUid: string | null;
  theme: ThemeMapping;
  density?: VisualDensity;
  onSelectBlock: (uid: string) => void;
  onMoveBlock: (uid: string, dir: "up" | "down") => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [isZoomed, setIsZoomed] = useState(false);

  const catalogMap = useMemo(
    () => new Map(CORPORATE_BLOCK_CATALOG.map((item) => [item.type, item])),
    [],
  );

  const fullStage = (
    <ScaledStageFrame
      device={device}
      theme={theme}
      initialOuterWidth={device === "mobile" ? 375 : 1040}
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
            <CorporateBlockMarkup
              block={block}
              theme={theme}
              density={density}
              isMobile={device === "mobile"}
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
              <div
                className="pointer-events-auto flex items-center gap-1 rounded-md border border-white/15 bg-black/80 p-0.5 text-[11px] backdrop-blur-sm shadow"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMoveBlock(block.uid, "up")}
                  className="h-5 w-5 rounded text-slate-200 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={index === blueprint.length - 1}
                  onClick={() => onMoveBlock(block.uid, "down")}
                  className="h-5 w-5 rounded text-slate-200 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBlock(block.uid)}
                  className="h-5 w-5 rounded text-slate-200 hover:bg-rose-500/40 hover:text-rose-200 cursor-pointer"
                >
                  ✕
                </button>
              </div>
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
            Сквозной предпросмотр Corporate & Portfolio
          </h3>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            Секций: {blueprint.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <DeviceToggle device={device} onChange={setDevice} />
          <button
            type="button"
            disabled={blueprint.length === 0}
            onClick={() => setIsZoomed(true)}
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-indigo-400/60 hover:bg-indigo-500/20 disabled:opacity-40 cursor-pointer"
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
              Отметьте нужные корпоративные блоки в палитре выше
            </p>
          </div>
        ) : (
          <div
            className={`overflow-hidden rounded-xl border border-white/15 shadow-2xl ${
              device === "mobile"
                ? "w-[375px] max-w-full"
                : "w-full max-w-[1040px]"
            }`}
          >
            {fullStage}
          </div>
        )}
      </div>

      <PreviewZoomModal
        open={isZoomed}
        onClose={() => setIsZoomed(false)}
        title={`Corporate & Portfolio — Live Preview (${blueprint.length} блоков)`}
        themeName={theme.name}
        device={device}
        onDeviceChange={setDevice}
        maxWidthClass="max-w-[1120px]"
      >
        {fullStage}
      </PreviewZoomModal>
    </section>
  );
}
