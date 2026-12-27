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
  makeCardNode,
  makeHeadingNode,
  makeIconNode,
  makeModalTriggerBlock,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeSectionGlowNode,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  shouldUseActionModal,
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
  displayMode: CorporateDisplayMode;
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
    bgOverlayOpacity = 0.86,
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
  }; ${surfaceCss} color: ${t.title}; font-family: ${t.fontBody}; display: flex; align-items: center; position: relative; overflow: hidden; box-sizing: border-box;`;

  const metaLine = [
    plan.eyebrow,
    plan.foundedYear ? `Est. ${plan.foundedYear}` : "",
    plan.headquarters,
  ]
    .filter(Boolean)
    .join(" · ");

  const badgeNode: HtmlNode = {
    tag: "span",
    text: metaLine || "Corporate & Portfolio Studio",
    class: "corp-hero__kicker",
    style: `align-self: ${isStatement ? "center" : "flex-start"}; display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid color-mix(in srgb, ${t.primary} 34%, ${t.border}); background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; letter-spacing: 0.03em;`,
    attributes: {},
    children: [],
  };

  const titleNode = cloneNodes(h1Json)[0];
  titleNode.class = "corp-hero__title";
  titleNode.text = plan.title;
  titleNode.style = `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: ${t.lhHeading}; font-weight: 800; letter-spacing: -0.02em; color: ${t.title}; @media (max-width: 767px) { font-size: ${t.sizeH1}; }`;

  const subtitleNode = cloneNodes(pJson)[0];
  subtitleNode.class = "corp-hero__subtitle";
  subtitleNode.text = plan.subtitle;
  subtitleNode.style = `margin: 0; max-width: 620px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`;

  const primaryLabel = plan.primaryButtonLabel || "Start a Project";
  const primaryHref = plan.primaryButtonHref || "#contact";
  const primaryStyle = `display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 12px 24px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.primary}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; text-decoration: none; cursor: pointer; box-shadow: ${t.shadow}; transition: background 0.2s ease, transform 0.15s ease; &:hover { background: ${t.primaryHover}; transform: translateY(-1px); }`;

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

  const actionsRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__actions",
    style: `display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px; justify-content: ${isStatement ? "center" : "flex-start"};`,
    attributes: {},
    children: [primaryNode, secondaryNode],
  };

  const highlightsData =
    plan.highlights && plan.highlights.length > 0
      ? plan.highlights.slice(0, 3)
      : [
          { value: "12+", label: "Years Experience" },
          { value: "180+", label: "Delivered Projects" },
          { value: "96%", label: "Client Retention" },
        ];

  const highlightsRow: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__highlights",
    style: `display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; width: 100%; max-width: ${isStatement ? "640px" : "520px"}; padding-top: 18px; border-top: ${t.borderWidth} solid ${t.border}; @media (max-width: 639px) { grid-template-columns: 1fr; }`,
    attributes: {},
    children: highlightsData.map((h) => ({
      tag: "div",
      text: "",
      class: "corp-hero__stat",
      style: "display: flex; flex-direction: column; gap: 3px;",
      attributes: {},
      children: [
        {
          tag: "div",
          text: h.value,
          class: "corp-hero__stat-val",
          style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; font-weight: 800; line-height: 1.1; color: ${t.primary};`,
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
          style: `font-family: ${t.fontBody}; font-size: 12px; color: ${t.text};`,
          attributes: {},
          children: [],
        },
      ],
    })),
  };

  const copyCol: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-hero__copy",
    style: `display: flex; flex-direction: column; gap: 18px; ${
      isStatement
        ? "align-items: center; text-align: center; max-width: 780px; margin: 0 auto;"
        : "align-items: flex-start; text-align: left;"
    }`,
    attributes:
      animPreset && animPreset !== "none"
        ? {
            "data-anim":
              animPreset === "stagger-children" ? "fade-up" : animPreset,
          }
        : {},
    children: [badgeNode, titleNode, subtitleNode, actionsRow, highlightsRow],
  };

  const leadWork = plan.items[0];
  const showcaseCard = makeCardNode(
    "corp-hero__showcase",
    `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${
      density === "maximal"
        ? `color-mix(in srgb, ${t.primary} 42%, ${t.border})`
        : t.border
    }; border-radius: ${t.radius}; padding: 18px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 14px; box-sizing: border-box;`,
  );
  showcaseCard.attributes =
    animPreset && animPreset !== "none" ? { "data-anim": "zoom-in" } : {};
  showcaseCard.children = [
    {
      tag: "div",
      text: "",
      class: "corp-hero__media",
      style: `width: 100%; height: ${isStatement ? "280px" : "240px"}; border-radius: calc(${t.radius} * 0.72); overflow: hidden; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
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
        "display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;",
      attributes: {},
      children: [
        {
          tag: "div",
          text: "",
          class: "corp-hero__case-copy",
          style: "display: flex; flex-direction: column; gap: 3px;",
          attributes: {},
          children: [
            {
              tag: "span",
              text: leadWork?.tag || leadWork?.client || "Featured Case Study",
              class: "corp-hero__case-tag",
              style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              leadWork?.title || "Enterprise Digital Transformation",
              "corp-hero__case-title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
            ),
          ],
        },
        ...(leadWork?.metricValue
          ? [
              {
                tag: "span",
                text: leadWork.metricValue,
                class: "corp-hero__case-metric",
                style: `padding: 5px 11px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 800;`,
                attributes: {},
                children: [],
              },
            ]
          : []),
      ],
    },
  ];

  const wrapChildren = isStatement
    ? density === "clean"
      ? [copyCol]
      : [copyCol, showcaseCard]
    : isSplitRight
      ? [showcaseCard, copyCol]
      : [copyCol, showcaseCard];

  const wrapLayoutStyle = isStatement
    ? "display: flex; flex-direction: column; gap: 34px;"
    : "display: grid; grid-template-columns: minmax(280px, 1.05fr) minmax(300px, 0.95fr); gap: 44px; align-items: center; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 28px; }";

  const frameCss = isFloating
    ? ` padding: 40px 36px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; ${t.backdropCss} @media (max-width: 767px) { padding: 26px 18px; }`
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
  if (density !== "clean") {
    rootChildren.push(makeSectionGlowNode("corp-hero", theme, density));
  }
  rootChildren.push(containerTpl);
  root.children = rootChildren;

  return [root, ...scripts];
}

export function buildAboutMissionContent(
  plan: CorporateAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: CorporateDisplayMode,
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
        style: `display: flex; flex-direction: column; gap: 14px; width: 100%; border-left: 2px solid ${t.primary}; padding-left: 22px; box-sizing: border-box;`,
        attributes: {},
        children: items.map((item, idx) => {
          const card = makeCardNode(
            "corp-about__milestone",
            `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px 24px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 6px;`,
          );
          card.children = [
            {
              tag: "span",
              text: item.year || item.badge || `20${18 + idx * 2}`,
              class: "corp-about__year",
              style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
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
          ];
          return card;
        }),
      },
      scripts: [],
    };
  }

  const narrativeCard = makeCardNode(
    "corp-about__manifesto",
    `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-left: 4px solid ${t.primary}; border-radius: ${t.radius}; padding: 26px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 14px;`,
  );
  narrativeCard.children = [
    ...(plan.foundedYear || plan.headquarters
      ? [
          {
            tag: "div",
            text: [
              plan.foundedYear ? `Founded ${plan.foundedYear}` : "",
              plan.headquarters || "",
            ]
              .filter(Boolean)
              .join(" · "),
            class: "corp-about__meta",
            style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
        ]
      : []),
    makeParagraphNode(
      plan.narrative || plan.subtitle,
      "corp-about__narrative",
      `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.title};`,
    ),
  ];

  const isBento = layoutVariant === "bento";
  const valuesGrid: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-about__values",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; width: 100%; @media (max-width: 767px) { grid-template-columns: 1fr; }"
      : "display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; width: 100%;",
    attributes: {},
    children: items.slice(0, 4).map((val, idx) => {
      const card = makeCardNode(
        "corp-about__value-card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 8px; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
      );
      card.children = [
        {
          tag: "span",
          text: val.badge || String(idx + 1).padStart(2, "0"),
          class: "corp-about__num",
          style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        makeHeadingNode(
          "h3",
          val.title,
          "corp-about__val-title",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
        ),
        makeParagraphNode(
          val.description,
          "corp-about__val-desc",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
      ];
      return card;
    }),
  };

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-about__stack",
      style: "display: flex; flex-direction: column; gap: 20px; width: 100%;",
      attributes: {},
      children: [narrativeCard, valuesGrid],
    },
    scripts: [],
  };
}

export function buildPortfolioShowcaseContent(
  plan: CorporateAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: CorporateDisplayMode,
  density: VisualDensity,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 9);

  if (displayMode === "filter-gallery") {
    const rawNodes = cloneNodes(galleryJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `${root.class || "gallery-section"} corp-portfolio-gallery ${t.themeClass}`.trim();

    const titleEl = findNodeByClass(root.children || [], "gallery-title");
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
      filterNav.children = ["All", ...categories].map((cat, idx) => {
        const btn = cloneNodes([tplBtn])[0];
        btn.text = cat;
        btn.class = idx === 0 ? `${baseCls} active` : baseCls;
        btn.style = `padding: 9px 18px; border: ${t.borderWidth} solid ${t.primary}; background: transparent; color: ${t.primary}; border-radius: ${t.radiusBtn}; cursor: pointer; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; transition: all 0.2s ease; &:hover, &.active { background: ${t.primary}; color: ${t.onPrimary}; }`;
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
          `border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; background: ${t.surface}; box-shadow: ${t.shadow}; ${t.backdropCss}`,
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

    return { node: root, scripts, isStandaloneSection: true };
  }

  const isSpotlight = displayMode === "featured-spotlight" && items.length >= 2;
  const isBento = layoutVariant === "bento";
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;

  const makeCaseCard = (
    item: CorporateAiPlan["items"][number],
    idx: number,
    isFeatured = false,
  ): HtmlNode => {
    const card = makeCardNode(
      isFeatured
        ? "corp-portfolio__card--featured corp-portfolio__card"
        : "corp-portfolio__card",
      `background: ${t.surface}; border: ${t.borderWidth} solid ${
        isFeatured ? t.primary : t.border
      }; border-radius: ${t.radius}; overflow: hidden; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; box-sizing: border-box; ${hoverCss}${
        isBento && idx === 0
          ? " grid-column: span 2; @media (max-width: 1023px) { grid-column: span 1; }"
          : ""
      }`,
    );

    const media: HtmlNode | null =
      density !== "clean"
        ? {
            tag: "div",
            text: "",
            class: "corp-portfolio__media",
            style: `width: 100%; height: ${isFeatured ? "260px" : "190px"}; overflow: hidden; border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "corp-portfolio__img",
                style:
                  "width: 100%; height: 100%; object-fit: cover; display: block;",
                attributes: {
                  src: CASE_IMAGES[idx % CASE_IMAGES.length],
                  alt: item.title,
                },
                children: [],
              },
            ],
          }
        : null;

    const metaRow: HtmlNode = {
      tag: "div",
      text: "",
      class: "corp-portfolio__meta",
      style:
        "display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;",
      attributes: {},
      children: [
        {
          tag: "span",
          text: [item.client || item.category || "Client Work", item.year]
            .filter(Boolean)
            .join(" · "),
          class: "corp-portfolio__client",
          style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        ...(item.metricValue
          ? [
              {
                tag: "span",
                text: item.metricValue,
                class: "corp-portfolio__metric",
                style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
                attributes: {},
                children: [],
              },
            ]
          : []),
      ],
    };

    const bodyChildren: HtmlNode[] = [
      metaRow,
      makeHeadingNode(
        "h3",
        item.title,
        "corp-portfolio__title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
      ),
      makeParagraphNode(
        item.description,
        "corp-portfolio__desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
      ),
    ];

    if (item.deliverables && item.deliverables.length > 0) {
      bodyChildren.push({
        tag: "div",
        text: "",
        class: "corp-portfolio__tags",
        style:
          "display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; padding-top: 6px;",
        attributes: {},
        children: item.deliverables.slice(0, 3).map((d) => ({
          tag: "span",
          text: d,
          class: "corp-portfolio__tag",
          style: `padding: 3px 8px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 10px; color: ${t.text};`,
          attributes: {},
          children: [],
        })),
      });
    }

    const body: HtmlNode = {
      tag: "div",
      text: "",
      class: "corp-portfolio__body",
      style:
        "padding: 22px; display: flex; flex-direction: column; gap: 10px; flex: 1;",
      attributes: {},
      children: bodyChildren,
    };

    card.children = media ? [media, body] : [body];
    return card;
  };

  if (isSpotlight) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-portfolio__spotlight",
        style:
          "display: grid; grid-template-columns: minmax(280px, 1.15fr) minmax(280px, 0.85fr); gap: 20px; width: 100%; align-items: stretch; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
        attributes: {},
        children: [
          makeCaseCard(items[0], 0, true),
          {
            tag: "div",
            text: "",
            class: "corp-portfolio__side",
            style: "display: flex; flex-direction: column; gap: 16px;",
            attributes: {},
            children: items.slice(1, 4).map((it, i) => makeCaseCard(it, i + 1)),
          },
        ],
      },
      scripts: [],
    };
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-portfolio__grid",
      style: isBento
        ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; width: 100%;",
      attributes: {},
      children: items.slice(0, 6).map((it, idx) => makeCaseCard(it, idx)),
    },
    scripts: [],
  };
}

