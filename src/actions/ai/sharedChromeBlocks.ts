import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeConfig } from "./themeTokens";
import {
  asNodeChildren,
  cloneNodes,
  findNodeByClass,
  makeIconNode,
} from "./nodeHelpers";
import customSelectJson from "../../../public/json/sections/custom-select.json";
import socJson from "../../../public/json/soc.json";

const DEFAULT_LOGO_PATHS = [
  "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
  "M12 12l8-4.5M12 12v9M12 12 4 7.5",
];

/**
 * Builds a brand logo link (`<a>` with icon + brand text) shared by header & footer.
 */
export function buildBrandLogoNode(params: {
  brandName: string;
  logoSvgPaths?: string[];
  theme: ThemeConfig;
  classPrefix: "header" | "footer";
}): HtmlNode {
  const { brandName, logoSvgPaths, theme, classPrefix } = params;
  const t = theme.css!;
  const svgPaths =
    logoSvgPaths && logoSvgPaths.length > 0
      ? logoSvgPaths
      : DEFAULT_LOGO_PATHS;

  const iconWrapper = makeIconNode(
    svgPaths,
    22,
    `${classPrefix}__logo-icon svg-wrapper`,
  );
  iconWrapper.style = `display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 6px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0; box-sizing: border-box; svg { width: 100%; height: 100%; display: block; }`;

  return {
    tag: "a",
    text: "",
    class: `${classPrefix}__logo`,
    style: `display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: ${t.title}; font-family: ${t.fontDisplay}; flex-shrink: 0; transition: opacity 0.2s ease; &:hover { opacity: 0.85; }`,
    attributes: { href: "#top" },
    children: [
      iconWrapper,
      {
        tag: "span",
        text: brandName || "Brand",
        class: `${classPrefix}__logo-text`,
        style: `font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 700; line-height: ${t.lhHeading}; color: ${t.title}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; @media screen and (max-width: 479px) { font-size: 15px; }`,
        attributes: {},
        children: [],
      },
    ],
  };
}

/**
 * Builds a language switcher dropdown from `custom-select.json` for header or footer.
 */
export function buildLangSelectBlock(params: {
  languages: string[];
  theme: ThemeConfig;
  classPrefix: "lang-select" | "footer-lang";
  inputName: string;
  direction: "down" | "up";
  minWidthPx?: number;
  fallbackLanguages?: string[];
}): { node: HtmlNode; scripts: HtmlNode[] } {
  const {
    languages,
    theme,
    classPrefix,
    inputName,
    direction,
    minWidthPx = 74,
    fallbackLanguages = ["EN", "DE", "RU"],
  } = params;

  const t = theme.css!;
  const nodes = cloneNodes(customSelectJson);
  const root = nodes.find((n) => n.tag !== "script")!;
  const scripts = nodes.filter((n) => n.tag === "script");

  const langs = languages.length > 0 ? languages : fallbackLanguages;

  root.class = `${classPrefix} custom-select`;
  root.attributes = {};
  root.style = `--select-bg: ${t.surface}; --select-border: ${t.border}; --select-accent: ${t.primary}; --select-text: ${t.title}; --select-hover: ${t.accentSubtle}; position: relative; width: auto; min-width: ${minWidthPx}px; flex-shrink: 0; box-sizing: border-box; &._is-active .dropdown-button { border-color: ${t.primary}; } &._is-active .svg-select { transform: rotate(180deg); }`;

  const btn = findNodeByClass(root.children, "dropdown-button");
  if (btn) {
    btn.class = `${classPrefix}__btn dropdown-button`;
    btn.style = `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.surface}; color: ${t.title}; cursor: pointer; font-family: ${t.fontBody}; font-size: 13px; font-weight: 600; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`;

    const btnChildren = asNodeChildren(btn.children);
    const span = btnChildren.find((c) => c.tag === "span");
    if (span) span.text = langs[0];

    const hidden = btnChildren.find((c) => c.tag === "input");
    if (hidden) {
      hidden.attributes = {
        name: inputName,
        type: "hidden",
        value: langs[0],
      };
    }
  }

  const list = findNodeByClass(root.children, "dropdown-list");
  if (list) {
    list.class = `${classPrefix}__list dropdown-list`;
    const posCss =
      direction === "up"
        ? "left: 0; bottom: calc(100% + 6px); top: auto;"
        : "left: 0; top: calc(100% + 4px);";
    list.style = `position: absolute; ${posCss} margin: 0; padding: 4px 0; list-style: none; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; box-shadow: ${t.shadow}; background: ${t.surface}; ${t.backdropCss} width: 100%; min-width: ${minWidthPx}px; box-sizing: border-box; overflow: hidden; height: 0; opacity: 0; display: none; z-index: 120;`;
    list.children = langs.map((lang, idx) => ({
      tag: "li",
      text: lang,
      class:
        idx === 0
          ? `${classPrefix}__item dropdown-list__item _is-selected`
          : `${classPrefix}__item dropdown-list__item`,
      style: `padding: 6px 10px; cursor: pointer; font-family: ${t.fontBody}; font-size: 13px; font-weight: 500; color: ${t.title}; transition: background 0.15s ease, color 0.15s ease; user-select: none; &:hover, &._is-selected { background: ${t.accentSubtle}; color: ${t.primary}; }`,
      attributes: { "data-value": lang },
      children: [],
    }));
  }

  return { node: root, scripts };
}

/**
 * Builds social icon links from `soc.json` for header or footer.
 */
export function buildSocialsBlock(params: {
  theme: ThemeConfig;
  classPrefix: "header-soc" | "footer-soc";
  linkSizePx?: number;
  iconSizePx?: number;
  gapPx?: number;
}): HtmlNode {
  const {
    theme,
    classPrefix,
    linkSizePx = 32,
    iconSizePx = 15,
    gapPx = 8,
  } = params;
  const t = theme.css!;
  const socNode = cloneNodes(socJson)[0];
  socNode.class = `${classPrefix} soc`;
  socNode.style = `display: flex; align-items: center; gap: ${gapPx}px; list-style: none; margin: 0; padding: 0; flex-shrink: 0;`;

  for (const li of asNodeChildren(socNode.children)) {
    li.class = `${classPrefix}__item soc-item`;
    for (const a of asNodeChildren(li.children)) {
      a.class = `${classPrefix}__link soc-link`;
      a.style = `display: inline-flex; align-items: center; justify-content: center; width: ${linkSizePx}px; height: ${linkSizePx}px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.text}; text-decoration: none; transition: background 0.2s ease, color 0.2s ease; &:hover { background: ${t.primary}; color: ${t.onPrimary}; }`;
      const iconWrap = findNodeByClass(a.children, "svg-node-wrapper");
      if (iconWrap) {
        iconWrap.style = `display: inline-flex; align-items: center; justify-content: center; width: ${iconSizePx}px; height: ${iconSizePx}px; svg { width: 100%; height: 100%; display: block; }`;
      }
    }
  }

  return socNode;
}
