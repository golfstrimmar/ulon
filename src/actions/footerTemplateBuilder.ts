import type { HtmlNode } from "@/types/HtmlNode";
import {
  buildDualLayerThemeProxy,
  type ThemeConfig,
} from "./aiSectionTokenUtils";

import footerJson from "../../public/json/footer.json";
import buttonJson from "../../public/json/button.json";
import menuVerticalJson from "../../public/json/features/menu-vertical.json";
import menuHorisontalJson from "../../public/json/features/menu-horisontal.json";
import formJson from "../../public/json/forms/form.json";
import inputFieldJson from "../../public/json/inputs/input-field.json";
import fCheckJson from "../../public/json/inputs/f-check.json";
import socJson from "../../public/json/soc.json";
import customSelectJson from "../../public/json/sections/custom-select.json";
import iJson from "../../public/json/i.json";

export type FooterLayoutMode =
  | "columns"
  | "cta-top"
  | "compact"
  | "centered-editorial"
  | "split-asymmetric"
  | "bento-cards";
export type FooterNewsletterMode = "none" | "email-inline" | "cta-button";

export interface FooterBuilderOptions {
  layoutMode: FooterLayoutMode;
  includeLogo: boolean;
  includeDescription: boolean;
  menuColumnsCount: 0 | 2 | 3 | 4;
  newsletterMode: FooterNewsletterMode;
  includeNewsletterConsent: boolean;
  includePhone: boolean;
  includeEmail: boolean;
  includeAddress: boolean;
  includeWorkingHours: boolean;
  includeSocials: boolean;
  includeLanguageSwitcher: boolean;
  includeLegalLinks: boolean;
  includeCopyright: boolean;
  includeBackToTop: boolean;
  darkSurface: boolean;
}

export const DEFAULT_FOOTER_OPTIONS: FooterBuilderOptions = {
  layoutMode: "columns",
  includeLogo: true,
  includeDescription: true,
  menuColumnsCount: 3,
  newsletterMode: "email-inline",
  includeNewsletterConsent: false,
  includePhone: true,
  includeEmail: true,
  includeAddress: false,
  includeWorkingHours: false,
  includeSocials: true,
  includeLanguageSwitcher: false,
  includeLegalLinks: true,
  includeCopyright: true,
  includeBackToTop: true,
  darkSurface: false,
};

export interface FooterLinkPlan {
  label: string;
  href: string;
}

export interface FooterColumnPlan {
  title: string;
  links: FooterLinkPlan[];
}

export interface FooterAiPlan {
  summary: string;
  brandName: string;
  logoSvgPaths: string[];
  description: string;
  columns: FooterColumnPlan[];
  newsletterTitle: string;
  newsletterSubtitle: string;
  newsletterPlaceholder: string;
  newsletterButtonLabel: string;
  newsletterConsentText: string;
  ctaButtonLabel: string;
  ctaButtonHref: string;
  phone: string;
  email: string;
  address: string;
  workingHours: string;
  languages: string[];
  copyright: string;
  legalLinks: FooterLinkPlan[];
  backToTopLabel: string;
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
  for (const n of nodes) {
    const classes = (n.class || "").split(/\s+/).filter(Boolean);
    if (classes.includes(className)) return n;
    if (Array.isArray(n.children)) {
      const found = findNodeByClass(n.children, className);
      if (found) return found;
    }
  }
  return null;
}

