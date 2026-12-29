"use client";
import React, { useState } from "react";
import { Btn, Card, Heading, SplitWrap, type SectionPreviewRenderProps } from "./previewPrimitives";

export function InteractiveSectionsPreview({
  block,
  theme,
  isMobile,
  activeSlide,
  setActiveSlide,
  activeTab,
  setActiveTab,
  interactive,
  pillBox,
  inputBox,
}: SectionPreviewRenderProps): React.ReactNode {
  const [calcSeats, setCalcSeats] = useState(8);
  const [calcEvents, setCalcEvents] = useState(80);
  const layout = block.layoutVariant ?? "auto";
  const mode = block.displayMode ?? "default";
  const stack = isMobile || layout === "alternating" || layout === "sticky-sidebar";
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

  if (block.type === "blog") {
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Resources"
          title="Latest guides from our team"
          subtitle="Playbooks on conversion and product design."
        />
        <div
          className={`grid gap-3.5 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {[
            [
              "Conversion",
              "6 min read",
              "How section rhythm lifts scroll depth",
            ],
            ["Design", "5 min read", "Unified CSS tokens cut iteration time"],
            [
              "Case Study",
              "4 min read",
              "Interactive ROI calculators vs forms",
            ],
          ].map(([cat, read, title]) => (
            <Card key={title} theme={theme} className="overflow-hidden">
              <div
                className="h-20 flex items-center justify-center text-[11px]"
                style={{
                  backgroundColor: theme.colors.surfaceAlt,
                  color: theme.colors.textMuted,
                  borderBottom: `1px solid ${theme.colors.border}`,
                }}
              >
                Cover Image
              </div>
              <div className="p-3.5 space-y-1.5">
                <div className="flex justify-between text-[10px] font-mono">
                  <span style={{ color: theme.colors.primary }}>{cat}</span>
                  <span style={{ color: theme.colors.textMuted }}>{read}</span>
                </div>
                <div className="text-[13px] font-bold leading-snug">
                  {title}
                </div>
                <div
                  className="text-[11px] font-semibold pt-1"
                  style={{ color: theme.colors.primary }}
                >
                  Read Article →
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "pricing") {
    if (mode === "feature-matrix") {
      return (
        <div className="px-7 py-7 space-y-5">
          <Heading
            theme={theme}
            eyebrow="Comparison Matrix"
            title="Compare every plan feature"
            subtitle="Transparent limits across Starter, Pro & Enterprise."
          />
          <Card theme={theme} className="overflow-hidden">
            <div
              className="grid grid-cols-4 text-[12px] font-bold p-3"
              style={{
                backgroundColor: theme.colors.surfaceAlt,
                borderBottom: `1px solid ${theme.colors.border}`,
              }}
            >
              <div>Features</div>
              <div className="text-center">Starter ($19)</div>
              <div
                className="text-center"
                style={{ color: theme.colors.primary }}
              >
                Pro ($49)
              </div>
              <div className="text-center">Enterprise</div>
            </div>
            {[
              ["Funnel Analytics", "✓", "✓", "✓"],
              ["React + Tailwind Export", "—", "✓", "✓"],
              ["Custom SAML SSO", "—", "—", "✓"],
              ["24/7 Priority SLA", "—", "✓", "✓"],
            ].map(([f, a, b, c]) => (
              <div
                key={f}
                className="grid grid-cols-4 text-[11px] px-3 py-2.5"
                style={{ borderBottom: `1px solid ${theme.colors.border}` }}
              >
                <div className="font-medium">{f}</div>
                <div className="text-center">{a}</div>
                <div
                  className="text-center font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {b}
                </div>
                <div className="text-center">{c}</div>
              </div>
            ))}
          </Card>
        </div>
      );
    }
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

  if (block.type === "calculator") {
    if (mode === "calculator-estimator") {
      const estPages = Math.max(1, Math.min(25, Math.round(calcSeats / 2)));
      const estIntegrations = Math.min(10, Math.round(calcEvents / 80));
      const estTotal = estPages * 150 + estIntegrations * 250 + 400;
      const estDays = 3 + estPages + estIntegrations * 2;
      return (
        <div className="px-7 py-7 space-y-5">
          <Heading
            theme={theme}
            eyebrow="Project Estimator"
            title="Estimate Your Project Cost & Timeline"
            subtitle="Configure the scope and features you need to get an instant transparent quote."
          />
          <div
            className={`grid gap-4 items-stretch ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            <Card
              theme={theme}
              className={`${isMobile ? "" : "col-span-7"} p-5 space-y-3.5`}
            >
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px] font-bold">
                  <span>Pages / Screens</span>
                  <span style={{ color: theme.colors.primary }}>
                    {estPages} pages
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={calcSeats}
                  disabled={!interactive}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setCalcSeats(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px] font-bold">
                  <span>API & Service Integrations</span>
                  <span style={{ color: theme.colors.primary }}>
                    {estIntegrations} items
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={500}
                  step={10}
                  value={calcEvents}
                  disabled={!interactive}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setCalcEvents(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {[
                  ["✓ Custom UI/UX", "+$400"],
                  ["✓ CMS & SEO", "+$200"],
                ].map(([label, price]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold"
                    style={pillBox}
                  >
                    <span>{label}</span>
                    <span style={{ color: theme.colors.primary }}>{price}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card
              theme={theme}
              active
              className={`${isMobile ? "" : "col-span-5"} p-5 flex flex-col justify-between gap-2.5`}
            >
              <div
                className="text-[11px] font-mono uppercase"
                style={{ color: theme.colors.textMuted }}
              >
                Estimated Project Cost
              </div>
              <div
                className="text-[32px] font-extrabold tabular-nums"
                style={{ color: theme.colors.primary }}
              >
                ${estTotal}
              </div>
              <span
                className="self-start px-2.5 py-1 text-[11px] font-mono font-bold"
                style={pillBox}
              >
                Timeline: ~{estDays} days
              </span>
              <Btn theme={theme} label="Book Discovery Call" small />
            </Card>
          </div>
        </div>
      );
    }

    if (mode === "calculator-ads") {
      const budget = calcSeats * 250;
      const leads = Math.floor(budget / 25);
      const deals = Math.round(leads * 0.15);
      const revenue = deals * (calcEvents * 10);
      const roas = budget > 0 ? (revenue / budget).toFixed(1) : "0";
      return (
        <div className="px-7 py-7 space-y-5">
          <Heading
            theme={theme}
            eyebrow="ROAS Forecaster"
            title="Calculate Your Ad Campaign Return"
            subtitle="Model your monthly leads, closed deals, and projected ROAS based on your ad spend."
          />
          <div
            className={`grid gap-4 items-stretch ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            <Card
              theme={theme}
              className={`${isMobile ? "" : "col-span-7"} p-5 space-y-4`}
            >
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px] font-bold">
                  <span>Monthly Ad Budget</span>
                  <span style={{ color: theme.colors.primary }}>
                    ${budget}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={calcSeats}
                  disabled={!interactive}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setCalcSeats(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px] font-bold">
                  <span>Average Deal Size</span>
                  <span style={{ color: theme.colors.primary }}>
                    ${calcEvents * 10}
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={500}
                  step={10}
                  value={calcEvents}
                  disabled={!interactive}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setCalcEvents(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </Card>
            <Card
              theme={theme}
              active
              className={`${isMobile ? "" : "col-span-5"} p-5 flex flex-col justify-between gap-3`}
            >
              <div
                className="text-[11px] font-mono uppercase"
                style={{ color: theme.colors.textMuted }}
              >
                Projected Monthly Revenue
              </div>
              <div
                className="text-[30px] font-extrabold tabular-nums"
                style={{ color: theme.colors.primary }}
              >
                ${revenue.toLocaleString("en-US")}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  ["Leads", String(leads)],
                  ["Deals", String(deals)],
                  ["ROAS", `${roas}x`],
                ].map(([lbl, val]) => (
                  <div
                    key={lbl}
                    className="p-2 text-center"
                    style={pillBox}
                  >
                    <div
                      className="text-[9px]"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {lbl}
                    </div>
                    <div className="text-[12px] font-bold">{val}</div>
                  </div>
                ))}
              </div>
              <Btn theme={theme} label="Launch My Campaign" small />
            </Card>
          </div>
        </div>
      );
    }

    const estimatedTotal = Math.round(49 + calcSeats * 12 + calcEvents * 1.5);
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Interactive Estimator"
          title="Estimate your monthly plan"
          subtitle="Move the sliders below to preview real-time calculation."
        />
        <div
          className={`grid gap-4 items-stretch ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <Card
            theme={theme}
            className={`${isMobile ? "" : "col-span-7"} p-5 space-y-4`}
          >
            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px] font-bold">
                <span>Active Team Seats</span>
                <span style={{ color: theme.colors.primary }}>
                  {calcSeats} seats
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={calcSeats}
                disabled={!interactive}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setCalcSeats(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px] font-bold">
                <span>Monthly Tracked Events</span>
                <span style={{ color: theme.colors.primary }}>
                  {calcEvents}k
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={500}
                step={10}
                value={calcEvents}
                disabled={!interactive}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setCalcEvents(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>
          </Card>
          <Card
            theme={theme}
            active
            className={`${isMobile ? "" : "col-span-5"} p-5 flex flex-col justify-between gap-3`}
          >
            <div
              className="text-[11px] font-mono uppercase"
              style={{ color: theme.colors.textMuted }}
            >
              Estimated Monthly Total
            </div>
            <div
              className="text-[32px] font-extrabold tabular-nums"
              style={{ color: theme.colors.primary }}
            >
              ${estimatedTotal}
            </div>
            <Btn theme={theme} label="Lock This Estimate" small />
          </Card>
        </div>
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
  if (block.type === "table-data-grid") {
    return (
      <div className="px-7 py-7">
        <div className="mb-3 text-[15px] font-bold" style={{ color: theme.colors.text }}>
          Action Grid
        </div>
        <Card theme={theme} className="overflow-hidden p-0">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <th className="px-2 py-2">✓</th>
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2">Environment</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Auth Service", "Production"],
                ["Billing Worker", "Production"],
                ["Search Indexer", "Staging"],
              ].map(([name, env]) => (
                <tr key={name} style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                  <td className="px-2 py-2">☐</td>
                  <td className="px-3 py-2 font-semibold" style={{ color: theme.colors.text }}>{name}</td>
                  <td className="px-3 py-2" style={{ color: theme.colors.textMuted }}>{env}</td>
                  <td className="px-3 py-2 text-right space-x-1">
                    <span className="rounded border px-1.5 py-0.5 text-[10px]" style={{ borderColor: theme.colors.border }}>Update</span>
                    <span className="rounded px-1.5 py-0.5 text-[10px] text-rose-500 bg-rose-500/10">Delete</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (block.type === "table-kpi-dashboard") {
    return (
      <div className="px-7 py-7">
        <div className="mb-3 text-[15px] font-bold" style={{ color: theme.colors.text }}>
          Grouped Summary Table
        </div>
        <Card theme={theme} className="overflow-hidden p-0">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <th rowSpan={2} className="px-3 py-2 border-r" style={{ borderColor: theme.colors.border }}>Segment</th>
                <th colSpan={2} className="px-3 py-1 text-center border-r" style={{ borderColor: theme.colors.border }}>Periods</th>
                <th colSpan={2} className="px-3 py-1 text-center">Target</th>
              </tr>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <th className="px-2 py-1">Q3</th>
                <th className="px-2 py-1 border-r" style={{ borderColor: theme.colors.border }}>Q4</th>
                <th className="px-2 py-1">%</th>
                <th className="px-2 py-1">Growth</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <td className="px-3 py-2 font-semibold border-r" style={{ borderColor: theme.colors.border }}>SaaS</td>
                <td className="px-2 py-2">$124k</td>
                <td className="px-2 py-2 border-r" style={{ borderColor: theme.colors.border }}>$148k</td>
                <td className="px-2 py-2">88%</td>
                <td className="px-2 py-2 text-emerald-500">+19%</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="font-bold">
                <td className="px-3 py-2 border-r" style={{ borderColor: theme.colors.border }}>TOTAL</td>
                <td className="px-2 py-2">$241k</td>
                <td className="px-2 py-2 border-r" style={{ borderColor: theme.colors.border }}>$285k</td>
                <td className="px-2 py-2">84%</td>
                <td className="px-2 py-2 text-emerald-500">+18%</td>
              </tr>
            </tfoot>
          </table>
        </Card>
      </div>
    );
  }

  if (block.type === "table-finance-ledger") {
    return (
      <div className="px-7 py-7">
        <div className="mb-3 text-[15px] font-bold" style={{ color: theme.colors.text }}>
          Master-Detail Table
        </div>
        <Card theme={theme} className="overflow-hidden p-0">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <th className="px-3 py-2">Item / Breakdown</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <td className="px-3 py-2 font-bold">Order #ORD-412</td>
                <td className="px-3 py-2 font-bold">$3,400</td>
                <td className="px-3 py-2 text-right">
                  <span className="rounded px-2 py-0.5 text-[10px] text-white" style={{ background: theme.colors.primary }}>Pay</span>
                </td>
              </tr>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}`, color: theme.colors.textMuted }}>
                <td className="pl-6 pr-3 py-1.5">└ EU-Central Cluster</td>
                <td className="px-3 py-1.5">$2,200</td>
                <td className="px-3 py-1.5 text-right text-[10px]">Remove</td>
              </tr>
              <tr style={{ color: theme.colors.textMuted }}>
                <td className="pl-6 pr-3 py-1.5">└ S3 Backups (5 TB)</td>
                <td className="px-3 py-1.5">$750</td>
                <td className="px-3 py-1.5 text-right text-[10px]">Remove</td>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (block.type === "table-pricing-matrix") {
    return (
      <div className="px-7 py-7">
        <div className="mb-3 text-[15px] font-bold" style={{ color: theme.colors.text }}>
          Sticky Column Matrix
        </div>
        <Card theme={theme} className="overflow-hidden p-0">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <th className="px-3 py-2 border-r" style={{ borderColor: theme.colors.border }}>Parameter</th>
                <th className="px-3 py-2 text-center">Base</th>
                <th className="px-3 py-2 text-center" style={{ color: theme.colors.primary }}>Pro Cluster</th>
                <th className="px-3 py-2 text-center">Dedicated</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <td className="px-3 py-2 font-semibold border-r" style={{ borderColor: theme.colors.border }}>CPU</td>
                <td className="px-3 py-2 text-center">4 vCPU</td>
                <td className="px-3 py-2 text-center font-semibold">16 vCPU</td>
                <td className="px-3 py-2 text-center">64 vCPU</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold border-r" style={{ borderColor: theme.colors.border }}>Action</td>
                <td className="px-3 py-2 text-center text-[10px]">Select</td>
                <td className="px-3 py-2 text-center text-[10px]" style={{ color: theme.colors.primary }}>Deploy</td>
                <td className="px-3 py-2 text-center text-[10px]">Request</td>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (block.type === "table-schedule-sla") {
    return (
      <div className="px-7 py-7">
        <div className="mb-3 text-[15px] font-bold" style={{ color: theme.colors.text }}>
          Rowspan Grouped Table
        </div>
        <Card theme={theme} className="overflow-hidden p-0">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <th className="px-3 py-2 border-r" style={{ borderColor: theme.colors.border }}>Service</th>
                <th className="px-3 py-2">Node</th>
                <th className="px-3 py-2">Latency</th>
                <th className="px-3 py-2 text-right">Command</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                <td rowSpan={2} className="px-3 py-2 font-bold border-r align-middle" style={{ borderColor: theme.colors.border }}>
                  API Gateway
                </td>
                <td className="px-3 py-2">EU-West</td>
                <td className="px-3 py-2 font-mono">14 ms</td>
                <td className="px-3 py-2 text-right text-[10px]">Restart · Logs</td>
              </tr>
              <tr>
                <td className="px-3 py-2">US-East</td>
                <td className="px-3 py-2 font-mono">48 ms</td>
                <td className="px-3 py-2 text-right text-[10px]">Restart · Logs</td>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  return null;
}
