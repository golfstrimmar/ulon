"use client";
import React, { useState } from "react";
import { Btn, Card, Heading, SplitWrap, type SectionPreviewRenderProps } from "./previewPrimitives";

export function MarketingSectionsPreview({
  block,
  theme,
  isMobile,
  interactive,
  pillBox,
}: SectionPreviewRenderProps): React.ReactNode {
  const [storyExpanded, setStoryExpanded] = useState(false);
  const layout = block.layoutVariant ?? "auto";
  const mode = block.displayMode ?? "default";
  const stack =
    isMobile || layout === "alternating" || layout === "sticky-sidebar";

  if (block.type === "stats") {
    const kpis = [
      ["14,200+", "Workspaces", "Running live funnels"],
      ["99.99%", "Reliability", "24/7 SLA uptime"],
      ["42 ms", "Latency", "Edge query speed"],
      ["4.9 ★", "CSAT Rating", "Verified reviews"],
    ];
    if (mode === "kpi-strip") {
      return (
        <div className="px-7 py-7 space-y-6">
          <Heading
            theme={theme}
            eyebrow="Big Numbers Strip"
            title="Proven impact at scale"
            subtitle="Teams ship 3× faster after switching."
          />
          <div
            className={`grid ${isMobile ? "grid-cols-2" : "grid-cols-4"}`}
            style={{
              borderTop: `1px solid ${theme.colors.border}`,
              borderBottom: `1px solid ${theme.colors.border}`,
            }}
          >
            {kpis.map(([n, l, d], i) => (
              <div
                key={l}
                className="p-5 space-y-1"
                style={{
                  borderRight:
                    !isMobile && i < kpis.length - 1
                      ? `1px solid ${theme.colors.border}`
                      : undefined,
                }}
              >
                <div
                  className="text-[28px] font-extrabold tabular-nums"
                  style={{
                    color: theme.colors.primary,
                    fontFamily: theme.typography.fontDisplay,
                  }}
                >
                  {n}
                </div>
                <div className="text-[13px] font-bold">{l}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {d}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (mode === "spotlight") {
      return (
        <div className="px-7 py-7 space-y-6">
          <Heading
            theme={theme}
            eyebrow="Spotlight"
            title="Proven impact at scale"
            subtitle="Teams ship 3× faster after switching."
          />
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            <Card
              theme={theme}
              active
              className={`${isMobile ? "" : "col-span-5"} p-6 flex flex-col justify-between gap-3`}
            >
              <span
                className="self-start px-2 py-0.5 text-[10px] font-mono"
                style={pillBox}
              >
                Primary KPI
              </span>
              <div
                className="text-[38px] font-extrabold tabular-nums"
                style={{ color: theme.colors.primary }}
              >
                {kpis[0][0]}
              </div>
              <div>
                <div className="text-[15px] font-bold">{kpis[0][1]}</div>
                <div
                  className="text-[12px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {kpis[0][2]}
                </div>
              </div>
            </Card>
            <div
              className={`${isMobile ? "" : "col-span-7"} flex flex-col gap-3`}
            >
              {kpis.slice(1).map(([n, l, d]) => (
                <Card
                  key={l}
                  theme={theme}
                  className="p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[14px] font-bold">{l}</div>
                    <div
                      className="text-[11px]"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {d}
                    </div>
                  </div>
                  <div
                    className="text-[22px] font-extrabold tabular-nums"
                    style={{ color: theme.colors.primary }}
                  >
                    {n}
                  </div>
                </Card>
              ))}
            </div>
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
          eyebrow="By The Numbers"
          title="Proven impact at scale"
          subtitle="Teams ship 3× faster after switching."
        >
          <div
            className={`grid gap-3 ${isMobile ? "grid-cols-2" : layout === "alternating" ? "grid-cols-1" : layout === "bento" ? "grid-cols-3" : "grid-cols-4"}`}
          >
            {kpis.map(([n, l], i) => (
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
            ].map(([n, s, r], idx) => {
              const logoPool = [
                "/demo/group-1.svg",
                "/demo/group-2.svg",
                "/demo/group-3.svg",
                "/demo/group-5.svg",
                "/demo/group-6.svg",
                "/demo/group-7.svg",
              ];
              return (
                <Card key={n} theme={theme} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px] font-bold">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-flex h-6 w-6 items-center justify-center p-1 shrink-0"
                        style={pillBox}
                      >
                        <img
                          src={logoPool[idx % logoPool.length]}
                          alt={n}
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <span className="truncate">{n}</span>
                    </div>
                    <span className="shrink-0" style={{ color: theme.colors.primary }}>
                      {s}
                    </span>
                  </div>
                  <div className="text-[14px] text-amber-400">★★★★★</div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {r}
                  </div>
                </Card>
              );
            })}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "story") {
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow={mode === "story-quote" ? "Editorial Quote" : "Founder Story"}
          title="Why we built PulseGrid"
          subtitle="Craft and clarity without engineering overhead."
        />
        <Card
          theme={theme}
          active
          className="max-w-[740px] mx-auto p-6 space-y-3"
          style={
            mode === "story-quote"
              ? {
                  borderLeftWidth: "4px",
                  borderLeftColor: theme.colors.primary,
                }
              : undefined
          }
        >
          {mode === "story-quote" && (
            <div
              className="text-[28px] leading-none font-bold"
              style={{ color: theme.colors.primary }}
            >
              “
            </div>
          )}
          <p className="text-[13px] leading-relaxed">
            We believe great digital products should feel cohesive from the very
            first headline down to the footer—with sharp copy and zero bloat.
          </p>
          {mode !== "story-quote" && storyExpanded && (
            <p
              className="text-[12px] leading-relaxed"
              style={{ color: theme.colors.textMuted }}
            >
              Instead of fighting inconsistent CSS overrides for weeks, unified
              design tokens let your whole team ship cleanly in hours.
            </p>
          )}
          {mode !== "story-quote" && (
            <button
              type="button"
              disabled={!interactive}
              onClick={(e) => {
                e.stopPropagation();
                setStoryExpanded((v) => !v);
              }}
              className="px-3 py-1 text-[11px] font-bold cursor-pointer"
              style={{ ...pillBox, color: theme.colors.primary }}
            >
              {storyExpanded ? "Collapse ↑" : "Read full story ↓"}
            </button>
          )}
          <div
            className="pt-3 flex items-center gap-2.5 text-[12px]"
            style={{ borderTop: `1px solid ${theme.colors.border}` }}
          >
            <span
              className="h-8 w-8 rounded-full flex items-center justify-center"
              style={pillBox}
            >
              👤
            </span>
            <div>
              <div className="font-bold">Alex Mercer</div>
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                Founder & Lead Architect
              </div>
            </div>
          </div>
        </Card>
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

  if (block.type === "integrations") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="Ecosystem"
          title="Connects with your stack"
          subtitle="Native connectors and webhooks."
        >
          <div
            className={`grid gap-3 ${isMobile ? "grid-cols-2" : "grid-cols-3"}`}
          >
            {[
              ["Slack", "Native", "Instant channel alerts."],
              ["Stripe", "Native", "Live MRR & churn sync."],
              ["HubSpot", "Sync", "Two-way CRM pipeline."],
              ["Notion", "Native", "Embed live dashboards."],
              ["PostgreSQL", "Direct", "Zero ETL boilerplate."],
              ["Webhooks", "API", "Typed JSON events."],
            ].map(([name, status, desc], idx) => {
              const logoPool = [
                "/demo/group-1.svg",
                "/demo/group-2.svg",
                "/demo/group-3.svg",
                "/demo/group-5.svg",
                "/demo/group-6.svg",
                "/demo/group-7.svg",
              ];
              return (
                <Card key={name} theme={theme} className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-flex h-7 w-7 items-center justify-center p-1 shrink-0"
                        style={pillBox}
                      >
                        <img
                          src={logoPool[idx % logoPool.length]}
                          alt={name}
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <span className="text-[13px] font-bold truncate">
                        {name}
                      </span>
                    </div>
                    <span
                      className="px-1.5 py-0.5 text-[9px] font-mono shrink-0"
                      style={{ ...pillBox, color: theme.colors.primary }}
                    >
                      {status}
                    </span>
                  </div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {desc}
                  </div>
                </Card>
              );
            })}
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

  if (block.type === "roadmap") {
    const items = [
      [
        "Q1 2026",
        "Shipped",
        "Page Architect & Unified Tokens",
        "Cohesive --site-* theme mapping.",
      ],
      [
        "Q2 2026",
        "In Progress",
        "Interactive ROI Estimators",
        "Live calculators and CRM sync.",
      ],
      [
        "Q3 2026",
        "Planned",
        "Client Portals & Blogs",
        "Multi-page editorial layouts.",
      ],
    ];
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Roadmap"
          title="Where we are headed next"
          subtitle="Quarterly milestones shipped with customers."
        />
        {mode === "timeline-horizontal" ? (
          <div
            className={`grid gap-3.5 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {items.map(([q, st, title, desc], idx) => (
              <Card
                key={q}
                theme={theme}
                active={idx === 0}
                className="p-4 space-y-2"
              >
                <div className="flex justify-between text-[11px] font-mono">
                  <span style={{ color: theme.colors.primary }}>{q}</span>
                  <span className="px-1.5 py-0.5 text-[9px]" style={pillBox}>
                    {st}
                  </span>
                </div>
                <div className="text-[14px] font-bold">{title}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {desc}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div
            className="max-w-[680px] mx-auto pl-5 space-y-3"
            style={{ borderLeft: `2px solid ${theme.colors.border}` }}
          >
            {items.map(([q, st, title, desc], idx) => (
              <Card
                key={q}
                theme={theme}
                active={idx === 0}
                className="p-4 space-y-1"
              >
                <div className="flex justify-between text-[11px] font-mono">
                  <span style={{ color: theme.colors.primary }}>{q}</span>
                  <span className="px-1.5 py-0.5 text-[9px]" style={pillBox}>
                    {st}
                  </span>
                </div>
                <div className="text-[14px] font-bold">{title}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {desc}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }
  return null;
}
