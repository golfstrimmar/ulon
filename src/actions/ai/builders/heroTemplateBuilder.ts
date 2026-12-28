import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../generateAiSiteAction";
import { buildDualLayerThemeProxy, type ThemeConfig } from "../themeTokens";
import {
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  mergeInlineStyleWithNested,
} from "../nodeHelpers";
import {
  DEMO_AVATARS,
  DEMO_POSTERS,
  DEMO_SCREENSHOTS,
  makeModalTriggerBlock,
  makeSectionGlowNode,
  shouldUseActionModal,
} from "./sections/sectionHelpers";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../generatePageArchitectureAction";

import heroJson from "../../../../public/json/sections/hero.json";
import containerJson from "../../../../public/json/container.json";
import h1Json from "../../../../public/json/h1.json";
import pJson from "../../../../public/json/p.json";
import buttonJson from "../../../../public/json/button.json";
import imgJson from "../../../../public/json/img.json";
import cardJson from "../../../../public/json/cards/card.json";
import bunnerSliderJson from "../../../../public/json/sliders/bunner-slider.json";

export interface HeroAiPlan {
  summary: string;
  badge: string;
  title: string;
  subtitle: string;
  primaryButtonLabel: string;
  primaryButtonHref: string;
  secondaryButtonLabel: string;
  secondaryButtonHref: string;
  backgroundImageAlt: string;
  metrics: Array<{ value: string; label: string }>;
  slides?: Array<{ title: string; subtitle: string; buttonLabel: string }>;
  proofText?: string;
  mockupTitle?: string;
  mockupStatus?: string;
  mockupRows?: Array<{ label: string; value: string; delta?: string }>;
}

function replaceBannerVarsWithSite(
  node: HtmlNode,
  t: NonNullable<ThemeConfig["css"]>,
): HtmlNode {
  const map: Array<[RegExp, string]> = [
    [/--banner-[a-z0-9-]+\s*:\s*[^;]+;?\s*/gi, ""],
    [/var\(\s*--banner-soc-bg(?:\s*,[^)]+)?\s*\)/gi, t.surface],
    [/var\(\s*--banner-soc-hover-bg(?:\s*,[^)]+)?\s*\)/gi, t.primary],
    [/var\(\s*--banner-soc-color(?:\s*,[^)]+)?\s*\)/gi, t.title],
    [/var\(\s*--banner-soc-hover-color(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
    [/var\(\s*--banner-bg(?:\s*,[^)]+)?\s*\)/gi, t.bg],
    [/var\(\s*--banner-surface-alt(?:\s*,[^)]+)?\s*\)/gi, t.surfaceAlt],
    [/var\(\s*--banner-surface(?:\s*,[^)]+)?\s*\)/gi, t.surface],
    [/var\(\s*--banner-overlay(?:\s*,[^)]+)?\s*\)/gi, t.overlay],
    [/var\(\s*--banner-ctrl-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
    [/var\(\s*--banner-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
    [/var\(\s*--banner-muted(?:\s*,[^)]+)?\s*\)/gi, t.text],
    [/var\(\s*--banner-border(?:\s*,[^)]+)?\s*\)/gi, t.border],
    [/var\(\s*--banner-primary-hover(?:\s*,[^)]+)?\s*\)/gi, t.primaryHover],
    [/var\(\s*--banner-primary(?:\s*,[^)]+)?\s*\)/gi, t.primary],
    [/var\(\s*--banner-on-primary(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
    [/var\(\s*--banner-accent-hover(?:\s*,[^)]+)?\s*\)/gi, t.accentHover],
    [/var\(\s*--banner-accent(?:\s*,[^)]+)?\s*\)/gi, t.accent],
  ];

  let style = node.style || "";
  for (const [re, target] of map) {
    style = style.replace(re, target);
  }

  style = style
    .replace(
      /font-family\s*:\s*([^;]+)(;?)/gi,
      (full, val: string, semi: string) => {
        const lower = val.trim().toLowerCase();
        if (lower === "inherit" || lower === "initial" || lower === "unset") {
          return full;
        }
        if (/var\(\s*--site-font-/i.test(val)) return full;
        return `font-family: ${t.fontBody}${semi}`;
      },
    )
    .replace(/\s{2,}/g, " ")
    .trim();

  return {
    ...node,
    style,
    children: Array.isArray(node.children)
      ? node.children.map((ch) => replaceBannerVarsWithSite(ch, t))
      : node.children,
  };
}

