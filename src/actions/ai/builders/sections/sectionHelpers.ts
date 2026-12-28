import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type { ThemeConfig } from "../../themeTokens";
import type {
  SectionAnimPreset,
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
import modalJson from "../../../../../public/json/sections/modal.json";
import formRequestJson from "../../../../../public/json/forms/form-request.json";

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

export const DEMO_AVATARS = ["/demo/avatar.webp", "/demo/avatar-1.webp"] as const;

export const DEMO_SCREENSHOTS = [
  "/demo/demo.webp",
  "/demo/demo-1.webp",
  "/demo/demo-2.webp",
  "/demo/demo-3.webp",
  "/demo/demo-4.webp",
] as const;

export const DEMO_POSTERS = [
  "/demo/poster-1.webp",
  "/demo/poster-2.webp",
  "/demo/poster-3.webp",
  "/demo/poster-4.webp",
] as const;

export const DEMO_LOGOS = [
  "/demo/group-1.svg",
  "/demo/group-2.svg",
  "/demo/group-3.svg",
  "/demo/group-5.svg",
  "/demo/group-6.svg",
  "/demo/group-7.svg",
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
  const safeStyle = /overflow-wrap\s*:/i.test(style)
    ? style
    : `${style}${style && !style.trim().endsWith(";") ? ";" : ""} overflow-wrap: break-word;`;
  return { tag, text, class: className, style: safeStyle, attributes: {}, children: [] };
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
      ? `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; text-decoration: none; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: ${t.primaryHover}; transform: translateY(-1px); }`
      : `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surface}; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; text-decoration: none; ${t.backdropCss} transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; &:hover { background: ${t.surfaceAlt}; border-color: ${t.primary}; transform: translateY(-1px); }`;
  return btn;
}

const ACTION_HREF_RE =
  /^#(!|contact|order|book|booking|demo|trial|signup|register|login|request|form|modal|consult|apply)?$/i;

const ACTION_LABEL_RE =
  /(book|order|request|trial|start|get started|sign\s?up|register|join|apply|consult|demo|assessment|buy|select|choose|заказ|заяв|брон|запис|попроб|начат|регистр|консульт|демо|оформ|купить|выбрать|связ)/i;

const NAV_SECTION_HREF_RE =
  /^#(features|pricing|faq|reviews|testimonials|about|stats|services|cases|steps|blog|team|logos|integrations|roadmap|story|comparison|top|get-started|calculator|platform|partners|articles|launch|guide)$/i;

export function shouldUseActionModal(label?: string, href?: string): boolean {
  const cleanHref = (href || "").trim();
  if (
    /^https?:\/\//i.test(cleanHref) ||
    /^mailto:/i.test(cleanHref) ||
    /^tel:/i.test(cleanHref)
  ) {
    return false;
  }
  if (NAV_SECTION_HREF_RE.test(cleanHref)) {
    return false;
  }
  if (!cleanHref || ACTION_HREF_RE.test(cleanHref)) {
    return true;
  }
  return ACTION_LABEL_RE.test(label || "");
}

function assignUniqueFormControlIds(
  nodes: HtmlNode[],
  idMap: Map<string, string>,
): void {
  for (const node of nodes) {
    if (node.attributes) {
      if (node.attributes.id) {
        const oldId = node.attributes.id;
        if (!idMap.has(oldId)) {
          idMap.set(oldId, makeUid(oldId));
        }
        node.attributes.id = idMap.get(oldId)!;
      }
      if (node.attributes.for) {
        const oldFor = node.attributes.for;
        if (!idMap.has(oldFor)) {
          idMap.set(oldFor, makeUid(oldFor));
        }
        node.attributes.for = idMap.get(oldFor)!;
      }
    }
    if (Array.isArray(node.children)) {
      assignUniqueFormControlIds(node.children, idMap);
    }
  }
}

export function makeModalTriggerBlock(params: {
  label: string;
  modalTitle: string;
  modalText?: string;
  submitLabel?: string;
  className?: string;
  variant?: "primary" | "secondary";
  buttonStyle?: string;
  containerStyle?: string;
  theme: ThemeConfig;
}): { node: HtmlNode; scripts: HtmlNode[] } {
  const {
    label,
    modalTitle,
    modalText,
    submitLabel,
    className = "",
    variant = "primary",
    buttonStyle,
    containerStyle = "",
    theme,
  } = params;
  const t = theme.css!;

  const rawModal = cloneNodes(modalJson);
  const modalRoot = normalizeLegacyTemplateVars(
    rawModal.find((n) => n.tag !== "script")!,
    theme,
  );
  const modalScripts = rawModal.filter((n) => n.tag === "script");

  const rawForm = cloneNodes(formRequestJson);
  const formRoot = normalizeLegacyTemplateVars(
    rawForm.find((n) => n.tag !== "script")!,
    theme,
  );
  const formScripts = rawForm.filter((n) => n.tag === "script");

  assignUniqueFormControlIds([formRoot], new Map<string, string>());

  const modalId = makeUid("action-modal");
  const openBtn = findNodeByClass(modalRoot.children || [], "btn-open");
  if (openBtn) {
    openBtn.text = label;
    openBtn.class = `${className} btn-open`.trim();
    openBtn.attributes = { type: "button", "data-target": modalId };
    openBtn.style =
      buttonStyle ||
      (variant === "primary"
        ? `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; text-decoration: none; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: ${t.primaryHover}; transform: translateY(-1px); }`
        : `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surface}; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; text-decoration: none; ${t.backdropCss} transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; &:hover { background: ${t.surfaceAlt}; border-color: ${t.primary}; transform: translateY(-1px); }`);
  }

  if (containerStyle) {
    modalRoot.style = mergeInlineStyleWithNested(
      modalRoot.style,
      containerStyle,
    );
  }

  const dialog = findNodeByClass(modalRoot.children || [], "mod-popup");
  if (dialog) {
    dialog.attributes = { ...(dialog.attributes || {}), id: modalId };
  }

  const modTitle = findNodeByClass(modalRoot.children || [], "mod__title");
  if (modTitle) modTitle.text = modalTitle || label;

  const modText = findNodeByClass(modalRoot.children || [], "mod__text");
  if (modText) {
    modText.text =
      modalText ||
      "Leave your contact details and our team will reach out shortly.";
  }

  formRoot.style = mergeInlineStyleWithNested(
    formRoot.style,
    "max-width: none; background: transparent; border: none; border-radius: 0; box-shadow: none; margin: 16px 0 0;",
  );
  const formWrap = findNodeByClass(formRoot.children || [], "form-wrap");
  if (formWrap) {
    formWrap.style =
      "width: 100%; margin: 0; display: flex; flex-direction: column; gap: 14px; padding: 0; box-sizing: border-box;";
    if (Array.isArray(formWrap.children)) {
      formWrap.children = formWrap.children.filter(
        (ch) => !(ch.class || "").split(/\s+/).includes("form-header"),
      );
    }
  }
  const submitBtn = findNodeByClass(formRoot.children || [], "btn-primary");
  if (submitBtn && (submitLabel || label)) {
    submitBtn.text = submitLabel || label;
  }

  const modInner = findNodeByClass(modalRoot.children || [], "mod__inner");
  if (modInner && Array.isArray(modInner.children)) {
    const formIdx = modInner.children.findIndex((ch) =>
      (ch.class || "").split(/\s+/).includes("mod__form"),
    );
    if (formIdx >= 0) {
      modInner.children[formIdx] = formRoot;
    } else {
      modInner.children.push(formRoot);
    }
  }

  return {
    node: modalRoot,
    scripts: [...modalScripts, ...formScripts],
  };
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
    density === "maximal" ? "118px" : density === "rich" ? "84px" : "60px";

  if (density === "clean") {
    if (surfaceTone === "alt") {
      return `background: ${t.surfaceAlt}; border-top: ${t.borderWidth} solid ${t.border}; border-bottom: ${t.borderWidth} solid ${t.border}; padding: ${padY} 20px;`;
    }
    if (surfaceTone === "accent") {
      return `background: color-mix(in srgb, ${t.primary} 5%, ${t.surface}); border-top: ${t.borderWidth} solid ${t.border}; border-bottom: ${t.borderWidth} solid ${t.border}; padding: ${padY} 20px;`;
    }
    return `background: ${t.bg}; padding: ${padY} 20px;`;
  }

  if (density === "maximal") {
    const innerTopHighlight = `box-shadow: inset 0 1px 0 color-mix(in srgb, ${t.primary} 28%, transparent);`;
    if (surfaceTone === "alt") {
      return `background: linear-gradient(180deg, ${t.surfaceAlt} 0%, color-mix(in srgb, ${t.primary} 7%, ${t.surfaceAlt}) 50%, ${t.surfaceAlt} 100%); border-top: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 34%, ${t.border}); border-bottom: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 34%, ${t.border}); ${innerTopHighlight} padding: ${padY} 20px;`;
    }
    if (surfaceTone === "accent") {
      return `background: linear-gradient(135deg, color-mix(in srgb, ${t.primary} 20%, ${t.surface}) 0%, color-mix(in srgb, ${t.accent} 18%, ${t.bg}) 55%, color-mix(in srgb, ${t.primary} 12%, ${t.surfaceAlt}) 100%); border-top: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 48%, ${t.border}); border-bottom: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 48%, ${t.border}); ${innerTopHighlight} padding: ${padY} 20px;`;
    }
    if (surfaceTone === "contrast") {
      return `background: linear-gradient(180deg, color-mix(in srgb, ${t.primary} 10%, ${t.surfaceAlt}) 0%, ${t.bg} 100%); border-top: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 36%, ${t.border}); ${innerTopHighlight} padding: ${padY} 20px;`;
    }
    return `background: radial-gradient(ellipse 90% 60% at 50% 0%, color-mix(in srgb, ${t.primary} 9%, transparent), transparent 70%), ${t.bg}; border-top: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 16%, transparent); padding: ${padY} 20px;`;
  }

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
  density: VisualDensity = "rich",
): HtmlNode {
  const t = theme.css!;
  const lineColor = `color-mix(in srgb, ${t.primary} 10%, transparent)`;
  const diagStops = `${lineColor} 0, ${lineColor} 0.5px, transparent 0.5px, transparent calc(50% - 0.5px), ${lineColor} calc(50% - 0.5px), ${lineColor} calc(50% + 0.5px), transparent calc(50% + 0.5px), transparent calc(100% - 0.5px), ${lineColor} calc(100% - 0.5px), ${lineColor} 100%`;

  const bgStyle =
    density === "maximal"
      ? `radial-gradient(760px circle at 84% 12%, color-mix(in srgb, ${t.primary} 22%, transparent), transparent 68%), radial-gradient(660px circle at 12% 86%, color-mix(in srgb, ${t.accent} 18%, transparent), transparent 68%), radial-gradient(480px circle at 50% 45%, color-mix(in srgb, ${t.primary} 9%, transparent), transparent 72%), linear-gradient(45deg, ${diagStops}), linear-gradient(-45deg, ${diagStops})`
      : `radial-gradient(620px circle at 85% 15%, color-mix(in srgb, ${t.primary} 11%, transparent), transparent 70%), radial-gradient(520px circle at 10% 85%, color-mix(in srgb, ${t.accent} 8%, transparent), transparent 70%)`;

  const sizeCss =
    density === "maximal"
      ? " background-size: 100% 100%, 100% 100%, 100% 100%, 58px 58px, 58px 58px; mask-image: radial-gradient(ellipse 90% 85% at 50% 40%, #000 40%, transparent 100%); -webkit-mask-image: radial-gradient(ellipse 90% 85% at 50% 40%, #000 40%, transparent 100%);"
      : "";

  return {
    tag: "div",
    text: "",
    class: `${sectionClass}__glow is`,
    style: `position: absolute; inset: 0; pointer-events: none; z-index: 0; background: ${bgStyle};${sizeCss}`,
    attributes: { "aria-hidden": "true" },
    children: [],
  };
}

export function makeSectionBackgroundNode(params: {
  sectionClass: string;
  theme: ThemeConfig;
  bgImageSrc?: string;
  overlayOpacity?: number;
  parallaxSpeed?: number;
}): HtmlNode {
  const {
    sectionClass,
    theme,
    bgImageSrc = DEMO_POSTERS[0],
    overlayOpacity = 0.86,
    parallaxSpeed = 0,
  } = params;
  const t = theme.css!;
  const clampedOpacity = Math.max(0.35, Math.min(0.96, overlayOpacity));
  const topPercent = Math.round(clampedOpacity * 100);
  const bottomPercent = Math.min(97, topPercent + 4);

  const imgAttrs: Record<string, string> = {
    src: bgImageSrc,
    alt: "",
    "aria-hidden": "true",
  };
  if (parallaxSpeed !== 0) {
    imgAttrs["data-parallax"] = String(parallaxSpeed);
  }

  return {
    tag: "div",
    text: "",
    class: `${sectionClass}__bg section-bg is`,
    style:
      "position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;",
    attributes: { "aria-hidden": "true" },
    children: [
      {
        tag: "img",
        text: "",
        class: "section-bg__img",
        style: `position: absolute; left: 0; width: 100%; height: ${parallaxSpeed !== 0 ? "124%" : "100%"}; top: ${parallaxSpeed !== 0 ? "-12%" : "0"}; object-fit: cover; object-position: center; display: block; pointer-events: none; will-change: transform;`,
        attributes: imgAttrs,
        children: [],
      },
      {
        tag: "div",
        text: "",
        class: "section-bg__overlay",
        style: `position: absolute; inset: 0; background: linear-gradient(180deg, color-mix(in srgb, ${t.bg} ${topPercent}%, transparent) 0%, color-mix(in srgb, ${t.surfaceAlt} ${bottomPercent}%, transparent) 100%); pointer-events: none;`,
        attributes: { "aria-hidden": "true" },
        children: [],
      },
    ],
  };
}

export function buildIntroNodes(
  plan: SectionAiPlan,
  sectionClass: string,
  theme: ThemeConfig,
  alignLeft: boolean,
  density: VisualDensity = "rich",
): HtmlNode[] {
  const t = theme.css!;
  const nodes: HtmlNode[] = [];

  if (plan.eyebrow) {
    const badgeStyle =
      density === "clean"
        ? `align-self: ${alignLeft ? "flex-start" : "center"}; display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: transparent; color: ${t.text}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; letter-spacing: 0.02em;`
        : density === "maximal"
          ? `align-self: ${alignLeft ? "flex-start" : "center"}; display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 55%, ${t.border}); background: linear-gradient(135deg, color-mix(in srgb, ${t.primary} 22%, ${t.surface}), color-mix(in srgb, ${t.accent} 18%, ${t.surface})); color: ${t.primary}; font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; box-shadow: 0 4px 12px -4px color-mix(in srgb, ${t.primary} 24%, transparent);`
          : `align-self: ${alignLeft ? "flex-start" : "center"}; display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 30%, ${t.border}); background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; letter-spacing: 0.02em;`;

    nodes.push({
      tag: "span",
      text: plan.eyebrow,
      class: `${sectionClass}__badge`,
      style: badgeStyle,
      attributes: {},
      children: [],
    });
  }

  const h2Size = density === "maximal" ? `calc(${t.sizeH2} * 1.12)` : t.sizeH2;
  const h2Tracking = density === "maximal" ? " letter-spacing: -0.025em;" : "";

  nodes.push(
    makeHeadingNode(
      "h2",
      plan.title,
      `${sectionClass}__title`,
      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${h2Size}; line-height: ${t.lhHeading}; font-weight: 800;${h2Tracking} color: ${t.title};`,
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
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgImageSrc?: string;
  bgOverlayOpacity?: number;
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
    animPreset = "none",
    parallaxSpeed = 0,
    hasBgImage = false,
    bgImageSrc,
    bgOverlayOpacity,
  } = params;
  const t = theme.css!;
  const effectiveLayout: Exclude<SectionLayoutVariant, "auto"> =
    layoutVariant === "auto" ? "centered" : layoutVariant;

  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";
  const surfaceCss = getSectionSurfaceCss(surfaceTone, density, theme);
  const rootStyle = `${rootPrefix}${t.rootVarsDecl} width: 100%; ${surfaceCss} color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden; box-sizing: border-box;`;

  const applyAnimToContent = (
    node: HtmlNode,
    targetWrapAttrs: Record<string, string>,
  ) => {
    if (!animPreset || animPreset === "none") return;
    if (animPreset === "stagger-children") {
      node.attributes = {
        ...(node.attributes || {}),
        "data-anim-stagger": "85",
      };
    } else {
      targetWrapAttrs["data-anim"] = animPreset;
    }
  };

  const buildContainer = (
    wrapStyle: string,
    children: HtmlNode[],
    wrapAttrs: Record<string, string> = {},
  ): HtmlNode => {
    const container = cloneNodes(containerJson)[0];
    container.class = "container";
    container.children = [
      {
        tag: "div",
        text: "",
        class: `${sectionClass}__wrap`,
        style: `position: relative; z-index: 1; width: 100%; ${wrapStyle}`,
        attributes: wrapAttrs,
        children,
      },
    ];
    return container;
  };

  let innerNode: HtmlNode;

  if (effectiveLayout === "split-left" || effectiveLayout === "split-right") {
    const introAttrs: Record<string, string> = {};
    if (animPreset === "stagger-children") {
      introAttrs["data-anim"] = "fade-up";
    }
    const introBlock: HtmlNode = {
      tag: "div",
      text: "",
      class: `${sectionClass}__intro`,
      style:
        "display: flex; flex-direction: column; align-items: flex-start; gap: 16px; min-width: 0;",
      attributes: introAttrs,
      children: introNodes,
    };

    const wrapAttrs: Record<string, string> = {};
    applyAnimToContent(contentNode, wrapAttrs);

    innerNode = buildContainer(
      "display: grid; grid-template-columns: minmax(280px, 1fr) minmax(300px, 1.2fr); gap: 44px; align-items: center; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 28px; }",
      effectiveLayout === "split-left"
        ? [introBlock, contentNode]
        : [contentNode, introBlock],
      wrapAttrs,
    );
  } else if (effectiveLayout === "sticky-sidebar") {
    const stickyAttrs: Record<string, string> = {};
    if (animPreset === "stagger-children") {
      stickyAttrs["data-anim"] = "fade-up";
    }
    const wrapAttrs: Record<string, string> = {};
    applyAnimToContent(contentNode, wrapAttrs);

    innerNode = buildContainer(
      "display: grid; grid-template-columns: minmax(240px, 0.9fr) minmax(320px, 1.6fr); gap: 44px; align-items: start; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 28px; }",
      [
        {
          tag: "div",
          text: "",
          class: `${sectionClass}__sticky`,
          style:
            "position: sticky; top: 28px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px; min-width: 0; @media (max-width: 1023px) { position: static; }",
          attributes: stickyAttrs,
          children: introNodes,
        },
        contentNode,
      ],
      wrapAttrs,
    );
  } else if (effectiveLayout === "floating-card") {
    const frameBg =
      density === "maximal"
        ? `linear-gradient(145deg, color-mix(in srgb, ${t.primary} 12%, ${t.surface}) 0%, ${t.surface} 50%, color-mix(in srgb, ${t.accent} 10%, ${t.surface}) 100%)`
        : surfaceTone === "accent"
          ? `linear-gradient(135deg, ${t.surface} 0%, color-mix(in srgb, ${t.primary} 8%, ${t.surface}) 100%)`
          : t.surface;
    const framePad =
      density === "maximal"
        ? "64px 52px"
        : density === "clean"
          ? "36px 28px"
          : "52px 44px";
    const frameBorder =
      density === "maximal"
        ? `color-mix(in srgb, ${t.primary} 46%, ${t.border})`
        : density === "clean"
          ? t.border
          : `color-mix(in srgb, ${t.primary} 24%, ${t.border})`;
    const frameShadow =
      density === "maximal"
        ? `0 10px 24px -8px color-mix(in srgb, ${t.primary} 18%, rgba(0,0,0,0.18)), ${t.shadow}`
        : density === "clean"
          ? "none"
          : t.shadow;
    const frameGap =
      density === "maximal" ? "40px" : density === "clean" ? "24px" : "32px";
    const frameCard = makeCardNode(
      `${sectionClass}__frame`,
      `width: 100%; padding: ${framePad}; background: ${frameBg}; border: ${t.borderWidth} solid ${frameBorder}; border-radius: ${t.radius}; box-shadow: ${frameShadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: ${frameGap}; box-sizing: border-box; @media (max-width: 767px) { padding: 32px 20px; }`,
    );

    const headerAttrs: Record<string, string> = {};
    if (animPreset === "stagger-children") {
      headerAttrs["data-anim"] = "fade-up";
    }
    const wrapAttrs: Record<string, string> = {};
    applyAnimToContent(contentNode, wrapAttrs);

    frameCard.children = [
      {
        tag: "div",
        text: "",
        class: `${sectionClass}__header`,
        style:
          "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 700px; margin: 0 auto;",
        attributes: headerAttrs,
        children: introNodes,
      },
      contentNode,
    ];
    innerNode = buildContainer("display: block;", [frameCard], wrapAttrs);
  } else {
    const stackGap =
      density === "maximal" ? "52px" : density === "clean" ? "28px" : "40px";
    const headerAttrs: Record<string, string> = {};
    if (animPreset === "stagger-children") {
      headerAttrs["data-anim"] = "fade-up";
    }
    const wrapAttrs: Record<string, string> = {};
    applyAnimToContent(contentNode, wrapAttrs);

    innerNode = buildContainer(
      `display: flex; flex-direction: column; gap: ${stackGap};`,
      [
        {
          tag: "div",
          text: "",
          class: `${sectionClass}__header`,
          style:
            "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 700px; margin: 0 auto;",
          attributes: headerAttrs,
          children: introNodes,
        },
        contentNode,
      ],
      wrapAttrs,
    );
  }

  const children: HtmlNode[] = [];
  if (hasBgImage) {
    children.push(
      makeSectionBackgroundNode({
        sectionClass,
        theme,
        bgImageSrc,
        overlayOpacity: bgOverlayOpacity,
        parallaxSpeed,
      }),
    );
  }
  if (density !== "clean") {
    children.push(makeSectionGlowNode(sectionClass, theme, density));
  }
  children.push(innerNode);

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

  if (style) {
    const legacyVarMap: Array<[RegExp, string]> = [
      [
        /--(?:modal|form|input|textarea|check|btn|menu|banner|field|slider|contact|select)-[a-z0-9-]+\s*:\s*[^;]+;?\s*/gi,
        "",
      ],
      [/var\(\s*--modal-bg(?:\s*,[^)]+)?\s*\)/gi, t.surface],
      [/var\(\s*--modal-surface-alt(?:\s*,[^)]+)?\s*\)/gi, t.surfaceAlt],
      [/var\(\s*--modal-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
      [/var\(\s*--modal-muted(?:\s*,[^)]+)?\s*\)/gi, t.text],
      [/var\(\s*--modal-border(?:\s*,[^)]+)?\s*\)/gi, t.border],
      [/var\(\s*--modal-accent-hover(?:\s*,[^)]+)?\s*\)/gi, t.primaryHover],
      [/var\(\s*--modal-accent(?:\s*,[^)]+)?\s*\)/gi, t.primary],
      [/var\(\s*--modal-on-accent(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
      [/var\(\s*--modal-backdrop(?:\s*,[^)]+)?\s*\)/gi, t.overlay],
      [/var\(\s*--modal-radius(?:\s*,[^)]+)?\s*\)/gi, t.radius],
      [/var\(\s*--form-bg(?:\s*,[^)]+)?\s*\)/gi, t.bg],
      [/var\(\s*--form-surface-alt(?:\s*,[^)]+)?\s*\)/gi, t.surfaceAlt],
      [/var\(\s*--form-surface(?:\s*,[^)]+)?\s*\)/gi, t.surface],
      [/var\(\s*--form-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
      [/var\(\s*--form-muted(?:\s*,[^)]+)?\s*\)/gi, t.text],
      [/var\(\s*--form-border(?:\s*,[^)]+)?\s*\)/gi, t.border],
      [/var\(\s*--form-accent-hover(?:\s*,[^)]+)?\s*\)/gi, t.primaryHover],
      [/var\(\s*--form-accent(?:\s*,[^)]+)?\s*\)/gi, t.primary],
      [/var\(\s*--form-on-accent(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
      [/var\(\s*--input-bg(?:\s*,[^)]+)?\s*\)/gi, t.surface],
      [/var\(\s*--input-border(?:\s*,[^)]+)?\s*\)/gi, t.border],
      [/var\(\s*--input-accent(?:\s*,[^)]+)?\s*\)/gi, t.primary],
      [/var\(\s*--input-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
      [/var\(\s*--input-muted(?:\s*,[^)]+)?\s*\)/gi, t.text],
      [/var\(\s*--textarea-bg(?:\s*,[^)]+)?\s*\)/gi, t.surface],
      [/var\(\s*--textarea-border(?:\s*,[^)]+)?\s*\)/gi, t.border],
      [/var\(\s*--textarea-accent(?:\s*,[^)]+)?\s*\)/gi, t.primary],
      [/var\(\s*--textarea-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
      [/var\(\s*--textarea-muted(?:\s*,[^)]+)?\s*\)/gi, t.text],
      [/var\(\s*--check-border(?:\s*,[^)]+)?\s*\)/gi, t.text],
      [/var\(\s*--check-active(?:\s*,[^)]+)?\s*\)/gi, t.primary],
      [/var\(\s*--check-on-active(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
      [/var\(\s*--check-text(?:\s*,[^)]+)?\s*\)/gi, t.title],
      [/var\(\s*--btn-bg(?:\s*,[^)]+)?\s*\)/gi, t.primary],
      [/var\(\s*--btn-border(?:\s*,[^)]+)?\s*\)/gi, t.border],
      [/var\(\s*--btn-color(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
      [/var\(\s*--btn-hover-bg(?:\s*,[^)]+)?\s*\)/gi, t.primaryHover],
      [/var\(\s*--btn-hover-border(?:\s*,[^)]+)?\s*\)/gi, t.accent],
      [/var\(\s*--btn-hover(?:\s*,[^)]+)?\s*\)/gi, t.primaryHover],
      [/var\(\s*--btn-active-bg(?:\s*,[^)]+)?\s*\)/gi, t.accent],
      [/var\(\s*--btn-icon-bg(?:\s*,[^)]+)?\s*\)/gi, t.accent],
      [/var\(\s*--btn-icon-color(?:\s*,[^)]+)?\s*\)/gi, t.onPrimary],
      [/var\(\s*--btn-radius(?:\s*,[^)]+)?\s*\)/gi, t.radiusBtn],
      [/var\(\s*--color-white\s*,\s*#ffffff\s*\)/gi, t.surface],
      [/var\(\s*--color-white\s*\)/gi, t.surface],
      [/var\(\s*--navy-900\s*,\s*#0f172a\s*\)/gi, t.title],
      [/var\(\s*--navy-600\s*\)/gi, t.primary],
      [/var\(\s*--slate-500\s*\)/gi, t.text],
      [/var\(\s*--purple-100\s*,\s*#f3e8ff\s*\)/gi, t.surface],
      [/var\(\s*--accent\s*,\s*#2563eb\s*\)/gi, t.primary],
      [/var\(\s*--accent-hover\s*,\s*#1d4ed8\s*\)/gi, t.primaryHover],
      [/var\(\s*--border-color\s*,\s*[^)]+\)/gi, t.border],
      [
        /--gallery-card-radius:\s*12px;/gi,
        `--gallery-card-radius: ${t.radius};`,
      ],
    ];

    for (const [re, replacement] of legacyVarMap) {
      style = style.replace(re, replacement);
    }

    style = style.replace(/\s{2,}/g, " ").trim();
  }

  return {
    ...node,
    style,
    children: Array.isArray(node.children)
      ? node.children.map((ch) => normalizeLegacyTemplateVars(ch, theme))
      : node.children,
  };
}