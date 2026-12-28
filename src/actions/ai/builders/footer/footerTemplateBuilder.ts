import type { HtmlNode } from "@/types/HtmlNode";
import { buildDualLayerThemeProxy, type ThemeConfig } from "../../themeTokens";
import { asNodeChildren, cloneNodes, findNodeByClass } from "../../nodeHelpers";
import {
  buildBrandLogoNode,
  buildLangSelectBlock,
  buildSocialsBlock,
} from "../../sharedChromeBlocks";
import {
  buildBackToTopButton,
  buildFooterContactsBlock,
  buildFooterMenuList,
  buildFooterNewsletterBlock,
} from "./footerBlocks";
import type { FooterAiPlan, FooterBuilderOptions } from "./footerTypes";

import footerJson from "../../../../../public/json/footer.json";
import containerJson from "../../../../../public/json/container.json";
import menuVerticalJson from "../../../../../public/json/features/menu-vertical.json";
import menuHorisontalJson from "../../../../../public/json/features/menu-horisontal.json";

export * from "./footerTypes";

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
  const containerNode = findNodeByClass(footerNode.children, "container");
  if (containerNode) {
    const containerTpl = cloneNodes(containerJson)[0];
    containerNode.class = "container";
    containerNode.style = containerTpl.style || containerNode.style;
  }
  const wrapNode = findNodeByClass(footerNode.children, "footer__wrap")!;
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

  const contactsBlock = buildFooterContactsBlock(plan, options, dualTheme);
  const socialsBlock = options.includeSocials
    ? buildSocialsBlock({ theme: dualTheme, classPrefix: "footer-soc" })
    : null;
  const logoNode = options.includeLogo
    ? buildBrandLogoNode({
        brandName: plan.brandName,
        logoSvgPaths: plan.logoSvgPaths,
        theme: dualTheme,
        classPrefix: "footer",
      })
    : null;

  let newsletterRes: { node: HtmlNode; scripts: HtmlNode[] } | null = null;
  if (options.newsletterMode !== "none") {
    newsletterRes = buildFooterNewsletterBlock(plan, options, dualTheme);
    pushUniqueScripts(newsletterRes.scripts);
  }

  let langNode: HtmlNode | null = null;
  if (options.includeLanguageSwitcher) {
    const langRes = buildLangSelectBlock({
      languages: plan.languages,
      theme: dualTheme,
      classPrefix: "footer-lang",
      inputName: "footer_lang",
      direction: "up",
      minWidthPx: 78,
      fallbackLanguages: ["EN", "DE", "FR"],
    });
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
      style: `display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 28px 32px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; ${t.backdropCss} flex-wrap: wrap; box-sizing: border-box; @media screen and (max-width: 479px) { padding: 20px 16px; gap: 16px; }`,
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
        buildFooterMenuList(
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
      const horizMenu = buildFooterMenuList(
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
        buildFooterMenuList(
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
        "display: grid; grid-template-columns: minmax(280px, 1.15fr) minmax(300px, 1.65fr); gap: 40px; align-items: start; @media screen and (max-width: 1023px) { grid-template-columns: 1fr; gap: 28px; }",
      attributes: {},
      children: [
        {
          tag: "div",
          text: "",
          class: "footer__split-card",
          style: `display: flex; flex-direction: column; align-items: flex-start; gap: 18px; padding: 28px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box; @media screen and (max-width: 479px) { padding: 20px 16px; }`,
          attributes: {},
          children: leftHighlight,
        },
        {
          tag: "div",
          text: "",
          class: "footer__split-cols",
          style:
            "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)); gap: 28px;",
          attributes: {},
          children: rightGridItems,
        },
      ],
    });
  } else if (options.layoutMode === "bento-cards") {
    const bentoCardStyle = `display: flex; flex-direction: column; align-items: flex-start; gap: 14px; padding: 22px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box; @media screen and (max-width: 479px) { padding: 18px 16px; }`;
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
          buildFooterMenuList(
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
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 16px; align-items: stretch;",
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
          buildFooterMenuList(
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
        style: `display: grid; grid-template-columns: ${desktopCols}; gap: 36px; align-items: start; @media screen and (max-width: 1023px) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; } @media screen and (max-width: 639px) { grid-template-columns: 1fr; gap: 24px; }`,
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
    const legalUl = buildFooterMenuList(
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
    for (const li of asNodeChildren(legalUl.children)) {
      for (const a of asNodeChildren(li.children)) {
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
