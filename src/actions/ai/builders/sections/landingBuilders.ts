import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type { ThemeConfig } from "../../themeTokens";
import {
  DEMO_AVATARS,
  DEMO_LOGOS,
  DEMO_POSTERS,
  DEMO_SCREENSHOTS,
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  makeButtonLinkNode,
  makeCardNode,
  makeHeadingNode,
  makeIconNode,
  makeModalTriggerBlock,
  makeParagraphNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  shouldUseActionModal,
  type SectionAiPlan,
  type SectionDisplayMode,
} from "./sectionHelpers";
import type { VisualDensity } from "../../../generatePageArchitectureAction";

import imgJson from "../../../../../public/json/img.json";
import socJson from "../../../../../public/json/soc.json";
import fildsetRatingJson from "../../../../../public/json/inputs/fildset-rating.json";
import cardsMoreJson from "../../../../../public/json/cards/cards-more.json";
import carouselJson from "../../../../../public/json/sliders/carousel.json";
import doubleSliderJson from "../../../../../public/json/sliders/double-slider.json";
import tabsJson from "../../../../../public/json/sections/tabs.json";
import tabsHorisontalJson from "../../../../../public/json/sections/tabs-horisontal.json";
import videoJson from "../../../../../public/json/sections/video.json";
import lookJson from "../../../../../public/json/sections/look.json";
import galleryJson from "../../../../../public/json/galleryes/gallery.json";
import galleryPopupJson from "../../../../../public/json/galleryes/gallery-popup.json";
import gallerySliderJson from "../../../../../public/json/galleryes/gallery-slider.json";
import gallerySliderPopupJson from "../../../../../public/json/galleryes/gallery-slider-popup.json";
import videoGallerySliderJson from "../../../../../public/json/galleryes/video-gallery-slider.json";

const PORTFOLIO_IMAGES = [...DEMO_SCREENSHOTS, ...DEMO_POSTERS];

export interface BuiltSectionContent {
  node: HtmlNode;
  scripts: HtmlNode[];
  isStandaloneSection?: boolean;
}

export function styleSliderNavArrows(
  root: HtmlNode,
  theme: ThemeConfig,
  prefix: string,
): void {
  const t = theme.css!;
  const arrowRadius = t.radiusBtn === "0px" ? "0px" : "50%";
  const baseArrowStyle = `width: 40px !important; height: 40px !important; margin-top: 0 !important; display: flex !important; align-items: center; justify-content: center; border-radius: ${arrowRadius}; background: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; cursor: pointer; transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease; &:hover { background: ${t.primary}; color: ${t.onPrimary}; border-color: ${t.primary}; }`;
  const hideSwiperAfter =
    "&::after { display: none !important; content: none !important; }";
  const afterArrowSizing =
    "--swiper-navigation-size: 16px; &::after { font-size: 16px !important; line-height: 1 !important; }";
  const iconStyle =
    "display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; line-height: 0; pointer-events: none; svg { width: 100% !important; height: 100% !important; display: block; }";

  function styleArrowIcon(node: HtmlNode, iconClass: string) {
    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    if (
      classes.includes("svg-wrapper") ||
      (node.tag || "").toLowerCase() === "i"
    ) {
      const rest = classes.filter(
        (c) => c !== iconClass && c !== "svg-wrapper",
      );
      node.class = [iconClass, "svg-wrapper", ...rest].join(" ");
      node.style = iconStyle;
      for (const ch of node.children || []) {
        if ((ch.tag || "").toLowerCase() === "svg") {
          ch.style =
            "width: 100% !important; height: 100% !important; display: block;";
        }
      }
      return;
    }
    if ((node.tag || "").toLowerCase() === "svg") {
      node.style =
        "width: 20px !important; height: 20px !important; display: block;";
      return;
    }
    for (const ch of node.children || []) {
      styleArrowIcon(ch, iconClass);
    }
  }

  function walk(node: HtmlNode) {
    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    const isPrev = classes.some(
      (c) =>
        c === "swiper-button-prev" ||
        c.endsWith("__prev") ||
        c.endsWith("-prev"),
    );
    const isNext = classes.some(
      (c) =>
        c === "swiper-button-next" ||
        c.endsWith("__next") ||
        c.endsWith("-next"),
    );

    if (isPrev || isNext) {
      const primary = isPrev ? `${prefix}__prev` : `${prefix}__next`;
      const rest = classes.filter((c) => c !== primary);
      node.class = [primary, ...rest].join(" ");

      const existingStyle = node.style || "";
      const isStaticOrRelative = /position\s*:\s*(?:static|relative)/i.test(
        existingStyle,
      );
      const hasTransform = /\btransform\s*:/i.test(existingStyle);
      const hasTopOrBottom = /\b(?:top|bottom)\s*:/i.test(existingStyle);
      const hasTop50 = /\btop\s*:\s*50%/i.test(existingStyle);

      const positionFix = isStaticOrRelative
        ? "top: auto; left: auto; right: auto; bottom: auto;"
        : !hasTransform && (!hasTopOrBottom || hasTop50)
          ? "top: 50%; transform: translateY(-50%);"
          : "";

      const hasInnerSvg = Boolean(findNodeByTag(node.children || [], "svg"));
      if (hasInnerSvg) {
        node.style = mergeInlineStyleWithNested(
          node.style,
          `${positionFix} ${baseArrowStyle} ${hideSwiperAfter}`,
        );
        for (const ch of node.children || []) {
          styleArrowIcon(ch, `${prefix}__arrow-icon`);
        }
      } else {
        node.style = mergeInlineStyleWithNested(
          node.style,
          `${positionFix} ${baseArrowStyle} ${afterArrowSizing}`,
        );
      }
      return;
    }

    for (const ch of node.children || []) {
      walk(ch);
    }
  }

  walk(root);
}

