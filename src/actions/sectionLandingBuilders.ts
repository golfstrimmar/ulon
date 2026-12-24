import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "./generateAiSiteAction";
import type { ThemeConfig } from "./aiSectionTokenUtils";
import {
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  makeButtonLinkNode,
  makeCardNode,
  makeHeadingNode,
  makeIconNode,
  makeParagraphNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  type SectionAiPlan,
  type SectionDisplayMode,
} from "./sectionTemplateHelpers";

import imgJson from "../../public/json/img.json";
import socJson from "../../public/json/soc.json";
import fildsetRatingJson from "../../public/json/inputs/fildset-rating.json";
import cardsMoreJson from "../../public/json/cards/cards-more.json";
import carouselJson from "../../public/json/sliders/carousel.json";
import doubleSliderJson from "../../public/json/sliders/double-slider.json";
import tabsJson from "../../public/json/sections/tabs.json";
import tabsHorisontalJson from "../../public/json/sections/tabs-horisontal.json";
import videoJson from "../../public/json/sections/video.json";
import lookJson from "../../public/json/sections/look.json";
import galleryJson from "../../public/json/galleryes/gallery.json";
import galleryPopupJson from "../../public/json/galleryes/gallery-popup.json";
import gallerySliderJson from "../../public/json/galleryes/gallery-slider.json";
import gallerySliderPopupJson from "../../public/json/galleryes/gallery-slider-popup.json";
import videoGallerySliderJson from "../../public/json/galleryes/video-gallery-slider.json";

const DEMO_IMAGES = [
  "/demo/poster-1.jpg",
  "/demo/poster-2.jpg",
  "/demo/poster-3.jpg",
  "/demo/poster-4.jpg",
];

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

export function buildStatsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const isBento = layoutVariant === "bento";
  const isAlternating = layoutVariant === "alternating";
  const isStacked = isAlternating || layoutVariant === "sticky-sidebar";
  const items = plan.items.slice(0, 6);

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-stats__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
      : isStacked
        ? "display: flex; flex-direction: column; gap: 14px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 18px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const isWide = isBento && (idx === 0 || idx === 3);
      const card = makeCardNode(
        isWide ? "ai-stats__card--wide ai-stats__card" : "ai-stats__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: ${isAlternating ? "row" : "column"}; ${isAlternating ? "align-items: center; justify-content: space-between; flex-wrap: wrap;" : "align-items: flex-start;"} gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss}${isWide ? " grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }" : ""}`,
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
            text: item.metricValue || item.price || item.title,
            class: "ai-stats__value",
            style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH1}; line-height: 1.05; font-weight: 800; color: ${t.primary};`,
            attributes: {},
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

  return { node: grid, scripts: [] };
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

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-ratings__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
      : isStacked
        ? "display: flex; flex-direction: column; gap: 14px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 18px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const isWide = isBento && idx === 0;
      const card = makeCardNode(
        isWide ? "ai-ratings__card--wide ai-ratings__card" : "ai-ratings__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px; box-sizing: border-box; display: flex; flex-direction: ${isAlternating ? "row" : "column"}; ${isAlternating ? "align-items: center; justify-content: space-between; flex-wrap: wrap;" : "align-items: flex-start;"} gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss}${isWide ? " grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }" : ""}`,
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
            tag: "span",
            text: item.badge || item.title,
            class: "ai-ratings__platform",
            style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
            attributes: {},
            children: [],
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

  return { node: grid, scripts: [] };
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
      `${t.rootVarsDecl} background-color: ${t.bg}; color: ${t.title}; padding: 72px 20px; width: 100%; position: relative; font-family: ${t.fontBody}; box-sizing: border-box;`,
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
            src: DEMO_IMAGES[idx % DEMO_IMAGES.length],
            alt: item.title,
          };
        }

        const contentEl = findNodeByClass(card.children || [], "card__content");
        if (contentEl) {
          contentEl.style =
            "display: flex; flex-direction: column; gap: 8px; flex: 1;";
          const cta = makeButtonLinkNode(
            item.ctaLabel || plan.primaryButtonLabel || "Learn more",
            item.ctaHref || "#contact",
            "ai-services__cta",
            "primary",
            theme,
          );
          cta.style = mergeInlineStyleWithNested(
            cta.style,
            "margin-top: auto;",
          );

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
                    item.badge || `Service ${String(idx + 1).padStart(2, "0")}`,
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

        const cardBody = findNodeByClass(slide.children || [], "slide-content");
        if (cardBody) {
          cardBody.style = mergeInlineStyleWithNested(
            cardBody.style,
            `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 12px;`,
          );
          const cta = makeButtonLinkNode(
            item.ctaLabel || plan.primaryButtonLabel || "Order",
            item.ctaHref || "#contact",
            "ai-services__cta",
            "secondary",
            theme,
          );
          cta.style = mergeInlineStyleWithNested(
            cta.style,
            "margin-top: auto;",
          );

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
  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-services__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
      : isStacked
        ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.slice(0, 6).map((item, idx) => {
      const isWide = isBento && (idx === 0 || idx === 3);
      const card = makeCardNode(
        isWide
          ? "ai-services__card--wide ai-services__card"
          : "ai-services__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: ${isAlternating ? "row" : "column"}; ${isAlternating ? "align-items: center; justify-content: space-between; flex-wrap: wrap;" : ""} gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss}${isWide ? " grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }" : ""}`,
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

      const cta = makeButtonLinkNode(
        item.ctaLabel || plan.primaryButtonLabel || "Book Service",
        item.ctaHref || "#contact",
        "ai-services__cta",
        "secondary",
        theme,
      );
      if (!isAlternating) {
        cta.style = mergeInlineStyleWithNested(cta.style, "margin-top: auto;");
      }

      if (isAlternating) {
        card.children = [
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
        ];
      } else {
        card.children = [
          topRow,
          titleNode,
          descNode,
          ...(bulletsNode ? [bulletsNode] : []),
          cta,
        ];
      }

      return card;
    }),
  };

  return { node: grid, scripts: [] };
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

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-steps__grid",
    style: isTimeline
      ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
      : isBento
        ? "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 720px) { grid-template-columns: 1fr; }"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const card = makeCardNode(
        "ai-steps__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: ${isTimeline ? "row" : "column"}; ${isTimeline ? "align-items: flex-start; gap: 18px;" : "gap: 12px;"} box-shadow: ${t.shadow}; ${t.backdropCss}`,
      );

      const stepBadge: HtmlNode = {
        tag: "div",
        text: item.badge || String(idx + 1).padStart(2, "0"),
        class: "ai-steps__num",
        style: `display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontMono}; font-size: ${t.sizeBody}; font-weight: 800; flex-shrink: 0;`,
        attributes: {},
        children: [],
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

      card.children = [stepBadge, body];
      return card;
    }),
  };

  return { node: grid, scripts: [] };
}