export function buildClientImpactContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode,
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
      style: isLogoWall
        ? "display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; width: 100%;",
      attributes: {},
      children: items.map((item, idx) => {
        const card = makeCardNode(
          "corp-clients__card",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: ${
            isLogoWall ? "16px 18px" : "22px"
          }; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 10px; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
        );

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
                  style: `width: 34px; height: 34px; padding: 5px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; box-sizing: border-box;`,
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
                  style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title}; truncate: ellipsis;`,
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
                    style: `padding: 3px 8px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; white-space: nowrap;`,
                    attributes: {},
                    children: [],
                  },
                ]
              : []),
          ],
        };

        card.children = isLogoWall
          ? [headerRow]
          : [
              headerRow,
              makeParagraphNode(
                item.description,
                "corp-clients__desc",
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ];
        return card;
      }),
    },
    scripts: [],
  };
}

export function buildPracticeAreasContent(
  plan: CorporateAiPlan,
  layoutVariant: SectionLayoutVariant,
  displayMode: CorporateDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const scripts: HtmlNode[] = [];
  const isRows =
    displayMode === "engagement-rows" || layoutVariant === "alternating";

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-practices__grid",
    style: isRows
      ? "display: flex; flex-direction: column; gap: 14px; width: 100%;"
      : "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const card = makeCardNode(
        "corp-practices__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: ${
          isRows ? "row" : "column"
        }; ${isRows ? "align-items: center; justify-content: space-between; flex-wrap: wrap;" : ""} gap: 14px; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
      );

      const topRow: HtmlNode = {
        tag: "div",
        text: "",
        class: "corp-practices__top",
        style: isRows
          ? "display: flex; align-items: center; gap: 12px; flex-shrink: 0;"
          : "display: flex; align-items: center; justify-content: space-between; gap: 10px;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "corp-practices__icon-box",
            style: `width: 40px; height: 40px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;`,
            attributes: {},
            children: [
              makeIconNode(
                item.svgPaths || [
                  "M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21",
                ],
                20,
                "corp-practices__icon svg-wrapper",
              ),
            ],
          },
          {
            tag: "span",
            text: item.badge || item.tag || `Practice 0${idx + 1}`,
            class: "corp-practices__badge",
            style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
        ],
      };

      const titleNode = makeHeadingNode(
        "h3",
        item.title,
        "corp-practices__title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
      );
      const descNode = makeParagraphNode(
        item.description,
        "corp-practices__desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
      );

      const deliverables = item.deliverables?.length
        ? item.deliverables.slice(0, 4)
        : [];
      const listNode: HtmlNode | null =
        deliverables.length > 0 && !isRows
          ? {
              tag: "ul",
              text: "",
              class: "corp-practices__list",
              style:
                "list-style: none; margin: 2px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px;",
              attributes: {},
              children: deliverables.map((d) => ({
                tag: "li",
                text: `• ${d}`,
                class: "corp-practices__li",
                style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
                attributes: {},
                children: [],
              })),
            }
          : null;

      const ctaLabel = item.ctaLabel || "Discuss Scope";
      const ctaHref = item.ctaHref || "#contact";
      let ctaNode: HtmlNode;
      if (shouldUseActionModal(ctaLabel, ctaHref)) {
        const res = makeModalTriggerBlock({
          label: ctaLabel,
          modalTitle: item.title,
          modalText: item.description,
          submitLabel: ctaLabel,
          className: "corp-practices__cta",
          variant: "secondary",
          containerStyle: !isRows ? "margin-top: auto;" : undefined,
          theme,
        });
        ctaNode = res.node;
        scripts.push(...res.scripts);
      } else {
        ctaNode = makeButtonLinkNode(
          ctaLabel,
          ctaHref,
          "corp-practices__cta",
          "secondary",
          theme,
        );
      }

      card.children = isRows
        ? [
            topRow,
            {
              tag: "div",
              text: "",
              class: "corp-practices__body",
              style:
                "display: flex; flex-direction: column; gap: 4px; flex: 1 1 240px;",
              attributes: {},
              children: [titleNode, descNode],
            },
            ctaNode,
          ]
        : [
            topRow,
            titleNode,
            descNode,
            ...(listNode ? [listNode] : []),
            ctaNode,
          ];

      return card;
    }),
  };

  return { node: grid, scripts };
}
