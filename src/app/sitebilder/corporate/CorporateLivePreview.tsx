"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  BLOCK_DISPLAY_MODES,
  LANDING_BLOCK_CATALOG,
  type BlueprintBlockItem,
} from "../aiSiteBuilderPresets";
import {
  CONTENT_BLOCK_CATALOG,
  CONTENT_DISPLAY_MODES,
  isNativeContentBlockType,
} from "../content/contentPresets";
import { ContentBlockMarkup } from "../content/ContentLivePreview";
import {
  CORPORATE_BLOCK_CATALOG,
  CORPORATE_DISPLAY_MODES,
  isNativeCorporateBlockType,
  type CorporateBlueprintItem,
} from "./corporatePresets";
import {
  ECOMMERCE_BLOCK_CATALOG,
  ECOMMERCE_DISPLAY_MODES,
  isNativeEcommerceBlockType,
} from "../ecommerce/ecommercePresets";
import { EcommerceBlockMarkup } from "../ecommerce/EcommerceLivePreview";
import {
  LIBRARY_NODE_CATALOG,
  getLibraryNodeMeta,
  isLibraryNodeType,
} from "../library/libraryNodeCatalog";
import {
  getPageSkeletonById,
  type ActiveSkeletonConfig,
  type SkeletonZoneRole,
} from "../skeletons/pageSkeletonPresets";
import { Btn, Card, type PreviewDevice } from "../preview/previewPrimitives";
import {
  DeviceToggle,
  PreviewZoomModal,
  ScaledStageFrame,
} from "../preview/PreviewStageChrome";
import { SectionMarkupPreview } from "../SectionLivePreview";
import { useSkeletonLayoutStore } from "../builder/useSkeletonLayoutStore";
import type { BuilderPanel } from "../builder/panelModel";
import type { ZoneLayoutVariantId } from "../builder/zoneLayoutVariants";
import { ZONE_LABELS } from "../builder/zoneModel";
import {
  buildZoneTree,
  resolveBlockSlot,
  type ZoneAreaNode,
} from "../builder/zoneTree";

const libraryJsonCache = new Map<string, HtmlNode[]>();
const libraryJsonInflight = new Map<string, Promise<HtmlNode[]>>();

function fetchLibraryJson(path: string): Promise<HtmlNode[]> {
  const cached = libraryJsonCache.get(path);
  if (cached) return Promise.resolve(cached);

  const existing = libraryJsonInflight.get(path);
  if (existing) return existing;

  const promise = fetch(path)
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as unknown;
      const list = Array.isArray(data) ? (data as HtmlNode[]) : [data as HtmlNode];
      libraryJsonCache.set(path, list);
      return list;
    })
    .finally(() => {
      libraryJsonInflight.delete(path);
    });

  libraryJsonInflight.set(path, promise);
  return promise;
}

const VOID_HTML_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const REACT_ATTR_MAP: Record<string, string> = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  readonly: "readOnly",
  maxlength: "maxLength",
  minlength: "minLength",
  colspan: "colSpan",
  rowspan: "rowSpan",
  allowfullscreen: "allowFullScreen",
  referrerpolicy: "referrerPolicy",
  "stroke-width": "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray",
  "stroke-dashoffset": "strokeDashoffset",
  "clip-rule": "clipRule",
  "fill-rule": "fillRule",
  "clip-path": "clipPath",
  "fill-opacity": "fillOpacity",
  "stroke-opacity": "strokeOpacity",
};

function findMatchingBrace(str: string, openIndex: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIndex; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return str.length - 1;
}

function resolveNestedSelector(parentSel: string, rawSub: string): string {
  return rawSub
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return "";
      if (trimmed.includes("&")) {
        return trimmed.replace(/&/g, parentSel);
      }
      return `${parentSel} ${trimmed}`;
    })
    .filter(Boolean)
    .join(", ");
}

function compileScopedStyle(rawStyle: string, selector: string): string {
  if (!rawStyle || !rawStyle.trim()) return "";

  const rules: string[] = [];
  const plainDecls: string[] = [];
  let i = 0;
  let buffer = "";
  let quote: string | null = null;
  let parenDepth = 0;

  while (i < rawStyle.length) {
    const ch = rawStyle[i];
    if (quote) {
      buffer += ch;
      if (ch === quote && rawStyle[i - 1] !== "\\") quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buffer += ch;
      i += 1;
      continue;
    }
    if (ch === "(") parenDepth += 1;
    else if (ch === ")" && parenDepth > 0) parenDepth -= 1;

    if (ch === ";" && parenDepth === 0) {
      const decl = buffer.trim();
      if (decl) plainDecls.push(`${decl};`);
      buffer = "";
      i += 1;
      continue;
    }

    if (ch === "{" && parenDepth === 0) {
      const header = buffer.trim();
      const closeIdx = findMatchingBrace(rawStyle, i);
      const body = rawStyle.slice(i + 1, closeIdx);
      if (header) {
        if (header.startsWith("@")) {
          const inner = compileScopedStyle(body, selector);
          if (inner) rules.push(`${header} { ${inner} }`);
        } else {
          const nextSel = resolveNestedSelector(selector, header);
          if (nextSel) {
            const inner = compileScopedStyle(body, nextSel);
            if (inner) rules.push(inner);
          }
        }
      }
      buffer = "";
      i = closeIdx + 1;
      continue;
    }

    buffer += ch;
    i += 1;
  }

  const tail = buffer.trim();
  if (tail) {
    plainDecls.push(tail.endsWith(";") ? tail : `${tail};`);
  }

  const out: string[] = [];
  if (plainDecls.length > 0) {
    out.push(`${selector} { ${plainDecls.join(" ")} }`);
  }
  out.push(...rules);
  return out.join("\n");
}

function buildThemeCssVars(theme: ThemeMapping): React.CSSProperties {
  return {
    "--site-bg": theme.colors.bg,
    "--site-surface": theme.colors.surface,
    "--site-surface-alt": theme.colors.surfaceAlt,
    "--site-text": theme.colors.text,
    "--site-text-muted": theme.colors.textMuted,
    "--site-primary": theme.colors.primary,
    "--site-primary-hover": theme.colors.primaryHover,
    "--site-on-primary": theme.colors.onPrimary,
    "--site-accent": theme.colors.accent,
    "--site-accent-hover": theme.colors.accentHover,
    "--site-border": theme.colors.border,
    "--site-border-width": theme.shape.borderWidth || "1px",
    "--site-radius": theme.shape.radius,
    "--site-radius-btn": theme.shape.radiusBtn,
    "--site-shadow": theme.shape.shadow,
    "--site-font-display": theme.typography.fontDisplay,
    "--site-font-body": theme.typography.fontBody,
    "--site-font-mono": theme.typography.fontMono,
    "--site-warning": theme.colors.warning,
    "--site-error": theme.colors.error,
    "--site-success": theme.colors.success,
    "--site-overlay": "rgba(15, 23, 42, 0.72)",
    "--site-on-overlay": "#ffffff",
  } as React.CSSProperties;
}

function collectCssAndRenderHtmlTree(
  nodes: HtmlNode[],
  scopePrefix: string,
): { css: string; elements: React.ReactNode } {
  const cssParts: string[] = [];
  let nodeCounter = 0;

  const renderNode = (
    node: HtmlNode,
    keyPath: string,
  ): React.ReactNode => {
    if (!node || typeof node !== "object") return null;
    const rawTag = String(node.tag ?? "div").toLowerCase();
    if (!rawTag || rawTag === "script" || rawTag === "style") return null;

    nodeCounter += 1;
    const uid = `${scopePrefix}-${nodeCounter}`;
    const rawStyle = typeof node.style === "string" ? node.style.trim() : "";
    if (rawStyle) {
      const compiled = compileScopedStyle(rawStyle, `[data-ln-uid="${uid}"]`);
      if (compiled) cssParts.push(compiled);
    }

    const props: Record<string, unknown> = {
      key: keyPath,
      "data-ln-uid": uid,
    };

    if (typeof node.class === "string" && node.class.trim()) {
      props.className = node.class.trim();
    }

    const attrs = node.attributes ?? {};
    for (const [rawKey, rawVal] of Object.entries(attrs)) {
      if (rawKey === "style") continue;
      if (rawKey === "value") {
        props.defaultValue = rawVal;
        continue;
      }
      if (rawKey === "checked") {
        props.defaultChecked =
          rawVal === "" || rawVal === "checked" || rawVal === "true";
        continue;
      }
      if (rawKey === "allowfullscreen") {
        props.allowFullScreen = true;
        continue;
      }
      if (rawKey === "required") {
        props.required = rawVal !== "false";
        continue;
      }
      if (rawKey === "controls") {
        props.controls = true;
        continue;
      }
      if (rawKey === "playsinline") {
        props.playsInline = true;
        continue;
      }
      const mapped = REACT_ATTR_MAP[rawKey] ?? rawKey;
      props[mapped] = rawVal;
    }

    if (rawTag === "form") {
      props.onSubmit = (e: React.FormEvent) => e.preventDefault();
    }

    if (VOID_HTML_TAGS.has(rawTag)) {
      return React.createElement(rawTag, props);
    }

    const childElements: React.ReactNode[] = [];
    if (typeof node.text === "string" && node.text.length > 0) {
      childElements.push(node.text);
    }
    if (Array.isArray(node.children)) {
      node.children.forEach((child, idx) => {
        const rendered = renderNode(child, `${keyPath}-${idx}`);
        if (rendered !== null) childElements.push(rendered);
      });
    }

    return React.createElement(
      rawTag,
      props,
      ...(childElements.length > 0 ? childElements : []),
    );
  };

  const elements = nodes.map((n, idx) => renderNode(n, `${scopePrefix}-${idx}`));
  return { css: cssParts.join("\n"), elements };
}

