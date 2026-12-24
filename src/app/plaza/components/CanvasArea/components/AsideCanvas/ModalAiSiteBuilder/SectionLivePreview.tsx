"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/footerTemplateBuilder";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  BLOCK_DISPLAY_MODES,
  HERO_LAYOUT_OPTIONS,
  LANDING_BLOCK_CATALOG,
  SECTION_LAYOUT_OPTIONS,
  type BlueprintBlockItem,
} from "./aiSiteBuilderPresets";

export interface SectionLivePreviewProps {
  block: BlueprintBlockItem;
  theme: ThemeMapping;
}

type PreviewDevice = "desktop" | "mobile";

function getSummaryBadges(block: BlueprintBlockItem): string[] {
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

function Card({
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

function Btn({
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

function Heading({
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

function SplitWrap({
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

function SectionMarkupPreview({
  block,
  theme,
  isMobile,
  activeSlide,
  setActiveSlide,
  activeTab,
  setActiveTab,
  openFaq,
  setOpenFaq,
  interactive,
}: {
  block: BlueprintBlockItem;
  theme: ThemeMapping;
  isMobile: boolean;
  activeSlide: number;
  setActiveSlide: React.Dispatch<React.SetStateAction<number>>;
  activeTab: number;
  setActiveTab: React.Dispatch<React.SetStateAction<number>>;
  openFaq: number;
  setOpenFaq: React.Dispatch<React.SetStateAction<number>>;
  interactive: boolean;
}) {
  const layout = block.layoutVariant ?? "auto";
  const mode = block.displayMode ?? "default";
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

  if (block.type === "header") {
    const o = block.headerOptions ?? DEFAULT_HEADER_OPTIONS;
    const hasExtras =
      o.includePhone ||
      o.includeEmail ||
      o.includeAddress ||
      o.includeSocials ||
      o.includeLanguageSwitcher;
    const showTopbar = o.layoutMode === "two-row" && hasExtras;
    const logo = o.includeLogo ? (
      <div className="flex items-center gap-2 shrink-0">
        <span
          className="inline-flex h-7 w-7 items-center justify-center text-[13px] font-bold"
          style={{
            backgroundColor: theme.colors.primary,
            color: theme.colors.onPrimary,
            borderRadius: theme.shape.radiusBtn,
          }}
        >
          U
        </span>
        <span className="text-[15px] font-bold">PulseGrid</span>
      </div>
    ) : null;
    const menu =
      o.includeMenu && !isMobile && o.arrangement !== "minimal-drawer" ? (
        <nav className="flex items-center gap-5 text-[13px] font-medium">
          {["Platform", "Solutions", "Pricing", "Resources"].map(
            (item, idx) => (
              <span
                key={item}
                className="whitespace-nowrap"
                style={{
                  color: idx === 0 ? theme.colors.primary : theme.colors.text,
                }}
              >
                {item}
                {o.cascadingMenu && idx < 2 ? " ▾" : ""}
              </span>
            ),
          )}
        </nav>
      ) : null;
    const extras =
      !showTopbar && !isMobile ? (
        <div
          className="flex items-center gap-2.5 text-[11px]"
          style={{ color: theme.colors.textMuted }}
        >
          {o.includePhone && <span>+1 (415) 555-0192</span>}
          {o.includeEmail && <span>hi@pulse.io</span>}
          {o.includeSocials && <span>𝕏 · in</span>}
          {o.includeLanguageSwitcher && (
            <span className="px-1.5 py-0.5 text-[10px]" style={pillBox}>
              EN ▾
            </span>
          )}
        </div>
      ) : null;
    const actions = (
      <div className="flex items-center gap-2 shrink-0">
        {o.searchType === "full" && !isMobile && (
          <span
            className="px-2.5 py-1 text-[11px] w-32"
            style={{ ...pillBox, color: theme.colors.textMuted }}
          >
            🔍 Search...
          </span>
        )}
        {o.searchType === "small" && (
          <span
            className="inline-flex h-8 w-8 items-center justify-center text-[12px]"
            style={pillBox}
          >
            🔍
          </span>
        )}
        {!isMobile && o.buttonsCount >= 2 && (
          <Btn theme={theme} label="Sign In" secondary small />
        )}
        {o.buttonsCount >= 1 && <Btn theme={theme} label="Get Started" small />}
        {(isMobile || o.arrangement === "minimal-drawer") && o.includeMenu && (
          <span
            className="inline-flex h-8 w-8 items-center justify-center text-[14px] font-bold"
            style={pillBox}
          >
            ☰
          </span>
        )}
      </div>
    );
    const pill = o.arrangement === "floating-pill";
    return (
      <div className={pill ? "p-3" : ""}>
        <div
          style={{
            backgroundColor: theme.colors.surface,
            border: `${theme.shape.borderWidth || "1px"} solid ${theme.colors.border}`,
            borderRadius: pill ? "999px" : "0px",
            boxShadow: pill ? theme.shape.shadow : "none",
          }}
        >
          {showTopbar && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-6 py-1.5 text-[11px]"
              style={{
                backgroundColor: theme.colors.surfaceAlt,
                borderBottom: `1px solid ${theme.colors.border}`,
                color: theme.colors.textMuted,
              }}
            >
              <div className="flex items-center gap-3">
                {o.includePhone && <span>📞 +1 415 555-0192</span>}
                {o.includeEmail && <span>✉️ hello@pulse.io</span>}
                {o.includeAddress && !isMobile && <span>📍 San Francisco</span>}
              </div>
              <div className="flex items-center gap-2.5">
                {o.includeSocials && <span>𝕏 · GitHub · in</span>}
                {o.includeLanguageSwitcher && (
                  <span className="px-1.5 py-0.5 text-[10px]" style={pillBox}>
                    EN ▾
                  </span>
                )}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 px-6 py-3.5 relative">
            {o.arrangement === "centered-logo" && !isMobile ? (
              <>
                <div className="flex-1">{menu}</div>
                <div>{logo}</div>
                <div className="flex-1 flex items-center justify-end gap-2">
                  {extras}
                  {actions}
                </div>
              </>
            ) : o.arrangement === "menu-left" && !isMobile ? (
              <>
                <div className="flex items-center gap-7">
                  {logo}
                  {menu}
                </div>
                <div className="flex items-center gap-2">
                  {extras}
                  {actions}
                </div>
              </>
            ) : (
              <>
                {logo}
                {menu}
                <div className="flex items-center gap-2">
                  {extras}
                  {actions}
                </div>
              </>
            )}
            {o.sticky && (
              <span
                className="absolute -bottom-2.5 right-4 px-1.5 py-0.5 text-[9px] font-mono"
                style={{ ...pillBox, color: theme.colors.accent }}
              >
                📌 sticky
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (block.type === "hero") {
    const slides = [
      {
        badge: "AI Growth Analytics",
        title: "Turn product signals into predictable revenue",
        desc: "Track live user journeys, detect churn early, and ship faster.",
      },
      {
        badge: "Slide 2 · Funnels",
        title: "Real-time cohort & retention visibility",
        desc: "Spot conversion drop-offs across every step in under 50ms.",
      },
      {
        badge: "Slide 3 · Alerts",
        title: "Instant anomaly alerts in Slack & email",
        desc: "Keep product and growth aligned around revenue metrics.",
      },
    ];
    const cur = slides[activeSlide % 3];
    const chart = (
      <Card theme={theme} active className="p-4 space-y-3">
        <div className="flex justify-between text-[11px]">
          <span style={{ color: theme.colors.textMuted }}>Monthly Revenue</span>
          <span className="font-bold" style={{ color: theme.colors.success }}>
            +38.4%
          </span>
        </div>
        <div className="text-[24px] font-bold">$148,920</div>
        <div className="grid grid-cols-6 items-end gap-2 h-20">
          {[40, 58, 48, 72, 85, 100].map((h, i) => (
            <div
              key={i}
              style={{
                height: `${h}%`,
                backgroundColor:
                  i >= 4 ? theme.colors.primary : theme.colors.surfaceAlt,
                borderRadius: theme.shape.radiusBtn,
              }}
            />
          ))}
        </div>
      </Card>
    );
    const metrics = (
      <div
        className={`grid gap-3 pt-2 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
      >
        {[
          ["12,400+", "Teams"],
          ["99.98%", "Uptime"],
          ["3.2×", "Faster"],
        ].map(([v, l]) => (
          <Card key={l} theme={theme} className="p-3">
            <div
              className="text-[18px] font-bold"
              style={{ color: theme.colors.primary }}
            >
              {v}
            </div>
            <div
              className="text-[11px]"
              style={{ color: theme.colors.textMuted }}
            >
              {l}
            </div>
          </Card>
        ))}
      </div>
    );
    if (block.heroAsSlider) {
      return (
        <div className="px-7 py-8">
          <Card theme={theme} active className="p-7">
            <div
              className={`grid gap-6 items-center ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
            >
              <div className={isMobile ? "" : "col-span-7"}>
                <span
                  className="inline-block px-2.5 py-1 text-[11px] font-bold mb-3"
                  style={{ ...pillBox, color: theme.colors.accent }}
                >
                  {cur.badge}
                </span>
                <h3
                  className="text-[28px] font-bold leading-tight"
                  style={{ fontFamily: theme.typography.fontDisplay }}
                >
                  {cur.title}
                </h3>
                <p
                  className="mt-2 text-[13px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {cur.desc}
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Btn theme={theme} label="Start Free Trial" />
                  <Btn theme={theme} label="Watch Demo" secondary />
                </div>
              </div>
              <div className={isMobile ? "" : "col-span-5"}>{chart}</div>
            </div>
            <div
              className="mt-5 pt-4 flex items-center justify-between"
              style={{ borderTop: `1px solid ${theme.colors.border}` }}
            >
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={!interactive}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlide(i);
                    }}
                    className="h-2 cursor-pointer"
                    style={{
                      width: activeSlide % 3 === i ? 22 : 8,
                      borderRadius: "999px",
                      backgroundColor:
                        activeSlide % 3 === i
                          ? theme.colors.primary
                          : theme.colors.border,
                    }}
                  />
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={!interactive}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlide((s) => (s + 2) % 3);
                  }}
                  className="h-7 w-7 cursor-pointer"
                  style={pillBox}
                >
                  ‹
                </button>
                <button
                  type="button"
                  disabled={!interactive}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlide((s) => (s + 1) % 3);
                  }}
                  className="h-7 w-7 cursor-pointer"
                  style={pillBox}
                >
                  ›
                </button>
              </div>
            </div>
          </Card>
        </div>
      );
    }
    if (layout === "centered") {
      return (
        <div className="px-7 py-9 space-y-6 text-center">
          <div className="max-w-[640px] mx-auto">
            <span
              className="inline-block px-3 py-1 text-[11px] font-bold mb-3"
              style={{ ...pillBox, color: theme.colors.primary }}
            >
              New · PulseGrid 2.0
            </span>
            <h3
              className="text-[31px] font-bold leading-tight"
              style={{ fontFamily: theme.typography.fontDisplay }}
            >
              Turn product signals into predictable revenue
            </h3>
            <p
              className="mt-2.5 text-[14px]"
              style={{ color: theme.colors.textMuted }}
            >
              Automated funnels, instant alerts, and collaborative dashboards.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Btn theme={theme} label="Start Free Trial" />
              <Btn theme={theme} label="Book Demo" secondary />
            </div>
          </div>
          {metrics}
        </div>
      );
    }
    const rev = layout === "split-right";
    const body = (
      <div
        className={`grid gap-7 items-center ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
      >
        <div
          className={`${isMobile ? "" : "col-span-7"} ${!isMobile && rev ? "order-2" : "order-1"}`}
        >
          <span
            className="inline-block px-2.5 py-1 text-[11px] font-bold mb-3"
            style={{ ...pillBox, color: theme.colors.primary }}
          >
            AI Product Analytics
          </span>
          <h3
            className="text-[29px] font-bold leading-tight"
            style={{ fontFamily: theme.typography.fontDisplay }}
          >
            Turn product signals into predictable revenue
          </h3>
          <p
            className="mt-2.5 text-[14px]"
            style={{ color: theme.colors.textMuted }}
          >
            Automated funnels and retention alerts your whole team uses.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Btn theme={theme} label="Start Free Trial" />
            <Btn theme={theme} label="Live Demo" secondary />
          </div>
          <div className="mt-5">{metrics}</div>
        </div>
        <div
          className={`${isMobile ? "" : "col-span-5"} ${!isMobile && rev ? "order-1" : "order-2"}`}
        >
          {chart}
        </div>
      </div>
    );
    return (
      <div className="px-7 py-8">
        {layout === "floating-card" ? (
          <Card theme={theme} active className="p-7">
            {body}
          </Card>
        ) : (
          body
        )}
      </div>
    );
  }

  if (block.type === "footer") {
    const f = block.footerOptions ?? DEFAULT_FOOTER_OPTIONS;
    const cols = [
      { t: "Product", l: ["Analytics", "Funnels", "Alerts"] },
      { t: "Company", l: ["About", "Careers", "Blog"] },
      { t: "Resources", l: ["Docs", "API", "Changelog"] },
      { t: "Support", l: ["Help", "Status", "Contact"] },
    ].slice(0, f.menuColumnsCount);
    const brand = (
      <div className="space-y-2">
        {f.includeLogo && (
          <div className="text-[15px] font-bold">PulseGrid</div>
        )}
        {f.includeDescription && (
          <p className="text-[11px]" style={{ color: theme.colors.textMuted }}>
            Modern product analytics for high-converting teams.
          </p>
        )}
        <div
          className="text-[11px] space-y-0.5"
          style={{ color: theme.colors.textMuted }}
        >
          {f.includePhone && <div>📞 +1 415 555-0192</div>}
          {f.includeEmail && <div>✉️ hello@pulse.io</div>}
          {f.includeAddress && <div>📍 540 Market St, SF</div>}
          {f.includeWorkingHours && <div>🕒 Mon–Fri 9:00–18:00</div>}
        </div>
      </div>
    );
    const news =
      f.newsletterMode === "email-inline" ? (
        <div className="space-y-2">
          <div className="text-[12px] font-bold">Subscribe</div>
          <div className="flex gap-1.5">
            <span className="flex-1 px-2.5 py-1.5 text-[11px]" style={inputBox}>
              you@company.com
            </span>
            <Btn theme={theme} label="Join" small />
          </div>
          {f.includeNewsletterConsent && (
            <div
              className="text-[10px]"
              style={{ color: theme.colors.textMuted }}
            >
              ☑ Privacy consent
            </div>
          )}
        </div>
      ) : f.newsletterMode === "cta-button" ? (
        <div className="space-y-2">
          <div className="text-[12px] font-bold">Ready to start?</div>
          <Btn theme={theme} label="Book Demo" small />
        </div>
      ) : null;
    const bottom = (
      <div
        className="flex flex-wrap items-center justify-between gap-2 pt-4 mt-4 text-[11px]"
        style={{
          borderTop: `1px solid ${theme.colors.border}`,
          color: theme.colors.textMuted,
        }}
      >
        <div className="flex gap-3">
          {f.includeCopyright && <span>© 2026 PulseGrid</span>}
          {f.includeLegalLinks && <span>Privacy · Terms</span>}
        </div>
        <div className="flex items-center gap-2.5">
          {f.includeSocials && <span>𝕏 · GitHub · in</span>}
          {f.includeLanguageSwitcher && (
            <span className="px-1.5 py-0.5 text-[10px]" style={pillBox}>
              EN ▾
            </span>
          )}
          {f.includeBackToTop && (
            <span className="px-2 py-0.5 text-[10px]" style={pillBox}>
              ↑ Top
            </span>
          )}
        </div>
      </div>
    );
    if (f.layoutMode === "compact") {
      return (
        <div
          className="px-7 py-5 flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: theme.colors.surface,
            borderTop: `1px solid ${theme.colors.border}`,
          }}
        >
          {f.includeLogo && (
            <span className="text-[14px] font-bold">PulseGrid</span>
          )}
          {f.menuColumnsCount > 0 && (
            <div className="flex gap-4 text-[12px]">
              <span>Product</span>
              <span>Pricing</span>
              <span>Docs</span>
              <span>Contact</span>
            </div>
          )}
          <div
            className="flex gap-3 text-[11px]"
            style={{ color: theme.colors.textMuted }}
          >
            {f.includeSocials && <span>𝕏 · in</span>}
            {f.includeCopyright && <span>© 2026</span>}
          </div>
        </div>
      );
    }
    if (f.layoutMode === "centered-editorial") {
      return (
        <div
          className="px-7 py-7 text-center space-y-4"
          style={{
            backgroundColor: theme.colors.surface,
            borderTop: `1px solid ${theme.colors.border}`,
          }}
        >
          {f.includeLogo && (
            <div className="text-[18px] font-bold">PulseGrid</div>
          )}
          {f.includeDescription && (
            <p
              className="text-[12px] max-w-[440px] mx-auto"
              style={{ color: theme.colors.textMuted }}
            >
              Modern product analytics for teams.
            </p>
          )}
          {cols.length > 0 && (
            <div className="flex justify-center gap-6 text-[12px] font-medium">
              {cols.map((c) => (
                <span key={c.t}>{c.t}</span>
              ))}
            </div>
          )}
          {news && <div className="max-w-[340px] mx-auto">{news}</div>}
          {bottom}
        </div>
      );
    }
    if (f.layoutMode === "bento-cards") {
      return (
        <div
          className="px-7 py-6 space-y-4"
          style={{
            backgroundColor: theme.colors.bg,
            borderTop: `1px solid ${theme.colors.border}`,
          }}
        >
          <div
            className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-4"}`}
          >
            <Card theme={theme} className="p-4">
              {brand}
            </Card>
            {cols.slice(0, 2).map((c) => (
              <Card key={c.t} theme={theme} className="p-4">
                <div className="text-[12px] font-bold mb-2">{c.t}</div>
                <div
                  className="space-y-1 text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {c.l.map((x) => (
                    <div key={x}>{x}</div>
                  ))}
                </div>
              </Card>
            ))}
            {news && (
              <Card theme={theme} active className="p-4">
                {news}
              </Card>
            )}
          </div>
          {bottom}
        </div>
      );
    }
    if (f.layoutMode === "split-asymmetric") {
      return (
        <div
          className="px-7 py-7"
          style={{
            backgroundColor: theme.colors.surface,
            borderTop: `1px solid ${theme.colors.border}`,
          }}
        >
          <div
            className={`grid gap-6 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            <Card
              theme={theme}
              active
              className={`${isMobile ? "" : "col-span-5"} p-4 space-y-3`}
            >
              {brand}
              {news}
            </Card>
            <div
              className={`${isMobile ? "" : "col-span-7"} grid gap-4 ${isMobile ? "grid-cols-2" : "grid-cols-3"}`}
            >
              {cols.map((c) => (
                <div key={c.t} className="space-y-1.5">
                  <div className="text-[12px] font-bold">{c.t}</div>
                  <div
                    className="space-y-1 text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {c.l.map((x) => (
                      <div key={x}>{x}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {bottom}
        </div>
      );
    }
    return (
      <div
        className="px-7 py-7 space-y-5"
        style={{
          backgroundColor: theme.colors.surface,
          borderTop: `1px solid ${theme.colors.border}`,
        }}
      >
        {f.layoutMode === "cta-top" && (
          <Card
            theme={theme}
            active
            className="p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <div className="text-[15px] font-bold">
                Start your 14-day free trial
              </div>
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                Join 12,000+ teams.
              </div>
            </div>
            {news ?? <Btn theme={theme} label="Get Started" small />}
          </Card>
        )}
        <div
          className={`grid gap-5 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <div className={isMobile ? "" : "col-span-4"}>{brand}</div>
          <div
            className={`${isMobile ? "" : "col-span-5"} grid gap-3 ${cols.length <= 2 ? "grid-cols-2" : cols.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}
          >
            {cols.map((c) => (
              <div key={c.t} className="space-y-1.5">
                <div className="text-[12px] font-bold">{c.t}</div>
                <div
                  className="space-y-1 text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {c.l.map((x) => (
                    <div key={x}>{x}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {f.layoutMode !== "cta-top" && news && (
            <div className={isMobile ? "" : "col-span-3"}>{news}</div>
          )}
        </div>
        {bottom}
      </div>
    );
  }

  const stack =
    isMobile || layout === "alternating" || layout === "sticky-sidebar";

  if (block.type === "stats") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="By The Numbers"
          title="Proven impact at scale"
          subtitle="Teams ship 3× faster after switching."
        >
          <div
            className={`grid gap-3 ${isMobile ? "grid-cols-2" : layout === "alternating" ? "grid-cols-1" : layout === "bento" ? "grid-cols-3" : "grid-cols-4"}`}
          >
            {[
              ["14,200+", "Workspaces"],
              ["99.99%", "Reliability"],
              ["42 ms", "Latency"],
              ["4.9 ★", "Rating"],
            ].map(([n, l], i) => (
              <Card
                key={l}
                theme={theme}
                active={i === 0}
                className={`p-4 ${layout === "bento" && (i === 0 || i === 3) && !isMobile ? "col-span-2" : ""} ${layout === "alternating" ? "flex items-center justify-between" : ""}`}
              >
                <div
                  className="text-[22px] font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {n}
                </div>
                <div
                  className="text-[12px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {l}
                </div>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "ratings") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="Verified Trust"
          title="Loved by product teams"
          subtitle="Rated #1 for ease of setup and support."
        >
          <div
            className={`grid gap-3.5 ${stack ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {[
              ["G2 Crowd", "4.9/5", "1,280 reviews"],
              ["Trustpilot", "4.8/5", "840 reviews"],
              ["Capterra", "4.9/5", "620 reviews"],
            ].map(([n, s, r]) => (
              <Card key={n} theme={theme} className="p-4 space-y-1.5">
                <div className="flex justify-between text-[13px] font-bold">
                  <span>{n}</span>
                  <span style={{ color: theme.colors.primary }}>{s}</span>
                </div>
                <div className="text-[14px] text-amber-400">★★★★★</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {r}
                </div>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "features") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="Capabilities"
          title="Everything you need to grow"
          subtitle="Built for speed and zero engineering overhead."
        >
          <div
            className={`grid gap-3.5 ${isMobile ? "grid-cols-1" : layout === "bento" ? "grid-cols-3" : layout === "alternating" || layout === "sticky-sidebar" ? "grid-cols-1" : "grid-cols-2"}`}
          >
            {[
              [
                "⚡",
                "Instant Funnels",
                "Build funnels in 2 clicks without SQL.",
              ],
              ["🛡️", "EU DSGVO Ready", "Zero third-party cookie trackers."],
              ["🔔", "Smart Alerts", "Instant Slack alerts on metric drops."],
              ["🔗", "Open Webhooks", "Stream events to CRM and billing."],
            ].map(([ic, t, d], i) => (
              <Card
                key={t}
                theme={theme}
                active={layout === "bento" && i === 0}
                className={`p-4 ${layout === "bento" && (i === 0 || i === 3) && !isMobile ? "col-span-2" : ""} ${layout === "alternating" ? "flex items-center justify-between gap-4" : "space-y-1.5"}`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center"
                    style={pillBox}
                  >
                    {ic}
                  </span>
                  <span className="text-[14px] font-bold">{t}</span>
                </div>
                <p
                  className="text-[12px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {d}
                </p>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "services") {
    const items = [
      {
        tag: "Audit",
        price: "$1,400",
        title: "UX & Funnel Audit",
        b: ["Heatmap review", "7-day roadmap"],
      },
      {
        tag: "Popular",
        price: "$3,200",
        title: "Design Sprint",
        b: ["UI system", "Interactive flows"],
      },
      {
        tag: "Scale",
        price: "$5,800",
        title: "Web Engineering",
        b: ["Next.js & TS", "Speed 99/100"],
      },
    ];
    if (mode === "carousel") {
      return (
        <div className="px-7 py-7 grid gap-6 items-center grid-cols-12">
          <div className={isMobile ? "col-span-12" : "col-span-4"}>
            <Heading
              theme={theme}
              eyebrow="Carousel"
              title="Tailored Services"
              subtitle="Swipe through core packages."
              align="left"
            />
            <div className="mt-4 flex gap-2">
              <span
                className="h-8 w-8 inline-flex items-center justify-center"
                style={{ ...pillBox, borderRadius: "999px" }}
              >
                ‹
              </span>
              <span
                className="h-8 w-8 inline-flex items-center justify-center"
                style={{
                  backgroundColor: theme.colors.primary,
                  color: theme.colors.onPrimary,
                  borderRadius: "999px",
                }}
              >
                ›
              </span>
            </div>
          </div>
          <div
            className={`${isMobile ? "col-span-12 grid-cols-1" : "col-span-8 grid-cols-2"} grid gap-3`}
          >
            {items.slice(0, 2).map((s, i) => (
              <Card
                key={s.title}
                theme={theme}
                active={i === 1}
                className="p-4 space-y-2.5"
              >
                <div className="flex justify-between text-[12px] font-bold">
                  <span style={{ color: theme.colors.accent }}>{s.tag}</span>
                  <span>{s.price}</span>
                </div>
                <div className="text-[15px] font-bold">{s.title}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {s.b.map((x) => (
                    <div key={x}>✓ {x}</div>
                  ))}
                </div>
                <Btn theme={theme} label="Book Now" small />
              </Card>
            ))}
          </div>
        </div>
      );
    }
    const cards = (
      <div className="space-y-4">
        <div
          className={`grid gap-3.5 ${stack ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {items.map((s, i) => (
            <Card
              key={s.title}
              theme={theme}
              active={i === 1}
              className="p-4 space-y-2.5"
              style={
                mode === "load-more" && i === 2 ? { opacity: 0.55 } : undefined
              }
            >
              <div className="flex justify-between text-[12px] font-bold">
                <span
                  className="px-2 py-0.5"
                  style={{ ...pillBox, color: theme.colors.primary }}
                >
                  {s.tag}
                </span>
                <span>{s.price}</span>
              </div>
              <div className="text-[15px] font-bold">{s.title}</div>
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                {s.b.map((x) => (
                  <div key={x}>✓ {x}</div>
                ))}
              </div>
              <Btn theme={theme} label="Select" small />
            </Card>
          ))}
        </div>
        {mode === "load-more" && (
          <div className="flex justify-center">
            <Btn theme={theme} label="Show More Services ↓" secondary small />
          </div>
        )}
      </div>
    );
    return (
      <div className="px-7 py-7">
        {mode === "load-more" ? (
          <div className="space-y-5">
            <Heading
              theme={theme}
              eyebrow="Load More Grid"
              title="Services & Packages"
              subtitle="Expandable cards grid."
            />
            {cards}
          </div>
        ) : (
          <SplitWrap
            theme={theme}
            layout={layout}
            isMobile={isMobile}
            eyebrow="Services"
            title="Solutions built for results"
            subtitle="Clear pricing and fast turnaround."
          >
            {cards}
          </SplitWrap>
        )}
      </div>
    );
  }

  if (block.type === "steps") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="How It Works"
          title="Live in 4 steps"
          subtitle="No warehouse migrations required."
        >
          <div
            className={`grid gap-3 ${stack ? "grid-cols-1" : "grid-cols-4"}`}
          >
            {[
              ["01", "Connect", "2-min SDK"],
              ["02", "Map", "Auto events"],
              ["03", "Test", "Compare ROI"],
              ["04", "Scale", "Weekly digests"],
            ].map(([n, t, d]) => (
              <Card
                key={n}
                theme={theme}
                className={`p-4 ${layout === "alternating" ? "flex items-center gap-3" : "space-y-2"}`}
              >
                <span
                  className="inline-flex h-8 w-8 items-center justify-center text-[12px] font-bold shrink-0"
                  style={{
                    backgroundColor: theme.colors.primary,
                    color: theme.colors.onPrimary,
                    borderRadius: theme.shape.radiusBtn,
                  }}
                >
                  {n}
                </span>
                <div>
                  <div className="text-[14px] font-bold">{t}</div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {d}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "tabs") {
    const tabs = [
      [
        "Analytics",
        "Real-Time Product Funnel",
        "Inspect every drop-off stage across cohorts.",
      ],
      [
        "Automation",
        "Trigger Smart Workflows",
        "Send Slack alerts when milestones hit.",
      ],
      [
        "Security",
        "Enterprise Compliance",
        "SOC2 Type II and EU data residency.",
      ],
    ];
    const [lbl, tTitle, tDesc] = tabs[activeTab % 3];
    const side = mode === "tabs-side" && !isMobile;
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow={lbl}
          title="Explore every module"
          subtitle="Click tabs in preview to test."
        />
        <div
          className={`grid gap-4 ${side ? "grid-cols-12 items-start" : "grid-cols-1"}`}
        >
          <div
            className={`flex gap-2 ${side ? "col-span-4 flex-col" : "justify-center flex-wrap"}`}
          >
            {tabs.map(([name], i) => {
              const act = activeTab % 3 === i;
              return (
                <button
                  key={name}
                  type="button"
                  disabled={!interactive}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTab(i);
                  }}
                  className="px-3.5 py-2 text-[12px] font-semibold text-left cursor-pointer"
                  style={{
                    backgroundColor: act
                      ? theme.colors.primary
                      : theme.colors.surface,
                    color: act ? theme.colors.onPrimary : theme.colors.text,
                    border: `1px solid ${act ? theme.colors.primary : theme.colors.border}`,
                    borderRadius: theme.shape.radiusBtn,
                  }}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <Card
            theme={theme}
            active
            className={`p-6 space-y-3 ${side ? "col-span-8" : ""}`}
          >
            <div className="text-[18px] font-bold">{tTitle}</div>
            <p
              className="text-[13px]"
              style={{ color: theme.colors.textMuted }}
            >
              {tDesc}
            </p>
            <Btn theme={theme} label="Try Module" small />
          </Card>
        </div>
      </div>
    );
  }

  if (block.type === "cases") {
    const cases = [
      ["SaaS", "FinCore Treasury", "+44% activation"],
      ["Web", "Nordic Studio", "0.8s LCP"],
      ["Brand", "Apex Health", "2.6× bookings"],
    ];
    if (mode === "double-slider") {
      const [tag, title, m] = cases[activeSlide % 3];
      return (
        <div className="px-7 py-7 space-y-4">
          <Heading
            theme={theme}
            eyebrow="Thumbs Gallery"
            title="Featured Cases"
            subtitle="Spotlight synced with thumbnail strip."
          />
          <Card
            theme={theme}
            active
            className="p-6 flex items-center justify-between gap-4"
          >
            <div>
              <span
                className="text-[11px] font-bold"
                style={{ color: theme.colors.primary }}
              >
                {tag}
              </span>
              <div className="text-[20px] font-bold">{title}</div>
              <div
                className="text-[12px]"
                style={{ color: theme.colors.accent }}
              >
                {m}
              </div>
            </div>
            <div
              className="h-20 w-40 flex items-center justify-center text-[11px]"
              style={pillBox}
            >
              Slide #{(activeSlide % 3) + 1}
            </div>
          </Card>
          <div className="grid grid-cols-3 gap-2">
            {cases.map(([, t], i) => (
              <button
                key={t}
                type="button"
                disabled={!interactive}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSlide(i);
                }}
                className="p-2 text-left text-[11px] font-bold cursor-pointer"
                style={{
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.shape.radiusBtn,
                  border: `2px solid ${activeSlide % 3 === i ? theme.colors.primary : theme.colors.border}`,
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      );
    }
    const isPopup = mode === "gallery-popup" || mode === "gallery-slider-popup";
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow={
            mode.includes("slider") ? "Filter Slider" : "Filterable Cases"
          }
          title="Recent Client Work"
          subtitle="Filter tabs + project cards."
        />
        <div className="flex justify-center gap-2">
          {["All", "SaaS", "Web", "Brand"].map((c, i) => (
            <span
              key={c}
              className="px-3 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor:
                  i === 0 ? theme.colors.primary : theme.colors.surface,
                color: i === 0 ? theme.colors.onPrimary : theme.colors.text,
                border: `1px solid ${i === 0 ? theme.colors.primary : theme.colors.border}`,
                borderRadius: theme.shape.radiusBtn,
              }}
            >
              {c}
            </span>
          ))}
        </div>
        <div
          className={`grid gap-3.5 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {cases.map(([tag, title, m]) => (
            <Card key={title} theme={theme} className="p-3.5 space-y-2">
              <div
                className="h-24 flex items-center justify-center relative text-[11px]"
                style={{ ...pillBox, color: theme.colors.textMuted }}
              >
                Preview{" "}
                {isPopup && (
                  <span
                    className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 text-[10px]"
                    style={inputBox}
                  >
                    🔍 Lightbox
                  </span>
                )}
              </div>
              <div className="flex justify-between text-[11px]">
                <span style={{ color: theme.colors.primary }}>{tag}</span>
                <span style={{ color: theme.colors.accent }}>{m}</span>
              </div>
              <div className="text-[14px] font-bold">{title}</div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "video") {
    if (mode === "video-slider") {
      return (
        <div className="px-7 py-7 space-y-5">
          <Heading
            theme={theme}
            eyebrow="Video Slider"
            title="Customer Video Stories"
            subtitle="Carousel of video cards."
          />
          <div
            className={`grid gap-3.5 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {[
              "Product Tour (2:15)",
              "Founder Story (1:40)",
              "Setup Guide (3:05)",
            ].map((l, i) => (
              <Card
                key={l}
                theme={theme}
                active={i === 1}
                className="p-3 space-y-2"
              >
                <div
                  className="h-28 flex items-center justify-center"
                  style={pillBox}
                >
                  <span
                    className="h-10 w-10 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: theme.colors.primary,
                      color: theme.colors.onPrimary,
                    }}
                  >
                    ▶
                  </span>
                </div>
                <div className="text-[12px] font-semibold">{l}</div>
              </Card>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow={mode === "video-plyr" ? "Plyr Player" : "YouTube Video"}
          title="See PulseGrid in action"
          subtitle="2-minute walkthrough."
        >
          <Card theme={theme} active className="p-3 space-y-2">
            <div
              className="h-44 flex items-center justify-center"
              style={pillBox}
            >
              <span
                className="h-12 w-12 rounded-full flex items-center justify-center text-[16px]"
                style={{
                  backgroundColor: theme.colors.primary,
                  color: theme.colors.onPrimary,
                }}
              >
                ▶
              </span>
            </div>
            {mode === "video-plyr" && (
              <div
                className="flex items-center gap-3 px-3 py-1.5 text-[11px]"
                style={{ ...pillBox, color: theme.colors.textMuted }}
              >
                <span>▶</span>
                <div
                  className="flex-1 h-1.5 rounded-full"
                  style={{ backgroundColor: theme.colors.border }}
                >
                  <div
                    className="h-full w-2/5 rounded-full"
                    style={{ backgroundColor: theme.colors.primary }}
                  />
                </div>
                <span>01:12 / 02:45</span>
              </div>
            )}
          </Card>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "pricing") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="Pricing"
          title="Plans that scale with you"
          subtitle="14-day free trial."
        >
          <div
            className={`grid gap-3.5 ${stack ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {[
              {
                n: "Starter",
                p: "$19/mo",
                pop: false,
                b: ["3 seats", "100k events"],
              },
              {
                n: "Pro",
                p: "$49/mo",
                pop: true,
                b: ["Unlimited seats", "1M events"],
              },
              {
                n: "Enterprise",
                p: "Custom",
                pop: false,
                b: ["SAML SSO", "24/7 SLA"],
              },
            ].map((p) => (
              <Card
                key={p.n}
                theme={theme}
                active={p.pop}
                className={`p-4 ${layout === "alternating" ? "flex items-center justify-between gap-4" : "space-y-2.5"}`}
              >
                <div>
                  <div className="text-[14px] font-bold">
                    {p.n}
                    {p.pop ? " ★" : ""}
                  </div>
                  <div className="text-[20px] font-bold">{p.p}</div>
                </div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {p.b.map((x) => (
                    <div key={x}>✓ {x}</div>
                  ))}
                </div>
                <Btn
                  theme={theme}
                  label={p.pop ? "Start Trial" : "Choose"}
                  secondary={!p.pop}
                  small
                />
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "comparison") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="Comparison"
          title="Why teams switch"
          subtitle="PulseGrid vs legacy tools."
        >
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}
          >
            <Card theme={theme} active className="p-4 space-y-2">
              <div
                className="text-[15px] font-bold"
                style={{ color: theme.colors.primary }}
              >
                PulseGrid
              </div>
              {["2-minute setup", "Real-time alerts", "EU hosting"].map((x) => (
                <div key={x} className="text-[12px]">
                  <span style={{ color: theme.colors.success }}>✓</span> {x}
                </div>
              ))}
            </Card>
            <Card theme={theme} className="p-4 space-y-2">
              <div
                className="text-[15px] font-bold"
                style={{ color: theme.colors.textMuted }}
              >
                Legacy Tools
              </div>
              {["Manual tracking", "24h delayed data", "Cookie banners"].map(
                (x) => (
                  <div
                    key={x}
                    className="text-[12px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    <span style={{ color: theme.colors.error }}>✕</span> {x}
                  </div>
                ),
              )}
            </Card>
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "testimonials") {
    const rev = [
      [
        "We fixed a 22% onboarding drop-off on day one.",
        "Elena R.",
        "VP Product",
      ],
      ["Our designers and engineers open it daily.", "Marcus V.", "Founder"],
      ["Replaced three separate reporting scripts.", "Sarah C.", "Growth Lead"],
    ];
    if (mode === "center-slider") {
      return (
        <div className="px-7 py-7 space-y-5">
          <Heading
            theme={theme}
            eyebrow="Spotlight Slider"
            title="Trusted by teams"
            subtitle="Center-scaled active review."
          />
          <div
            className={`grid gap-3 items-center ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            {!isMobile && (
              <Card
                theme={theme}
                className="col-span-3 p-3.5 opacity-60 scale-95"
              >
                <div className="text-[11px] text-amber-400">★★★★★</div>
                <p className="text-[11px] mt-1">{rev[0][0]}</p>
              </Card>
            )}
            <Card
              theme={theme}
              active
              className={`${isMobile ? "" : "col-span-6"} p-5 space-y-2`}
            >
              <div className="text-[13px] text-amber-400">★★★★★</div>
              <p className="text-[14px] font-medium">
                &ldquo;{rev[1][0]}&rdquo;
              </p>
              <div className="text-[12px] font-bold">
                {rev[1][1]} · {rev[1][2]}
              </div>
            </Card>
            {!isMobile && (
              <Card
                theme={theme}
                className="col-span-3 p-3.5 opacity-60 scale-95"
              >
                <div className="text-[11px] text-amber-400">★★★★★</div>
                <p className="text-[11px] mt-1">{rev[2][0]}</p>
              </Card>
            )}
          </div>
        </div>
      );
    }
    if (mode === "carousel") {
      return (
        <div className="px-7 py-7 grid gap-6 items-center grid-cols-12">
          <div className={isMobile ? "col-span-12" : "col-span-4"}>
            <Heading
              theme={theme}
              eyebrow="Carousel"
              title="Customer Stories"
              subtitle="Split intro + reviews."
              align="left"
            />
          </div>
          <div
            className={`${isMobile ? "col-span-12 grid-cols-1" : "col-span-8 grid-cols-2"} grid gap-3`}
          >
            {rev.slice(0, 2).map(([q, a]) => (
              <Card key={a} theme={theme} className="p-4 space-y-2">
                <div className="text-[12px] text-amber-400">★★★★★</div>
                <p className="text-[12px]">&ldquo;{q}&rdquo;</p>
                <div className="text-[12px] font-bold">{a}</div>
              </Card>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={mode === "slider" ? "centered" : layout}
          isMobile={isMobile}
          eyebrow={mode === "slider" ? "Reviews Slider" : "Testimonials"}
          title="What customers say"
          subtitle="Verified production feedback."
        >
          <div
            className={`grid gap-3.5 ${stack ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {rev.map(([q, a, r]) => (
              <Card key={a} theme={theme} className="p-4 space-y-2">
                <div className="text-[12px] text-amber-400">★★★★★</div>
                <p className="text-[12px]">&ldquo;{q}&rdquo;</p>
                <div className="text-[12px] font-bold">
                  {a} ·{" "}
                  <span
                    className="font-normal"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {r}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "team") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="Our Team"
          title="Meet the experts"
          subtitle="Engineers and designers from top SaaS teams."
        >
          <div
            className={`grid gap-3.5 ${stack ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {[
              ["Alex Mercer", "Architect"],
              ["Hannah Klein", "Design Lead"],
              ["David Park", "ML Lead"],
            ].map(([n, r]) => (
              <Card
                key={n}
                theme={theme}
                className={`p-3.5 ${layout === "alternating" ? "flex items-center gap-3" : "space-y-2"}`}
              >
                <div
                  className={
                    layout === "alternating"
                      ? "h-12 w-12 flex items-center justify-center shrink-0"
                      : "h-20 flex items-center justify-center"
                  }
                  style={pillBox}
                >
                  👤
                </div>
                <div>
                  <div className="text-[14px] font-bold">{n}</div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.primary }}
                  >
                    {r}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "faq") {
    const faqs = [
      ["How fast is setup?", "Under 5 minutes with our snippet."],
      ["Can we cancel anytime?", "Yes, month-to-month billing."],
      [
        "Is it GDPR compliant?",
        "100% EU-hosted with zero third-party cookies.",
      ],
    ];
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow={
            mode === "tab-hover"
              ? "Hover Reveal"
              : mode === "tab-uno"
                ? "Single Tabs"
                : "Accordion"
          }
          title="FAQ"
          subtitle="Common questions answered."
        >
          <div className="space-y-2.5">
            {faqs.map(([q, a], i) => {
              const open = openFaq % 3 === i;
              return (
                <Card key={q} theme={theme} active={open} className="p-3.5">
                  <button
                    type="button"
                    disabled={!interactive}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenFaq(i);
                    }}
                    className="w-full flex justify-between text-left text-[13px] font-bold cursor-pointer"
                  >
                    <span>{q}</span>
                    <span style={{ color: theme.colors.primary }}>
                      {mode === "tab-hover"
                        ? open
                          ? "Hover ✓"
                          : "Hover"
                        : open
                          ? "−"
                          : "+"}
                    </span>
                  </button>
                  {open && (
                    <p
                      className="mt-2 text-[12px]"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {a}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "cta") {
    return (
      <div className="px-7 py-7">
        <Card theme={theme} active className="p-7 text-center space-y-4">
          <h4
            className="text-[25px] font-bold"
            style={{ fontFamily: theme.typography.fontDisplay }}
          >
            Ready to launch faster?
          </h4>
          <p className="text-[13px]" style={{ color: theme.colors.textMuted }}>
            Start your 14-day free trial or schedule a demo.
          </p>
          <div className="flex justify-center gap-3">
            <Btn
              theme={theme}
              label={
                mode === "modal-cta" ? "Open Booking Modal" : "Start Free Trial"
              }
            />
            {mode !== "modal-cta" && (
              <Btn theme={theme} label="Talk to Sales" secondary />
            )}
          </div>
          {mode === "modal-cta" && (
            <div
              className="mx-auto max-w-[260px] p-2.5 text-[11px]"
              style={{
                ...inputBox,
                borderStyle: "dashed",
                borderColor: theme.colors.primary,
              }}
            >
              Popup Modal Attached ✕
            </div>
          )}
        </Card>
      </div>
    );
  }

  // contact
  const form = (
    <Card theme={theme} active className="p-5 space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="px-3 py-2 text-[11px]" style={inputBox}>
          Full Name
        </div>
        <div className="px-3 py-2 text-[11px]" style={inputBox}>
          Work Email
        </div>
      </div>
      {mode === "request-card" && (
        <div className="px-3 py-2 text-[11px]" style={inputBox}>
          Phone Number
        </div>
      )}
      <div className="px-3 py-2 h-14 text-[11px]" style={inputBox}>
        Message...
      </div>
      <Btn theme={theme} label="Send Request" />
    </Card>
  );
  if (mode === "split-contacts") {
    return (
      <div className="px-7 py-7 grid gap-6 items-start grid-cols-12">
        <div className={`${isMobile ? "col-span-12" : "col-span-5"} space-y-3`}>
          <Heading
            theme={theme}
            eyebrow="Direct Contacts"
            title="Get in touch"
            subtitle="Reply within 2 hours."
            align="left"
          />
          <Card theme={theme} className="p-4 space-y-1.5 text-[12px]">
            <div>📞 +1 415 555-0192</div>
            <div>✉️ hello@pulse.io</div>
            <div>📍 San Francisco</div>
          </Card>
        </div>
        <div className={isMobile ? "col-span-12" : "col-span-7"}>{form}</div>
      </div>
    );
  }
  if (mode === "contact-form") {
    return (
      <div className="px-7 py-7 max-w-[640px] mx-auto space-y-5">
        <Heading
          theme={theme}
          eyebrow="Contact Form"
          title="Start a conversation"
          subtitle="We reply within 2 hours."
        />
        {form}
      </div>
    );
  }
  return (
    <div className="px-7 py-7">
      <SplitWrap
        theme={theme}
        layout={layout}
        isMobile={isMobile}
        eyebrow={mode === "request-card" ? "Request Card" : "Contact"}
        title="Book a consultation"
        subtitle="Get a tailored roadmap."
        showCta={false}
      >
        {form}
      </SplitWrap>
    </div>
  );
}

function ScaledStage({
  block,
  theme,
  device,
  interactive,
  activeSlide,
  setActiveSlide,
  activeTab,
  setActiveTab,
  openFaq,
  setOpenFaq,
}: {
  block: BlueprintBlockItem;
  theme: ThemeMapping;
  device: PreviewDevice;
  interactive: boolean;
  activeSlide: number;
  setActiveSlide: React.Dispatch<React.SetStateAction<number>>;
  activeTab: number;
  setActiveTab: React.Dispatch<React.SetStateAction<number>>;
  openFaq: number;
  setOpenFaq: React.Dispatch<React.SetStateAction<number>>;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const virtualWidth = device === "mobile" ? 375 : 1040;
  const [outerWidth, setOuterWidth] = useState(360);
  const [innerHeight, setInnerHeight] = useState(240);

  useEffect(() => {
    const outerEl = outerRef.current;
    const innerEl = innerRef.current;
    if (!outerEl || !innerEl || typeof ResizeObserver === "undefined") return;
    const update = () => {
      if (outerEl.clientWidth > 0) setOuterWidth(outerEl.clientWidth);
      const ih = innerEl.scrollHeight || innerEl.offsetHeight;
      if (ih > 0) setInnerHeight(ih);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outerEl);
    ro.observe(innerEl);
    return () => ro.disconnect();
  }, [block, device, theme]);

  const scale = Math.min(1, Math.max(0.18, outerWidth / virtualWidth));
  const scaledHeight = Math.max(36, Math.round(innerHeight * scale));

  return (
    <div
      ref={outerRef}
      className="relative w-full overflow-hidden"
      style={{ height: `${scaledHeight}px` }}
    >
      <div
        ref={innerRef}
        style={{
          width: `${virtualWidth}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <div
          style={{
            backgroundColor: theme.colors.bg,
            color: theme.colors.text,
            fontFamily: theme.typography.fontBody,
          }}
        >
          <SectionMarkupPreview
            block={block}
            theme={theme}
            isMobile={device === "mobile"}
            activeSlide={activeSlide}
            setActiveSlide={setActiveSlide}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            openFaq={openFaq}
            setOpenFaq={setOpenFaq}
            interactive={interactive}
          />
        </div>
      </div>
    </div>
  );
}

export function SectionLivePreview({ block, theme }: SectionLivePreviewProps) {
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

  useEffect(() => {
    if (!isZoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsZoomed(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [isZoomed]);

  const catalogMeta = useMemo(
    () => LANDING_BLOCK_CATALOG.find((item) => item.type === block.type),
    [block.type],
  );
  const badges = useMemo(() => getSummaryBadges(block), [block]);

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
          <div className="flex rounded-md border border-white/10 bg-black/40 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              title="Desktop (1040px)"
              className={`px-1.5 py-0.5 rounded cursor-pointer ${device === "desktop" ? "bg-indigo-500 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
            >
              🖥
            </button>
            <button
              type="button"
              onClick={() => setDevice("mobile")}
              title="Mobile (375px)"
              className={`px-1.5 py-0.5 rounded cursor-pointer ${device === "mobile" ? "bg-indigo-500 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
            >
              📱
            </button>
          </div>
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
          <ScaledStage
            block={block}
            theme={theme}
            device={device}
            interactive
            activeSlide={activeSlide}
            setActiveSlide={setActiveSlide}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            openFaq={openFaq}
            setOpenFaq={setOpenFaq}
          />
        </div>
      </div>

      {isZoomed &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setIsZoomed(false)}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[1080px] max-h-[90vh] flex flex-col rounded-2xl border border-white/15 bg-[#0d111a] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-white">
                    {catalogMeta?.label ?? block.type} — Live Preview
                  </span>
                  <span className="rounded border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[11px] text-indigo-200">
                    Тема: {theme.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setDevice("desktop")}
                      className={`px-2.5 py-1 rounded cursor-pointer ${device === "desktop" ? "bg-indigo-500 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
                    >
                      🖥 Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevice("mobile")}
                      className={`px-2.5 py-1 rounded cursor-pointer ${device === "mobile" ? "bg-indigo-500 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
                    >
                      📱 Mobile
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsZoomed(false)}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    Закрыть (Esc)
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto p-6 bg-[#060910]">
                <div
                  className={`mx-auto overflow-hidden rounded-xl border border-white/15 shadow-2xl ${
                    device === "mobile" ? "w-[375px]" : "w-full max-w-[1040px]"
                  }`}
                >
                  <ScaledStage
                    block={block}
                    theme={theme}
                    device={device}
                    interactive
                    activeSlide={activeSlide}
                    setActiveSlide={setActiveSlide}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    openFaq={openFaq}
                    setOpenFaq={setOpenFaq}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export interface FullPageLivePreviewProps {
  blueprint: BlueprintBlockItem[];
  selectedBlockUid: string | null;
  theme: ThemeMapping;
  onSelectBlock: (uid: string) => void;
  onMoveBlock?: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock?: (uid: string) => void;
}

function FullPageScaledStage({
  blueprint,
  selectedBlockUid,
  theme,
  device,
  onSelectBlock,
  onMoveBlock,
  onRemoveBlock,
}: {
  blueprint: BlueprintBlockItem[];
  selectedBlockUid: string | null;
  theme: ThemeMapping;
  device: PreviewDevice;
  onSelectBlock: (uid: string) => void;
  onMoveBlock?: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock?: (uid: string) => void;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const virtualWidth = device === "mobile" ? 375 : 1040;
  const [outerWidth, setOuterWidth] = useState(virtualWidth);
  const [innerHeight, setInnerHeight] = useState(400);
  const [slidesByUid, setSlidesByUid] = useState<Record<string, number>>({});
  const [tabsByUid, setTabsByUid] = useState<Record<string, number>>({});
  const [faqsByUid, setFaqsByUid] = useState<Record<string, number>>({});

  const catalogMap = useMemo(() => {
    const map = new Map<string, (typeof LANDING_BLOCK_CATALOG)[number]>();
    for (const item of LANDING_BLOCK_CATALOG) map.set(item.type, item);
    return map;
  }, []);

  useEffect(() => {
    const outerEl = outerRef.current;
    const innerEl = innerRef.current;
    if (!outerEl || !innerEl || typeof ResizeObserver === "undefined") return;
    const update = () => {
      if (outerEl.clientWidth > 0) setOuterWidth(outerEl.clientWidth);
      const ih = innerEl.scrollHeight || innerEl.offsetHeight;
      if (ih > 0) setInnerHeight(ih);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outerEl);
    ro.observe(innerEl);
    return () => ro.disconnect();
  }, [blueprint, device, theme]);

  const scale = Math.min(1, Math.max(0.2, outerWidth / virtualWidth));
  const scaledHeight = Math.max(120, Math.round(innerHeight * scale));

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

  return (
    <div
      ref={outerRef}
      className="relative w-full overflow-hidden"
      style={{ height: `${scaledHeight}px` }}
    >
      <div
        ref={innerRef}
        style={{
          width: `${virtualWidth}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          backgroundColor: theme.colors.bg,
          color: theme.colors.text,
          fontFamily: theme.typography.fontBody,
        }}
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
                isMobile={device === "mobile"}
                activeSlide={slidesByUid[block.uid] ?? 0}
                setActiveSlide={makeSetter(block.uid, setSlidesByUid)}
                activeTab={tabsByUid[block.uid] ?? 0}
                setActiveTab={makeSetter(block.uid, setTabsByUid)}
                openFaq={faqsByUid[block.uid] ?? 0}
                setOpenFaq={makeSetter(block.uid, setFaqsByUid)}
                interactive
              />

              {/* Floating section label + quick actions */}
              <div
                className={`pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between transition-opacity ${
                  isSelected
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                }`}
              >
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm shadow">
                  <span className="font-mono text-indigo-300">
                    #{index + 1}
                  </span>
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
      </div>
    </div>
  );
}

export function FullPageLivePreview({
  blueprint,
  selectedBlockUid,
  theme,
  onSelectBlock,
  onMoveBlock,
  onRemoveBlock,
}: FullPageLivePreviewProps) {
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    if (!isZoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsZoomed(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [isZoomed]);

  return (
    <section className="rounded-xl border border-indigo-400/25 bg-[#070a12] overflow-hidden shadow-inner">
      {/* Toolbar */}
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
          <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              className={`px-2 py-0.5 rounded cursor-pointer transition ${
                device === "desktop"
                  ? "bg-indigo-500 text-white font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              🖥 Desktop
            </button>
            <button
              type="button"
              onClick={() => setDevice("mobile")}
              className={`px-2 py-0.5 rounded cursor-pointer transition ${
                device === "mobile"
                  ? "bg-indigo-500 text-white font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              📱 Mobile
            </button>
          </div>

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

      {/* Body */}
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
                ? "w-[375px] max-w-full"
                : "w-full max-w-[1040px]"
            }`}
          >
            <FullPageScaledStage
              blueprint={blueprint}
              selectedBlockUid={selectedBlockUid}
              theme={theme}
              device={device}
              onSelectBlock={onSelectBlock}
              onMoveBlock={onMoveBlock}
              onRemoveBlock={onRemoveBlock}
            />
          </div>
        )}
      </div>

      {/* Fullscreen Modal */}
      {isZoomed &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setIsZoomed(false)}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[1120px] max-h-[92vh] flex flex-col rounded-2xl border border-white/15 bg-[#0d111a] shadow-2xl overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-white">
                    Вся страница целиком — Live Preview ({blueprint.length}{" "}
                    блоков)
                  </span>
                  <span className="rounded border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[11px] text-indigo-200">
                    Тема: {theme.name}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setDevice("desktop")}
                      className={`px-2.5 py-1 rounded cursor-pointer ${
                        device === "desktop"
                          ? "bg-indigo-500 text-white font-semibold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      🖥 Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevice("mobile")}
                      className={`px-2.5 py-1 rounded cursor-pointer ${
                        device === "mobile"
                          ? "bg-indigo-500 text-white font-semibold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      📱 Mobile
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsZoomed(false)}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    Закрыть (Esc)
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto p-6 bg-[#060910]">
                <div
                  className={`mx-auto overflow-hidden rounded-xl border border-white/15 shadow-2xl ${
                    device === "mobile" ? "w-[375px]" : "w-full max-w-[1040px]"
                  }`}
                >
                  <FullPageScaledStage
                    blueprint={blueprint}
                    selectedBlockUid={selectedBlockUid}
                    theme={theme}
                    device={device}
                    onSelectBlock={onSelectBlock}
                    onMoveBlock={onMoveBlock}
                    onRemoveBlock={onRemoveBlock}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
