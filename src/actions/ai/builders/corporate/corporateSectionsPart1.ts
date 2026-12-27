import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type { ThemeConfig } from "../../themeTokens";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import {
  DEMO_LOGOS,
  DEMO_POSTERS,
  DEMO_SCREENSHOTS,
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeHeadingNode,
  makeIconNode,
  makeModalTriggerBlock,
  makeParagraphNode,
  makeSectionBackgroundNode,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  shouldUseActionModal,
  type SectionDisplayMode,
} from "../sections/sectionHelpers";
import type { CorporateAiPlan, CorporateDisplayMode } from "./corporateTypes";

import heroJson from "../../../../../public/json/sections/hero.json";
import containerJson from "../../../../../public/json/container.json";
import h1Json from "../../../../../public/json/h1.json";
import pJson from "../../../../../public/json/p.json";
import buttonJson from "../../../../../public/json/button.json";
import galleryJson from "../../../../../public/json/galleryes/gallery.json";

export interface CorporateBuiltContent {
  node: HtmlNode;
  scripts: HtmlNode[];
  isStandaloneSection?: boolean;
}

const CASE_IMAGES = [...DEMO_SCREENSHOTS, ...DEMO_POSTERS];

export function buildCorpHeroSection(params: {
  plan: CorporateAiPlan;
  theme: ThemeConfig;
  layoutVariant: SectionLayoutVariant;
  displayMode: CorporateDisplayMode | SectionDisplayMode;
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
    theme,
    layoutVariant,
    displayMode,
    rootCssVars = "",
    anchorId = "hero",
    surfaceTone = "base",
    density = "rich",
    animPreset = "none",
    parallaxSpeed = 0,
    hasBgImage,
    bgOverlayOpacity = 0.88,
    countUpStats = false,
  } = params;

  const t = theme.css!;
  const root = cloneNodes(heroJson)[0];
  const containerTpl = cloneNodes(containerJson)[0];
  const scripts: HtmlNode[] = [];
  const addedSigs = new Set<string>();
  const pushScripts = (list: HtmlNode[]) => {
    for (const scr of list) {
      const sig = (scr.text || "").slice(0, 80);
      if (sig && !addedSigs.has(sig)) {
        addedSigs.add(sig);
        scripts.push(scr);
      }
    }
  };

  const isStatement =
    displayMode === "agency-statement" || layoutVariant === "centered";
  const isFloating = layoutVariant === "floating-card";
  const isSplitRight = layoutVariant === "split-right";
  const showBg =
    typeof hasBgImage === "boolean" ? hasBgImage : density !== "clean";
  const surfaceCss = getSectionSurfaceCss(surfaceTone, density, theme);
  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";

  root.class = `corp-hero hero ${t.themeClass}`.trim();
  root.attributes = anchorId ? { id: anchorId } : {};
  root.style = `${rootPrefix}${t.rootVarsDecl} width: 100%; min-height: ${
    density === "maximal" ? "640px" : density === "clean" ? "460px" : "540px"
  }; ${surfaceCss} border-bottom: ${t.borderWidth} solid ${t.border}; color: ${t.title}; font-family: ${t.fontBody}; display: flex; align-items: center; position: relative; overflow: hidden; box-sizing: border-box;`;

  const originText = [
    plan.foundedYear ? `EST. ${plan.foundedYear}` : "",
    plan.headquarters || "",
  ]
    .filter(Boolean)
    .join("  ·  ");

  const topBarNode: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__topbar",
    style: `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.09em; flex-wrap: wrap;`,
    attributes: {},
    children: [
      {
        tag: "span",
        text: plan.eyebrow || "Digital Consultancy",
        class: "corp-hero__kicker",
        style: `color: ${t.primary}; font-weight: 700;`,
        attributes: {},
        children: [],
      },
      ...(originText
        ? [
            {
              tag: "span",
              text: originText,
              class: "corp-hero__origin",
              style: `color: ${t.text};`,
              attributes: {},
              children: [],
            },
          ]
        : []),
    ],
  };

  const titleNode = cloneNodes(h1Json)[0];
  titleNode.class = "corp-hero__title";
  titleNode.text = plan.title;
  titleNode.style = `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: 1.06; font-weight: 700; letter-spacing: -0.03em; color: ${t.title}; @media (max-width: 767px) { font-size: ${t.sizeH1}; }`;

  const subtitleNode = cloneNodes(pJson)[0];
  subtitleNode.class = "corp-hero__subtitle";
  subtitleNode.text = plan.subtitle;
  subtitleNode.style = `margin: 0; max-width: 620px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`;

  const primaryLabel = plan.primaryButtonLabel || "Start a Project";
  const primaryHref = plan.primaryButtonHref || "#contact";
  const primaryStyle = `display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 11px 22px; border-radius: 2px; border: ${t.borderWidth} solid ${t.primary}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; text-decoration: none; cursor: pointer; transition: background 0.2s ease; &:hover { background: ${t.primaryHover}; border-color: ${t.primaryHover}; }`;

  let primaryNode: HtmlNode;
  if (shouldUseActionModal(primaryLabel, primaryHref)) {
    const modalRes = makeModalTriggerBlock({
      label: primaryLabel,
      modalTitle: plan.title,
      modalText: plan.subtitle,
      submitLabel: primaryLabel,
      className: "corp-hero__btn-primary",
      variant: "primary",
      buttonStyle: primaryStyle,
      theme,
    });
    primaryNode = modalRes.node;
    pushScripts(modalRes.scripts);
  } else {
    const btn = cloneNodes(buttonJson)[0];
    btn.tag = "a";
    btn.text = primaryLabel;
    btn.class = "corp-hero__btn-primary";
    btn.attributes = { href: primaryHref };
    btn.style = primaryStyle;
    btn.children = [];
    primaryNode = btn;
  }

  const secondaryLabel = plan.secondaryButtonLabel || "Selected Work";
  const secondaryHref = plan.secondaryButtonHref || "#portfolio";
  const secondaryNode = makeButtonLinkNode(
    secondaryLabel,
    secondaryHref,
    "corp-hero__btn-secondary",
    "secondary",
    theme,
  );
  secondaryNode.style = `display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 11px 22px; border-radius: 2px; border: ${t.borderWidth} solid ${t.border}; background: transparent; color: ${t.title}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; text-decoration: none; transition: border-color 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; color: ${t.primary}; }`;

  const actionsRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__actions",
    style: `display: flex; flex-wrap: wrap; gap: 12px; margin-top: 2px; justify-content: ${isStatement ? "center" : "flex-start"};`,
    attributes: {},
    children: [primaryNode, secondaryNode],
  };

  const highlightsData =
    plan.highlights && plan.highlights.length > 0
      ? plan.highlights.slice(0, 3)
      : [
          { value: "10+", label: "Years in Practice" },
          { value: "160+", label: "Shipped Platforms" },
          { value: "94%", label: "Client Retention" },
        ];

  const highlightsRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__highlights",
    style: `display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%; max-width: ${isStatement ? "660px" : "540px"}; margin-top: 6px; @media (max-width: 639px) { grid-template-columns: 1fr; }`,
    attributes: {},
    children: highlightsData.map((h) => ({
      tag: "div",
      text: "",
      class: "corp-hero__stat",
      style: `background: ${t.bg}; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; box-sizing: border-box;`,
      attributes: {},
      children: [
        {
          tag: "div",
          text: h.value,
          class: "corp-hero__stat-val",
          style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; font-weight: 700; line-height: 1.05; color: ${t.title}; font-variant-numeric: tabular-nums;`,
          attributes:
            countUpStats && /\d/.test(h.value)
              ? { "data-countup": h.value }
              : {},
          children: [],
        },
        {
          tag: "span",
          text: h.label,
          class: "corp-hero__stat-lbl",
          style: `font-family: ${t.fontMono}; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: ${t.text};`,
          attributes: {},
          children: [],
        },
      ],
    })),
  };

  const splitRuleCss = !isStatement
    ? isSplitRight
      ? ` border-left: ${t.borderWidth} solid ${t.border}; padding-left: 36px; @media (max-width: 1023px) { border-left: none; padding-left: 0; }`
      : ` border-right: ${t.borderWidth} solid ${t.border}; padding-right: 36px; @media (max-width: 1023px) { border-right: none; padding-right: 0; }`
    : "";

  const copyCol: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__copy",
    style: `display: flex; flex-direction: column; gap: 20px; box-sizing: border-box; ${
      isStatement
        ? "align-items: center; text-align: center; max-width: 820px; margin: 0 auto;"
        : `align-items: flex-start; text-align: left;${splitRuleCss}`
    }`,
    attributes:
      animPreset && animPreset !== "none"
        ? {
            "data-anim":
              animPreset === "stagger-children" ? "fade-up" : animPreset,
          }
        : {},
    children: [topBarNode, titleNode, subtitleNode, actionsRow, highlightsRow],
  };

  const leadWork = plan.items[0];
  const showcaseCard: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__showcase",
    style: `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-top: 3px solid ${t.primary}; padding: 18px; display: flex; flex-direction: column; gap: 14px; box-sizing: border-box;`,
    attributes:
      animPreset && animPreset !== "none" ? { "data-anim": "fade-up" } : {},
    children: [
      {
        tag: "div",
        text: "",
        class: "corp-hero__dossier-head",
        style: `display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 10px; border-bottom: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em;`,
        attributes: {},
        children: [
          {
            tag: "span",
            text: `01 / ${leadWork?.tag || "Featured Dossier"}`,
            class: "corp-hero__case-tag",
            style: `color: ${t.primary}; font-weight: 700;`,
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: leadWork?.client || "Case Study",
            class: "corp-hero__case-client",
            style: `color: ${t.text};`,
            attributes: {},
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "corp-hero__media",
        style: `width: 100%; height: ${isStatement ? "280px" : "240px"}; overflow: hidden; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "corp-hero__img",
            style:
              "width: 100%; height: 100%; object-fit: cover; display: block;",
            attributes: {
              src: CASE_IMAGES[0],
              alt: leadWork?.title || plan.title,
            },
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "corp-hero__case-meta",
        style:
          "display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap;",
        attributes: {},
        children: [
          makeHeadingNode(
            "h3",
            leadWork?.title || "Enterprise Digital Transformation",
            "corp-hero__case-title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
          ),
          ...(leadWork?.metricValue
            ? [
                {
                  tag: "span",
                  text: leadWork.metricValue,
                  class: "corp-hero__case-metric",
                  style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary}; white-space: nowrap;`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
        ],
      },
      ...(leadWork?.description
        ? [
            makeParagraphNode(
              leadWork.description,
              "corp-hero__case-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ]
        : []),
    ],
  };

  const wrapChildren = isStatement
    ? density === "clean"
      ? [copyCol]
      : [copyCol, showcaseCard]
    : isSplitRight
      ? [showcaseCard, copyCol]
      : [copyCol, showcaseCard];

  const wrapLayoutStyle = isStatement
    ? "display: flex; flex-direction: column; gap: 36px;"
    : "display: grid; grid-template-columns: minmax(280px, 1.12fr) minmax(300px, 0.88fr); gap: 36px; align-items: center; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 28px; }";

  const frameCss = isFloating
    ? ` padding: 40px 36px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; @media (max-width: 767px) { padding: 24px 18px; }`
    : "";

  containerTpl.class = "container";
  containerTpl.children = [
    {
      tag: "div",
      text: "",
      class: "corp-hero__wrap",
      style: `position: relative; z-index: 2; width: 100%; box-sizing: border-box; ${wrapLayoutStyle}${frameCss}`,
      attributes: {},
      children: wrapChildren,
    },
  ];

  const rootChildren: HtmlNode[] = [];
  if (showBg) {
    rootChildren.push(
      makeSectionBackgroundNode({
        sectionClass: "corp-hero",
        theme,
        bgImageSrc: DEMO_POSTERS[0],
        overlayOpacity: bgOverlayOpacity,
        parallaxSpeed,
      }),
    );
  }
  rootChildren.push(containerTpl);
  root.children = rootChildren;

  return [root, ...scripts];
}

export function buildAboutMissionContent(
  plan: CorporateAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const isTimeline = displayMode === "company-timeline";

  if (isTimeline) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-about__timeline",
        style: `display: flex; flex-direction: column; width: 100%; border-top: ${t.borderWidth} solid ${t.border}; box-sizing: border-box;`,
        attributes: {},
        children: items.map((item, idx) => ({
          tag: "div",
          text: "",
          class: "corp-about__milestone",
          style: `display: grid; grid-template-columns: 110px 1fr; gap: 24px; padding: 22px 0; border-bottom: ${t.borderWidth} solid ${t.border}; align-items: baseline; @media (max-width: 639px) { grid-template-columns: 1fr; gap: 6px; }`,
          attributes: {},
          children: [
            {
              tag: "span",
              text: item.year || item.badge || `20${18 + idx * 2}`,
              class: "corp-about__year",
              style: `font-family: ${t.fontMono}; font-size: 16px; font-weight: 800; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            {
              tag: "div",
              text: "",
              class: "corp-about__milestone-body",
              style: "display: flex; flex-direction: column; gap: 6px;",
              attributes: {},
              children: [
                makeHeadingNode(
                  "h3",
                  item.title,
                  "corp-about__item-title",
                  `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
                ),
                makeParagraphNode(
                  item.description,
                  "corp-about__item-desc",
                  `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                ),
              ],
            },
          ],
        })),
      },
      scripts: [],
    };
  }

  const narrativeBlock: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-about__manifesto",
    style: `border-top: 2px solid ${t.primary}; border-bottom: ${t.borderWidth} solid ${t.border}; padding: 26px 0; display: flex; flex-direction: column; gap: 12px;`,
    attributes: {},
    children: [
      ...(plan.foundedYear || plan.headquarters
        ? [
            {
              tag: "div",
              text: [
                plan.foundedYear ? `EST. ${plan.foundedYear}` : "",
                plan.headquarters || "",
              ]
                .filter(Boolean)
                .join("  /  "),
              class: "corp-about__meta",
              style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
          ]
        : []),
      makeParagraphNode(
        plan.narrative || plan.subtitle,
        "corp-about__narrative",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.45; font-weight: 500; color: ${t.title};`,
      ),
    ],
  };

  const isBento = layoutVariant === "bento";
  const isAlternating = layoutVariant === "alternating";
  const isStickySidebar = layoutVariant === "sticky-sidebar";

  const valuesBlock: HtmlNode = isAlternating
    ? {
        tag: "div",
        text: "",
        class: "corp-about__values-rows",
        style: `display: flex; flex-direction: column; width: 100%; border-top: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: items.slice(0, 4).map((val, idx) => ({
          tag: "div",
          text: "",
          class: "corp-about__value-row",
          style: `display: grid; grid-template-columns: 60px minmax(180px, 0.9fr) 1.4fr; gap: 20px; padding: 20px 0; border-bottom: ${t.borderWidth} solid ${t.border}; align-items: baseline; @media (max-width: 767px) { grid-template-columns: 1fr; gap: 6px; }`,
          attributes: {},
          children: [
            {
              tag: "span",
              text: val.badge || String(idx + 1).padStart(2, "0"),
              class: "corp-about__num",
              style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary}; letter-spacing: 0.06em;`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              val.title,
              "corp-about__val-title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              val.description,
              "corp-about__val-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ],
        })),
      }
    : {
        tag: "div",
        text: "",
        class: "corp-about__values",
        style: `display: grid; grid-template-columns: ${
          isStickySidebar
            ? "1fr"
            : isBento
              ? "repeat(3, minmax(0, 1fr))"
              : "repeat(2, minmax(0, 1fr))"
        }; gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%;${
          isStickySidebar
            ? ""
            : " @media (max-width: 767px) { grid-template-columns: 1fr; }"
        }`,
        attributes: {},
        children: items.slice(0, 4).map((val, idx) => {
          const isWide = isBento && (idx === 0 || idx === 3);
          return {
            tag: "div",
            text: "",
            class: isWide
              ? "corp-about__value-card corp-about__value-card--wide"
              : "corp-about__value-card",
            style: `background: ${t.surface}; padding: 24px; display: flex; flex-direction: column; gap: 8px; transition: background 0.2s ease; &:hover { background: ${t.surfaceAlt}; }${
              isWide
                ? " grid-column: span 2; @media (max-width: 767px) { grid-column: span 1; }"
                : ""
            }`,
            attributes: {},
            children: [
              {
                tag: "span",
                text: val.badge || String(idx + 1).padStart(2, "0"),
                class: "corp-about__num",
                style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary}; letter-spacing: 0.06em;`,
                attributes: {},
                children: [],
              },
              makeHeadingNode(
                "h3",
                val.title,
                "corp-about__val-title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
              ),
              makeParagraphNode(
                val.description,
                "corp-about__val-desc",
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ],
          };
        }),
      };

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-about__stack",
      style: "display: flex; flex-direction: column; gap: 24px; width: 100%;",
      attributes: {},
      children: [narrativeBlock, valuesBlock],
    },
    scripts: [],
  };
}

