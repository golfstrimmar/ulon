import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type { ThemeConfig } from "../../themeTokens";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import {
  DEMO_AVATARS,
  DEMO_POSTERS,
  DEMO_SCREENSHOTS,
  cloneChevronIcon,
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeHeadingNode,
  makeIconNode,
  makeModalTriggerBlock,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  shouldUseActionModal,
  type SectionDisplayMode,
} from "../sections/sectionHelpers";
import { styleSliderNavArrows } from "../sections/landingBuilders";
import type { ContentAiPlan, ContentDisplayMode } from "./contentTypes";

import heroJson from "../../../../../public/json/sections/hero.json";
import containerJson from "../../../../../public/json/container.json";
import h1Json from "../../../../../public/json/h1.json";
import pJson from "../../../../../public/json/p.json";
import bunnerSliderJson from "../../../../../public/json/sliders/bunner-slider.json";
import cardsMoreJson from "../../../../../public/json/cards/cards-more.json";
import carouselJson from "../../../../../public/json/sliders/carousel.json";
import paginationJson from "../../../../../public/json/sections/pagination.json";
import moreTextJson from "../../../../../public/json/sections/more-text.json";
import numbersSliderJson from "../../../../../public/json/sliders/swiper-indicator-numers.json";
import tabsHorisontalJson from "../../../../../public/json/sections/tabs-horisontal.json";
import tabUnoJson from "../../../../../public/json/sections/tab-uno.json";
import accordionJson from "../../../../../public/json/sections/accordion.json";

export interface ContentBuiltContent {
  node: HtmlNode;
  scripts: HtmlNode[];
  isStandaloneSection?: boolean;
}

const EDITORIAL_IMAGES = [...DEMO_POSTERS, ...DEMO_SCREENSHOTS];

function makeMethodColor(method: string, t: NonNullable<ThemeConfig["css"]>) {
  const m = method.toUpperCase();
  if (m === "GET") return t.success;
  if (m === "DELETE") return t.error;
  if (m === "PUT") return t.warning;
  return t.primary;
}