function makeRatingFieldset(ratingValue: number, theme: ThemeConfig): HtmlNode {
  const t = theme.css!;
  const root = cloneNodes(fildsetRatingJson)[0];
  const uid = makeUid("rate");
  const clamped = Math.max(1, Math.min(5, Math.round(ratingValue || 5)));

  root.class = "field-rating ai-ratings__stars";
  root.style = `--rating-active: ${t.warning}; --rating-hover: color-mix(in srgb, var(--rating-active) 60%, ${t.surface}); --rating-empty: ${t.border}; position: relative; font-size: 24px; margin: 0; padding: 0; border: none; display: inline-flex; flex-direction: row-reverse; overflow: hidden; column-gap: 4px; label { cursor: pointer; z-index: 4; padding: 0; width: 20px; height: 26px; &:hover svg, &:hover ~ label svg { fill: var(--rating-hover) !important; stroke: var(--rating-hover) !important; } svg { display: block; transition: fill 0.2s ease, stroke 0.2s ease; fill: var(--rating-empty); stroke: var(--rating-empty); height: 100%; width: 100%; pointer-events: none; } } input { position: absolute !important; top: 0; left: 0 !important; width: 1px !important; height: 1px !important; opacity: 0 !important; pointer-events: none !important; &:checked + label svg, &:checked + label ~ label svg { fill: var(--rating-active) !important; stroke: var(--rating-active) !important; } }`;

  const children = root.children || [];
  let currentStar = 5;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.tag === "input") {
      const starId = `${uid}-${currentStar}`;
      ch.attributes = {
        id: starId,
        name: uid,
        type: "radio",
        value: String(currentStar),
        ...(currentStar === clamped ? { checked: "checked" } : {}),
      };
    } else if (ch.tag === "label") {
      const starId = `${uid}-${currentStar}`;
      ch.attributes = { for: starId };
      currentStar -= 1;
    }
  }

  return root;
}

function getCountUpAttrs(
  rawValue: string,
  enabled: boolean,
): Record<string, string> {
  if (!enabled || !/\d/.test(rawValue)) return {};
  return { "data-countup": rawValue };
}