function buildSocialProofBar(
  proofText: string,
  isCentered: boolean,
  theme: ThemeConfig,
  density: VisualDensity = "rich",
): HtmlNode {
  const t = theme.css!;
  const avatarSize = density === "maximal" ? "32px" : "28px";
  const avatarNodes: HtmlNode[] = DEMO_AVATARS.map((src, idx) => ({
    tag: "img",
    text: "",
    class: "ai-hero__proof-avatar",
    style: `width: ${avatarSize}; height: ${avatarSize}; border-radius: 50%; object-fit: cover; border: 2px solid ${density === "maximal" ? t.primary : t.surface}; margin-left: ${idx === 0 ? "0" : "-8px"}; box-shadow: ${t.shadow};`,
    attributes: { src, alt: `Customer ${idx + 1}` },
    children: [],
  }));

  const barStyle =
    density === "maximal"
      ? `display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: ${isCentered ? "center" : "flex-start"}; padding: 8px 16px; margin-top: 6px; border-radius: ${t.radiusBtn}; background: color-mix(in srgb, ${t.surface} 85%, ${t.primary} 15%); border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 36%, ${t.border}); box-shadow: 0 4px 12px -4px color-mix(in srgb, ${t.primary} 22%, transparent);`
      : `display: flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: ${isCentered ? "center" : "flex-start"}; padding-top: 6px;`;

  return {
    tag: "div",
    text: "",
    class: "ai-hero__proof",
    style: barStyle,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ai-hero__proof-avatars",
        style: "display: flex; align-items: center;",
        attributes: {},
        children: avatarNodes,
      },
      {
        tag: "div",
        text: "",
        class: "ai-hero__proof-meta",
        style: "display: flex; align-items: center; gap: 8px; flex-wrap: wrap;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: "★★★★★",
            class: "ai-hero__proof-stars",
            style: `color: ${t.warning}; font-size: 12px; letter-spacing: 1px;`,
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: proofText,
            class: "ai-hero__proof-text",
            style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text}; font-weight: 500;`,
            attributes: {},
            children: [],
          },
        ],
      },
    ],
  };
}

function buildRichShowcaseCard(
  plan: HeroAiPlan,
  isSplit: boolean,
  isFloatingCard: boolean,
  density: VisualDensity,
  theme: ThemeConfig,
  countUpStats = false,
): HtmlNode {
  const t = theme.css!;
  const cardTemplate = cloneNodes(cardJson).find((n) => n.tag !== "script")!;

  const metricsData =
    plan.metrics.length > 0
      ? plan.metrics.slice(0, 3)
      : [
          { value: "99.9%", label: "Uptime" },
          { value: "2.4x", label: "Growth" },
          { value: "<15m", label: "Setup" },
        ];

  const metricsGrid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-hero__metrics-grid",
    style: `display: grid; grid-template-columns: repeat(${Math.min(metricsData.length, 3)}, minmax(0, 1fr)); gap: 10px; width: 100%; @media (max-width: 639px) { grid-template-columns: 1fr; }`,
    attributes: {},
    children: metricsData.map((metric) => ({
      tag: "div",
      text: "",
      class: "ai-hero__metric",
      style: `padding: ${density === "maximal" ? "14px" : "12px"}; border-radius: calc(${t.radius} * 0.75); border: ${t.borderWidth} solid ${density === "maximal" ? `color-mix(in srgb, ${t.primary} 32%, ${t.border})` : t.border};${density === "maximal" ? ` border-top: 2px solid ${t.primary};` : ""} background: ${density === "maximal" ? `linear-gradient(180deg, color-mix(in srgb, ${t.primary} 8%, ${t.surfaceAlt}), ${t.surfaceAlt})` : t.surfaceAlt}; box-sizing: border-box;`,
      attributes: {},
      children: [
        {
          tag: "div",
          text: metric.value,
          class: "ai-hero__metric-value",
          style: `font-family: ${t.fontDisplay}; font-size: ${density === "maximal" ? `calc(${t.sizeH3} * 1.15)` : t.sizeH3}; line-height: 1.1; font-weight: 800; color: ${t.primary};`,
          attributes:
            countUpStats && /\d/.test(metric.value)
              ? { "data-countup": metric.value }
              : {},
          children: [],
        },
        {
          tag: "p",
          text: metric.label,
          class: "ai-hero__metric-label",
          style: `margin: 4px 0 0; font-family: ${t.fontBody}; font-size: 12px; line-height: 1.3; color: ${t.text};`,
          attributes: {},
          children: [],
        },
      ],
    })),
  };

  if (density === "clean") {
    cardTemplate.tag = "div";
    cardTemplate.class = "ai-hero__metrics-card card";
    cardTemplate.style = `width: 100%; max-width: ${isSplit ? "520px" : "680px"}; padding: 18px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; background: ${isFloatingCard ? t.surfaceAlt : t.surface}; box-shadow: none; box-sizing: border-box;`;
    cardTemplate.children = [metricsGrid];
    return cardTemplate;
  }

  const windowTopBar: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-hero__window-bar",
    style: `display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-bottom: 12px; border-bottom: ${t.borderWidth} solid ${t.border};`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ai-hero__window-dots",
        style: "display: flex; align-items: center; gap: 6px;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: "",
            class: "ai-hero__dot--red ai-hero__dot",
            style:
              "width: 9px; height: 9px; border-radius: 50%; background: #ef4444; opacity: 0.75;",
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: "",
            class: "ai-hero__dot--amber ai-hero__dot",
            style:
              "width: 9px; height: 9px; border-radius: 50%; background: #f59e0b; opacity: 0.75;",
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: "",
            class: "ai-hero__dot--green ai-hero__dot",
            style:
              "width: 9px; height: 9px; border-radius: 50%; background: #22c55e; opacity: 0.75;",
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: plan.mockupTitle || "Workspace Preview",
            class: "ai-hero__window-title",
            style: `margin-left: 6px; font-family: ${t.fontMono}; font-size: 12px; font-weight: 600; color: ${t.title};`,
            attributes: {},
            children: [],
          },
        ],
      },
      {
        tag: "span",
        text: `● ${plan.mockupStatus || "Live"}`,
        class: "ai-hero__window-status",
        style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: color-mix(in srgb, ${t.success} 14%, transparent); color: ${t.success}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
        attributes: {},
        children: [],
      },
    ],
  };

  const rows =
    plan.mockupRows && plan.mockupRows.length > 0
      ? plan.mockupRows.slice(0, 3)
      : [
          { label: "Active Pipeline", value: "38.4%", delta: "+14%" },
          { label: "Avg Response", value: "42 ms", delta: "-28%" },
        ];

  const rowsBlock: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-hero__mockup-rows",
    style: "display: flex; flex-direction: column; gap: 8px; width: 100%;",
    attributes: {},
    children: rows.map((r) => ({
      tag: "div",
      text: "",
      class: "ai-hero__mockup-row",
      style: `display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: calc(${t.radius} * 0.65); background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border};`,
      attributes: {},
      children: [
        {
          tag: "span",
          text: r.label,
          class: "ai-hero__mockup-label",
          style: `font-family: ${t.fontBody}; font-size: 13px; color: ${t.text}; font-weight: 500;`,
          attributes: {},
          children: [],
        },
        {
          tag: "div",
          text: "",
          class: "ai-hero__mockup-val-wrap",
          style: "display: flex; align-items: center; gap: 8px;",
          attributes: {},
          children: [
            {
              tag: "span",
              text: r.value,
              class: "ai-hero__mockup-value",
              style: `font-family: ${t.fontDisplay}; font-size: 14px; font-weight: 700; color: ${t.title};`,
              attributes: {},
              children: [],
            },
            ...(r.delta
              ? [
                  {
                    tag: "span",
                    text: r.delta,
                    class: "ai-hero__mockup-delta",
                    style: `padding: 2px 7px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
                    attributes: {},
                    children: [],
                  },
                ]
              : []),
          ],
        },
      ],
    })),
  };

  const screenshotBlock: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-hero__screenshot-wrap",
    style: `position: relative; width: 100%; height: ${density === "maximal" ? "260px" : "170px"}; border-radius: calc(${t.radius} * 0.75); overflow: hidden; border: ${t.borderWidth} solid ${density === "maximal" ? `color-mix(in srgb, ${t.primary} 38%, ${t.border})` : t.border}; background: ${t.surfaceAlt};`,
    attributes: {},
    children: [
      {
        tag: "img",
        text: "",
        class: "ai-hero__screenshot",
        style: "width: 100%; height: 100%; object-fit: cover; display: block;",
        attributes: {
          src: DEMO_SCREENSHOTS[0],
          alt: plan.backgroundImageAlt || "Product interface preview",
        },
        children: [],
      },
      ...(density === "maximal"
        ? [
            {
              tag: "span",
              text: "● Live Preview",
              class: "ai-hero__screenshot-badge",
              style: `position: absolute; top: 10px; right: 10px; padding: 4px 10px; border-radius: ${t.radiusBtn}; background: color-mix(in srgb, ${t.bg} 82%, transparent); border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 45%, ${t.border}); color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; backdrop-filter: blur(8px);`,
              attributes: {},
              children: [],
            },
          ]
        : []),
    ],
  };

  cardTemplate.tag = "div";
  cardTemplate.class = "ai-hero__metrics-card card";
  const cardBorder =
    density === "maximal"
      ? `color-mix(in srgb, ${t.primary} 48%, ${t.border})`
      : `color-mix(in srgb, ${t.primary} 24%, ${t.border})`;
  const cardShadow =
    density === "maximal"
      ? `0 10px 24px -8px color-mix(in srgb, ${t.primary} 20%, rgba(0,0,0,0.22)), ${t.shadow}`
      : t.shadow;
  const cardPad = density === "maximal" ? "24px" : "20px";
  const cardGap = density === "maximal" ? "18px" : "14px";
  cardTemplate.style = `width: 100%; max-width: ${isSplit ? (density === "maximal" ? "600px" : "560px") : density === "maximal" ? "940px" : "860px"}; padding: ${cardPad}; border: ${t.borderWidth} solid ${cardBorder}; border-radius: ${t.radius}; background: ${isFloatingCard ? t.surfaceAlt : t.surface}; box-shadow: ${cardShadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: ${cardGap}; box-sizing: border-box;`;
  cardTemplate.children = [
    windowTopBar,
    screenshotBlock,
    rowsBlock,
    metricsGrid,
  ];

  return cardTemplate;
}