function makeCopyCodeScript(): HtmlNode {
  return {
    tag: "script",
    text: `/* @component: content-copy-code */
(function () {
  if (window.__contentCopyCodeInit) return;
  window.__contentCopyCodeInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.content-code__copy');
    if (!btn) return;
    var box = btn.closest('.content-code');
    var pre = box ? box.querySelector('pre, code') : null;
    if (!pre) return;
    var text = pre.textContent || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    var orig = btn.getAttribute('data-orig-label') || btn.textContent || 'Copy';
    btn.setAttribute('data-orig-label', orig);
    btn.textContent = 'Copied ✓';
    setTimeout(function () { btn.textContent = orig; }, 1600);
  });
})();
/* @end: content-copy-code */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };
}

function makeBreadcrumbNode(
  crumbs: Array<{ label: string; href?: string }>,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const root = cloneNodes(paginationJson)[0];
  const sepTpl = findNodeByClass(root.children || [], "pagination__separator");

  root.class = "content-breadcrumb pagination";
  root.style = `display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 4px; font-family: ${t.fontMono}; font-size: 11px; line-height: 1.4; color: ${t.text}; box-sizing: border-box;`;

  const children: HtmlNode[] = [];
  crumbs.forEach((crumb, idx) => {
    const isLast = idx === crumbs.length - 1;
    children.push({
      tag: "a",
      text: crumb.label,
      class: isLast
        ? "pagination__link pagination__link--current"
        : "pagination__link",
      style: isLast
        ? `text-decoration: none; padding: 2px 6px; border-radius: ${t.radiusBtn}; font-weight: 700; color: ${t.primary}; cursor: default; pointer-events: none;`
        : `text-decoration: none; padding: 2px 6px; border-radius: ${t.radiusBtn}; color: ${t.text}; font-weight: 500; transition: color 0.2s ease; &:hover { color: ${t.primary}; }`,
      attributes: isLast
        ? { href: "#!", "aria-current": "page" }
        : { href: crumb.href || "#!" },
      children: [],
    });

    if (!isLast && sepTpl) {
      const sep = cloneNodes([sepTpl])[0];
      sep.style = `display: inline-flex; align-items: center; justify-content: center; width: 12px; height: 12px; flex-shrink: 0; line-height: 0; color: ${t.text}; opacity: 0.65; svg { width: 100%; height: 100%; display: block; }`;
      children.push(sep);
    }
  });

  root.children = children;
  return root;
}

function replaceBannerVars(
  node: HtmlNode,
  t: NonNullable<ThemeConfig["css"]>,
): HtmlNode {
  const map: Array<[RegExp, string]> = [
    [/--banner-[a-z0-9-]+\s*:\s*[^;]+;?\s*/gi, ""],
    [/var\(\s*--banner-bg(?:\s*,[^)]+)?\s*\)/gi, t.bg],
    [/var\(\s*--banner-surface-alt(?:\s*,[^)]+)?\s*\)/gi, t.surfaceAlt],
    [/var\(\s*--banner-surface(?:\s*,[^)]+)?\s*\)/gi, t.surface],
    [/var\(\s*--banner-overlay(?:\s*,[^)]+)?\s*\)/gi, t.overlay],
    [/var\(\s*--banner-ctrl-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
    [/var\(\s*--banner-text(?:\s*,[^)]+)?\s*\)/gi, "#ffffff"],
    [/var\(\s*--banner-muted(?:\s*,[^)]+)?\s*\)/gi, t.text],
    [/var\(\s*--banner-border(?:\s*,[^)]+)?\s*\)/gi, t.border],
    [/var\(\s*--banner-primary-hover(?:\s*,[^)]+)?\s*\)/gi, t.primaryHover],
    [/var\(\s*--banner-primary(?:\s*,[^)]+)?\s*\)/gi, t.primary],
    [/var\(\s*--banner-on-primary(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
    [/var\(\s*--banner-accent(?:\s*,[^)]+)?\s*\)/gi, t.accent],
  ];

  let style = node.style || "";
  for (const [re, target] of map) {
    style = style.replace(re, target);
  }

  return {
    ...node,
    style: style.replace(/\s{2,}/g, " ").trim(),
    children: Array.isArray(node.children)
      ? node.children.map((ch) => replaceBannerVars(ch, t))
      : node.children,
  };
}

export function buildDocsHeroSection(params: {
  plan: ContentAiPlan;
  theme: ThemeConfig;
  layoutVariant: SectionLayoutVariant;
  displayMode: ContentDisplayMode | SectionDisplayMode;
  rootCssVars?: string;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
}): HtmlNode[] {
  const {
    plan,
    theme,
    layoutVariant,
    displayMode,
    rootCssVars = "",
    anchorId = "hero",
    surfaceTone = "base",
    density = "rich",
    animPreset = "none",
    parallaxSpeed = 0,
    hasBgImage,
    bgOverlayOpacity = 0.9,
  } = params;

  const t = theme.css!;
  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";

  if (displayMode === "editorial-banner-slider") {
    const rawSlider = cloneNodes(bunnerSliderJson);
    const sliderRoot = rawSlider.find((n) => n.tag !== "script")!;
    const sliderScripts = rawSlider.filter((n) => n.tag === "script");

    sliderRoot.class = `content-hero__banner bunner-slider ${t.themeClass}`.trim();
    sliderRoot.attributes = anchorId ? { id: anchorId } : {};
    sliderRoot.style = `${rootPrefix}${t.rootVarsDecl} padding: 0 !important; margin: 0 !important; background-color: ${t.bg}; color: #ffffff; font-family: ${t.fontBody}; width: 100%; box-sizing: border-box; position: relative; overflow: hidden;`;

    const swiperEl = findNodeByClass(
      sliderRoot.children || [],
      "bunner-slider__swiper",
    );
    if (swiperEl) {
      swiperEl.style =
        "padding: 0 0 30px 0; width: 100%; height: 640px; overflow: hidden; position: relative; box-sizing: border-box; @media (max-width: 767px) { height: 520px; }";
    }

    const wrapper = findNodeByClass(sliderRoot.children || [], "swiper-wrapper");
    const tplSlide = wrapper?.children?.[0];
    const socEl = findNodeByClass(sliderRoot.children || [], "bunner-slider__soc");
    if (socEl) {
      socEl.style = "display: none;";
    }

    const slidesData = [
      {
        badge: plan.eyebrow || "Cover Story",
        title: plan.title,
        subtitle: plan.subtitle,
        cta: plan.primaryButtonLabel || "Read Issue",
        href: plan.primaryButtonHref || "#featured-story",
      },
      ...(plan.items || []).slice(0, 2).map((it, idx) => ({
        badge: it.tag || it.category || `Dispatch 0${idx + 2}`,
        title: it.title,
        subtitle: it.description,
        cta: it.ctaLabel || plan.secondaryButtonLabel || "Explore Guide",
        href: it.ctaHref || "#docs-guide",
      })),
    ];

    if (wrapper && tplSlide) {
      wrapper.children = slidesData.map((s, idx) => {
        const slide = cloneNodes([tplSlide])[0];
        slide.attributes = { "data-title": s.badge };
        slide.style = `display: flex !important; align-items: center; justify-content: center; text-align: left; background: ${t.bg}; min-height: 640px; position: relative; @media (max-width: 767px) { min-height: 520px; }`;

        const imgEl = findNodeByTag(slide.children || [], "img");
        if (imgEl) {
          imgEl.attributes = {
            src: EDITORIAL_IMAGES[idx % EDITORIAL_IMAGES.length],
            alt: s.title,
          };
        }

        const inner = findNodeByClass(
          slide.children || [],
          "bunner-slider__inner",
        );
        if (inner) {
          inner.children = [
            {
              tag: "span",
              text: s.badge,
              class: "content-hero__slide-tag",
              style: `padding: 4px 12px; border-radius: 999px; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
              attributes: {},
              children: [],
            },
            {
              tag: "h1",
              text: s.title,
              class: "bunner-slider__h1",
              style: `margin: 6px 0 0; font-family: ${t.fontDisplay}; font-size: clamp(1.85rem, 4vw, ${t.sizeDisplay}); font-weight: 800; line-height: 1.12; max-width: 780px; color: #ffffff; text-shadow: 0 4px 16px rgba(0,0,0,0.45);`,
              attributes: {},
              children: [],
            },
            {
              tag: "p",
              text: s.subtitle,
              class: "content-hero__slide-sub",
              style: `margin: 4px 0 0; max-width: 600px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: rgba(255, 255, 255, 0.88);`,
              attributes: {},
              children: [],
            },
            {
              tag: "a",
              text: `${s.cta} →`,
              class: "bunner-slider__cta",
              style: `display: inline-flex; align-items: center; justify-content: center; margin-top: 18px; padding: 12px 24px; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; text-decoration: none; box-shadow: ${t.shadow}; transition: background 0.2s ease; &:hover { background: ${t.primaryHover}; }`,
              attributes: { href: s.href },
              children: [],
            },
          ];
        }

        return slide;
      });
    }

    styleSliderNavArrows(sliderRoot, theme, "content-hero-banner");
    return [replaceBannerVars(sliderRoot, t), ...sliderScripts];
  }

  const root = cloneNodes(heroJson)[0];
  const containerTpl = cloneNodes(containerJson)[0];
  const scripts: HtmlNode[] = [];
  const isMasthead = displayMode === "editorial-masthead";
  const isCentered =
    layoutVariant === "centered" || (!isMasthead && layoutVariant === "auto");
  const isSplitRight = layoutVariant === "split-right";
  const isFloating = layoutVariant === "floating-card";
  const showBg =
    typeof hasBgImage === "boolean" ? hasBgImage : density === "maximal";
  const surfaceCss = getSectionSurfaceCss(surfaceTone, density, theme);

  root.class = `content-hero hero ${t.themeClass}`.trim();
  root.attributes = anchorId ? { id: anchorId } : {};
  root.style = `${rootPrefix}${t.rootVarsDecl} width: 100%; min-height: ${
    density === "clean" ? "400px" : "480px"
  }; ${surfaceCss} border-bottom: ${t.borderWidth} solid ${t.border}; color: ${t.title}; font-family: ${t.fontBody}; display: flex; align-items: center; position: relative; overflow: hidden; box-sizing: border-box;`;

  const eyebrowPill: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-hero__eyebrow-row",
    style:
      "display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap;",
    attributes: {},
    children: [
      {
        tag: "span",
        text: plan.eyebrow || (isMasthead ? "Editorial Journal" : "v2.4 Docs"),
        class: "content-hero__badge",
        style: `padding: 4px 11px; border-radius: 999px; background: ${t.accentSubtle}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 35%, ${t.border}); color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; letter-spacing: 0.04em;`,
        attributes: {},
        children: [],
      },
      ...(plan.date || plan.readTime
        ? [
            {
              tag: "span",
              text: [plan.date, plan.readTime].filter(Boolean).join(" · "),
              class: "content-hero__issue",
              style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
              attributes: {},
              children: [],
            },
          ]
        : []),
    ],
  };

  const titleNode = cloneNodes(h1Json)[0];
  titleNode.class = "content-hero__title";
  titleNode.text = plan.title;
  titleNode.style = `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: 1.08; font-weight: 800; letter-spacing: -0.025em; color: ${t.title}; max-width: 780px; overflow-wrap: break-word; @media (max-width: 767px) { font-size: ${t.sizeH1}; } @media (max-width: 479px) { font-size: min(${t.sizeH1}, 1.85rem); }`;

  const subtitleNode = cloneNodes(pJson)[0];
  subtitleNode.class = "content-hero__subtitle";
  subtitleNode.text = plan.subtitle;
  subtitleNode.style = `margin: 0; max-width: 640px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`;

  const searchId = makeUid("docs-search");
  const quickTopics = (
    plan.quickTopics && plan.quickTopics.length > 0
      ? plan.quickTopics
      : ["Quickstart", "Authentication", "REST API", "Webhooks"]
  ).slice(0, 5);

  const searchPortalBar: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-hero__search-wrap",
    style: `width: 100%; max-width: 620px; display: flex; flex-direction: column; gap: 10px; ${isCentered ? "align-items: center;" : "align-items: flex-start;"}`,
    attributes: {},
    children: [
      {
        tag: "form",
        text: "",
        class: "content-hero__search-form",
        style: `width: 100%; display: flex; align-items: center; gap: 10px; padding: 6px 8px 6px 14px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; box-sizing: border-box; &:focus-within { border-color: ${t.primary}; }`,
        attributes: { action: "#knowledge-hub", method: "get" },
        children: [
          makeIconNode(
            [
              "m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z",
            ],
            17,
            "content-hero__search-icon svg-wrapper",
          ),
          {
            tag: "input",
            text: "",
            class: "content-hero__search-input",
            style: `flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; padding: 8px 4px;`,
            attributes: {
              id: searchId,
              type: "search",
              placeholder:
                plan.searchPlaceholder ||
                "Search documentation, guides, API...",
              "aria-label": "Search knowledge base",
            },
            children: [],
          },
          {
            tag: "kbd",
            text: "⌘K",
            class: "content-hero__kbd",
            style: `padding: 4px 8px; border-radius: 5px; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; color: ${t.text}; flex-shrink: 0;`,
            attributes: {},
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "content-hero__topics",
        style: `display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: ${isCentered ? "center" : "flex-start"};`,
        attributes: {},
        children: quickTopics.map((topic, idx) => ({
          tag: "a",
          text: topic,
          class: "content-hero__topic-pill",
          style: `padding: 4px 10px; border-radius: 999px; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; color: ${t.title}; text-decoration: none; transition: border-color 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; color: ${t.primary}; }`,
          attributes: { href: idx === 0 ? "#docs-guide" : "#knowledge-hub" },
          children: [],
        })),
      },
    ],
  };

  const primaryLabel =
    plan.primaryButtonLabel ||
    (isMasthead ? "Read Latest Issue" : "Read Quickstart");
  const primaryHref =
    plan.primaryButtonHref || (isMasthead ? "#featured-story" : "#docs-guide");
  let primaryNode: HtmlNode;
  if (shouldUseActionModal(primaryLabel, primaryHref)) {
    const modalRes = makeModalTriggerBlock({
      label: primaryLabel,
      modalTitle: plan.title,
      modalText: plan.subtitle,
      submitLabel: primaryLabel,
      className: "content-hero__btn-primary",
      variant: "primary",
      theme,
    });
    primaryNode = modalRes.node;
    scripts.push(...modalRes.scripts);
  } else {
    primaryNode = makeButtonLinkNode(
      primaryLabel,
      primaryHref,
      "content-hero__btn-primary",
      "primary",
      theme,
    );
  }

  const secondaryNode = makeButtonLinkNode(
    plan.secondaryButtonLabel ||
      (isMasthead ? "Subscribe Free" : "API Reference"),
    plan.secondaryButtonHref ||
      (isMasthead ? "#newsletter" : "#api-reference"),
    "content-hero__btn-secondary",
    "secondary",
    theme,
  );

  const actionsRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-hero__actions",
    style: `display: flex; flex-wrap: wrap; gap: 12px; justify-content: ${isCentered ? "center" : "flex-start"};`,
    attributes: {},
    children: [primaryNode, secondaryNode],
  };

  const leadItem = plan.items[0];
  const sideArtifact: HtmlNode = isMasthead
    ? {
        tag: "div",
        text: "",
        class: "content-hero__cover-card",
        style: `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden; box-shadow: ${t.shadow}; display: flex; flex-direction: column;`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "content-hero__cover-media",
            style: `height: 210px; overflow: hidden; border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "content-hero__cover-img",
                style:
                  "width: 100%; height: 100%; object-fit: cover; display: block;",
                attributes: {
                  src: EDITORIAL_IMAGES[0],
                  alt: leadItem?.title || plan.title,
                },
                children: [],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "content-hero__cover-body",
            style:
              "padding: 20px; display: flex; flex-direction: column; gap: 8px;",
            attributes: {},
            children: [
              {
                tag: "div",
                text: [
                  leadItem?.tag || "Cover Story",
                  leadItem?.readTime || "8 min read",
                ]
                  .filter(Boolean)
                  .join(" · "),
                class: "content-hero__cover-meta",
                style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              makeHeadingNode(
                "h3",
                leadItem?.title || "Architecture of Resilient Design Systems",
                "content-hero__cover-title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700; color: ${t.title};`,
              ),
              makeParagraphNode(
                leadItem?.description ||
                  "Deep-dive field notes from senior engineers and editorial designers.",
                "content-hero__cover-desc",
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ],
          },
        ],
      }
    : {
        tag: "div",
        text: "",
        class: "content-hero__cli content-code",
        style: `width: 100%; max-width: ${isCentered ? "620px" : "100%"}; background: #0c1220; border: 1px solid rgba(148, 163, 184, 0.24); border-radius: ${t.radius}; overflow: hidden; box-shadow: ${t.shadow}; text-align: left;`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "content-code__bar",
            style:
              "display: flex; align-items: center; justify-content: space-between; padding: 9px 14px; background: rgba(255, 255, 255, 0.04); border-bottom: 1px solid rgba(148, 163, 184, 0.16);",
            attributes: {},
            children: [
              {
                tag: "span",
                text: "Quickstart CLI",
                class: "content-code__lang",
                style:
                  "font-family: monospace; font-size: 11px; color: #94a3b8; font-weight: 600;",
                attributes: {},
                children: [],
              },
              {
                tag: "button",
                text: "Copy",
                class: "content-code__copy",
                style:
                  "padding: 3px 9px; border-radius: 5px; border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(255, 255, 255, 0.06); color: #e2e8f0; font-family: monospace; font-size: 11px; cursor: pointer;",
                attributes: { type: "button" },
                children: [],
              },
            ],
          },
          {
            tag: "pre",
            text:
              plan.codeSnippet ||
              "npm install @pulsegrid/sdk\nnpx pulsegrid init --template docs",
            class: "content-code__pre",
            style:
              "margin: 0; padding: 16px 18px; font-family: monospace; font-size: 13px; line-height: 1.65; color: #e2e8f0; overflow-x: auto; white-space: pre;",
            attributes: {},
            children: [],
          },
        ],
      };

  if (!isMasthead) {
    scripts.push(makeCopyCodeScript());
  }

  const copyCol: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-hero__copy",
    style: `display: flex; flex-direction: column; gap: 18px; ${
      isCentered
        ? "align-items: center; text-align: center; max-width: 780px; margin: 0 auto;"
        : "align-items: flex-start; text-align: left;"
    }`,
    attributes:
      animPreset && animPreset !== "none"
        ? {
            "data-anim":
              animPreset === "stagger-children" ? "fade-up" : animPreset,
          }
        : {},
    children: isMasthead
      ? [eyebrowPill, titleNode, subtitleNode, actionsRow]
      : [eyebrowPill, titleNode, subtitleNode, searchPortalBar, actionsRow],
  };

  const wrapChildren = isCentered
    ? density === "clean"
      ? [copyCol]
      : [copyCol, sideArtifact]
    : isSplitRight
      ? [sideArtifact, copyCol]
      : [copyCol, sideArtifact];

  const wrapLayoutStyle = isCentered
    ? "display: flex; flex-direction: column; gap: 28px; align-items: center;"
    : "display: grid; grid-template-columns: minmax(280px, 1.1fr) minmax(280px, 0.9fr); gap: 36px; align-items: center; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 26px; }";

  const frameCss = isFloating
    ? ` padding: 40px 36px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; @media (max-width: 767px) { padding: 24px 18px; }`
    : "";

  containerTpl.class = "container";
  containerTpl.children = [
    {
      tag: "div",
      text: "",
      class: "content-hero__wrap",
      style: `position: relative; z-index: 2; width: 100%; box-sizing: border-box; ${wrapLayoutStyle}${frameCss}`,
      attributes: {},
      children: wrapChildren,
    },
  ];

  const rootChildren: HtmlNode[] = [];
  if (showBg) {
    rootChildren.push(
      makeSectionBackgroundNode({
        sectionClass: "content-hero",
        theme,
        bgImageSrc: DEMO_POSTERS[1],
        overlayOpacity: bgOverlayOpacity,
        parallaxSpeed,
      }),
    );
  }
  rootChildren.push(containerTpl);
  root.children = rootChildren;

  return [root, ...scripts];
}