export function buildStatsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
  displayMode: SectionDisplayMode = "default",
  countUpStats = false,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);

  if (displayMode === "kpi-strip") {
    const stripItems = items.slice(0, 4);
    const colsCount = Math.max(2, stripItems.length);

    const stripNode: HtmlNode = {
      tag: "div",
      text: "",
      class: "ai-stats__strip",
      style: "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr)); width: 100%; border-top: " + t.borderWidth + " solid " + t.border + "; border-bottom: " + t.borderWidth + " solid " + t.border + ";",
      attributes: {},
      children: stripItems.map((item, idx) => {
        const valText = item.metricValue || item.price || item.title;
        return {
          tag: "div",
          text: "",
          class: "ai-stats__strip-item",
          style: `padding: 28px 24px; box-sizing: border-box; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; ${
            idx < stripItems.length - 1
              ? `border-right: ${t.borderWidth} solid ${t.border};`
              : ""
          } @media (max-width: 1023px) { border-right: none; border-bottom: ${t.borderWidth} solid ${t.border}; &:last-child { border-bottom: none; } }`,
          attributes: {},
          children: [
            ...(item.tag
              ? [
                  {
                    tag: "span",
                    text: item.tag,
                    class: "ai-stats__strip-tag",
                    style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: ${t.text};`,
                    attributes: {},
                    children: [],
                  },
                ]
              : []),
            {
              tag: "div",
              text: valText,
              class: "ai-stats__strip-value",
              style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; color: ${t.primary}; letter-spacing: -0.02em; @media (max-width: 767px) { font-size: ${t.sizeH1}; }`,
              attributes: getCountUpAttrs(valText, countUpStats),
              children: [],
            },
            makeHeadingNode(
              "h3",
              item.metricLabel || item.title,
              "ai-stats__label",
              `margin: 4px 0 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "ai-stats__desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ],
        };
      }),
    };

    return { node: stripNode, scripts: [] };
  }

  if (displayMode === "spotlight" && items.length >= 2) {
    const heroItem = items[0];
    const heroValText =
      heroItem.metricValue || heroItem.price || heroItem.title;
    const sideItems = items.slice(1, 5);
    const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-2px); border-color: ${t.primary}; }`;

    const mainCard = makeCardNode(
      "ai-stats__spotlight-main",
      `background: linear-gradient(155deg, color-mix(in srgb, ${t.primary} 9%, ${t.surface}), ${t.surface}); border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radius}; padding: 34px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; gap: 18px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
    );
    mainCard.children = [
      {
        tag: "div",
        text: "",
        class: "ai-stats__top",
        style:
          "display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 12px;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: heroItem.tag || "Key Metric",
            class: "ai-stats__strip-tag",
            style: `padding: 4px 10px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
            attributes: {},
            children: [],
          },
          {
            tag: "div",
            text: "",
            class: "ai-stats__icon-box",
            style: `display: inline-flex; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; flex-shrink: 0;`,
            attributes: {},
            children: [
              makeIconNode(
                heroItem.svgPaths || [
                  "M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941",
                ],
                20,
                "ai-stats__icon svg-wrapper",
              ),
            ],
          },
        ],
      },
      {
        tag: "div",
        text: heroValText,
        class: "ai-stats__spotlight-value",
        style: `font-family: ${t.fontDisplay}; font-size: calc(${t.sizeDisplay} * 1.15); line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; color: ${t.primary}; letter-spacing: -0.02em;`,
        attributes: getCountUpAttrs(heroValText, countUpStats),
        children: [],
      },
      {
        tag: "div",
        text: "",
        class: "ai-stats__body",
        style: "display: flex; flex-direction: column; gap: 6px;",
        attributes: {},
        children: [
          makeHeadingNode(
            "h3",
            heroItem.metricLabel || heroItem.title,
            "ai-stats__label",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            heroItem.description,
            "ai-stats__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
        ],
      },
    ];

    const sideCol: HtmlNode = {
      tag: "div",
      text: "",
      class: "ai-stats__spotlight-side",
      style: "display: flex; flex-direction: column; gap: 14px; width: 100%;",
      attributes: {},
      children: sideItems.map((item) => {
        const valText = item.metricValue || item.price || item.title;
        const card = makeCardNode(
          "ai-stats__card",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px 24px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; box-shadow: ${t.shadow}; ${t.backdropCss} ${hoverCss}`,
        );
        card.children = [
          {
            tag: "div",
            text: "",
            class: "ai-stats__body",
            style:
              "display: flex; flex-direction: column; gap: 4px; flex: 1 1 200px;",
            attributes: {},
            children: [
              makeHeadingNode(
                "h3",
                item.metricLabel || item.title,
                "ai-stats__label",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
              ),
              makeParagraphNode(
                item.description,
                "ai-stats__desc",
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ],
          },
          {
            tag: "div",
            text: valText,
            class: "ai-stats__value",
            style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; color: ${t.primary}; flex-shrink: 0;`,
            attributes: getCountUpAttrs(valText, countUpStats),
            children: [],
          },
        ];
        return card;
      }),
    };

    return {
      node: {
        tag: "div",
        text: "",
        class: "ai-stats__spotlight",
        style:
          "display: grid; grid-template-columns: minmax(280px, 1fr) minmax(300px, 1.15fr); gap: 20px; width: 100%; align-items: stretch; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
        attributes: {},
        children: [mainCard, sideCol],
      },
      scripts: [],
    };
  }

  const isBento = layoutVariant === "bento";
  const isAlternating = layoutVariant === "alternating";
  const isStacked = isAlternating || layoutVariant === "sticky-sidebar";
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;

  const serviceScripts: HtmlNode[] = [];
  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-stats__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
      : isStacked
        ? "display: flex; flex-direction: column; gap: 14px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 18px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const isWide = isBento && (idx === 0 || idx === 3);
      const valText = item.metricValue || item.price || item.title;
      const card = makeCardNode(
        isWide ? "ai-stats__card--wide ai-stats__card" : "ai-stats__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: ${isAlternating ? "row" : "column"}; ${isAlternating ? "align-items: center; justify-content: space-between; flex-wrap: wrap;" : "align-items: flex-start;"} gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss} ${hoverCss}${isWide ? " grid-column: span 2; @media (max-width: 1023px) { grid-column: span 1; }" : ""}`,
      );

      const topBlock: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-stats__top",
        style: isAlternating
          ? "display: flex; align-items: center; gap: 12px; flex-shrink: 0;"
          : "display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 10px;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: valText,
            class: "ai-stats__value",
            style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH1}; line-height: 1.05; font-weight: 800; font-variant-numeric: tabular-nums; color: ${t.primary};`,
            attributes: getCountUpAttrs(valText, countUpStats),
            children: [],
          },
          {
            tag: "div",
            text: "",
            class: "ai-stats__icon-box",
            style: `display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0;`,
            attributes: {},
            children: [
              makeIconNode(
                item.svgPaths || [
                  "M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941",
                ],
                19,
                "ai-stats__icon svg-wrapper",
              ),
            ],
          },
        ],
      };

      const labelNode = makeHeadingNode(
        "h3",
        item.metricLabel || item.title,
        "ai-stats__label",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
      );
      const descNode = makeParagraphNode(
        item.description,
        "ai-stats__desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
      );

      card.children = isAlternating
        ? [
            topBlock,
            {
              tag: "div",
              text: "",
              class: "ai-stats__body",
              style:
                "display: flex; flex-direction: column; gap: 4px; flex: 1 1 220px;",
              attributes: {},
              children: [labelNode, descNode],
            },
          ]
        : [topBlock, labelNode, descNode];

      return card;
    }),
  };

  return { node: grid, scripts: serviceScripts };
}

export function buildRatingsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const isBento = layoutVariant === "bento";
  const isAlternating = layoutVariant === "alternating";
  const isStacked = isAlternating || layoutVariant === "sticky-sidebar";
  const items = plan.items.slice(0, 6);
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;

  const serviceScripts: HtmlNode[] = [];
  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-ratings__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
      : isStacked
        ? "display: flex; flex-direction: column; gap: 14px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr)); gap: 18px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const isWide = isBento && idx === 0;
      const card = makeCardNode(
        isWide ? "ai-ratings__card--wide ai-ratings__card" : "ai-ratings__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px; box-sizing: border-box; display: flex; flex-direction: ${isAlternating ? "row" : "column"}; ${isAlternating ? "align-items: center; justify-content: space-between; flex-wrap: wrap;" : "align-items: flex-start;"} gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss} ${hoverCss}${isWide ? " grid-column: span 2; @media (max-width: 1023px) { grid-column: span 1; }" : ""}`,
      );

      const ratingScore = Number.parseFloat(item.metricValue || "5") || 5;

      const headNode: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-ratings__head",
        style: isAlternating
          ? "display: flex; align-items: center; gap: 10px; flex-shrink: 0;"
          : "display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 10px;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ai-ratings__brand",
            style:
              "display: flex; align-items: center; gap: 10px; min-width: 0;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: "",
                class: "ai-ratings__logo-wrap",
                style: `width: 28px; height: 28px; padding: 4px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; box-sizing: border-box;`,
                attributes: {},
                children: [
                  {
                    tag: "img",
                    text: "",
                    class: "ai-ratings__logo",
                    style:
                      "width: 100%; height: 100%; object-fit: contain; display: block;",
                    attributes: {
                      src: DEMO_LOGOS[idx % DEMO_LOGOS.length],
                      alt: item.badge || item.title,
                    },
                    children: [],
                  },
                ],
              },
              {
                tag: "span",
                text: item.badge || item.title,
                class: "ai-ratings__platform",
                style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
                attributes: {},
                children: [],
              },
            ],
          },
          {
            tag: "span",
            text: item.metricValue || "4.9 / 5",
            class: "ai-ratings__score",
            style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 700;`,
            attributes: {},
            children: [],
          },
        ],
      };

      const starsNode = makeRatingFieldset(ratingScore, theme);
      const descNode = makeParagraphNode(
        item.description,
        "ai-ratings__desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
      );

      card.children = [headNode, starsNode, descNode];
      return card;
    }),
  };

  return { node: grid, scripts: serviceScripts };
}

export function buildServicesContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 9);

  if (displayMode === "load-more") {
    const rawNodes = cloneNodes(cardsMoreJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = `cards-more ai-services ${t.themeClass}`.trim();
    root.style = mergeInlineStyleWithNested(
      root.style,
      `${t.rootVarsDecl} background-color: ${t.bg}; color: ${t.title}; padding: 72px 0px; width: 100%; position: relative; font-family: ${t.fontBody}; box-sizing: border-box;`,
    );

    const titleEl = findNodeByClass(root.children || [], "cards-more__title");
    if (titleEl) {
      titleEl.text = plan.title;
      titleEl.style = mergeInlineStyleWithNested(
        titleEl.style,
        `color: ${t.title}; font-family: ${t.fontDisplay};`,
      );
    }

    const listEl = findNodeByClass(root.children || [], "cards-more__list");
    const tplCard = listEl?.children?.[0]
      ? cloneNodes([listEl.children[0]])[0]
      : makeCardNode("card-more", "");

    if (listEl) {
      listEl.children = items.map((item, idx) => {
        const card = cloneNodes([tplCard])[0];
        card.class = idx >= 6 ? "card-more _is-hidden" : "card-more";
        card.style = mergeInlineStyleWithNested(
          card.style,
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; color: ${t.title}; box-shadow: ${t.shadow}; ${t.backdropCss}`,
        );

        const imgEl = findNodeByTag(card.children || [], "img");
        if (imgEl) {
          imgEl.attributes = {
            src: PORTFOLIO_IMAGES[idx % PORTFOLIO_IMAGES.length],
            alt: item.title,
          };
        }

        const contentEl = findNodeByClass(card.children || [], "card__content");
        if (contentEl) {
          contentEl.style =
            "display: flex; flex-direction: column; gap: 8px; flex: 1;";
          const ctaLabel =
            item.ctaLabel || plan.primaryButtonLabel || "Learn more";
          const ctaHref = item.ctaHref || "#contact";
          let cta: HtmlNode;
          if (shouldUseActionModal(ctaLabel, ctaHref)) {
            const modalRes = makeModalTriggerBlock({
              label: ctaLabel,
              modalTitle: item.title,
              modalText: item.description,
              submitLabel: ctaLabel,
              className: "ai-services__cta",
              variant: "primary",
              containerStyle: "margin-top: auto;",
              theme,
            });
            cta = modalRes.node;
            scripts.push(...modalRes.scripts);
          } else {
            cta = makeButtonLinkNode(
              ctaLabel,
              ctaHref,
              "ai-services__cta",
              "primary",
              theme,
            );
            cta.style = mergeInlineStyleWithNested(
              cta.style,
              "margin-top: auto;",
            );
          }

          contentEl.children = [
            {
              tag: "div",
              text: "",
              class: "ai-services__meta",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text:
                    item.tag ||
                    item.badge ||
                    `Service ${String(idx + 1).padStart(2, "0")}`,
                  class: "ai-services__badge",
                  style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary};`,
                  attributes: {},
                  children: [],
                },
                ...(item.price
                  ? [
                      {
                        tag: "span",
                        text: item.price,
                        class: "ai-services__price",
                        style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.title};`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
              ],
            },
            makeHeadingNode(
              "h3",
              item.title,
              "ai-services__card-title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "ai-services__card-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            cta,
          ];
        }

        return card;
      });
    }

    const moreBtn = findNodeByClass(root.children || [], "cards-more__btn");
    if (moreBtn) {
      if (items.length <= 6) {
        moreBtn.style = mergeInlineStyleWithNested(
          moreBtn.style,
          "display: none;",
        );
      } else {
        moreBtn.style = mergeInlineStyleWithNested(
          moreBtn.style,
          `background: ${t.primary}; color: ${t.onPrimary}; border-radius: ${t.radiusBtn}; font-family: ${t.fontBody};`,
        );
      }
    }

    return { node: root, scripts, isStandaloneSection: true };
  }

  if (displayMode === "carousel") {
    const rawNodes = cloneNodes(carouselJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = `carousel-section ai-services-carousel ${t.themeClass}`.trim();
    root.style = mergeInlineStyleWithNested(
      root.style,
      `${t.rootVarsDecl} --swiper-theme-color: ${t.primary}; --swiper-navigation-color: ${t.primary}; --swiper-pagination-color: ${t.primary}; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`,
    );

    const titleEl = findNodeByClass(root.children || [], "carousel__title");
    if (titleEl) {
      titleEl.text = plan.title;
      titleEl.style = mergeInlineStyleWithNested(
        titleEl.style,
        `color: ${t.title}; font-family: ${t.fontDisplay};`,
      );
    }
    const textEl = findNodeByClass(root.children || [], "carousel__text");
    if (textEl) {
      textEl.text = plan.subtitle;
      textEl.style = mergeInlineStyleWithNested(
        textEl.style,
        `color: ${t.text}; font-family: ${t.fontBody};`,
      );
    }

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    if (wrapper) {
      const tplSlide = wrapper.children?.[0];
      wrapper.children = items.map((item, idx) => {
        const slide = tplSlide
          ? cloneNodes([tplSlide])[0]
          : {
              tag: "div",
              text: "",
              class: "swiper-slide swiper-slide--carousel",
              style:
                "padding: 24px 16px 36px; box-sizing: border-box; height: auto;",
              attributes: {},
              children: [],
            };

        const cardBody =
          findNodeByClass(slide.children || [], "carousel__card") ||
          findNodeByClass(slide.children || [], "slide-content");
        if (cardBody) {
          cardBody.style = mergeInlineStyleWithNested(
            cardBody.style,
            `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 12px;`,
          );
          const ctaLabel = item.ctaLabel || plan.primaryButtonLabel || "Order";
          const ctaHref = item.ctaHref || "#contact";
          let cta: HtmlNode;
          if (shouldUseActionModal(ctaLabel, ctaHref)) {
            const modalRes = makeModalTriggerBlock({
              label: ctaLabel,
              modalTitle: item.title,
              modalText: item.description,
              submitLabel: ctaLabel,
              className: "ai-services__cta",
              variant: "secondary",
              containerStyle: "margin-top: auto;",
              theme,
            });
            cta = modalRes.node;
            scripts.push(...modalRes.scripts);
          } else {
            cta = makeButtonLinkNode(
              ctaLabel,
              ctaHref,
              "ai-services__cta",
              "secondary",
              theme,
            );
            cta.style = mergeInlineStyleWithNested(
              cta.style,
              "margin-top: auto;",
            );
          }

          cardBody.children = [
            {
              tag: "div",
              text: "",
              class: "ai-services__meta",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
              attributes: {},
              children: [
                makeIconNode(
                  item.svgPaths || ["M13 10V3L4 14h7v7l9-11h-7Z"],
                  20,
                  "ai-services__icon svg-wrapper",
                ),
                {
                  tag: "span",
                  text:
                    item.price ||
                    item.badge ||
                    String(idx + 1).padStart(2, "0"),
                  class: "ai-services__price",
                  style: `font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.primary};`,
                  attributes: {},
                  children: [],
                },
              ],
            },
            makeHeadingNode(
              "h3",
              item.title,
              "ai-services__card-title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "ai-services__card-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            cta,
          ];
        }

        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "ai-services-carousel");
    return { node: root, scripts, isStandaloneSection: true };
  }

  const isBento = layoutVariant === "bento";
  const isAlternating = layoutVariant === "alternating";
  const isStacked = isAlternating || layoutVariant === "sticky-sidebar";
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;

  const serviceScripts: HtmlNode[] = [];
  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-services__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
      : isStacked
        ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.slice(0, 6).map((item, idx) => {
      const isWide = isBento && (idx === 0 || idx === 3);
      const card = makeCardNode(
        isWide
          ? "ai-services__card--wide ai-services__card"
          : "ai-services__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: ${isAlternating ? "row" : "column"}; ${isAlternating ? "align-items: center; justify-content: space-between; flex-wrap: wrap;" : ""} gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss} ${hoverCss}${isWide ? " grid-column: span 2; @media (max-width: 1023px) { grid-column: span 1; }" : ""}`,
      );

      const topRow: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-services__card-top",
        style: isAlternating
          ? "display: flex; align-items: center; gap: 12px; flex-shrink: 0;"
          : "display: flex; align-items: center; justify-content: space-between; gap: 12px;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ai-services__icon-box",
            style: `display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0;`,
            attributes: {},
            children: [
              makeIconNode(
                item.svgPaths || ["M13 10V3L4 14h7v7l9-11h-7Z"],
                20,
                "ai-services__icon svg-wrapper",
              ),
            ],
          },
          {
            tag: "span",
            text: item.price || item.badge || String(idx + 1).padStart(2, "0"),
            class: "ai-services__price-badge",
            style: `padding: 4px 10px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 700; white-space: nowrap;`,
            attributes: {},
            children: [],
          },
        ],
      };

      const titleNode = makeHeadingNode(
        "h3",
        item.title,
        "ai-services__card-title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
      );
      const descNode = makeParagraphNode(
        item.description,
        "ai-services__card-desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
      );

      const bulletsNode: HtmlNode | null =
        Array.isArray(item.bullets) && item.bullets.length > 0
          ? {
              tag: "ul",
              text: "",
              class: "ai-services__list",
              style:
                "list-style: none; margin: 2px 0 4px; padding: 0; display: flex; flex-direction: column; gap: 6px;",
              attributes: {},
              children: item.bullets.slice(0, 4).map((b) => ({
                tag: "li",
                text: `✓ ${b}`,
                class: "ai-services__list-item",
                style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
                attributes: {},
                children: [],
              })),
            }
          : null;

      const ctaLabel =
        item.ctaLabel || plan.primaryButtonLabel || "Book Service";
      const ctaHref = item.ctaHref || "#contact";
      let cta: HtmlNode;
      if (shouldUseActionModal(ctaLabel, ctaHref)) {
        const modalRes = makeModalTriggerBlock({
          label: ctaLabel,
          modalTitle: item.title,
          modalText: item.description,
          submitLabel: ctaLabel,
          className: "ai-services__cta",
          variant: "secondary",
          containerStyle: !isAlternating ? "margin-top: auto;" : undefined,
          theme,
        });
        cta = modalRes.node;
        serviceScripts.push(...modalRes.scripts);
      } else {
        cta = makeButtonLinkNode(
          ctaLabel,
          ctaHref,
          "ai-services__cta",
          "secondary",
          theme,
        );
        if (!isAlternating) {
          cta.style = mergeInlineStyleWithNested(
            cta.style,
            "margin-top: auto;",
          );
        }
      }

      card.children = isAlternating
        ? [
            topRow,
            {
              tag: "div",
              text: "",
              class: "ai-services__card-body",
              style:
                "display: flex; flex-direction: column; gap: 6px; flex: 1 1 260px;",
              attributes: {},
              children: [
                titleNode,
                descNode,
                ...(bulletsNode ? [bulletsNode] : []),
              ],
            },
            cta,
          ]
        : [
            topRow,
            titleNode,
            descNode,
            ...(bulletsNode ? [bulletsNode] : []),
            cta,
          ];

      return card;
    }),
  };

  return { node: grid, scripts: serviceScripts };
}