export function buildPortfolioShowcaseContent(
  plan: CorporateAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  density: VisualDensity,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 9);
  const scripts: HtmlNode[] = [];

  if (displayMode === "filter-gallery") {
    const rawNodes = cloneNodes(galleryJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const galleryScripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `${root.class || "gallery-section"} corp-portfolio-gallery ${t.themeClass}`.trim();

    const titleEl = findNodeByClass(root.children || [], "gallery-title");
    if (titleEl) {
      titleEl.text = plan.title;
      titleEl.style = mergeInlineStyleWithNested(
        titleEl.style,
        `font-family: ${t.fontDisplay}; color: ${t.title}; text-align: left;`,
      );
    }

    const categories = Array.from(
      new Set(
        items
          .map((it) => (it.category || it.tag || "Case Study").trim())
          .filter(Boolean),
      ),
    ).slice(0, 5);

    const filterNav = findNodeByClass(root.children || [], "filter-nav");
    if (filterNav && filterNav.children?.[0]) {
      const tplBtn = cloneNodes([filterNav.children[0]])[0];
      const baseCls = (tplBtn.class || "filter-btn")
        .replace(/\bactive\b/g, "")
        .trim();
      filterNav.style = mergeInlineStyleWithNested(
        filterNav.style,
        "justify-content: flex-start;",
      );
      filterNav.children = ["All", ...categories].map((cat, idx) => {
        const btn = cloneNodes([tplBtn])[0];
        btn.text = cat;
        btn.class = idx === 0 ? `${baseCls} active` : baseCls;
        btn.style = `padding: 8px 16px; border: ${t.borderWidth} solid ${t.border}; background: transparent; color: ${t.text}; border-radius: 2px; cursor: pointer; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; transition: all 0.2s ease; &:hover, &.active { border-color: ${t.primary}; background: ${t.primary}; color: ${t.onPrimary}; }`;
        btn.attributes = {
          type: "button",
          "data-filter": idx === 0 ? "all" : cat.toLowerCase(),
        };
        return btn;
      });
    }

    const gridParent =
      findNodeByClass(root.children || [], "gallery-grid") ||
      findNodeByClass(root.children || [], "gallery-source");
    if (gridParent && gridParent.children?.[0]) {
      const tplCard = cloneNodes([gridParent.children[0]])[0];
      gridParent.children = items.map((item, idx) => {
        const card = cloneNodes([tplCard])[0];
        const catSlug = (item.category || item.tag || "Case Study")
          .trim()
          .toLowerCase();
        card.attributes = {
          ...(card.attributes || {}),
          "data-category": catSlug,
        };
        card.style = mergeInlineStyleWithNested(
          card.style,
          `border: ${t.borderWidth} solid ${t.border}; border-radius: 0px; background: ${t.surface}; box-shadow: none;`,
        );
        const img = findNodeByTag(card.children || [], "img");
        if (img) {
          img.attributes = {
            ...(img.attributes || {}),
            src: CASE_IMAGES[idx % CASE_IMAGES.length],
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

    root.style = mergeInlineStyleWithNested(
      (root.style || "").replace(/--gallery-[a-z-]+\s*:[^;]+;?/gi, ""),
      `${t.rootVarsDecl} background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`,
    );

    return { node: root, scripts: galleryScripts, isStandaloneSection: true };
  }

  const buildDossierButton = (
    item: CorporateAiPlan["items"][number],
  ): HtmlNode => {
    const deliverablesText = (
      item.deliverables || ["Strategy", "Design System", "Engineering"]
    )
      .slice(0, 3)
      .join(" / ");
    const modalRes = makeModalTriggerBlock({
      label: "Case Dossier →",
      modalTitle: `${item.client || "Client"} — ${item.title}`,
      modalText: `${item.description}${item.metricValue ? ` (${item.metricValue})` : ""} · Scope: ${deliverablesText}`,
      submitLabel: "Request Similar Scope",
      className: "corp-portfolio__dossier-btn",
      variant: "secondary",
      buttonStyle: `padding: 8px 14px; border: ${t.borderWidth} solid ${t.border}; border-radius: 2px; background: transparent; color: ${t.title}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; cursor: pointer; transition: border-color 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; color: ${t.primary}; }`,
      theme,
    });
    scripts.push(...modalRes.scripts);
    return modalRes.node;
  };

  if (displayMode === "featured-spotlight" && items.length >= 2) {
    const lead = items[0];
    const leadDossier = buildDossierButton(lead);
    const leadMeta = [lead.client || lead.category, lead.year]
      .filter(Boolean)
      .join(" · ");
    const leadScope = (lead.deliverables || ["Strategy", "UX", "Build"])
      .slice(0, 3)
      .join(" / ");

    const leadSpread: HtmlNode = {
      tag: "div",
      text: "",
      class: "corp-portfolio__lead-spread",
      style: `display: grid; grid-template-columns: minmax(280px, 1.15fr) minmax(260px, 0.85fr); border: ${t.borderWidth} solid ${t.border}; border-top: 3px solid ${t.primary}; background: ${t.surface}; @media (max-width: 1023px) { grid-template-columns: 1fr; }`,
      attributes: {},
      children: [
        {
          tag: "div",
          text: "",
          class: "corp-portfolio__lead-media",
          style: `min-height: 280px; border-right: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; overflow: hidden; @media (max-width: 1023px) { border-right: none; border-bottom: ${t.borderWidth} solid ${t.border}; }`,
          attributes: {},
          children: [
            {
              tag: "img",
              text: "",
              class: "corp-portfolio__img",
              style:
                "width: 100%; height: 100%; object-fit: cover; display: block;",
              attributes: { src: CASE_IMAGES[0], alt: lead.title },
              children: [],
            },
          ],
        },
        {
          tag: "div",
          text: "",
          class: "corp-portfolio__lead-body",
          style:
            "padding: 28px; display: flex; flex-direction: column; gap: 12px;",
          attributes: {},
          children: [
            {
              tag: "div",
              text: `01 / ${leadMeta || "Flagship Case"}`,
              class: "corp-portfolio__meta",
              style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              lead.title,
              "corp-portfolio__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.15; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              lead.description,
              "corp-portfolio__desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            {
              tag: "div",
              text: leadScope,
              class: "corp-portfolio__scope",
              style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text}; padding-top: 4px;`,
              attributes: {},
              children: [],
            },
            {
              tag: "div",
              text: "",
              class: "corp-portfolio__footer",
              style:
                "margin-top: auto; padding-top: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;",
              attributes: {},
              children: [
                ...(lead.metricValue
                  ? [
                      {
                        tag: "span",
                        text: lead.metricValue,
                        class: "corp-portfolio__metric",
                        style: `font-family: ${t.fontMono}; font-size: 13px; font-weight: 800; color: ${t.primary};`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
                leadDossier,
              ],
            },
          ],
        },
      ],
    };

    const subGrid: HtmlNode = {
      tag: "div",
      text: "",
      class: "corp-portfolio__subgrid",
      style: `display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border};`,
      attributes: {},
      children: items.slice(1, 4).map((item, idx) => {
        const dossier = buildDossierButton(item);
        return {
          tag: "div",
          text: "",
          class: "corp-portfolio__subcell",
          style: `background: ${t.surface}; padding: 22px; display: flex; flex-direction: column; gap: 10px;`,
          attributes: {},
          children: [
            {
              tag: "div",
              text: `${String(idx + 2).padStart(2, "0")} / ${item.client || item.category || "Work"}`,
              class: "corp-portfolio__meta",
              style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              item.title,
              "corp-portfolio__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "corp-portfolio__desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            {
              tag: "div",
              text: "",
              class: "corp-portfolio__footer",
              style:
                "margin-top: auto; padding-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;",
              attributes: {},
              children: [
                ...(item.metricValue
                  ? [
                      {
                        tag: "span",
                        text: item.metricValue,
                        class: "corp-portfolio__metric",
                        style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; color: ${t.primary};`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
                dossier,
              ],
            },
          ],
        };
      }),
    };

    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-portfolio__spotlight",
        style: "display: flex; flex-direction: column; gap: 20px; width: 100%;",
        attributes: {},
        children: [leadSpread, subGrid],
      },
      scripts,
    };
  }

  if (layoutVariant === "bento" || layoutVariant === "centered") {
    const isBento = layoutVariant === "bento";
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-portfolio__grid",
        style: `display: grid; grid-template-columns: ${
          isBento
            ? "repeat(3, minmax(0, 1fr))"
            : "repeat(2, minmax(0, 1fr))"
        }; gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%; @media (max-width: 767px) { grid-template-columns: 1fr; }`,
        attributes: {},
        children: items.slice(0, 4).map((item, idx) => {
          const isWide = isBento && (idx === 0 || idx === 3);
          const dossier = buildDossierButton(item);
          return {
            tag: "div",
            text: "",
            class: isWide
              ? "corp-portfolio__card corp-portfolio__card--wide"
              : "corp-portfolio__card",
            style: `background: ${t.surface}; display: flex; flex-direction: column;${
              isWide
                ? " grid-column: span 2; @media (max-width: 767px) { grid-column: span 1; }"
                : ""
            }`,
            attributes: {},
            children: [
              ...(density !== "clean"
                ? [
                    {
                      tag: "div",
                      text: "",
                      class: "corp-portfolio__media",
                      style: `width: 100%; height: 200px; overflow: hidden; border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
                      attributes: {},
                      children: [
                        {
                          tag: "img",
                          text: "",
                          class: "corp-portfolio__img",
                          style:
                            "width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.35s ease; &:hover { transform: scale(1.04); }",
                          attributes: {
                            src: CASE_IMAGES[idx % CASE_IMAGES.length],
                            alt: item.title,
                          },
                          children: [],
                        },
                      ],
                    },
                  ]
                : []),
              {
                tag: "div",
                text: "",
                class: "corp-portfolio__card-body",
                style:
                  "padding: 22px; display: flex; flex-direction: column; gap: 10px; flex: 1;",
                attributes: {},
                children: [
                  {
                    tag: "div",
                    text: `${String(idx + 1).padStart(2, "0")} / ${
                      [item.client || item.category, item.year]
                        .filter(Boolean)
                        .join(" · ") || "Work"
                    }`,
                    class: "corp-portfolio__meta",
                    style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; color: ${t.primary};`,
                    attributes: {},
                    children: [],
                  },
                  makeHeadingNode(
                    "h3",
                    item.title,
                    "corp-portfolio__title",
                    `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.2; font-weight: 700; color: ${t.title};`,
                  ),
                  makeParagraphNode(
                    item.description,
                    "corp-portfolio__desc",
                    `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                  ),
                  {
                    tag: "div",
                    text: "",
                    class: "corp-portfolio__footer",
                    style:
                      "margin-top: auto; padding-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;",
                    attributes: {},
                    children: [
                      ...(item.metricValue
                        ? [
                            {
                              tag: "span",
                              text: item.metricValue,
                              class: "corp-portfolio__metric",
                              style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary};`,
                              attributes: {},
                              children: [],
                            },
                          ]
                        : []),
                      dossier,
                    ],
                  },
                ],
              },
            ],
          };
        }),
      },
      scripts,
    };
  }

  const isSplitOrSticky =
    layoutVariant === "split-left" ||
    layoutVariant === "split-right" ||
    layoutVariant === "sticky-sidebar";

  // Default: Editorial index rows with 1px horizontal dividers
  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-portfolio__ledger",
      style: `display: flex; flex-direction: column; width: 100%; border-top: ${t.borderWidth} solid ${t.border};`,
      attributes: {},
      children: items.slice(0, 5).map((item, idx) => {
        const deliverablesText = (
          item.deliverables || ["Strategy", "Design", "Build"]
        )
          .slice(0, 3)
          .join(" / ");
        const dossier = buildDossierButton(item);
        const showRowMedia = density !== "clean" && !isSplitOrSticky;

        return {
          tag: "div",
          text: "",
          class: "corp-portfolio__row",
          style: `display: grid; grid-template-columns: ${
            isSplitOrSticky
              ? "52px 1fr"
              : `60px minmax(240px, 1.3fr) ${
                  showRowMedia ? "minmax(220px, 0.9fr)" : ""
                }`
          }; gap: 24px; align-items: center; padding: 26px 0; border-bottom: ${t.borderWidth} solid ${t.border}; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 14px; }`,
          attributes: {},
          children: [
            {
              tag: "div",
              text: String(idx + 1).padStart(2, "0"),
              class: "corp-portfolio__index",
              style: `font-family: ${t.fontMono}; font-size: 20px; font-weight: 700; color: ${t.primary}; align-self: start;`,
              attributes: {},
              children: [],
            },
            {
              tag: "div",
              text: "",
              class: "corp-portfolio__info",
              style: "display: flex; flex-direction: column; gap: 9px;",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: [
                    item.client || item.category,
                    item.year,
                    deliverablesText,
                  ]
                    .filter(Boolean)
                    .join("  ·  "),
                  class: "corp-portfolio__meta",
                  style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: ${t.text};`,
                  attributes: {},
                  children: [],
                },
                makeHeadingNode(
                  "h3",
                  item.title,
                  "corp-portfolio__title",
                  `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.18; font-weight: 700; color: ${t.title};`,
                ),
                makeParagraphNode(
                  item.description,
                  "corp-portfolio__desc",
                  `margin: 0; max-width: 560px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                ),
                {
                  tag: "div",
                  text: "",
                  class: "corp-portfolio__footer",
                  style:
                    "display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding-top: 4px;",
                  attributes: {},
                  children: [
                    ...(item.metricValue
                      ? [
                          {
                            tag: "span",
                            text: item.metricValue,
                            class: "corp-portfolio__metric",
                            style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary};`,
                            attributes: {},
                            children: [],
                          },
                        ]
                      : []),
                    dossier,
                  ],
                },
              ],
            },
            ...(showRowMedia
              ? [
                  {
                    tag: "div",
                    text: "",
                    class: "corp-portfolio__media",
                    style: `width: 100%; height: 190px; overflow: hidden; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
                    attributes: {},
                    children: [
                      {
                        tag: "img",
                        text: "",
                        class: "corp-portfolio__img",
                        style:
                          "width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.35s ease; &:hover { transform: scale(1.04); }",
                        attributes: {
                          src: CASE_IMAGES[idx % CASE_IMAGES.length],
                          alt: item.title,
                        },
                        children: [],
                      },
                    ],
                  },
                ]
              : []),
          ],
        };
      }),
    },
    scripts,
  };
}