function makeIconNode(
  pathsD: string[],
  sizePx = 16,
  className = "footer__icon svg-wrapper",
): HtmlNode {
  const baseIcon = cloneNodes(iJson)[0];
  const svgNode = baseIcon.children?.[0];

  baseIcon.class = className;
  baseIcon.style = `display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: ${sizePx}px; height: ${sizePx}px; svg { width: 100%; height: 100%; display: block; }`;
  baseIcon.attributes = {};

  const pathNodes: HtmlNode[] = pathsD.map((d) => ({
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

function buildLogoNode(plan: FooterAiPlan, theme: ThemeConfig): HtmlNode {
  const t = theme.css!;
  const defaultPaths = [
    "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
    "M12 12l8-4.5M12 12v9M12 12 4 7.5",
  ];
  const svgPaths =
    plan.logoSvgPaths && plan.logoSvgPaths.length > 0
      ? plan.logoSvgPaths
      : defaultPaths;

  const iconWrapper = makeIconNode(
    svgPaths,
    22,
    "footer__logo-icon svg-wrapper",
  );
  iconWrapper.style = `display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 6px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0; box-sizing: border-box; svg { width: 100%; height: 100%; display: block; }`;

  return {
    tag: "a",
    text: "",
    class: "footer__logo",
    style: `display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: ${t.title}; font-family: ${t.fontDisplay}; flex-shrink: 0; transition: opacity 0.2s ease; &:hover { opacity: 0.85; }`,
    attributes: { href: "#top" },
    children: [
      iconWrapper,
      {
        tag: "span",
        text: plan.brandName || "Brand",
        class: "footer__logo-text",
        style: `font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title}; white-space: nowrap;`,
        attributes: {},
        children: [],
      },
    ],
  };
}

function buildMenuListFromTemplate(
  rawTemplate: unknown,
  links: FooterLinkPlan[],
  theme: ThemeConfig,
  orientation: "vertical" | "horizontal",
  linkClass = "footer__menu-link",
  itemClass = "footer__menu-item",
): HtmlNode {
  const t = theme.css!;
  const ulNode = cloneNodes(rawTemplate)[0];
  const tplItem = cloneNodes(ulNode.children || [])[0];
  const tplLink = tplItem?.children?.[0];

  ulNode.class =
    orientation === "vertical"
      ? "footer__menu menu-vertical"
      : "footer__menu menu-horisontal";

  ulNode.style =
    orientation === "vertical"
      ? "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px;"
      : "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; gap: 20px;";

  ulNode.children = links.map((link) => ({
    tag: "li",
    text: "",
    class: itemClass,
    style: "",
    attributes: {},
    children: [
      {
        tag: "a",
        text: link.label,
        class: linkClass,
        style: `display: inline-block; color: ${t.text}; font-family: ${t.fontBody}; text-decoration: none; font-size: ${t.sizeSm}; font-weight: 500; line-height: 1.4; transition: color 0.2s ease; &:hover { color: ${t.primary}; }`,
        attributes: {
          ...(tplLink?.attributes || {}),
          href: link.href || "#!",
        },
        children: [],
      },
    ],
  }));

  return ulNode;
}

function buildContactsBlock(
  plan: FooterAiPlan,
  options: FooterBuilderOptions,
  theme: ThemeConfig,
): HtmlNode | null {
  const t = theme.css!;
  const items: HtmlNode[] = [];
  const itemStyle = `display: inline-flex; align-items: center; gap: 8px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.45; color: ${t.text}; text-decoration: none; transition: color 0.2s ease; &:hover { color: ${t.primary}; }`;

  if (options.includePhone && plan.phone) {
    const telHref = `tel:${plan.phone.replace(/[^\d+]/g, "")}`;
    items.push({
      tag: "a",
      text: "",
      class: "footer__contact-link",
      style: itemStyle,
      attributes: { href: telHref },
      children: [
        makeIconNode(
          [
            "M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z",
          ],
          15,
        ),
        {
          tag: "span",
          text: plan.phone,
          class: "footer__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  if (options.includeEmail && plan.email) {
    items.push({
      tag: "a",
      text: "",
      class: "footer__contact-link",
      style: itemStyle,
      attributes: { href: `mailto:${plan.email}` },
      children: [
        makeIconNode(
          [
            "M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75",
          ],
          15,
        ),
        {
          tag: "span",
          text: plan.email,
          class: "footer__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  if (options.includeAddress && plan.address) {
    items.push({
      tag: "span",
      text: "",
      class: "footer__contact-item",
      style: itemStyle,
      attributes: {},
      children: [
        makeIconNode(
          [
            "M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
            "M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z",
          ],
          15,
        ),
        {
          tag: "span",
          text: plan.address,
          class: "footer__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  if (options.includeWorkingHours && plan.workingHours) {
    items.push({
      tag: "span",
      text: "",
      class: "footer__contact-item",
      style: itemStyle,
      attributes: {},
      children: [
        makeIconNode(["M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"], 15),
        {
          tag: "span",
          text: plan.workingHours,
          class: "footer__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  if (items.length === 0) return null;

  return {
    tag: "div",
    text: "",
    class: "footer__contacts",
    style: "display: flex; flex-direction: column; gap: 8px;",
    attributes: {},
    children: items,
  };
}

function buildSocialsBlock(theme: ThemeConfig): HtmlNode {
  const t = theme.css!;
  const socNode = cloneNodes(socJson)[0];
  socNode.class = "footer__soc soc";
  socNode.style =
    "display: flex; align-items: center; gap: 8px; list-style: none; margin: 0; padding: 0; flex-shrink: 0; flex-wrap: wrap;";

  for (const li of socNode.children || []) {
    li.class = "footer__soc-item soc-item";
    for (const a of li.children || []) {
      a.class = "footer__soc-link soc-link";
      a.style = `display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.text}; text-decoration: none; transition: background 0.2s ease, color 0.2s ease; &:hover { background: ${t.primary}; color: ${t.onPrimary}; }`;
      const iconWrap = findNodeByClass(a.children || [], "svg-node-wrapper");
      if (iconWrap) {
        iconWrap.style =
          "display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; svg { width: 100%; height: 100%; display: block; }";
      }
    }
  }

  return socNode;
}

function buildNewsletterBlock(
  plan: FooterAiPlan,
  options: FooterBuilderOptions,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const scripts: HtmlNode[] = [];
  const tplBtn = cloneNodes(buttonJson)[0];

  if (options.newsletterMode === "cta-button") {
    const ctaBtn: HtmlNode = {
      ...tplBtn,
      tag: "a",
      text: plan.ctaButtonLabel || "Get Started",
      class: `footer__cta-btn ${tplBtn.class || "btn"}`.trim(),
      style: `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 11px 22px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; text-decoration: none; cursor: pointer; white-space: nowrap; box-shadow: ${t.shadow}; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: var(--btn-hover); }`,
      attributes: { href: plan.ctaButtonHref || "#contact" },
      children: [],
    };

    const children: HtmlNode[] = [];
    if (options.layoutMode !== "cta-top") {
      children.push(
        {
          tag: "h3",
          text: plan.newsletterTitle,
          class: "footer__col-title",
          style: `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title};`,
          attributes: {},
          children: [],
        },
        {
          tag: "p",
          text: plan.newsletterSubtitle,
          class: "footer__newsletter-desc",
          style: `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          attributes: {},
          children: [],
        },
      );
    }
    children.push(ctaBtn);

    return {
      node: {
        tag: "div",
        text: "",
        class: "footer__newsletter",
        style:
          options.layoutMode === "cta-top"
            ? "display: flex; align-items: center; flex-shrink: 0;"
            : "display: flex; flex-direction: column; align-items: flex-start; gap: 12px;",
        attributes: {},
        children,
      },
      scripts,
    };
  }

  const formNode = cloneNodes(formJson)[0];
  formNode.class = "footer__form form";
  formNode.attributes = { action: "#", method: "post" };
  formNode.style =
    "display: flex; flex-direction: column; gap: 10px; width: 100%;";

  const fieldNodes = cloneNodes(inputFieldJson);
  const fieldset = fieldNodes.find((n) => n.tag !== "script")!;
  const fieldScripts = fieldNodes.filter((n) => n.tag === "script");
  scripts.push(...fieldScripts);

  const uniqueInputId = makeUid("footer-email");
  const placeholderText = plan.newsletterPlaceholder || "Email";

  fieldset.class = "footer__field field-t js-container-input";
  fieldset.style = `--field-border: ${t.border}; --field-accent: ${t.primary}; --field-text: ${t.title}; position: relative; flex: 1 1 180px; min-width: 0; text-align: left; display: block; padding: 0 10px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; outline: none; transition: border-color 200ms ease; height: 42px; background: ${t.surface}; ${t.backdropCss} box-sizing: border-box; &:hover { border-color: ${t.primary}; } &:has(input:focus), &:has(input:not(:placeholder-shown)) { border-color: ${t.primary}; } &:has(input:focus) > legend, &:has(input:not(:placeholder-shown)) > legend { visibility: visible; max-width: 100%; } &:has(input:focus) > label, &:has(input:not(:placeholder-shown)) > label { top: 0; padding: 0 6px; left: 8px; color: ${t.primary}; transform: translateY(-50%); font-size: 11px; background: ${t.surface}; }`;

  const legendEl = findNodeByClass(fieldset.children || [], "field-t-legend");
  if (legendEl) {
    legendEl.style =
      "display: block; width: auto; float: none; padding: 0; font-size: 11px; visibility: hidden; max-width: 0%; height: 0; transition: max-width 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit; white-space: nowrap;";
    const legendSpan = findNodeByClass(legendEl.children || [], "field-t-span");
    if (legendSpan) {
      legendSpan.text = placeholderText;
      legendSpan.style =
        "padding: 0 5px; display: inline-block; max-height: 11px; line-height: 1; opacity: 0; transition: all 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit;";
    }
  }

  const inputEl = findNodeByClass(fieldset.children || [], "field-t-input");
  if (inputEl) {
    inputEl.class = "footer__input field-t-input";
    inputEl.attributes = {
      id: uniqueInputId,
      name: "email",
      type: "email",
      required: "true",
      placeholder: placeholderText,
    };
    inputEl.style = `display: block; width: 100%; height: 100%; padding: 0 12px; border: 0; appearance: none; outline: none; background-color: transparent; position: absolute; top: 50%; transform: translateY(-50%); left: 0; z-index: 10; min-height: 40px; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; box-sizing: border-box; &::placeholder { opacity: 0; }`;
  }

  const labelEl = findNodeByClass(fieldset.children || [], "field-t-label");
  if (labelEl) {
    labelEl.class = "footer__input-label field-t-label";
    labelEl.text = placeholderText;
    labelEl.attributes = { for: uniqueInputId };
    labelEl.style = `display: inline-block; position: absolute; top: 50%; transform: translateY(-50%); left: 12px; z-index: 20; color: ${t.text}; font-family: ${t.fontBody}; font-size: 13px; padding: 0; transition: all 200ms ease; pointer-events: none; background: ${t.surface};`;
  }

  const submitBtn: HtmlNode = {
    ...tplBtn,
    tag: "button",
    text: plan.newsletterButtonLabel || "Subscribe",
    class: `footer__submit ${tplBtn.class || "btn"}`.trim(),
    style: `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; height: 42px; padding: 0 18px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; white-space: nowrap; flex-shrink: 0; box-shadow: ${t.shadow}; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: var(--btn-hover); }`,
    attributes: { type: "submit" },
    children: [],
  };

  formNode.children = [
    {
      tag: "div",
      text: "",
      class: "footer__form-row",
      style:
        "display: flex; align-items: stretch; gap: 8px; flex-wrap: wrap; width: 100%;",
      attributes: {},
      children: [fieldset, submitBtn],
    },
  ];

  if (options.includeNewsletterConsent) {
    const checkNodes = cloneNodes(fCheckJson);
    const checkRoot = checkNodes.find((n) => n.tag !== "script")!;
    const checkScripts = checkNodes.filter((n) => n.tag === "script");
    scripts.push(...checkScripts);

    const checkId = makeUid("footer-consent");
    checkRoot.class = "footer__consent input-check";
    checkRoot.style = `--check-border: ${t.border}; --check-active: ${t.primary}; --check-on-active: ${t.onPrimary}; --check-text: ${t.text}; position: relative; display: inline-flex; align-items: center; min-height: 22px;`;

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
      checkLabel.text =
        plan.newsletterConsentText || "I agree to the Privacy Policy";
      checkLabel.attributes = { for: checkId };
      checkLabel.style = `position: relative; display: inline-flex; align-items: center; padding-left: 24px; cursor: pointer; font-family: ${t.fontBody}; font-size: 12px; line-height: 1.4; color: ${t.text}; user-select: none; &::before { content: ''; position: absolute; left: 0; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; border-radius: ${t.radiusBtn}; background-color: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; transition: all 0.2s ease; box-sizing: border-box; } &::after { content: ''; position: absolute; left: 5px; top: 50%; width: 4px; height: 8px; border: solid ${t.onPrimary}; border-width: 0 2px 2px 0; transform: translateY(-60%) rotate(45deg) scale(0); opacity: 0; transition: transform 0.15s ease-in-out, opacity 0.15s ease-in-out; box-sizing: border-box; } &:hover::before { border-color: ${t.primary}; }`;
    }

    formNode.children.push(checkRoot);
  }

  const wrapperChildren: HtmlNode[] = [];
  if (options.layoutMode !== "cta-top") {
    wrapperChildren.push(
      {
        tag: "h3",
        text: plan.newsletterTitle,
        class: "footer__col-title",
        style: `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title};`,
        attributes: {},
        children: [],
      },
      {
        tag: "p",
        text: plan.newsletterSubtitle,
        class: "footer__newsletter-desc",
        style: `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        attributes: {},
        children: [],
      },
    );
  }
  wrapperChildren.push(formNode);

  return {
    node: {
      tag: "div",
      text: "",
      class: "footer__newsletter",
      style:
        options.layoutMode === "cta-top"
          ? "width: 100%; max-width: 440px; flex-shrink: 0;"
          : "display: flex; flex-direction: column; gap: 12px;",
      attributes: {},
      children: wrapperChildren,
    },
    scripts,
  };
}

function buildLangSelectBlock(
  languages: string[],
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const nodes = cloneNodes(customSelectJson);
  const root = nodes.find((n) => n.tag !== "script")!;
  const scripts = nodes.filter((n) => n.tag === "script");

  const langs = languages.length > 0 ? languages : ["EN", "DE", "FR"];

  root.class = "footer-lang custom-select";
  root.attributes = {};
  root.style = `--select-bg: ${t.surface}; --select-border: ${t.border}; --select-accent: ${t.primary}; --select-text: ${t.title}; --select-hover: ${t.accentSubtle}; position: relative; width: auto; min-width: 78px; flex-shrink: 0; box-sizing: border-box; &._is-active .dropdown-button { border-color: ${t.primary}; } &._is-active .svg-select { transform: rotate(180deg); }`;

  const btn = findNodeByClass(root.children || [], "dropdown-button");
  if (btn) {
    btn.class = "footer-lang__btn dropdown-button";
    btn.style = `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.surface}; color: ${t.title}; cursor: pointer; font-family: ${t.fontBody}; font-size: 13px; font-weight: 600; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`;

    const span = (btn.children || []).find((c) => c.tag === "span");
    if (span) span.text = langs[0];

    const hidden = (btn.children || []).find((c) => c.tag === "input");
    if (hidden) {
      hidden.attributes = {
        name: "footer_lang",
        type: "hidden",
        value: langs[0],
      };
    }
  }

  const list = findNodeByClass(root.children || [], "dropdown-list");
  if (list) {
    list.class = "footer-lang__list dropdown-list";
    list.style = `position: absolute; left: 0; bottom: calc(100% + 6px); top: auto; margin: 0; padding: 4px 0; list-style: none; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; box-shadow: ${t.shadow}; background: ${t.surface}; ${t.backdropCss} width: 100%; min-width: 78px; box-sizing: border-box; overflow: hidden; height: 0; opacity: 0; display: none; z-index: 120;`;
    list.children = langs.map((lang, idx) => ({
      tag: "li",
      text: lang,
      class:
        idx === 0
          ? "footer-lang__item dropdown-list__item _is-selected"
          : "footer-lang__item dropdown-list__item",
      style: `padding: 6px 10px; cursor: pointer; font-family: ${t.fontBody}; font-size: 13px; font-weight: 500; color: ${t.title}; transition: background 0.15s ease, color 0.15s ease; user-select: none; &:hover, &._is-selected { background: ${t.accentSubtle}; color: ${t.primary}; }`,
      attributes: { "data-value": lang },
      children: [],
    }));
  }

  return { node: root, scripts };
}

function buildBackToTopButton(
  label: string,
  theme: ThemeConfig,
): { node: HtmlNode; script: HtmlNode } {
  const t = theme.css!;
  const tplBtn = cloneNodes(buttonJson)[0];
  const node: HtmlNode = {
    ...tplBtn,
    tag: "button",
    text: label || "",
    class: `footer__top-btn ${tplBtn.class || "btn"}`.trim(),
    style: `--btn-bg: ${t.surface}; --btn-hover: ${t.surfaceAlt}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 12px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: 13px; font-weight: 600; cursor: pointer; transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; background: var(--btn-hover); color: ${t.primary}; }`,
    attributes: {
      type: "button",
      "aria-label": label || "Back to top",
    },
    children: [
      makeIconNode(
        ["M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18"],
        14,
        "footer__top-icon svg-wrapper",
      ),
    ],
  };

  const script: HtmlNode = {
    tag: "script",
    text: `/* @component: footer-scroll-top */
(function () {
  if (window.__footerScrollTopInit) return;
  window.__footerScrollTopInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.footer__top-btn');
    if (!btn) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
/* @end: footer-scroll-top */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };

  return { node, script };
}

export function buildFooterFromTemplates(params: {
  plan: FooterAiPlan;
  options: FooterBuilderOptions;
  theme: ThemeConfig;
  rootCssVars?: string;
}): HtmlNode[] {
  const { plan, options, theme, rootCssVars } = params;
  const dualTheme = theme.css
    ? theme
    : buildDualLayerThemeProxy(theme, "footer");
  const t = dualTheme.css!;

  const footerNode = cloneNodes(footerJson)[0];
  const wrapNode = findNodeByClass(footerNode.children || [], "footer__wrap")!;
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

  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";

  footerNode.class = `site-footer ${t.themeClass}`.trim();
  footerNode.style = `${rootPrefix}${t.rootVarsDecl} width: 100%; background: ${t.bg}; border-top: ${t.borderWidth} solid ${t.border}; color: ${t.text}; font-family: ${t.fontBody}; box-sizing: border-box;`;

  wrapNode.style =
    "display: flex; flex-direction: column; gap: 36px; padding: 56px 0 28px; box-sizing: border-box;";

  const contactsBlock = buildContactsBlock(plan, options, dualTheme);
  const socialsBlock = options.includeSocials
    ? buildSocialsBlock(dualTheme)
    : null;
  const logoNode = options.includeLogo ? buildLogoNode(plan, dualTheme) : null;

  let newsletterRes: { node: HtmlNode; scripts: HtmlNode[] } | null = null;
  if (options.newsletterMode !== "none") {
    newsletterRes = buildNewsletterBlock(plan, options, dualTheme);
    pushUniqueScripts(newsletterRes.scripts);
  }

  let langNode: HtmlNode | null = null;
  if (options.includeLanguageSwitcher) {
    const langRes = buildLangSelectBlock(plan.languages, dualTheme);
    langNode = langRes.node;
    pushUniqueScripts(langRes.scripts);
  }

  let backToTopNode: HtmlNode | null = null;
  if (options.includeBackToTop) {
    const topRes = buildBackToTopButton(plan.backToTopLabel, dualTheme);
    backToTopNode = topRes.node;
    pushUniqueScripts([topRes.script]);
  }

  const wrapChildren: HtmlNode[] = [];

  if (options.layoutMode === "cta-top" && newsletterRes) {
    wrapChildren.push({
      tag: "div",
      text: "",
      class: "footer__cta-bar",
      style: `display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 28px 32px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; ${t.backdropCss} flex-wrap: wrap; box-sizing: border-box;`,
      attributes: {},
      children: [
        {
          tag: "div",
          text: "",
          class: "footer__cta-copy",
          style:
            "display: flex; flex-direction: column; gap: 6px; max-width: 520px;",
          attributes: {},
          children: [
            {
              tag: "h2",
              text: plan.newsletterTitle,
              class: "footer__cta-title",
              style: `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title};`,
              attributes: {},
              children: [],
            },
            {
              tag: "p",
              text: plan.newsletterSubtitle,
              class: "footer__cta-desc",
              style: `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              attributes: {},
              children: [],
            },
          ],
        },
        newsletterRes.node,
      ],
    });
  }

  if (options.layoutMode === "compact") {
    const firstColLinks = (plan.columns || [])
      .flatMap((c) => c.links || [])
      .slice(0, 6);

    const compactRowChildren: HtmlNode[] = [];
    if (logoNode) compactRowChildren.push(logoNode);

    if (options.menuColumnsCount > 0 && firstColLinks.length > 0) {
      compactRowChildren.push(
        buildMenuListFromTemplate(
          menuHorisontalJson,
          firstColLinks,
          dualTheme,
          "horizontal",
        ),
      );
    }

    const compactRight: HtmlNode[] = [];
    if (socialsBlock) compactRight.push(socialsBlock);
    if (newsletterRes) compactRight.push(newsletterRes.node);

    if (compactRight.length > 0) {
      compactRowChildren.push({
        tag: "div",
        text: "",
        class: "footer__compact-actions",
        style:
          "display: flex; align-items: center; gap: 16px; flex-wrap: wrap;",
        attributes: {},
        children: compactRight,
      });
    }

    wrapChildren.push({
      tag: "div",
      text: "",
      class: "footer__compact",
      style:
        "display: flex; align-items: center; justify-content: space-between; gap: 24px; flex-wrap: wrap;",
      attributes: {},
      children: compactRowChildren,
    });

    if (options.includeDescription || contactsBlock) {
      const infoRow: HtmlNode[] = [];
      if (options.includeDescription && plan.description) {
        infoRow.push({
          tag: "p",
          text: plan.description,
          class: "footer__desc",
          style: `margin: 0; max-width: 520px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          attributes: {},
          children: [],
        });
      }
      if (contactsBlock) {
        contactsBlock.style =
          "display: flex; align-items: center; gap: 20px; flex-wrap: wrap;";
        infoRow.push(contactsBlock);
      }
      wrapChildren.push({
        tag: "div",
        text: "",
        class: "footer__compact-meta",
        style:
          "display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap;",
        attributes: {},
        children: infoRow,
      });
    }
  } else if (options.layoutMode === "centered-editorial") {
    const centerChildren: HtmlNode[] = [];
    if (logoNode) {
      logoNode.style = `${logoNode.style || ""} justify-content: center;`;
      centerChildren.push(logoNode);
    }
    if (options.includeDescription && plan.description) {
      centerChildren.push({
        tag: "p",
        text: plan.description,
        class: "footer__desc",
        style: `margin: 0; max-width: 560px; text-align: center; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
        attributes: {},
        children: [],
      });
    }
    const allLinks = (plan.columns || [])
      .flatMap((c) => c.links || [])
      .slice(0, 8);
    if (options.menuColumnsCount > 0 && allLinks.length > 0) {
      const horizMenu = buildMenuListFromTemplate(
        menuHorisontalJson,
        allLinks,
        dualTheme,
        "horizontal",
      );
      horizMenu.style = `${horizMenu.style || ""} justify-content: center;`;
      centerChildren.push(horizMenu);
    }
    if (newsletterRes) {
      newsletterRes.node.style =
        "width: 100%; max-width: 460px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px;";
      centerChildren.push(newsletterRes.node);
    }
    if (contactsBlock) {
      contactsBlock.style =
        "display: flex; align-items: center; justify-content: center; gap: 20px; flex-wrap: wrap;";
      centerChildren.push(contactsBlock);
    }
    if (socialsBlock) {
      socialsBlock.style = `${socialsBlock.style || ""} justify-content: center;`;
      centerChildren.push(socialsBlock);
    }

    wrapChildren.push({
      tag: "div",
      text: "",
      class: "footer__centered",
      style:
        "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 24px; padding: 12px 0;",
      attributes: {},
      children: centerChildren,
    });
  } else if (options.layoutMode === "split-asymmetric") {
    const leftHighlight: HtmlNode[] = [];
    if (logoNode) leftHighlight.push(logoNode);
    if (options.includeDescription && plan.description) {
      leftHighlight.push({
        tag: "p",
        text: plan.description,
        class: "footer__desc",
        style: `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        attributes: {},
        children: [],
      });
    }
    if (newsletterRes) leftHighlight.push(newsletterRes.node);
    if (socialsBlock) leftHighlight.push(socialsBlock);

    const activeCols =
      options.menuColumnsCount > 0
        ? (plan.columns || []).slice(0, options.menuColumnsCount)
        : [];
    const rightGridItems: HtmlNode[] = activeCols.map((col) => ({
      tag: "div",
      text: "",
      class: "footer__col",
      style: "display: flex; flex-direction: column; gap: 12px;",
      attributes: {},
      children: [
        {
          tag: "h3",
          text: col.title,
          class: "footer__col-title",
          style: `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title};`,
          attributes: {},
          children: [],
        },
        buildMenuListFromTemplate(
          menuVerticalJson,
          col.links || [],
          dualTheme,
          "vertical",
        ),
      ],
    }));

    if (contactsBlock) {
      rightGridItems.push({
        tag: "div",
        text: "",
        class: "footer__col",
        style: "display: flex; flex-direction: column; gap: 12px;",
        attributes: {},
        children: [
          {
            tag: "h3",
            text: "Contacts",
            class: "footer__col-title",
            style: `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title};`,
            attributes: {},
            children: [],
          },
          contactsBlock,
        ],
      });
    }

    wrapChildren.push({
      tag: "div",
      text: "",
      class: "footer__split",
      style:
        "display: grid; grid-template-columns: minmax(280px, 1.15fr) minmax(300px, 1.65fr); gap: 40px; align-items: start; @media screen and (max-width: 900px) { grid-template-columns: 1fr; gap: 28px; }",
      attributes: {},
      children: [
        {
          tag: "div",
          text: "",
          class: "footer__split-card",
          style: `display: flex; flex-direction: column; align-items: flex-start; gap: 18px; padding: 28px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box;`,
          attributes: {},
          children: leftHighlight,
        },
        {
          tag: "div",
          text: "",
          class: "footer__split-cols",
          style:
            "display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 28px;",
          attributes: {},
          children: rightGridItems,
        },
      ],
    });
  } else if (options.layoutMode === "bento-cards") {
    const bentoCardStyle = `display: flex; flex-direction: column; align-items: flex-start; gap: 14px; padding: 22px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box;`;
    const bentoTiles: HtmlNode[] = [];

    const brandChildren: HtmlNode[] = [];
    if (logoNode) brandChildren.push(logoNode);
    if (options.includeDescription && plan.description) {
      brandChildren.push({
        tag: "p",
        text: plan.description,
        class: "footer__desc",
        style: `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        attributes: {},
        children: [],
      });
    }
    if (socialsBlock) brandChildren.push(socialsBlock);
    if (brandChildren.length > 0) {
      bentoTiles.push({
        tag: "div",
        text: "",
        class: "footer__bento-tile",
        style: bentoCardStyle,
        attributes: {},
        children: brandChildren,
      });
    }

    const activeCols =
      options.menuColumnsCount > 0
        ? (plan.columns || []).slice(0, options.menuColumnsCount)
        : [];
    for (const col of activeCols) {
      bentoTiles.push({
        tag: "div",
        text: "",
        class: "footer__bento-tile",
        style: bentoCardStyle,
        attributes: {},
        children: [
          {
            tag: "h3",
            text: col.title,
            class: "footer__col-title",
            style: `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title};`,
            attributes: {},
            children: [],
          },
          buildMenuListFromTemplate(
            menuVerticalJson,
            col.links || [],
            dualTheme,
            "vertical",
          ),
        ],
      });
    }

    if (contactsBlock || newsletterRes) {
      const rightTileChildren: HtmlNode[] = [];
      if (newsletterRes) rightTileChildren.push(newsletterRes.node);
      if (contactsBlock) rightTileChildren.push(contactsBlock);
      bentoTiles.push({
        tag: "div",
        text: "",
        class: "footer__bento-tile footer__bento-tile--wide",
        style: bentoCardStyle,
        attributes: {},
        children: rightTileChildren,
      });
    }

    wrapChildren.push({
      tag: "div",
      text: "",
      class: "footer__bento",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; align-items: stretch;",
      attributes: {},
      children: bentoTiles,
    });
  } else {
    const gridChildren: HtmlNode[] = [];
    const colTemplates: string[] = [];

    const brandChildren: HtmlNode[] = [];
    if (logoNode) brandChildren.push(logoNode);
    if (options.includeDescription && plan.description) {
      brandChildren.push({
        tag: "p",
        text: plan.description,
        class: "footer__desc",
        style: `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text}; max-width: 300px;`,
        attributes: {},
        children: [],
      });
    }
    if (contactsBlock) brandChildren.push(contactsBlock);
    if (socialsBlock) brandChildren.push(socialsBlock);

    if (brandChildren.length > 0) {
      colTemplates.push("minmax(220px, 1.35fr)");
      gridChildren.push({
        tag: "div",
        text: "",
        class: "footer__brand",
        style:
          "display: flex; flex-direction: column; align-items: flex-start; gap: 16px;",
        attributes: {},
        children: brandChildren,
      });
    }

    const activeColumns =
      options.menuColumnsCount > 0
        ? (plan.columns || []).slice(0, options.menuColumnsCount)
        : [];

    for (const col of activeColumns) {
      colTemplates.push("minmax(140px, 1fr)");
      gridChildren.push({
        tag: "div",
        text: "",
        class: "footer__col",
        style: "display: flex; flex-direction: column; gap: 14px;",
        attributes: {},
        children: [
          {
            tag: "h3",
            text: col.title,
            class: "footer__col-title",
            style: `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title};`,
            attributes: {},
            children: [],
          },
          buildMenuListFromTemplate(
            menuVerticalJson,
            col.links || [],
            dualTheme,
            "vertical",
          ),
        ],
      });
    }

    if (options.layoutMode === "columns" && newsletterRes) {
      colTemplates.push("minmax(250px, 1.35fr)");
      gridChildren.push(newsletterRes.node);
    }

    if (gridChildren.length > 0) {
      const desktopCols = colTemplates.join(" ");
      wrapChildren.push({
        tag: "div",
        text: "",
        class: "footer__grid",
        style: `display: grid; grid-template-columns: ${desktopCols}; gap: 36px; align-items: start; @media screen and (max-width: 991px) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; } @media screen and (max-width: 575px) { grid-template-columns: 1fr; gap: 24px; }`,
        attributes: {},
        children: gridChildren,
      });
    }
  }

  const bottomLeft: HtmlNode[] = [];
  if (options.includeCopyright && plan.copyright) {
    bottomLeft.push({
      tag: "p",
      text: plan.copyright,
      class: "footer__copy",
      style: `margin: 0; font-family: ${t.fontBody}; font-size: 13px; color: ${t.text};`,
      attributes: {},
      children: [],
    });
  }
  if (options.includeLegalLinks && plan.legalLinks?.length > 0) {
    const legalUl = buildMenuListFromTemplate(
      menuHorisontalJson,
      plan.legalLinks,
      dualTheme,
      "horizontal",
      "footer__legal-link",
      "footer__legal-item",
    );
    legalUl.class = "footer__legal menu-horisontal";
    legalUl.style =
      "list-style: none; margin: 0; padding: 0; display: flex; align-items: center; flex-wrap: wrap; gap: 16px;";
    for (const li of legalUl.children || []) {
      for (const a of li.children || []) {
        a.style = `display: inline-block; color: ${t.text}; font-family: ${t.fontBody}; text-decoration: none; font-size: 13px; transition: color 0.2s ease; &:hover { color: ${t.primary}; }`;
      }
    }
    bottomLeft.push(legalUl);
  }

  const bottomRight: HtmlNode[] = [];
  if (langNode) bottomRight.push(langNode);
  if (backToTopNode) bottomRight.push(backToTopNode);

  if (bottomLeft.length > 0 || bottomRight.length > 0) {
    const bottomChildren: HtmlNode[] = [];
    if (bottomLeft.length > 0) {
      bottomChildren.push({
        tag: "div",
        text: "",
        class: "footer__bottom-left",
        style:
          "display: flex; align-items: center; gap: 20px; flex-wrap: wrap;",
        attributes: {},
        children: bottomLeft,
      });
    }
    if (bottomRight.length > 0) {
      bottomChildren.push({
        tag: "div",
        text: "",
        class: "footer__bottom-right",
        style: "display: flex; align-items: center; gap: 10px;",
        attributes: {},
        children: bottomRight,
      });
    }

    wrapChildren.push({
      tag: "div",
      text: "",
      class: "footer__bottom",
      style: `display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-top: 24px; border-top: ${t.borderWidth} solid ${t.border};`,
      attributes: {},
      children: bottomChildren,
    });
  }

  wrapNode.children = wrapChildren;

  return [footerNode, ...scripts];
}