export function buildFeaturedEditorialContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  density: VisualDensity,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 9);

  if (displayMode === "articles-load-more") {
    const rawNodes = cloneNodes(cardsMoreJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = `cards-more content-editorial__more ${t.themeClass}`.trim();
    root.style = `${t.rootVarsDecl} background-color: ${t.bg}; color: ${t.title}; padding: 72px 20px; width: 100%; position: relative; font-family: ${t.fontBody}; box-sizing: border-box;`;

    const titleEl = findNodeByClass(root.children || [], "cards-more__title");
    if (titleEl) {
      titleEl.text = plan.title;
      titleEl.style = `font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; font-weight: 800; color: ${t.title}; text-align: center; margin: 0 0 36px 0; line-height: ${t.lhHeading};`;
    }

    const listEl = findNodeByClass(root.children || [], "cards-more__list");
    const tplCard = listEl?.children?.[0]
      ? cloneNodes([listEl.children[0]])[0]
      : null;

    if (listEl && tplCard) {
      const cardBaseStyle = `position: relative; padding: 16px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; transition: transform 0.25s ease, border-color 0.25s ease; display: flex; flex-direction: column; box-sizing: border-box; &:hover { transform: translateY(-4px); border-color: ${t.primary}; } &._is-hidden { display: none; }`;
      listEl.children = items.map((article, idx) => {
        const card = cloneNodes([tplCard])[0];
        card.class = idx >= 6 ? "card-more _is-hidden" : "card-more";
        card.style = cardBaseStyle;

        const imgEl = findNodeByTag(card.children || [], "img");
        if (imgEl) {
          imgEl.attributes = {
            src: EDITORIAL_IMAGES[idx % EDITORIAL_IMAGES.length],
            alt: article.title,
          };
        }

        const contentEl = findNodeByClass(
          card.children || [],
          "card-more__content",
        );
        if (contentEl) {
          contentEl.style =
            "display: flex; flex-direction: column; gap: 8px; flex: 1;";
          contentEl.children = [
            {
              tag: "div",
              text: "",
              class: "content-editorial__meta",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: article.category || article.tag || "Article",
                  class: "content-editorial__cat",
                  style: `padding: 2px 8px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700;`,
                  attributes: {},
                  children: [],
                },
                {
                  tag: "span",
                  text: [article.date, article.readTime]
                    .filter(Boolean)
                    .join(" · "),
                  class: "content-editorial__time",
                  style: `font-family: ${t.fontMono}; font-size: 10px; color: ${t.text};`,
                  attributes: {},
                  children: [],
                },
              ],
            },
            makeHeadingNode(
              "h3",
              article.title,
              "card-more__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              article.description,
              "card-more__text",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            {
              tag: "a",
              text: article.ctaLabel || "Read Article →",
              class: "content-editorial__link",
              style: `margin-top: auto; padding-top: 8px; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary}; text-decoration: none;`,
              attributes: { href: article.ctaHref || "#article-reader" },
              children: [],
            },
          ];
        }

        return card;
      });
    }

    const moreBtn = findNodeByClass(root.children || [], "cards-more__btn");
    if (moreBtn) {
      if (items.length <= 6) {
        moreBtn.style = "display: none;";
      } else {
        moreBtn.text = plan.primaryButtonLabel || "LOAD MORE ARTICLES";
        moreBtn.style = `display: block; margin: 36px auto 0; padding: 12px 28px; background-color: ${t.primary}; color: ${t.onPrimary}; border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radiusBtn}; box-shadow: ${t.shadow}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; cursor: pointer; transition: background 0.2s ease; &:hover { background-color: ${t.primaryHover}; }`;
      }
    }

    return { node: root, scripts, isStandaloneSection: true };
  }

  if (displayMode === "editorial-carousel") {
    const rawNodes = cloneNodes(carouselJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `carousel-section content-editorial__carousel ${t.themeClass}`.trim();
    root.style = `${t.rootVarsDecl} --swiper-theme-color: ${t.primary}; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; padding: 72px 0; overflow: hidden; width: 100%; box-sizing: border-box; position: relative;`;

    const titleEl = findNodeByClass(root.children || [], "carousel__title");
    if (titleEl) {
      titleEl.text = plan.title;
      titleEl.style = `margin: 0 0 12px 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; font-weight: 800; line-height: ${t.lhHeading}; color: ${t.title};`;
    }
    const textEl = findNodeByClass(root.children || [], "carousel__text");
    if (textEl) {
      textEl.text = plan.subtitle;
      textEl.style = `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text}; line-height: ${t.lhBody};`;
    }

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    const tplSlide = wrapper?.children?.[0];
    if (wrapper && tplSlide) {
      wrapper.children = items.slice(0, 6).map((article, idx) => {
        const slide = cloneNodes([tplSlide])[0];
        const card = findNodeByClass(slide.children || [], "carousel__card");
        if (card) {
          card.style = `height: 100%; padding: 18px; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px;`;
          card.children = [
            {
              tag: "div",
              text: "",
              class: "content-editorial__thumb",
              style: `height: 140px; border-radius: calc(${t.radius} * 0.6); overflow: hidden; background: ${t.surfaceAlt};`,
              attributes: {},
              children: [
                {
                  tag: "img",
                  text: "",
                  class: "content-editorial__img",
                  style:
                    "width: 100%; height: 100%; object-fit: cover; display: block;",
                  attributes: {
                    src: EDITORIAL_IMAGES[idx % EDITORIAL_IMAGES.length],
                    alt: article.title,
                  },
                  children: [],
                },
              ],
            },
            {
              tag: "span",
              text: [
                article.category || article.tag || "Article",
                article.readTime,
              ]
                .filter(Boolean)
                .join(" · "),
              class: "content-editorial__cat",
              style: `font-family: ${t.fontMono}; font-size: 10px; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              article.title,
              "carousel__card-title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              article.description,
              "content-editorial__excerpt",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.5; color: ${t.text};`,
            ),
            {
              tag: "a",
              text: article.ctaLabel || "Read →",
              class: "content-editorial__link",
              style: `margin-top: auto; padding-top: 6px; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary}; text-decoration: none;`,
              attributes: { href: article.ctaHref || "#article-reader" },
              children: [],
            },
          ];
        }
        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "content-editorial-carousel");
    return { node: root, scripts, isStandaloneSection: true };
  }

  const isFeed = displayMode === "topic-filter-feed";

  if (isFeed) {
    const categories = Array.from(
      new Set(
        items
          .map((it) => (it.category || it.tag || "Article").trim())
          .filter(Boolean),
      ),
    ).slice(0, 5);

    const filterBar: HtmlNode = {
      tag: "div",
      text: "",
      class: "content-editorial__filters",
      style: "display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 22px;",
      attributes: {},
      children: ["All", ...categories].map((cat, idx) => ({
        tag: "button",
        text: cat,
        class:
          idx === 0
            ? "content-editorial__filter _is-active"
            : "content-editorial__filter",
        style: `padding: 6px 14px; border-radius: 999px; border: ${t.borderWidth} solid ${t.border}; background: ${t.surface}; color: ${t.text}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; cursor: pointer; transition: all 0.2s ease; &._is-active, &:hover { background: ${t.primary}; border-color: ${t.primary}; color: ${t.onPrimary}; }`,
        attributes: {
          type: "button",
          "data-topic": idx === 0 ? "all" : cat.toLowerCase(),
        },
        children: [],
      })),
    };

    const grid: HtmlNode = {
      tag: "div",
      text: "",
      class: "content-editorial__feed-grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(270px, 100%), 1fr)); gap: 20px; width: 100%;",
      attributes: {},
      children: items.slice(0, 6).map((item, idx) => {
        const catSlug = (item.category || item.tag || "Article")
          .trim()
          .toLowerCase();
        return {
          tag: "article",
          text: "",
          class: "content-editorial__card",
          style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden; display: flex; flex-direction: column; box-shadow: ${t.shadow}; transition: border-color 0.2s ease, transform 0.2s ease; &:hover { border-color: ${t.primary}; transform: translateY(-2px); } &._is-hidden { display: none; }`,
          attributes: { "data-topic": catSlug },
          children: [
            ...(density !== "clean"
              ? [
                  {
                    tag: "div",
                    text: "",
                    class: "content-editorial__thumb",
                    style: `height: 170px; overflow: hidden; border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
                    attributes: {},
                    children: [
                      {
                        tag: "img",
                        text: "",
                        class: "content-editorial__img",
                        style:
                          "width: 100%; height: 100%; object-fit: cover; display: block;",
                        attributes: {
                          src: EDITORIAL_IMAGES[idx % EDITORIAL_IMAGES.length],
                          alt: item.title,
                        },
                        children: [],
                      },
                    ],
                  },
                ]
              : []),
            {
              tag: "div",
              text: "",
              class: "content-editorial__card-body",
              style:
                "padding: 20px; display: flex; flex-direction: column; gap: 10px; flex: 1;",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: "",
                  class: "content-editorial__meta",
                  style:
                    "display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;",
                  attributes: {},
                  children: [
                    {
                      tag: "span",
                      text: item.category || item.tag || "Article",
                      class: "content-editorial__cat",
                      style: `padding: 2px 8px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
                      attributes: {},
                      children: [],
                    },
                    {
                      tag: "span",
                      text: [item.date, item.readTime]
                        .filter(Boolean)
                        .join(" · "),
                      class: "content-editorial__time",
                      style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                      attributes: {},
                      children: [],
                    },
                  ],
                },
                makeHeadingNode(
                  "h3",
                  item.title,
                  "content-editorial__title",
                  `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700; color: ${t.title};`,
                ),
                makeParagraphNode(
                  item.description,
                  "content-editorial__excerpt",
                  `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                ),
                {
                  tag: "div",
                  text: "",
                  class: "content-editorial__footer",
                  style: `margin-top: auto; padding-top: 12px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; align-items: center; justify-content: space-between; gap: 10px;`,
                  attributes: {},
                  children: [
                    {
                      tag: "span",
                      text: item.author || "Editorial Team",
                      class: "content-editorial__author",
                      style: `font-family: ${t.fontBody}; font-size: 12px; font-weight: 600; color: ${t.title};`,
                      attributes: {},
                      children: [],
                    },
                    {
                      tag: "a",
                      text: item.ctaLabel || "Read →",
                      class: "content-editorial__link",
                      style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary}; text-decoration: none;`,
                      attributes: { href: item.ctaHref || "#article-reader" },
                      children: [],
                    },
                  ],
                },
              ],
            },
          ],
        };
      }),
    };

    const filterScript: HtmlNode = {
      tag: "script",
      text: `/* @component: content-topic-filter */
(function () {
  if (window.__contentTopicFilterInit) return;
  window.__contentTopicFilterInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.content-editorial__filter');
    if (!btn) return;
    var root = btn.closest('.content-editorial__feed-wrap');
    if (!root) return;
    var topic = btn.getAttribute('data-topic') || 'all';
    root.querySelectorAll('.content-editorial__filter').forEach(function (b) {
      b.classList.toggle('_is-active', b === btn);
    });
    root.querySelectorAll('[data-topic]').forEach(function (card) {
      if (card.classList.contains('content-editorial__filter')) return;
      var cTopic = card.getAttribute('data-topic') || '';
      card.classList.toggle('_is-hidden', !(topic === 'all' || cTopic === topic));
    });
  });
})();
/* @end: content-topic-filter */`,
      class: "",
      style: "",
      attributes: {},
      children: [],
    };

    return {
      node: {
        tag: "div",
        text: "",
        class: "content-editorial__feed-wrap",
        style: "width: 100%;",
        attributes: {},
        children: [filterBar, grid],
      },
      scripts: [filterScript],
    };
  }

  // magazine-lead
  const lead = items[0] || {
    title: "Designing Resilient Information Architecture",
    description:
      "How high-performing product teams structure documentation, editorial guides, and changelogs.",
    category: "Architecture",
    readTime: "9 min read",
    author: "Elena Vance",
  };
  const sideItems = items.slice(1, 5);

  const leadCard: HtmlNode = {
    tag: "article",
    text: "",
    class: "content-editorial__lead",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden; display: flex; flex-direction: column; box-shadow: ${t.shadow};`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "content-editorial__lead-media",
        style: `height: 260px; overflow: hidden; border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "content-editorial__img",
            style:
              "width: 100%; height: 100%; object-fit: cover; display: block;",
            attributes: { src: EDITORIAL_IMAGES[0], alt: lead.title },
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "content-editorial__lead-body",
        style:
          "padding: 26px; display: flex; flex-direction: column; gap: 12px; flex: 1;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: [
              lead.category || lead.tag || "Featured",
              lead.date,
              lead.readTime,
            ]
              .filter(Boolean)
              .join(" · "),
            class: "content-editorial__meta",
            style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
          makeHeadingNode(
            "h3",
            lead.title,
            "content-editorial__lead-title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.18; font-weight: 800; color: ${t.title};`,
          ),
          makeParagraphNode(
            lead.description,
            "content-editorial__lead-desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
          {
            tag: "div",
            text: "",
            class: "content-editorial__lead-footer",
            style: `margin-top: auto; padding-top: 14px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; align-items: center; justify-content: space-between; gap: 12px;`,
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "content-editorial__author-wrap",
                style: "display: flex; align-items: center; gap: 10px;",
                attributes: {},
                children: [
                  {
                    tag: "img",
                    text: "",
                    class: "content-editorial__avatar",
                    style: `width: 30px; height: 30px; border-radius: 50%; object-fit: cover; border: ${t.borderWidth} solid ${t.border};`,
                    attributes: {
                      src: DEMO_AVATARS[0],
                      alt: lead.author || "Author",
                    },
                    children: [],
                  },
                  {
                    tag: "span",
                    text: lead.author || "Editorial Lead",
                    class: "content-editorial__author",
                    style: `font-family: ${t.fontBody}; font-size: 13px; font-weight: 600; color: ${t.title};`,
                    attributes: {},
                    children: [],
                  },
                ],
              },
              {
                tag: "a",
                text: lead.ctaLabel || "Read Full Story →",
                class: "content-editorial__link",
                style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary}; text-decoration: none;`,
                attributes: { href: lead.ctaHref || "#article-reader" },
                children: [],
              },
            ],
          },
        ],
      },
    ],
  };

  const stackCol: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-editorial__stack",
    style: "display: flex; flex-direction: column; gap: 14px;",
    attributes: {},
    children: sideItems.map((item, idx) => ({
      tag: "article",
      text: "",
      class: "content-editorial__mini-card",
      style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 18px; display: flex; flex-direction: column; gap: 8px; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
      attributes: {},
      children: [
        {
          tag: "div",
          text: [
            item.category || item.tag || `Dispatch 0${idx + 2}`,
            item.readTime,
          ]
            .filter(Boolean)
            .join(" · "),
          class: "content-editorial__meta",
          style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        makeHeadingNode(
          "h3",
          item.title,
          "content-editorial__mini-title",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700; color: ${t.title};`,
        ),
        makeParagraphNode(
          item.description,
          "content-editorial__mini-desc",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
      ],
    })),
  };

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-editorial__spread",
      style:
        "display: grid; grid-template-columns: minmax(280px, 1.15fr) minmax(260px, 0.85fr); gap: 24px; width: 100%; align-items: stretch; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
      attributes: {},
      children: [leadCard, stackCol],
    },
    scripts: [],
  };
}

