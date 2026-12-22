import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "./generateAiSiteAction";
import {
  buildDualLayerThemeProxy,
  type ThemeConfig,
} from "./aiSectionTokenUtils";

import containerJson from "../../public/json/container.json";
import buttonJson from "../../public/json/button.json";
import pJson from "../../public/json/p.json";
import iJson from "../../public/json/i.json";
import cardJson from "../../public/json/sections/card.json";
import tabUnoJson from "../../public/json/sections/tab-uno.json";
import formJson from "../../public/json/forms/form.json";
import inputFieldJson from "../../public/json/inputs/input-field.json";
import fCheckJson from "../../public/json/inputs/f-check.json";

export type TemplateSectionType =
  "features" | "pricing" | "faq" | "testimonials" | "contact" | "cta";

export interface SectionItemPlan {
  title: string;
  description: string;
  badge?: string;
  price?: string;
  ctaLabel?: string;
  ctaHref?: string;
  author?: string;
  role?: string;
  featured?: boolean;
  svgPaths?: string[];
  bullets?: string[];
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
  formNameLabel?: string;
  formEmailLabel?: string;
  formMessageLabel?: string;
  formConsentText?: string;
  formSubmitLabel?: string;
}

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function cloneNodes(raw: unknown): HtmlNode[] {
  return JSON.parse(JSON.stringify(raw)) as HtmlNode[];
}

function findNodeByClass(
  nodes: HtmlNode[],
  className: string,
): HtmlNode | null {
  for (const node of nodes) {
    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    if (classes.includes(className)) return node;
    if (Array.isArray(node.children)) {
      const found = findNodeByClass(node.children, className);
      if (found) return found;
    }
  }
  return null;
}

function makeIconNode(
  pathsD: string[],
  sizePx = 20,
  className = "ai-section__icon svg-wrapper",
): HtmlNode {
  const baseIcon = cloneNodes(iJson)[0];
  const svgNode = baseIcon.children?.[0];
  const safePaths = pathsD.length > 0 ? pathsD : ["M13 10V3L4 14h7v7l9-11h-7Z"];

  baseIcon.class = className;
  baseIcon.style = `display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: ${sizePx}px; height: ${sizePx}px; svg { width: 100%; height: 100%; display: block; }`;
  baseIcon.attributes = {};

  const pathNodes: HtmlNode[] = safePaths.map((d) => ({
    tag: "path",
    text: "",
    class: "",
    style: "",
    attributes: {
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      d,
    },
    children: [],
  }));

  if (svgNode) {
    svgNode.style = "width: 100%; height: 100%; display: block;";
    svgNode.attributes = {
      xmlns: "http://www.w3.org/2000/svg",
      fill: "none",
      viewBox: "0 0 24 24",
      "stroke-width": "1.75",
      stroke: "currentColor",
    };
    svgNode.children = pathNodes;
  } else {
    baseIcon.children = [
      {
        tag: "svg",
        text: "",
        class: "",
        style: "width: 100%; height: 100%; display: block;",
        attributes: {
          xmlns: "http://www.w3.org/2000/svg",
          fill: "none",
          viewBox: "0 0 24 24",
          "stroke-width": "1.75",
          stroke: "currentColor",
        },
        children: pathNodes,
      },
    ];
  }

  return baseIcon;
}

function cloneChevronIcon(sizePx = 16): HtmlNode {
  const tabTpl = cloneNodes(tabUnoJson)[0];
  const iconTpl = findNodeByClass(tabTpl.children || [], "svg-wrapper");
  if (iconTpl) {
    iconTpl.class = "ai-faq__arrow svg-wrapper";
    iconTpl.style = `transition: transform 0.25s ease; display: inline-flex; align-items: center; justify-content: center; width: ${sizePx}px; height: ${sizePx}px; flex-shrink: 0; svg { width: 100%; height: 100%; display: block; }`;
    return iconTpl;
  }
  return makeIconNode(
    ["m19.5 8.25-7.5 7.5-7.5-7.5"],
    sizePx,
    "ai-faq__arrow svg-wrapper",
  );
}