export function buildHeroFromTemplates({
  plan,
  theme,
  layoutVariant,
  rootCssVars,
  showSlider = false,
  anchorId = "hero",
  surfaceTone = "base",
  density = "rich",
  animPreset = "none",
  parallaxSpeed = 0,
  hasBgImage,
  bgOverlayOpacity,
  countUpStats = false,
}: {
  plan: HeroAiPlan;
  theme: ThemeConfig;
  layoutVariant: SectionLayoutVariant;
  rootCssVars: string;
  showSlider?: boolean;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
  countUpStats?: boolean;
}): HtmlNode[] {
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, "site");
  const t = dualTheme.css!;

  const root = cloneNodes(heroJson)[0];
  const containerTemplate = cloneNodes(containerJson)[0];
  const imageTemplate = cloneNodes(imgJson)[0];
  const bunnerSliderNodes = cloneNodes(bunnerSliderJson);

  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";
  const isSplit =
    layoutVariant === "split-left" || layoutVariant === "split-right";
  const isFloatingCard = layoutVariant === "floating-card";
  const isCentered = !isSplit;
  const showHeroBg =
    typeof hasBgImage === "boolean" ? hasBgImage : density !== "clean";

  const surfaceBg =
    surfaceTone === "alt"
      ? t.surfaceAlt
      : surfaceTone === "accent"
        ? `linear-gradient(135deg, color-mix(in srgb, ${t.primary} 12%, ${t.surface}), ${t.bg})`
        : t.bg;

  const heroMinHeight =
    density === "maximal" ? "660px" : density === "clean" ? "460px" : "560px";
  const heroPadY =
    density === "maximal"
      ? isFloatingCard
        ? "92px 20px"
        : "118px 20px"
      : density === "clean"
        ? isFloatingCard
          ? "52px 20px"
          : "64px 20px"
        : isFloatingCard
          ? "72px 20px"
          : "92px 20px";

  root.class = `ai-hero hero ${t.themeClass}`.trim();
  root.attributes = anchorId ? { id: anchorId } : {};
  root.style = `${rootPrefix}${t.rootVarsDecl} width: 100%; min-height: ${heroMinHeight}; padding: ${heroPadY}; box-sizing: border-box; display: flex; align-items: center; background: ${surfaceBg}; color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden; border-bottom: ${t.borderWidth} solid ${density === "maximal" ? `color-mix(in srgb, ${t.primary} 32%, ${t.border})` : t.border};`;

  const backgroundImage = findNodeByClass(root.children || [], "hero__bg");
  if (backgroundImage) {
    backgroundImage.attributes = {
      ...imageTemplate.attributes,
      src: DEMO_POSTERS[0],
      alt: plan.backgroundImageAlt || "Hero visual",
      ...(showHeroBg && parallaxSpeed !== 0
        ? { "data-parallax": String(parallaxSpeed) }
        : {}),
    };
    backgroundImage.class = "ai-hero__visual hero__bg";
    backgroundImage.style = !showHeroBg
      ? "display: none;"
      : `height: ${parallaxSpeed !== 0 ? "124%" : "100%"}; width: 100%; object-fit: cover; object-position: center; position: absolute; top: ${parallaxSpeed !== 0 ? "-12%" : "0"}; left: 0; margin: 0 !important; padding: 0 !important; display: block; opacity: ${density === "maximal" ? "0.36" : "0.24"}; will-change: transform;${density === "maximal" ? " filter: saturate(1.15);" : ""}`;
  }

  const overlay = findNodeByClass(root.children || [], "is");
  if (overlay) {
    const topPct =
      typeof bgOverlayOpacity === "number"
        ? Math.max(45, Math.min(96, Math.round(bgOverlayOpacity * 100)))
        : 86;
    const botPct = Math.max(40, topPct - 14);
    overlay.style = `position: absolute; inset: 0; z-index: 1; background: linear-gradient(120deg, color-mix(in srgb, ${t.bg} ${topPct}%, transparent), color-mix(in srgb, ${t.surfaceAlt} ${botPct}%, transparent)); pointer-events: none;`;
  }

  const container =
    findNodeByClass(root.children || [], "container") || containerTemplate;
  container.class = "container";
  container.style = containerTemplate.style || container.style;

  const containerLayoutCss = isSplit
    ? "display: grid; grid-template-columns: minmax(280px, 1fr) minmax(340px, 1.15fr); gap: 48px; align-items: center;"
    : "display: flex; flex-direction: column; align-items: center; gap: 36px;";

  const floatingCardCss = isFloatingCard
    ? ` padding: ${density === "maximal" ? "64px 48px" : density === "clean" ? "36px 28px" : "52px 40px"}; background: ${t.surface}; border: ${t.borderWidth} solid ${density === "maximal" ? `color-mix(in srgb, ${t.primary} 46%, ${t.border})` : density === "clean" ? t.border : `color-mix(in srgb, ${t.primary} 24%, ${t.border})`}; border-radius: ${t.radius}; box-shadow: ${density === "maximal" ? `0 10px 24px -8px color-mix(in srgb, ${t.primary} 18%, rgba(0,0,0,0.18)), ${t.shadow}` : density === "clean" ? "none" : t.shadow}; ${t.backdropCss} box-sizing: border-box;`
    : "";

  const content = findNodeByClass(
    container.children || [],
    "hero__content",
  ) || {
    tag: "div",
    text: "",
    class: "hero__content",
    style: "",
    attributes: {},
    children: [],
  };
  content.class = "ai-hero__content hero__content";
  content.style = `${isCentered ? "text-align: center; align-items: center;" : "text-align: left; align-items: flex-start;"} max-width: 660px; display: flex; flex-direction: column; gap: 18px;`;

  const titleTemplate = cloneNodes(h1Json)[0];
  titleTemplate.class = "ai-hero__title hero__title";
  titleTemplate.text = plan.title;
  titleTemplate.style = `margin: 0; max-width: 760px; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: ${t.lhHeading}; font-weight: 800; color: ${t.title}; overflow-wrap: break-word; @media (max-width: 767px) { font-size: ${t.sizeH1}; } @media (max-width: 479px) { font-size: min(${t.sizeH1}, 1.85rem); }`;

  const subtitleTemplate = cloneNodes(pJson)[0];
  subtitleTemplate.class = "ai-hero__subtitle hero__subtitle";
  subtitleTemplate.text = plan.subtitle;
  subtitleTemplate.style = `margin: 0; max-width: 600px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`;

  const badgeTemplate = cloneNodes(pJson)[0];
  badgeTemplate.tag = "span";
  badgeTemplate.class = "ai-hero__badge";
  badgeTemplate.text = `✦ ${plan.badge}`;
  badgeTemplate.style = `align-self: ${isCentered ? "center" : "flex-start"}; display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 32%, ${t.border}); border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700;`;

  const actions = findNodeByClass(content.children || [], "hero__actions") || {
    tag: "div",
    text: "",
    class: "hero__actions",
    style: "",
    attributes: {},
    children: [],
  };
  actions.class = "ai-hero__actions hero__actions";
  actions.style = `display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; justify-content: ${isCentered ? "center" : "flex-start"};`;

  const heroScripts: HtmlNode[] = [];
  const addedScriptSigs = new Set<string>();
  const pushHeroScripts = (list: HtmlNode[]) => {
    for (const scr of list) {
      const sig = (scr.text || "").slice(0, 80);
      if (sig && !addedScriptSigs.has(sig)) {
        addedScriptSigs.add(sig);
        heroScripts.push(scr);
      }
    }
  };

  const primaryStyle = `display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 12px 24px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; cursor: pointer; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: ${t.primaryHover}; transform: translateY(-1px); }`;
  const primaryHref = plan.primaryButtonHref || "#contact";
  let primaryNode: HtmlNode;
  if (shouldUseActionModal(plan.primaryButtonLabel, primaryHref)) {
    const modalRes = makeModalTriggerBlock({
      label: plan.primaryButtonLabel,
      modalTitle: plan.title,
      modalText: plan.subtitle,
      submitLabel: plan.primaryButtonLabel,
      className: "ai-hero__btn-primary hero__btn--primary hero__btn",
      variant: "primary",
      buttonStyle: primaryStyle,
      theme: dualTheme,
    });
    primaryNode = modalRes.node;
    pushHeroScripts(modalRes.scripts);
  } else {
    const primary = cloneNodes(buttonJson)[0];
    primary.tag = "a";
    primary.class = "ai-hero__btn-primary hero__btn--primary hero__btn";
    primary.text = plan.primaryButtonLabel;
    primary.attributes = { href: primaryHref };
    primary.style = primaryStyle;
    primaryNode = primary;
  }

  const secondaryStyle = `display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 12px 24px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.surface}; color: ${t.title}; font-family: ${t.fontBody}; ${t.backdropCss} text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; cursor: pointer; transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; &:hover { background: ${t.surfaceAlt}; border-color: ${t.primary}; transform: translateY(-1px); }`;
  const secondaryHref = plan.secondaryButtonHref || "#features";
  let secondaryNode: HtmlNode;
  if (shouldUseActionModal(plan.secondaryButtonLabel, secondaryHref)) {
    const modalRes = makeModalTriggerBlock({
      label: plan.secondaryButtonLabel,
      modalTitle: plan.title,
      modalText: plan.subtitle,
      submitLabel: plan.secondaryButtonLabel,
      className: "ai-hero__btn-secondary hero__btn--secondary hero__btn",
      variant: "secondary",
      buttonStyle: secondaryStyle,
      theme: dualTheme,
    });
    secondaryNode = modalRes.node;
    pushHeroScripts(modalRes.scripts);
  } else {
    const secondary = cloneNodes(buttonJson)[0];
    secondary.tag = "a";
    secondary.class = "ai-hero__btn-secondary hero__btn--secondary hero__btn";
    secondary.text = plan.secondaryButtonLabel;
    secondary.attributes = { href: secondaryHref };
    secondary.style = secondaryStyle;
    secondaryNode = secondary;
  }
  actions.children = [primaryNode, secondaryNode];

  const contentChildren: HtmlNode[] = [
    badgeTemplate,
    titleTemplate,
    subtitleTemplate,
    actions,
  ];
  if (density !== "clean") {
    contentChildren.push(
      buildSocialProofBar(
        plan.proofText || "Trusted by 2,400+ teams · 4.9/5 rating",
        isCentered,
        dualTheme,
        density,
      ),
    );
  }
  content.children = contentChildren;

  const rightVisual = buildRichShowcaseCard(
    plan,
    isSplit,
    isFloatingCard,
    density,
    dualTheme,
    countUpStats,
  );

  if (animPreset && animPreset !== "none") {
    if (animPreset === "stagger-children") {
      content.attributes = {
        ...(content.attributes || {}),
        "data-anim-stagger": "75",
      };
      rightVisual.attributes = {
        ...(rightVisual.attributes || {}),
        "data-anim": "zoom-in",
      };
    } else {
      content.attributes = {
        ...(content.attributes || {}),
        "data-anim": animPreset,
      };
      rightVisual.attributes = {
        ...(rightVisual.attributes || {}),
        "data-anim": isSplit
          ? layoutVariant === "split-right"
            ? "slide-left"
            : "slide-right"
          : "fade-up",
      };
    }
  }

  if (showSlider) {
    const sliderRoot =
      bunnerSliderNodes.find((node) => node.tag === "section") ||
      bunnerSliderNodes[0];
    const sliderScripts = bunnerSliderNodes.filter(
      (node) => node.tag === "script",
    );

    sliderRoot.class = `ai-hero__slider bunner-slider ${t.themeClass}`.trim();
    sliderRoot.attributes = anchorId ? { id: anchorId } : {};
    sliderRoot.style = `${rootPrefix}${t.rootVarsDecl} width: 100%; max-width: none; min-height: 920px; height: auto; padding: 0; box-sizing: border-box; background: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden;`;

    const sliderContainer =
      findNodeByClass(sliderRoot.children || [], "bunner-slider__track") ||
      findNodeByClass(sliderRoot.children || [], "container");

    if (sliderContainer) {
      const swiper =
        findNodeByClass(
          sliderContainer.children || [],
          "bunner-slider__swiper",
        ) ||
        findNodeByClass(sliderContainer.children || [], "bunner-swiper") ||
        findNodeByClass(sliderRoot.children || [], "bunner-slider__swiper") ||
        findNodeByClass(sliderRoot.children || [], "bunner-swiper");
      const assets = (sliderRoot.children || []).filter(
        (child) => child.tag === "link",
      );
      sliderRoot.children = [...assets, ...(sliderContainer.children || [])];

      if (swiper) {
        swiper.class = "ai-hero__swiper bunner-slider__swiper swiper";
        swiper.style =
          "width: 100%; height: auto; min-height: 920px; padding: 0; overflow: hidden; position: relative;";
        if (animPreset && animPreset !== "none") {
          swiper.attributes = {
            ...(swiper.attributes || {}),
            "data-anim":
              animPreset === "stagger-children" ? "fade-up" : animPreset,
          };
        }

        const wrapper = findNodeByClass(
          swiper.children || [],
          "swiper-wrapper",
        );
        if (wrapper) {
          const templateSlides = (wrapper.children || []).filter((slide) =>
            (slide.class || "").split(/\s+/).includes("swiper-slide"),
          );
          const slides =
            plan.slides && plan.slides.length > 0
              ? plan.slides.slice(0, 3)
              : [
                  {
                    title: plan.title,
                    subtitle: plan.subtitle,
                    buttonLabel: plan.primaryButtonLabel,
                  },
                  {
                    title: plan.secondaryButtonLabel || "Discover More",
                    subtitle: plan.subtitle,
                    buttonLabel: plan.primaryButtonLabel,
                  },
                  {
                    title: plan.badge || "Scale Confidently",
                    subtitle: plan.subtitle,
                    buttonLabel: plan.secondaryButtonLabel || "Learn More",
                  },
                ];

          wrapper.children = slides.map((slidePlan, index) => {
            const templateSlide =
              templateSlides.length > 0
                ? templateSlides[index % templateSlides.length]
                : undefined;
            const slide = templateSlide
              ? (JSON.parse(JSON.stringify(templateSlide)) as HtmlNode)
              : {
                  tag: "div",
                  text: "",
                  class: "bunner-slider__slide swiper-slide",
                  style: "",
                  attributes: {},
                  children: [],
                };

            const templateImage = findNodeByTag(
              templateSlide?.children || [],
              "img",
            );
            const slideImage = templateImage
              ? (JSON.parse(JSON.stringify(templateImage)) as HtmlNode)
              : cloneNodes(imgJson)[0];
            slideImage.class = "ai-hero__slider-image";
            slideImage.attributes = {
              ...(slideImage.attributes || {}),
              src: DEMO_POSTERS[index % DEMO_POSTERS.length],
              alt: `${slidePlan.title} background`,
              ...(showHeroBg && parallaxSpeed !== 0
                ? { "data-parallax": String(parallaxSpeed) }
                : {}),
            };
            slideImage.style =
              parallaxSpeed !== 0
                ? "position: absolute; left: 0; top: -12%; width: 100%; height: 124%; margin: 0; object-fit: cover; object-position: center; will-change: transform;"
                : "position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; object-fit: cover; object-position: center;";

            const isSlideRight = layoutVariant === "split-right";
            const scrimCss =
              isCentered || isFloatingCard
                ? `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${t.surfaceAlt} 88%, transparent) 0%, color-mix(in srgb, ${t.surfaceAlt} 68%, transparent) 100%)`
                : isSlideRight
                  ? `linear-gradient(270deg, color-mix(in srgb, ${t.surfaceAlt} 92%, transparent) 0%, color-mix(in srgb, ${t.surfaceAlt} 72%, transparent) 44%, transparent 100%)`
                  : `linear-gradient(90deg, color-mix(in srgb, ${t.surfaceAlt} 92%, transparent) 0%, color-mix(in srgb, ${t.surfaceAlt} 72%, transparent) 44%, transparent 100%)`;

            const media: HtmlNode = {
              tag: "div",
              text: "",
              class: "is bunner-slider__media ai-hero__slider-media",
              style: `position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; overflow: hidden; &::after { content: ''; position: absolute; inset: 0; background: ${scrimCss}; }`,
              attributes: {},
              children: [slideImage],
            };

            const slideTitle = cloneNodes(h1Json)[0];
            slideTitle.class = "ai-hero__slider-title";
            slideTitle.text = slidePlan.title;
            slideTitle.children = [];
            slideTitle.style = `margin: 0; max-width: 620px; color: ${t.title}; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: ${t.lhHeading}; font-weight: 800; overflow-wrap: break-word; @media (max-width: 767px) { font-size: ${t.sizeH1}; } @media (max-width: 479px) { font-size: min(${t.sizeH1}, 1.85rem); }`;

            const slideSubtitle = cloneNodes(pJson)[0];
            slideSubtitle.class = "ai-hero__slider-subtitle";
            slideSubtitle.text = slidePlan.subtitle;
            slideSubtitle.children = [];
            slideSubtitle.style = `margin: 0; max-width: 560px; color: ${t.text}; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody};`;

            const slidePrimaryStyle = `display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 13px 22px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; box-shadow: ${t.shadow}; text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; cursor: pointer; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: ${t.primaryHover}; }`;
            const slidePrimaryHref = plan.primaryButtonHref || "#contact";
            let slidePrimaryNode: HtmlNode;
            if (shouldUseActionModal(slidePlan.buttonLabel, slidePrimaryHref)) {
              const modalRes = makeModalTriggerBlock({
                label: slidePlan.buttonLabel,
                modalTitle: slidePlan.title,
                modalText: slidePlan.subtitle,
                submitLabel: slidePlan.buttonLabel,
                className:
                  "ai-hero__slider-button-primary ai-hero__slider-button btn",
                variant: "primary",
                buttonStyle: slidePrimaryStyle,
                theme: dualTheme,
              });
              slidePrimaryNode = modalRes.node;
              pushHeroScripts(modalRes.scripts);
            } else {
              const slidePrimaryBtn = cloneNodes(buttonJson)[0];
              slidePrimaryBtn.tag = "a";
              slidePrimaryBtn.text = slidePlan.buttonLabel;
              slidePrimaryBtn.class =
                "ai-hero__slider-button-primary ai-hero__slider-button btn";
              slidePrimaryBtn.attributes = { href: slidePrimaryHref };
              slidePrimaryBtn.children = [];
              slidePrimaryBtn.style = slidePrimaryStyle;
              slidePrimaryNode = slidePrimaryBtn;
            }

            const slideSecondaryStyle = `display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 13px 22px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: color-mix(in srgb, ${t.surface} 82%, transparent); color: ${t.title}; font-family: ${t.fontBody}; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; cursor: pointer; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: ${t.accentSubtle}; border-color: ${t.primary}; }`;
            const slideSecondaryHref = plan.secondaryButtonHref || "#features";
            let slideSecondaryNode: HtmlNode;
            if (
              shouldUseActionModal(
                plan.secondaryButtonLabel,
                slideSecondaryHref,
              )
            ) {
              const modalRes = makeModalTriggerBlock({
                label: plan.secondaryButtonLabel,
                modalTitle: slidePlan.title,
                modalText: slidePlan.subtitle,
                submitLabel: plan.secondaryButtonLabel,
                className:
                  "ai-hero__slider-button-secondary ai-hero__slider-button btn",
                variant: "secondary",
                buttonStyle: slideSecondaryStyle,
                theme: dualTheme,
              });
              slideSecondaryNode = modalRes.node;
              pushHeroScripts(modalRes.scripts);
            } else {
              const slideSecondaryBtn = cloneNodes(buttonJson)[0];
              slideSecondaryBtn.tag = "a";
              slideSecondaryBtn.text = plan.secondaryButtonLabel;
              slideSecondaryBtn.class =
                "ai-hero__slider-button-secondary ai-hero__slider-button btn";
              slideSecondaryBtn.attributes = { href: slideSecondaryHref };
              slideSecondaryBtn.children = [];
              slideSecondaryBtn.style = slideSecondaryStyle;
              slideSecondaryNode = slideSecondaryBtn;
            }

            const bodyAlignCss = isCentered
              ? "max-width: 720px; margin: 0 auto; padding: 0; align-items: center; text-align: center;"
              : isSlideRight
                ? "max-width: 620px; margin: 0; padding: 0; align-items: flex-end; text-align: right;"
                : "max-width: 620px; margin: 0; padding: 0; align-items: flex-start; text-align: left;";
            const actionsJustify = isCentered
              ? "justify-content: center;"
              : isSlideRight
                ? "justify-content: flex-end;"
                : "justify-content: flex-start;";

            const body: HtmlNode = {
              tag: "div",
              text: "",
              class: "ai-hero__slider-body slide__body",
              style: `position: relative; z-index: 3; width: 100%; ${bodyAlignCss} display: flex; flex-direction: column; gap: 18px; box-sizing: border-box;`,
              attributes: {},
              children: [
                slideTitle,
                slideSubtitle,
                {
                  tag: "div",
                  text: "",
                  class: "ai-hero__slider-actions",
                  style: `display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; ${actionsJustify}`,
                  attributes: {},
                  children: [slidePrimaryNode, slideSecondaryNode],
                },
              ],
            };

            const slideVisual = buildRichShowcaseCard(
              { ...plan, title: slidePlan.title },
              !isCentered,
              isFloatingCard,
              density,
              dualTheme,
              countUpStats && index === 0,
            );
            slideVisual.style = mergeInlineStyleWithNested(
              slideVisual.style,
              `width: 100%; max-width: ${isCentered ? "680px" : "500px"}; margin: ${isCentered ? "0 auto" : "0"};`,
            );

            const showVisualBlock = !(isCentered && density === "clean");
            const gridChildren: HtmlNode[] = isCentered
              ? showVisualBlock
                ? [body, slideVisual]
                : [body]
              : isSlideRight
                ? [slideVisual, body]
                : [body, slideVisual];

            const innerLayoutCss = isCentered
              ? "display: flex; flex-direction: column; align-items: center; gap: 28px;"
              : "display: grid; grid-template-columns: minmax(280px, 1.05fr) minmax(300px, 0.95fr); gap: 40px; align-items: center; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 24px; }";

            const floatingFrameCss = isFloatingCard
              ? ` padding: 36px 32px; border-radius: ${t.radius}; background: color-mix(in srgb, ${t.surface} 88%, transparent); border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 32%, ${t.border}); box-shadow: ${t.shadow}; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); @media (max-width: 767px) { padding: 24px 18px; }`
              : "";

            const slideContainer = cloneNodes(containerJson)[0];
            slideContainer.class = "container";
            slideContainer.children = [
              {
                tag: "div",
                text: "",
                class: "ai-hero__slider-wrap",
                style: `width: 100%; position: relative; z-index: 3; box-sizing: border-box; ${innerLayoutCss}${floatingFrameCss}`,
                attributes: {},
                children: gridChildren,
              },
            ];

            slide.class =
              "ai-hero__slider-slide bunner-slider__slide swiper-slide";
            slide.attributes = { "data-title": slidePlan.title };
            slide.style = `display: flex; align-items: center; justify-content: center; width: 100%; height: auto; min-height: 920px; padding: 56px 20px 68px; background: ${t.bg}; position: relative; overflow: hidden; box-sizing: border-box;`;
            slide.children = showHeroBg
              ? [media, slideContainer]
              : [slideContainer];
            return slide;
          });
        }
      }
    }

    return [
      replaceBannerVarsWithSite(sliderRoot, t),
      ...sliderScripts,
      ...heroScripts,
    ];
  }

  container.children = [
    {
      tag: "div",
      text: "",
      class: "ai-hero__wrap",
      style: `position: relative; z-index: 2; width: 100%; margin: 0 auto; ${containerLayoutCss}${floatingCardCss} @media (max-width: 1023px) { display: flex; flex-direction: column; gap: 32px;${isFloatingCard ? " padding: 32px 20px;" : ""} } @media (max-width: 479px) {${isFloatingCard ? " padding: 24px 14px;" : ""} gap: 24px; }`,
      attributes: {},
      children: isSplit
        ? layoutVariant === "split-right"
          ? [rightVisual, content]
          : [content, rightVisual]
        : [content, rightVisual],
    },
  ];

  if (density !== "clean") {
    root.children = [
      makeSectionGlowNode("ai-hero", dualTheme, density),
      ...(root.children || []),
    ];
  }

  return [root, ...heroScripts];
}