export function buildArticleReaderContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const sections = plan.items.slice(0, 5);

  if (displayMode === "paged-chapters") {
    const rawNodes = cloneNodes(numbersSliderJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `swiper-indicator-numbers content-reader__chapters ${t.themeClass}`.trim();
    root.style = `${t.rootVarsDecl} --numbers-slider-bg: ${t.bg}; --numbers-slider-surface: ${t.surface}; --numbers-slider-surface-alt: ${t.surfaceAlt}; --numbers-slider-text: ${t.title}; --numbers-slider-muted: ${t.text}; --numbers-slider-border: ${t.border}; --numbers-slider-accent: ${t.primary}; --numbers-slider-accent-hover: ${t.primaryHover}; --numbers-slider-on-accent: ${t.onPrimary}; --numbers-slider-arrow-bg: ${t.surfaceAlt}; position: relative; padding: 36px 76px; width: 100%; box-sizing: border-box; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; @media (max-width: 640px) { padding: 24px 48px; } @media (max-width: 479px) { padding: 20px 36px; }`;

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    const tplSlide = wrapper?.children?.[0];
    if (wrapper && tplSlide) {
      wrapper.children = sections.map((sec, idx) => {
        const slide = cloneNodes([tplSlide])[0];
        const card = findNodeByClass(
          slide.children || [],
          "numbers-slider__card",
        );
        if (card) {
          card.style = `height: 100%; min-height: 240px; padding: 30px; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; @media (max-width: 479px) { padding: 20px 16px; }`;
          card.children = [
            {
              tag: "span",
              text: `Chapter ${String(idx + 1).padStart(2, "0")} · ${sec.readTime || plan.readTime || "4 min read"}`,
              class: "content-reader__chapter-badge",
              style: `align-self: flex-start; padding: 3px 10px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              sec.title,
              "numbers-slider__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.2; font-weight: 800; color: ${t.title};`,
            ),
            makeParagraphNode(
              sec.description,
              "content-reader__p",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: 1.7; color: ${t.text};`,
            ),
            ...(Array.isArray(sec.bullets) && sec.bullets.length > 0
              ? [
                  {
                    tag: "ul",
                    text: "",
                    class: "content-reader__list",
                    style:
                      "margin: 4px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px;",
                    attributes: {},
                    children: sec.bullets.slice(0, 4).map((b) => ({
                      tag: "li",
                      text: b,
                      class: "content-reader__li",
                      style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title};`,
                      attributes: {},
                      children: [],
                    })),
                  },
                ]
              : []),
          ];
        }
        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "content-reader-chapters");
    return { node: root, scripts, isStandaloneSection: true };
  }

  const isEssay = displayMode === "editorial-essay";
  const scripts: HtmlNode[] = [];

  const breadcrumbNode = makeBreadcrumbNode(
    [
      { label: "Home", href: "#hero" },
      { label: plan.eyebrow || "Articles", href: "#featured-story" },
      { label: plan.title },
    ],
    theme,
  );

  let moreTextNode: HtmlNode | null = null;
  if (isEssay && plan.calloutText) {
    const rawMore = cloneNodes(moreTextJson);
    const moreRoot = normalizeLegacyTemplateVars(
      rawMore.find((n) => n.tag !== "script")!,
      theme,
    );
    scripts.push(...rawMore.filter((n) => n.tag === "script"));
    const pEl = findNodeByClass(moreRoot.children || [], "more-text-p");
    if (pEl) {
      pEl.text = `${plan.calloutText} ${sections.map((s) => s.description).join(" ")}`;
    }
    const spanEl = findNodeByClass(moreRoot.children || [], "more-text-span");
    if (spanEl) spanEl.text = "Read full editorial note";
    moreTextNode = moreRoot;
  }

  const proseColumn: HtmlNode = {
    tag: "article",
    text: "",
    class: "content-reader__prose",
    style: `display: flex; flex-direction: column; gap: 22px; min-width: 0; ${
      isEssay ? "max-width: 740px; margin: 0 auto; width: 100%;" : ""
    }`,
    attributes: {},
    children: [
      breadcrumbNode,
      {
        tag: "div",
        text: "",
        class: "content-reader__byline",
        style: `display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-bottom: 16px; border-bottom: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "content-reader__author-box",
            style: "display: flex; align-items: center; gap: 10px;",
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "content-reader__avatar",
                style: `width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: ${t.borderWidth} solid ${t.border};`,
                attributes: {
                  src: DEMO_AVATARS[0],
                  alt: plan.author || "Author",
                },
                children: [],
              },
              {
                tag: "div",
                text: "",
                class: "content-reader__author-meta",
                style: "display: flex; flex-direction: column; gap: 2px;",
                attributes: {},
                children: [
                  {
                    tag: "span",
                    text: plan.author || "Marcus Klein",
                    class: "content-reader__author-name",
                    style: `font-family: ${t.fontDisplay}; font-size: 14px; font-weight: 700; color: ${t.title};`,
                    attributes: {},
                    children: [],
                  },
                  {
                    tag: "span",
                    text: plan.role || "Principal Systems Editor",
                    class: "content-reader__author-role",
                    style: `font-family: ${t.fontBody}; font-size: 12px; color: ${t.text};`,
                    attributes: {},
                    children: [],
                  },
                ],
              },
            ],
          },
          {
            tag: "span",
            text: [plan.date || "Dec 2026", plan.readTime || "7 min read"]
              .filter(Boolean)
              .join(" · "),
            class: "content-reader__meta",
            style: `font-family: ${t.fontMono}; font-size: 12px; color: ${t.text};`,
            attributes: {},
            children: [],
          },
        ],
      },
      ...(plan.calloutText
        ? [
            {
              tag: "aside",
              text: "",
              class: "content-reader__callout",
              style: `padding: 16px 20px; border-radius: ${t.radius}; background: ${t.accentSubtle}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 30%, ${t.border}); border-left: 4px solid ${t.primary}; display: flex; flex-direction: column; gap: 4px;`,
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: plan.calloutLabel || "KEY TAKEAWAY",
                  class: "content-reader__callout-lbl",
                  style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; letter-spacing: 0.06em; color: ${t.primary};`,
                  attributes: {},
                  children: [],
                },
                makeParagraphNode(
                  plan.calloutText,
                  "content-reader__callout-text",
                  `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.title};`,
                ),
              ],
            },
          ]
        : []),
      ...sections.map((sec, idx) => ({
        tag: "div",
        text: "",
        class: "content-reader__section",
        style: "display: flex; flex-direction: column; gap: 10px;",
        attributes: { id: `reader-sec-${idx + 1}` },
        children: [
          makeHeadingNode(
            "h3",
            sec.title,
            "content-reader__h3",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            sec.description,
            "content-reader__p",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: 1.72; color: ${t.text};`,
          ),
          ...(Array.isArray(sec.bullets) && sec.bullets.length > 0
            ? [
                {
                  tag: "ul",
                  text: "",
                  class: "content-reader__list",
                  style:
                    "margin: 4px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px;",
                  attributes: {},
                  children: sec.bullets.slice(0, 4).map((b) => ({
                    tag: "li",
                    text: b,
                    class: "content-reader__li",
                    style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.55; color: ${t.title};`,
                    attributes: {},
                    children: [],
                  })),
                },
              ]
            : []),
        ],
      })),
      ...(moreTextNode ? [moreTextNode] : []),
      ...(plan.pullQuote
        ? [
            {
              tag: "blockquote",
              text: plan.pullQuote,
              class: "content-reader__quote",
              style: `margin: 6px 0 0; padding: 14px 20px; border-left: 3px solid ${t.primary}; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.45; font-style: italic; color: ${t.title}; background: ${t.surfaceAlt}; border-radius: 0 ${t.radius} ${t.radius} 0;`,
              attributes: {},
              children: [],
            },
          ]
        : []),
    ],
  };

  if (isEssay) {
    return { node: proseColumn, scripts };
  }

  const tocSidebar: HtmlNode = {
    tag: "aside",
    text: "",
    class: "content-reader__toc",
    style: `position: sticky; top: 24px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; display: flex; flex-direction: column; gap: 12px; @media (max-width: 1023px) { position: static; }`,
    attributes: {},
    children: [
      {
        tag: "span",
        text: "On This Page",
        class: "content-reader__toc-title",
        style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: ${t.primary};`,
        attributes: {},
        children: [],
      },
      {
        tag: "nav",
        text: "",
        class: "content-reader__toc-nav",
        style: "display: flex; flex-direction: column; gap: 8px;",
        attributes: { "aria-label": "Table of contents" },
        children: sections.map((sec, idx) => ({
          tag: "a",
          text: `${String(idx + 1).padStart(2, "0")}. ${sec.title}`,
          class: "content-reader__toc-link",
          style: `font-family: ${t.fontBody}; font-size: 13px; line-height: 1.4; color: ${t.text}; text-decoration: none; padding-left: 10px; border-left: 2px solid ${t.border}; transition: color 0.15s ease, border-color 0.15s ease; &:hover { color: ${t.primary}; border-left-color: ${t.primary}; }`,
          attributes: { href: `#reader-sec-${idx + 1}` },
          children: [],
        })),
      },
    ],
  };

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-reader__layout",
      style:
        "display: grid; grid-template-columns: minmax(220px, 0.42fr) minmax(300px, 1fr); gap: 32px; align-items: start; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
      attributes: {},
      children: [tocSidebar, proseColumn],
    },
    scripts,
  };
}

