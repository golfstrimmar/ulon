import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "./generateAiSiteAction";
import {
  applySectionScopeModifiers,
  buildDualLayerThemeProxy,
  makeShortUid,
  type ThemeConfig,
} from "./aiSectionTokenUtils";
import {
  buildIntroNodes,
  cloneChevronIcon,
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  makeButtonLinkNode,
  makeCardNode,
  makeHeadingNode,
  makeIconNode,
  makeParagraphNode,
  makeUid,
  normalizeLegacyTemplateVars,
  wrapInSectionLayout,
  type SectionAiPlan,
  type SectionDisplayMode,
} from "./sectionTemplateHelpers";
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
} from "./sectionLandingBuilders";

import buttonJson from "../../public/json/buttons/button.json";
import sliderJson from "../../public/json/sliders/slider.json";
import carouselJson from "../../public/json/sliders/carousel.json";
import centerScaleJson from "../../public/json/sliders/swiper-center-scale.json";
import accordionJson from "../../public/json/sections/accordion.json";
import tabUnoJson from "../../public/json/sections/tab-uno.json";
import tabHoverJson from "../../public/json/sections/tab-hover.json";
import modalJson from "../../public/json/sections/modal.json";
import formJson from "../../public/json/forms/form.json";
import formRequestJson from "../../public/json/forms/form-request.json";
import inputFieldJson from "../../public/json/inputs/input-field.json";
import fCheckJson from "../../public/json/inputs/f-check.json";

export type {
  SectionAiPlan,
  SectionDisplayMode,
  SectionItemPlan,
} from "./sectionTemplateHelpers";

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
  | "cta";

function buildFeaturesContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const isBento = layoutVariant === "bento";
  const isRow =
    layoutVariant === "alternating" || layoutVariant === "sticky-sidebar";
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss}`;

  const items = plan.items.slice(0, 6);

  return {
    tag: "div",
    text: "",
    class: "ai-features__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
      : isRow
        ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const isWide = isBento && (idx === 0 || idx === 3);
      const card = makeCardNode(
        isWide
          ? "ai-features__card--wide ai-features__card"
          : "ai-features__card",
        `${cardStyle}${
          isWide
            ? " grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }"
            : ""
        }${
          layoutVariant === "alternating"
            ? " flex-direction: row; align-items: center; gap: 20px;"
            : ""
        }`,
      );

      const iconBox: HtmlNode = {
        tag: "div",
        text: "",
        class: "ai-features__icon-box",
        style: `display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0;`,
        attributes: {},
        children: [
          makeIconNode(
            item.svgPaths || ["M13 10V3L4 14h7v7l9-11h-7Z"],
            20,
            "ai-features__icon svg-wrapper",
          ),
        ],
      };

      const numBadge: HtmlNode = {
        tag: "span",
        text: item.badge || String(idx + 1).padStart(2, "0"),
        class: "ai-features__num",
        style: `font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.primary};`,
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
          style: "display: flex; flex-direction: column; gap: 6px;",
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
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const isAlternating = layoutVariant === "alternating";
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 28px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow}; ${t.backdropCss}`;

  return {
    tag: "div",
    text: "",
    class: "ai-pricing__grid",
    style: isAlternating
      ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
      : "display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; width: 100%; align-items: stretch;",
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
        }${tier.featured ? ` border-color: ${t.primary};` : ""}`,
      );

      const cardChildren: HtmlNode[] = [
        makeHeadingNode(
          "h3",
          tier.title,
          "ai-pricing__name",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
        ),
        {
          tag: "div",
          text: tier.price || "",
          class: "ai-pricing__price",
          style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH1}; line-height: 1.1; font-weight: 800; color: ${t.primary};`,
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
            "list-style: none; margin: 4px 0 8px; padding: 0; display: flex; flex-direction: column; gap: 8px;",
          attributes: {},
          children: tier.bullets.slice(0, 5).map((b) => ({
            tag: "li",
            text: "",
            class: "ai-pricing__list-item",
            style: `display: flex; align-items: center; gap: 8px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
            attributes: {},
            children: [
              {
                tag: "span",
                text: "✓",
                class: "ai-pricing__check",
                style: `color: ${t.primary}; font-weight: 700;`,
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

      const ctaBtn = makeButtonLinkNode(
        tier.ctaLabel || plan.primaryButtonLabel || "Select",
        tier.ctaHref || "#contact",
        tier.featured
          ? "ai-pricing__cta--featured ai-pricing__cta"
          : "ai-pricing__cta",
        tier.featured ? "primary" : "secondary",
        theme,
      );
      if (!isAlternating) {
        ctaBtn.style = `${ctaBtn.style} margin-top: auto; width: 100%; box-sizing: border-box;`;
      }
      cardChildren.push(ctaBtn);

      card.children = cardChildren;
      return card;
    }),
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
      if (top) top.text = item.title;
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
          "display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 780px; margin: 0 auto;",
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
                ? "ai-faq__btn tabs__btn _is-active"
                : "ai-faq__btn tabs__btn",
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
                ? "ai-faq__pane tabs__pane _is-active"
                : "ai-faq__pane tabs__pane",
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
          "display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 780px; margin: 0 auto;",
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
  accContainer.style =
    `${accContainer.style || ""} max-width: 820px; margin: 0 auto; color: ${t.title};`.trim();

  if (tplAccordionItem) {
    accContainer.children = items.map((item, idx) => {
      const itemNode = cloneNodes([tplAccordionItem])[0];
      itemNode.class = idx === 0 ? "accordion _is-active" : "accordion";
      itemNode.style =
        `${itemNode.style || ""} background: ${t.surface}; border-color: ${t.border};`.trim();
      const header = findNodeByClass(
        itemNode.children || [],
        "accordion-header",
      );
      if (header) header.text = item.title;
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
  theme: ThemeConfig,
): HtmlNode[] {
  const t = theme.css!;
  return [
    {
      tag: "div",
      text: "★★★★★",
      class: "ai-reviews__stars",
      style: `color: var(--site-warning, ${t.primary}); font-size: 14px; letter-spacing: 2px;`,
      attributes: {},
      children: [],
    },
    makeParagraphNode(
      `“${review.description}”`,
      "ai-reviews__quote",
      `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.title};`,
    ),
    {
      tag: "div",
      text: "",
      class: "ai-reviews__author",
      style: "margin-top: auto; padding-top: 8px;",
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
        ...(review.role
          ? [
              {
                tag: "div",
                text: review.role,
                class: "ai-reviews__role",
                style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
                attributes: {},
                children: [],
              },
            ]
          : []),
      ],
    },
  ];
}

function buildTestimonialsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: SectionDisplayMode,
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

    root.class = "swiper-custom ai-reviews-slider";
    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    if (wrapper) {
      const tplSlide = wrapper.children?.[0];
      wrapper.children = items.map((review) => {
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
        const contentBox = findNodeByClass(
          slide.children || [],
          "slide-content",
        );
        if (contentBox) {
          contentBox.style = `height: 100%; padding: 24px; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; margin: 0 auto; display: flex; flex-direction: column; gap: 12px;`;
          contentBox.children = buildReviewCardChildren(review, theme);
        }
        return slide;
      });
    }

    return { node: root, scripts };
  }

  if (displayMode === "center-slider") {
    const rawNodes = cloneNodes(centerScaleJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `swiper-center-scale ai-reviews-spotlight ${t.themeClass}`.trim();
    root.style =
      `--slider-border: ${t.border}; --slider-surface: ${t.surface}; --slider-text: ${t.title}; ${root.style || ""} ${t.rootVarsDecl} background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`.trim();

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    if (wrapper) {
      const tplSlide = wrapper.children?.[0];
      wrapper.children = items.map((review) => {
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
          card.style = `min-height: 240px; height: auto; padding: 24px; border: ${t.borderWidth} solid var(--slider-border, ${t.border}); margin: 0 auto; display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-start; gap: 12px; background: var(--slider-surface, ${t.surface}); color: var(--slider-text, ${t.title}); border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);`;
          card.children = buildReviewCardChildren(review, theme);
        }
        return slide;
      });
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

    root.class = `carousel-section ai-reviews-carousel ${t.themeClass}`.trim();
    root.style =
      `${root.style || ""} ${t.rootVarsDecl} background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`.trim();

    const titleEl = findNodeByClass(root.children || [], "carousel__title");
    if (titleEl) {
      titleEl.text = plan.title;
      titleEl.style =
        `${titleEl.style || ""} color: ${t.title}; font-family: ${t.fontDisplay};`.trim();
    }
    const textEl = findNodeByClass(root.children || [], "carousel__text");
    if (textEl) {
      textEl.text = plan.subtitle;
      textEl.style =
        `${textEl.style || ""} color: ${t.text}; font-family: ${t.fontBody};`.trim();
    }

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    if (wrapper) {
      const tplSlide = wrapper.children?.[0];
      wrapper.children = items.map((review) => {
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
        const contentBox = findNodeByClass(
          slide.children || [],
          "slide-content",
        );
        if (contentBox) {
          contentBox.style = `height: 100%; padding: 24px; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; margin: 0 auto; display: flex; flex-direction: column; gap: 12px;`;
          contentBox.children = buildReviewCardChildren(review, theme);
        }
        return slide;
      });
    }

    return { node: root, scripts, isStandaloneSection: true };
  }

  const isBento = layoutVariant === "bento";
  const isRow =
    layoutVariant === "alternating" || layoutVariant === "sticky-sidebar";
  const cardStyle = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow}; ${t.backdropCss}`;

  return {
    node: {
      tag: "div",
      text: "",
      class: "ai-reviews__grid",
      style: isBento
        ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
        : isRow
          ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
          : "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; width: 100%;",
      attributes: {},
      children: items.slice(0, 4).map((review, idx) => {
        const isWide = isBento && idx === 0;
        const card = makeCardNode(
          isWide
            ? "ai-reviews__card--wide ai-reviews__card"
            : "ai-reviews__card",
          `${cardStyle}${
            isWide
              ? " grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }"
              : ""
          }`,
        );
        card.children = buildReviewCardChildren(review, theme);
        return card;
      }),
    },
    scripts: [],
  };
}

