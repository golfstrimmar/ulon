import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "./generateAiSiteAction";
import {
  buildDualLayerThemeProxy,
  type ThemeConfig,
} from "./aiSectionTokenUtils";

import heroJson from "../../public/json/sections/hero.json";
import containerJson from "../../public/json/container.json";
import h1Json from "../../public/json/h1.json";
import pJson from "../../public/json/p.json";
import buttonJson from "../../public/json/button.json";
import imgJson from "../../public/json/img.json";
import cardJson from "../../public/json/sections/card.json";
import bunnerSliderJson from "../../public/json/sliders/bunner-slider.json";

export interface HeroAiPlan {
  summary: string;
  badge: string;
  title: string;
  subtitle: string;
  primaryButtonLabel: string;
  primaryButtonHref: string;
  secondaryButtonLabel: string;
  secondaryButtonHref: string;
  backgroundImageAlt: string;
  metrics: Array<{ value: string; label: string }>;
  slides?: Array<{ title: string; subtitle: string; buttonLabel: string }>;
}

function cloneNodes(raw: unknown): HtmlNode[] {
  return JSON.parse(JSON.stringify(raw)) as HtmlNode[];
}

function findNodeByClass(
  nodes: HtmlNode[],
  className: string,
): HtmlNode | null {
  for (const node of nodes) {
    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    if (classes.includes(className)) return node;
    const found = Array.isArray(node.children)
      ? findNodeByClass(node.children, className)
      : null;
    if (found) return found;
  }
  return null;
}

function findNodeByTag(nodes: HtmlNode[], tagName: string): HtmlNode | null {
  for (const node of nodes) {
    if ((node.tag || "").toLowerCase() === tagName.toLowerCase()) return node;
    const found = Array.isArray(node.children)
      ? findNodeByTag(node.children, tagName)
      : null;
    if (found) return found;
  }
  return null;
}