function makeHeadingNode(
  tag: "h2" | "h3",
  text: string,
  className: string,
  style: string,
): HtmlNode {
  return {
    tag,
    text,
    class: className,
    style,
    attributes: {},
    children: [],
  };
}

function makeParagraphNode(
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

function makeButtonLinkNode(
  label: string,
  href: string,
  className: string,
  variant: "primary" | "secondary",
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const btn = cloneNodes(buttonJson)[0];
  btn.tag = "a";
  btn.text = label;
  btn.class = `${className} ${btn.class || "btn"}`.trim();
  btn.attributes = { href: href || "#contact" };
  btn.children = [];
  btn.style =
    variant === "primary"
      ? `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; text-decoration: none; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: var(--btn-hover); }`
      : `--btn-bg: ${t.surface}; --btn-hover: ${t.surfaceAlt}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; text-decoration: none; ${t.backdropCss} transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: ${t.primary}; }`;
  return btn;
}

function buildIntroNodes(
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
      style: `align-self: ${alignLeft ? "flex-start" : "center"}; padding: 5px 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700;`,
      attributes: {},
      children: [],
    });
  }

  nodes.push(
    makeHeadingNode(
      "h2",
      plan.title,
      `${sectionClass}__title`,
      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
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

function wrapInSectionLayout(params: {
  introNodes: HtmlNode[];
  contentNode: HtmlNode;
  sectionClass: string;
  layoutVariant: SectionLayoutVariant;
  theme: ThemeConfig;
  rootCssVars?: string;
}): HtmlNode {
  const {
    introNodes,
    contentNode,
    sectionClass,
    layoutVariant,
    theme,
    rootCssVars,
  } = params;
  const t = theme.css!;
  const effectiveLayout: Exclude<SectionLayoutVariant, "auto"> =
    layoutVariant === "auto" ? "centered" : layoutVariant;

  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";
  const rootStyle = `${rootPrefix}${t.rootVarsDecl} width: 100%; padding: 72px 20px; background: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; box-sizing: border-box;`;

  const buildContainer = (style: string, children: HtmlNode[]): HtmlNode => {
    const container = cloneNodes(containerJson)[0];
    container.class = `container ${sectionClass}__container`;
    container.style = style;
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
        "display: flex; flex-direction: column; align-items: flex-start; gap: 16px;",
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
            "position: sticky; top: 28px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px; @media (max-width: 860px) { position: static; }",
          attributes: {},
          children: introNodes,
        },
        contentNode,
      ],
    );
  } else if (effectiveLayout === "floating-card") {
    const frameCard = cloneNodes(cardJson)[0];
    frameCard.class = `card ${sectionClass}__frame`;
    frameCard.style = `max-width: 1140px; margin: 0 auto; padding: 48px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 36px; box-sizing: border-box; @media (max-width: 768px) { padding: 28px 20px; }`;
    frameCard.children = [
      {
        tag: "div",
        text: "",
        class: `${sectionClass}__header`,
        style:
          "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 680px; margin: 0 auto;",
        attributes: {},
        children: introNodes,
      },
      contentNode,
    ];
    innerNode = frameCard;
  } else {
    innerNode = buildContainer(
      "max-width: 1160px; margin: 0 auto; display: flex; flex-direction: column; gap: 36px;",
      [
        {
          tag: "div",
          text: "",
          class: `${sectionClass}__header`,
          style:
            "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 680px; margin: 0 auto;",
          attributes: {},
          children: introNodes,
        },
        contentNode,
      ],
    );
  }

  return {
    tag: "section",
    text: "",
    class: sectionClass,
    style: rootStyle,
    attributes: {},
    children: [innerNode],
  };
}

function buildFeaturesContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const isBento = layoutVariant === "bento";
  const isRow =
    layoutVariant === "alternating" || layoutVariant === "sticky-sidebar";
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss}`;

  const items = plan.items.slice(0, 6);

  return {
    tag: "div",
    text: "",
    class: "ai-features__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
      : isRow
        ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const card = cloneNodes(cardJson)[0];
      card.class = "card ai-features__card";
      card.style = `${cardStyle}${
        isBento && (idx === 0 || idx === 3)
          ? " grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }"
          : ""
      }${
        layoutVariant === "alternating"
          ? " flex-direction: row; align-items: center; gap: 20px;"
          : ""
      }`;

      const iconBox: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-features__icon-box",
        style: `display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0;`,
        attributes: {},
        children: [
          makeIconNode(
            item.svgPaths || ["M13 10V3L4 14h7v7l9-11h-7Z"],
            20,
            "ai-features__icon svg-wrapper",
          ),
        ],
      };

      const numBadge: HtmlNode = {
        tag: "span",
        text: item.badge || String(idx + 1).padStart(2, "0"),
        class: "ai-features__num",
        style: `font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.primary};`,
        attributes: {},
        children: [],
      };

      card.children = [
        {
          tag: "div",
          text: "",
          class: "ai-features__card-top",
          style:
            "display: flex; align-items: center; justify-content: space-between; gap: 12px;",
          attributes: {},
          children: [iconBox, numBadge],
        },
        {
          tag: "div",
          text: "",
          class: "ai-features__card-body",
          style: "display: flex; flex-direction: column; gap: 6px;",
          attributes: {},
          children: [
            makeHeadingNode(
              "h3",
              item.title,
              "ai-features__card-title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "ai-features__card-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ],
        },
      ];

      return card;
    }),
  };
}

function buildPricingContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const isAlternating = layoutVariant === "alternating";
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 28px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss}`;

  return {
    tag: "div",
    text: "",
    class: "ai-pricing__grid",
    style: isAlternating
      ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
      : "display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; width: 100%; align-items: stretch;",
    attributes: {},
    children: plan.items.slice(0, 4).map((tier) => {
      const card = cloneNodes(cardJson)[0];
      card.class = tier.featured
        ? "card ai-pricing__card ai-pricing__card--featured"
        : "card ai-pricing__card";
      card.style = `${cardStyle}${
        isAlternating
          ? " flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;"
          : ""
      }${tier.featured ? ` border-color: ${t.primary};` : ""}`;

      const cardChildren: HtmlNode[] = [
        makeHeadingNode(
          "h3",
          tier.title,
          "ai-pricing__name",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
        ),
        {
          tag: "div",
          text: tier.price || "",
          class: "ai-pricing__price",
          style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH1}; line-height: 1.1; font-weight: 800; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        makeParagraphNode(
          tier.description,
          "ai-pricing__desc",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
      ];

      if (
        Array.isArray(tier.bullets) &&
        tier.bullets.length > 0 &&
        !isAlternating
      ) {
        cardChildren.push({
          tag: "ul",
          text: "",
          class: "ai-pricing__list",
          style:
            "list-style: none; margin: 4px 0 8px; padding: 0; display: flex; flex-direction: column; gap: 8px;",
          attributes: {},
          children: tier.bullets.slice(0, 5).map((b) => ({
            tag: "li",
            text: "",
            class: "ai-pricing__list-item",
            style: `display: flex; align-items: center; gap: 8px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
            attributes: {},
            children: [
              {
                tag: "span",
                text: "✓",
                class: "ai-pricing__check",
                style: `color: ${t.primary}; font-weight: 700;`,
                attributes: {},
                children: [],
              },
              {
                tag: "span",
                text: b,
                class: "ai-pricing__list-text",
                style: "",
                attributes: {},
                children: [],
              },
            ],
          })),
        });
      }

      const ctaBtn = makeButtonLinkNode(
        tier.ctaLabel || plan.primaryButtonLabel || "Select",
        tier.ctaHref || "#contact",
        "ai-pricing__cta",
        tier.featured ? "primary" : "secondary",
        theme,
      );
      if (!isAlternating) {
        ctaBtn.style = `${ctaBtn.style} margin-top: auto; width: 100%; box-sizing: border-box;`;
      }
      cardChildren.push(ctaBtn);

      card.children = cardChildren;
      return card;
    }),
  };
}

function buildFaqContent(
  plan: SectionAiPlan,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const tabScripts = cloneNodes(tabUnoJson).filter((n) => n.tag === "script");

  const itemsNodes: HtmlNode[] = plan.items.slice(0, 8).map((item, idx) => {
    const isOpen = idx === 0;
    const tabRoot = cloneNodes(tabUnoJson).find((n) => n.tag !== "script")!;

    tabRoot.class = "ai-faq__item tabs tab-uno";
    tabRoot.style = `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} overflow: hidden; box-sizing: border-box;`;
    tabRoot.children = [
      {
        tag: "div",
        text: "",
        class: "ai-faq__nav tabs__nav",
        style: "width: 100%;",
        attributes: {},
        children: [
          {
            tag: "button",
            text: item.title,
            class: isOpen
              ? "ai-faq__btn tabs__btn _is-active"
              : "ai-faq__btn tabs__btn",
            style: `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 20px; border: none; background: transparent; text-align: left; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; line-height: ${t.lhHeading}; font-weight: 600; color: ${t.title}; cursor: pointer; transition: color 0.2s ease; &:hover { color: ${t.primary}; } &._is-active { color: ${t.primary}; .svg-wrapper { transform: rotate(180deg); } }`,
            attributes: { type: "button" },
            children: [cloneChevronIcon(16)],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ai-faq__content tabs__content",
        style: "width: 100%;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: isOpen
              ? "ai-faq__pane tabs__pane _is-active"
              : "ai-faq__pane tabs__pane",
            style:
              "overflow: hidden; height: 0; transition: height 0.3s ease; &._is-active { height: auto; }",
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "ai-faq__answer-wrap",
                style: "padding: 0 20px 18px 20px;",
                attributes: {},
                children: [
                  makeParagraphNode(
                    item.description,
                    "ai-faq__answer",
                    `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                  ),
                ],
              },
            ],
          },
        ],
      },
    ];

    return tabRoot;
  });

  return {
    node: {
      tag: "div",
      text: "",
      class: "ai-faq__list",
      style:
        "display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 780px; margin: 0 auto;",
      attributes: {},
      children: itemsNodes,
    },
    scripts: tabScripts,
  };
}

function buildTestimonialsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const isBento = layoutVariant === "bento";
  const isRow =
    layoutVariant === "alternating" || layoutVariant === "sticky-sidebar";
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss}`;

  return {
    tag: "div",
    text: "",
    class: "ai-reviews__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
      : isRow
        ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: plan.items.slice(0, 4).map((review, idx) => {
      const card = cloneNodes(cardJson)[0];
      card.class = "card ai-reviews__card";
      card.style = `${cardStyle}${
        isBento && idx === 0
          ? " grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }"
          : ""
      }`;

      card.children = [
        {
          tag: "div",
          text: "★★★★★",
          class: "ai-reviews__stars",
          style: `color: var(--site-warning, ${t.primary}); font-size: 14px; letter-spacing: 2px;`,
          attributes: {},
          children: [],
        },
        makeParagraphNode(
          `“${review.description}”`,
          "ai-reviews__quote",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.title};`,
        ),
        {
          tag: "div",
          text: "",
          class: "ai-reviews__author",
          style: "margin-top: auto; padding-top: 8px;",
          attributes: {},
          children: [
            {
              tag: "div",
              text: review.author || review.title,
              class: "ai-reviews__name",
              style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.title};`,
              attributes: {},
              children: [],
            },
            ...(review.role
              ? [
                  {
                    tag: "div",
                    text: review.role,
                    class: "ai-reviews__role",
                    style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
                    attributes: {},
                    children: [],
                  },
                ]
              : []),
          ],
        },
      ];

      return card;
    }),
  };
}

function buildFloatingInputField(params: {
  id: string;
  name: string;
  label: string;
  type?: string;
  multiline?: boolean;
  theme: ThemeConfig;
}): { node: HtmlNode; scripts: HtmlNode[] } {
  const { id, name, label, type = "text", multiline = false, theme } = params;
  const t = theme.css!;
  const fieldNodes = cloneNodes(inputFieldJson);
  const fieldset = fieldNodes.find((n) => n.tag !== "script")!;
  const scripts = fieldNodes.filter((n) => n.tag === "script");

  const activeSelector = multiline
    ? "&:has(textarea:focus), &:has(textarea:not(:placeholder-shown))"
    : "&:has(input:focus), &:has(input:not(:placeholder-shown))";
  const focusSelector = multiline
    ? "&:has(textarea:focus)"
    : "&:has(input:focus)";
  const filledSelector = multiline
    ? "&:has(textarea:not(:placeholder-shown))"
    : "&:has(input:not(:placeholder-shown))";

  fieldset.class = "ai-contact__field field-t js-container-input";
  fieldset.style = `--field-border: ${t.border}; --field-accent: ${t.primary}; --field-text: ${t.title}; position: relative; width: 100%; text-align: left; display: block; padding: 0 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; outline: none; transition: border-color 200ms ease; ${
    multiline ? "min-height: 112px; height: auto;" : "height: 44px;"
  } background: ${t.bg}; box-sizing: border-box; &:hover { border-color: ${t.primary}; } ${activeSelector} { border-color: ${t.primary}; } ${focusSelector} > legend, ${filledSelector} > legend { visibility: visible; max-width: 100%; } ${focusSelector} > label, ${filledSelector} > label { top: 0; padding: 0 6px; left: 8px; color: ${t.primary}; transform: translateY(-50%); font-size: 11px; background: ${t.bg}; }`;

  const legendEl = findNodeByClass(fieldset.children || [], "field-t-legend");
  if (legendEl) {
    legendEl.style =
      "display: block; width: auto; float: none; padding: 0; font-size: 11px; visibility: hidden; max-width: 0%; height: 0; transition: max-width 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit; white-space: nowrap;";
    const legendSpan = findNodeByClass(legendEl.children || [], "field-t-span");
    if (legendSpan) {
      legendSpan.text = label;
      legendSpan.style =
        "padding: 0 5px; display: inline-block; max-height: 11px; line-height: 1; opacity: 0; transition: all 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit;";
    }
  }

  const inputEl = findNodeByClass(fieldset.children || [], "field-t-input");
  if (inputEl) {
    if (multiline) {
      inputEl.tag = "textarea";
      inputEl.class = "ai-contact__textarea field-t-input";
      inputEl.attributes = {
        id,
        name,
        rows: "4",
        placeholder: label,
      };
      inputEl.style = `display: block; width: 100%; min-height: 110px; padding: 14px 2px; border: 0; appearance: none; outline: none; background-color: transparent; resize: vertical; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; box-sizing: border-box; &::placeholder { opacity: 0; }`;
    } else {
      inputEl.class = "ai-contact__input field-t-input";
      inputEl.attributes = {
        id,
        name,
        type,
        required: "true",
        placeholder: label,
      };
      inputEl.style = `display: block; width: 100%; height: 100%; padding: 0 12px; border: 0; appearance: none; outline: none; background-color: transparent; position: absolute; top: 50%; transform: translateY(-50%); left: 0; z-index: 10; min-height: 42px; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; box-sizing: border-box; &::placeholder { opacity: 0; }`;
    }
  }

  const labelEl = findNodeByClass(fieldset.children || [], "field-t-label");
  if (labelEl) {
    labelEl.class = "ai-contact__label field-t-label";
    labelEl.text = label;
    labelEl.attributes = { for: id };
    labelEl.style = `display: inline-block; position: absolute; ${
      multiline ? "top: 20px;" : "top: 50%;"
    } transform: translateY(-50%); left: 12px; z-index: 20; color: ${t.text}; font-family: ${t.fontBody}; font-size: 13px; padding: 0; transition: all 200ms ease; pointer-events: none; background: ${t.bg};`;
  }

  return { node: fieldset, scripts };
}

function buildContactContent(
  plan: SectionAiPlan,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const scripts: HtmlNode[] = [];

  const formCard = cloneNodes(cardJson)[0];
  formCard.class = "card ai-contact__card";
  formCard.style = `width: 100%; max-width: 560px; margin: 0 auto; padding: 32px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box;`;

  const formNode = cloneNodes(formJson)[0];
  formNode.class = "ai-contact__form form";
  formNode.attributes = { action: "#", method: "post" };
  formNode.style = "display: flex; flex-direction: column; gap: 14px;";

  const nameField = buildFloatingField({
    id: makeUid("contact-name"),
    name: "name",
    label: plan.formNameLabel || "Name",
    type: "text",
    theme,
  });
  const emailField = buildFloatingField({
    id: makeUid("contact-email"),
    name: "email",
    label: plan.formEmailLabel || "Email",
    type: "email",
    theme,
  });
  const msgField = buildFloatingField({
    id: makeUid("contact-msg"),
    name: "message",
    label: plan.formMessageLabel || "Message",
    multiline: true,
    theme,
  });

  scripts.push(
    ...nameField.scripts,
    ...emailField.scripts,
    ...msgField.scripts,
  );

  const checkNodes = cloneNodes(fCheckJson);
  const checkRoot = checkNodes.find((n) => n.tag !== "script")!;
  scripts.push(...checkNodes.filter((n) => n.tag === "script"));

  const checkId = makeUid("contact-consent");
  checkRoot.class = "ai-contact__consent input-check";
  checkRoot.style = `--check-border: ${t.border}; --check-active: ${t.primary}; --check-text: ${t.text}; position: relative; display: inline-flex; align-items: center; min-height: 22px;`;

  const checkInput = findNodeByClass(
    checkRoot.children || [],
    "input-check-native",
  );
  if (checkInput) {
    checkInput.attributes = {
      id: checkId,
      name: "consent",
      type: "checkbox",
      required: "true",
    };
  }

  const checkLabel = findNodeByClass(
    checkRoot.children || [],
    "input-check-label",
  );
  if (checkLabel) {
    checkLabel.text = plan.formConsentText || "I agree to the Privacy Policy";
    checkLabel.attributes = { for: checkId };
    checkLabel.style = `position: relative; display: inline-flex; align-items: center; padding-left: 24px; cursor: pointer; font-family: ${t.fontBody}; font-size: 12px; line-height: 1.4; color: ${t.text}; user-select: none; &::before { content: ''; position: absolute; left: 0; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; border-radius: ${t.radiusBtn}; background-color: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; transition: all 0.2s ease; box-sizing: border-box; } &::after { content: ''; position: absolute; left: 5px; top: 50%; width: 4px; height: 8px; border: solid ${t.onPrimary}; border-width: 0 2px 2px 0; transform: translateY(-60%) rotate(45deg) scale(0); opacity: 0; transition: transform 0.15s ease-in-out, opacity 0.15s ease-in-out; box-sizing: border-box; } &:hover::before { border-color: ${t.primary}; }`;
  }

  const tplBtn = cloneNodes(buttonJson)[0];
  const submitBtn: HtmlNode = {
    ...tplBtn,
    tag: "button",
    text: plan.formSubmitLabel || plan.primaryButtonLabel || "Send message",
    class: `ai-contact__submit ${tplBtn.class || "btn"}`.trim(),
    style: `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; height: 44px; padding: 0 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; box-shadow: ${t.shadow}; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: var(--btn-hover); }`,
    attributes: { type: "submit" },
    children: [],
  };

  formNode.children = [
    nameField.node,
    emailField.node,
    msgField.node,
    checkRoot,
    submitBtn,
  ];
  formCard.children = [formNode];

  return { node: formCard, scripts };
}

function buildCtaContent(
  plan: SectionAiPlan,
  alignLeft: boolean,
  theme: ThemeConfig,
): HtmlNode {
  const buttons: HtmlNode[] = [
    makeButtonLinkNode(
      plan.primaryButtonLabel,
      plan.primaryButtonHref,
      "ai-cta__btn",
      "primary",
      theme,
    ),
  ];

  if (plan.secondaryButtonLabel) {
    buttons.push(
      makeButtonLinkNode(
        plan.secondaryButtonLabel,
        plan.secondaryButtonHref,
        "ai-cta__btn-secondary",
        "secondary",
        theme,
      ),
    );
  }

  return {
    tag: "div",
    text: "",
    class: "ai-cta__actions",
    style: `display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: ${alignLeft ? "flex-start" : "center"};`,
    attributes: {},
    children: buttons,
  };
}

export function buildSectionFromTemplates(params: {
  plan: SectionAiPlan;
  sectionType: TemplateSectionType;
  layoutVariant: SectionLayoutVariant;
  theme: ThemeConfig;
  rootCssVars?: string;
}): HtmlNode[] {
  const { plan, sectionType, layoutVariant, theme, rootCssVars } = params;
  const prefix = `ai-${sectionType}`;
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, prefix);

  const alignLeft =
    layoutVariant === "split-left" ||
    layoutVariant === "split-right" ||
    layoutVariant === "sticky-sidebar";

  const sectionClass =
    sectionType === "testimonials" ? "ai-reviews" : `ai-${sectionType}`;

  const introNodes = buildIntroNodes(plan, sectionClass, dualTheme, alignLeft);

  if (alignLeft && sectionType !== "cta" && plan.primaryButtonLabel) {
    introNodes.push(
      makeButtonLinkNode(
        plan.primaryButtonLabel,
        plan.primaryButtonHref,
        `${sectionClass}__intro-cta`,
        "primary",
        dualTheme,
      ),
    );
  }

  const scripts: HtmlNode[] = [];
  const addedScriptSignatures = new Set<string>();
  const pushUniqueScripts = (list: HtmlNode[]) => {
    for (const scr of list) {
      const sig = (scr.text || "").slice(0, 80);
      if (sig && !addedScriptSignatures.has(sig)) {
        addedScriptSignatures.add(sig);
        scripts.push(scr);
      }
    }
  };

  let contentNode: HtmlNode;

  if (sectionType === "pricing") {
    contentNode = buildPricingContent(plan, layoutVariant, dualTheme);
  } else if (sectionType === "faq") {
    const faqRes = buildFaqContent(plan, dualTheme);
    contentNode = faqRes.node;
    pushUniqueScripts(faqRes.scripts);
  } else if (sectionType === "testimonials") {
    contentNode = buildTestimonialsContent(plan, layoutVariant, dualTheme);
  } else if (sectionType === "contact") {
    const contactRes = buildContactContent(plan, dualTheme);
    contentNode = contactRes.node;
    pushUniqueScripts(contactRes.scripts);
  } else if (sectionType === "cta") {
    contentNode = buildCtaContent(plan, alignLeft, dualTheme);
  } else {
    contentNode = buildFeaturesContent(plan, layoutVariant, dualTheme);
  }

  const sectionNode = wrapInSectionLayout({
    introNodes,
    contentNode,
    sectionClass,
    layoutVariant,
    theme: dualTheme,
    rootCssVars,
  });

  return [sectionNode, ...scripts];
}
