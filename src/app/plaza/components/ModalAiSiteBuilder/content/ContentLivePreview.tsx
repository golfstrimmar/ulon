"use client";

import React, { useState } from "react";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import type {
  ContentContentBlockType,
  ContentDisplayMode,
} from "@/actions/ai/builders/content/contentTypes";
import type { CorporateBlueprintItem } from "../corporate/corporatePresets";
import { Btn, Card } from "../preview/previewPrimitives";

function ContentSectionHeader({
  theme,
  eyebrow,
  title,
  subtitle,
}: {
  theme: ThemeMapping;
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div
      className="flex flex-col items-start gap-2 pb-4 mb-6"
      style={{ borderBottom: `1px solid ${theme.colors.border}` }}
    >
      <span
        className="px-2.5 py-0.5 text-[10px] font-mono font-bold rounded-full"
        style={{
          backgroundColor: `${theme.colors.primary}20`,
          color: theme.colors.primary,
        }}
      >
        {eyebrow}
      </span>
      <h3
        className="text-[22px] font-extrabold leading-tight tracking-tight"
        style={{ fontFamily: theme.typography.fontDisplay }}
      >
        {title}
      </h3>
      <p className="text-[12px]" style={{ color: theme.colors.textMuted }}>
        {subtitle}
      </p>
    </div>
  );
}