function buildDocPaneInnerChildren(
  p: ContentAiPlan["items"][number],
  breadcrumbPrefix: string,
  theme: ThemeConfig,
): HtmlNode[] {
  const t = theme.css!;
  const accent =
    p.calloutType === "warning"
      ? t.warning
      : p.calloutType === "tip"
        ? t.success
        : t.primary;

  return [
    makeBreadcrumbNode(
      [
        { label: breadcrumbPrefix || "Docs", href: "#docs-guide" },
        { label: p.category || "Guide" },
        { label: p.title },
      ],
      theme,
    ),
    makeHeadingNode(
      "h3",
      p.title,
      "content-docs__pane-title",
      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.18; font-weight: 800; color: ${t.title};`,
    ),
    makeParagraphNode(
      p.description,
      "content-docs__pane-desc",
      `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
    ),
    ...(p.calloutText
      ? [
          {
            tag: "div",
            text: "",
            class: "content-docs__callout",
            style: `padding: 14px 16px; border-radius: calc(${t.radius} * 0.75); background: color-mix(in srgb, ${accent} 10%, ${t.surfaceAlt}); border-left: 4px solid ${accent}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title};`,
            attributes: {},
            children: [
              {
                tag: "strong",
                text: `${(p.calloutType || "INFO").toUpperCase()}: `,
                class: "content-docs__callout-type",
                style: `font-family: ${t.fontMono}; font-size: 11px; color: ${accent};`,
                attributes: {},
                children: [],
              },
              {
                tag: "span",
                text: p.calloutText,
                class: "content-docs__callout-body",
                style: "",
                attributes: {},
                children: [],
              },
            ],
          },
        ]
      : []),
    ...(p.codeSnippet
      ? [
          {
            tag: "div",
            text: "",
            class: "content-docs__code-wrap content-code",
            style: `border-radius: calc(${t.radius} * 0.75); background: #0c1220; border: 1px solid rgba(148,163,184,0.22); overflow: hidden;`,
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "content-code__bar",
                style:
                  "display: flex; align-items: center; justify-content: space-between; padding: 7px 12px; background: rgba(255,255,255,0.04); border-bottom: 1px solid rgba(148,163,184,0.14);",
                attributes: {},
                children: [
                  {
                    tag: "span",
                    text: p.category || "Snippet",
                    class: "content-code__lang",
                    style:
                      "font-family: monospace; font-size: 10px; color: #94a3b8; font-weight: 700;",
                    attributes: {},
                    children: [],
                  },
                  {
                    tag: "button",
                    text: "Copy",
                    class: "content-code__copy",
                    style:
                      "padding: 2px 8px; border-radius: 4px; border: 1px solid rgba(148,163,184,0.28); background: rgba(255,255,255,0.06); color: #e2e8f0; font-family: monospace; font-size: 10px; cursor: pointer;",
                    attributes: { type: "button" },
                    children: [],
                  },
                ],
              },
              {
                tag: "pre",
                text: p.codeSnippet,
                class: "content-docs__code",
                style:
                  "margin: 0; padding: 14px 16px; color: #e2e8f0; font-family: monospace; font-size: 12px; line-height: 1.6; overflow-x: auto;",
                attributes: {},
                children: [],
              },
            ],
          },
        ]
      : []),
    ...(Array.isArray(p.bullets) && p.bullets.length > 0
      ? [
          {
            tag: "ul",
            text: "",
            class: "content-docs__steps",
            style:
              "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px;",
            attributes: {},
            children: p.bullets.slice(0, 4).map((b, bIdx) => ({
              tag: "li",
              text: `${bIdx + 1}. ${b}`,
              class: "content-docs__step",
              style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title}; font-weight: 500;`,
              attributes: {},
              children: [],
            })),
          },
        ]
      : []),
  ];
}

export function buildDocsSidebarGuideContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const pages = plan.items.slice(0, 5);

  if (displayMode === "callout-reference") {
    const toneColor = (type?: string) =>
      type === "warning" ? t.warning : type === "tip" ? t.success : t.primary;

    return {
      node: {
        tag: "div",
        text: "",
        class: "content-docs__callouts",
        style:
          "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 18px; width: 100%;",
        attributes: {},
        children: pages.map((item) => {
          const accent = toneColor(item.calloutType);
          return {
            tag: "div",
            text: "",
            class: "content-docs__admonition",
            style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-left: 4px solid ${accent}; border-radius: ${t.radius}; padding: 20px; display: flex; flex-direction: column; gap: 10px; box-shadow: ${t.shadow};`,
            attributes: {},
            children: [
              {
                tag: "span",
                text: (item.calloutType || item.tag || "NOTE").toUpperCase(),
                class: "content-docs__admonition-badge",
                style: `align-self: flex-start; padding: 2px 8px; border-radius: 4px; background: color-mix(in srgb, ${accent} 16%, transparent); color: ${accent}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                attributes: {},
                children: [],
              },
              makeHeadingNode(
                "h3",
                item.title,
                "content-docs__admonition-title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
              ),
              makeParagraphNode(
                item.calloutText || item.description,
                "content-docs__admonition-desc",
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ],
          };
        }),
      },
      scripts: [],
    };
  }

  if (displayMode === "docs-accordion-steps") {
    const rawUno = cloneNodes(tabUnoJson);
    const tplRoot = normalizeLegacyTemplateVars(
      rawUno.find((n) => n.tag !== "script")!,
      theme,
    );
    const unoScripts = rawUno.filter((n) => n.tag === "script");

    const itemNodes: HtmlNode[] = pages.map((p, idx) => {
      const root = cloneNodes([tplRoot])[0];
      const isOpen = idx === 0;
      root.class = "content-docs__step-tab tab-uno";
      root.style = `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; overflow: hidden; box-sizing: border-box;`;

      const btn = findNodeByClass(root.children || [], "tab-uno__btn");
      if (btn) {
        btn.text = `${String(idx + 1).padStart(2, "0")}. ${p.title}`;
        btn.class = isOpen ? "tab-uno__btn _is-active" : "tab-uno__btn";
        btn.style = `display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 12px; width: 100%; padding: 16px 20px; border: none; background-color: transparent; color: ${t.title}; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; line-height: 1.3; text-align: left; cursor: pointer; box-sizing: border-box; transition: color 0.2s ease, background-color 0.2s ease; &:hover { color: ${t.primary}; background-color: ${t.surfaceAlt}; } &._is-active { color: ${t.primary}; background-color: ${t.surfaceAlt}; .tab-uno__icon { transform: rotate(180deg); } }`;
        btn.children = [cloneChevronIcon(18, "tab-uno__icon")];
      }

      const pane = findNodeByClass(root.children || [], "tab-uno__pane");
      if (pane) {
        pane.class = isOpen ? "tab-uno__pane _is-active" : "tab-uno__pane";
        pane.style =
          "overflow: hidden; height: 0; transition: height 0.3s ease; box-sizing: border-box; &._is-active { height: auto; }";
        const inner = findNodeByClass(
          pane.children || [],
          "tab-uno__pane-inner",
        );
        if (inner) {
          inner.text = "";
          inner.style = `padding: 20px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 14px; box-sizing: border-box;`;
          inner.children = buildDocPaneInnerChildren(
            p,
            plan.breadcrumb || "Docs",
            theme,
          );
        }
      }

      return root;
    });

    return {
      node: {
        tag: "div",
        text: "",
        class: "content-docs__uno-list",
        style:
          "display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 880px; margin: 0 auto;",
        attributes: {},
        children: itemNodes,
      },
      scripts: [...unoScripts, makeCopyCodeScript()],
    };
  }

  // sidebar-guide: Built on native tabs-horisontal.json (.tabsG) so all panes share identical CSS classes
  const rawTabsG = cloneNodes(tabsHorisontalJson);
  const rootWrapper = normalizeLegacyTemplateVars(
    rawTabsG.find((n) => n.tag !== "script")!,
    theme,
  );
  const rawScripts = rawTabsG.filter((n) => n.tag === "script");
  // Prevent outside-click from collapsing the persistent documentation guide
  const patchedScripts = rawScripts.map((scr) => ({
    ...scr,
    text: (scr.text || "")
      .replace(/document\.querySelectorAll\('\.tabsG'\)\.forEach\(function \(root\) \{[\s\S]*?collapseAllInRoot\(root\);[\s\S]*?\}\);/, "")
      .replace(/collapseAllInRoot\(root\);/g, ""),
  }));

  rootWrapper.class = "tabs-horizontal-container content-docs__tabs-wrap";
  rootWrapper.style = `--tabs-g-bg: ${t.surface}; --tabs-g-nav-bg: ${t.surfaceAlt}; --tabs-g-text: ${t.title}; --tabs-g-muted: ${t.text}; --tabs-g-accent: ${t.primary}; --tabs-g-on-accent: ${t.onPrimary}; --tabs-g-border: ${t.border}; width: 100%; max-width: 100%; margin: 0 auto; font-family: ${t.fontBody}; box-sizing: border-box;`;

  const tabsG = findNodeByClass(rootWrapper.children || [], "tabsG")!;
  tabsG.class = "tabsG _has-active";
  tabsG.style = `background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; display: flex; width: 100%; max-width: 100%; overflow: hidden; box-sizing: border-box; @media (max-width: 767px) { flex-direction: column; } .tabsG__nav { display: flex; flex-direction: column; align-items: stretch; gap: 6px; padding: 14px; min-width: 230px; background-color: ${t.surfaceAlt}; border-right: ${t.borderWidth} solid ${t.border}; flex-shrink: 0; box-sizing: border-box; @media (max-width: 767px) { flex-direction: row; flex-wrap: wrap; min-width: 0; border-right: none; border-bottom: ${t.borderWidth} solid ${t.border}; } @media (max-width: 479px) { padding: 10px; } } .tabsG__btn { display: flex; align-items: center; gap: 8px; width: 100%; padding: 10px 14px; border: ${t.borderWidth} solid transparent; border-radius: ${t.radiusBtn}; background: transparent; cursor: pointer; font-family: ${t.fontDisplay}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.3; color: ${t.text}; white-space: nowrap; text-align: left; user-select: none; box-sizing: border-box; transition: all 0.2s ease; @media (max-width: 767px) { width: auto; } @media (max-width: 479px) { white-space: normal; word-break: break-word; padding: 8px 12px; } &:hover { color: ${t.title}; background-color: ${t.accentSubtle}; } &._is-active { color: ${t.onPrimary}; background-color: ${t.primary}; border-color: ${t.primary}; } } .tabsG__content { background: transparent; padding: 26px; flex: 1 1 auto; min-width: 0; box-sizing: border-box; @media (max-width: 479px) { padding: 16px; } } .tabsG__pane { display: none; overflow: hidden; height: 0; opacity: 0; font-family: ${t.fontBody}; color: ${t.title}; transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease; box-sizing: border-box; &._is-active { display: block; height: auto; opacity: 1; overflow: visible; } }`;

  const nav = findNodeByClass(tabsG.children || [], "tabsG__nav")!;
  const content = findNodeByClass(tabsG.children || [], "tabsG__content")!;

  nav.children = pages.map((p, idx) => ({
    tag: "button",
    text: p.title,
    class: idx === 0 ? "tabsG__btn _is-active" : "tabsG__btn",
    style: "",
    attributes: { type: "button" },
    children: [
      makeIconNode(
        p.svgPaths || [
          "M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z",
        ],
        16,
        "tabsG__icon svg-wrapper",
      ),
    ],
  }));

  content.children = pages.map((p, idx) => ({
    tag: "div",
    text: "",
    class: idx === 0 ? "tabsG__pane _is-active" : "tabsG__pane",
    style: "",
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "content-docs__pane-inner",
        style: "display: flex; flex-direction: column; gap: 14px;",
        attributes: {},
        children: buildDocPaneInnerChildren(
          p,
          plan.breadcrumb || "Docs",
          theme,
        ),
      },
    ],
  }));

  return {
    node: rootWrapper,
    scripts: [...patchedScripts, makeCopyCodeScript()],
  };
}

export function buildApiReferenceContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const paramsList = plan.items.slice(0, 6);

  if (displayMode === "api-endpoint-accordion") {
    const rawAccordion = cloneNodes(accordionJson);
    const accContainer = normalizeLegacyTemplateVars(
      rawAccordion.find((n) => n.tag !== "script")!,
      theme,
    );
    const accScripts = rawAccordion.filter((n) => n.tag === "script");
    const tplItem = accContainer.children?.[0];

    accContainer.class = "accordion-container content-api__accordion";
    accContainer.style = `width: 100%; display: flex; flex-direction: column; gap: 12px; position: relative; font-family: ${t.fontBody}; box-sizing: border-box;`;

    if (tplItem) {
      accContainer.children = paramsList.map((ep, idx) => {
        const itemNode = cloneNodes([tplItem])[0];
        const m = ep.endpointMethod || (idx % 2 === 0 ? "POST" : "GET");
        const mColor = makeMethodColor(m, t);
        const epPath =
          ep.endpointPath ||
          (ep.title.startsWith("/") ? ep.title : `/v2/${ep.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);

        itemNode.class = idx === 0 ? "accordion _is-active" : "accordion";
        itemNode.style = `position: relative; background-color: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; overflow: hidden; transition: border-color 0.2s ease; box-sizing: border-box; &._is-active { border-color: ${t.primary}; & > .accordion-header { color: ${t.primary}; .svg-wrapper { transform: rotate(180deg); } } & > .accordion-content { grid-template-rows: 1fr !important; opacity: 1; } }`;

        const header = findNodeByClass(
          itemNode.children || [],
          "accordion-header",
        );
        if (header) {
          header.text = "";
          header.style = `cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 15px 18px; color: ${t.title}; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 600; text-align: left; user-select: none; box-sizing: border-box; &:hover { background-color: ${t.surfaceAlt}; }`;
          header.children = [
            {
              tag: "div",
              text: "",
              class: "content-api__acc-left",
              style:
                "display: flex; align-items: center; gap: 10px; flex-wrap: wrap;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: m,
                  class: "content-api__method",
                  style: `padding: 3px 8px; border-radius: 4px; background: color-mix(in srgb, ${mColor} 18%, transparent); color: ${mColor}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                  attributes: {},
                  children: [],
                },
                {
                  tag: "code",
                  text: epPath,
                  class: "content-api__path",
                  style: `font-family: ${t.fontMono}; font-size: 13px; font-weight: 700; color: ${t.title};`,
                  attributes: {},
                  children: [],
                },
                ...(ep.badge
                  ? [
                      {
                        tag: "span",
                        text: ep.badge,
                        class: "content-api__param-type",
                        style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
              ],
            },
            cloneChevronIcon(18, "svg-wrapper"),
          ];
        }

        const body = findNodeByClass(itemNode.children || [], "accordion-body");
        if (body) {
          body.style = `padding: 0 18px 18px; display: flex; flex-direction: column; gap: 10px; border-top: ${t.borderWidth} solid ${t.border}; box-sizing: border-box;`;
          body.children = [
            makeParagraphNode(
              ep.description,
              "accordion-text",
              `margin: 12px 0 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            {
              tag: "pre",
              text:
                ep.codeSnippet ||
                `curl -X ${m} ${plan.baseUrl || "https://api.pulsegrid.dev"}${epPath} \\\n  -H "Authorization: Bearer $PULSE_KEY"`,
              class: "content-api__acc-code",
              style:
                "margin: 0; padding: 12px 14px; border-radius: 6px; background: #0c1220; color: #e2e8f0; font-family: monospace; font-size: 12px; overflow-x: auto;",
              attributes: {},
              children: [],
            },
          ];
        }

        return itemNode;
      });
    }

    return { node: accContainer, scripts: accScripts };
  }

  const method = plan.endpointMethod || "POST";
  const methodColor = makeMethodColor(method, t);
  const pathStr = plan.endpointPath || "/v2/events/track";
  const examples =
    plan.codeExamples && plan.codeExamples.length > 0
      ? plan.codeExamples.slice(0, 3)
      : [
          {
            lang: "cURL",
            code: `curl -X ${method} ${plan.baseUrl || "https://api.pulsegrid.dev"}${pathStr} \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"event":"checkout_completed","user_id":"usr_492"}'`,
          },
          {
            lang: "TypeScript",
            code: `import { PulseClient } from '@pulsegrid/sdk';\nconst client = new PulseClient(process.env.PULSE_KEY!);\nconst res = await client.events.track({\n  event: 'checkout_completed',\n  userId: 'usr_492',\n});`,
          },
          {
            lang: "Python",
            code: `from pulsegrid import PulseClient\nclient = PulseClient(api_key="YOUR_API_KEY")\nres = client.events.track(event="checkout_completed", user_id="usr_492")`,
          },
        ];

  const codePlayground: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-api__playground content-code",
    style: `background: #0c1220; border: 1px solid rgba(148, 163, 184, 0.25); border-radius: ${t.radius}; overflow: hidden; box-shadow: ${t.shadow}; display: flex; flex-direction: column; min-width: 0;`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "content-api__code-head",
        style:
          "display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: rgba(255, 255, 255, 0.04); border-bottom: 1px solid rgba(148, 163, 184, 0.16); flex-wrap: wrap;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "content-api__lang-tabs",
            style: "display: flex; align-items: center; gap: 6px;",
            attributes: {},
            children: examples.map((ex, idx) => ({
              tag: "button",
              text: ex.lang,
              class:
                idx === 0
                  ? "content-api__lang-btn _is-active"
                  : "content-api__lang-btn",
              style:
                "padding: 4px 10px; border-radius: 5px; border: 1px solid transparent; background: transparent; color: #94a3b8; font-family: monospace; font-size: 11px; font-weight: 700; cursor: pointer; &._is-active { background: rgba(99, 102, 241, 0.24); border-color: rgba(129, 140, 248, 0.55); color: #ffffff; }",
              attributes: { type: "button", "data-lang-idx": String(idx) },
              children: [],
            })),
          },
          {
            tag: "button",
            text: "Copy",
            class: "content-code__copy",
            style:
              "padding: 4px 10px; border-radius: 5px; border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(255, 255, 255, 0.06); color: #e2e8f0; font-family: monospace; font-size: 11px; cursor: pointer;",
            attributes: { type: "button" },
            children: [],
          },
        ],
      },
      // IMPORTANT: Identical style on every pane so applySectionScopeModifiers never renames class!
      ...examples.map((ex, idx) => ({
        tag: "pre",
        text: ex.code,
        class:
          idx === 0
            ? "content-api__code-pane _is-active"
            : "content-api__code-pane",
        style:
          "margin: 0; padding: 16px 18px; display: none; font-family: monospace; font-size: 12px; line-height: 1.65; color: #e2e8f0; overflow-x: auto; white-space: pre; &._is-active { display: block; }",
        attributes: { "data-lang-panel": String(idx) },
        children: [],
      })),
      ...(plan.responseJson
        ? [
            {
              tag: "div",
              text: "",
              class: "content-api__resp",
              style:
                "border-top: 1px solid rgba(148, 163, 184, 0.16); padding: 12px 18px; background: rgba(15, 23, 42, 0.65);",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: `Response · ${plan.responseStatus || "200 OK"}`,
                  class: "content-api__resp-status",
                  style: `font-family: monospace; font-size: 11px; font-weight: 700; color: ${t.success}; margin-bottom: 6px;`,
                  attributes: {},
                  children: [],
                },
                {
                  tag: "pre",
                  text: plan.responseJson,
                  class: "content-api__resp-json",
                  style:
                    "margin: 0; font-family: monospace; font-size: 12px; line-height: 1.5; color: #cbd5e1; overflow-x: auto; white-space: pre;",
                  attributes: {},
                  children: [],
                },
              ],
            },
          ]
        : []),
    ],
  };

  const codeTabScript: HtmlNode = {
    tag: "script",
    text: `/* @component: content-code-tabs */
(function () {
  if (window.__contentCodeTabsInit) return;
  window.__contentCodeTabsInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.content-api__lang-btn');
    if (!btn) return;
    var root = btn.closest('.content-api__playground');
    if (!root) return;
    var idx = btn.getAttribute('data-lang-idx');
    root.querySelectorAll('.content-api__lang-btn').forEach(function (b) {
      b.classList.toggle('_is-active', b === btn);
    });
    root.querySelectorAll('[data-lang-panel]').forEach(function (pane) {
      pane.classList.toggle('_is-active', pane.getAttribute('data-lang-panel') === idx);
    });
  });
})();
/* @end: content-code-tabs */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };

  const scripts = [codeTabScript, makeCopyCodeScript()];

  if (displayMode === "sdk-snippets") {
    return { node: codePlayground, scripts };
  }

  const specPanel: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-api__spec",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px; display: flex; flex-direction: column; gap: 16px; min-width: 0;`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "content-api__endpoint",
        style: `display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: calc(${t.radius} * 0.75); background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; overflow-x: auto;`,
        attributes: {},
        children: [
          {
            tag: "span",
            text: method,
            class: "content-api__method",
            style: `padding: 3px 8px; border-radius: 4px; background: color-mix(in srgb, ${methodColor} 18%, transparent); color: ${methodColor}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; flex-shrink: 0;`,
            attributes: {},
            children: [],
          },
          {
            tag: "code",
            text: pathStr,
            class: "content-api__path",
            style: `font-family: ${t.fontMono}; font-size: 13px; font-weight: 600; color: ${t.title}; white-space: nowrap;`,
            attributes: {},
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "Body Parameters",
        class: "content-api__params-head",
        style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: ${t.text};`,
        attributes: {},
        children: [],
      },
      {
        tag: "div",
        text: "",
        class: "content-api__params",
        style: `display: flex; flex-direction: column; border-top: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: paramsList.map((p) => ({
          tag: "div",
          text: "",
          class: "content-api__param-row",
          style: `padding: 12px 0; border-bottom: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 4px;`,
          attributes: {},
          children: [
            {
              tag: "div",
              text: "",
              class: "content-api__param-meta",
              style:
                "display: flex; align-items: center; gap: 8px; flex-wrap: wrap;",
              attributes: {},
              children: [
                {
                  tag: "code",
                  text: p.title,
                  class: "content-api__param-name",
                  style: `font-family: ${t.fontMono}; font-size: 13px; font-weight: 700; color: ${t.title};`,
                  attributes: {},
                  children: [],
                },
                ...(p.badge
                  ? [
                      {
                        tag: "span",
                        text: p.badge,
                        class: "content-api__param-type",
                        style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.primary};`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
                ...(p.tag
                  ? [
                      {
                        tag: "span",
                        text: p.tag,
                        class: "content-api__param-req",
                        style: `padding: 1px 6px; border-radius: 4px; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 10px; color: ${
                          p.tag.toLowerCase() === "required" ? t.error : t.text
                        };`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
              ],
            },
            makeParagraphNode(
              p.description,
              "content-api__param-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.5; color: ${t.text};`,
            ),
          ],
        })),
      },
    ],
  };

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-api__grid",
      style:
        "display: grid; grid-template-columns: minmax(280px, 0.95fr) minmax(300px, 1.05fr); gap: 24px; width: 100%; align-items: start; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
      attributes: {},
      children: [specPanel, codePlayground],
    },
    scripts,
  };
}