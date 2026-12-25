"use client";
import React from "react";
import { DEFAULT_HEADER_OPTIONS } from "@/actions/ai/builders/header/headerTemplateBuilder";
import { DEFAULT_FOOTER_OPTIONS } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import { Btn, Card, Heading, type SectionPreviewRenderProps } from "./previewPrimitives";

export function ChromeSectionsPreview({
  block,
  theme,
  density = "rich",
  isMobile,
  activeSlide,
  setActiveSlide,
  interactive,
  pillBox,
  inputBox,
}: SectionPreviewRenderProps): React.ReactNode {
  const layout = block.layoutVariant ?? "auto";
  const mode = block.displayMode ?? "default";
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
      <Card
        theme={theme}
        active
        className={`${density === "maximal" ? "p-5 space-y-3.5" : "p-4 space-y-3"}`}
        style={
          density === "maximal"
            ? {
                borderColor: theme.colors.primary,
                boxShadow: `0 22px 50px -16px ${theme.colors.primary}55`,
              }
            : undefined
        }
      >
        <div className="flex justify-between items-center text-[11px]">
          <span style={{ color: theme.colors.textMuted }}>Monthly Revenue</span>
          <div className="flex items-center gap-1.5">
            {density === "maximal" && (
              <span
                className="px-1.5 py-0.5 text-[9px] font-mono font-bold"
                style={{
                  ...pillBox,
                  color: theme.colors.primary,
                  borderColor: theme.colors.primary,
                }}
              >
                ● Live
              </span>
            )}
            <span className="font-bold" style={{ color: theme.colors.success }}>
              +38.4%
            </span>
          </div>
        </div>
        <div className={density === "maximal" ? "text-[28px] font-extrabold" : "text-[24px] font-bold"}>
          $148,920
        </div>
        <div className={`grid grid-cols-6 items-end gap-2 ${density === "maximal" ? "h-28" : "h-20"}`}>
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
      const isSliderCentered = layout === "centered";
      const isSliderRight = layout === "split-right";
      const isSliderFloating = layout === "floating-card";

      const slideCopy = (
        <div className={isSliderCentered ? "text-center max-w-[540px] mx-auto" : ""}>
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
          <div
            className={`mt-5 flex flex-wrap gap-2.5 ${
              isSliderCentered ? "justify-center" : ""
            }`}
          >
            <Btn theme={theme} label="Start Free Trial" />
            <Btn theme={theme} label="Watch Demo" secondary />
          </div>
        </div>
      );

      const slideFooter = (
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
      );

      const slideBody = isSliderCentered ? (
        <div className="space-y-5">
          {slideCopy}
          {density !== "clean" && <div className="max-w-[440px] mx-auto">{chart}</div>}
        </div>
      ) : (
        <div
          className={`grid gap-6 items-center ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <div
            className={`${isMobile ? "" : "col-span-7"} ${
              !isMobile && isSliderRight ? "order-2" : "order-1"
            }`}
          >
            {slideCopy}
          </div>
          <div
            className={`${isMobile ? "" : "col-span-5"} ${
              !isMobile && isSliderRight ? "order-1" : "order-2"
            }`}
          >
            {chart}
          </div>
        </div>
      );

      return (
        <div
          className="px-7 py-8"
          style={
            isSliderFloating
              ? {
                  background: `linear-gradient(135deg, ${theme.colors.primary}18, ${theme.colors.surfaceAlt})`,
                }
              : undefined
          }
        >
          <Card
            theme={theme}
            active
            className={isSliderFloating ? "p-8 max-w-[92%] mx-auto" : "p-7"}
            style={
              isSliderFloating
                ? {
                    borderColor: theme.colors.primary,
                    boxShadow: `0 20px 44px -16px ${theme.colors.primary}44`,
                  }
                : undefined
            }
          >
            {slideBody}
            {slideFooter}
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
          {density === "maximal" && (
            <div
              className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-medium"
              style={{
                ...pillBox,
                borderColor: `${theme.colors.primary}66`,
                color: theme.colors.text,
              }}
            >
              <span>★★★★★</span>
              <span>Trusted by 2,400+ teams</span>
            </div>
          )}
          <div className="mt-5">{metrics}</div>
        </div>
        {density !== "clean" && (
          <div
            className={`${isMobile ? "" : "col-span-5"} ${!isMobile && rev ? "order-1" : "order-2"}`}
          >
            {chart}
          </div>
        )}
      </div>
    );
    return (
      <div className={`px-7 ${density === "maximal" ? "py-11" : density === "clean" ? "py-5" : "py-8"}`}>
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

  if (block.type === "logos") {
    const brands = [
      ["LinearScale", "SaaS"],
      ["Northwind", "Fintech"],
      ["VertexLab", "AI"],
      ["CloudForge", "DevTools"],
      ["NovaHealth", "MedTech"],
      ["AuraRetail", "E-com"],
    ];
    const logoPool = [
      "/demo/group-1.svg",
      "/demo/group-2.svg",
      "/demo/group-3.svg",
      "/demo/group-5.svg",
      "/demo/group-6.svg",
      "/demo/group-7.svg",
    ];
    const isMarquee = mode === "logos-marquee";
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow={isMarquee ? "Ticker Marquee" : "Trusted By"}
          title="Trusted by fast-growing teams"
          subtitle="Powering product, growth, and ops workflows."
        />
        {isMarquee ? (
          <div className="flex items-center gap-3 overflow-hidden">
            {brands.slice(0, isMobile ? 2 : 5).map(([name, tag], idx) => (
              <Card
                key={name}
                theme={theme}
                className="px-3.5 py-2.5 flex items-center gap-2.5 shrink-0"
              >
                <span
                  className="inline-flex h-8 w-8 items-center justify-center p-1 shrink-0"
                  style={pillBox}
                >
                  <img
                    src={logoPool[idx % logoPool.length]}
                    alt={name}
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="text-[12px] font-bold whitespace-nowrap">
                  {name}
                </span>
                <span
                  className="px-1.5 py-0.5 text-[9px] font-mono shrink-0"
                  style={{ ...pillBox, color: theme.colors.primary }}
                >
                  {tag}
                </span>
              </Card>
            ))}
          </div>
        ) : (
          <div
            className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {brands.map(([name, tag], idx) => (
              <Card
                key={name}
                theme={theme}
                className="px-3.5 py-3 flex items-center gap-3 text-left"
              >
                <span
                  className="inline-flex h-10 w-10 items-center justify-center p-1.5 shrink-0"
                  style={pillBox}
                >
                  <img
                    src={logoPool[idx % logoPool.length]}
                    alt={name}
                    className="h-full w-full object-contain"
                  />
                </span>
                <div className="min-w-0">
                  <div className="text-[12px] font-bold truncate">{name}</div>
                  <div
                    className="text-[10px] font-mono truncate"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {tag}
                  </div>
                </div>
              </Card>
            ))}
          </div>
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

  return null;
}