export function ContentBlockMarkup({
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
  const [heroSlide, setHeroSlide] = useState(0);
  const [editorialTopic, setEditorialTopic] = useState("all");
  const [showAllArticles, setShowAllArticles] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [essayNoteOpen, setEssayNoteOpen] = useState(false);
  const [docIndex, setDocIndex] = useState(0);
  const [openStepDoc, setOpenStepDoc] = useState(0);
  const [apiLang, setApiLang] = useState(0);
  const [openEndpoint, setOpenEndpoint] = useState(0);
  const [changelogFilter, setChangelogFilter] = useState("all");
  const [releaseSlide, setReleaseSlide] = useState(0);
  const [openModule, setOpenModule] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState<number | null>(null);
  const [hoveredGlossary, setHoveredGlossary] = useState(0);
  const [flexIssueIdx, setFlexIssueIdx] = useState(1);
  const [copiedCli, setCopiedCli] = useState(false);
  const [copiedApi, setCopiedApi] = useState(false);

  const type = block.type as ContentContentBlockType;
  const mode = (block.displayMode ?? "default") as ContentDisplayMode;
  const layout = block.layoutVariant ?? "auto";

  const pillBox: React.CSSProperties = {
    backgroundColor: theme.colors.surfaceAlt,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: theme.shape.radiusBtn,
  };

  if (type === "docs-hero") {
    if (mode === "editorial-banner-slider") {
      const issues = [
        {
          tag: "Cover Story",
          title: "Designing Resilient Design Systems & Technical Docs",
          desc: "How leading product teams unify API specs, interactive guides, and editorial essays.",
          cta: "Read Issue →",
          img: "/demo/poster-1.webp",
        },
        {
          tag: "Quickstart",
          title: "SDK Quickstart & Signed Webhooks in 5 Minutes",
          desc: "Step-by-step setup for Bearer auth, retries, and typed client telemetry.",
          cta: "Open Guide →",
          img: "/demo/poster-2.webp",
        },
        {
          tag: "API v2.8",
          title: "Interactive API Playground & Multi-Runtime Snippets",
          desc: "Test live endpoints directly inside the knowledge portal with zero boilerplate.",
          cta: "Explore API →",
          img: "/demo/poster-3.webp",
        },
      ];
      const activeIssue = issues[heroSlide % issues.length];

      return (
        <div
          className="relative overflow-hidden px-7 py-8"
          style={{
            backgroundColor: "#0c1220",
            color: "#ffffff",
            borderBottom: `1px solid ${theme.colors.border}`,
          }}
        >
          <img
            src={activeIssue.img}
            alt={activeIssue.title}
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, rgba(9,13,22,0.9) 0%, rgba(9,13,22,0.62) 65%, rgba(9,13,22,0.75) 100%)",
            }}
          />
          <div className="relative z-10 space-y-5">
            <div
              className="pl-5 py-2 space-y-3"
              style={{
                borderLeft: `3px solid ${theme.colors.primary}`,
              }}
            >
              <span
                className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
                style={{
                  backgroundColor: theme.colors.primary,
                  color: theme.colors.onPrimary,
                }}
              >
                {activeIssue.tag}
              </span>
              <h3
                className="text-[24px] font-extrabold leading-tight max-w-[600px]"
                style={{ fontFamily: theme.typography.fontDisplay }}
              >
                {activeIssue.title}
              </h3>
              <p className="text-[12px] text-slate-300 max-w-[520px]">
                {activeIssue.desc}
              </p>
              <div>
                <Btn theme={theme} label={activeIssue.cta} small />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
              <div className="flex gap-2 flex-wrap">
                {issues.map((item, idx) => {
                  const act = heroSlide % issues.length === idx;
                  return (
                    <button
                      key={item.tag}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHeroSlide(idx);
                      }}
                      className="px-2.5 py-1 rounded text-[10px] font-mono font-bold flex items-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: act
                          ? theme.colors.primary
                          : "rgba(255,255,255,0.1)",
                        color: act ? theme.colors.onPrimary : "#e2e8f0",
                        border: `1px solid ${
                          act ? theme.colors.primary : "rgba(255,255,255,0.18)"
                        }`,
                      }}
                    >
                      <span>{String(idx + 1).padStart(2, "0")}</span>
                      <span>{item.tag}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHeroSlide((s) => (s + issues.length - 1) % issues.length);
                  }}
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[12px] cursor-pointer"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.12)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    color: "#ffffff",
                  }}
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHeroSlide((s) => (s + 1) % issues.length);
                  }}
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[12px] cursor-pointer"
                  style={{
                    backgroundColor: theme.colors.primary,
                    color: theme.colors.onPrimary,
                  }}
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const isMasthead = mode === "editorial-masthead";
    const isCentered =
      layout === "centered" || (!isMasthead && layout === "auto");
    const isSplitRight = layout === "split-right";
    const isFloating = layout === "floating-card";

    const copy = (
      <div
        className={`space-y-4 ${
          isCentered
            ? "flex flex-col items-center text-center max-w-[680px] mx-auto"
            : "flex flex-col items-start text-left"
        }`}
      >
        <div className="inline-flex items-center gap-2 flex-wrap">
          <span
            className="px-2.5 py-1 text-[10px] font-mono font-bold rounded-full"
            style={{
              backgroundColor: `${theme.colors.primary}20`,
              border: `1px solid ${theme.colors.primary}45`,
              color: theme.colors.primary,
            }}
          >
            {isMasthead ? "Editorial Journal" : "v2.4 Knowledge Hub"}
          </span>
          <span
            className="text-[10px] font-mono"
            style={{ color: theme.colors.textMuted }}
          >
            Dec 2026 · Updated weekly
          </span>
        </div>

        <h3
          className="text-[28px] font-extrabold leading-tight tracking-tight"
          style={{ fontFamily: theme.typography.fontDisplay }}
        >
          {isMasthead
            ? "SystemCraft Journal & Architecture Dispatches"
            : "PulseDocs Knowledge Hub & API Reference"}
        </h3>
        <p
          className="text-[13px] max-w-[560px]"
          style={{ color: theme.colors.textMuted }}
        >
          {isMasthead
            ? "Longform engineering essays, production postmortems, and field-tested design patterns."
            : "Quickstart guides, typed SDK examples, and interactive reference docs built for fast teams."}
        </p>

        {!isMasthead && (
          <div className="w-full max-w-[520px] space-y-2">
            <div
              className="flex items-center justify-between gap-2 px-3 py-2"
              style={{
                backgroundColor: theme.colors.surface,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.shape.radius,
              }}
            >
              <span
                className="text-[12px]"
                style={{ color: theme.colors.textMuted }}
              >
                🔍 Search docs, API endpoints, guides...
              </span>
              <span
                className="px-1.5 py-0.5 text-[10px] font-mono"
                style={pillBox}
              >
                ⌘K
              </span>
            </div>
            <div
              className={`flex flex-wrap gap-1.5 ${
                isCentered ? "justify-center" : "justify-start"
              }`}
            >
              {["Quickstart", "REST API", "Webhooks", "SDKs"].map((topic) => (
                <span
                  key={topic}
                  className="px-2.5 py-0.5 text-[10px] font-mono rounded-full"
                  style={pillBox}
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}

        <div
          className={`flex flex-wrap gap-2.5 ${
            isCentered ? "justify-center" : "justify-start"
          }`}
        >
          <Btn
            theme={theme}
            label={isMasthead ? "Read Latest Issue" : "Read Quickstart"}
          />
          <Btn
            theme={theme}
            label={isMasthead ? "Subscribe Free" : "API Reference"}
            secondary
          />
        </div>
      </div>
    );

    const sideArtifact = isMasthead ? (
      <Card theme={theme} className="overflow-hidden">
        <div
          className="h-32 overflow-hidden"
          style={{ borderBottom: `1px solid ${theme.colors.border}` }}
        >
          <img
            src="/demo/poster-1.webp"
            alt="Cover story"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-4 space-y-1.5">
          <div
            className="text-[10px] font-mono font-bold"
            style={{ color: theme.colors.primary }}
          >
            Cover Story · 8 min read
          </div>
          <div className="text-[14px] font-bold">
            Designing Resilient Design Systems
          </div>
          <div
            className="text-[11px]"
            style={{ color: theme.colors.textMuted }}
          >
            Field notes from senior systems architects.
          </div>
        </div>
      </Card>
    ) : (
      <div
        className="overflow-hidden text-left"
        style={{
          backgroundColor: "#0c1220",
          border: "1px solid rgba(148,163,184,0.28)",
          borderRadius: theme.shape.radius,
        }}
      >
        <div
          className="flex items-center justify-between px-3.5 py-2 text-[10px] font-mono"
          style={{
            backgroundColor: "rgba(255,255,255,0.04)",
            borderBottom: "1px solid rgba(148,163,184,0.16)",
            color: "#94a3b8",
          }}
        >
          <span>Quickstart CLI</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCopiedCli(true);
              setTimeout(() => setCopiedCli(false), 1400);
            }}
            className="px-2 py-0.5 rounded border border-slate-600/50 bg-white/5 text-slate-200 cursor-pointer"
          >
            {copiedCli ? "Copied ✓" : "Copy"}
          </button>
        </div>
        <pre className="p-3.5 text-[11px] font-mono leading-relaxed text-slate-200 overflow-x-auto">
          {`npm install @pulsegrid/sdk\nnpx pulsegrid init --docs`}
        </pre>
      </div>
    );

    const inner = isCentered ? (
      <div className="space-y-6">
        {copy}
        {density !== "clean" && (
          <div className="max-w-[540px] mx-auto">{sideArtifact}</div>
        )}
      </div>
    ) : (
      <div
        className={`grid gap-6 items-center ${
          isMobile ? "grid-cols-1" : "grid-cols-12"
        }`}
      >
        <div
          className={`${isMobile ? "" : "col-span-7"} ${
            isSplitRight && !isMobile ? "order-2" : "order-1"
          }`}
        >
          {copy}
        </div>
        <div
          className={`${isMobile ? "" : "col-span-5"} ${
            isSplitRight && !isMobile ? "order-1" : "order-2"
          }`}
        >
          {sideArtifact}
        </div>
      </div>
    );

    return (
      <div
        className="px-7 py-8"
        style={{ borderBottom: `1px solid ${theme.colors.border}` }}
      >
        {isFloating ? (
          <Card theme={theme} active className="p-6">
            {inner}
          </Card>
        ) : (
          inner
        )}
      </div>
    );
  }

  if (type === "featured-editorial") {
    const articles = [
      {
        cat: "Architecture",
        time: "Dec 24 · 9 min",
        title: "Structuring Documentation Developers Love Reading",
        desc: "Separating tutorials, how-to guides, and API specs.",
        author: "Elena Vance",
      },
      {
        cat: "Engineering",
        time: "Dec 19 · 6 min",
        title: "Cutting API Cold-Start Latency by 42%",
        desc: "Edge caching traces and invalidation keys.",
        author: "Marcus Klein",
      },
      {
        cat: "Design",
        time: "Dec 14 · 5 min",
        title: "Editorial Typography & 68ch Reading Measure",
        desc: "Why clean prose width lifts completion by 28%.",
        author: "Sofia Lindqvist",
      },
      {
        cat: "Product",
        time: "Dec 09 · 7 min",
        title: "Changelogs as a Retention Engine",
        desc: "Turning SemVer notes into high-trust touchpoints.",
        author: "David Park",
      },
      {
        cat: "Architecture",
        time: "Dec 04 · 8 min",
        title: "Token-Driven Themes for Knowledge Hubs",
        desc: "Dark and light reading surfaces with zero overrides.",
        author: "Elena Vance",
      },
      {
        cat: "Engineering",
        time: "Nov 29 · 6 min",
        title: "Validating Every Code Snippet via CI",
        desc: "Keeping TypeScript & Python docs synced to SDKs.",
        author: "Marcus Klein",
      },
      {
        cat: "Design",
        time: "Nov 22 · 5 min",
        title: "Designing Sticky Table of Contents",
        desc: "Jump to exact headings without losing context.",
        author: "Sofia Lindqvist",
      },
      {
        cat: "Product",
        time: "Nov 15 · 4 min",
        title: "Measuring Help Center Effectiveness",
        desc: "Tracking time-to-first-call and ticket deflection.",
        author: "David Park",
      },
      {
        cat: "Engineering",
        time: "Nov 08 · 7 min",
        title: "Embedding Live API Sandboxes in Docs",
        desc: "Why copyable cURL & SDK switchers lift adoption.",
        author: "Marcus Klein",
      },
    ];

    if (mode === "articles-load-more") {
      const visibleCount = showAllArticles ? 9 : 6;
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Editorial Archive"
            title="Featured stories & technical dispatches"
            subtitle="Expandable article grid with Load More toggle."
          />
          <div
            className={`grid gap-3.5 ${
              isMobile ? "grid-cols-1" : "grid-cols-3"
            }`}
          >
            {articles.slice(0, visibleCount).map((a, idx) => (
              <Card key={a.title} theme={theme} className="overflow-hidden">
                {density !== "clean" && (
                  <div
                    className="h-20 overflow-hidden"
                    style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                  >
                    <img
                      src={`/demo/poster-${(idx % 4) + 1}.webp`}
                      alt={a.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-3 space-y-1">
                  <div className="flex justify-between text-[9px] font-mono">
                    <span
                      className="font-bold"
                      style={{ color: theme.colors.primary }}
                    >
                      {a.cat}
                    </span>
                    <span style={{ color: theme.colors.textMuted }}>
                      {a.time}
                    </span>
                  </div>
                  <div className="text-[12px] font-bold leading-snug">
                    {a.title}
                  </div>
                  <div
                    className="text-[10px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {a.desc}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowAllArticles((v) => !v);
              }}
              className="px-5 py-2 text-[11px] font-mono font-bold cursor-pointer"
              style={{
                backgroundColor: theme.colors.primary,
                color: theme.colors.onPrimary,
                borderRadius: theme.shape.radiusBtn,
              }}
            >
              {showAllArticles ? "SHOW LESS ↑" : "LOAD MORE ARTICLES (+3) ↓"}
            </button>
          </div>
        </div>
      );
    }

    if (mode === "editorial-carousel") {
      const visiblePair = [
        articles[carouselIdx % articles.length],
        articles[(carouselIdx + 1) % articles.length],
      ];
      return (
        <div className="px-7 py-7">
          <div
            className={`grid gap-6 items-center ${
              isMobile ? "grid-cols-1" : "grid-cols-12"
            }`}
          >
            <div className={`${isMobile ? "" : "col-span-4"} space-y-3`}>
              <span
                className="px-2.5 py-0.5 text-[10px] font-mono font-bold rounded-full"
                style={{
                  backgroundColor: `${theme.colors.primary}20`,
                  color: theme.colors.primary,
                }}
              >
                Editorial Carousel
              </span>
              <h3
                className="text-[20px] font-extrabold leading-tight"
                style={{ fontFamily: theme.typography.fontDisplay }}
              >
                Featured stories & technical dispatches
              </h3>
              <p
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                Swipe through recent engineering deep dives and design essays.
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCarouselIdx(
                      (i) => (i + articles.length - 1) % articles.length,
                    );
                  }}
                  className="h-8 w-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={pillBox}
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCarouselIdx((i) => (i + 1) % articles.length);
                  }}
                  className="h-8 w-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: theme.colors.primary,
                    color: theme.colors.onPrimary,
                  }}
                >
                  ›
                </button>
              </div>
            </div>

            <div
              className={`${
                isMobile ? "grid-cols-1" : "col-span-8 grid-cols-2"
              } grid gap-4`}
            >
              {visiblePair.map((a, idx) => (
                <Card key={a.title} theme={theme} className="overflow-hidden">
                  <div
                    className="h-24 overflow-hidden"
                    style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                  >
                    <img
                      src={`/demo/poster-${((carouselIdx + idx) % 4) + 1}.webp`}
                      alt={a.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <div
                      className="text-[10px] font-mono font-bold"
                      style={{ color: theme.colors.primary }}
                    >
                      {a.cat} · {a.time}
                    </div>
                    <div className="text-[13px] font-bold leading-snug">
                      {a.title}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {a.desc}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (mode === "topic-filter-feed") {
      const visible = articles.filter(
        (a) =>
          editorialTopic === "all" || a.cat.toLowerCase() === editorialTopic,
      );
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Editorial Feed"
            title="Featured stories & technical dispatches"
            subtitle="Filter articles by topic to explore recent publications."
          />
          <div className="flex flex-wrap gap-2 mb-4">
            {["All", "Architecture", "Engineering", "Design", "Product"].map(
              (cat) => {
                const slug = cat.toLowerCase();
                const act = editorialTopic === slug;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditorialTopic(slug);
                    }}
                    className="px-3 py-1 rounded-full text-[10px] font-mono font-bold cursor-pointer"
                    style={{
                      backgroundColor: act
                        ? theme.colors.primary
                        : theme.colors.surface,
                      color: act
                        ? theme.colors.onPrimary
                        : theme.colors.textMuted,
                      border: `1px solid ${
                        act ? theme.colors.primary : theme.colors.border
                      }`,
                    }}
                  >
                    {cat}
                  </button>
                );
              },
            )}
          </div>
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {visible.slice(0, 3).map((a, idx) => (
              <Card key={a.title} theme={theme} className="overflow-hidden">
                {density !== "clean" && (
                  <div
                    className="h-24 overflow-hidden"
                    style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                  >
                    <img
                      src={`/demo/poster-${(idx % 4) + 1}.webp`}
                      alt={a.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-3.5 space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span
                      className="font-bold"
                      style={{ color: theme.colors.primary }}
                    >
                      {a.cat}
                    </span>
                    <span style={{ color: theme.colors.textMuted }}>
                      {a.time}
                    </span>
                  </div>
                  <div className="text-[13px] font-bold leading-snug">
                    {a.title}
                  </div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {a.desc}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    const lead = articles[0];
    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Editorial Frontpage"
          title="Featured stories & technical dispatches"
          subtitle="Longform essays, production postmortems, and practical tutorials."
        />
        <div
          className={`grid gap-5 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <Card
            theme={theme}
            className={`${isMobile ? "" : "col-span-7"} overflow-hidden flex flex-col`}
          >
            <div
              className="h-40 overflow-hidden"
              style={{ borderBottom: `1px solid ${theme.colors.border}` }}
            >
              <img
                src="/demo/poster-1.webp"
                alt={lead.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div
                  className="text-[10px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {lead.cat} · {lead.time}
                </div>
                <div className="text-[16px] font-bold leading-snug">
                  {lead.title}
                </div>
                <p
                  className="text-[12px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {lead.desc}
                </p>
              </div>
              <div
                className="pt-2.5 flex items-center justify-between text-[11px]"
                style={{ borderTop: `1px solid ${theme.colors.border}` }}
              >
                <span className="font-semibold">{lead.author}</span>
                <span
                  className="font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  Read Full Story →
                </span>
              </div>
            </div>
          </Card>

          <div
            className={`${isMobile ? "" : "col-span-5"} flex flex-col gap-2.5`}
          >
            {articles.slice(1, 4).map((a) => (
              <Card key={a.title} theme={theme} className="p-3.5 space-y-1">
                <div
                  className="text-[10px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {a.cat} · {a.time}
                </div>
                <div className="text-[13px] font-bold">{a.title}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {a.desc}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (type === "article-reader") {
    if (mode === "paged-chapters") {
      const chapters = [
        {
          badge: "Chapter 01 · 3 min read",
          title: "Predictable Hierarchy & Scannable Outlines",
          desc: "Readers evaluate depth within seconds. Clear section boundaries let engineers jump directly to the task at hand.",
          bullets: [
            "Keep headings verb- or noun-focused",
            "Display read time and update dates",
          ],
        },
        {
          badge: "Chapter 02 · 2 min read",
          title: "Contextual Callouts & Inline Admonitions",
          desc: "Breaking changes, security notes, and tips belong in distinct callouts so critical rules never get buried.",
          bullets: ["Highlight security constraints", "Keep notes concise"],
        },
        {
          badge: "Chapter 03 · 2 min read",
          title: "Pairing Concepts with Concrete Examples",
          desc: "Every architectural rule becomes actionable when followed immediately by copyable CLI snippets and outputs.",
          bullets: ["Runnable cURL & TS commands", "Realistic 200 OK payloads"],
        },
        {
          badge: "Chapter 04 · 3 min read",
          title: "Automated Snippet Verification in CI",
          desc: "Run automated typechecks against every documentation block so code never drifts behind SDK releases.",
          bullets: ["Zero broken docs links", "Verified TypeScript types"],
        },
      ];
      const curChap = chapters[chapterIdx % chapters.length];

      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Paged Chapters Reader"
            title="Principles of a Scalable Knowledge Architecture"
            subtitle="Step through chapters with numbered pagination controls."
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setChapterIdx(
                  (c) => (c + chapters.length - 1) % chapters.length,
                );
              }}
              className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={pillBox}
            >
              ‹
            </button>
            <Card theme={theme} active className="flex-1 p-5 space-y-2.5">
              <span
                className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
                style={{
                  backgroundColor: `${theme.colors.primary}20`,
                  color: theme.colors.primary,
                }}
              >
                {curChap.badge}
              </span>
              <div className="text-[16px] font-extrabold">{curChap.title}</div>
              <p
                className="text-[12px] leading-relaxed"
                style={{ color: theme.colors.textMuted }}
              >
                {curChap.desc}
              </p>
              <div className="space-y-1 pt-1 text-[11px]">
                {curChap.bullets.map((b) => (
                  <div key={b}>• {b}</div>
                ))}
              </div>
            </Card>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setChapterIdx((c) => (c + 1) % chapters.length);
              }}
              className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: theme.colors.primary,
                color: theme.colors.onPrimary,
              }}
            >
              ›
            </button>
          </div>
          <div className="mt-4 flex justify-center gap-1.5">
            {chapters.map((ch, idx) => {
              const act = chapterIdx % chapters.length === idx;
              return (
                <button
                  key={ch.badge}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setChapterIdx(idx);
                  }}
                  className="h-7 w-7 rounded text-[11px] font-mono font-bold cursor-pointer"
                  style={{
                    backgroundColor: act
                      ? theme.colors.primary
                      : theme.colors.surfaceAlt,
                    color: act ? theme.colors.onPrimary : theme.colors.text,
                    border: `1px solid ${
                      act ? theme.colors.primary : theme.colors.border
                    }`,
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    const isEssay = mode === "editorial-essay";
    const prose = (
      <div
        className={`space-y-3.5 ${
          isEssay ? "max-w-[660px] mx-auto" : "w-full"
        }`}
      >
        <div
          className="text-[10px] font-mono flex items-center gap-1.5"
          style={{ color: theme.colors.textMuted }}
        >
          <span>Home</span>
          <span>›</span>
          <span>Articles</span>
          <span>›</span>
          <span style={{ color: theme.colors.primary, fontWeight: 700 }}>
            Knowledge Architecture
          </span>
        </div>

        <div
          className="flex items-center justify-between pb-3 text-[11px]"
          style={{ borderBottom: `1px solid ${theme.colors.border}` }}
        >
          <div className="flex items-center gap-2">
            <img
              src="/demo/avatar.webp"
              alt="Elena Vance"
              className="h-8 w-8 rounded-full object-cover"
              style={{ border: `1px solid ${theme.colors.border}` }}
            />
            <div>
              <div className="font-bold">Elena Vance</div>
              <div
                className="text-[10px]"
                style={{ color: theme.colors.textMuted }}
              >
                Principal Technical Editor
              </div>
            </div>
          </div>
          <span
            className="text-[10px] font-mono"
            style={{ color: theme.colors.textMuted }}
          >
            Dec 24, 2026 · 7 min read
          </span>
        </div>

        <div
          className="p-3.5 space-y-1"
          style={{
            backgroundColor: `${theme.colors.primary}15`,
            border: `1px solid ${theme.colors.primary}35`,
            borderLeft: `4px solid ${theme.colors.primary}`,
            borderRadius: theme.shape.radius,
          }}
        >
          <div
            className="text-[10px] font-mono font-extrabold tracking-wider"
            style={{ color: theme.colors.primary }}
          >
            KEY TAKEAWAY
          </div>
          <div className="text-[12px]">
            Keep conceptual overviews separate from step-by-step tutorials and
            raw API parameter tables.
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[15px] font-bold">
            01. Predictable Hierarchy & Scannable Outlines
          </div>
          <p
            className="text-[12px] leading-relaxed"
            style={{ color: theme.colors.textMuted }}
          >
            Readers evaluate depth within seconds. A sticky table of contents
            lets engineers jump directly to the section matching their task.
          </p>
        </div>

        {isEssay && (
          <div className="space-y-1.5">
            {essayNoteOpen && (
              <p
                className="text-[11px] leading-relaxed p-3 rounded"
                style={pillBox}
              >
                Editorial note: Every architectural rule becomes immediately
                actionable when paired with copyable CLI examples and realistic
                API responses.
              </p>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEssayNoteOpen((v) => !v);
              }}
              className="text-[11px] font-bold cursor-pointer"
              style={{ color: theme.colors.primary }}
            >
              {essayNoteOpen
                ? "Show less ▲"
                : "Read full editorial note ▼"}
            </button>
          </div>
        )}

        <blockquote
          className="p-3.5 italic text-[13px] font-medium"
          style={{
            backgroundColor: theme.colors.surfaceAlt,
            borderLeft: `3px solid ${theme.colors.primary}`,
          }}
        >
          “Clarity in writing is clarity in product design—readers should never
          guess the next step.”
        </blockquote>
      </div>
    );

    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Deep Dive"
          title="Principles of a Scalable Knowledge Architecture"
          subtitle="Field-tested guide to organizing prose, navigation outlines, and specs."
        />
        {isEssay ? (
          prose
        ) : (
          <div
            className={`grid gap-6 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            <Card
              theme={theme}
              className={`${isMobile ? "" : "col-span-4"} p-4 space-y-2.5 self-start`}
            >
              <div
                className="text-[10px] font-mono font-extrabold uppercase tracking-wider"
                style={{ color: theme.colors.primary }}
              >
                On This Page
              </div>
              {[
                "01. Predictable Hierarchy",
                "02. Contextual Callouts",
                "03. Concrete Examples",
              ].map((h, i) => (
                <div
                  key={h}
                  className="pl-2.5 text-[11px]"
                  style={{
                    borderLeft: `2px solid ${
                      i === 0 ? theme.colors.primary : "transparent"
                    }`,
                    color:
                      i === 0 ? theme.colors.primary : theme.colors.textMuted,
                    fontWeight: i === 0 ? 700 : 500,
                  }}
                >
                  {h}
                </div>
              ))}
            </Card>
            <div className={isMobile ? "" : "col-span-8"}>{prose}</div>
          </div>
        )}
      </div>
    );
  }

  if (type === "docs-sidebar-guide") {
    const pages = [
      {
        title: "Quickstart Setup",
        cat: "Fundamentals",
        calloutType: "TIP",
        calloutColor: theme.colors.success,
        callout: "Requires Node.js 20+ or any modern edge runtime.",
        desc: "Install the official SDK and initialize a typed client in under two minutes.",
        code: "import { createClient } from '@pulsegrid/sdk';\nconst sdk = createClient({ apiKey: process.env.PULSE_KEY });",
        steps: [
          "1. Install @pulsegrid/sdk via npm or pnpm",
          "2. Configure PULSE_KEY in .env.local",
        ],
      },
      {
        title: "Authentication & Scopes",
        cat: "Security",
        calloutType: "WARNING",
        calloutColor: theme.colors.warning,
        callout: "Never expose secret server tokens in browser bundles.",
        desc: "Authenticate requests using Bearer tokens with fine-grained scopes.",
        code: "Authorization: Bearer pg_live_948102a7f...",
        steps: [
          "1. Create separate keys for staging & prod",
          "2. Rotate secret credentials every 90 days",
        ],
      },
      {
        title: "Webhooks & Rate Limits",
        cat: "Integration",
        calloutType: "INFO",
        calloutColor: theme.colors.primary,
        callout: "Rate-limited calls return HTTP 429 with Retry-After.",
        desc: "Verify incoming webhook payloads with HMAC SHA-256 signatures.",
        code: "X-Pulse-Signature: sha256=7f9c2a...",
        steps: [
          "1. Subscribe to live webhook topics",
          "2. Verify HMAC signature header",
        ],
      },
    ];

    if (mode === "callout-reference") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Developer Docs"
            title="Admonitions & Best-Practice Rules"
            subtitle="Standardized callouts for tips, security warnings, and runtime notes."
          />
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {pages.map((p) => (
              <Card
                key={p.title}
                theme={theme}
                className="p-4 space-y-2"
                style={{ borderLeft: `4px solid ${p.calloutColor}` }}
              >
                <span
                  className="inline-block px-2 py-0.5 text-[10px] font-mono font-bold rounded"
                  style={{
                    backgroundColor: `${p.calloutColor}20`,
                    color: p.calloutColor,
                  }}
                >
                  {p.calloutType}
                </span>
                <div className="text-[14px] font-bold">{p.title}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {p.callout}
                </div>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    if (mode === "docs-accordion-steps") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Step Guides"
            title="Collapsible Implementation Guides"
            subtitle="Click any step below to expand setup instructions and code."
          />
          <div className="space-y-2.5">
            {pages.map((p, idx) => {
              const isOpen = openStepDoc === idx;
              return (
                <Card
                  key={p.title}
                  theme={theme}
                  active={isOpen}
                  className="overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenStepDoc(isOpen ? -1 : idx);
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 text-left cursor-pointer"
                  >
                    <span className="text-[13px] font-bold">
                      {String(idx + 1).padStart(2, "0")}. {p.title}
                    </span>
                    <span
                      className="text-[11px] font-mono"
                      style={{ color: theme.colors.primary }}
                    >
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      className="px-4 pb-4 pt-3 space-y-2.5"
                      style={{ borderTop: `1px solid ${theme.colors.border}` }}
                    >
                      <div
                        className="p-2.5 text-[11px]"
                        style={{
                          backgroundColor: theme.colors.surfaceAlt,
                          borderLeft: `4px solid ${p.calloutColor}`,
                        }}
                      >
                        <strong
                          className="font-mono text-[10px] mr-1"
                          style={{ color: p.calloutColor }}
                        >
                          {p.calloutType}:
                        </strong>
                        {p.callout}
                      </div>
                      <pre
                        className="p-3 text-[11px] font-mono overflow-x-auto rounded"
                        style={{
                          backgroundColor: "#0c1220",
                          color: "#e2e8f0",
                        }}
                      >
                        {p.code}
                      </pre>
                      <div className="space-y-1 text-[11px]">
                        {p.steps.map((s) => (
                          <div key={s}>{s}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      );
    }

    const activePage = pages[docIndex % pages.length];
    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Developer Docs"
          title="Interactive Getting Started Guide"
          subtitle="Click topics in the sidebar to inspect setup steps and code."
        />
        <div
          className={`grid gap-5 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <Card
            theme={theme}
            className={`${isMobile ? "" : "col-span-4"} p-3 space-y-1 self-start`}
          >
            <div
              className="px-2 pb-2 mb-1 text-[10px] font-mono font-bold uppercase"
              style={{
                borderBottom: `1px solid ${theme.colors.border}`,
                color: theme.colors.textMuted,
              }}
            >
              Docs / Core
            </div>
            {pages.map((p, idx) => {
              const act = docIndex % pages.length === idx;
              return (
                <button
                  key={p.title}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDocIndex(idx);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded text-[12px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: act
                      ? `${theme.colors.primary}20`
                      : "transparent",
                    color: act ? theme.colors.primary : theme.colors.textMuted,
                  }}
                >
                  {p.title}
                </button>
              );
            })}
          </Card>

          <Card
            theme={theme}
            active
            className={`${isMobile ? "" : "col-span-8"} p-5 space-y-3`}
          >
            <div
              className="text-[10px] font-mono font-semibold"
              style={{ color: theme.colors.primary }}
            >
              Docs / {activePage.cat} / {activePage.title}
            </div>
            <div className="text-[18px] font-extrabold">{activePage.title}</div>
            <p
              className="text-[12px]"
              style={{ color: theme.colors.textMuted }}
            >
              {activePage.desc}
            </p>
            <div
              className="p-3 text-[11px]"
              style={{
                backgroundColor: theme.colors.surfaceAlt,
                borderLeft: `4px solid ${activePage.calloutColor}`,
              }}
            >
              <strong
                className="font-mono text-[10px] mr-1"
                style={{ color: activePage.calloutColor }}
              >
                {activePage.calloutType}:
              </strong>
              {activePage.callout}
            </div>
            <pre
              className="p-3 text-[11px] font-mono overflow-x-auto rounded"
              style={{ backgroundColor: "#0c1220", color: "#e2e8f0" }}
            >
              {activePage.code}
            </pre>
          </Card>
        </div>
      </div>
    );
  }

  if (type === "api-reference") {
    if (mode === "api-endpoint-accordion") {
      const endpoints = [
        {
          method: "POST",
          color: theme.colors.primary,
          path: "/v2/events/track",
          type: "string · required",
          desc: "Ingest and index a real-time user event with optional metadata properties.",
          curl: `curl -X POST https://api.pulsegrid.dev/v2/events/track \\\n  -H "Authorization: Bearer $PULSE_KEY" \\\n  -d '{"event":"doc_viewed"}'`,
        },
        {
          method: "GET",
          color: theme.colors.success,
          path: "/v2/events/{id}",
          type: "string · required",
          desc: "Retrieve full ingestion trace and processing status by event ID.",
          curl: `curl https://api.pulsegrid.dev/v2/events/evt_01J9XK72 \\\n  -H "Authorization: Bearer $PULSE_KEY"`,
        },
        {
          method: "PUT",
          color: theme.colors.warning,
          path: "/v2/users/{id}/traits",
          type: "object · optional",
          desc: "Upsert custom workspace or user profile traits atomically.",
          curl: `curl -X PUT https://api.pulsegrid.dev/v2/users/usr_492/traits \\\n  -d '{"plan":"pro"}'`,
        },
        {
          method: "DELETE",
          color: theme.colors.error,
          path: "/v2/webhooks/{id}",
          type: "ISO-8601 · optional",
          desc: "Revoke an active webhook endpoint subscription immediately.",
          curl: `curl -X DELETE https://api.pulsegrid.dev/v2/webhooks/wh_821`,
        },
      ];

      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="API Endpoints"
            title="REST Endpoints & Examples"
            subtitle="Click any endpoint row to inspect its description and cURL call."
          />
          <div className="space-y-2.5">
            {endpoints.map((ep, idx) => {
              const isOpen = openEndpoint === idx;
              return (
                <Card
                  key={ep.path}
                  theme={theme}
                  active={isOpen}
                  className="overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenEndpoint(isOpen ? -1 : idx);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono font-extrabold"
                        style={{
                          backgroundColor: `${ep.color}22`,
                          color: ep.color,
                        }}
                      >
                        {ep.method}
                      </span>
                      <code className="text-[12px] font-mono font-bold">
                        {ep.path}
                      </code>
                      <span
                        className="text-[10px] font-mono"
                        style={{ color: theme.colors.textMuted }}
                      >
                        {ep.type}
                      </span>
                    </div>
                    <span
                      className="text-[11px]"
                      style={{ color: theme.colors.primary }}
                    >
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      className="px-4 pb-4 pt-3 space-y-2.5"
                      style={{ borderTop: `1px solid ${theme.colors.border}` }}
                    >
                      <p
                        className="text-[11px]"
                        style={{ color: theme.colors.textMuted }}
                      >
                        {ep.desc}
                      </p>
                      <pre
                        className="p-3 text-[11px] font-mono rounded overflow-x-auto"
                        style={{
                          backgroundColor: "#0c1220",
                          color: "#e2e8f0",
                        }}
                      >
                        {ep.curl}
                      </pre>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      );
    }

    const snippets = [
      {
        lang: "cURL",
        code: `curl -X POST https://api.pulsegrid.dev/v2/events/track \\\n  -H "Authorization: Bearer $PULSE_KEY" \\\n  -d '{"event":"doc_viewed","user_id":"usr_492"}'`,
      },
      {
        lang: "TypeScript",
        code: `import { PulseClient } from '@pulsegrid/sdk';\nconst client = new PulseClient(process.env.PULSE_KEY!);\nawait client.events.track({ event: 'doc_viewed', userId: 'usr_492' });`,
      },
      {
        lang: "Python",
        code: `from pulsegrid import PulseClient\nclient = PulseClient(api_key=os.environ["PULSE_KEY"])\nclient.events.track(event="doc_viewed", user_id="usr_492")`,
      },
    ];
    const activeSnippet = snippets[apiLang % snippets.length];

    const playground = (
      <div
        className="overflow-hidden"
        style={{
          backgroundColor: "#0c1220",
          border: "1px solid rgba(148,163,184,0.28)",
          borderRadius: theme.shape.radius,
        }}
      >
        <div
          className="flex items-center justify-between px-3 py-2"
          style={{
            backgroundColor: "rgba(255,255,255,0.04)",
            borderBottom: "1px solid rgba(148,163,184,0.16)",
          }}
        >
          <div className="flex gap-1.5">
            {snippets.map((s, idx) => {
              const act = apiLang % snippets.length === idx;
              return (
                <button
                  key={s.lang}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setApiLang(idx);
                  }}
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer"
                  style={{
                    backgroundColor: act
                      ? "rgba(99,102,241,0.3)"
                      : "transparent",
                    color: act ? "#ffffff" : "#94a3b8",
                  }}
                >
                  {s.lang}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCopiedApi(true);
              setTimeout(() => setCopiedApi(false), 1400);
            }}
            className="px-2 py-0.5 rounded border border-slate-600/50 bg-white/5 text-[10px] font-mono text-slate-200 cursor-pointer"
          >
            {copiedApi ? "Copied ✓" : "Copy"}
          </button>
        </div>
        <pre className="p-3.5 text-[11px] font-mono text-slate-200 overflow-x-auto">
          {activeSnippet.code}
        </pre>
        <div
          className="p-3 text-[11px] font-mono"
          style={{
            borderTop: "1px solid rgba(148,163,184,0.16)",
            backgroundColor: "rgba(15,23,42,0.7)",
          }}
        >
          <div
            className="text-[10px] font-bold mb-1"
            style={{ color: theme.colors.success }}
          >
            Response · 200 OK
          </div>
          <pre className="text-slate-300">{`{ "id": "evt_01J9XK72", "status": "indexed" }`}</pre>
        </div>
      </div>
    );

    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="API Reference"
          title="Track & Index Custom Events"
          subtitle="Typed parameters paired with runnable cURL, TypeScript, and Python examples."
        />
        {mode === "sdk-snippets" ? (
          playground
        ) : (
          <div
            className={`grid gap-5 items-start ${
              isMobile ? "grid-cols-1" : "grid-cols-12"
            }`}
          >
            <Card
              theme={theme}
              className={`${isMobile ? "" : "col-span-5"} p-4 space-y-3`}
            >
              <div className="flex items-center gap-2 p-2" style={pillBox}>
                <span
                  className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded"
                  style={{
                    backgroundColor: `${theme.colors.primary}20`,
                    color: theme.colors.primary,
                  }}
                >
                  POST
                </span>
                <code className="text-[11px] font-mono font-semibold">
                  /v2/events/track
                </code>
              </div>
              <div
                className="text-[10px] font-mono font-bold uppercase"
                style={{ color: theme.colors.textMuted }}
              >
                Body Parameters
              </div>
              {[
                [
                  "event",
                  "string",
                  "required",
                  "Canonical snake_case event name.",
                ],
                [
                  "user_id",
                  "string",
                  "required",
                  "User or workspace identifier.",
                ],
                [
                  "properties",
                  "object",
                  "optional",
                  "Custom metadata dictionary.",
                ],
              ].map(([name, tp, req, desc]) => (
                <div
                  key={name}
                  className="pt-2 space-y-0.5"
                  style={{ borderTop: `1px solid ${theme.colors.border}` }}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-mono">
                    <span className="font-bold">{name}</span>
                    <span style={{ color: theme.colors.primary }}>{tp}</span>
                    <span
                      className="px-1 py-0.2 text-[9px] rounded"
                      style={{
                        ...pillBox,
                        color:
                          req === "required"
                            ? theme.colors.error
                            : theme.colors.textMuted,
                      }}
                    >
                      {req}
                    </span>
                  </div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {desc}
                  </div>
                </div>
              ))}
            </Card>
            <div className={isMobile ? "" : "col-span-7"}>{playground}</div>
          </div>
        )}
      </div>
    );
  }

  if (type === "changelog-releases") {
    const releases = [
      {
        ver: "v2.8.0",
        kind: "Feature",
        date: "Dec 22, 2026",
        title: "Interactive API Playground & Multi-Language SDK Tabs",
        desc: "Live cURL, TypeScript, and Python switchers with one-click copy.",
        notes: [
          "Formatted 200 OK JSON payload previews",
          "Explicit required vs optional parameter badges",
        ],
      },
      {
        ver: "v2.7.4",
        kind: "Improvement",
        date: "Dec 14, 2026",
        title: "3× Faster Edge Search Across All Documentation",
        desc: "Full-text indexing resolves in under 18ms.",
        notes: [
          "Keyboard-first ⌘K / Ctrl+K command bar",
          "Instant topic pill filtering",
        ],
      },
      {
        ver: "v2.7.1",
        kind: "Fix",
        date: "Dec 05, 2026",
        title: "Fixed Sticky Header Offset on TOC Anchor Jumps",
        desc: "Resolved scroll-margin alignment for nested H3 headings.",
        notes: ["Smooth anchor scroll offset across viewports"],
      },
    ];

    if (mode === "release-spotlight-slider") {
      const curRel = releases[releaseSlide % releases.length];
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Version Spotlight"
            title="Release Notes & Version History"
            subtitle="Step through recent SemVer releases with dynamic pagination."
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setReleaseSlide(
                  (s) => (s + releases.length - 1) % releases.length,
                );
              }}
              className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={pillBox}
            >
              ‹
            </button>
            <Card theme={theme} active className="flex-1 p-5 space-y-2.5">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <div className="flex items-center gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full font-bold"
                    style={{
                      backgroundColor: `${theme.colors.primary}20`,
                      color: theme.colors.primary,
                    }}
                  >
                    {curRel.ver}
                  </span>
                  <span
                    className="font-bold"
                    style={{ color: theme.colors.success }}
                  >
                    {curRel.kind}
                  </span>
                </div>
                <span style={{ color: theme.colors.textMuted }}>
                  {curRel.date}
                </span>
              </div>
              <div className="text-[16px] font-extrabold">{curRel.title}</div>
              <p
                className="text-[12px]"
                style={{ color: theme.colors.textMuted }}
              >
                {curRel.desc}
              </p>
              <div className="space-y-1 text-[11px]">
                {curRel.notes.map((n) => (
                  <div key={n}>• {n}</div>
                ))}
              </div>
            </Card>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setReleaseSlide((s) => (s + 1) % releases.length);
              }}
              className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: theme.colors.primary,
                color: theme.colors.onPrimary,
              }}
            >
              ›
            </button>
          </div>
          <div className="mt-4 flex justify-center gap-1.5">
            {releases.map((r, idx) => {
              const act = releaseSlide % releases.length === idx;
              return (
                <button
                  key={r.ver}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReleaseSlide(idx);
                  }}
                  className="h-7 min-w-7 px-2 rounded text-[10px] font-mono font-bold cursor-pointer"
                  style={{
                    backgroundColor: act
                      ? theme.colors.primary
                      : theme.colors.surfaceAlt,
                    color: act ? theme.colors.onPrimary : theme.colors.text,
                    border: `1px solid ${
                      act ? theme.colors.primary : theme.colors.border
                    }`,
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (mode === "release-cards") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Changelog"
            title="Release Notes & Version History"
            subtitle="Track new capabilities, improvements, and fixes by SemVer."
          />
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {releases.map((r) => (
              <Card key={r.ver} theme={theme} className="p-4 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span
                    className="px-2 py-0.5 rounded-full font-bold"
                    style={{
                      backgroundColor: `${theme.colors.primary}20`,
                      color: theme.colors.primary,
                    }}
                  >
                    {r.ver}
                  </span>
                  <span style={{ color: theme.colors.success }}>{r.kind}</span>
                </div>
                <div className="text-[13px] font-bold">{r.title}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {r.desc}
                </div>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    const visible = releases.filter(
      (r) =>
        changelogFilter === "all" || r.kind.toLowerCase() === changelogFilter,
    );

    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Changelog"
          title="Release Notes & Version History"
          subtitle="Filter by release impact across recent SemVer versions."
        />
        <div className="flex flex-wrap gap-1.5 mb-4">
          {["All", "Feature", "Improvement", "Fix"].map((k) => {
            const slug = k.toLowerCase();
            const act = changelogFilter === slug;
            return (
              <button
                key={k}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setChangelogFilter(slug);
                }}
                className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold cursor-pointer"
                style={{
                  backgroundColor: act
                    ? theme.colors.primary
                    : theme.colors.surface,
                  color: act ? theme.colors.onPrimary : theme.colors.textMuted,
                  border: `1px solid ${
                    act ? theme.colors.primary : theme.colors.border
                  }`,
                }}
              >
                {k}
              </button>
            );
          })}
        </div>
        <div
          className="pl-5 space-y-3"
          style={{ borderLeft: `2px solid ${theme.colors.border}` }}
        >
          {visible.map((r) => (
            <Card key={r.ver} theme={theme} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded-full font-bold"
                    style={{
                      backgroundColor: `${theme.colors.primary}20`,
                      color: theme.colors.primary,
                    }}
                  >
                    {r.ver}
                  </span>
                  <span style={{ color: theme.colors.success }}>{r.kind}</span>
                </div>
                <span style={{ color: theme.colors.textMuted }}>{r.date}</span>
              </div>
              <div className="text-[14px] font-bold">{r.title}</div>
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                {r.desc}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (type === "course-curriculum") {
    const modules = [
      {
        badge: "Module 01",
        dur: "4 lessons · 55m",
        title: "Information Architecture & Content Modeling",
        desc: "Separate conceptual essays, step-by-step tutorials, and reference specs.",
        lessons: [
          "01. Mapping reader intent (12m)",
          "02. Category taxonomies (15m)",
          "03. Lab: Auditing knowledge tree (28m)",
        ],
      },
      {
        badge: "Module 02",
        dur: "5 lessons · 1h 40m",
        title: "Reading Typography, Sticky TOC & Callouts",
        desc: "Configure optimal prose measure and admonition blocks.",
        lessons: [
          "01. 68ch reading column setup (18m)",
          "02. Tip, Warning & Note callouts (22m)",
        ],
      },
      {
        badge: "Module 03",
        dur: "4 lessons · 1h 50m",
        title: "API Reference Specs & Code Playgrounds",
        desc: "Structure HTTP method badges and multi-runtime tabs.",
        lessons: [
          "01. Documenting REST endpoints (25m)",
          "02. cURL / TS / Python switchers (20m)",
        ],
      },
    ];

    if (mode === "video-lessons-slider") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Video Lessons"
            title="Hands-On Video Walkthroughs"
            subtitle="Interactive Plyr video lessons carousel."
          />
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {modules.map((m, idx) => {
              const isPlaying = videoPlaying === idx;
              return (
                <Card key={m.badge} theme={theme} className="overflow-hidden">
                  <div className="relative h-28 bg-slate-950 overflow-hidden">
                    <img
                      src={`/demo/poster-${(idx % 4) + 1}.webp`}
                      alt={m.title}
                      className="h-full w-full object-cover opacity-75"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setVideoPlaying(isPlaying ? null : idx);
                      }}
                      className="absolute inset-0 flex items-center justify-center cursor-pointer"
                    >
                      <span
                        className="h-10 w-10 rounded-full flex items-center justify-center text-[13px] shadow-lg"
                        style={{
                          backgroundColor: theme.colors.primary,
                          color: theme.colors.onPrimary,
                        }}
                      >
                        {isPlaying ? "❚❚" : "▶"}
                      </span>
                    </button>
                  </div>
                  <div className="p-3 space-y-1.5">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span
                        className="font-bold"
                        style={{ color: theme.colors.primary }}
                      >
                        {m.badge}
                      </span>
                      <span style={{ color: theme.colors.textMuted }}>
                        {isPlaying ? "Playing..." : m.dur}
                      </span>
                    </div>
                    <div className="text-[12px] font-bold leading-snug">
                      {m.title}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      );
    }

    if (mode === "learning-tracks") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Course Syllabus"
            title="Structured Curriculum & Learning Tracks"
            subtitle="Self-paced modules paired with practical exercises."
          />
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {modules.map((m) => (
              <Card key={m.badge} theme={theme} className="p-4 space-y-2.5">
                <div className="flex justify-between text-[10px] font-mono">
                  <span
                    className="px-2 py-0.5 rounded-full font-bold"
                    style={{
                      backgroundColor: `${theme.colors.primary}20`,
                      color: theme.colors.primary,
                    }}
                  >
                    {m.badge}
                  </span>
                  <span style={{ color: theme.colors.textMuted }}>{m.dur}</span>
                </div>
                <div className="text-[14px] font-bold">{m.title}</div>
                <div
                  className="pt-2 space-y-1 text-[11px]"
                  style={{ borderTop: `1px solid ${theme.colors.border}` }}
                >
                  {m.lessons.map((l) => (
                    <div key={l}>▶ {l}</div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Course Syllabus"
          title="Structured Curriculum & Hands-On Labs"
          subtitle="Click any module to expand its lessons and labs."
        />
        <div
          className="flex items-center justify-between gap-2 px-4 py-2.5 mb-3 text-[11px] font-mono"
          style={pillBox}
        >
          <span className="font-bold">3 Modules · 13 Lessons · 4h 25m</span>
          <span
            className="px-2 py-0.5 rounded-full font-bold"
            style={{
              backgroundColor: `${theme.colors.primary}20`,
              color: theme.colors.primary,
            }}
          >
            Intermediate
          </span>
        </div>
        <div className="space-y-2.5">
          {modules.map((m, idx) => {
            const isOpen = openModule === idx;
            return (
              <Card
                key={m.badge}
                theme={theme}
                active={isOpen}
                className="overflow-hidden"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenModule(isOpen ? -1 : idx);
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-mono font-bold"
                      style={{
                        backgroundColor: `${theme.colors.primary}20`,
                        color: theme.colors.primary,
                      }}
                    >
                      {m.badge}
                    </span>
                    <span className="text-[13px] font-bold">{m.title}</span>
                  </div>
                  <span
                    className="text-[10px] font-mono shrink-0"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {m.dur} {isOpen ? "▲" : "▼"}
                  </span>
                </button>
                {isOpen && (
                  <div
                    className="px-4 pb-3.5 pt-2.5 space-y-2"
                    style={{ borderTop: `1px solid ${theme.colors.border}` }}
                  >
                    <p
                      className="text-[11px]"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {m.desc}
                    </p>
                    <div className="space-y-1.5">
                      {m.lessons.map((l) => (
                        <div
                          key={l}
                          className="px-3 py-1.5 text-[11px] flex items-center gap-2"
                          style={pillBox}
                        >
                          <span style={{ color: theme.colors.primary }}>▶</span>
                          <span>{l}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === "knowledge-categories") {
    const categories = [
      {
        letter: "A",
        count: "14 articles",
        title: "Getting Started",
        desc: "Workspace setup, API keys, and launch checklists.",
        links: ["5-minute quickstart", "Environment variables", "First deploy"],
      },
      {
        letter: "B",
        count: "18 articles",
        title: "APIs & Webhooks",
        desc: "Endpoints, typed SDKs, retries, and signature checks.",
        links: ["Bearer token auth", "HMAC verification", "Rate limits"],
      },
      {
        letter: "C",
        count: "11 articles",
        title: "Security & Governance",
        desc: "RBAC permissions, SAML SSO, and compliance logs.",
        links: ["Configuring SAML 2.0", "Team roles", "Audit exports"],
      },
      {
        letter: "D",
        count: "9 articles",
        title: "Billing & Workspaces",
        desc: "Seats, usage quotas, invoices, and plan upgrades.",
        links: ["Upgrading seats", "PDF invoices", "Usage alerts"],
      },
    ];

    if (mode === "glossary-hover-cards") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Hover Reveal Glossary"
            title="Core Concepts & Interactive Cards"
            subtitle="Hover or click a card to reveal definitions and related guides."
          />
          <div
            className={`grid gap-3.5 ${
              isMobile ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            {categories.map((c, idx) => {
              const isOpen = hoveredGlossary === idx;
              return (
                <Card
                  key={c.title}
                  theme={theme}
                  active={isOpen}
                  className="overflow-hidden"
                >
                  <div
                    onMouseEnter={() => setHoveredGlossary(idx)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHoveredGlossary(idx);
                    }}
                    className="px-4 py-3 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-[13px] font-bold">
                      {c.letter} · {c.title}
                    </span>
                    <span
                      className="text-[11px]"
                      style={{ color: theme.colors.primary }}
                    >
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </div>
                  {isOpen && (
                    <div
                      className="px-4 pb-3.5 pt-2.5 space-y-1.5"
                      style={{ borderTop: `1px solid ${theme.colors.border}` }}
                    >
                      <div
                        className="text-[11px]"
                        style={{ color: theme.colors.textMuted }}
                      >
                        {c.desc}
                      </div>
                      <div
                        className="text-[10px] font-mono font-semibold"
                        style={{ color: theme.colors.primary }}
                      >
                        {c.links.join(" · ")}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      );
    }

    if (mode === "glossary-index") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Glossary Index"
            title="Core Concepts & Technical Terms"
            subtitle="Alphabetical reference of platform terminology."
          />
          <div style={{ borderTop: `1px solid ${theme.colors.border}` }}>
            {categories.slice(0, 3).map((c) => (
              <div
                key={c.title}
                className={`grid gap-3 py-3.5 items-baseline ${
                  isMobile ? "grid-cols-1" : "grid-cols-12"
                }`}
                style={{ borderBottom: `1px solid ${theme.colors.border}` }}
              >
                <div
                  className={`${isMobile ? "" : "col-span-1"} text-[14px] font-mono font-extrabold`}
                  style={{ color: theme.colors.primary }}
                >
                  {c.letter}
                </div>
                <div
                  className={`${isMobile ? "" : "col-span-4"} text-[13px] font-bold`}
                >
                  {c.title}
                </div>
                <div
                  className={`${isMobile ? "" : "col-span-7"} text-[11px]`}
                  style={{ color: theme.colors.textMuted }}
                >
                  {c.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Help Center Directory"
          title="Browse by Topic & Core Guides"
          subtitle="Jump straight into the most-read articles across every category."
        />
        <div
          className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {categories.slice(0, 3).map((c) => (
            <Card key={c.title} theme={theme} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span
                  className="h-8 w-8 rounded flex items-center justify-center text-[13px]"
                  style={{
                    backgroundColor: `${theme.colors.primary}20`,
                    color: theme.colors.primary,
                  }}
                >
                  📖
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-mono"
                  style={pillBox}
                >
                  {c.count}
                </span>
              </div>
              <div className="text-[14px] font-bold">{c.title}</div>
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                {c.desc}
              </div>
              <div
                className="pt-2 space-y-1 text-[11px] font-semibold"
                style={{
                  borderTop: `1px solid ${theme.colors.border}`,
                  color: theme.colors.primary,
                }}
              >
                {c.links.map((lnk) => (
                  <div key={lnk}>→ {lnk}</div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (type === "author-dispatch") {
    const writers = [
      {
        name: "Elena Vance",
        role: "Editor-in-Chief",
        beat: "Architecture & Docs",
        count: "46 articles",
        bio: "Leads editorial direction, documentation standards, and systems essays.",
        quote:
          "Switching our API portal to PulseDocs cut developer onboarding time in half.",
      },
      {
        name: "Marcus Klein",
        role: "Staff Systems Engineer",
        beat: "APIs & Latency",
        count: "31 articles",
        bio: "Writes postmortems on distributed caching, webhooks, and SDK design.",
        quote:
          "The multi-runtime cURL & TypeScript tabs eliminated 40% of integration tickets.",
      },
      {
        name: "Sofia Lindqvist",
        role: "Design Systems Lead",
        beat: "Typography & UX",
        count: "28 articles",
        bio: "Covers longform reading ergonomics, WCAG, and design token governance.",
        quote:
          "Readable 68ch prose columns and clean callouts make long technical guides effortless.",
      },
    ];

    if (mode === "reader-reviews") {
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Reader Reviews"
            title="What Developers & Readers Say"
            subtitle="Verified feedback from engineers, editors, and course students."
          />
          <div
            className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {writers.map((w, idx) => (
              <Card
                key={w.name}
                theme={theme}
                className="p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="text-[13px] text-amber-400">★★★★★</div>
                  <p className="text-[12px] leading-relaxed">“{w.quote}”</p>
                </div>
                <div
                  className="pt-2.5 flex items-center gap-2.5"
                  style={{ borderTop: `1px solid ${theme.colors.border}` }}
                >
                  <img
                    src={
                      idx % 2 === 0 ? "/demo/avatar.webp" : "/demo/avatar-1.webp"
                    }
                    alt={w.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                  <div>
                    <div className="text-[12px] font-bold">{w.name}</div>
                    <div
                      className="text-[10px]"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {w.role}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    if (mode === "author-spotlight") {
      const lead = writers[0];
      return (
        <div className="px-7 py-7">
          <ContentSectionHeader
            theme={theme}
            eyebrow="Editorial Spotlight"
            title="Meet Our Lead Editor"
            subtitle="Curating weekly technical dispatches and architectural guides."
          />
          <Card
            theme={theme}
            className="p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 flex-1 min-w-[240px]">
              <img
                src="/demo/avatar.webp"
                alt={lead.name}
                className="h-14 w-14 rounded-full object-cover shrink-0"
                style={{ border: `2px solid ${theme.colors.primary}` }}
              />
              <div className="space-y-1">
                <div
                  className="text-[10px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {lead.beat} · {lead.count}
                </div>
                <div className="text-[15px] font-bold">{lead.name}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {lead.bio}
                </div>
              </div>
            </div>
            <Btn theme={theme} label="All Dispatches →" secondary small />
          </Card>
        </div>
      );
    }

    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Editorial Board"
          title="Meet the Writers & Maintainers"
          subtitle="Practitioners behind our engineering dispatches, docs, and courses."
        />
        <div
          className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {writers.map((w, idx) => (
            <Card key={w.name} theme={theme} className="p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <img
                  src={
                    idx % 2 === 0 ? "/demo/avatar.webp" : "/demo/avatar-1.webp"
                  }
                  alt={w.name}
                  className="h-10 w-10 rounded-full object-cover"
                  style={{ border: `1px solid ${theme.colors.border}` }}
                />
                <div>
                  <div className="text-[13px] font-bold">{w.name}</div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {w.role}
                  </div>
                </div>
              </div>
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                {w.bio}
              </div>
              <div
                className="pt-2 flex justify-between text-[10px] font-mono"
                style={{ borderTop: `1px solid ${theme.colors.border}` }}
              >
                <span
                  className="font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {w.beat}
                </span>
                <span style={{ color: theme.colors.textMuted }}>{w.count}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // newsletter-archive
  if (mode === "issue-flex-gallery") {
    const issues = [
      {
        num: "Issue #48",
        date: "Dec 20",
        title: "Cutting Time-to-First-Call to 20 Min",
        desc: "Interactive quickstarts, realistic defaults, and copyable CLI snippets.",
      },
      {
        num: "Issue #47",
        date: "Dec 13",
        title: "Anatomy of a High-Trust API Reference",
        desc: "Pairing parameter specs with multi-language code tabs and 200 OK payloads.",
      },
      {
        num: "Issue #46",
        date: "Dec 06",
        title: "How Structured Release Notes Lift Adoption",
        desc: "Tagging SemVer entries by impact and linking directly to migration guides.",
      },
      {
        num: "Issue #45",
        date: "Nov 29",
        title: "Sticky Margin Outlines Double Read-Through",
        desc: "Scroll depth heatmaps from 40+ developer documentation portals.",
      },
    ];

    return (
      <div className="px-7 py-7">
        <ContentSectionHeader
          theme={theme}
          eyebrow="Past Issues Strip"
          title="Expandable Dispatch Archive"
          subtitle="Click any issue card to expand its summary."
        />
        <div className="flex justify-end gap-1.5 mb-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFlexIssueIdx((i) => (i + issues.length - 1) % issues.length);
            }}
            className="h-7 w-7 rounded-full flex items-center justify-center cursor-pointer"
            style={pillBox}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFlexIssueIdx((i) => (i + 1) % issues.length);
            }}
            className="h-7 w-7 rounded-full flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: theme.colors.primary,
              color: theme.colors.onPrimary,
            }}
          >
            ›
          </button>
        </div>
        <div className={`flex gap-2.5 ${isMobile ? "flex-col" : "flex-row"}`}>
          {issues.map((iss, idx) => {
            const isExp = flexIssueIdx % issues.length === idx;
            return (
              <div
                key={iss.num}
                onClick={(e) => {
                  e.stopPropagation();
                  setFlexIssueIdx(idx);
                }}
                className="p-3.5 cursor-pointer transition-all"
                style={{
                  flex: isExp ? "2.4 1 0%" : "1 1 0%",
                  backgroundColor: isExp
                    ? theme.colors.surfaceAlt
                    : theme.colors.surface,
                  border: `1px solid ${
                    isExp ? theme.colors.primary : theme.colors.border
                  }`,
                  borderRadius: theme.shape.radius,
                }}
              >
                <div
                  className="text-[10px] font-mono font-bold mb-1"
                  style={{ color: theme.colors.primary }}
                >
                  {iss.num} · {iss.date}
                </div>
                <div className="text-[12px] font-bold leading-snug">
                  {iss.title}
                </div>
                {isExp && (
                  <p
                    className="mt-2 text-[11px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {iss.desc}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === "reader-banner") {
    return (
      <div className="px-7 py-7">
        <Card
          theme={theme}
          active
          className="p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-[440px]">
            <div className="text-[17px] font-extrabold">
              Weekly Dispatches on Craft & Docs
            </div>
            <p className="text-[12px]" style={{ color: theme.colors.textMuted }}>
              One curated issue every Thursday covering architecture guides and
              release highlights.
            </p>
          </div>
          <div className="flex gap-2 flex-1 max-w-[360px] min-w-[220px]">
            <span
              className="flex-1 px-3 py-2 text-[11px] rounded"
              style={{
                backgroundColor: theme.colors.bg,
                border: `1px solid ${theme.colors.border}`,
                color: theme.colors.textMuted,
              }}
            >
              reader@company.com
            </span>
            <Btn theme={theme} label="Subscribe Free" small />
          </div>
        </Card>
      </div>
    );
  }

  const subscribeBox = (
    <Card theme={theme} active className="p-5 space-y-3">
      <span
        className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
        style={{
          backgroundColor: `${theme.colors.primary}20`,
          color: theme.colors.primary,
        }}
      >
        18,400+ engineers & editors subscribed
      </span>
      <div className="text-[16px] font-extrabold">
        Weekly Dispatches on Craft & Docs
      </div>
      <p className="text-[11px]" style={{ color: theme.colors.textMuted }}>
        One curated issue every Thursday covering architecture guides and release
        highlights.
      </p>
      <div className="flex gap-2">
        <span
          className="flex-1 px-3 py-2 text-[11px] rounded"
          style={{
            backgroundColor: theme.colors.bg,
            border: `1px solid ${theme.colors.border}`,
            color: theme.colors.textMuted,
          }}
        >
          reader@company.com
        </span>
        <Btn theme={theme} label="Subscribe Free" small />
      </div>
    </Card>
  );

  return (
    <div className="px-7 py-7">
      <ContentSectionHeader
        theme={theme}
        eyebrow="Editorial Dispatch"
        title="Weekly Dispatches & Issue Archive"
        subtitle="Zero fluff—practical technical essays delivered every week."
      />
      <div
        className={`grid gap-6 items-start ${
          isMobile ? "grid-cols-1" : "grid-cols-12"
        }`}
      >
        <div className={isMobile ? "" : "col-span-6"}>{subscribeBox}</div>
        <div
          className={isMobile ? "" : "col-span-6"}
          style={{ borderTop: `1px solid ${theme.colors.border}` }}
        >
          {[
            [
              "Issue #48 · Dec 20",
              "Cutting Developer Time-to-First-Call from 3 Days to 20 Min",
            ],
            [
              "Issue #47 · Dec 13",
              "Anatomy of a High-Trust API Reference Page",
            ],
            [
              "Issue #46 · Dec 06",
              "How Structured Release Notes Lifted Adoption by 52%",
            ],
          ].map(([meta, title]) => (
            <div
              key={meta}
              className="py-3 space-y-0.5"
              style={{ borderBottom: `1px solid ${theme.colors.border}` }}
            >
              <div
                className="text-[10px] font-mono font-bold"
                style={{ color: theme.colors.primary }}
              >
                {meta}
              </div>
              <div className="text-[13px] font-bold">{title}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}