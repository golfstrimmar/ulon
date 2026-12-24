import type { HtmlNode } from "@/types/HtmlNode";
import {
  buildDualLayerThemeProxy,
  type ThemeConfig,
} from "./aiSectionTokenUtils";

import headerJson from "../../public/json/header.json";
import containerJson from "../../public/json/container.json";
import buttonJson from "../../public/json/button.json";
import headerMenuJson from "../../public/json/features/header-menu.json";
import searchSmallJson from "../../public/json/inputs/search-small.json";
import searchFJson from "../../public/json/inputs/search-f.json";
import socJson from "../../public/json/soc.json";
import customSelectJson from "../../public/json/sections/custom-select.json";
import tabUnoJson from "../../public/json/sections/tab-uno.json";
import iJson from "../../public/json/i.json";

export type HeaderSearchMode = "none" | "small" | "full";
export type HeaderLayoutMode = "single-row" | "two-row";
export type HeaderArrangement =
  | "classic"
  | "menu-left"
  | "centered-logo"
  | "floating-pill"
  | "minimal-drawer";

export interface HeaderBuilderOptions {
  includeLogo: boolean;
  includeMenu: boolean;
  cascadingMenu: boolean;
  buttonsCount: 0 | 1 | 2;
  searchType: HeaderSearchMode;
  includePhone: boolean;
  includeEmail: boolean;
  includeAddress: boolean;
  includeLanguageSwitcher: boolean;
  includeSocials: boolean;
  layoutMode: HeaderLayoutMode;
  arrangement: HeaderArrangement;
  sticky: boolean;
}

export const DEFAULT_HEADER_OPTIONS: HeaderBuilderOptions = {
  includeLogo: true,
  includeMenu: true,
  cascadingMenu: true,
  buttonsCount: 1,
  searchType: "small",
  includePhone: false,
  includeEmail: false,
  includeAddress: false,
  includeLanguageSwitcher: false,
  includeSocials: false,
  layoutMode: "single-row",
  arrangement: "classic",
  sticky: false,
};

export interface HeaderMenuChildItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export interface HeaderMenuItemPlan {
  label: string;
  href: string;
  isActive?: boolean;
  children?: HeaderMenuChildItem[];
}

export interface HeaderButtonPlan {
  label: string;
  variant: "primary" | "outline" | "ghost";
  href?: string;
}