export function buildTabsContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 5);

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
      if (item.svgPaths?.length) {
        btn.children = [
          makeIconNode(item.svgPaths, 18, "ai-tabs-side__icon svg-wrapper"),
        ];
      } else {
        btn.children = [];
      }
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
      children: [
        makeHeadingNode(
          "h3",
          item.title,
          "ai-tabs__pane-title",
          `margin: 0 0 8px 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
        ),
        makeParagraphNode(
          item.description,
          "ai-tabs__pane-desc",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
      ],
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
    pane.style = mergeInlineStyleWithNested(
      pane.style,
      `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; color: ${t.title}; box-shadow: ${t.shadow}; ${t.backdropCss}`,
    );
    const inner = findNodeByClass(pane.children || [], "tabs__pane-inner");
    if (inner) {
      inner.text = "";
      inner.children = [
        makeHeadingNode(
          "h3",
          item.title,
          "ai-tabs__pane-title",
          `margin: 0 0 8px 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
        ),
        makeParagraphNode(
          item.description,
          "ai-tabs__pane-desc",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
      ];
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
            src: DEMO_IMAGES[idx % DEMO_IMAGES.length],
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
            src: DEMO_IMAGES[idx % DEMO_IMAGES.length],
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
    findNodeByClass(root.children || [], "gallery-grid") ||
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
          src: DEMO_IMAGES[idx % DEMO_IMAGES.length],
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
    `background: ${t.surface}; border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radius}; padding: 28px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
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

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-comparison__grid",
    style:
      "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 768px) { grid-template-columns: 1fr; }",
    attributes: {},
    children: [proCard, conCard],
  };

  return { node: grid, scripts: [] };
}

export function buildTeamContent(
  plan: SectionAiPlan,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-team__grid",
    style:
      "display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((member, idx) => {
      const card = makeCardNode(
        "ai-team__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
      );

      const imgNode = cloneNodes(imgJson)[0];
      imgNode.class = "ai-team__avatar";
      imgNode.attributes = {
        src: DEMO_IMAGES[idx % DEMO_IMAGES.length],
        alt: member.author || member.title,
      };
      imgNode.style = `width: 100%; height: 200px; object-fit: cover; border-radius: calc(${t.radius} * 0.7); display: block;`;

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

  return { node: grid, scripts: [] };
}