function replaceBannerVarsWithSite(
  node: HtmlNode,
  t: NonNullable<ThemeConfig["css"]>,
): HtmlNode {
  const map: Array<[RegExp, string]> = [
    [/var\(\s*--banner-bg\s*\)/gi, t.bg],
    [/var\(\s*--banner-surface-alt\s*\)/gi, t.surfaceAlt],
    [/var\(\s*--banner-surface\s*\)/gi, t.surface],
    [/var\(\s*--banner-overlay\s*\)/gi, t.overlay],
    [/var\(\s*--banner-ctrl-text\s*\)/gi, t.title],
    [/var\(\s*--banner-text\s*\)/gi, t.title],
    [/var\(\s*--banner-border\s*\)/gi, t.border],
    [/var\(\s*--banner-primary-hover\s*\)/gi, t.primaryHover],
    [/var\(\s*--banner-primary\s*\)/gi, t.primary],
    [/var\(\s*--banner-on-primary\s*\)/gi, t.onPrimary],
  ];

  let style = node.style || "";
  for (const [re, target] of map) {
    style = style.replace(re, target);
  }

  style = style.replace(
    /font-family\s*:\s*([^;]+)(;?)/gi,
    (full, val: string, semi: string) => {
      const lower = val.trim().toLowerCase();
      if (lower === "inherit" || lower === "initial" || lower === "unset") {
        return full;
      }
      if (/var\(\s*--site-font-/i.test(val)) {
        return full;
      }
      return `font-family: ${t.fontBody}${semi}`;
    },
  );

  return {
    ...node,
    style,
    children: Array.isArray(node.children)
      ? node.children.map((ch) => replaceBannerVarsWithSite(ch, t))
      : node.children,
  };
}

export function buildHeroFromTemplates({
  plan,
  theme,
  layoutVariant,
  rootCssVars,
  showSlider = false,
}: {
  plan: HeroAiPlan;
  theme: ThemeConfig;
  layoutVariant: SectionLayoutVariant;
  rootCssVars: string;
  showSlider?: boolean;
}): HtmlNode[] {
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, "site");
  const t = dualTheme.css!;

  const root = cloneNodes(heroJson)[0];
  const containerTemplate = cloneNodes(containerJson)[0];
  const imageTemplate = cloneNodes(imgJson)[0];
  const cardTemplate = cloneNodes(cardJson)[0];
  const bunnerSliderNodes = cloneNodes(bunnerSliderJson);

  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";
  const isSplit =
    layoutVariant === "split-left" || layoutVariant === "split-right";
  const isCentered = !isSplit && layoutVariant !== "floating-card";

  root.class = "hero ai-hero";
  root.style = `${rootPrefix}${t.rootVarsDecl} width: 100%; min-height: 520px; padding: 88px 20px; box-sizing: border-box; display: flex; align-items: center; background: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden; border-radius: ${layoutVariant === "floating-card" ? t.radius : "0px"};`;

  const backgroundImage = findNodeByClass(root.children || [], "hero__bg");
  if (backgroundImage) {
    backgroundImage.attributes = {
      ...imageTemplate.attributes,
      alt: plan.backgroundImageAlt || "Hero visual",
    };
    backgroundImage.class = "hero__bg ai-hero__visual";
  }

  const overlay = findNodeByClass(root.children || [], "is");
  if (overlay) {
    overlay.style = `position: absolute; inset: 0; z-index: 1; background: linear-gradient(120deg, color-mix(in srgb, ${t.surfaceAlt} 92%, transparent), color-mix(in srgb, ${t.surfaceAlt} 62%, transparent));`;
  }

  const container =
    findNodeByClass(root.children || [], "container") || containerTemplate;
  container.class = "container ai-hero__container";
  container.style = `position: relative; z-index: 2; max-width: 1160px; width: 100%; margin: 0 auto; ${isSplit ? "display: grid; grid-template-columns: minmax(280px, 1fr) minmax(320px, 1.12fr); gap: 48px; align-items: center;" : "display: flex; flex-direction: column; align-items: center;"} @media (max-width: 860px) { display: flex; flex-direction: column; gap: 32px; }`;

  const content = findNodeByClass(
    container.children || [],
    "hero__content",
  ) || {
    tag: "div",
    text: "",
    class: "hero__content",
    style: "",
    attributes: {},
    children: [],
  };
  content.class = "hero__content ai-hero__content";
  content.style = `${isCentered ? "text-align: center; align-items: center;" : "text-align: left; align-items: flex-start;"} max-width: 680px; display: flex; flex-direction: column; gap: 18px;`;

  const titleTemplate = cloneNodes(h1Json)[0];
  titleTemplate.class = "hero__title ai-hero__title";
  titleTemplate.text = plan.title;
  titleTemplate.style = `margin: 0; max-width: 760px; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: ${t.lhHeading}; font-weight: 800; color: ${t.title}; @media (max-width: 768px) { font-size: ${t.sizeH1}; }`;

  const subtitleTemplate = cloneNodes(pJson)[0];
  subtitleTemplate.class = "hero__subtitle ai-hero__subtitle";
  subtitleTemplate.text = plan.subtitle;
  subtitleTemplate.style = `margin: 0; max-width: 620px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`;

  const badgeTemplate = cloneNodes(pJson)[0];
  badgeTemplate.tag = "span";
  badgeTemplate.class = "ai-hero__badge";
  badgeTemplate.text = plan.badge;
  badgeTemplate.style = `align-self: ${isCentered ? "center" : "flex-start"}; display: inline-flex; padding: 7px 12px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700;`;

  const actions = findNodeByClass(content.children || [], "hero__actions") || {
    tag: "div",
    text: "",
    class: "hero__actions",
    style: "",
    attributes: {},
    children: [],
  };
  actions.class = "hero__actions ai-hero__actions";
  actions.style = `display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; justify-content: ${isCentered ? "center" : "flex-start"};`;

  const primary = cloneNodes(buttonJson)[0];
  primary.tag = "a";
  primary.class = "hero__btn hero__btn--primary ai-hero__btn-primary";
  primary.text = plan.primaryButtonLabel;
  primary.attributes = { href: plan.primaryButtonHref || "#contact" };
  primary.style = `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 12px 22px; border: ${t.borderWidth} solid ${t.border}; border-radius: var(--btn-radius); background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: var(--btn-hover); }`;

  const secondary = cloneNodes(buttonJson)[0];
  secondary.tag = "a";
  secondary.class = "hero__btn hero__btn--secondary ai-hero__btn-secondary";
  secondary.text = plan.secondaryButtonLabel;
  secondary.attributes = { href: plan.secondaryButtonHref || "#features" };
  secondary.style = `--btn-bg: ${t.surface}; --btn-hover: ${t.surfaceAlt}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 12px 22px; border: ${t.borderWidth} solid ${t.border}; border-radius: var(--btn-radius); background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; ${t.backdropCss} text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: ${t.primary}; }`;
  actions.children = [primary, secondary];

  content.children = [badgeTemplate, titleTemplate, subtitleTemplate, actions];

  const visual = cardTemplate;
  visual.class = "card ai-hero__metrics-card";
  visual.style = `width: 100%; max-width: 520px; padding: 18px; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; background: ${t.surface}; box-shadow: ${t.shadow}; ${t.backdropCss} display: grid; grid-template-columns: repeat(${Math.min(plan.metrics.length || 3, 3)}, minmax(0, 1fr)); gap: 12px; box-sizing: border-box; @media (max-width: 560px) { grid-template-columns: 1fr; }`;
  visual.children = (
    plan.metrics.length > 0
      ? plan.metrics
      : [
          { value: "99.9%", label: "Uptime" },
          { value: "2.4x", label: "Growth" },
        ]
  ).map((metric) => ({
    tag: "div",
    text: "",
    class: "ai-hero__metric",
    style: `padding: 18px 14px; border-radius: ${t.radius}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; box-sizing: border-box;`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: metric.value,
        class: "ai-hero__metric-value",
        style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.1; font-weight: 800; color: ${t.primary};`,
        attributes: {},
        children: [],
      },
      {
        tag: "p",
        text: metric.label,
        class: "ai-hero__metric-label",
        style: `margin: 6px 0 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.35; color: ${t.text};`,
        attributes: {},
        children: [],
      },
    ],
  }));

  const rightVisual: HtmlNode = visual;

  if (showSlider) {
    const sliderRoot =
      bunnerSliderNodes.find((node) => node.tag === "section") ||
      bunnerSliderNodes[0];
    const sliderScript = bunnerSliderNodes.find(
      (node) => node.tag === "script",
    );

    sliderRoot.class = "bunner-slider ai-hero__slider";
    sliderRoot.style = `${rootPrefix}${t.rootVarsDecl} width: 100%; max-width: none; min-height: 620px; height: min(720px, 82vh); padding: 0; box-sizing: border-box; background: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden;`;

    const sliderContainer =
      findNodeByClass(sliderRoot.children || [], "bunner-slider__track") ||
      findNodeByClass(sliderRoot.children || [], "container");
    if (sliderContainer) {
      const swiper =
        findNodeByClass(sliderContainer.children || [], "bunner-swiper") ||
        findNodeByClass(sliderRoot.children || [], "bunner-swiper");
      const assets = (sliderRoot.children || []).filter(
        (child) => child.tag === "link",
      );
      sliderRoot.children = [...assets, ...(sliderContainer.children || [])];

      if (swiper) {
        swiper.class = "swiper bunner-swiper ai-hero__swiper";
        swiper.style =
          "width: 100%; height: 100%; min-height: 620px; padding: 0; overflow: hidden; position: relative;";

        const wrapper = findNodeByClass(
          swiper.children || [],
          "swiper-wrapper",
        );
        if (wrapper) {
          const templateSlides = (wrapper.children || []).filter((slide) =>
            (slide.class || "").split(/\s+/).includes("swiper-slide"),
          );
          const slides =
            plan.slides && plan.slides.length > 0
              ? plan.slides.slice(0, 3)
              : [
                  {
                    title: plan.title,
                    subtitle: plan.subtitle,
                    buttonLabel: plan.primaryButtonLabel,
                  },
                  {
                    title: plan.secondaryButtonLabel,
                    subtitle: plan.subtitle,
                    buttonLabel: plan.primaryButtonLabel,
                  },
                  {
                    title: plan.badge,
                    subtitle: plan.subtitle,
                    buttonLabel: plan.secondaryButtonLabel,
                  },
                ];

          wrapper.children = slides.map((slidePlan, index) => {
            const templateSlide = templateSlides[index];
            const slide = templateSlide
              ? (JSON.parse(JSON.stringify(templateSlide)) as HtmlNode)
              : {
                  tag: "div",
                  text: "",
                  class: "swiper-slide",
                  style: "",
                  attributes: {},
                  children: [],
                };

            const templateImage = findNodeByTag(
              templateSlide?.children || [],
              "img",
            );
            const slideImage = templateImage
              ? (JSON.parse(JSON.stringify(templateImage)) as HtmlNode)
              : cloneNodes(imgJson)[0];
            slideImage.class = "ai-hero__slider-image";
            slideImage.attributes = {
              ...(slideImage.attributes || {}),
              alt: `${slidePlan.title} background`,
            };
            slideImage.style =
              "position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; object-fit: cover; object-position: center;";

            const media: HtmlNode = {
              tag: "div",
              text: "",
              class: "is ai-hero__slider-media",
              style: `position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; overflow: hidden; &::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, color-mix(in srgb, ${t.surfaceAlt} 92%, transparent) 0%, color-mix(in srgb, ${t.surfaceAlt} 72%, transparent) 44%, transparent 100%); }`,
              attributes: {},
              children: [slideImage],
            };

            const slideTitle = cloneNodes(h1Json)[0];
            slideTitle.class = "ai-hero__slider-title";
            slideTitle.text = slidePlan.title;
            slideTitle.children = [];
            slideTitle.style = `margin: 0; max-width: 620px; color: ${t.title}; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: ${t.lhHeading}; font-weight: 800; @media (max-width: 768px) { font-size: ${t.sizeH1}; }`;

            const slideSubtitle = cloneNodes(pJson)[0];
            slideSubtitle.class = "ai-hero__slider-subtitle";
            slideSubtitle.text = slidePlan.subtitle;
            slideSubtitle.children = [];
            slideSubtitle.style = `margin: 0; max-width: 560px; color: ${t.text}; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody};`;

            const slidePrimaryBtn = cloneNodes(buttonJson)[0];
            slidePrimaryBtn.tag = "a";
            slidePrimaryBtn.text = slidePlan.buttonLabel;
            slidePrimaryBtn.class =
              "ai-hero__slider-button ai-hero__slider-button-primary";
            slidePrimaryBtn.attributes = { href: "#contact" };
            slidePrimaryBtn.children = [];
            slidePrimaryBtn.style = `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 13px 22px; border: ${t.borderWidth} solid ${t.border}; border-radius: var(--btn-radius); background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; box-shadow: ${t.shadow}; text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); }`;

            const slideSecondaryBtn = cloneNodes(buttonJson)[0];
            slideSecondaryBtn.tag = "a";
            slideSecondaryBtn.text = plan.secondaryButtonLabel;
            slideSecondaryBtn.class =
              "ai-hero__slider-button ai-hero__slider-button-secondary";
            slideSecondaryBtn.attributes = {
              href: plan.secondaryButtonHref || "#features",
            };
            slideSecondaryBtn.children = [];
            slideSecondaryBtn.style = `--btn-bg: color-mix(in srgb, ${t.surface} 82%, transparent); --btn-hover: ${t.accentSubtle}; --btn-color: ${t.title}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 13px 22px; border: ${t.borderWidth} solid ${t.border}; border-radius: var(--btn-radius); background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); text-decoration: none; font-size: ${t.sizeSm}; font-weight: 700; transition: background 0.2s ease, border-color 0.2s ease; &:hover { background: var(--btn-hover); border-color: ${t.primary}; }`;

            const body: HtmlNode = {
              tag: "div",
              text: "",
              class: "slide__body ai-hero__slider-body",
              style:
                "position: relative; z-index: 3; width: 100%; max-width: 1160px; margin: 0; padding: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 18px; text-align: left; box-sizing: border-box;",
              attributes: {},
              children: [
                slideTitle,
                slideSubtitle,
                {
                  tag: "div",
                  text: "",
                  class: "ai-hero__slider-actions",
                  style:
                    "display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px;",
                  attributes: {},
                  children: [slidePrimaryBtn, slideSecondaryBtn],
                },
              ],
            };

            const slideContainer = cloneNodes(containerJson)[0];
            slideContainer.class = "container ai-hero__slider-container";
            slideContainer.style =
              "max-width: 1790px; margin: 0 auto; width: calc(100vw - 40px); position: relative; z-index: 3; box-sizing: border-box;";
            slideContainer.children = [body];

            slide.class = "swiper-slide ai-hero__slider-slide";
            slide.attributes = { "data-title": slidePlan.title };
            slide.style = `display: flex; align-items: center; justify-content: flex-start; width: 100%; height: 100%; min-height: 620px; background: ${t.bg}; position: relative; overflow: hidden; box-sizing: border-box;`;
            slide.children = [media, slideContainer];
            return slide;
          });
        }
      }
    }

    if (sliderScript) {
      sliderRoot.children = [...(sliderRoot.children || []), sliderScript];
    }

    return [replaceBannerVarsWithSite(sliderRoot, t)];
  }

  container.children = isSplit
    ? layoutVariant === "split-right"
      ? [rightVisual, content]
      : [content, rightVisual]
    : [content, rightVisual];

  return [root];
}
