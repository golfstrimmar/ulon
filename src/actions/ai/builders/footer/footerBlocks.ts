import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeConfig } from "../../themeTokens";
import {
  asNodeChildren,
  cloneNodes,
  findNodeByClass,
  makeIconNode,
  makeUid,
} from "../../nodeHelpers";
import type {
  FooterAiPlan,
  FooterBuilderOptions,
  FooterLinkPlan,
} from "./footerTypes";

import buttonJson from "../../../../../public/json/button.json";
import formJson from "../../../../../public/json/forms/form.json";
import inputFieldJson from "../../../../../public/json/inputs/input-field.json";
import fCheckJson from "../../../../../public/json/inputs/f-check.json";

export function buildFooterMenuList(
  rawTemplate: unknown,
  links: FooterLinkPlan[],
  theme: ThemeConfig,
  orientation: "vertical" | "horizontal",
  linkClass = "footer__menu-link",
  itemClass = "footer__menu-item",
): HtmlNode {
  const t = theme.css!;
  const ulNode = cloneNodes(rawTemplate)[0];
  const tplItem = cloneNodes(asNodeChildren(ulNode.children))[0];
  const tplLink = asNodeChildren(tplItem?.children)[0];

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

export function buildFooterContactsBlock(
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
          "footer__icon svg-wrapper",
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
          "footer__icon svg-wrapper",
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
          "footer__icon svg-wrapper",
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
        makeIconNode(
          ["M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"],
          15,
          "footer__icon svg-wrapper",
        ),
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

export function buildFooterNewsletterBlock(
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

  const legendEl = findNodeByClass(fieldset.children, "field-t-legend");
  if (legendEl) {
    legendEl.style =
      "display: block; width: auto; float: none; padding: 0; font-size: 11px; visibility: hidden; max-width: 0%; height: 0; transition: max-width 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit; white-space: nowrap;";
    const legendSpan = findNodeByClass(legendEl.children, "field-t-span");
    if (legendSpan) {
      legendSpan.text = placeholderText;
      legendSpan.style =
        "padding: 0 5px; display: inline-block; max-height: 11px; line-height: 1; opacity: 0; transition: all 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit;";
    }
  }

  const inputEl = findNodeByClass(fieldset.children, "field-t-input");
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

  const labelEl = findNodeByClass(fieldset.children, "field-t-label");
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

    const checkInput = findNodeByClass(checkRoot.children, "input-check-native");
    if (checkInput) {
      checkInput.attributes = {
        id: checkId,
        name: "consent",
        type: "checkbox",
        required: "true",
      };
    }

    const checkLabel = findNodeByClass(checkRoot.children, "input-check-label");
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

export function buildBackToTopButton(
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
