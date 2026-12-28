import type { HtmlNode } from "@/types/HtmlNode";
import { buildDualLayerThemeProxy, type ThemeConfig } from "../../themeTokens";
import { cloneNodes, mergeInlineStyleWithNested } from "../../nodeHelpers";
import {
  buildBrandLogoNode,
  buildLangSelectBlock,
  buildSocialsBlock,
} from "../../sharedChromeBlocks";
import {
  buildButtonsNodes,
  buildHeaderContactsNodes,
  buildHeaderMenuBlock,
  buildSearchBlock,
} from "./headerBlocks";
import type { HeaderAiPlan, HeaderBuilderOptions } from "./headerTypes";

import headerJson from "../../../../../public/json/header.json";
import containerJson from "../../../../../public/json/container.json";

export * from "./headerTypes";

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

  const contactNodes = buildHeaderContactsNodes(plan, options, dualTheme);
  const socialsNode = options.includeSocials
    ? buildSocialsBlock({ theme: dualTheme, classPrefix: "header-soc" })
    : null;

  let langNode: HtmlNode | null = null;
  if (options.includeLanguageSwitcher) {
    const langRes = buildLangSelectBlock({
      languages: plan.languages,
      theme: dualTheme,
      classPrefix: "lang-select",
      inputName: "lang",
      direction: "down",
      minWidthPx: 74,
      fallbackLanguages: ["EN", "DE", "RU"],
    });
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

  let buttonNodes: HtmlNode[] = [];
  if (options.buttonsCount > 0) {
    const btnRes = buildButtonsNodes(
      (plan.buttons || []).slice(0, options.buttonsCount),
      dualTheme,
    );
    buttonNodes = btnRes.nodes;
    scripts.push(...btnRes.scripts);
  }

  let menuNode: HtmlNode | null = null;
  if (options.includeMenu) {
    const menuRes = buildHeaderMenuBlock(plan, options, dualTheme);
    menuNode = menuRes.node;
    scripts.push(...menuRes.scripts);
  }

  const logoNode = options.includeLogo
    ? buildBrandLogoNode({
        brandName: plan.brandName,
        logoSvgPaths: plan.logoSvgPaths,
        theme: dualTheme,
        classPrefix: "header",
      })
    : null;

  if (logoNode && options.includeMenu) {
    logoNode.style = mergeInlineStyleWithNested(
      logoNode.style,
      "@media screen and (max-width: 1023px) { order: 1; }",
    );
  }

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
    topContainer.class = "container";
    topContainer.children = [
      {
        tag: "div",
        text: "",
        class: "site-header__top-wrap",
        style:
          "display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 0; flex-wrap: wrap;",
        attributes: {},
        children: [
          ...(topLeftNodes.length > 0
            ? [
                {
                  tag: "div",
                  text: "",
                  class: "site-header__contacts",
                  style:
                    "display: flex; align-items: center; gap: 18px; flex-wrap: wrap;",
                  attributes: {},
                  children: topLeftNodes,
                },
              ]
            : []),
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
      style: `width: 100%; border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.bg};${
        options.includeMenu
          ? " @media screen and (max-width: 1023px) { display: none; }"
          : ""
      }`,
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
            : "display: flex; align-items: center; gap: 12px; flex-wrap: wrap; @media screen and (max-width: 1023px) { margin-left: auto; }",
          attributes: {},
          children: mainRightNodes,
        }
      : null;

  let mainWrapChildren: HtmlNode[] = [];
  let mainWrapStyle =
    "display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 14px 0; position: relative; @media screen and (max-width: 479px) { gap: 10px; }";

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
          "display: flex; align-items: center; gap: 32px; flex-wrap: wrap; @media screen and (max-width: 1023px) { width: 100%; justify-content: space-between; flex-wrap: nowrap; }",
        attributes: {},
        children: leftCluster,
      },
      ...(actionsBlock ? [actionsBlock] : []),
    ];
  } else if (isCenteredLogo) {
    mainWrapStyle =
      "display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 20px; padding: 14px 0; position: relative; @media screen and (max-width: 1023px) { display: flex; justify-content: space-between; }";
    if (menuNode) {
      menuNode.style = mergeInlineStyleWithNested(
        menuNode.style,
        "justify-self: start;",
      );
      mainWrapChildren.push(menuNode);
    } else {
      mainWrapChildren.push({
        tag: "div",
        text: "",
        class: "site-header__spacer",
        style: "@media screen and (max-width: 1023px) { display: none; }",
        attributes: {},
        children: [],
      });
    }
    if (logoNode) {
      logoNode.style = mergeInlineStyleWithNested(
        logoNode.style,
        "justify-self: center;",
      );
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
        style:
          "display: flex; align-items: center; gap: 14px; @media screen and (max-width: 1023px) { margin-left: auto; }",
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
    mainWrapStyle = `display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 10px 22px; background: ${headerBg}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; box-shadow: ${t.shadow}; ${t.backdropCss} position: relative; box-sizing: border-box; @media screen and (max-width: 479px) { padding: 10px 14px; gap: 10px; }`;
  }

  const mainContainer = cloneNodes([containerTpl])[0];
  mainContainer.class = "container";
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