function buildFloatingInputField(params: {
  id: string;
  name: string;
  label: string;
  type?: string;
  multiline?: boolean;
  theme: ThemeConfig;
}): { node: HtmlNode; scripts: HtmlNode[] } {
  const { id, name, label, type = "text", multiline = false, theme } = params;
  const t = theme.css!;
  const fieldNodes = cloneNodes(inputFieldJson);
  const fieldset = fieldNodes.find((n) => n.tag !== "script")!;
  const scripts = fieldNodes.filter((n) => n.tag === "script");

  const activeSelector = multiline
    ? "&:has(textarea:focus), &:has(textarea:not(:placeholder-shown))"
    : "&:has(input:focus), &:has(input:not(:placeholder-shown))";
  const focusSelector = multiline
    ? "&:has(textarea:focus)"
    : "&:has(input:focus)";
  const filledSelector = multiline
    ? "&:has(textarea:not(:placeholder-shown))"
    : "&:has(input:not(:placeholder-shown))";

  fieldset.class = multiline
    ? "ai-contact__field--textarea ai-contact__field field-t js-container-input"
    : "ai-contact__field field-t js-container-input";
  fieldset.style = `--field-border: ${t.border}; --field-accent: ${t.primary}; --field-text: ${t.title}; position: relative; width: 100%; text-align: left; display: block; padding: 0 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; outline: none; transition: border-color 200ms ease; ${
    multiline ? "min-height: 112px; height: auto;" : "height: 44px;"
  } background: ${t.surface}; box-sizing: border-box; &:hover { border-color: ${t.primary}; } ${activeSelector} { border-color: ${t.primary}; } ${focusSelector} > legend, ${filledSelector} > legend { visibility: visible; max-width: 100%; } ${focusSelector} > label, ${filledSelector} > label { top: 0; padding: 0 6px; left: 8px; color: ${t.primary}; transform: translateY(-50%); font-size: 11px; background: ${t.surface}; }`;

  const legendEl = findNodeByClass(fieldset.children || [], "field-t-legend");
  if (legendEl) {
    legendEl.style =
      "display: block; width: auto; float: none; padding: 0; font-size: 11px; visibility: hidden; max-width: 0%; height: 0; transition: max-width 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit; white-space: nowrap;";
    const legendSpan = findNodeByClass(legendEl.children || [], "field-t-span");
    if (legendSpan) {
      legendSpan.text = label;
      legendSpan.style =
        "padding: 0 5px; display: inline-block; max-height: 11px; line-height: 1; opacity: 0; transition: all 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit;";
    }
  }

  const inputEl = findNodeByClass(fieldset.children || [], "field-t-input");
  if (inputEl) {
    if (multiline) {
      inputEl.tag = "textarea";
      inputEl.class = "ai-contact__textarea field-t-input";
      inputEl.attributes = {
        id,
        name,
        rows: "4",
        placeholder: label,
      };
      inputEl.style = `display: block; width: 100%; min-height: 110px; padding: 14px 2px; border: 0; appearance: none; outline: none; background-color: transparent; resize: vertical; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; box-sizing: border-box; &::placeholder { opacity: 0; }`;
    } else {
      inputEl.class = "ai-contact__input field-t-input";
      inputEl.attributes = {
        id,
        name,
        type,
        required: "true",
        placeholder: label,
      };
      inputEl.style = `display: block; width: 100%; height: 100%; padding: 0 12px; border: 0; appearance: none; outline: none; background-color: transparent; position: absolute; top: 50%; transform: translateY(-50%); left: 0; z-index: 10; min-height: 42px; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; box-sizing: border-box; &::placeholder { opacity: 0; }`;
    }
  }

  const labelEl = findNodeByClass(fieldset.children || [], "field-t-label");
  if (labelEl) {
    labelEl.class = multiline
      ? "ai-contact__label--textarea ai-contact__label field-t-label"
      : "ai-contact__label field-t-label";
    labelEl.text = label;
    labelEl.attributes = { for: id };
    labelEl.style = `display: inline-block; position: absolute; ${
      multiline ? "top: 20px;" : "top: 50%;"
    } transform: translateY(-50%); left: 12px; z-index: 20; color: ${t.text}; font-family: ${t.fontBody}; font-size: 13px; padding: 0; transition: all 200ms ease; pointer-events: none; background: ${t.surface};`;
  }

  return { node: fieldset, scripts };
}

function buildContactContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const scripts: HtmlNode[] = [];

  if (displayMode === "request-card") {
    const rawReq = cloneNodes(formRequestJson);
    const reqForm = normalizeLegacyTemplateVars(
      rawReq.find((n) => n.tag !== "script")!,
      theme,
    );
    scripts.push(...rawReq.filter((n) => n.tag === "script"));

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
      if (inputs[0]) {
        inputs[0].attributes = {
          ...(inputs[0].attributes || {}),
          placeholder: plan.formNameLabel || "Your name",
        };
      }
      if (inputs[2]) {
        inputs[2].attributes = {
          ...(inputs[2].attributes || {}),
          placeholder: plan.formPhoneLabel || "+1 (800) 555-0199",
        };
      }
      if (inputs[3]) {
        inputs[3].attributes = {
          ...(inputs[3].attributes || {}),
          placeholder: plan.formEmailLabel || "Email",
        };
      }
      if (inputs[4]) {
        inputs[4].attributes = {
          ...(inputs[4].attributes || {}),
          placeholder: plan.formMessageLabel || "Message",
        };
      }
    }

    const submitBtn = findNodeByClass(reqForm.children || [], "btn-primary");
    if (submitBtn) {
      submitBtn.text =
        plan.formSubmitLabel || plan.primaryButtonLabel || "Send Request";
    }

    return { node: reqForm, scripts };
  }

  const formCard = makeCardNode(
    "ai-contact__card",
    `width: 100%; max-width: 560px; margin: 0 auto; padding: 32px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box;`,
  );

  const formNode = cloneNodes(formJson)[0];
  formNode.class = "ai-contact__form form";
  formNode.attributes = { action: "#", method: "post" };
  formNode.style = "display: flex; flex-direction: column; gap: 14px;";

  const nameField = buildFloatingInputField({
    id: makeUid("contact-name"),
    name: "name",
    label: plan.formNameLabel || "Name",
    type: "text",
    theme,
  });
  const emailField = buildFloatingInputField({
    id: makeUid("contact-email"),
    name: "email",
    label: plan.formEmailLabel || "Email",
    type: "email",
    theme,
  });
  const msgField = buildFloatingInputField({
    id: makeUid("contact-msg"),
    name: "message",
    label: plan.formMessageLabel || "Message",
    multiline: true,
    theme,
  });

  scripts.push(
    ...nameField.scripts,
    ...emailField.scripts,
    ...msgField.scripts,
  );

  const checkNodes = cloneNodes(fCheckJson);
  const checkRoot = checkNodes.find((n) => n.tag !== "script")!;
  scripts.push(...checkNodes.filter((n) => n.tag === "script"));

  const checkId = makeUid("contact-consent");
  checkRoot.class = "ai-contact__consent input-check";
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
    checkLabel.text = plan.formConsentText || "I agree to the Privacy Policy";
    checkLabel.attributes = { for: checkId };
    checkLabel.style = `position: relative; display: inline-flex; align-items: center; padding-left: 24px; cursor: pointer; font-family: ${t.fontBody}; font-size: 12px; line-height: 1.4; color: ${t.text}; user-select: none; &::before { content: ''; position: absolute; left: 0; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; border-radius: ${t.radiusBtn}; background-color: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; transition: all 0.2s ease; box-sizing: border-box; } &::after { content: ''; position: absolute; left: 5px; top: 50%; width: 4px; height: 8px; border: solid ${t.onPrimary}; border-width: 0 2px 2px 0; transform: translateY(-60%) rotate(45deg) scale(0); opacity: 0; transition: transform 0.15s ease-in-out, opacity 0.15s ease-in-out; box-sizing: border-box; } &:hover::before { border-color: ${t.primary}; }`;
  }

  const tplBtn = cloneNodes(buttonJson)[0];
  const submitBtn: HtmlNode = {
    ...tplBtn,
    tag: "button",
    text: plan.formSubmitLabel || plan.primaryButtonLabel || "Send message",
    class: `ai-contact__submit ${tplBtn.class || "btn"}`.trim(),
    style: `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; height: 44px; padding: 0 24px; border-radius: var(--btn-radius); border: ${t.borderWidth} solid ${t.border}; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; cursor: pointer; box-shadow: ${t.shadow}; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: var(--btn-hover); }`,
    attributes: { type: "submit" },
    children: [],
  };

  formNode.children = [
    nameField.node,
    emailField.node,
    msgField.node,
    checkRoot,
    submitBtn,
  ];
  formCard.children = [formNode];

  if (displayMode === "split-contacts") {
    const infoCard = makeCardNode(
      "ai-contact__info-card",
      `background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 28px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px;`,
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
          "display: grid; grid-template-columns: minmax(240px, 0.85fr) minmax(300px, 1.15fr); gap: 24px; width: 100%; align-items: stretch; @media (max-width: 860px) { grid-template-columns: 1fr; }",
        attributes: {},
        children: [infoCard, formCard],
      },
      scripts,
    };
  }

  return { node: formCard, scripts };
}

