import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import {
  applySectionScopeModifiers,
  buildDualLayerThemeProxy,
  makeShortUid,
  type ThemeConfig,
} from "../../themeTokens";
import {
  DEMO_AVATARS,
  DEMO_POSTERS,
  buildIntroNodes,
  cloneChevronIcon,
  cloneNodes,
  findAllNodesByClass,
  findNodeByClass,
  findNodeByTag,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeCardNode,
  makeHeadingNode,
  makeIconNode,
  makeModalTriggerBlock,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  shouldUseActionModal,
  wrapInSectionLayout,
  type SectionAiPlan,
  type SectionDisplayMode,
} from "./sectionHelpers";
import {
  buildCasesContent,
  buildComparisonContent,
  buildRatingsContent,
  buildServicesContent,
  buildStatsContent,
  buildStepsContent,
  buildTabsContent,
  buildTeamContent,
  buildVideoContent,
  styleSliderNavArrows,
} from "./landingBuilders";
import {
  buildBlogContent,
  buildCalculatorContent,
  buildCountdownContent,
  buildIntegrationsContent,
  buildLeadMagnetContent,
  buildLogosContent,
  buildPricingMatrixContent,
  buildRoadmapContent,
  buildStoryContent,
} from "./extraBuilders";
import { buildDashboardTableContent } from "./tableBuilders";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";

import containerJson from "../../../../../public/json/container.json";
import sliderJson from "../../../../../public/json/sliders/slider.json";
import carouselJson from "../../../../../public/json/sliders/carousel.json";
import centerScaleJson from "../../../../../public/json/sliders/swiper-center-scale.json";
import accordionJson from "../../../../../public/json/sections/accordion.json";
import tabUnoJson from "../../../../../public/json/sections/tab-uno.json";
import tabHoverJson from "../../../../../public/json/sections/tab-hover.json";
import modalJson from "../../../../../public/json/sections/modal.json";
import formRequestJson from "../../../../../public/json/forms/form-request.json";
import contactFormJson from "../../../../../public/json/forms/contact-form.json";

export type {
  SectionAiPlan,
  SectionDisplayMode,
  SectionItemPlan,
} from "./sectionHelpers";

export type TemplateSectionType =
  | "features"
  | "services"
  | "stats"
  | "ratings"
  | "steps"
  | "tabs"
  | "cases"
  | "video"
  | "pricing"
  | "comparison"
  | "testimonials"
  | "team"
  | "faq"
  | "contact"
  | "cta"
  | "logos"
  | "calculator"
  | "integrations"
  | "lead-magnet"
  | "roadmap"
  | "blog"
  | "story"
  | "countdown"
  | "table-kpi-dashboard"
  | "table-data-grid"
  | "table-finance-ledger"
  | "table-pricing-matrix"
  | "table-schedule-sla";

function pickSectionPoster(sectionType: string): string {
  let hash = 0;
  for (let i = 0; i < sectionType.length; i += 1) {
    hash = (hash * 31 + sectionType.charCodeAt(i)) >>> 0;
  }
  return DEMO_POSTERS[hash % DEMO_POSTERS.length];
}

function setHeaderTitleSafely(
  headerNode: HtmlNode,
  title: string,
  arrowClass: string,
): void {
  const children = headerNode.children || [];
  const iconChild = findNodeByClass(children, "svg-wrapper");
  if (iconChild) {
    const cls = (iconChild.class || "").split(/\s+/).filter(Boolean);
    if (!cls.includes(arrowClass)) {
      iconChild.class = [arrowClass, ...cls].join(" ");
    }
  }

  const textChild = children.find((ch) => {
    const tag = (ch.tag || "").toLowerCase();
    return (
      (tag === "span" || tag === "p" || /^h[1-6]$/.test(tag)) &&
      !(ch.class || "").split(/\s+/).includes("svg-wrapper")
    );
  });

  if (textChild) {
    textChild.text = title;
  } else {
    headerNode.text = title;
  }
}

function buildFeaturesContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  density: VisualDensity,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const isBento = layoutVariant === "bento";
  const isRow =
    layoutVariant === "alternating" || layoutVariant === "sticky-sidebar";
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;
  const cardPad =
    density === "maximal" ? "32px" : density === "clean" ? "20px" : "26px";
  const cardShadow =
    density === "maximal"
      ? `0 8px 20px -6px color-mix(in srgb, ${t.primary} 16%, rgba(0,0,0,0.16)), ${t.shadow}`
      : density === "clean"
        ? "none"
        : t.shadow;
  const cardBorder =
    density === "maximal"
      ? `color-mix(in srgb, ${t.primary} 28%, ${t.border})`
      : t.border;
  const cardBg =
    density === "maximal"
      ? `linear-gradient(160deg, color-mix(in srgb, ${t.primary} 6%, ${t.surface}), ${t.surface})`
      : t.surface;
  const cardStyle = `background: ${cardBg}; border: ${t.borderWidth} solid ${cardBorder}; border-radius: ${t.radius}; padding: ${cardPad}; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: ${cardShadow}; ${t.backdropCss} ${hoverCss}`;

  const items = plan.items.slice(0, 6);

  return {
    tag: "div",
    text: "",
    class: "ai-features__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
      : isRow
        ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const isWide = isBento && (idx === 0 || idx === 3);
      const card = makeCardNode(
        isWide
          ? "ai-features__card--wide ai-features__card"
          : "ai-features__card",
        `${cardStyle}${
          isWide
            ? " grid-column: span 2; @media (max-width: 1023px) { grid-column: span 1; }"
            : ""
        }${
          layoutVariant === "alternating"
            ? " flex-direction: row; align-items: center; gap: 20px;"
            : ""
        }`,
      );

      const iconSizeBox =
        density === "maximal" ? "52px" : density === "clean" ? "36px" : "42px";
      const iconBox: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-features__icon-box",
        style: `display: inline-flex; align-items: center; justify-content: center; width: ${iconSizeBox}; height: ${iconSizeBox}; border-radius: ${t.radiusBtn}; background: ${density === "maximal" ? `linear-gradient(135deg, color-mix(in srgb, ${t.primary} 26%, ${t.surface}), color-mix(in srgb, ${t.accent} 22%, ${t.surface}))` : density === "clean" ? t.surfaceAlt : t.accentSubtle}; border: ${t.borderWidth} solid ${density === "maximal" ? `color-mix(in srgb, ${t.primary} 50%, transparent)` : density === "clean" ? t.border : `color-mix(in srgb, ${t.primary} 26%, transparent)`}; color: ${t.primary};${density === "maximal" ? ` box-shadow: 0 4px 12px -4px color-mix(in srgb, ${t.primary} 22%, transparent);` : ""} flex-shrink: 0;`,
        attributes: {},
        children: [
          makeIconNode(
            item.svgPaths || ["M13 10V3L4 14h7v7l9-11h-7Z"],
            density === "maximal" ? 24 : density === "clean" ? 18 : 20,
            "ai-features__icon svg-wrapper",
          ),
        ],
      };

      const statText =
        density !== "clean" && (item.highlightStat || item.tag)
          ? item.highlightStat || item.tag
          : item.badge || String(idx + 1).padStart(2, "0");

      const numBadge: HtmlNode = {
        tag: "span",
        text: statText || String(idx + 1).padStart(2, "0"),
        class: "ai-features__num",
        style:
          density === "maximal"
            ? `padding: 5px 11px; border-radius: ${t.radiusBtn}; background: ${t.primary}; border: ${t.borderWidth} solid ${t.primary}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.onPrimary}; white-space: nowrap; box-shadow: 0 2px 8px -2px color-mix(in srgb, ${t.primary} 28%, transparent);`
            : `padding: 4px 9px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary}; white-space: nowrap;`,
        attributes: {},
        children: [],
      };

      card.children = [
        {
          tag: "div",
          text: "",
          class: "ai-features__card-top",
          style:
            "display: flex; align-items: center; justify-content: space-between; gap: 12px;",
          attributes: {},
          children: [iconBox, numBadge],
        },
        {
          tag: "div",
          text: "",
          class: "ai-features__card-body",
          style: "display: flex; flex-direction: column; gap: 8px;",
          attributes: {},
          children: [
            makeHeadingNode(
              "h3",
              item.title,
              "ai-features__card-title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "ai-features__card-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ],
        },
      ];

      return card;
    }),
  };
}

function buildPricingContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  density: VisualDensity,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const isAlternating = layoutVariant === "alternating";
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;
  const pricingPad =
    density === "maximal"
      ? "36px 30px"
      : density === "clean"
        ? "24px 20px"
        : "30px 26px";
  const pricingShadow = density === "clean" ? "none" : t.shadow;
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: ${pricingPad}; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: ${pricingShadow}; ${t.backdropCss} ${hoverCss}`;
  const scripts: HtmlNode[] = [];

  return {
    node: {
      tag: "div",
      text: "",
      class: "ai-pricing__grid",
      style: isAlternating
        ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 22px; width: 100%; align-items: stretch;",
      attributes: {},
      children: plan.items.slice(0, 4).map((tier) => {
        const card = makeCardNode(
          tier.featured
            ? "ai-pricing__card--featured ai-pricing__card"
            : "ai-pricing__card",
          `${cardStyle}${
            isAlternating
              ? " flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;"
              : ""
          }${
            tier.featured
              ? density === "maximal"
                ? ` border-color: ${t.primary}; background: linear-gradient(160deg, color-mix(in srgb, ${t.primary} 15%, ${t.surface}), ${t.surface}); box-shadow: 0 10px 24px -8px color-mix(in srgb, ${t.primary} 22%, rgba(0,0,0,0.2)), ${t.shadow};`
                : ` border-color: ${t.primary}; background: linear-gradient(180deg, color-mix(in srgb, ${t.primary} 6%, ${t.surface}), ${t.surface});`
              : ""
          }`,
        );

        const headerRow: HtmlNode = {
          tag: "div",
          text: "",
          class: "ai-pricing__head",
          style:
            "display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;",
          attributes: {},
          children: [
            makeHeadingNode(
              "h3",
              tier.title,
              "ai-pricing__name",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            ...(density !== "clean" && (tier.tag || tier.featured)
              ? [
                  {
                    tag: "span",
                    text: tier.tag || (tier.featured ? "Popular" : ""),
                    class: "ai-pricing__tag",
                    style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${
                      tier.featured ? t.primary : t.accentSubtle
                    }; color: ${tier.featured ? t.onPrimary : t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; white-space: nowrap;`,
                    attributes: {},
                    children: [],
                  },
                ]
              : []),
          ],
        };

        const cardChildren: HtmlNode[] = [
          headerRow,
          {
            tag: "div",
            text: tier.price || "",
            class: "ai-pricing__price",
            style: `font-family: ${t.fontDisplay}; font-size: ${density === "maximal" ? `calc(${t.sizeH1} * 1.12)` : t.sizeH1}; line-height: 1.1; font-weight: 800; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
          makeParagraphNode(
            tier.description,
            "ai-pricing__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
        ];

        if (
          Array.isArray(tier.bullets) &&
          tier.bullets.length > 0 &&
          !isAlternating
        ) {
          cardChildren.push({
            tag: "ul",
            text: "",
            class: "ai-pricing__list",
            style:
              "list-style: none; margin: 6px 0 10px; padding: 0; display: flex; flex-direction: column; gap: 9px;",
            attributes: {},
            children: tier.bullets.slice(0, 5).map((b) => ({
              tag: "li",
              text: "",
              class: "ai-pricing__list-item",
              style: `display: flex; align-items: center; gap: 10px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: "✓",
                  class: "ai-pricing__check",
                  style: `display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 50%; background: ${t.accentSubtle}; color: ${t.primary}; font-size: 11px; font-weight: 800; flex-shrink: 0;`,
                  attributes: {},
                  children: [],
                },
                {
                  tag: "span",
                  text: b,
                  class: "ai-pricing__list-text",
                  style: "",
                  attributes: {},
                  children: [],
                },
              ],
            })),
          });
        }

        const tierLabel = tier.ctaLabel || plan.primaryButtonLabel || "Select";
        const tierHref = tier.ctaHref || "#contact";
        const tierClass = tier.featured
          ? "ai-pricing__cta--featured ai-pricing__cta"
          : "ai-pricing__cta";
        const tierVariant: "primary" | "secondary" = tier.featured
          ? "primary"
          : "secondary";

        let ctaBtn: HtmlNode;
        if (shouldUseActionModal(tierLabel, tierHref)) {
          const modalRes = makeModalTriggerBlock({
            label: tierLabel,
            modalTitle: tier.price
              ? `${tier.title} · ${tier.price}`
              : tier.title,
            modalText: tier.description,
            submitLabel: tierLabel,
            className: tierClass,
            variant: tierVariant,
            buttonStyle: !isAlternating
              ? `--btn-bg: ${tierVariant === "primary" ? t.primary : t.surface}; --btn-hover: ${tierVariant === "primary" ? t.primaryHover : t.surfaceAlt}; --btn-color: ${tierVariant === "primary" ? t.onPrimary : t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; width: 100%; padding: 12px 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; box-sizing: border-box; box-shadow: ${t.shadow}; transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; &:hover { background: var(--btn-hover); border-color: ${t.primary}; transform: translateY(-1px); }`
              : undefined,
            containerStyle: !isAlternating
              ? "margin-top: auto; width: 100%; display: block;"
              : undefined,
            theme,
          });
          ctaBtn = modalRes.node;
          scripts.push(...modalRes.scripts);
        } else {
          ctaBtn = makeButtonLinkNode(
            tierLabel,
            tierHref,
            tierClass,
            tierVariant,
            theme,
          );
          if (!isAlternating) {
            ctaBtn.style = `${ctaBtn.style} margin-top: auto; width: 100%; box-sizing: border-box;`;
          }
        }
        cardChildren.push(ctaBtn);

        card.children = cardChildren;
        return card;
      }),
    },
    scripts,
  };
}

function buildFaqContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const items = plan.items.slice(0, 8);

  if (displayMode === "tab-hover") {
    const tpl = normalizeLegacyTemplateVars(cloneNodes(tabHoverJson)[0], theme);
    const itemsNodes = items.map((item) => {
      const node = cloneNodes([tpl])[0];
      const top = findNodeByClass(node.children || [], "tab-hover__top");
      if (top) setHeaderTitleSafely(top, item.title, "ai-faq__arrow");
      const body = findNodeByClass(node.children || [], "tab-hover__body");
      if (body) {
        body.children = [
          makeParagraphNode(
            item.description,
            "p-custom",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
        ];
      }
      return node;
    });

    return {
      node: {
        tag: "div",
        text: "",
        class: "ai-faq__hover-list",
        style:
          "display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 820px; margin: 0 auto;",
        attributes: {},
        children: itemsNodes,
      },
      scripts: [],
    };
  }

  if (displayMode === "tab-uno") {
    const tabScripts = cloneNodes(tabUnoJson).filter((n) => n.tag === "script");

    const itemsNodes: HtmlNode[] = items.map((item, idx) => {
      const isOpen = idx === 0;
      const tabRoot = cloneNodes(tabUnoJson).find((n) => n.tag !== "script")!;

      tabRoot.class = "ai-faq__item tabs tab-uno";
      tabRoot.style = `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} overflow: hidden; box-sizing: border-box;`;
      tabRoot.children = [
        {
          tag: "div",
          text: "",
          class: "ai-faq__nav tabs__nav",
          style: "width: 100%;",
          attributes: {},
          children: [
            {
              tag: "button",
              text: item.title,
              class: isOpen
                ? "ai-faq__btn tab-uno__btn tabs__btn _is-active"
                : "ai-faq__btn tab-uno__btn tabs__btn",
              style: `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 20px; border: none; background: transparent; text-align: left; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; line-height: ${t.lhHeading}; font-weight: 600; color: ${t.title}; cursor: pointer; transition: color 0.2s ease; &:hover { color: ${t.primary}; } &._is-active { color: ${t.primary}; .svg-wrapper { transform: rotate(180deg); } }`,
              attributes: { type: "button" },
              children: [cloneChevronIcon(16)],
            },
          ],
        },
        {
          tag: "div",
          text: "",
          class: "ai-faq__content tabs__content",
          style: "width: 100%;",
          attributes: {},
          children: [
            {
              tag: "div",
              text: "",
              class: isOpen
                ? "ai-faq__pane tab-uno__pane tabs__pane _is-active"
                : "ai-faq__pane tab-uno__pane tabs__pane",
              style:
                "overflow: hidden; height: 0; transition: height 0.3s ease; &._is-active { height: auto; }",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: "",
                  class: "ai-faq__answer-wrap",
                  style: "padding: 0 20px 18px 20px;",
                  attributes: {},
                  children: [
                    makeParagraphNode(
                      item.description,
                      "ai-faq__answer",
                      `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                    ),
                  ],
                },
              ],
            },
          ],
        },
      ];

      return tabRoot;
    });

    return {
      node: {
        tag: "div",
        text: "",
        class: "ai-faq__list",
        style:
          "display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 820px; margin: 0 auto;",
        attributes: {},
        children: itemsNodes,
      },
      scripts: tabScripts,
    };
  }

  const rawAccordion = cloneNodes(accordionJson);
  const accContainer = normalizeLegacyTemplateVars(
    rawAccordion.find((n) => n.tag !== "script")!,
    theme,
  );
  const accScripts = rawAccordion.filter((n) => n.tag === "script");
  const tplAccordionItem = accContainer.children?.[0];

  accContainer.class = "accordion-container ai-faq__accordion";
  accContainer.style = mergeInlineStyleWithNested(
    accContainer.style,
    `max-width: 820px; margin: 0 auto; color: ${t.title};`,
  );

  if (tplAccordionItem) {
    accContainer.children = items.map((item, idx) => {
      const itemNode = cloneNodes([tplAccordionItem])[0];
      itemNode.class = idx === 0 ? "accordion _is-active" : "accordion";
      itemNode.style = mergeInlineStyleWithNested(
        itemNode.style,
        `background: ${t.surface}; border-color: ${t.border};`,
      );
      const header = findNodeByClass(
        itemNode.children || [],
        "accordion-header",
      );
      if (header) setHeaderTitleSafely(header, item.title, "ai-faq__arrow");
      const bodyText = findNodeByClass(
        itemNode.children || [],
        "accordion-text",
      );
      if (bodyText) bodyText.text = item.description;
      return itemNode;
    });
  }

  return { node: accContainer, scripts: accScripts };
}

function buildReviewCardChildren(
  review: SectionAiPlan["items"][number],
  index: number,
  density: VisualDensity,
  theme: ThemeConfig,
): HtmlNode[] {
  const t = theme.css!;
  const roleLine = [review.role, review.company].filter(Boolean).join(" · ");

  const topRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-reviews__card-top",
    style:
      "display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%;",
    attributes: {},
    children: [
      {
        tag: "div",
        text: "★★★★★",
        class: "ai-reviews__stars",
        style: `color: var(--site-warning, ${t.primary}); font-size: ${density === "maximal" ? "16px" : "14px"}; letter-spacing: 2px;`,
        attributes: {},
        children: [],
      },
      ...(density !== "clean" && review.tag
        ? [
            {
              tag: "span",
              text: review.tag,
              class: "ai-reviews__verified",
              style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle};${density === "maximal" ? ` border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 38%, transparent);` : ""} color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
              attributes: {},
              children: [],
            },
          ]
        : []),
    ],
  };

  const authorRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-reviews__author",
    style: `margin-top: auto; padding-top: 12px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; align-items: center; gap: 12px; width: 100%;`,
    attributes: {},
    children: [
      ...(density !== "clean"
        ? [
            {
              tag: "img",
              text: "",
              class: "ai-reviews__avatar",
              style: `width: ${density === "maximal" ? "48px" : "40px"}; height: ${density === "maximal" ? "48px" : "40px"}; border-radius: 50%; object-fit: cover; border: ${density === "maximal" ? `2px solid ${t.primary}` : `${t.borderWidth} solid ${t.border}`}; flex-shrink: 0;`,
              attributes: {
                src: DEMO_AVATARS[index % DEMO_AVATARS.length],
                alt: review.author || review.title,
              },
              children: [],
            },
          ]
        : []),
      {
        tag: "div",
        text: "",
        class: "ai-reviews__author-meta",
        style: "display: flex; flex-direction: column; gap: 2px; min-width: 0;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: review.author || review.title,
            class: "ai-reviews__name",
            style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.title};`,
            attributes: {},
            children: [],
          },
          ...(roleLine
            ? [
                {
                  tag: "div",
                  text: roleLine,
                  class: "ai-reviews__role",
                  style: `font-family: ${t.fontBody}; font-size: 12px; color: ${t.text};`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
        ],
      },
    ],
  };

  return [
    topRow,
    makeParagraphNode(
      `“${review.description}”`,
      "ai-reviews__quote",
      `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.title};`,
    ),
    authorRow,
  ];
}

function buildTestimonialsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: SectionDisplayMode,
  density: VisualDensity,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[]; isStandaloneSection?: boolean } {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);

  if (displayMode === "slider") {
    const rawNodes = cloneNodes(sliderJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = "swiper-custom";
    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    if (wrapper) {
      const tplSlide = wrapper.children?.[0];
      wrapper.children = items.map((review, idx) => {
        const slide = tplSlide
          ? cloneNodes([tplSlide])[0]
          : {
              tag: "div",
              text: "",
              class: "swiper-slide",
              style:
                "padding: 24px 16px 36px; box-sizing: border-box; height: auto;",
              attributes: {},
              children: [],
            };
        const contentBox =
          findNodeByClass(slide.children || [], "custom-swiper__card") ||
          findNodeByClass(slide.children || [], "slide-content");
        if (contentBox) {
          const cardPad =
            density === "maximal"
              ? "30px"
              : density === "clean"
                ? "20px"
                : "24px";
          const cardShadow =
            density === "maximal"
              ? `0 8px 20px -6px color-mix(in srgb, ${t.primary} 18%, rgba(0,0,0,0.16)), ${t.shadow}`
              : density === "clean"
                ? "none"
                : t.shadow;
          const cardBorder =
            density === "maximal"
              ? `color-mix(in srgb, ${t.primary} 36%, ${t.border})`
              : t.border;
          contentBox.style = `height: 100%; padding: ${cardPad}; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${cardBorder}; border-radius: ${t.radius}; box-shadow: ${cardShadow}; box-sizing: border-box; margin: 0 auto; display: flex; flex-direction: column; gap: 14px;`;
          contentBox.children = buildReviewCardChildren(
            review,
            idx,
            density,
            theme,
          );
        }
        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "ai-reviews-slider");
    return { node: root, scripts };
  }

  if (displayMode === "center-slider") {
    const rawNodes = cloneNodes(centerScaleJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = "swiper-center-scale";
    root.style = mergeInlineStyleWithNested(
      root.style,
      `${t.rootVarsDecl} --slider-bg: ${t.bg}; --slider-surface: ${t.surface}; --slider-surface-alt: ${t.surfaceAlt}; --slider-text: ${t.title}; --slider-muted: ${t.text}; --slider-border: ${t.border}; --slider-accent: ${t.primary}; --slider-accent-hover: ${t.primaryHover}; --slider-on-accent: ${t.onPrimary}; --slider-arrow-bg: ${t.surfaceAlt}; background-color: var(--slider-bg); color: var(--slider-text); font-family: ${t.fontBody};`,
    );

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    if (wrapper) {
      const tplSlide = wrapper.children?.[0];
      wrapper.children = items.map((review, idx) => {
        const slide = tplSlide
          ? cloneNodes([tplSlide])[0]
          : {
              tag: "div",
              text: "",
              class: "center-scale-slider__slide swiper-slide",
              style: "",
              attributes: {},
              children: [],
            };
        const card = findNodeByClass(
          slide.children || [],
          "center-scale-slider__card",
        );
        if (card) {
          card.style = `min-height: 240px; height: auto; padding: 24px; border: ${t.borderWidth} solid var(--slider-border, ${t.border}); margin: 0 auto; display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-start; gap: 14px; background: var(--slider-surface, ${t.surface}); color: var(--slider-text, ${t.title}); border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);`;
          card.children = buildReviewCardChildren(review, idx, density, theme);
        }
        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "ai-reviews-center");
    return { node: root, scripts, isStandaloneSection: true };
  }

  if (displayMode === "carousel") {
    const rawNodes = cloneNodes(carouselJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = "carousel-section";
    root.style = mergeInlineStyleWithNested(
      root.style,
      `${t.rootVarsDecl} background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`,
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
      wrapper.children = items.map((review, idx) => {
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
        const contentBox =
          findNodeByClass(slide.children || [], "carousel__card") ||
          findNodeByClass(slide.children || [], "slide-content");
        if (contentBox) {
          const cardPad =
            density === "maximal"
              ? "30px"
              : density === "clean"
                ? "20px"
                : "24px";
          const cardShadow =
            density === "maximal"
              ? `0 8px 20px -6px color-mix(in srgb, ${t.primary} 18%, rgba(0,0,0,0.16)), ${t.shadow}`
              : density === "clean"
                ? "none"
                : t.shadow;
          const cardBorder =
            density === "maximal"
              ? `color-mix(in srgb, ${t.primary} 36%, ${t.border})`
              : t.border;
          contentBox.style = `height: 100%; padding: ${cardPad}; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${cardBorder}; border-radius: ${t.radius}; box-shadow: ${cardShadow}; box-sizing: border-box; margin: 0 auto; display: flex; flex-direction: column; gap: 14px;`;
          contentBox.children = buildReviewCardChildren(
            review,
            idx,
            density,
            theme,
          );
        }
        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "ai-reviews-carousel");
    return { node: root, scripts, isStandaloneSection: true };
  }

  const isBento = layoutVariant === "bento";
  const isRow =
    layoutVariant === "alternating" || layoutVariant === "sticky-sidebar";
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss}`;

  return {
    node: {
      tag: "div",
      text: "",
      class: "ai-reviews__grid",
      style: isBento
        ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
        : isRow
          ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
          : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 20px; width: 100%;",
      attributes: {},
      children: items.slice(0, 4).map((review, idx) => {
        const isWide = isBento && idx === 0;
        const card = makeCardNode(
          isWide
            ? "ai-reviews__card--wide ai-reviews__card"
            : "ai-reviews__card",
          `${cardStyle}${
            isWide
              ? " grid-column: span 2; @media (max-width: 1023px) { grid-column: span 1; }"
              : ""
          }`,
        );
        card.children = buildReviewCardChildren(review, idx, density, theme);
        return card;
      }),
    },
    scripts: [],
  };
}

function hydrateContactFormNode(
  formNode: HtmlNode,
  plan: SectionAiPlan,
  theme: ThemeConfig,
  options?: { fullWidth?: boolean },
): void {
  const t = theme.css!;
  const maxWidthCss = options?.fullWidth
    ? "max-width: none;"
    : "max-width: 560px;";
  const contactVars = `--contact-bg: ${t.bg}; --contact-card-bg: ${t.surface}; --contact-title: ${t.title}; --contact-text: ${t.text}; --contact-accent: ${t.primary}; --contact-accent-hover: ${t.primaryHover}; --contact-on-accent: ${t.onPrimary}; --contact-border: ${t.border};`;

  formNode.class = "contact-form ai-contact__form";
  formNode.attributes = { action: "#", method: "post" };
  formNode.style = `${contactVars} display: flex; flex-direction: column; gap: 16px; width: 100%; min-width: 0; ${maxWidthCss} margin: 0 auto; text-align: left; background: ${t.surface}; padding: 32px; border-radius: ${t.radius}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box; @media (max-width: 479px) { padding: 20px 16px; }`;

  const fieldsets = findAllNodesByClass(
    formNode.children || [],
    "js-container-input",
  );
  const fieldConfigs = [
    {
      name: "name",
      type: "text",
      label: plan.formNameLabel || "Your Name",
      multiline: false,
    },
    {
      name: "contact",
      type: "text",
      label: plan.formEmailLabel || plan.formPhoneLabel || "Phone or Email",
      multiline: false,
    },
    {
      name: "message",
      type: "text",
      label: plan.formMessageLabel || "Comments or Notes",
      multiline: true,
    },
  ];

  fieldsets.forEach((fs, idx) => {
    const cfg = fieldConfigs[idx];
    if (!cfg) return;

    fs.style = mergeInlineStyleWithNested(fs.style, "min-width: 0;");
    const fieldId = makeUid(`cf-${cfg.name}`);
    const legendSpan =
      findNodeByClass(fs.children || [], "field-t-span") ||
      findNodeByClass(fs.children || [], "field-textarea-span");
    if (legendSpan) legendSpan.text = cfg.label;

    const inputEl =
      findNodeByClass(fs.children || [], "field-t-input") ||
      findNodeByClass(fs.children || [], "field-textarea-textarea") ||
      findNodeByTag(fs.children || [], cfg.multiline ? "textarea" : "input");
    if (inputEl) {
      inputEl.attributes = {
        ...(inputEl.attributes || {}),
        id: fieldId,
        name: cfg.name,
        placeholder: " ",
        ...(!cfg.multiline ? { type: cfg.type, required: "required" } : {}),
      };
    }

    const labelEl =
      findNodeByClass(fs.children || [], "field-t-label") ||
      findNodeByClass(fs.children || [], "field-textarea-label") ||
      findNodeByTag(fs.children || [], "label");
    if (labelEl) {
      labelEl.text = cfg.label;
      labelEl.attributes = { ...(labelEl.attributes || {}), for: fieldId };
    }
  });

  const checkWrap = findNodeByClass(formNode.children || [], "input-check");
  if (checkWrap) {
    const checkId = makeUid("cf-consent");
    const checkInput = findNodeByClass(
      checkWrap.children || [],
      "input-check-native",
    );
    if (checkInput) {
      checkInput.attributes = {
        id: checkId,
        name: "consent",
        type: "checkbox",
        required: "required",
      };
    }
    const checkLabel = findNodeByClass(
      checkWrap.children || [],
      "input-check-label",
    );
    if (checkLabel) {
      checkLabel.text =
        plan.formConsentText || "I agree to the processing of personal data";
      checkLabel.attributes = { for: checkId };
    }
  }

  const submitBtn = findNodeByClass(
    formNode.children || [],
    "contact-form__submit",
  );
  if (submitBtn) {
    submitBtn.text =
      plan.formSubmitLabel || plan.primaryButtonLabel || "Send Request";
    submitBtn.attributes = { type: "submit" };
  }
}

function buildContactContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[]; isStandaloneSection?: boolean } {
  const t = theme.css!;
  const scripts: HtmlNode[] = [];

  if (displayMode === "request-card") {
    const rawReq = cloneNodes(formRequestJson);
    const reqForm = normalizeLegacyTemplateVars(
      rawReq.find((n) => n.tag !== "script")!,
      theme,
    );
    scripts.push(...rawReq.filter((n) => n.tag === "script"));

    reqForm.style = mergeInlineStyleWithNested(reqForm.style, "min-width: 0;");
    const titleEl = findNodeByClass(
      reqForm.children || [],
      "form-header__title",
    );
    if (titleEl) titleEl.text = plan.title || "Contact Us";

    const inputsWrap = findNodeByClass(reqForm.children || [], "form-inputs");
    if (inputsWrap) {
      const inputs = (inputsWrap.children || []).map(
        (unit) =>
          findNodeByTag([unit], "input") || findNodeByTag([unit], "textarea"),
      );
      if (inputs[0])
        inputs[0].attributes = {
          ...(inputs[0].attributes || {}),
          placeholder: plan.formNameLabel || "Your name",
        };
      if (inputs[2])
        inputs[2].attributes = {
          ...(inputs[2].attributes || {}),
          placeholder: plan.formPhoneLabel || "+1 (800) 555-0199",
        };
      if (inputs[3])
        inputs[3].attributes = {
          ...(inputs[3].attributes || {}),
          placeholder: plan.formEmailLabel || "Email",
        };
      if (inputs[4])
        inputs[4].attributes = {
          ...(inputs[4].attributes || {}),
          placeholder: plan.formMessageLabel || "Message",
        };
    }

    const submitBtn = findNodeByClass(reqForm.children || [], "btn-primary");
    if (submitBtn) {
      submitBtn.text =
        plan.formSubmitLabel || plan.primaryButtonLabel || "Send Request";
    }

    return { node: reqForm, scripts };
  }

  const rawContact = cloneNodes(contactFormJson);
  const contactSection = normalizeLegacyTemplateVars(
    rawContact.find((n) => n.tag !== "script")!,
    theme,
  );
  scripts.push(...rawContact.filter((n) => n.tag === "script"));

  if (displayMode === "contact-form") {
    contactSection.class = "contact-section";
    contactSection.style = `${t.rootVarsDecl} --contact-bg: ${t.bg}; --contact-card-bg: ${t.surface}; --contact-title: ${t.title}; --contact-text: ${t.text}; --contact-accent: ${t.primary}; --contact-accent-hover: ${t.primaryHover}; --contact-on-accent: ${t.onPrimary}; --contact-border: ${t.border}; width: 100%; padding: 72px 0px; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; position: relative; box-sizing: border-box;`;

    const titleEl = findNodeByClass(
      contactSection.children || [],
      "contact-section__title",
    );
    if (titleEl) {
      titleEl.text = plan.title || "Submit a Request Online";
      titleEl.style = `font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; font-weight: 700; color: ${t.title}; margin: 0 0 12px 0; line-height: ${t.lhHeading};`;
    }

    const subtitleEl = findNodeByClass(
      contactSection.children || [],
      "contact-section__subtitle",
    );
    if (subtitleEl) {
      subtitleEl.text =
        plan.subtitle || "Send us a message and we will reply shortly.";
      subtitleEl.style = `font-family: ${t.fontBody}; font-size: ${t.sizeBody}; color: ${t.text}; margin: 0 0 32px 0; line-height: ${t.lhBody};`;
    }

    const innerForm = findNodeByClass(
      contactSection.children || [],
      "contact-form",
    );
    if (innerForm) {
      hydrateContactFormNode(innerForm, plan, theme, { fullWidth: true });
    }

    const containerEl = findNodeByClass(
      contactSection.children || [],
      "container",
    );
    if (containerEl) {
      const containerTpl = cloneNodes(containerJson)[0];
      containerEl.class = "container";
      containerEl.style = containerTpl.style || containerEl.style;
      containerEl.children = [
        {
          tag: "div",
          text: "",
          class: "ai-contact__wrap",
          style:
            "width: 100%; max-width: 640px; margin: 0 auto; padding: 0; box-sizing: border-box; text-align: center;",
          attributes: {},
          children: Array.isArray(containerEl.children)
            ? containerEl.children
            : [],
        },
      ];
    }

    return { node: contactSection, scripts, isStandaloneSection: true };
  }

  const templateForm = findNodeByClass(
    contactSection.children || [],
    "contact-form",
  )!;
  const isSplitContacts = displayMode === "split-contacts";
  hydrateContactFormNode(templateForm, plan, theme, {
    fullWidth: isSplitContacts,
  });

  if (isSplitContacts) {
    const infoCard = makeCardNode(
      "ai-contact__info-card",
      `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 32px; box-sizing: border-box; min-width: 0; display: flex; flex-direction: column; gap: 16px; box-shadow: ${t.shadow}; @media (max-width: 479px) { padding: 20px 16px; }`,
    );
    infoCard.children = [
      makeHeadingNode(
        "h3",
        "Direct Contacts",
        "ai-contact__info-title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
      ),
      makeParagraphNode(
        plan.contactPhone || "+1 (800) 555-0199",
        "ai-contact__info-item",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title}; font-weight: 600;`,
      ),
      makeParagraphNode(
        plan.contactEmail || "hello@example.com",
        "ai-contact__info-item",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.primary};`,
      ),
      makeParagraphNode(
        plan.contactAddress || "120 Market St, Suite 400",
        "ai-contact__info-item",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
      ),
      makeParagraphNode(
        plan.contactHours || "Mon–Fri: 09:00 – 18:00",
        "ai-contact__info-item",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
      ),
    ];

    return {
      node: {
        tag: "div",
        text: "",
        class: "ai-contact__split",
        style:
          "display: grid; grid-template-columns: minmax(260px, 0.85fr) minmax(320px, 1.15fr); gap: 28px; width: 100%; align-items: stretch; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
        attributes: {},
        children: [infoCard, templateForm],
      },
      scripts,
    };
  }

  return { node: templateForm, scripts };
}

function buildCtaContent(
  plan: SectionAiPlan,
  alignLeft: boolean,
  displayMode: SectionDisplayMode,
  density: VisualDensity,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const scripts: HtmlNode[] = [];
  const primaryLabel = plan.primaryButtonLabel || "Get Started";
  const primaryHref = plan.primaryButtonHref || "#contact";
  const useModalPrimary =
    displayMode === "modal-cta" ||
    shouldUseActionModal(primaryLabel, primaryHref);

  let primaryNode: HtmlNode;
  if (useModalPrimary) {
    const modalRes = makeModalTriggerBlock({
      label: primaryLabel,
      modalTitle: plan.title,
      modalText: plan.subtitle,
      submitLabel: primaryLabel,
      className: "ai-cta__btn",
      variant: "primary",
      theme,
    });
    primaryNode = modalRes.node;
    scripts.push(...modalRes.scripts);
  } else {
    primaryNode = makeButtonLinkNode(
      primaryLabel,
      primaryHref,
      "ai-cta__btn",
      "primary",
      theme,
    );
  }

  const buttons: HtmlNode[] = [primaryNode];

  if (plan.secondaryButtonLabel) {
    const secHref = plan.secondaryButtonHref || "#features";
    if (shouldUseActionModal(plan.secondaryButtonLabel, secHref)) {
      const secModal = makeModalTriggerBlock({
        label: plan.secondaryButtonLabel,
        modalTitle: plan.title,
        modalText: plan.subtitle,
        submitLabel: plan.secondaryButtonLabel,
        className: "ai-cta__btn-secondary",
        variant: "secondary",
        theme,
      });
      buttons.push(secModal.node);
      scripts.push(...secModal.scripts);
    } else {
      buttons.push(
        makeButtonLinkNode(
          plan.secondaryButtonLabel,
          secHref,
          "ai-cta__btn-secondary",
          "secondary",
          theme,
        ),
      );
    }
  }

  const actionsRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-cta__actions",
    style: `display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: ${alignLeft ? "flex-start" : "center"};`,
    attributes: {},
    children: buttons,
  };

  if (density === "clean" || !plan.proofBullets?.length) {
    return { node: actionsRow, scripts };
  }

  const proofRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-cta__proof",
    style: `display: flex; flex-wrap: wrap; gap: ${density === "maximal" ? "10px" : "16px"}; justify-content: ${alignLeft ? "flex-start" : "center"};`,
    attributes: {},
    children: plan.proofBullets.slice(0, 3).map((b) => ({
      tag: "span",
      text: `✓ ${b}`,
      class: "ai-cta__proof-item",
      style:
        density === "maximal"
          ? `padding: 6px 12px; border-radius: ${t.radiusBtn}; background: ${t.surface}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 32%, ${t.border}); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title}; font-weight: 600;`
          : `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text}; font-weight: 500;`,
      attributes: {},
      children: [],
    })),
  };

  return {
    node: {
      tag: "div",
      text: "",
      class: "ai-cta__stack",
      style: `display: flex; flex-direction: column; gap: 18px; align-items: ${alignLeft ? "flex-start" : "center"};`,
      attributes: {},
      children: [actionsRow, proofRow],
    },
    scripts,
  };
}

export function buildSectionFromTemplates(params: {
  plan: SectionAiPlan;
  sectionType: TemplateSectionType;
  layoutVariant: SectionLayoutVariant;
  displayMode?: SectionDisplayMode;
  theme: ThemeConfig;
  rootCssVars?: string;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
  countUpStats?: boolean;
}): HtmlNode[] {
  const {
    plan,
    sectionType,
    layoutVariant,
    displayMode = "default",
    theme,
    rootCssVars,
    anchorId,
    surfaceTone = "base",
    density = "rich",
    animPreset = "none",
    parallaxSpeed = 0,
    hasBgImage = false,
    bgOverlayOpacity = 0.88,
    countUpStats = false,
  } = params;
  const prefix = `ai-${sectionType}`;
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, prefix);

  const effectiveLayoutVariant: SectionLayoutVariant =
    sectionType === "contact" && displayMode === "split-contacts"
      ? "centered"
      : layoutVariant;

  const alignLeft =
    effectiveLayoutVariant === "split-left" ||
    effectiveLayoutVariant === "split-right" ||
    effectiveLayoutVariant === "sticky-sidebar";

  const sectionClass =
    sectionType === "testimonials" ? "ai-reviews" : `ai-${sectionType}`;

  const introNodes = buildIntroNodes(
    plan,
    sectionClass,
    dualTheme,
    alignLeft,
    density,
  );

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

  if (alignLeft && sectionType !== "cta" && plan.primaryButtonLabel) {
    const introHref = plan.primaryButtonHref || "#contact";
    if (shouldUseActionModal(plan.primaryButtonLabel, introHref)) {
      const introModal = makeModalTriggerBlock({
        label: plan.primaryButtonLabel,
        modalTitle: plan.title,
        modalText: plan.subtitle,
        submitLabel: plan.primaryButtonLabel,
        className: `${sectionClass}__intro-cta`,
        variant: "primary",
        theme: dualTheme,
      });
      introNodes.push(introModal.node);
      pushUniqueScripts(introModal.scripts);
    } else {
      introNodes.push(
        makeButtonLinkNode(
          plan.primaryButtonLabel,
          introHref,
          `${sectionClass}__intro-cta`,
          "primary",
          dualTheme,
        ),
      );
    }
  }

  let contentNode: HtmlNode;
  let isStandaloneSection = false;

  if (sectionType === "pricing") {
    if (displayMode === "feature-matrix") {
      contentNode = buildPricingMatrixContent(plan, dualTheme);
    } else {
      const pricingRes = buildPricingContent(
        plan,
        effectiveLayoutVariant,
        density,
        dualTheme,
      );
      contentNode = pricingRes.node;
      pushUniqueScripts(pricingRes.scripts);
    }
  } else if (sectionType === "faq") {
    const faqRes = buildFaqContent(plan, displayMode, dualTheme);
    contentNode = faqRes.node;
    pushUniqueScripts(faqRes.scripts);
  } else if (sectionType === "testimonials") {
    const revRes = buildTestimonialsContent(
      plan,
      effectiveLayoutVariant,
      displayMode,
      density,
      dualTheme,
    );
    contentNode = revRes.node;
    isStandaloneSection = Boolean(revRes.isStandaloneSection);
    pushUniqueScripts(revRes.scripts);
  } else if (sectionType === "contact") {
    const contactRes = buildContactContent(plan, displayMode, dualTheme);
    contentNode = contactRes.node;
    isStandaloneSection = Boolean(contactRes.isStandaloneSection);
    pushUniqueScripts(contactRes.scripts);
  } else if (sectionType === "cta") {
    const ctaRes = buildCtaContent(
      plan,
      alignLeft,
      displayMode,
      density,
      dualTheme,
    );
    contentNode = ctaRes.node;
    pushUniqueScripts(ctaRes.scripts);
  } else if (sectionType === "stats") {
    const res = buildStatsContent(
      plan,
      effectiveLayoutVariant,
      dualTheme,
      displayMode,
      countUpStats,
    );
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "ratings") {
    const res = buildRatingsContent(plan, effectiveLayoutVariant, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "services") {
    const res = buildServicesContent(
      plan,
      effectiveLayoutVariant,
      displayMode,
      dualTheme,
    );
    contentNode = res.node;
    isStandaloneSection = Boolean(res.isStandaloneSection);
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "steps") {
    const res = buildStepsContent(plan, effectiveLayoutVariant, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "tabs") {
    const res = buildTabsContent(plan, displayMode, density, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "cases") {
    const res = buildCasesContent(plan, displayMode, dualTheme);
    contentNode = res.node;
    isStandaloneSection = Boolean(res.isStandaloneSection);
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "video") {
    const res = buildVideoContent(plan, displayMode, dualTheme);
    contentNode = res.node;
    isStandaloneSection = Boolean(res.isStandaloneSection);
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "comparison") {
    const res = buildComparisonContent(plan, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "team") {
    const res = buildTeamContent(plan, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "logos") {
    const res = buildLogosContent(plan, displayMode, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "calculator") {
    const res = buildCalculatorContent(plan, displayMode, dualTheme);
    contentNode = res.node;
    isStandaloneSection = Boolean(res.isStandaloneSection);
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "integrations") {
    const res = buildIntegrationsContent(
      plan,
      effectiveLayoutVariant,
      dualTheme,
    );
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "lead-magnet") {
    const res = buildLeadMagnetContent(plan, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "roadmap") {
    const res = buildRoadmapContent(plan, displayMode, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "blog") {
    const res = buildBlogContent(plan, density, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "story") {
    const res = buildStoryContent(plan, displayMode, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "countdown") {
    const res = buildCountdownContent(plan, displayMode, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (
    sectionType === "table-kpi-dashboard" ||
    sectionType === "table-data-grid" ||
    sectionType === "table-finance-ledger" ||
    sectionType === "table-pricing-matrix" ||
    sectionType === "table-schedule-sla"
  ) {
    const res = buildDashboardTableContent(sectionType, plan, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else {
    contentNode = buildFeaturesContent(
      plan,
      effectiveLayoutVariant,
      density,
      dualTheme,
    );
  }

  const bgImageSrc = pickSectionPoster(sectionType);

  let sectionNode: HtmlNode;
  if (isStandaloneSection) {
    const surfaceCss = getSectionSurfaceCss(surfaceTone, density, dualTheme);
    const innerContainer = findNodeByClass(
      contentNode.children || [],
      "container",
    );
    if (innerContainer) {
      innerContainer.style = mergeInlineStyleWithNested(
        innerContainer.style,
        "position: relative; z-index: 1;",
      );
      if (animPreset && animPreset !== "none") {
        innerContainer.attributes = {
          ...(innerContainer.attributes || {}),
          "data-anim":
            animPreset === "stagger-children" ? "fade-up" : animPreset,
        };
      }
    } else if (animPreset && animPreset !== "none") {
      contentNode.attributes = {
        ...(contentNode.attributes || {}),
        "data-anim": animPreset === "stagger-children" ? "fade-up" : animPreset,
      };
    }

    const standaloneChildren = hasBgImage
      ? [
          makeSectionBackgroundNode({
            sectionClass,
            theme: dualTheme,
            bgImageSrc,
            overlayOpacity: bgOverlayOpacity,
            parallaxSpeed,
          }),
          ...(Array.isArray(contentNode.children) ? contentNode.children : []),
        ]
      : contentNode.children;

    sectionNode = {
      ...contentNode,
      attributes: {
        ...(contentNode.attributes || {}),
        ...(anchorId ? { id: anchorId } : {}),
      },
      style: mergeInlineStyleWithNested(
        contentNode.style,
        `${surfaceCss} position: relative; overflow: hidden;`,
      ),
      children: standaloneChildren,
    };
  } else {
    sectionNode = wrapInSectionLayout({
      introNodes,
      contentNode,
      sectionClass,
      layoutVariant: effectiveLayoutVariant,
      theme: dualTheme,
      rootCssVars,
      anchorId,
      surfaceTone,
      density,
      animPreset,
      parallaxSpeed,
      hasBgImage,
      bgImageSrc,
      bgOverlayOpacity,
    });
  }

  const scopeUid = makeShortUid();
  return applySectionScopeModifiers([sectionNode, ...scripts], scopeUid);
}