export function buildStepsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const isTimeline =
    layoutVariant === "alternating" || layoutVariant === "sticky-sidebar";
  const isBento = layoutVariant === "bento";
  const items = plan.items.slice(0, 6);
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;

  const serviceScripts: HtmlNode[] = [];
  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-steps__grid",
    style: isTimeline
      ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
      : isBento
        ? "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 767px) { grid-template-columns: 1fr; }"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const card = makeCardNode(
        "ai-steps__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: ${isTimeline ? "row" : "column"}; ${isTimeline ? "align-items: flex-start; gap: 18px;" : "gap: 14px;"} box-shadow: ${t.shadow}; ${t.backdropCss} ${hoverCss}`,
      );

      const stepHeader: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-steps__top",
        style: isTimeline
          ? "display: flex; align-items: center; gap: 8px; flex-shrink: 0;"
          : "display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 8px;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: item.badge || String(idx + 1).padStart(2, "0"),
            class: "ai-steps__num",
            style: `display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontMono}; font-size: ${t.sizeBody}; font-weight: 800; flex-shrink: 0;`,
            attributes: {},
            children: [],
          },
          ...(item.tag && !isTimeline
            ? [
                {
                  tag: "span",
                  text: item.tag,
                  class: "ai-steps__tag",
                  style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
        ],
      };

      const body: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-steps__body",
        style: "display: flex; flex-direction: column; gap: 6px;",
        attributes: {},
        children: [
          makeHeadingNode(
            "h3",
            item.title,
            "ai-steps__card-title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            item.description,
            "ai-steps__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
        ],
      };

      card.children = [stepHeader, body];
      return card;
    }),
  };

  return { node: grid, scripts: serviceScripts };
}

