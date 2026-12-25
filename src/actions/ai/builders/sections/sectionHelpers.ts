import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type { ThemeConfig } from "../../themeTokens";
import type {
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import {
  cloneChevronIcon,
  cloneNodes,
  findAllNodesByClass,
  findNodeByClass,
  findNodeByTag,
  makeIconNode,
  makeUid,
  mergeInlineStyleWithNested,
} from "../../nodeHelpers";

import containerJson from "../../../../../public/json/container.json";
import buttonJson from "../../../../../public/json/buttons/button.json";
import buttonPrimaryJson from "../../../../../public/json/buttons/button-primary.json";
import buttonTealJson from "../../../../../public/json/buttons/button-teal.json";
import buttonGreyJson from "../../../../../public/json/buttons/button-grey.json";
import pJson from "../../../../../public/json/p.json";
import cardJson from "../../../../../public/json/cards/card.json";

export {
  cloneChevronIcon,
  cloneNodes,
  findAllNodesByClass,
  findNodeByClass,
  findNodeByTag,
  makeIconNode,
  makeUid,
  mergeInlineStyleWithNested,
};

export const DEMO_AVATARS = ["/demo/avatar.png", "/demo/avatar-1.png"] as const;

export const DEMO_SCREENSHOTS = [
  "/demo/demo.png",
  "/demo/demo-1.png",
  "/demo/demo-2.png",
  "/demo/demo-3.png",
  "/demo/demo-4.png",
] as const;

export const DEMO_POSTERS = [
  "/demo/poster-1.jpg",
  "/demo/poster-2.jpg",
  "/demo/poster-3.jpg",
  "/demo/poster-4.jpg",
] as const;

export type SectionDisplayMode =
  | "default"
  | "grid"
  | "cards"
  | "kpi-strip"
  | "spotlight"
  | "load-more"
  | "carousel"
  | "slider"
  | "center-slider"
  | "gallery-filter"
  | "gallery-popup"
  | "gallery-slider"
  | "gallery-slider-popup"
  | "double-slider"
  | "accordion"
  | "tab-uno"
  | "tab-hover"
  | "tabs-top"
  | "tabs-side"
  | "video-youtube"
  | "video-plyr"
  | "video-slider"
  | "contact-form"
  | "request-card"
  | "split-contacts"
  | "modal-cta"
  | "logos-grid"
  | "logos-marquee"
  | "feature-matrix"
  | "timeline-vertical"
  | "timeline-horizontal"
  | "story-expand"
  | "story-quote"
  | "countdown-strip"
  | "countdown-card"
  | "calculator-estimator"
  | "calculator-ads";

export interface SectionItemPlan {
  title: string;
  description: string;
  badge?: string;
  tag?: string;
  highlightStat?: string;
  price?: string;
  ctaLabel?: string;
  ctaHref?: string;
  author?: string;
  role?: string;
  company?: string;
  metricValue?: string;
  metricLabel?: string;
  category?: string;
  featured?: boolean;
  svgPaths?: string[];
  bullets?: string[];
  secondaryBullets?: string[];
  date?: string;
  readTime?: string;
  status?: string;
  minVal?: number;
  maxVal?: number;
  stepVal?: number;
  defaultVal?: number;
  unit?: string;
  multiplier?: number;
  matrixValues?: string[];
}

export interface SectionAiPlan {
  summary: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryButtonLabel: string;
  primaryButtonHref: string;
  secondaryButtonLabel: string;
  secondaryButtonHref: string;
  items: SectionItemPlan[];
  proofBullets?: string[];
  comparisonLeftTitle?: string;
  comparisonRightTitle?: string;
  formNameLabel?: string;
  formEmailLabel?: string;
  formPhoneLabel?: string;
  formMessageLabel?: string;
  formConsentText?: string;
  formSubmitLabel?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactAddress?: string;
  contactHours?: string;
  deadlineDays?: number;
  countdownLabel?: string;
  quoteAuthor?: string;
  quoteRole?: string;
  expandedText?: string;
  calculatorResultLabel?: string;
  calculatorCurrency?: string;
  calculatorBaseCost?: number;
  leadMagnetFileLabel?: string;
}

export function makeHeadingNode(
  tag: "h2" | "h3",
  text: string,
  className: string,
  style: string,
): HtmlNode {
  return { tag, text, class: className, style, attributes: {}, children: [] };
}

export function makeParagraphNode(
  text: string,
  className: string,
  style: string,
): HtmlNode {
  const node = cloneNodes(pJson)[0];
  node.text = text;
  node.class = className;
  node.style = style;
  node.attributes = {};
  node.children = [];
  return node;
}

export function makeButtonLinkNode(
  label: string,
  href: string,
  className: string,
  variant: "primary" | "secondary" | "teal" | "grey" | "animated",
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  if (variant === "animated") {
    const btn = cloneNodes(buttonPrimaryJson)[0];
    btn.tag = "a";
    btn.text = label;
    btn.class = `${className} ${btn.class || "btn-primary"}`.trim();
    btn.attributes = { href: href || "#contact" };
    btn.style = `${btn.style || ""} text-decoration: none;`;
    return btn;
  }
  if (variant === "teal") {
    const btn = cloneNodes(buttonTealJson)[0];
    btn.tag = "a";
    btn.text = label;
    btn.class = `${className} ${btn.class || "btn-teal"}`.trim();
    btn.attributes = { href: href || "#contact" };
    btn.style = `${btn.style || ""} text-decoration: none;`;
    return btn;
  }
  if (variant === "grey") {
    const btn = cloneNodes(buttonGreyJson)[0];
    btn.tag = "a";
    btn.text = label;
    btn.class = `${className} ${btn.class || "button-grey"}`.trim();
    btn.attributes = { href: href || "#contact" };
    btn.style = `${btn.style || ""} text-decoration: none; width: auto; padding: 0 22px;`;
    return btn;
  }

  const btn = cloneNodes(buttonJson)[0];
  btn.tag = "a";
  btn.text = label;
  btn.class = `${className} ${btn.class || "btn"}`.trim();
  btn.attributes = { href: href || "#contact" };
  btn.children = [];
  btn.style =
    variant === "primary"
      ? `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; text-decoration: none; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: var(--btn-hover); transform: translateY(-1px); }`
      : `--btn-bg: ${t.surface}; --btn-hover: ${t.surfaceAlt}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; text-decoration: none; ${t.backdropCss} transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; &:hover { background: var(--btn-hover); border-color: ${t.primary}; transform: translateY(-1px); }`;
  return btn;
}

export function makeCardNode(className: string, style: string): HtmlNode {
  const card = cloneNodes(cardJson).find((n) => n.tag !== "script")!;
  card.tag = "div";
  card.class = `${className} card`.trim();
  card.style = style;
  card.attributes = {};
  card.children = [];
  return card;
}

export function getSectionSurfaceCss(
  surfaceTone: SectionSurfaceTone = "base",
  density: VisualDensity = "rich",
  theme: ThemeConfig,
): string {
  const t = theme.css!;
  const padY =
    density === "maximal" ? "96px" : density === "rich" ? "84px" : "68px";

  if (surfaceTone === "alt") {
    return `background: ${t.surfaceAlt}; border-top: ${t.borderWidth} solid ${t.border}; border-bottom: ${t.borderWidth} solid ${t.border}; padding: ${padY} 20px;`;
  }
  if (surfaceTone === "accent") {
    return `background: linear-gradient(135deg, color-mix(in srgb, ${t.primary} 12%, ${t.surface}) 0%, color-mix(in srgb, ${t.accent} 10%, ${t.bg}) 100%); border-top: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 28%, ${t.border}); border-bottom: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 28%, ${t.border}); padding: ${padY} 20px;`;
  }
  if (surfaceTone === "contrast") {
    return `background: linear-gradient(180deg, ${t.surfaceAlt} 0%, ${t.bg} 100%); border-top: ${t.borderWidth} solid ${t.border}; padding: ${padY} 20px;`;
  }
  return `background: ${t.bg}; padding: ${padY} 20px;`;
}

export function makeSectionGlowNode(
  sectionClass: string,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  return {
    tag: "div",
    text: "",
    class: `${sectionClass}__glow is`,
    style: `position: absolute; inset: 0; pointer-events: none; z-index: 0; background: radial-gradient(620px circle at 85% 15%, color-mix(in srgb, ${t.primary} 11%, transparent), transparent 70%), radial-gradient(520px circle at 10% 85%, color-mix(in srgb, ${t.accent} 8%, transparent), transparent 70%);`,
    attributes: { "aria-hidden": "true" },
    children: [],
  };
}

export function buildIntroNodes(
  plan: SectionAiPlan,
  sectionClass: string,
  theme: ThemeConfig,
  alignLeft: boolean,
): HtmlNode[] {
  const t = theme.css!;
  const nodes: HtmlNode[] = [];

  if (plan.eyebrow) {
    nodes.push({
      tag: "span",
      text: plan.eyebrow,
      class: `${sectionClass}__badge`,
      style: `align-self: ${alignLeft ? "flex-start" : "center"}; display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 30%, ${t.border}); background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; letter-spacing: 0.02em;`,
      attributes: {},
      children: [],
    });
  }

  nodes.push(
    makeHeadingNode(
      "h2",
      plan.title,
      `${sectionClass}__title`,
      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: ${t.lhHeading}; font-weight: 800; color: ${t.title};`,
    ),
  );

  if (plan.subtitle) {
    nodes.push(
      makeParagraphNode(
        plan.subtitle,
        `${sectionClass}__subtitle`,
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
      ),
    );
  }

  return nodes;
}

export function wrapInSectionLayout(params: {
  introNodes: HtmlNode[];
  contentNode: HtmlNode;
  sectionClass: string;
  layoutVariant: SectionLayoutVariant;
  theme: ThemeConfig;
  rootCssVars?: string;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
}): HtmlNode {
  const {
    introNodes,
    contentNode,
    sectionClass,
    layoutVariant,
    theme,
    rootCssVars,
    anchorId,
    surfaceTone = "base",
    density = "rich",
  } = params;
  const t = theme.css!;
  const effectiveLayout: Exclude<SectionLayoutVariant, "auto"> =
    layoutVariant === "auto" ? "centered" : layoutVariant;

  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";
  const surfaceCss = getSectionSurfaceCss(surfaceTone, density, theme);
  const rootStyle = `${rootPrefix}${t.rootVarsDecl} width: 100%; ${surfaceCss} color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden; box-sizing: border-box;`;

  const buildContainer = (style: string, children: HtmlNode[]): HtmlNode => {
    const container = cloneNodes(containerJson)[0];
    container.class = `${sectionClass}__container container`;
    container.style = `position: relative; z-index: 1; ${style}`;
    container.children = children;
    return container;
  };

  let innerNode: HtmlNode;

  if (effectiveLayout === "split-left" || effectiveLayout === "split-right") {
    const introBlock: HtmlNode = {
      tag: "div",
      text: "",
      class: `${sectionClass}__intro`,
      style:
        "display: flex; flex-direction: column; align-items: flex-start; gap: 16px; min-width: 0;",
      attributes: {},
      children: introNodes,
    };

    innerNode = buildContainer(
      "max-width: 1160px; margin: 0 auto; display: grid; grid-template-columns: minmax(280px, 1fr) minmax(300px, 1.2fr); gap: 44px; align-items: center; @media (max-width: 860px) { grid-template-columns: 1fr; gap: 28px; }",
      effectiveLayout === "split-left"
        ? [introBlock, contentNode]
        : [contentNode, introBlock],
    );
  } else if (effectiveLayout === "sticky-sidebar") {
    innerNode = buildContainer(
      "max-width: 1160px; margin: 0 auto; display: grid; grid-template-columns: minmax(240px, 0.9fr) minmax(320px, 1.6fr); gap: 44px; align-items: start; @media (max-width: 860px) { grid-template-columns: 1fr; gap: 28px; }",
      [
        {
          tag: "div",
          text: "",
          class: `${sectionClass}__sticky`,
          style:
            "position: sticky; top: 28px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px; min-width: 0; @media (max-width: 860px) { position: static; }",
          attributes: {},
          children: introNodes,
        },
        contentNode,
      ],
    );
  } else if (effectiveLayout === "floating-card") {
    const frameBg =
      surfaceTone === "accent"
        ? `linear-gradient(135deg, ${t.surface} 0%, color-mix(in srgb, ${t.primary} 8%, ${t.surface}) 100%)`
        : t.surface;
    const frameCard = makeCardNode(
      `${sectionClass}__frame`,
      `position: relative; z-index: 1; max-width: 1140px; margin: 0 auto; padding: 52px 44px; background: ${frameBg}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 24%, ${t.border}); border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 32px; box-sizing: border-box; @media (max-width: 768px) { padding: 32px 20px; }`,
    );
    frameCard.children = [
      {
        tag: "div",
        text: "",
        class: `${sectionClass}__header`,
        style:
          "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 700px; margin: 0 auto;",
        attributes: {},
        children: introNodes,
      },
      contentNode,
    ];
    innerNode = frameCard;
  } else {
    innerNode = buildContainer(
      "max-width: 1160px; margin: 0 auto; display: flex; flex-direction: column; gap: 40px;",
      [
        {
          tag: "div",
          text: "",
          class: `${sectionClass}__header`,
          style:
            "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 700px; margin: 0 auto;",
          attributes: {},
          children: introNodes,
        },
        contentNode,
      ],
    );
  }

  const children: HtmlNode[] =
    density !== "clean"
      ? [makeSectionGlowNode(sectionClass, theme), innerNode]
      : [innerNode];

  return {
    tag: "section",
    text: "",
    class: `${sectionClass} ${t.themeClass}`.trim(),
    style: rootStyle,
    attributes: anchorId ? { id: anchorId } : {},
    children,
  };
}

export function normalizeLegacyTemplateVars(
  node: HtmlNode,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  let style = node.style || "";
  style = style
    .replace(/var\(\s*--color-white\s*,\s*#ffffff\s*\)/gi, t.surface)
    .replace(/var\(\s*--color-white\s*\)/gi, t.surface)
    .replace(/var\(\s*--navy-900\s*,\s*#0f172a\s*\)/gi, t.title)
    .replace(/var\(\s*--navy-600\s*\)/gi, t.primary)
    .replace(/var\(\s*--slate-500\s*\)/gi, t.text)
    .replace(/var\(\s*--purple-100\s*,\s*#f3e8ff\s*\)/gi, t.surface)
    .replace(/var\(\s*--accent\s*,\s*#2563eb\s*\)/gi, t.primary)
    .replace(/var\(\s*--accent-hover\s*,\s*#1d4ed8\s*\)/gi, t.primaryHover)
    .replace(/var\(\s*--border-color\s*,\s*[^)]+\)/gi, t.border)
    .replace(
      /--gallery-card-radius:\s*12px;/gi,
      `--gallery-card-radius: ${t.radius};`,
    );

  return {
    ...node,
    style,
    children: Array.isArray(node.children)
      ? node.children.map((ch) => normalizeLegacyTemplateVars(ch, theme))
      : node.children,
  };
}
