"use client";

import React from "react";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/ai/builders/header/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  BLOCK_DISPLAY_MODES,
  HERO_LAYOUT_OPTIONS,
  SECTION_LAYOUT_OPTIONS,
  type BlueprintBlockItem,
} from "../aiSiteBuilderPresets";

export type PreviewDevice = "desktop" | "mobile";

export interface SectionPreviewRenderProps {
  block: BlueprintBlockItem;
  theme: ThemeMapping;
  density?: VisualDensity;
  isMobile: boolean;
  activeSlide: number;
  setActiveSlide: React.Dispatch<React.SetStateAction<number>>;
  activeTab: number;
  setActiveTab: React.Dispatch<React.SetStateAction<number>>;
  openFaq: number;
  setOpenFaq: React.Dispatch<React.SetStateAction<number>>;
  interactive: boolean;
  pillBox: React.CSSProperties;
  inputBox: React.CSSProperties;
}

export function getSummaryBadges(block: BlueprintBlockItem): string[] {
  if (block.type === "header") {
    const h = block.headerOptions ?? DEFAULT_HEADER_OPTIONS;
    return [
      h.arrangement,
      h.layoutMode === "two-row" ? "2 rows" : "1 row",
      ...(h.buttonsCount > 0 ? [`${h.buttonsCount} btn`] : []),
      ...(h.searchType !== "none" ? [`search:${h.searchType}`] : []),
    ];
  }
  if (block.type === "footer") {
    const f = block.footerOptions ?? DEFAULT_FOOTER_OPTIONS;
    return [
      f.layoutMode,
      ...(f.menuColumnsCount > 0 ? [`${f.menuColumnsCount} cols`] : []),
      ...(f.newsletterMode !== "none" ? [f.newsletterMode] : []),
    ];
  }
  if (block.type === "hero") {
    const lName = HERO_LAYOUT_OPTIONS.find(
      (o) => o.id === block.layoutVariant,
    )?.name;
    return [
      block.heroAsSlider ? "3-Slide Slider" : "Standard",
      ...(lName ? [lName] : []),
    ];
  }
  const modeOpt = BLOCK_DISPLAY_MODES[block.type]?.find(
    (m) => m.id === (block.displayMode ?? "default"),
  );
  const lName = SECTION_LAYOUT_OPTIONS.find(
    (o) => o.id === block.layoutVariant,
  )?.name;
  return [
    ...(modeOpt ? [modeOpt.label] : []),
    ...(!modeOpt?.hideLayoutPicker && lName ? [lName] : []),
  ];
}

export function Card({
  theme,
  active = false,
  className = "",
  style,
  children,
}: {
  theme: ThemeMapping;
  active?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div
      className={className}
      style={{
        backgroundColor: active
          ? theme.colors.surfaceAlt
          : theme.colors.surface,
        borderColor: active ? theme.colors.primary : theme.colors.border,
        borderWidth: theme.shape.borderWidth || "1px",
        borderStyle: "solid",
        borderRadius: theme.shape.radius,
        boxShadow: active ? theme.shape.shadow : "none",
        color: theme.colors.text,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Btn({
  theme,
  label,
  secondary = false,
  small = false,
}: {
  theme: ThemeMapping;
  label: string;
  secondary?: boolean;
  small?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap ${
        small ? "px-3.5 py-1.5 text-[12px]" : "px-5 py-2.5 text-[13px]"
      }`}
      style={{
        backgroundColor: secondary ? "transparent" : theme.colors.primary,
        color: secondary ? theme.colors.text : theme.colors.onPrimary,
        borderRadius: theme.shape.radiusBtn,
        borderWidth: theme.shape.borderWidth || "1px",
        borderStyle: "solid",
        borderColor: secondary ? theme.colors.border : theme.colors.primary,
      }}
    >
      {label}
    </span>
  );
}

export function Heading({
  theme,
  eyebrow,
  title,
  subtitle,
  align = "center",
  showCta = false,
}: {
  theme: ThemeMapping;
  eyebrow: string;
  title: string;
  subtitle: string;
  align?: "left" | "center";
  showCta?: boolean;
}) {
  return (
    <div
      className={
        align === "center" ? "text-center mx-auto max-w-[620px]" : "text-left"
      }
    >
      <span
        className="inline-block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider mb-2"
        style={{
          backgroundColor: theme.colors.surfaceAlt,
          color: theme.colors.primary,
          borderRadius: theme.shape.radiusBtn,
          border: `1px solid ${theme.colors.border}`,
        }}
      >
        {eyebrow}
      </span>
      <h4
        className="text-[25px] font-bold leading-tight"
        style={{ fontFamily: theme.typography.fontDisplay }}
      >
        {title}
      </h4>
      <p
        className="mt-1.5 text-[13px]"
        style={{ color: theme.colors.textMuted }}
      >
        {subtitle}
      </p>
      {showCta && (
        <div className="mt-4">
          <Btn theme={theme} label="Explore All" />
        </div>
      )}
    </div>
  );
}

export function SplitWrap({
  theme,
  layout,
  isMobile,
  eyebrow,
  title,
  subtitle,
  showCta,
  children,
}: {
  theme: ThemeMapping;
  layout: SectionLayoutVariant;
  isMobile: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  showCta?: boolean;
  children: React.ReactNode;
}) {
  const eff = layout === "auto" ? "centered" : layout;
  if (eff === "split-left" || eff === "split-right") {
    const leftCopy = eff === "split-left";
    return (
      <div
        className={`grid gap-7 items-center ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
      >
        <div
          className={`${isMobile ? "" : "col-span-5"} ${!isMobile && !leftCopy ? "order-2" : "order-1"}`}
        >
          <Heading
            theme={theme}
            eyebrow={eyebrow}
            title={title}
            subtitle={subtitle}
            align="left"
            showCta={showCta ?? true}
          />
        </div>
        <div
          className={`${isMobile ? "" : "col-span-7"} ${!isMobile && !leftCopy ? "order-1" : "order-2"}`}
        >
          {children}
        </div>
      </div>
    );
  }
  if (eff === "sticky-sidebar") {
    return (
      <div
        className={`grid gap-7 items-start ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
      >
        <div className={isMobile ? "" : "col-span-4"}>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono mb-2"
            style={{
              backgroundColor: theme.colors.surfaceAlt,
              color: theme.colors.accent,
              borderRadius: theme.shape.radiusBtn,
              border: `1px solid ${theme.colors.border}`,
            }}
          >
            📌 Sticky Intro
          </span>
          <Heading
            theme={theme}
            eyebrow={eyebrow}
            title={title}
            subtitle={subtitle}
            align="left"
            showCta={showCta ?? true}
          />
        </div>
        <div className={isMobile ? "" : "col-span-8"}>{children}</div>
      </div>
    );
  }
  if (eff === "floating-card") {
    return (
      <Card
        theme={theme}
        active
        className="p-7 space-y-6"
        style={{ backgroundColor: theme.colors.surface }}
      >
        <Heading
          theme={theme}
          eyebrow={eyebrow}
          title={title}
          subtitle={subtitle}
        />
        {children}
      </Card>
    );
  }
  return (
    <div className="space-y-6">
      <Heading
        theme={theme}
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
      />
      {children}
    </div>
  );
}