export function buildTabsContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  density: VisualDensity,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 5);

  const buildPaneBody = (
    item: SectionAiPlan["items"][number],
    idx: number,
  ): HtmlNode[] => {
    const copyNodes: HtmlNode[] = [
      ...(item.tag || item.highlightStat
        ? [
            {
              tag: "span",
              text: item.highlightStat || item.tag || "",
              class: "ai-tabs__pane-tag",
              style: `align-self: flex-start; padding: 4px 10px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700;`,
              attributes: {},
              children: [],
            },
          ]
        : []),
      makeHeadingNode(
        "h3",
        item.title,
        "ai-tabs__pane-title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
      ),
      makeParagraphNode(
        item.description,
        "ai-tabs__pane-desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
      ),
      ...(Array.isArray(item.bullets) && item.bullets.length > 0
        ? [
            {
              tag: "ul",
              text: "",
              class: "ai-tabs__bullets",
              style:
                "list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px;",
              attributes: {},
              children: item.bullets.slice(0, 4).map((b) => ({
                tag: "li",
                text: `✓ ${b}`,
                class: "ai-tabs__bullet",
                style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title}; font-weight: 500;`,
                attributes: {},
                children: [],
              })),
            },
          ]
        : []),
    ];

    if (density === "clean") return copyNodes;

    return [
      {
        tag: "div",
        text: "",
        class: "ai-tabs__pane-grid",
        style:
          "display: grid; grid-template-columns: minmax(220px, 1.1fr) minmax(200px, 0.9fr); gap: 24px; align-items: center; @media (max-width: 767px) { grid-template-columns: 1fr; }",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ai-tabs__pane-copy",
            style: "display: flex; flex-direction: column; gap: 10px;",
            attributes: {},
            children: copyNodes,
          },
          {
            tag: "div",
            text: "",
            class: "ai-tabs__pane-media",
            style: `border-radius: calc(${t.radius} * 0.75); overflow: hidden; border: ${t.borderWidth} solid ${density === "maximal" ? `color-mix(in srgb, ${t.primary} 40%, ${t.border})` : t.border}; background: ${t.surfaceAlt}; height: ${density === "maximal" ? "260px" : "210px"};${density === "maximal" ? ` box-shadow: 0 8px 20px -6px color-mix(in srgb, ${t.primary} 18%, rgba(0,0,0,0.18));` : ""}`,
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "ai-tabs__pane-img",
                style:
                  "width: 100%; height: 100%; object-fit: cover; display: block;",
                attributes: {
                  src: DEMO_SCREENSHOTS[idx % DEMO_SCREENSHOTS.length],
                  alt: item.title,
                },
                children: [],
              },
            ],
          },
        ],
      },
    ];
  };

  if (displayMode === "tabs-side") {
    const rawNodes = cloneNodes(tabsHorisontalJson);
    const rootWrapper = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    rootWrapper.class = `ai-tabs-side ${rootWrapper.class || ""}`.trim();
    rootWrapper.style = mergeInlineStyleWithNested(
      rootWrapper.style,
      `color: ${t.title}; font-family: ${t.fontBody};`,
    );

    const tabsG = findNodeByClass(rootWrapper.children || [], "tabsG")!;
    const nav = findNodeByClass(tabsG.children || [], "tabsG__nav")!;
    const content = findNodeByClass(tabsG.children || [], "tabsG__content")!;
    const tplBtn = nav.children?.[0] ? cloneNodes([nav.children[0]])[0] : null;

    nav.class = "ai-tabs-side__nav tabsG__nav";
    content.class = "ai-tabs-side__content tabsG__content";
    content.style = mergeInlineStyleWithNested(
      content.style,
      `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; color: ${t.title}; box-shadow: ${t.shadow}; ${t.backdropCss}`,
    );

    nav.children = items.map((item, idx) => {
      const btn = tplBtn
        ? cloneNodes([tplBtn])[0]
        : {
            tag: "button",
            text: item.title,
            class: "tabsG__btn",
            style: "",
            attributes: { type: "button" },
            children: [],
          };
      btn.text = item.title;
      btn.class =
        idx === 0
          ? "ai-tabs-side__btn tabsG__btn _is-active"
          : "ai-tabs-side__btn tabsG__btn";
      const hasIcon = Boolean(item.svgPaths?.length);
      btn.style = mergeInlineStyleWithNested(
        btn.style,
        `${hasIcon ? "display: flex; align-items: center; justify-content: space-between; gap: 10px; " : ""}font-family: ${t.fontBody}; color: ${t.title}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; &._is-active { background: ${t.primary}; color: ${t.onPrimary}; border-color: ${t.primary}; }`,
      );
      btn.children = item.svgPaths?.length
        ? [makeIconNode(item.svgPaths, 18, "ai-tabs-side__icon svg-wrapper")]
        : [];
      return btn;
    });

    content.children = items.map((item, idx) => ({
      tag: "div",
      text: "",
      class:
        idx === 0
          ? "ai-tabs-side__pane tabsG__pane _is-active"
          : "ai-tabs-side__pane tabsG__pane",
      style: "",
      attributes: {},
      children: buildPaneBody(item, idx),
    }));

    return { node: rootWrapper, scripts };
  }

  const rawNodes = cloneNodes(tabsJson);
  const tabsRoot = normalizeLegacyTemplateVars(
    rawNodes.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = rawNodes.filter((n) => n.tag === "script");

  tabsRoot.class = `ai-tabs ${tabsRoot.class || "tabs"}`.trim();
  tabsRoot.style = mergeInlineStyleWithNested(
    tabsRoot.style,
    `color: ${t.title}; font-family: ${t.fontBody};`,
  );

  const nav = findNodeByClass(tabsRoot.children || [], "tabs__nav")!;
  const content = findNodeByClass(tabsRoot.children || [], "tabs__content")!;
  const tplBtn = nav.children?.[0] ? cloneNodes([nav.children[0]])[0] : null;
  const tplPane = content.children?.[0]
    ? cloneNodes([content.children[0]])[0]
    : null;

  nav.class = "ai-tabs__nav tabs__nav";
  content.class = "ai-tabs__content tabs__content";

  nav.children = items.map((item, idx) => {
    const btn = tplBtn
      ? cloneNodes([tplBtn])[0]
      : {
          tag: "button",
          text: item.title,
          class: "tabs__btn",
          style: "",
          attributes: { type: "button" },
          children: [],
        };
    btn.text = item.title;
    btn.class =
      idx === 0
        ? "ai-tabs__btn tabs__btn _is-active"
        : "ai-tabs__btn tabs__btn";
    btn.style = mergeInlineStyleWithNested(
      btn.style,
      `font-family: ${t.fontBody}; color: ${t.text}; border-radius: ${t.radiusBtn}; &._is-active { background: ${t.primary}; color: ${t.onPrimary}; border-color: ${t.primary}; }`,
    );
    return btn;
  });

  content.children = items.map((item, idx) => {
    const pane = tplPane
      ? cloneNodes([tplPane])[0]
      : {
          tag: "div",
          text: "",
          class: "tabs__pane",
          style: "",
          attributes: {},
          children: [],
        };
    pane.class =
      idx === 0
        ? "ai-tabs__pane tabs__pane _is-active"
        : "ai-tabs__pane tabs__pane";
    pane.style =
      "overflow: hidden; height: 0; transition: height 0.3s ease; box-sizing: border-box; &._is-active { height: auto; }";
    const inner = findNodeByClass(pane.children || [], "tabs__pane-inner");
    if (inner) {
      inner.text = "";
      inner.style = mergeInlineStyleWithNested(
        inner.style,
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; color: ${t.title}; box-shadow: ${t.shadow}; ${t.backdropCss}`,
      );
      inner.children = buildPaneBody(item, idx);
    }
    return pane;
  });

  return { node: tabsRoot, scripts };
}

export function buildCasesContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 9);

  if (displayMode === "double-slider") {
    const rawNodes = cloneNodes(doubleSliderJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `${root.class || "double-slider-section"} ${t.themeClass}`.trim();

    const titleEl = findNodeByClass(
      root.children || [],
      "double-slider__title",
    );
    if (titleEl) {
      titleEl.text = plan.title;
      titleEl.style = mergeInlineStyleWithNested(
        titleEl.style,
        `color: ${t.title}; font-family: ${t.fontDisplay};`,
      );
    }

    const topWrapper = findNodeByClass(
      findNodeByClass(root.children || [], "double-slider__top")?.children ||
        [],
      "swiper-wrapper",
    );
    const thumbsWrapper = findNodeByClass(
      findNodeByClass(root.children || [], "double-slider__thumbs")?.children ||
        [],
      "swiper-wrapper",
    );

    const tplTopSlide = topWrapper?.children?.[0];
    const tplThumbSlide = thumbsWrapper?.children?.[0];

    if (topWrapper && tplTopSlide) {
      topWrapper.children = items.slice(0, 5).map((item, idx) => {
        const slide = cloneNodes([tplTopSlide])[0];
        const img = findNodeByTag(slide.children || [], "img");
        if (img) {
          img.attributes = {
            src: PORTFOLIO_IMAGES[idx % PORTFOLIO_IMAGES.length],
            alt: item.title,
          };
        }
        return slide;
      });
    }

    if (thumbsWrapper && tplThumbSlide) {
      thumbsWrapper.children = items.slice(0, 5).map((item, idx) => {
        const slide = cloneNodes([tplThumbSlide])[0];
        const img = findNodeByTag(slide.children || [], "img");
        if (img) {
          img.attributes = {
            src: PORTFOLIO_IMAGES[idx % PORTFOLIO_IMAGES.length],
            alt: `${item.title} preview`,
          };
        }
        return slide;
      });
    }

    root.style = mergeInlineStyleWithNested(
      root.style,
      `${t.rootVarsDecl} --swiper-theme-color: ${t.primary}; --swiper-navigation-color: ${t.primary}; --swiper-pagination-color: ${t.primary}; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`,
    );
    styleSliderNavArrows(root, theme, "ai-cases-double");
    return { node: root, scripts, isStandaloneSection: true };
  }

  const rawJson =
    displayMode === "gallery-popup"
      ? galleryPopupJson
      : displayMode === "gallery-slider"
        ? gallerySliderJson
        : displayMode === "gallery-slider-popup"
          ? gallerySliderPopupJson
          : galleryJson;

  const rawNodes = cloneNodes(rawJson);
  const root = normalizeLegacyTemplateVars(
    rawNodes.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = rawNodes.filter((n) => n.tag === "script");

  root.class = `${root.class || "gallery-section"} ${t.themeClass}`.trim();

  const titleEl =
    findNodeByClass(root.children || [], "gallery-title") ||
    findNodeByClass(root.children || [], "gal-title") ||
    findNodeByClass(root.children || [], "gp-title") ||
    findNodeByClass(root.children || [], "gsp-title");
  if (titleEl) {
    titleEl.text = plan.title;
    titleEl.style = mergeInlineStyleWithNested(
      titleEl.style,
      `font-family: ${t.fontDisplay}; color: ${t.title};`,
    );
  }

  const categories = Array.from(
    new Set(
      items
        .map((it) => (it.category || it.badge || "Featured").trim())
        .filter(Boolean),
    ),
  ).slice(0, 5);

  const filterNav =
    findNodeByClass(root.children || [], "filter-nav") ||
    findNodeByClass(root.children || [], "gal-filter-nav") ||
    findNodeByClass(root.children || [], "gs-filter-nav") ||
    findNodeByClass(root.children || [], "gp-filter-nav") ||
    findNodeByClass(root.children || [], "gsp-filter-nav");

  if (filterNav && filterNav.children?.[0]) {
    const tplBtn = cloneNodes([filterNav.children[0]])[0];
    const baseClass = (tplBtn.class || "filter-btn")
      .replace(/\bactive\b/g, "")
      .trim();

    filterNav.children = ["All", ...categories].map((cat, idx) => {
      const btn = cloneNodes([tplBtn])[0];
      btn.text = cat;
      btn.class = idx === 0 ? `${baseClass} active` : baseClass;
      btn.style = `padding: 10px 20px; border: ${t.borderWidth} solid ${t.primary}; background-color: transparent; color: ${t.primary}; border-radius: ${t.radiusBtn}; cursor: pointer; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.25rem; transition: all 0.25s ease-in-out; &:hover, &.active { background-color: ${t.primary}; color: ${t.onPrimary}; }`;
      btn.attributes = {
        type: "button",
        "data-filter": idx === 0 ? "all" : cat.toLowerCase(),
      };
      return btn;
    });
  }

  const itemsParent =
    findNodeByClass(root.children || [], "gallery-source") ||
    findNodeByClass(root.children || [], "gs-source") ||
    findNodeByClass(root.children || [], "gallery-grid") ||
    findNodeByClass(root.children || [], "gal-grid") ||
    findNodeByClass(root.children || [], "gp-grid") ||
    findNodeByClass(root.children || [], "gsp-grid");

  if (itemsParent && itemsParent.children?.[0]) {
    const tplItem = cloneNodes([itemsParent.children[0]])[0];
    itemsParent.children = items.map((item, idx) => {
      const card = cloneNodes([tplItem])[0];
      const catSlug = (item.category || item.badge || "Featured")
        .trim()
        .toLowerCase();
      card.attributes = {
        ...(card.attributes || {}),
        "data-category": catSlug,
      };
      card.style = mergeInlineStyleWithNested(
        card.style,
        `border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; background-color: ${t.surface}; box-shadow: ${t.shadow}; ${t.backdropCss}`,
      );
      const img = findNodeByTag(card.children || [], "img");
      if (img) {
        img.attributes = {
          ...(img.attributes || {}),
          src: PORTFOLIO_IMAGES[idx % PORTFOLIO_IMAGES.length],
          alt: item.title,
        };
      }
      const h3 = findNodeByTag(card.children || [], "h3");
      if (h3) {
        h3.text = item.metricValue
          ? `${item.title} · ${item.metricValue}`
          : item.title;
        h3.style = mergeInlineStyleWithNested(
          h3.style,
          `font-family: ${t.fontDisplay}; color: ${t.title};`,
        );
      }
      return card;
    });
  }

  const cleanedRootStyle = (root.style || "")
    .replace(/--gallery-bg\s*:[^;]+;?/gi, `--gallery-bg: ${t.bg};`)
    .replace(
      /--gallery-accent-color\s*:[^;]+;?/gi,
      `--gallery-accent-color: ${t.onPrimary};`,
    )
    .replace(/background-color\s*:\s*var\(\s*--gallery-bg\s*\)\s*;?/gi, "");

  root.style = mergeInlineStyleWithNested(
    cleanedRootStyle,
    `${t.rootVarsDecl} --swiper-theme-color: ${t.primary}; --swiper-navigation-color: ${t.primary}; --swiper-pagination-color: ${t.primary}; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`,
  );

  if (
    displayMode === "gallery-slider" ||
    displayMode === "gallery-slider-popup"
  ) {
    styleSliderNavArrows(root, theme, "ai-cases-slider");
  }

  return { node: root, scripts, isStandaloneSection: true };
}

export function buildVideoContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  if (displayMode === "video-slider") {
    const rawNodes = cloneNodes(videoGallerySliderJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");
    root.class = `${root.class || "slider-full"} ${t.themeClass}`.trim();
    root.style = mergeInlineStyleWithNested(
      root.style,
      `${t.rootVarsDecl} --swiper-theme-color: ${t.primary}; --swiper-navigation-color: ${t.primary}; --swiper-pagination-color: ${t.primary}; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`,
    );
    styleSliderNavArrows(root, theme, "ai-video-slider");
    return { node: root, scripts, isStandaloneSection: true };
  }

  if (displayMode === "video-plyr") {
    const rawNodes = cloneNodes(lookJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");
    const videoCard = findNodeByClass(root.children || [], "video-card");
    const targetNode = videoCard || root;
    targetNode.style = mergeInlineStyleWithNested(
      targetNode.style,
      `border-radius: ${t.radius}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; overflow: hidden;`,
    );
    return { node: targetNode, scripts };
  }

  const rawNodes = cloneNodes(videoJson);
  const root = normalizeLegacyTemplateVars(
    rawNodes.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = rawNodes.filter((n) => n.tag === "script");
  root.style = mergeInlineStyleWithNested(
    root.style,
    `border-radius: ${t.radius}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; overflow: hidden;`,
  );
  const frame = findNodeByClass(root.children || [], "video-youtube__frame");
  if (frame) {
    frame.attributes = {
      ...(frame.attributes || {}),
      title: plan.title || "Product demo video",
    };
  }
  return { node: root, scripts };
}

export function buildComparisonContent(
  plan: SectionAiPlan,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);

  const proCard = makeCardNode(
    "ai-comparison__card--pro ai-comparison__card",
    `background: linear-gradient(180deg, color-mix(in srgb, ${t.primary} 6%, ${t.surface}), ${t.surface}); border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radius}; padding: 28px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
  );
  proCard.children = [
    makeHeadingNode(
      "h3",
      plan.comparisonLeftTitle || "With Our Platform",
      "ai-comparison__col-title--pro ai-comparison__col-title",
      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.primary};`,
    ),
    {
      tag: "ul",
      text: "",
      class: "ai-comparison__list--pro ai-comparison__list",
      style:
        "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px;",
      attributes: {},
      children: items.map((item) => ({
        tag: "li",
        text: "",
        class: "ai-comparison__item--pro ai-comparison__item",
        style: `display: flex; align-items: flex-start; gap: 8px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; font-weight: 500; color: ${t.title};`,
        attributes: {},
        children: [
          {
            tag: "span",
            text: "✓",
            class: "ai-comparison__check",
            style: `color: ${t.success}; font-weight: 700; flex-shrink: 0;`,
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: item.title,
            class: "ai-comparison__item-text",
            style: "",
            attributes: {},
            children: [],
          },
        ],
      })),
    },
  ];

  const conCard = makeCardNode(
    "ai-comparison__card--base ai-comparison__card",
    `background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 28px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; ${t.backdropCss}`,
  );
  conCard.children = [
    makeHeadingNode(
      "h3",
      plan.comparisonRightTitle || "Traditional Approach",
      "ai-comparison__col-title--base ai-comparison__col-title",
      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.text};`,
    ),
    {
      tag: "ul",
      text: "",
      class: "ai-comparison__list--base ai-comparison__list",
      style:
        "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px;",
      attributes: {},
      children: items.map((item) => ({
        tag: "li",
        text: "",
        class: "ai-comparison__item--base ai-comparison__item",
        style: `display: flex; align-items: flex-start; gap: 8px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        attributes: {},
        children: [
          {
            tag: "span",
            text: "✕",
            class: "ai-comparison__cross",
            style: `color: ${t.error}; font-weight: 700; flex-shrink: 0;`,
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: item.description,
            class: "ai-comparison__item-text",
            style: "",
            attributes: {},
            children: [],
          },
        ],
      })),
    },
  ];

  const serviceScripts: HtmlNode[] = [];
  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-comparison__grid",
    style:
      "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: [proCard, conCard],
  };

  return { node: grid, scripts: serviceScripts };
}