function LibraryNodeLiveMarkup({
  block,
  theme,
  isMobile,
}: {
  block: CorporateBlueprintItem;
  theme: ThemeMapping;
  isMobile: boolean;
}) {
  const path = block.libraryNodePath;
  const [nodes, setNodes] = useState<HtmlNode[] | null>(() =>
    path ? (libraryJsonCache.get(path) ?? null) : null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!path) return;
    const cached = libraryJsonCache.get(path);
    if (cached) {
      setNodes(cached);
      setFailed(false);
      return;
    }
    let active = true;
    setFailed(false);
    fetchLibraryJson(path)
      .then((loaded) => {
        if (active) setNodes(loaded);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [path]);

  const scopePrefix = useMemo(
    () => `ln-${block.uid.replace(/[^a-zA-Z0-9_-]/g, "")}`,
    [block.uid],
  );

  const rendered = useMemo(() => {
    if (!nodes || nodes.length === 0) return null;
    return collectCssAndRenderHtmlTree(nodes, scopePrefix);
  }, [nodes, scopePrefix]);

  if (!path || failed || !rendered) {
    return renderLibraryNodePreview(block, theme, isMobile);
  }

  const sliderFallbackCss = `
    [data-ln-root="${scopePrefix}"] .swiper:not(.swiper-initialized) > .swiper-wrapper {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(220px, 1fr);
      gap: 16px;
      overflow: hidden;
    }
    [data-ln-root="${scopePrefix}"] .bunner-slider__swiper:not(.swiper-initialized) > .swiper-wrapper,
    [data-ln-root="${scopePrefix}"] .fade-slider__swiper:not(.swiper-initialized) > .swiper-wrapper,
    [data-ln-root="${scopePrefix}"] .double-slider__top:not(.swiper-initialized) > .swiper-wrapper,
    [data-ln-root="${scopePrefix}"] .ellipsis-slider__swiper:not(.swiper-initialized) > .swiper-wrapper,
    [data-ln-root="${scopePrefix}"] .multy-slider__swiper:not(.swiper-initialized) > .swiper-wrapper,
    [data-ln-root="${scopePrefix}"] .numbers-slider__swiper:not(.swiper-initialized) > .swiper-wrapper,
    [data-ln-root="${scopePrefix}"] .uno-slider__swiper:not(.swiper-initialized) > .swiper-wrapper {
      grid-auto-columns: 100%;
    }
    [data-ln-root="${scopePrefix}"] .bunner-slider__swiper,
    [data-ln-root="${scopePrefix}"] .bunner-slider__slide {
      height: 520px !important;
      min-height: 520px !important;
    }
    [data-ln-root="${scopePrefix}"] .mod-popup:not([open]) {
      display: none;
    }
  `;

  return (
    <div
      data-ln-root={scopePrefix}
      className="w-full"
      style={buildThemeCssVars(theme)}
    >
      <style>{`${rendered.css}\n${sliderFallbackCss}`}</style>
      {rendered.elements}
    </div>
  );
}

function renderLibraryNodePreview(
  block: CorporateBlueprintItem,
  theme: ThemeMapping,
  isMobile: boolean,
): React.ReactNode {
  const meta = getLibraryNodeMeta(block.type);
  const label =
    block.customNote?.trim() ||
    block.libraryNodeName ||
    meta?.label ||
    block.type;
  const cat =
    block.libraryNodeCategory?.toLowerCase() ?? meta?.category ?? "sections";

  if (cat.includes("button")) {
    const isIconArrow =
      block.type.endsWith("button-svg-l") || block.type.endsWith("button-svg-r");
    return (
      <div className="px-6 py-5 flex items-center justify-center">
        {isIconArrow ? (
          <span
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[16px] font-bold"
            style={{
              backgroundColor: theme.colors.surfaceAlt,
              border: `1px solid ${theme.colors.border}`,
              color: theme.colors.text,
            }}
          >
            {block.type.endsWith("button-svg-l") ? "‹" : "›"}
          </span>
        ) : (
          <Btn
            theme={theme}
            label={label || "Button"}
            secondary={
              block.type.endsWith("button-grey") ||
              block.type.endsWith("button")
            }
          />
        )}
      </div>
    );
  }

  if (cat.includes("input")) {
    return (
      <div className="px-6 py-4">
        <div
          className="mx-auto max-w-[360px] px-3.5 py-2.5 text-[12px] flex items-center justify-between"
          style={{
            backgroundColor: theme.colors.surface,
            border: `1px solid ${theme.colors.border}`,
            borderRadius: theme.shape.radius,
            color: theme.colors.textMuted,
          }}
        >
          <span>{label}</span>
          <span
            className="font-mono text-[10px]"
            style={{ color: theme.colors.primary }}
          >
            {meta?.tagName ?? "input"}
          </span>
        </div>
      </div>
    );
  }

  if (cat.includes("form")) {
    return (
      <div className="px-6 py-5">
        <Card theme={theme} className="mx-auto max-w-[420px] p-4 space-y-2.5">
          <div className="text-[13px] font-bold">{label}</div>
          <div
            className="px-3 py-2 text-[11px] rounded border"
            style={{
              borderColor: theme.colors.border,
              color: theme.colors.textMuted,
            }}
          >
            Name / Email
          </div>
          <div
            className="px-3 py-2 text-[11px] rounded border"
            style={{
              borderColor: theme.colors.border,
              color: theme.colors.textMuted,
            }}
          >
            Message...
          </div>
          <Btn theme={theme} label="Submit" small />
        </Card>
      </div>
    );
  }

  if (cat.includes("card")) {
    return (
      <div className="px-6 py-5">
        <Card theme={theme} className="mx-auto max-w-[340px] overflow-hidden">
          <div className="h-24 overflow-hidden">
            <img
              src="/demo/poster-1.webp"
              alt={label}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-4 space-y-1">
            <div className="text-[13px] font-bold">{label}</div>
            {meta?.shortDesc && (
              <div
                className="text-[11px]"
                style={{ color: theme.colors.textMuted }}
              >
                {meta.shortDesc}
              </div>
            )}
          </div>
        </Card>
      </div>
    );
  }

  if (cat.includes("slider") || cat.includes("galler")) {
    return (
      <div className="px-6 py-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold">{label}</span>
          <span
            className="font-mono text-[10px]"
            style={{ color: theme.colors.primary }}
          >
            {cat}
          </span>
        </div>
        <div
          className={`grid gap-2.5 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {[1, 2, 3].map((n) => (
            <Card key={n} theme={theme} className="overflow-hidden">
              <div className="h-20 overflow-hidden">
                <img
                  src={`/demo/poster-${n}.webp`}
                  alt={`Slide ${n}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-2 text-[11px] font-semibold">Slide {n}</div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-5">
      <Card theme={theme} className="p-4 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-bold">{label}</span>
          <span
            className="rounded px-2 py-0.5 font-mono text-[10px]"
            style={{
              backgroundColor: `${theme.colors.primary}20`,
              color: theme.colors.primary,
            }}
          >
            {block.libraryNodePath ?? meta?.jsonPath ?? block.type}
          </span>
        </div>
        {meta?.shortDesc && (
          <p className="text-[11px]" style={{ color: theme.colors.textMuted }}>
            {meta.shortDesc}
          </p>
        )}
      </Card>
    </div>
  );
}

function EditorialHeader({
  theme,
  indexNum = 1,
  eyebrow,
  title,
  subtitle,
  ctaLabel,
  isMobile,
}: {
  theme: ThemeMapping;
  indexNum?: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
  isMobile: boolean;
}) {
  const numStr = String(Math.max(1, indexNum)).padStart(2, "0");
  return (
    <div
      className={`grid gap-4 items-end pb-4 mb-6 ${
        isMobile ? "grid-cols-1" : "grid-cols-12"
      }`}
      style={{ borderBottom: `1px solid ${theme.colors.border}` }}
    >
      <div className={isMobile ? "" : "col-span-7 space-y-1.5"}>
        <div
          className="text-[10px] font-mono font-bold uppercase tracking-widest"
          style={{ color: theme.colors.primary }}
        >
          {numStr} / {eyebrow}
        </div>
        <h3
          className="text-[22px] font-bold leading-tight tracking-tight"
          style={{ fontFamily: theme.typography.fontDisplay }}
        >
          {title}
        </h3>
      </div>
      <div className={isMobile ? "" : "col-span-5 space-y-1.5"}>
        <p className="text-[12px]" style={{ color: theme.colors.textMuted }}>
          {subtitle}
        </p>
        {ctaLabel && (
          <span
            className="inline-block text-[10px] font-mono font-bold uppercase tracking-wider pb-0.5"
            style={{
              color: theme.colors.primary,
              borderBottom: `1px solid ${theme.colors.primary}`,
            }}
          >
            {ctaLabel} →
          </span>
        )}
      </div>
    </div>
  );
}

function CorporateEditorialWrap({
  block,
  sectionIndex = 1,
  theme,
  eyebrow,
  title,
  subtitle,
  ctaLabel,
  isMobile,
  children,
}: {
  block: CorporateBlueprintItem;
  sectionIndex?: number;
  theme: ThemeMapping;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
  isMobile: boolean;
  children: React.ReactNode;
}) {
  const layout =
    block.layoutVariant === "auto" ? "centered" : block.layoutVariant;
  const isSplitOrSticky =
    !isMobile &&
    (layout === "split-left" ||
      layout === "split-right" ||
      layout === "sticky-sidebar");
  const isFloating = layout === "floating-card";
  const numStr = String(Math.max(1, sectionIndex)).padStart(2, "0");

  if (isSplitOrSticky) {
    const sideIntro = (
      <div
        className={`col-span-4 space-y-2.5 ${
          layout === "split-right" ? "order-2" : "order-1"
        }`}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="text-[10px] font-mono font-bold uppercase tracking-widest"
            style={{ color: theme.colors.primary }}
          >
            {numStr} / {eyebrow}
          </span>
          {layout === "sticky-sidebar" && (
            <span
              className="px-1.5 py-0.5 text-[9px] font-mono uppercase"
              style={{
                backgroundColor: theme.colors.surfaceAlt,
                border: `1px solid ${theme.colors.border}`,
                color: theme.colors.accent,
              }}
            >
              📌 Sticky
            </span>
          )}
        </div>
        <h3
          className="text-[22px] font-bold leading-tight tracking-tight"
          style={{ fontFamily: theme.typography.fontDisplay }}
        >
          {title}
        </h3>
        <p className="text-[12px]" style={{ color: theme.colors.textMuted }}>
          {subtitle}
        </p>
        {ctaLabel && (
          <span
            className="inline-block text-[10px] font-mono font-bold uppercase tracking-wider pb-0.5"
            style={{
              color: theme.colors.primary,
              borderBottom: `1px solid ${theme.colors.primary}`,
            }}
          >
            {ctaLabel} →
          </span>
        )}
      </div>
    );

    return (
      <div className="px-7 py-7">
        <div className="grid grid-cols-12 gap-7 items-start">
          {sideIntro}
          <div
            className={`col-span-8 ${
              layout === "split-right" ? "order-1" : "order-2"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    );
  }

  const inner = (
    <>
      <EditorialHeader
        theme={theme}
        indexNum={sectionIndex}
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        ctaLabel={ctaLabel}
        isMobile={isMobile}
      />
      {children}
    </>
  );

  return (
    <div className="px-7 py-7">
      {isFloating ? (
        <div
          className="p-6"
          style={{
            backgroundColor: theme.colors.surface,
            border: `1px solid ${theme.colors.border}`,
            boxShadow: theme.shape.shadow,
          }}
        >
          {inner}
        </div>
      ) : (
        inner
      )}
    </div>
  );
}

export function CorporateBlockMarkup({
  block,
  sectionIndex = 1,
  theme,
  density = "rich",
  isMobile,
}: {
  block: CorporateBlueprintItem;
  sectionIndex?: number;
  theme: ThemeMapping;
  density?: VisualDensity;
  isMobile: boolean;
}) {
  const [dummySlide, setDummySlide] = useState(0);
  const [dummyTab, setDummyTab] = useState(0);
  const [dummyFaq, setDummyFaq] = useState(0);
  const [careerDept, setCareerDept] = useState("all");
  const [activeCity, setActiveCity] = useState(0);

  if (block.type === "library-node" || isLibraryNodeType(block.type)) {
    return (
      <LibraryNodeLiveMarkup block={block} theme={theme} isMobile={isMobile} />
    );
  }

  if (isNativeEcommerceBlockType(block.type)) {
    return (
      <EcommerceBlockMarkup
        block={block}
        theme={theme}
        density={density}
        isMobile={isMobile}
      />
    );
  }

  if (isNativeContentBlockType(block.type)) {
    return (
      <ContentBlockMarkup
        block={block}
        theme={theme}
        density={density}
        isMobile={isMobile}
      />
    );
  }

  if (
    !isNativeCorporateBlockType(block.type) ||
    block.type === "header" ||
    block.type === "footer"
  ) {
    return (
      <SectionMarkupPreview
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
        interactive
      />
    );
  }

  const pillBox: React.CSSProperties = {
    backgroundColor: theme.colors.surfaceAlt,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: "2px",
  };
  const inputBox: React.CSSProperties = {
    backgroundColor: theme.colors.bg,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: "2px",
    color: theme.colors.textMuted,
  };

  const mode = block.displayMode;
  const layout = block.layoutVariant;

  if (block.type === "corp-hero") {
    const isStatement = mode === "agency-statement" || layout === "centered";
    const isFloating = layout === "floating-card";
    const copy = (
      <div
        className={`space-y-4 ${
          isStatement ? "text-center max-w-[680px] mx-auto" : ""
        }`}
      >
        <div
          className="flex items-center justify-between gap-2 pb-2.5 text-[10px] font-mono uppercase tracking-wider"
          style={{ borderBottom: `1px solid ${theme.colors.border}` }}
        >
          <span className="font-bold" style={{ color: theme.colors.primary }}>
            Digital Consultancy
          </span>
          <span style={{ color: theme.colors.textMuted }}>
            EST. 2016 · BERLIN · ZURICH
          </span>
        </div>

        <h3
          className="text-[28px] font-bold leading-tight tracking-tight"
          style={{ fontFamily: theme.typography.fontDisplay }}
        >
          NorthCraft crafts flagship digital products & brand systems
        </h3>
        <p className="text-[13px]" style={{ color: theme.colors.textMuted }}>
          Senior partner-led teams delivering strategy, design systems, and
          production platforms.
        </p>

        <div
          className={`flex flex-wrap gap-2.5 ${
            isStatement ? "justify-center" : ""
          }`}
        >
          <span
            className="px-4 py-2 text-[11px] font-mono font-bold uppercase tracking-wider"
            style={{
              backgroundColor: theme.colors.primary,
              color: theme.colors.onPrimary,
              borderRadius: "2px",
            }}
          >
            Start a Project
          </span>
          <span
            className="px-4 py-2 text-[11px] font-mono font-bold uppercase tracking-wider"
            style={{
              border: `1px solid ${theme.colors.border}`,
              color: theme.colors.text,
              borderRadius: "2px",
            }}
          >
            Selected Work
          </span>
        </div>

        <div
          className={`grid gap-[1px] ${
            isMobile ? "grid-cols-1" : "grid-cols-3"
          }`}
          style={{
            backgroundColor: theme.colors.border,
            border: `1px solid ${theme.colors.border}`,
          }}
        >
          {[
            ["10+", "Years"],
            ["160+", "Platforms"],
            ["94%", "Retention"],
          ].map(([v, l]) => (
            <div
              key={l}
              className="p-3"
              style={{ backgroundColor: theme.colors.bg }}
            >
              <div className="text-[18px] font-bold">{v}</div>
              <div
                className="text-[9px] font-mono uppercase tracking-wider"
                style={{ color: theme.colors.textMuted }}
              >
                {l}
              </div>
            </div>
          ))}
        </div>
      </div>
    );

    const dossierCard = (
      <div
        className="p-4 space-y-3"
        style={{
          backgroundColor: theme.colors.surface,
          border: `1px solid ${theme.colors.border}`,
          borderTop: `3px solid ${theme.colors.primary}`,
        }}
      >
        <div
          className="flex justify-between text-[10px] font-mono uppercase pb-2"
          style={{ borderBottom: `1px solid ${theme.colors.border}` }}
        >
          <span className="font-bold" style={{ color: theme.colors.primary }}>
            01 / Featured Dossier
          </span>
          <span style={{ color: theme.colors.textMuted }}>LedgerFlow</span>
        </div>
        <div
          className="h-32 overflow-hidden"
          style={{ border: `1px solid ${theme.colors.border}` }}
        >
          <img
            src="/demo/demo.webp"
            alt="Featured case"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-[14px] font-bold">Global Treasury Platform</div>
          <span
            className="text-[11px] font-mono font-bold"
            style={{ color: theme.colors.primary }}
          >
            +68%
          </span>
        </div>
      </div>
    );

    const heroContent = isStatement ? (
      <div className="space-y-6">
        {copy}
        {density !== "clean" && (
          <div className="max-w-[460px] mx-auto">{dossierCard}</div>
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
            layout === "split-right" && !isMobile
              ? "order-2 pl-6"
              : !isMobile
                ? "order-1 pr-6"
                : ""
          }`}
          style={
            !isMobile
              ? layout === "split-right"
                ? { borderLeft: `1px solid ${theme.colors.border}` }
                : { borderRight: `1px solid ${theme.colors.border}` }
              : undefined
          }
        >
          {copy}
        </div>
        <div
          className={`${isMobile ? "" : "col-span-5"} ${
            layout === "split-right" && !isMobile ? "order-1" : "order-2"
          }`}
        >
          {dossierCard}
        </div>
      </div>
    );

    return (
      <div className="px-7 py-8">
        {isFloating ? (
          <div
            className="p-6"
            style={{
              backgroundColor: theme.colors.surface,
              border: `1px solid ${theme.colors.border}`,
              boxShadow: theme.shape.shadow,
            }}
          >
            {heroContent}
          </div>
        ) : (
          heroContent
        )}
      </div>
    );
  }

  if (block.type === "about-mission") {
    const values = [
      ["01", "Clarity Over Noise", "Users grasp value within seconds."],
      ["02", "Principal-Led", "Senior architects on every engagement."],
      ["03", "Built to Scale", "Documented design tokens & clean code."],
      ["04", "Predictable Cadence", "Two-week release sprints & clear KPIs."],
    ];

    return (
      <CorporateEditorialWrap
        block={block}
        sectionIndex={sectionIndex}
        theme={theme}
        eyebrow="About & Mission"
        title="Built for enduring clarity and craft"
        subtitle="Senior multidisciplinary teams embedded with your leadership."
        isMobile={isMobile}
      >
        {mode === "company-timeline" ? (
          <div style={{ borderTop: `1px solid ${theme.colors.border}` }}>
            {[
              ["2016", "Founded in Berlin"],
              ["2020", "Zurich Studio & Enterprise Practice"],
              ["2026", "160+ Flagship Platforms Delivered"],
            ].map(([y, t]) => (
              <div
                key={y}
                className="grid grid-cols-12 gap-4 py-3 items-baseline"
                style={{ borderBottom: `1px solid ${theme.colors.border}` }}
              >
                <div
                  className="col-span-3 text-[13px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {y}
                </div>
                <div className="col-span-9 text-[13px] font-bold">{t}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className="py-4"
              style={{
                borderTop: `2px solid ${theme.colors.primary}`,
                borderBottom: `1px solid ${theme.colors.border}`,
              }}
            >
              <div className="text-[14px] font-medium leading-relaxed">
                Every engagement is led directly by senior partners with
                transparent milestones and measurable outcomes.
              </div>
            </div>

            {layout === "alternating" ? (
              <div style={{ borderTop: `1px solid ${theme.colors.border}` }}>
                {values.map(([n, t, d]) => (
                  <div
                    key={n}
                    className="py-3 flex items-baseline justify-between gap-4 flex-wrap"
                    style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                  >
                    <span
                      className="text-[11px] font-mono font-bold w-8 shrink-0"
                      style={{ color: theme.colors.primary }}
                    >
                      {n}
                    </span>
                    <span className="text-[13px] font-bold min-w-[140px]">
                      {t}
                    </span>
                    <span
                      className="text-[11px] flex-1"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {d}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className={`grid gap-[1px] ${
                  isMobile || layout === "sticky-sidebar"
                    ? "grid-cols-1"
                    : layout === "bento"
                      ? "grid-cols-3"
                      : "grid-cols-2"
                }`}
                style={{
                  backgroundColor: theme.colors.border,
                  border: `1px solid ${theme.colors.border}`,
                }}
              >
                {values.map(([n, t, d], idx) => (
                  <div
                    key={n}
                    className={`p-3.5 ${
                      !isMobile && layout === "bento" && (idx === 0 || idx === 3)
                        ? "col-span-2"
                        : ""
                    }`}
                    style={{ backgroundColor: theme.colors.surface }}
                  >
                    <span
                      className="text-[10px] font-mono font-bold"
                      style={{ color: theme.colors.primary }}
                    >
                      {n}
                    </span>
                    <div className="text-[13px] font-bold mt-0.5">{t}</div>
                    <div
                      className="text-[11px] mt-1"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {d}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CorporateEditorialWrap>
    );
  }

  if (block.type === "portfolio-showcase") {
    const cases = [
      ["LedgerFlow · 2025", "Treasury & Spend Platform", "+68% Activation"],
      ["NovaHealth · 2025", "Connected Care Portal", "2.9× Bookings"],
      ["Vertex · 2024", "Enterprise Brand Web", "99/100 Speed"],
      ["PulseGrid · 2024", "Real-Time Telemetry", "-42% Query Time"],
    ];

    const isSplitOrSticky =
      layout === "split-left" ||
      layout === "split-right" ||
      layout === "sticky-sidebar";

    return (
      <CorporateEditorialWrap
        block={block}
        sectionIndex={sectionIndex}
        theme={theme}
        eyebrow="Selected Work"
        title="Case studies & measurable outcomes"
        subtitle="Enterprise platforms and brand systems for category leaders."
        ctaLabel="Request Full Deck"
        isMobile={isMobile}
      >
        {mode === "filter-gallery" ? (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              {["All", "Fintech", "HealthTech", "Enterprise"].map((c, idx) => (
                <span
                  key={c}
                  className="px-3 py-1 text-[10px] font-mono font-bold uppercase"
                  style={{
                    backgroundColor:
                      idx === 0 ? theme.colors.primary : "transparent",
                    color:
                      idx === 0
                        ? theme.colors.onPrimary
                        : theme.colors.textMuted,
                    border: `1px solid ${
                      idx === 0 ? theme.colors.primary : theme.colors.border
                    }`,
                    borderRadius: "2px",
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
            <div
              className={`grid gap-[1px] ${
                isMobile ? "grid-cols-1" : "grid-cols-3"
              }`}
              style={{
                backgroundColor: theme.colors.border,
                border: `1px solid ${theme.colors.border}`,
              }}
            >
              {cases.slice(0, 3).map(([client, title, metric], idx) => (
                <div
                  key={title}
                  style={{ backgroundColor: theme.colors.surface }}
                >
                  <div
                    className="h-24 overflow-hidden"
                    style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                  >
                    <img
                      src={`/demo/demo-${(idx % 4) + 1}.webp`}
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 space-y-1">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span style={{ color: theme.colors.primary }}>
                        {client}
                      </span>
                      <span>{metric}</span>
                    </div>
                    <div className="text-[13px] font-bold">{title}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : mode === "featured-spotlight" ? (
          <div className="space-y-4">
            <div
              className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
              style={{
                border: `1px solid ${theme.colors.border}`,
                borderTop: `3px solid ${theme.colors.primary}`,
                backgroundColor: theme.colors.surface,
              }}
            >
              <div
                className={`${isMobile ? "" : "col-span-7"} h-40 overflow-hidden`}
                style={{
                  borderRight: !isMobile
                    ? `1px solid ${theme.colors.border}`
                    : undefined,
                }}
              >
                <img
                  src="/demo/demo-1.webp"
                  alt={cases[0][1]}
                  className="w-full h-full object-cover"
                />
              </div>
              <div
                className={`${isMobile ? "" : "col-span-5"} p-4 flex flex-col justify-between gap-2`}
              >
                <div
                  className="text-[10px] font-mono font-bold uppercase"
                  style={{ color: theme.colors.primary }}
                >
                  01 / {cases[0][0]}
                </div>
                <div className="text-[15px] font-bold">{cases[0][1]}</div>
                <div className="flex items-center justify-between pt-2">
                  <span
                    className="text-[11px] font-mono font-bold"
                    style={{ color: theme.colors.primary }}
                  >
                    {cases[0][2]}
                  </span>
                  <span
                    className="px-2 py-1 text-[10px] font-mono uppercase"
                    style={{ border: `1px solid ${theme.colors.border}` }}
                  >
                    Case Dossier →
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : layout === "bento" || layout === "centered" ? (
          <div
            className={`grid gap-[1px] ${
              isMobile
                ? "grid-cols-1"
                : layout === "bento"
                  ? "grid-cols-3"
                  : "grid-cols-2"
            }`}
            style={{
              backgroundColor: theme.colors.border,
              border: `1px solid ${theme.colors.border}`,
            }}
          >
            {cases.map(([client, title, metric], idx) => (
              <div
                key={title}
                className={
                  !isMobile && layout === "bento" && (idx === 0 || idx === 3)
                    ? "col-span-2"
                    : ""
                }
                style={{ backgroundColor: theme.colors.surface }}
              >
                {density !== "clean" && (
                  <div
                    className="h-24 overflow-hidden"
                    style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                  >
                    <img
                      src={`/demo/demo-${(idx % 4) + 1}.webp`}
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-3.5 space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span style={{ color: theme.colors.primary }}>
                      {String(idx + 1).padStart(2, "0")} / {client}
                    </span>
                    <span className="font-bold">{metric}</span>
                  </div>
                  <div className="text-[14px] font-bold">{title}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ borderTop: `1px solid ${theme.colors.border}` }}>
            {cases.slice(0, 3).map(([client, title, metric], idx) => (
              <div
                key={title}
                className={`grid gap-4 py-4 items-center ${
                  isMobile || isSplitOrSticky ? "grid-cols-1" : "grid-cols-12"
                }`}
                style={{ borderBottom: `1px solid ${theme.colors.border}` }}
              >
                <div
                  className={`${
                    isMobile || isSplitOrSticky ? "" : "col-span-1"
                  } text-[16px] font-mono font-bold`}
                  style={{ color: theme.colors.primary }}
                >
                  {String(idx + 1).padStart(2, "0")}
                </div>
                <div
                  className={`${
                    isMobile || isSplitOrSticky ? "" : "col-span-7"
                  } space-y-1`}
                >
                  <div
                    className="text-[10px] font-mono uppercase"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {client} · Strategy / Design / Build
                  </div>
                  <div className="text-[15px] font-bold">{title}</div>
                  <div className="flex items-center gap-3 pt-1">
                    <span
                      className="text-[11px] font-mono font-bold"
                      style={{ color: theme.colors.primary }}
                    >
                      {metric}
                    </span>
                    <span
                      className="px-2 py-0.5 text-[9px] font-mono uppercase"
                      style={{ border: `1px solid ${theme.colors.border}` }}
                    >
                      Case Dossier →
                    </span>
                  </div>
                </div>
                {density !== "clean" && !isSplitOrSticky && (
                  <div
                    className={`${isMobile ? "" : "col-span-4"} h-20 overflow-hidden`}
                    style={{ border: `1px solid ${theme.colors.border}` }}
                  >
                    <img
                      src={`/demo/demo-${(idx % 4) + 1}.webp`}
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CorporateEditorialWrap>
    );
  }

  if (block.type === "client-impact") {
    const isLogoWall = mode === "logo-wall";
    return (
      <div className="px-7 py-7">
        <EditorialHeader
          theme={theme}
          indexNum={sectionIndex}
          eyebrow="Client Impact"
          title="Trusted by industry leaders"
          subtitle="Measured by adoption, speed, and revenue impact."
          isMobile={isMobile}
        />
        <div
          className={`grid gap-[1px] ${
            isMobile
              ? "grid-cols-1"
              : isLogoWall
                ? "grid-cols-4"
                : "grid-cols-3"
          }`}
          style={{
            backgroundColor: theme.colors.border,
            border: `1px solid ${theme.colors.border}`,
          }}
        >
          {[
            ["LedgerFlow", "$4.2B vol", "Cut onboarding from 6 days to 40m."],
            ["Vertex", "+115% RFP", "Doubled qualified enterprise RFPs."],
            ["NovaHealth", "4.9★ CSAT", "Unified 14 clinic portals."],
            ...(isLogoWall
              ? [
                  [
                    "CloudForge",
                    "-55% dev",
                    "Halved frontend delivery cycles.",
                  ],
                ]
              : []),
          ].map(([name, m, desc], idx) => (
            <div
              key={name}
              className={`${isLogoWall ? "p-3" : "p-4"} space-y-2`}
              style={{ backgroundColor: theme.colors.surface }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-7 w-7 p-1 inline-flex items-center justify-center shrink-0"
                    style={pillBox}
                  >
                    <img
                      src={`/demo/group-${idx + 1}.svg`}
                      alt={name}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="text-[13px] font-bold truncate">{name}</span>
                </div>
                <span
                  className="text-[11px] font-mono font-bold shrink-0"
                  style={{ color: theme.colors.primary }}
                >
                  {m}
                </span>
              </div>
              {!isLogoWall && (
                <p
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {desc}
                </p>
              )}
            </div>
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
    const isRows = mode === "engagement-rows" || layout === "alternating";

    return (
      <CorporateEditorialWrap
        block={block}
        sectionIndex={sectionIndex}
        theme={theme}
        eyebrow="Practice Areas"
        title="End-to-end capabilities"
        subtitle="Structured practices from discovery to production."
        isMobile={isMobile}
      >
        {isRows ? (
          <div style={{ borderTop: `1px solid ${theme.colors.border}` }}>
            {items.map(([badge, title, cta]) => (
              <div
                key={title}
                className="py-3.5 flex items-center justify-between gap-4 flex-wrap"
                style={{ borderBottom: `1px solid ${theme.colors.border}` }}
              >
                <span
                  className="text-[11px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {badge}
                </span>
                <span className="text-[14px] font-bold flex-1">{title}</span>
                <span
                  className="px-2.5 py-1 text-[10px] font-mono uppercase"
                  style={{ border: `1px solid ${theme.colors.border}` }}
                >
                  {cta}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`grid gap-[1px] ${
              isMobile || layout === "sticky-sidebar"
                ? "grid-cols-1"
                : "grid-cols-3"
            }`}
            style={{
              backgroundColor: theme.colors.border,
              border: `1px solid ${theme.colors.border}`,
            }}
          >
            {items.map(([badge, title, cta], idx) => (
              <div
                key={title}
                className={`p-4 space-y-2.5 flex flex-col justify-between ${
                  !isMobile && layout === "bento" && idx === 0
                    ? "col-span-2"
                    : ""
                }`}
                style={{ backgroundColor: theme.colors.surface }}
              >
                <div>
                  <span
                    className="text-[10px] font-mono font-bold uppercase"
                    style={{ color: theme.colors.primary }}
                  >
                    {badge}
                  </span>
                  <div className="text-[14px] font-bold mt-1">{title}</div>
                  <div
                    className="mt-2 pt-2 text-[10px] font-mono space-y-1"
                    style={{
                      borderTop: `1px solid ${theme.colors.border}`,
                      color: theme.colors.textMuted,
                    }}
                  >
                    <div>— Architecture & UX audit</div>
                    <div>— Delivery roadmap</div>
                  </div>
                </div>
                <span
                  className="self-start px-2.5 py-1 text-[10px] font-mono uppercase"
                  style={{ border: `1px solid ${theme.colors.border}` }}
                >
                  {cta}
                </span>
              </div>
            ))}
          </div>
        )}
      </CorporateEditorialWrap>
    );
  }

  if (block.type === "leadership") {
    return (
      <div className="px-7 py-7">
        <EditorialHeader
          theme={theme}
          indexNum={sectionIndex}
          eyebrow="Leadership"
          title="Managing Partners"
          subtitle="Senior practitioners leading every engagement personally."
          isMobile={isMobile}
        />
        <div
          className={`grid gap-[1px] ${
            isMobile || mode === "partner-rows" ? "grid-cols-1" : "grid-cols-3"
          }`}
          style={{
            backgroundColor: theme.colors.border,
            border: `1px solid ${theme.colors.border}`,
          }}
        >
          {[
            [
              "Elena Vance",
              "Managing Partner · 14 yrs",
              "Leads executive advisory and multi-market transformation programs.",
            ],
            [
              "Marcus Klein",
              "Design Partner · Ex-Klarna",
              "Architects multi-brand design systems and flagship product UX.",
            ],
            [
              "Sofia Lindqvist",
              "VP of Engineering",
              "Oversees frontend architecture, accessibility, and Core Web Vitals.",
            ],
          ].map(([name, role, bio], idx) => (
            <div
              key={name}
              className={
                mode === "partner-rows"
                  ? "p-4 flex items-center justify-between gap-4 flex-wrap"
                  : "flex flex-col"
              }
              style={{ backgroundColor: theme.colors.surface }}
            >
              <div
                className={
                  mode === "partner-rows"
                    ? "flex items-center gap-3 flex-1 min-w-[200px]"
                    : "flex flex-col"
                }
              >
                <img
                  src={
                    idx % 2 === 0 ? "/demo/avatar.webp" : "/demo/avatar-1.webp"
                  }
                  alt={name}
                  className={
                    mode === "partner-rows"
                      ? "h-12 w-12 object-cover shrink-0 grayscale"
                      : "h-28 w-full object-cover object-top grayscale"
                  }
                  style={{
                    borderBottom:
                      mode !== "partner-rows"
                        ? `1px solid ${theme.colors.border}`
                        : undefined,
                  }}
                />
                <div className={mode === "partner-rows" ? "" : "p-3.5"}>
                  <div
                    className="text-[10px] font-mono uppercase font-bold"
                    style={{ color: theme.colors.primary }}
                  >
                    {role}
                  </div>
                  <div className="text-[13px] font-bold mt-0.5">{name}</div>
                </div>
              </div>
              {mode === "partner-rows" && (
                <div
                  className="text-[11px] max-w-[280px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {bio}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "awards-press") {
    const items = [
      [
        "Awwwards",
        "2025",
        "Site of the Day",
        "Recognized for editorial hierarchy, fluid motion, and engineering polish.",
      ],
      [
        "Clutch Global",
        "2025",
        "Top B2B Partner",
        "Ranked in the top 1% globally based on verified enterprise client interviews.",
      ],
      [
        "ISO 27001",
        "Certified",
        "Security Ready",
        "Audited NDA workflows and secure delivery for regulated industries.",
      ],
      [
        "Fast Co.",
        "2024",
        "Design Honoree",
        "Highlighted for cutting enterprise product delivery time with unified tokens.",
      ],
    ];
    return (
      <div className="px-7 py-7">
        <EditorialHeader
          theme={theme}
          indexNum={sectionIndex}
          eyebrow="Awards & Press"
          title="Recognized for craft and impact"
          subtitle="Independent recognition from design and tech publications."
          isMobile={isMobile}
        />
        {mode === "press-quotes" ? (
          <div
            className={`grid gap-6 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {items.slice(0, 3).map(([issuer, yr, title, desc]) => (
              <div
                key={title}
                className="pt-4 space-y-2"
                style={{ borderTop: `2px solid ${theme.colors.primary}` }}
              >
                <div
                  className="text-[10px] font-mono uppercase font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {issuer} · {yr}
                </div>
                <div
                  className="text-[15px] font-semibold leading-snug"
                  style={{ fontFamily: theme.typography.fontDisplay }}
                >
                  “{title}”
                </div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {desc}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`grid gap-[1px] ${
              isMobile ? "grid-cols-1" : "grid-cols-4"
            }`}
            style={{
              backgroundColor: theme.colors.border,
              border: `1px solid ${theme.colors.border}`,
            }}
          >
            {items.map(([issuer, yr, title]) => (
              <div
                key={title}
                className="p-3.5 space-y-1.5"
                style={{ backgroundColor: theme.colors.surface }}
              >
                <div className="flex justify-between text-[10px] font-mono">
                  <span style={{ color: theme.colors.primary }}>{issuer}</span>
                  <span style={{ color: theme.colors.textMuted }}>{yr}</span>
                </div>
                <div className="text-[13px] font-bold">{title}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (block.type === "careers-culture") {
    const roles = [
      ["Senior Product Designer", "design", "Berlin / Remote"],
      ["Staff Frontend Engineer", "engineering", "Zurich / Remote"],
      ["Client Engagement Lead", "advisory", "Berlin"],
    ].filter((r) => careerDept === "all" || r[1] === careerDept);

    const culturePillars = [
      [
        "01",
        "Principal-Only Teams",
        "Work directly with senior peers without unnecessary management layers.",
      ],
      [
        "02",
        "Remote-First Hubs",
        "Flexible schedule across Berlin, Zurich, and remote European hubs.",
      ],
      [
        "03",
        "Research Fridays",
        "Dedicated weekly time for open-source tools and design systems craft.",
      ],
    ];

    return (
      <div className="px-7 py-7">
        <EditorialHeader
          theme={theme}
          indexNum={sectionIndex}
          eyebrow="Careers & Culture"
          title="Build meaningful work with senior peers"
          subtitle="Remote-friendly hubs and high autonomy."
          isMobile={isMobile}
        />
        {mode === "culture-cards" ? (
          <div
            className={`grid gap-[1px] ${
              isMobile ? "grid-cols-1" : "grid-cols-3"
            }`}
            style={{
              backgroundColor: theme.colors.border,
              border: `1px solid ${theme.colors.border}`,
            }}
          >
            {culturePillars.map(([num, title, desc]) => (
              <div
                key={title}
                className="p-4 space-y-1.5"
                style={{ backgroundColor: theme.colors.surface }}
              >
                <span
                  className="text-[10px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  {num}
                </span>
                <div className="text-[13px] font-bold">{title}</div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {desc}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {[
                ["all", "All"],
                ["design", "Design"],
                ["engineering", "Engineering"],
                ["advisory", "Advisory"],
              ].map(([id, label]) => {
                const act = careerDept === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCareerDept(id);
                    }}
                    className="px-2.5 py-1 text-[10px] font-mono uppercase font-bold cursor-pointer"
                    style={{
                      backgroundColor: act
                        ? theme.colors.primary
                        : "transparent",
                      color: act
                        ? theme.colors.onPrimary
                        : theme.colors.textMuted,
                      border: `1px solid ${
                        act ? theme.colors.primary : theme.colors.border
                      }`,
                      borderRadius: "2px",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div style={{ borderTop: `1px solid ${theme.colors.border}` }}>
              {roles.map(([title, dept, loc]) => (
                <div
                  key={title}
                  className="py-3 flex items-center justify-between gap-3 flex-wrap"
                  style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                >
                  <div>
                    <div
                      className="text-[10px] font-mono uppercase font-bold"
                      style={{ color: theme.colors.primary }}
                    >
                      {dept} / {loc}
                    </div>
                    <div className="text-[13px] font-bold">{title}</div>
                  </div>
                  <span
                    className="px-2.5 py-1 text-[10px] font-mono uppercase"
                    style={{ border: `1px solid ${theme.colors.border}` }}
                  >
                    Apply →
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // offices-contact
  const cities = [
    ["Berlin HQ", "Torstraße 112, 10119 Berlin · +49 30 555 0148", "EMEA Hub"],
    [
      "Zurich Studio",
      "Bahnhofstrasse 42, 8001 Zürich · +41 44 555 0190",
      "DACH",
    ],
    ["New York Desk", "228 Park Ave S, NY 10003 · +1 212 555 0175", "Americas"],
  ];
  const curCity = cities[activeCity % cities.length];

  return (
    <div className="px-7 py-7">
      <EditorialHeader
        theme={theme}
        indexNum={sectionIndex}
        eyebrow="Offices & RFP"
        title="Start a conversation with our team"
        subtitle="Business and RFP inquiries answered within 1 business day."
        isMobile={isMobile}
      />
      <div
        className={`grid gap-5 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
      >
        <div className={`${isMobile ? "" : "col-span-5"} flex flex-col gap-3`}>
          {mode === "rfp-split" ? (
            <div
              className="py-3 space-y-2"
              style={{
                borderTop: `2px solid ${theme.colors.primary}`,
                borderBottom: `1px solid ${theme.colors.border}`,
              }}
            >
              <div className="text-[13px] font-bold">
                New Business & RFP Desk
              </div>
              <div className="text-[11px] font-mono space-y-1">
                <div>01 / Scope & target launch window</div>
                <div>02 / NDA ready before review</div>
                <div>03 / Reply within 1 business day</div>
              </div>
              <div
                className="text-[11px] font-mono font-bold pt-1"
                style={{ color: theme.colors.primary }}
              >
                partners@northcraft.studio
              </div>
            </div>
          ) : (
            <>
              <div
                className="flex flex-wrap"
                style={{ borderBottom: `1px solid ${theme.colors.border}` }}
              >
                {cities.map(([name], idx) => {
                  const act = activeCity % cities.length === idx;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveCity(idx);
                      }}
                      className="px-2.5 py-1.5 text-[10px] font-mono uppercase font-bold cursor-pointer"
                      style={{
                        color: act
                          ? theme.colors.primary
                          : theme.colors.textMuted,
                        borderBottom: act
                          ? `2px solid ${theme.colors.primary}`
                          : "2px solid transparent",
                      }}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
              <div
                className="p-4 space-y-1.5"
                style={{
                  backgroundColor: theme.colors.surface,
                  border: `1px solid ${theme.colors.border}`,
                }}
              >
                <div className="flex justify-between items-center">
                  <div className="text-[13px] font-bold">{curCity[0]}</div>
                  <span
                    className="text-[10px] font-mono font-bold"
                    style={{ color: theme.colors.primary }}
                  >
                    {curCity[2]}
                  </span>
                </div>
                <div
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {curCity[1]}
                </div>
              </div>
            </>
          )}
        </div>
        <div
          className={`${isMobile ? "" : "col-span-7"} p-4 space-y-2.5`}
          style={{
            backgroundColor: theme.colors.surface,
            border: `1px solid ${theme.colors.border}`,
            borderTop: `3px solid ${theme.colors.primary}`,
          }}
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
          <span
            className="inline-block px-4 py-2 text-[11px] font-mono font-bold uppercase"
            style={{
              backgroundColor: theme.colors.primary,
              color: theme.colors.onPrimary,
              borderRadius: "2px",
            }}
          >
            Submit Inquiry
          </span>
        </div>
      </div>
    </div>
  );
}

function ZoneAccordionPreview({
  node,
  theme,
  renderChild,
}: {
  node: ZoneAreaNode;
  theme: ThemeMapping;
  renderChild: (child: ZoneAreaNode) => React.ReactNode;
}) {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="flex flex-col gap-2.5">
      {node.children.map((child, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={child.id}
            style={{
              backgroundColor: theme.colors.surface,
              border: `1px solid ${
                isOpen ? theme.colors.primary : theme.colors.border
              }`,
              borderRadius: theme.shape.radius,
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenIdx(isOpen ? -1 : idx);
              }}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left text-[12px] font-semibold"
              style={{
                color: isOpen ? theme.colors.primary : theme.colors.text,
                backgroundColor: isOpen
                  ? theme.colors.surfaceAlt
                  : "transparent",
              }}
            >
              <span>{child.label}</span>
              <span className="font-mono text-[10px]">
                {isOpen ? "▲" : "▼"}
              </span>
            </button>
            {isOpen && (
              <div
                className="p-3"
                style={{ borderTop: `1px solid ${theme.colors.border}` }}
              >
                {renderChild(child)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ZoneCarouselPreview({
  node,
  theme,
  renderChild,
}: {
  node: ZoneAreaNode;
  theme: ThemeMapping;
  renderChild: (child: ZoneAreaNode) => React.ReactNode;
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const total = node.children.length;
  const safeIdx = total > 0 ? activeSlide % total : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span
          className="font-mono text-[10px] uppercase tracking-wider"
          style={{ color: theme.colors.textMuted }}
        >
          Карусель · {node.children[safeIdx]?.label ?? ""} ({safeIdx + 1}/
          {total})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveSlide((i) => (i + total - 1) % total);
            }}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[13px]"
            style={{
              backgroundColor: theme.colors.surfaceAlt,
              border: `1px solid ${theme.colors.border}`,
              color: theme.colors.text,
            }}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveSlide((i) => (i + 1) % total);
            }}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[13px]"
            style={{
              backgroundColor: theme.colors.primary,
              color: theme.colors.onPrimary,
            }}
          >
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {node.children.slice(safeIdx, safeIdx + 2).length > 0 &&
          [0, 1].map((offset) => {
            if (offset >= total) return null;
            const child = node.children[(safeIdx + offset) % total];
            return (
              <div
                key={`${child.id}-${offset}`}
                className="min-w-0 rounded-lg p-1"
                style={{
                  border: `1px solid ${
                    offset === 0 ? theme.colors.primary : theme.colors.border
                  }`,
                  borderRadius: theme.shape.radius,
                }}
              >
                {renderChild(child)}
              </div>
            );
          })}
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
    () =>
      getLibraryNodeMeta(block.type) ??
      ECOMMERCE_BLOCK_CATALOG.find((c) => c.type === block.type) ??
      CORPORATE_BLOCK_CATALOG.find((c) => c.type === block.type) ??
      CONTENT_BLOCK_CATALOG.find((c) => c.type === block.type) ??
      LANDING_BLOCK_CATALOG.find((c) => c.type === block.type),
    [block.type],
  );

  const displayLabel =
    block.type === "library-node"
      ? block.libraryNodeName ?? "Нода"
      : meta?.label ?? block.type;

  const modeLabel = useMemo(() => {
    if (block.type === "library-node" || isLibraryNodeType(block.type)) {
      return block.libraryNodeCategory ?? null;
    }

    const ecomMode = ECOMMERCE_DISPLAY_MODES[
      block.type as keyof typeof ECOMMERCE_DISPLAY_MODES
    ]?.find((m) => m.id === block.displayMode)?.label;
    if (ecomMode) return ecomMode;

    const corpMode = CORPORATE_DISPLAY_MODES[
      block.type as keyof typeof CORPORATE_DISPLAY_MODES
    ]?.find((m) => m.id === block.displayMode)?.label;
    if (corpMode) return corpMode;

    const contentMode = CONTENT_DISPLAY_MODES[
      block.type as keyof typeof CONTENT_DISPLAY_MODES
    ]?.find((m) => m.id === block.displayMode)?.label;
    if (contentMode) return contentMode;

    const landingMode = BLOCK_DISPLAY_MODES[
      block.type as keyof typeof BLOCK_DISPLAY_MODES
    ]?.find((m) => m.id === block.displayMode)?.label;
    return landingMode ?? null;
  }, [block.type, block.displayMode, block.libraryNodeCategory]);

  const stage = (
    <ScaledStageFrame device={device} theme={theme} watchKey={block}>
      <CorporateBlockMarkup
        block={block}
        sectionIndex={1}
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
            {displayLabel}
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
            device === "mobile" ? "w-[360px] max-w-full" : "w-full"
          }`}
        >
          {stage}
        </div>
      </div>

      <PreviewZoomModal
        open={isZoomed}
        onClose={() => setIsZoomed(false)}
        title={`${displayLabel} — Live Preview`}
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
  skeletonConfig,
  panels,
  zoneLayouts,
  deletedAreas,
  onSelectBlock,
  onMoveBlock,
  onRemoveBlock,
}: {
  blueprint: CorporateBlueprintItem[];
  selectedBlockUid: string | null;
  theme: ThemeMapping;
  density?: VisualDensity;
  skeletonConfig?: ActiveSkeletonConfig;
  panels?: BuilderPanel[];
  zoneLayouts?: Map<string, ZoneLayoutVariantId>;
  deletedAreas?: Set<string>;
  onSelectBlock: (uid: string) => void;
  onMoveBlock: (uid: string, dir: "up" | "down") => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [isZoomed, setIsZoomed] = useState(false);
  const areaWidths = useSkeletonLayoutStore((s) => s.areaWidths);

  const catalogMap = useMemo(
    () =>
      new Map<string, { label: string }>([
        ...LIBRARY_NODE_CATALOG.map((item) => [item.type, item] as const),
        ...LANDING_BLOCK_CATALOG.map((item) => [item.type, item] as const),
        ...CORPORATE_BLOCK_CATALOG.map((item) => [item.type, item] as const),
        ...CONTENT_BLOCK_CATALOG.map((item) => [item.type, item] as const),
        ...ECOMMERCE_BLOCK_CATALOG.map((item) => [item.type, item] as const),
      ]),
    [],
  );

  const activeSkeleton = useMemo(
    () =>
      skeletonConfig ? getPageSkeletonById(skeletonConfig.skeletonId) : null,
    [skeletonConfig],
  );

  const effectiveLayouts =
    zoneLayouts ?? new Map<string, ZoneLayoutVariantId>();
  const effectiveDeleted = deletedAreas ?? new Set<string>();

  const renderBlockFrame = (block: CorporateBlueprintItem, index: number) => {
    const isSelected = block.uid === selectedBlockUid;
    const label =
      block.type === "library-node"
        ? block.libraryNodeName ?? "Нода"
        : catalogMap.get(block.type)?.label ?? block.type;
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
          sectionIndex={index + 1}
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
            <span>{label}</span>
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
  };

  const renderAreaNodePreview = (
    node: ZoneAreaNode,
    items: Array<{ block: CorporateBlueprintItem; index: number }>,
  ): React.ReactNode => {
    if (node.children.length === 0) {
      const slotItems = items.filter(
        ({ block }) =>
          resolveBlockSlot(block, effectiveLayouts, effectiveDeleted, panels) ===
          node.id,
      );
      if (slotItems.length === 0) {
        return (
          <div
            key={node.id}
            className="flex min-h-[84px] items-center justify-center rounded-lg border border-dashed p-3 text-center text-[11px]"
            style={{
              borderColor: theme.colors.border,
              color: theme.colors.textMuted,
            }}
          >
            {node.label} (empty)
          </div>
        );
      }
      return (
        <div
          key={node.id}
          className={`flex min-w-0 flex-col ${
            node.isCompact ? "gap-1.5" : "gap-3"
          }`}
        >
          {slotItems.map(({ block, index }) => renderBlockFrame(block, index))}
        </div>
      );
    }

    if (node.layoutId === "accordion") {
      return (
        <ZoneAccordionPreview
          key={node.id}
          node={node}
          theme={theme}
          renderChild={(child) => renderAreaNodePreview(child, items)}
        />
      );
    }

    if (node.containerKind === "carousel") {
      return (
        <ZoneCarouselPreview
          key={node.id}
          node={node}
          theme={theme}
          renderChild={(child) => renderAreaNodePreview(child, items)}
        />
      );
    }

    if (node.containerKind === "grid-2") {
      return (
        <div key={node.id} className="grid grid-cols-2 items-start gap-3">
          {node.children.map((child) => renderAreaNodePreview(child, items))}
        </div>
      );
    }

    if (node.containerKind === "stack") {
      return (
        <div key={node.id} className="flex flex-col gap-3">
          {node.children.map((child) => renderAreaNodePreview(child, items))}
        </div>
      );
    }

    return (
      <div
        key={node.id}
        style={{
          display: "grid",
          gridTemplateColumns: node.children
            .map((c) => `minmax(0, ${areaWidths[c.id] ?? c.weight}fr)`)
            .join(" "),
          gap: "12px",
          alignItems: "start",
        }}
      >
        {node.children.map((child) => renderAreaNodePreview(child, items))}
      </div>
    );
  };

  const renderZoneItems = (
    role: SkeletonZoneRole,
    items: Array<{ block: CorporateBlueprintItem; index: number }>,
  ) => {
    if (effectiveDeleted.has(role)) return null;

    if (device === "mobile") {
      return items.map(({ block, index }) => renderBlockFrame(block, index));
    }

    const tree = buildZoneTree(
      role,
      role,
      ZONE_LABELS[role],
      effectiveLayouts,
      effectiveDeleted,
    );

    if (!tree || tree.children.length === 0) {
      return items.map(({ block, index }) => renderBlockFrame(block, index));
    }

    return <div className="px-4 py-3">{renderAreaNodePreview(tree, items)}</div>;
  };

  const renderSequentialByZone = (
    entries: Array<{ block: CorporateBlueprintItem; index: number }>,
  ) => {
    const groups: Array<{
      role: SkeletonZoneRole;
      items: Array<{ block: CorporateBlueprintItem; index: number }>;
    }> = [];

    for (const entry of entries) {
      const role = entry.block.zoneRole ?? "main";
      const last = groups[groups.length - 1];
      if (last && last.role === role) {
        last.items.push(entry);
      } else {
        groups.push({ role, items: [entry] });
      }
    }

    return groups.map((group, idx) => (
      <React.Fragment key={`${group.role}-${idx}`}>
        {renderZoneItems(group.role, group.items)}
      </React.Fragment>
    ));
  };

  const renderStageBody = () => {
    if (panels && panels.length > 0) {
      const entriesByPanel = new Map<
        string,
        Array<{ block: CorporateBlueprintItem; index: number }>
      >();

      blueprint.forEach((block, index) => {
        const slotRoot = block.zoneSlot?.split("/")[0];
        const matchedPanel =
          (slotRoot ? panels.find((p) => p.id === slotRoot) : undefined) ??
          panels.find((p) => p.role === (block.zoneRole ?? "main"));
        if (!matchedPanel || effectiveDeleted.has(matchedPanel.id)) return;
        const arr = entriesByPanel.get(matchedPanel.id);
        if (arr) arr.push({ block, index });
        else entriesByPanel.set(matchedPanel.id, [{ block, index }]);
      });

      return panels.map((panel) => {
        if (effectiveDeleted.has(panel.id)) return null;
        const items = entriesByPanel.get(panel.id);
        if (!items || items.length === 0) return null;

        if (device === "mobile") {
          return (
            <React.Fragment key={panel.id}>
              {items.map(({ block, index }) => renderBlockFrame(block, index))}
            </React.Fragment>
          );
        }

        const tree = buildZoneTree(
          panel.id,
          panel.role,
          panel.label,
          effectiveLayouts,
          effectiveDeleted,
        );
        if (!tree || tree.children.length === 0) {
          return (
            <React.Fragment key={panel.id}>
              {items.map(({ block, index }) => renderBlockFrame(block, index))}
            </React.Fragment>
          );
        }

        const maxW = tree.layoutId === "full-width" ? "100%" : "1440px";
        return (
          <div
            key={panel.id}
            style={{
              width: "100%",
              maxWidth: maxW,
              margin: "0 auto",
              padding: "12px 20px",
              boxSizing: "border-box",
            }}
          >
            {renderAreaNodePreview(tree, items)}
          </div>
        );
      });
    }

    const visibleBlueprint = blueprint
      .map((block, index) => ({ block, index }))
      .filter(({ block }) => !effectiveDeleted.has(block.zoneRole ?? "main"));

    const canUseMultiCol =
      device === "desktop" &&
      activeSkeleton &&
      skeletonConfig &&
      activeSkeleton.wireframe.columns.filter(
        (c) => !effectiveDeleted.has(c.role),
      ).length >= 2;

    if (!canUseMultiCol) {
      return renderSequentialByZone(visibleBlueprint);
    }

    const colRoles = new Set(["sidebar-left", "main", "sidebar-right"]);
    const buckets: Record<
      "sidebar-left" | "main" | "sidebar-right",
      Array<{ block: CorporateBlueprintItem; index: number }>
    > = {
      "sidebar-left": [],
      main: [],
      "sidebar-right": [],
    };
    const beforeCols: Array<{ block: CorporateBlueprintItem; index: number }> =
      [];
    const afterCols: Array<{ block: CorporateBlueprintItem; index: number }> =
      [];
    let seenCol = false;

    visibleBlueprint.forEach(({ block, index }) => {
      const role = block.zoneRole;
      if (role && colRoles.has(role)) {
        seenCol = true;
        buckets[role as "sidebar-left" | "main" | "sidebar-right"].push({
          block,
          index,
        });
      } else if (
        role === "top-bar" ||
        role === "header" ||
        role === "hero" ||
        role === "toolbar"
      ) {
        beforeCols.push({ block, index });
      } else if (role === "below-fold" || role === "footer") {
        afterCols.push({ block, index });
      } else if (!seenCol) {
        beforeCols.push({ block, index });
      } else {
        afterCols.push({ block, index });
      }
    });

    const activeCols = activeSkeleton.wireframe.columns.filter(
      (c) => !effectiveDeleted.has(c.role) && buckets[c.role].length > 0,
    );

    if (activeCols.length < 2) {
      return renderSequentialByZone(visibleBlueprint);
    }

    const hasNarrowSidebar = activeCols.some(
      (c) =>
        (c.role === "sidebar-left" || c.role === "sidebar-right") &&
        c.widthPct < 35,
    );

    const gridTemplate = hasNarrowSidebar
      ? activeCols
          .map((c) => {
            if (c.role === "main") return "minmax(0, 1fr)";
            if (c.widthPct < 35) {
              const px = Math.max(
                180,
                Math.min(340, Math.round(skeletonConfig.sidebarWidthPx * 0.88)),
              );
              return `${px}px`;
            }
            return `${c.widthPct}fr`;
          })
          .join(" ")
      : activeCols.map((c) => `${Math.max(15, c.widthPct)}fr`).join(" ");

    return (
      <>
        {renderSequentialByZone(beforeCols)}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: gridTemplate,
            gap: `${Math.min(28, skeletonConfig.gapPx)}px`,
            padding: "16px 20px",
            alignItems: "start",
          }}
        >
          {activeCols.map((col) => (
            <div
              key={col.id}
              style={{
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {renderZoneItems(col.role, buckets[col.role])}
            </div>
          ))}
        </div>
        {renderSequentialByZone(afterCols)}
      </>
    );
  };

  const fullStage = (
    <ScaledStageFrame
      device={device}
      theme={theme}
      initialOuterWidth={device === "mobile" ? 360 : 1440}
      initialInnerHeight={400}
      minScale={0.2}
      minHeight={120}
      watchKey={[blueprint, skeletonConfig, panels, areaWidths, zoneLayouts, deletedAreas]}
    >
      {renderStageBody()}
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
          {activeSkeleton && (
            <span className="rounded border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
              {activeSkeleton.badge}
            </span>
          )}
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
              Выберите блоки в палитре любого раздела выше — здесь сразу
              построится сквозная визуализация всей страницы
            </p>
          </div>
        ) : (
          <div
            className={`overflow-hidden rounded-xl border border-white/15 shadow-2xl ${
              device === "mobile" ? "w-[360px] max-w-full" : "w-full"
            }`}
          >
            {fullStage}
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
        maxWidthClass="max-w-[96vw]"
      >
        {fullStage}
      </PreviewZoomModal>
    </section>
  );
}