export interface HeaderAiPlan {
  summary: string;
  brandName: string;
  logoSvgPaths: string[];
  menuItems: HeaderMenuItemPlan[];
  buttons: HeaderButtonPlan[];
  searchPlaceholder: string;
  phone: string;
  email: string;
  address: string;
  languages: string[];
  styleTweaks?: {
    headerBg?: string;
    headerShadow?: string;
    buttonRadiusPx?: number;
    menuGapPx?: number;
  };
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

function makeIconNode(pathsD: string[], sizePx = 16): HtmlNode {
  const baseIcon = cloneNodes(iJson)[0];
  const svgNode = baseIcon.children?.[0];
  const safePaths =
    pathsD && pathsD.length > 0
      ? pathsD
      : ["M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"];

  baseIcon.class = "header__icon svg-wrapper";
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

function buildLogoNode(plan: HeaderAiPlan, theme: ThemeConfig): HtmlNode {
  const t = theme.css!;
  const defaultPaths = [
    "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
    "M12 12l8-4.5M12 12v9M12 12 4 7.5",
  ];
  const svgPaths =
    plan.logoSvgPaths && plan.logoSvgPaths.length > 0
      ? plan.logoSvgPaths
      : defaultPaths;

  const iconWrapper = makeIconNode(svgPaths, 22);
  iconWrapper.class = "header__logo-icon svg-wrapper";
  iconWrapper.style = `display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 6px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0; box-sizing: border-box; svg { width: 100%; height: 100%; display: block; }`;

  return {
    tag: "a",
    text: "",
    class: "header__logo",
    style: `display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: ${t.title}; font-family: ${t.fontDisplay}; flex-shrink: 0; transition: opacity 0.2s ease; &:hover { opacity: 0.85; }`,
    attributes: { href: "#top" },
    children: [
      iconWrapper,
      {
        tag: "span",
        text: plan.brandName || "Brand",
        class: "header__logo-text",
        style: `font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title}; white-space: nowrap;`,
        attributes: {},
        children: [],
      },
    ],
  };
}

function cloneChevronIcon(sizePx = 14): HtmlNode {
  const tabTpl = cloneNodes(tabUnoJson)[0];
  const iconTpl = findNodeByClass(tabTpl.children || [], "svg-wrapper");
  if (iconTpl) {
    iconTpl.class = "menu-dropdown__arrow svg-wrapper";
    iconTpl.style = `transition: transform 0.25s ease; display: inline-flex; align-items: center; justify-content: center; width: ${sizePx}px; height: ${sizePx}px; flex-shrink: 0; svg { width: 100%; height: 100%; display: block; }`;
    const svgChild = (iconTpl.children || []).find(
      (c) => (c.tag || "").toLowerCase() === "svg",
    );
    if (svgChild) {
      svgChild.class = "";
      svgChild.style = "width: 100%; height: 100%; display: block;";
    }
    return iconTpl;
  }
  return makeIconNode(["m19.5 8.25-7.5 7.5-7.5-7.5"], sizePx);
}

function buildSubmenuLeafItem(
  label: string,
  href: string,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  return {
    tag: "li",
    text: "",
    class: "menu-dropdown__item",
    style: "",
    attributes: {},
    children: [
      {
        tag: "a",
        text: label,
        class: "menu-dropdown__link",
        style: `display: block; padding: 8px 12px; border-radius: ${t.radiusBtn}; color: ${t.title}; font-family: ${t.fontBody}; text-decoration: none; font-size: ${t.sizeSm}; font-weight: 500; white-space: nowrap; transition: background 0.15s ease, color 0.15s ease; &:hover { background: ${t.accentSubtle}; color: ${t.primary}; } @media screen and (max-width: 991px) { color: #f8fafc; text-align: center; }`,
        attributes: { href: href || "#!" },
        children: [],
      },
    ],
  };
}

function buildCascadeSubdropdown(
  child: HeaderMenuChildItem,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const nestedItems = (child.children || []).map((grand) =>
    buildSubmenuLeafItem(grand.label, grand.href, theme),
  );

  return {
    tag: "li",
    text: "",
    class: "menu-dropdown__item",
    style: "",
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "menu-subdropdown tabs tab-uno",
        style: "width: 100%; position: relative;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "menu-subdropdown__nav tabs__nav",
            style: "display: block; width: 100%;",
            attributes: {},
            children: [
              {
                tag: "button",
                text: child.label,
                class: "menu-subdropdown__btn tabs__btn",
                style: `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border: none; border-radius: ${t.radiusBtn}; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 500; cursor: pointer; text-align: left; transition: background 0.15s ease, color 0.15s ease; &:hover { background: ${t.accentSubtle}; color: ${t.primary}; } &._is-active { color: ${t.primary}; background: ${t.accentSubtle}; .svg-wrapper { transform: rotate(180deg); } } @media screen and (max-width: 991px) { justify-content: center; color: #f8fafc; }`,
                attributes: { type: "button" },
                children: [cloneChevronIcon(14)],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "menu-subdropdown__content tabs__content",
            style: "width: 100%;",
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "menu-subdropdown__pane tabs__pane",
                style:
                  "overflow: hidden; height: 0; transition: height 0.3s ease; &._is-active { height: auto; }",
                attributes: {},
                children: [
                  {
                    tag: "ul",
                    text: "",
                    class: "menu-subdropdown__list",
                    style: `list-style: none; margin: 4px 0 4px 10px; padding: 0 0 0 8px; border-left: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 2px;`,
                    attributes: {},
                    children: nestedItems,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

function buildDropdownMenuItem(
  item: HeaderMenuItemPlan,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const childrenNodes: HtmlNode[] = (item.children || []).map((ch) =>
    ch.children && ch.children.length > 0
      ? buildCascadeSubdropdown(ch, theme)
      : buildSubmenuLeafItem(ch.label, ch.href, theme),
  );

  return {
    tag: "li",
    text: "",
    class: "menu-item menu-item--dropdown",
    style: "position: relative;",
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "menu-dropdown tabs tab-uno",
        style:
          "position: relative; display: inline-block; @media screen and (max-width: 991px) { display: block; width: 100%; }",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "menu-dropdown__nav tabs__nav",
            style:
              "display: inline-flex; align-items: center; @media screen and (max-width: 991px) { display: flex; justify-content: center; }",
            attributes: {},
            children: [
              {
                tag: "button",
                text: item.label,
                class: "menu-dropdown__btn tabs__btn",
                style: `display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border: none; border-radius: ${t.radiusBtn}; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; font-weight: 500; line-height: 1.3; cursor: pointer; white-space: nowrap; transition: color 0.2s ease, background-color 0.2s ease; &:hover { color: ${t.primaryHover}; background: ${t.accentSubtle}; } &._is-active { color: ${t.primary}; background: ${t.accentSubtle}; .svg-wrapper { transform: rotate(180deg); } } @media screen and (max-width: 991px) { color: #ffffff; font-size: 17px; }`,
                attributes: { type: "button" },
                children: [cloneChevronIcon(14)],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "menu-dropdown__content tabs__content",
            style:
              "position: absolute; top: calc(100% + 10px); left: 0; min-width: 220px; z-index: 120; pointer-events: none; @media screen and (max-width: 991px) { position: static; min-width: 0; }",
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "menu-dropdown__pane tabs__pane",
                style: `overflow: hidden; height: 0; background: ${t.surface}; border-radius: ${t.radius}; ${t.backdropCss} border: 0 solid transparent; box-shadow: none; pointer-events: none; transition: height 0.3s ease, box-shadow 0.2s ease; &._is-active { height: auto; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; pointer-events: auto; } @media screen and (max-width: 991px) { background: rgba(255, 255, 255, 0.06); &._is-active { margin-top: 8px; border-color: rgba(255, 255, 255, 0.14); box-shadow: none; } }`,
                attributes: {},
                children: [
                  {
                    tag: "ul",
                    text: "",
                    class: "menu-dropdown__list",
                    style:
                      "list-style: none; margin: 0; padding: 8px; display: flex; flex-direction: column; gap: 2px; box-sizing: border-box;",
                    attributes: {},
                    children: childrenNodes,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

function buildHeaderMenuBlock(
  plan: HeaderAiPlan,
  options: HeaderBuilderOptions,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const menuNodes = cloneNodes(headerMenuJson);
  const rootMenu = menuNodes.find((n) => n.tag !== "script")!;
  const menuScripts = menuNodes.filter((n) => n.tag === "script");

  const isAlwaysDrawer = options.arrangement === "minimal-drawer";
  const desktopHideBurger = isAlwaysDrawer
    ? ""
    : "@media screen and (min-width: 992px) { display: none; } ";

  const burgerNode = findNodeByClass(rootMenu.children || [], "burger");
  if (burgerNode) {
    if (burgerNode.style) {
      let burgerStyle = burgerNode.style;
      if (isAlwaysDrawer) {
        burgerStyle = burgerStyle
          .replace(
            /@media\s+screen\s+and\s+\(min-width:\s*992px\)\s*\{\s*display:\s*none;\s*\}\s*/i,
            "",
          )
          .trim();
      }
      burgerNode.style = burgerStyle
        .replace(/var\(--color-white\)/gi, "#ffffff")
        .replace(/var\(--slate-300,\s*#cbd5e1\)/gi, t.primary);
    } else {
      burgerNode.style = `${desktopHideBurger}height: 20px; width: 25px; position: relative; cursor: pointer; z-index: 5001; &._active { position: fixed; top: 16px; right: 20px; .burger-span { opacity: 0; } .burger-span--top { opacity: 1; background: #ffffff; transform: rotate(45deg) translate(4px, 4px); } .burger-span--bottom { opacity: 1; background: #ffffff; transform: rotate(-45deg) translate(6px, -6px); } } &:hover { .burger-span, .burger-span--top, .burger-span--bottom { background: ${t.primary}; } }`;
    }

    for (const span of burgerNode.children || []) {
      if (span.style && /background\s*:/i.test(span.style)) {
        span.style = span.style.replace(
          /background\s*:\s*[^;]+/i,
          `background: ${t.title}`,
        );
      } else if (span.class.includes("top")) {
        span.style = `height: 3px; width: 100%; background: ${t.title}; position: absolute; left: 0; top: 3px; transform: translate(0%, -50%); transition: all 0.2s ease-in-out;`;
      } else if (span.class.includes("bottom")) {
        span.style = `height: 3px; width: 100%; background: ${t.title}; position: absolute; left: 0; top: auto; bottom: 0px; transform: translate(0%, -50%); transition: all 0.2s ease-in-out;`;
      } else {
        span.style = `height: 3px; width: 100%; background: ${t.title}; position: absolute; left: 0; top: 50%; transform: translate(0%, -50%); transition: all 0.2s ease-in-out;`;
      }
    }
  }

  const drawerNode = findNodeByClass(
    rootMenu.children || [],
    "header-menu__drawer",
  );
  if (drawerNode) {
    drawerNode.style = isAlwaysDrawer
      ? "display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 64px 24px 24px; position: fixed; top: 0; right: 0; height: 100vh; width: min(420px, 100vw); background: rgba(9, 13, 22, 0.96); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); color: #ffffff; z-index: 5000; transform: translateX(100%); transition: transform 0.22s ease-in-out; overflow-y: auto; &._active { transform: translateX(0); }"
      : `display: flex; align-items: center; @media screen and (max-width: 991px) { flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 64px 24px 24px; position: fixed; top: 0; right: 0; height: 100vh; width: 100vw; background: rgba(9, 13, 22, 0.94); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); color: #ffffff; z-index: 5000; transform: translateX(100%); transition: transform 0.22s ease-in-out; overflow-y: auto; &._active { transform: translateX(0); } }`;
  }

  const listNode = findNodeByClass(
    rootMenu.children || [],
    "header-menu__list",
  );
  const gapPx = Math.round(
    Math.max(4, Math.min(28, (plan.styleTweaks?.menuGapPx ?? 24) - 12)),
  );

  let hasDropdowns = false;
  if (listNode) {
    listNode.style = isAlwaysDrawer
      ? "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; align-items: center; gap: 14px; width: 100%;"
      : `list-style: none; margin: 0; padding: 0; display: flex; flex-direction: row; align-items: center; gap: ${gapPx}px; @media screen and (max-width: 991px) { flex-direction: column; align-items: center; gap: 14px; width: 100%; }`;

    const tplItem = cloneNodes(listNode.children || [])[0];
    const tplLink = tplItem?.children?.[0];
    const linkBaseStyle = `display: inline-flex; align-items: center; position: relative; padding: 6px 12px; border-radius: ${t.radiusBtn}; color: ${t.title}; font-family: ${t.fontBody}; text-decoration: none; font-size: ${t.sizeBody}; font-weight: 500; line-height: 1.3; white-space: nowrap; transition: color 0.2s ease, background-color 0.2s ease; &:hover { color: ${t.primaryHover}; background: ${t.accentSubtle}; } &._is-active { color: ${t.primary}; background: ${t.accentSubtle}; } @media screen and (max-width: 991px) { color: #ffffff; font-size: 17px; }`;

    listNode.children = (plan.menuItems || []).map((item) => {
      if (
        options.cascadingMenu &&
        Array.isArray(item.children) &&
        item.children.length > 0
      ) {
        hasDropdowns = true;
        return buildDropdownMenuItem(item, theme);
      }

      return {
        tag: "li",
        text: "",
        class: tplItem?.class || "menu-item",
        style: "",
        attributes: {},
        children: [
          {
            tag: "a",
            text: item.label,
            class: item.isActive
              ? "header-menu__link _is-active"
              : "header-menu__link",
            style: linkBaseStyle,
            attributes: {
              ...(tplLink?.attributes || {}),
              href: item.href || "#!",
            },
            children: [],
          },
        ],
      };
    });
  }

  const scripts = [...menuScripts];
  if (hasDropdowns) {
    const tabScripts = cloneNodes(tabUnoJson).filter((n) => n.tag === "script");
    scripts.push(...tabScripts);
  }

  return { node: rootMenu, scripts };
}

function buildButtonsNodes(
  buttons: HeaderButtonPlan[],
  theme: ThemeConfig,
): HtmlNode[] {
  const t = theme.css!;
  const tplButton = cloneNodes(buttonJson)[0];

  return buttons.map((btn, idx) => {
    const isPrimary = btn.variant === "primary";
    const isOutline = btn.variant === "outline";
    const modifier = isPrimary
      ? `header__btn--primary-${idx + 1}`
      : isOutline
        ? `header__btn--outline-${idx + 1}`
        : `header__btn--ghost-${idx + 1}`;

    let style = "";
    if (isPrimary) {
      style = `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 9px 18px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.2; cursor: pointer; white-space: nowrap; box-shadow: ${t.shadow}; transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; &:hover { background: var(--btn-hover); border-color: var(--btn-hover); }`;
    } else if (isOutline) {
      style = `--btn-bg: transparent; --btn-hover: ${t.surfaceAlt}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 9px 18px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.2; cursor: pointer; white-space: nowrap; transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; background: var(--btn-hover); color: ${t.primary}; }`;
    } else {
      style = `--btn-bg: transparent; --btn-hover: ${t.accentSubtle}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; padding: 9px 14px; border-radius: var(--btn-radius); border: none; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.2; cursor: pointer; white-space: nowrap; transition: background 0.2s ease, color 0.2s ease; &:hover { background: var(--btn-hover); color: ${t.primary}; }`;
    }

    return {
      ...tplButton,
      tag: "button",
      text: btn.label,
      class: `${modifier} ${tplButton.class || "btn"}`.trim(),
      style,
      attributes: {
        type: "button",
        ...(btn.href ? { "data-href": btn.href } : {}),
      },
      children: [],
    };
  });
}

function buildSearchBlock(
  mode: Exclude<HeaderSearchMode, "none">,
  placeholder: string,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const raw = mode === "small" ? searchSmallJson : searchFJson;
  const nodes = cloneNodes(raw);
  const root = nodes.find((n) => n.tag !== "script")!;
  const scripts = nodes.filter((n) => n.tag === "script");

  const uniqueInputId = makeUid("header-search");
  const placeholderText = placeholder || "Search";

  if (mode === "small") {
    root.class = "header-search search-slot search-small";
    root.style =
      "position: relative; display: inline-block; flex-shrink: 0; &:hover .search-dropdown { opacity: 1; visibility: visible; transform: translateY(0); pointer-events: auto; }";

    const trigger = findNodeByClass(root.children || [], "search-trigger");
    if (trigger) {
      trigger.class = "header-search__trigger search-trigger";
      trigger.style = `position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; border-radius: ${t.radiusBtn}; cursor: pointer; color: ${t.title}; transition: color 200ms ease, background 200ms ease; &:hover { color: ${t.primary}; background: ${t.accentSubtle}; }`;
    }

    const dropdown = findNodeByClass(root.children || [], "search-dropdown");
    if (dropdown) {
      dropdown.class = "header-search__dropdown search-dropdown";
      dropdown.style =
        "position: absolute; top: 100%; right: 0; width: 270px; padding-top: 8px; z-index: 120; opacity: 0; visibility: hidden; transform: translateY(8px); pointer-events: none; transition: all 220ms cubic-bezier(0.4, 0, 0.2, 1);";
    }
  } else {
    root.class = "header-search search-slot";
    root.style =
      "position: relative; width: 220px; max-width: 100%; box-sizing: border-box; flex-shrink: 1;";
  }

  const fieldset = findNodeByClass(root.children || [], "field-t");
  if (fieldset) {
    fieldset.class = "header-search__field field-t js-container-input";
    fieldset.style = `position: relative; width: 100%; text-align: left; display: block; padding: 0 34px 0 10px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; outline: none; transition: border-color 200ms ease; height: 38px; background: ${t.surface}; ${t.backdropCss} font-family: ${t.fontBody}; box-sizing: border-box; &:hover { border-color: ${t.primary}; } &:has(input:focus), &:has(input:not(:placeholder-shown)) { border-color: ${t.primary}; } &:has(input:focus)>legend, &:has(input:not(:placeholder-shown))>legend { visibility: visible; max-width: 100%; } &:has(input:focus)>label, &:has(input:not(:placeholder-shown))>label { top: 0; padding: 0 6px; left: 8px; font-size: 11px; color: ${t.primary}; transform: translateY(-50%); background: ${t.surface}; }`;

    const legendEl = findNodeByClass(fieldset.children || [], "field-t-legend");
    if (legendEl) {
      legendEl.style =
        "display: block; width: auto; float: none; padding: 0; font-size: 11px; visibility: hidden; max-width: 0%; height: 0; transition: max-width 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit; white-space: nowrap;";
    }

    const legendSpan = findNodeByClass(fieldset.children || [], "field-t-span");
    if (legendSpan) {
      legendSpan.text = placeholderText;
      legendSpan.style =
        "padding: 0 5px; display: inline-block; max-height: 11px; line-height: 1; opacity: 0; transition: all 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit;";
    }

    const input = findNodeByClass(fieldset.children || [], "field-t-input");
    if (input) {
      input.class = "header-search__input field-t-input";
      input.attributes = {
        id: uniqueInputId,
        name: "search",
        type: "search",
        placeholder: placeholderText,
      };
      input.style = `display: block; width: 100%; height: 100%; padding: 0 32px 0 10px; font-family: ${t.fontBody}; font-size: 13px; border: 0; appearance: none; outline: none; background-color: transparent; position: absolute; top: 50%; transform: translateY(-50%); left: 0; z-index: 1; min-height: 36px; color: ${t.title}; line-height: 1; box-sizing: border-box; &::placeholder { opacity: 0; }`;
    }

    const label = findNodeByClass(fieldset.children || [], "field-t-label");
    if (label) {
      label.class = "header-search__label field-t-label";
      label.text = placeholderText;
      label.attributes = { for: uniqueInputId };
      label.style = `display: inline-block; position: absolute; line-height: 1; top: 50%; transform: translateY(-50%); left: 10px; z-index: 20; color: ${t.text}; font-family: ${t.fontBody}; font-size: 13px; padding: 0; transition: all 200ms ease; pointer-events: none; background: ${t.surface};`;
    }
  }

  const submitWrap = findNodeByClass(root.children || [], "search-f__submit");
  if (submitWrap) {
    submitWrap.class = "header-search__submit search-f__submit";
    submitWrap.style = `position: absolute; height: 28px; width: 28px; top: 50%; right: 4px; transform: translate(0%, -50%); z-index: 5; color: ${t.text}; &:hover { color: ${t.primary}; }`;
  }

  return { node: root, scripts };
}

function buildLangSelectBlock(
  languages: string[],
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const nodes = cloneNodes(customSelectJson);
  const root = nodes.find((n) => n.tag !== "script")!;
  const scripts = nodes.filter((n) => n.tag === "script");

  const langs = languages.length > 0 ? languages : ["EN", "DE", "RU"];

  root.class = "lang-select custom-select";
  root.attributes = {};
  root.style = `--select-bg: ${t.surface}; --select-border: ${t.border}; --select-accent: ${t.primary}; --select-text: ${t.title}; --select-hover: ${t.accentSubtle}; position: relative; width: auto; min-width: 74px; flex-shrink: 0; box-sizing: border-box; &._is-active .dropdown-button { border-color: ${t.primary}; } &._is-active .svg-select { transform: rotate(180deg); }`;

  const btn = findNodeByClass(root.children || [], "dropdown-button");
  if (btn) {
    btn.class = "lang-select__btn dropdown-button";
    btn.style = `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.surface}; color: ${t.title}; cursor: pointer; font-family: ${t.fontBody}; font-size: 13px; font-weight: 600; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`;

    const span = (btn.children || []).find((c) => c.tag === "span");
    if (span) span.text = langs[0];

    const hidden = (btn.children || []).find((c) => c.tag === "input");
    if (hidden) {
      hidden.attributes = { name: "lang", type: "hidden", value: langs[0] };
    }
  }

  const list = findNodeByClass(root.children || [], "dropdown-list");
  if (list) {
    list.class = "lang-select__list dropdown-list";
    list.style = `position: absolute; left: 0; top: calc(100% + 4px); margin: 0; padding: 4px 0; list-style: none; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; box-shadow: ${t.shadow}; background: ${t.surface}; ${t.backdropCss} width: 100%; min-width: 74px; box-sizing: border-box; overflow: hidden; height: 0; opacity: 0; display: none; z-index: 120;`;
    list.children = langs.map((lang, idx) => ({
      tag: "li",
      text: lang,
      class:
        idx === 0
          ? "lang-select__item dropdown-list__item _is-selected"
          : "lang-select__item dropdown-list__item",
      style: `padding: 6px 10px; cursor: pointer; font-family: ${t.fontBody}; font-size: 13px; font-weight: 500; color: ${t.title}; transition: background 0.15s ease, color 0.15s ease; user-select: none; &:hover, &._is-selected { background: ${t.accentSubtle}; color: ${t.primary}; }`,
      attributes: { "data-value": lang },
      children: [],
    }));
  }

  return { node: root, scripts };
}

function buildSocialsBlock(theme: ThemeConfig): HtmlNode {
  const t = theme.css!;
  const socNode = cloneNodes(socJson)[0];
  socNode.class = "header-soc soc";
  socNode.style =
    "display: flex; align-items: center; gap: 8px; list-style: none; margin: 0; padding: 0; flex-shrink: 0;";

  for (const li of socNode.children || []) {
    li.class = "header-soc__item soc-item";
    for (const a of li.children || []) {
      a.class = "header-soc__link soc-link";
      a.style = `display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.text}; text-decoration: none; transition: background 0.2s ease, color 0.2s ease; &:hover { background: ${t.primary}; color: ${t.onPrimary}; }`;
      const iconWrap = findNodeByClass(a.children || [], "svg-node-wrapper");
      if (iconWrap) {
        iconWrap.style =
          "display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; svg { width: 100%; height: 100%; display: block; }";
      }
    }
  }

  return socNode;
}

function buildContactsNodes(
  plan: HeaderAiPlan,
  options: HeaderBuilderOptions,
  theme: ThemeConfig,
): HtmlNode[] {
  const t = theme.css!;
  const items: HtmlNode[] = [];
  const itemStyle = `display: inline-flex; align-items: center; gap: 6px; font-family: ${t.fontBody}; font-size: 13px; font-weight: 500; color: ${t.text}; text-decoration: none; white-space: nowrap; transition: color 0.2s ease; &:hover { color: ${t.primary}; }`;

  if (options.includeAddress && plan.address) {
    items.push({
      tag: "span",
      text: "",
      class: "header__contact-item",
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
          class: "header__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  if (options.includePhone && plan.phone) {
    const telHref = `tel:${plan.phone.replace(/[^\d+]/g, "")}`;
    items.push({
      tag: "a",
      text: "",
      class: "header__contact-link",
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
          class: "header__contact-text",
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
      class: "header__contact-link",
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
          class: "header__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  return items;
}

export function buildHeaderFromTemplates(params: {
  plan: HeaderAiPlan;
  options: HeaderBuilderOptions;
  theme: ThemeConfig;
  rootCssVars?: string;
}): HtmlNode[] {
  const { plan, options, theme, rootCssVars } = params;
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, "site");
  const t = dualTheme.css!;

  const headerNode = cloneNodes(headerJson)[0];
  const containerTpl = cloneNodes(containerJson)[0];
  const scripts: HtmlNode[] = [];

  const isFloatingPill = options.arrangement === "floating-pill";
  const isCenteredLogo = options.arrangement === "centered-logo";
  const isMenuLeft = options.arrangement === "menu-left";
  const isMinimalDrawer = options.arrangement === "minimal-drawer";

  const headerBg = plan.styleTweaks?.headerBg || t.surface;
  const stickyCss = options.sticky
    ? "position: sticky; top: 0; z-index: 4000;"
    : "position: relative; z-index: 100;";
  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";

  headerNode.class = `site-header ${t.themeClass}`.trim();
  headerNode.style = isFloatingPill
    ? `${rootPrefix}${t.rootVarsDecl} width: 100%; padding: 14px 20px; background: transparent; font-family: ${t.fontBody}; ${stickyCss} box-sizing: border-box;`
    : `${rootPrefix}${t.rootVarsDecl} width: 100%; background: ${headerBg}; border-bottom: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; ${t.backdropCss} font-family: ${t.fontBody}; ${stickyCss} box-sizing: border-box;`;

  const contactNodes = buildContactsNodes(plan, options, dualTheme);
  const socialsNode = options.includeSocials
    ? buildSocialsBlock(dualTheme)
    : null;

  let langNode: HtmlNode | null = null;
  if (options.includeLanguageSwitcher) {
    const langRes = buildLangSelectBlock(plan.languages, dualTheme);
    langNode = langRes.node;
    scripts.push(...langRes.scripts);
  }

  let searchNode: HtmlNode | null = null;
  if (options.searchType !== "none") {
    const searchRes = buildSearchBlock(
      options.searchType,
      plan.searchPlaceholder,
      dualTheme,
    );
    searchNode = searchRes.node;
    scripts.push(...searchRes.scripts);
  }

  const buttonNodes =
    options.buttonsCount > 0
      ? buildButtonsNodes(
          (plan.buttons || []).slice(0, options.buttonsCount),
          dualTheme,
        )
      : [];

  let menuNode: HtmlNode | null = null;
  if (options.includeMenu) {
    const menuRes = buildHeaderMenuBlock(plan, options, dualTheme);
    menuNode = menuRes.node;
    scripts.push(...menuRes.scripts);
  }

  const logoNode = options.includeLogo ? buildLogoNode(plan, dualTheme) : null;

  const hasTopBarElements =
    contactNodes.length > 0 || Boolean(socialsNode) || Boolean(langNode);
  const useTwoRows = options.layoutMode === "two-row" && hasTopBarElements;

  const headerChildren: HtmlNode[] = [];

  if (useTwoRows) {
    const topLeftNodes = [...contactNodes];
    const topRightNodes: HtmlNode[] = [];
    if (socialsNode) topRightNodes.push(socialsNode);
    if (langNode) topRightNodes.push(langNode);

    const topContainer = cloneNodes([containerTpl])[0];
    topContainer.children = [
      {
        tag: "div",
        text: "",
        class: "site-header__top-wrap",
        style:
          "display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 0; flex-wrap: wrap;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "site-header__contacts",
            style:
              "display: flex; align-items: center; gap: 18px; flex-wrap: wrap;",
            attributes: {},
            children: topLeftNodes,
          },
          ...(topRightNodes.length > 0
            ? [
                {
                  tag: "div",
                  text: "",
                  class: "site-header__top-right",
                  style: "display: flex; align-items: center; gap: 12px;",
                  attributes: {},
                  children: topRightNodes,
                },
              ]
            : []),
        ],
      },
    ];

    headerChildren.push({
      tag: "div",
      text: "",
      class: "site-header__top",
      style: `width: 100%; border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.bg};`,
      attributes: {},
      children: [topContainer],
    });
  }

  const mainRightNodes: HtmlNode[] = [];
  if (!useTwoRows) {
    mainRightNodes.push(...contactNodes);
    if (socialsNode) mainRightNodes.push(socialsNode);
  }
  if (searchNode) mainRightNodes.push(searchNode);
  if (!useTwoRows && langNode) mainRightNodes.push(langNode);
  mainRightNodes.push(...buttonNodes);

  const actionsBlock: HtmlNode | null =
    mainRightNodes.length > 0
      ? {
          tag: "div",
          text: "",
          class: "site-header__actions",
          style: isCenteredLogo
            ? "display: flex; align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap; justify-self: end;"
            : "display: flex; align-items: center; gap: 12px; flex-wrap: wrap; @media screen and (max-width: 991px) { margin-left: auto; }",
          attributes: {},
          children: mainRightNodes,
        }
      : null;

  let mainWrapChildren: HtmlNode[] = [];
  let mainWrapStyle =
    "display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 14px 0; position: relative;";

  if (isMenuLeft) {
    const leftCluster: HtmlNode[] = [];
    if (logoNode) leftCluster.push(logoNode);
    if (menuNode) leftCluster.push(menuNode);
    mainWrapChildren = [
      {
        tag: "div",
        text: "",
        class: "site-header__left",
        style:
          "display: flex; align-items: center; gap: 32px; flex-wrap: wrap;",
        attributes: {},
        children: leftCluster,
      },
      ...(actionsBlock ? [actionsBlock] : []),
    ];
  } else if (isCenteredLogo) {
    mainWrapStyle =
      "display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 20px; padding: 14px 0; position: relative; @media screen and (max-width: 991px) { display: flex; justify-content: space-between; }";
    if (menuNode) {
      menuNode.style = `${menuNode.style || ""} justify-self: start;`;
      mainWrapChildren.push(menuNode);
    } else {
      mainWrapChildren.push({
        tag: "div",
        text: "",
        class: "site-header__spacer",
        style: "",
        attributes: {},
        children: [],
      });
    }
    if (logoNode) {
      logoNode.style = `${logoNode.style || ""} justify-self: center;`;
      mainWrapChildren.push(logoNode);
    }
    if (actionsBlock) mainWrapChildren.push(actionsBlock);
  } else if (isMinimalDrawer) {
    const rightMinimal: HtmlNode[] = [];
    if (actionsBlock) rightMinimal.push(actionsBlock);
    if (menuNode) rightMinimal.push(menuNode);
    if (logoNode) mainWrapChildren.push(logoNode);
    if (rightMinimal.length > 0) {
      mainWrapChildren.push({
        tag: "div",
        text: "",
        class: "site-header__right-drawer",
        style: "display: flex; align-items: center; gap: 14px;",
        attributes: {},
        children: rightMinimal,
      });
    }
  } else {
    if (logoNode) mainWrapChildren.push(logoNode);
    if (menuNode) mainWrapChildren.push(menuNode);
    if (actionsBlock) mainWrapChildren.push(actionsBlock);
  }

  if (isFloatingPill) {
    mainWrapStyle = `display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 10px 22px; background: ${headerBg}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; box-shadow: ${t.shadow}; ${t.backdropCss} position: relative; box-sizing: border-box;`;
  }

  const mainContainer = cloneNodes([containerTpl])[0];
  mainContainer.children = [
    {
      tag: "div",
      text: "",
      class: "site-header__wrap",
      style: mainWrapStyle,
      attributes: {},
      children: mainWrapChildren,
    },
  ];

  headerChildren.push(mainContainer);
  headerNode.children = headerChildren;

  return [headerNode, ...scripts];
}
