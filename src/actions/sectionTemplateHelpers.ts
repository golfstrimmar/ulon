import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "./generateAiSiteAction";
import type { ThemeConfig } from "./aiSectionTokenUtils";

import containerJson from "../../public/json/container.json";
import buttonJson from "../../public/json/buttons/button.json";
import buttonPrimaryJson from "../../public/json/buttons/button-primary.json";
import buttonTealJson from "../../public/json/buttons/button-teal.json";
import buttonGreyJson from "../../public/json/buttons/button-grey.json";
import pJson from "../../public/json/p.json";
import iJson from "../../public/json/i.json";
import cardJson from "../../public/json/cards/card.json";
import tabUnoJson from "../../public/json/sections/tab-uno.json";

export type SectionDisplayMode =
  | "default"
  | "grid"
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
  | "modal-cta";

export interface SectionItemPlan {
  title: string;
  description: string;
  badge?: string;
  price?: string;
  ctaLabel?: string;
  ctaHref?: string;
  author?: string;
  role?: string;
  metricValue?: string;
  metricLabel?: string;
  category?: string;
  featured?: boolean;
  svgPaths?: string[];
  bullets?: string[];
  secondaryBullets?: string[];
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
}

export function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneNodes(raw: unknown): HtmlNode[] {
  return JSON.parse(JSON.stringify(raw)) as HtmlNode[];
}

export function mergeInlineStyleWithNested(
  baseStyle?: string,
  overrideStyle?: string,
): string {
  const decls = new Map<string, string>();
  const nestedBlocks: string[] = [];
  const seenNested = new Set<string>();

  const parseStyleChunk = (raw?: string) => {
    if (!raw || !raw.trim()) return;
    const text = raw.trim();
    const len = text.length;
    let depth = 0;
    let stmtStart = 0;
    let inSingle = false;
    let inDouble = false;

    const pushDecl = (rawDecl: string) => {
      const trimmed = rawDecl.trim();
      if (!trimmed) return;
      const colonIdx = trimmed.indexOf(":");
      if (colonIdx === -1) return;
      const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
      const val = trimmed.slice(colonIdx + 1).trim();
      if (prop && val) {
        decls.set(prop, val);
      }
    };

    for (let i = 0; i < len; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inSingle) {
        if (ch === "\\" && next) i += 1;
        else if (ch === "'") inSingle = false;
        continue;
      }
      if (inDouble) {
        if (ch === "\\" && next) i += 1;
        else if (ch === '"') inDouble = false;
        continue;
      }
      if (ch === "'") {
        inSingle = true;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        continue;
      }

      if (ch === "{") {
        depth += 1;
      } else if (ch === "}") {
        depth = Math.max(0, depth - 1);
        if (depth === 0) {
          const block = text.slice(stmtStart, i + 1).trim();
          if (block && !seenNested.has(block)) {
            seenNested.add(block);
            nestedBlocks.push(block);
          }
          stmtStart = i + 1;
        }
      } else if (ch === ";" && depth === 0) {
        pushDecl(text.slice(stmtStart, i));
        stmtStart = i + 1;
      }
    }

    if (depth === 0 && stmtStart < len) {
      pushDecl(text.slice(stmtStart));
    }
  };

  parseStyleChunk(baseStyle);
  parseStyleChunk(overrideStyle);

  const declStr = Array.from(decls.entries())
    .map(([prop, val]) => `${prop}: ${val};`)
    .join(" ");

  return [declStr, ...nestedBlocks].filter(Boolean).join(" ");
}

export function findNodeByClass(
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

export function findAllNodesByClass(
  nodes: HtmlNode[],
  className: string,
  acc: HtmlNode[] = [],
): HtmlNode[] {
  for (const node of nodes) {
    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    if (classes.includes(className)) acc.push(node);
    if (Array.isArray(node.children)) {
      findAllNodesByClass(node.children, className, acc);
    }
  }
  return acc;
}

export function findNodeByTag(
  nodes: HtmlNode[],
  tagName: string,
): HtmlNode | null {
  for (const node of nodes) {
    if ((node.tag || "").toLowerCase() === tagName.toLowerCase()) return node;
    if (Array.isArray(node.children)) {
      const found = findNodeByTag(node.children, tagName);
      if (found) return found;
    }
  }
  return null;
}

export function makeIconNode(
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

export function cloneChevronIcon(sizePx = 16): HtmlNode {
  const tabTpl = cloneNodes(tabUnoJson)[0];
  const iconTpl = findNodeByClass(tabTpl.children || [], "svg-wrapper");
  if (iconTpl) {
    iconTpl.class = "ai-faq__arrow svg-wrapper";
    iconTpl.style = `transition: transform 0.25s ease; display: inline-flex; align-items: center; justify-content: center; width: ${sizePx}px; height: ${sizePx}px; flex-shrink: 0; svg { width: 100%; height: 100%; display: block; }`;
    const svgChild = findNodeByTag(iconTpl.children || [], "svg");
    if (svgChild) {
      svgChild.class = "";
      svgChild.style = "width: 100%; height: 100%; display: block;";
    }
    return iconTpl;
  }
  return makeIconNode(
    ["m19.5 8.25-7.5 7.5-7.5-7.5"],
    sizePx,
    "ai-faq__arrow svg-wrapper",
  );
}

export function makeHeadingNode(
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
      ? `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; text-decoration: none; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: var(--btn-hover); }`
      : `--btn-bg: ${t.surface}; --btn-hover: ${t.surfaceAlt}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; text-decoration: none; ${t.backdropCss} transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: ${t.primary}; }`;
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

export function wrapInSectionLayout(params: {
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
    container.class = `${sectionClass}__container container`;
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
    const frameCard = makeCardNode(
      `${sectionClass}__frame`,
      `max-width: 1140px; margin: 0 auto; padding: 48px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 36px; box-sizing: border-box; @media (max-width: 768px) { padding: 28px 20px; }`,
    );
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
    class: `${sectionClass} ${t.themeClass}`.trim(),
    style: rootStyle,
    attributes: {},
    children: [innerNode],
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