export function buildTeamContent(
  plan: SectionAiPlan,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const portraitPool = [...DEMO_AVATARS, ...DEMO_POSTERS];
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;

  const serviceScripts: HtmlNode[] = [];
  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-team__grid",
    style:
      "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((member, idx) => {
      const card = makeCardNode(
        "ai-team__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss} ${hoverCss}`,
      );

      const imgNode = cloneNodes(imgJson)[0];
      imgNode.class = "ai-team__avatar";
      imgNode.attributes = {
        src: portraitPool[idx % portraitPool.length],
        alt: member.author || member.title,
      };
      imgNode.style = `width: 100%; height: 210px; object-fit: cover; object-position: top center; border-radius: calc(${t.radius} * 0.7); display: block;`;

      const socNode = cloneNodes(socJson)[0];
      socNode.class = "ai-team__soc soc";
      socNode.style =
        "display: flex; align-items: center; gap: 8px; list-style: none; margin: auto 0 0; padding: 4px 0 0; flex-wrap: wrap;";
      socNode.children = (socNode.children || []).slice(0, 3);
      for (const li of socNode.children) {
        li.class = "ai-team__soc-item soc-item";
        for (const a of li.children || []) {
          a.class = "ai-team__soc-link soc-link";
          a.style = `display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.text}; text-decoration: none; transition: background 0.2s ease, color 0.2s ease; &:hover { background: ${t.primary}; color: ${t.onPrimary}; }`;
          const iconWrap = findNodeByClass(
            a.children || [],
            "svg-node-wrapper",
          );
          if (iconWrap) {
            iconWrap.style =
              "display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; svg { width: 100%; height: 100%; display: block; }";
          }
        }
      }

      card.children = [
        imgNode,
        makeHeadingNode(
          "h3",
          member.author || member.title,
          "ai-team__name",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
        ),
        {
          tag: "div",
          text: member.role || member.badge || "Lead Specialist",
          class: "ai-team__role",
          style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        makeParagraphNode(
          member.description,
          "ai-team__bio",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
        socNode,
      ];

      return card;
    }),
  };

  return { node: grid, scripts: serviceScripts };
}