export function buildClientImpactContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const isLogoWall = displayMode === "logo-wall";

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-clients__grid",
      style: `display: grid; grid-template-columns: repeat(${
        isLogoWall
          ? "auto-fit, minmax(min(195px, 100%), 1fr)"
          : "auto-fit, minmax(min(260px, 100%), 1fr)"
      }); gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%;`,
      attributes: {},
      children: items.map((item, idx) => {
        const headerRow: HtmlNode = {
          tag: "div",
          text: "",
          class: "corp-clients__head",
          style:
            "display: flex; align-items: center; justify-content: space-between; gap: 10px;",
          attributes: {},
          children: [
            {
              tag: "div",
              text: "",
              class: "corp-clients__brand",
              style:
                "display: flex; align-items: center; gap: 10px; min-width: 0;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: "",
                  class: "corp-clients__logo-box",
                  style: `width: 30px; height: 30px; padding: 4px; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; box-sizing: border-box;`,
                  attributes: {},
                  children: [
                    {
                      tag: "img",
                      text: "",
                      class: "corp-clients__logo",
                      style:
                        "width: 100%; height: 100%; object-fit: contain; display: block;",
                      attributes: {
                        src: DEMO_LOGOS[idx % DEMO_LOGOS.length],
                        alt: item.client || item.title,
                      },
                      children: [],
                    },
                  ],
                },
                {
                  tag: "span",
                  text: item.client || item.title,
                  class: "corp-clients__name",
                  style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`,
                  attributes: {},
                  children: [],
                },
              ],
            },
            ...(item.metricValue || item.tag
              ? [
                  {
                    tag: "span",
                    text: item.metricValue || item.tag || "",
                    class: "corp-clients__badge",
                    style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary}; white-space: nowrap;`,
                    attributes: {},
                    children: [],
                  },
                ]
              : []),
          ],
        };

        return {
          tag: "div",
          text: "",
          class: "corp-clients__card",
          style: `background: ${t.surface}; padding: ${
            isLogoWall ? "18px 20px" : "24px"
          }; display: flex; flex-direction: column; gap: 10px; transition: background 0.2s ease; &:hover { background: ${t.surfaceAlt}; }`,
          attributes: {},
          children: isLogoWall
            ? [headerRow]
            : [
                headerRow,
                makeParagraphNode(
                  item.description,
                  "corp-clients__desc",
                  `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                ),
              ],
        };
      }),
    },
    scripts: [],
  };
}

export function buildPracticeAreasContent(
  plan: CorporateAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const scripts: HtmlNode[] = [];
  const isRows =
    displayMode === "engagement-rows" || layoutVariant === "alternating";

  const makeAction = (item: CorporateAiPlan["items"][number]): HtmlNode => {
    const ctaLabel = item.ctaLabel || "Scope Practice →";
    const ctaHref = item.ctaHref || "#contact";
    if (shouldUseActionModal(ctaLabel, ctaHref)) {
      const res = makeModalTriggerBlock({
        label: ctaLabel,
        modalTitle: item.title,
        modalText: item.description,
        submitLabel: ctaLabel,
        className: "corp-practices__cta",
        variant: "secondary",
        buttonStyle: `padding: 8px 14px; border: ${t.borderWidth} solid ${t.border}; border-radius: 2px; background: transparent; color: ${t.title}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; cursor: pointer; transition: border-color 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; color: ${t.primary}; }`,
        containerStyle: !isRows ? "margin-top: auto;" : undefined,
        theme,
      });
      scripts.push(...res.scripts);
      return res.node;
    }
    const lnk = makeButtonLinkNode(
      ctaLabel,
      ctaHref,
      "corp-practices__cta",
      "secondary",
      theme,
    );
    lnk.style = `display: inline-flex; padding: 8px 14px; border: ${t.borderWidth} solid ${t.border}; border-radius: 2px; background: transparent; color: ${t.title}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; text-decoration: none; ${!isRows ? "margin-top: auto; align-self: flex-start;" : ""}`;
    return lnk;
  };

  if (isRows) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-practices__rows",
        style: `display: flex; flex-direction: column; width: 100%; border-top: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: items.map((item, idx) => ({
          tag: "div",
          text: "",
          class: "corp-practices__row",
          style: `display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; padding: 22px 0; border-bottom: ${t.borderWidth} solid ${t.border};`,
          attributes: {},
          children: [
            {
              tag: "span",
              text: item.badge || item.tag || `0${idx + 1}`,
              class: "corp-practices__badge",
              style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary}; min-width: 110px;`,
              attributes: {},
              children: [],
            },
            {
              tag: "div",
              text: "",
              class: "corp-practices__body",
              style:
                "display: flex; flex-direction: column; gap: 4px; flex: 1 1 260px;",
              attributes: {},
              children: [
                makeHeadingNode(
                  "h3",
                  item.title,
                  "corp-practices__title",
                  `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
                ),
                makeParagraphNode(
                  item.description,
                  "corp-practices__desc",
                  `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                ),
              ],
            },
            makeAction(item),
          ],
        })),
      },
      scripts,
    };
  }

  const isBento = layoutVariant === "bento";
  const isSticky = layoutVariant === "sticky-sidebar";

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-practices__grid",
      style: `display: grid; grid-template-columns: ${
        isSticky
          ? "1fr"
          : isBento
            ? "repeat(3, minmax(0, 1fr))"
            : "repeat(auto-fit, minmax(min(260px, 100%), 1fr))"
      }; gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%;${
        isBento
          ? " @media (max-width: 767px) { grid-template-columns: 1fr; }"
          : ""
      }`,
      attributes: {},
      children: items.map((item, idx) => {
        const isWide = isBento && idx === 0;
        const deliverables = item.deliverables?.length
          ? item.deliverables.slice(0, 4)
          : [];
        return {
          tag: "div",
          text: "",
          class: isWide
            ? "corp-practices__card corp-practices__card--wide"
            : "corp-practices__card",
          style: `background: ${t.surface}; padding: 26px; display: flex; flex-direction: column; gap: 14px; transition: background 0.2s ease; &:hover { background: ${t.surfaceAlt}; }${
            isWide
              ? " grid-column: span 2; @media (max-width: 767px) { grid-column: span 1; }"
              : ""
          }`,
          attributes: {},
          children: [
            {
              tag: "div",
              text: "",
              class: "corp-practices__top",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 10px;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: item.badge || item.tag || `0${idx + 1} / PRACTICE`,
                  class: "corp-practices__badge",
                  style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: ${t.primary};`,
                  attributes: {},
                  children: [],
                },
                {
                  tag: "span",
                  text: "",
                  class: "corp-practices__icon-box",
                  style: `color: ${t.text}; opacity: 0.75; display: inline-flex;`,
                  attributes: {},
                  children: [
                    makeIconNode(
                      item.svgPaths || [
                        "M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21",
                      ],
                      18,
                      "corp-practices__icon svg-wrapper",
                    ),
                  ],
                },
              ],
            },
            makeHeadingNode(
              "h3",
              item.title,
              "corp-practices__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "corp-practices__desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            ...(deliverables.length > 0
              ? [
                  {
                    tag: "ul",
                    text: "",
                    class: "corp-practices__list",
                    style: `list-style: none; margin: 2px 0 0; padding: 12px 0 0; border-top: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 6px;`,
                    attributes: {},
                    children: deliverables.map((d) => ({
                      tag: "li",
                      text: `— ${d}`,
                      class: "corp-practices__li",
                      style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                      attributes: {},
                      children: [],
                    })),
                  },
                ]
              : []),
            makeAction(item),
          ],
        };
      }),
    },
    scripts,
  };
}