function buildCtaContent(
  plan: SectionAiPlan,
  alignLeft: boolean,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const buttons: HtmlNode[] = [
    makeButtonLinkNode(
      plan.primaryButtonLabel,
      plan.primaryButtonHref,
      "ai-cta__btn",
      "primary",
      theme,
    ),
  ];

  const scripts: HtmlNode[] = [];

  if (displayMode === "modal-cta") {
    const rawModal = cloneNodes(modalJson);
    const modalRoot = normalizeLegacyTemplateVars(
      rawModal.find((n) => n.tag !== "script")!,
      theme,
    );
    scripts.push(...rawModal.filter((n) => n.tag === "script"));

    const modalId = makeUid("cta-modal");
    const openBtn = findNodeByClass(modalRoot.children || [], "btn-open");
    if (openBtn) {
      openBtn.text = plan.primaryButtonLabel || "Open Request Form";
      openBtn.attributes = { type: "button", "data-target": modalId };
    }
    const dialog = findNodeByClass(modalRoot.children || [], "mod-popup");
    if (dialog) {
      dialog.attributes = { id: modalId };
    }
    const modTitle = findNodeByClass(modalRoot.children || [], "mod__title");
    if (modTitle) modTitle.text = plan.title;
    const modText = findNodeByClass(modalRoot.children || [], "mod__text");
    if (modText) modText.text = plan.subtitle;

    buttons[0] = modalRoot;
  }

  if (plan.secondaryButtonLabel) {
    buttons.push(
      makeButtonLinkNode(
        plan.secondaryButtonLabel,
        plan.secondaryButtonHref,
        "ai-cta__btn-secondary",
        "secondary",
        theme,
      ),
    );
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "ai-cta__actions",
      style: `display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: ${alignLeft ? "flex-start" : "center"};`,
      attributes: {},
      children: buttons,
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
}): HtmlNode[] {
  const {
    plan,
    sectionType,
    layoutVariant,
    displayMode = "default",
    theme,
    rootCssVars,
  } = params;
  const prefix = `ai-${sectionType}`;
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, prefix);

  const alignLeft =
    layoutVariant === "split-left" ||
    layoutVariant === "split-right" ||
    layoutVariant === "sticky-sidebar";

  const sectionClass =
    sectionType === "testimonials" ? "ai-reviews" : `ai-${sectionType}`;

  const introNodes = buildIntroNodes(plan, sectionClass, dualTheme, alignLeft);

  if (alignLeft && sectionType !== "cta" && plan.primaryButtonLabel) {
    introNodes.push(
      makeButtonLinkNode(
        plan.primaryButtonLabel,
        plan.primaryButtonHref,
        `${sectionClass}__intro-cta`,
        "primary",
        dualTheme,
      ),
    );
  }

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

  let contentNode: HtmlNode;
  let isStandaloneSection = false;

  if (sectionType === "pricing") {
    contentNode = buildPricingContent(plan, layoutVariant, dualTheme);
  } else if (sectionType === "faq") {
    const faqRes = buildFaqContent(plan, displayMode, dualTheme);
    contentNode = faqRes.node;
    pushUniqueScripts(faqRes.scripts);
  } else if (sectionType === "testimonials") {
    const revRes = buildTestimonialsContent(
      plan,
      layoutVariant,
      displayMode,
      dualTheme,
    );
    contentNode = revRes.node;
    isStandaloneSection = Boolean(revRes.isStandaloneSection);
    pushUniqueScripts(revRes.scripts);
  } else if (sectionType === "contact") {
    const contactRes = buildContactContent(plan, displayMode, dualTheme);
    contentNode = contactRes.node;
    pushUniqueScripts(contactRes.scripts);
  } else if (sectionType === "cta") {
    const ctaRes = buildCtaContent(plan, alignLeft, displayMode, dualTheme);
    contentNode = ctaRes.node;
    pushUniqueScripts(ctaRes.scripts);
  } else if (sectionType === "stats") {
    const res = buildStatsContent(plan, layoutVariant, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "ratings") {
    const res = buildRatingsContent(plan, layoutVariant, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "services") {
    const res = buildServicesContent(
      plan,
      layoutVariant,
      displayMode,
      dualTheme,
    );
    contentNode = res.node;
    isStandaloneSection = Boolean(res.isStandaloneSection);
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "steps") {
    const res = buildStepsContent(plan, layoutVariant, dualTheme);
    contentNode = res.node;
    pushUniqueScripts(res.scripts);
  } else if (sectionType === "tabs") {
    const res = buildTabsContent(plan, displayMode, dualTheme);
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
  } else {
    contentNode = buildFeaturesContent(plan, layoutVariant, dualTheme);
  }

  const sectionNode = isStandaloneSection
    ? contentNode
    : wrapInSectionLayout({
        introNodes,
        contentNode,
        sectionClass,
        layoutVariant,
        theme: dualTheme,
        rootCssVars,
      });

  const scopeUid = makeShortUid();
  return applySectionScopeModifiers([sectionNode, ...scripts], scopeUid);
}
