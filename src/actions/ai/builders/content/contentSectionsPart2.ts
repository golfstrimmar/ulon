import type { HtmlNode } from "@/types/HtmlNode";
import {
  applySectionScopeModifiers,
  buildDualLayerThemeProxy,
  makeShortUid,
  type ThemeConfig,
} from "../../themeTokens";
import type {
  DEMO_AVATARS as _DEMO_AVATARS_TYPE,
  SectionDisplayMode,
} from "../sections/sectionHelpers";
import {
  DEMO_AVATARS,
  DEMO_POSTERS,
  cloneChevronIcon,
  cloneNodes,
  findNodeByClass,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeHeadingNode,
  makeIconNode,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
} from "../sections/sectionHelpers";
import { styleSliderNavArrows } from "../sections/landingBuilders";
import {
  buildApiReferenceContent,
  buildArticleReaderContent,
  buildDocsHeroSection,
  buildDocsSidebarGuideContent,
  buildFeaturedEditorialContent,
  type ContentBuiltContent,
} from "./contentSectionsPart1";
import type {
  ContentAiPlan,
  ContentDisplayMode,
  ContentSectionBuildParams,
} from "./contentTypes";

import containerJson from "../../../../../public/json/container.json";
import formJson from "../../../../../public/json/forms/form.json";
import inputFieldJson from "../../../../../public/json/inputs/input-field.json";
import buttonJson from "../../../../../public/json/button.json";
import accordionJson from "../../../../../public/json/sections/accordion.json";
import tabHoverJson from "../../../../../public/json/sections/tab-hover.json";
import reviewsJson from "../../../../../public/json/cards/reviews.json";
import videoGallerySliderJson from "../../../../../public/json/galleryes/video-gallery-slider.json";
import dynamicSliderJson from "../../../../../public/json/sliders/swiper-indicator-dinamic.json";
import flexibleSliderJson from "../../../../../public/json/sliders/slider-last-flexible.json";
import shildJson from "../../../../../public/json/forms/shild.json";

function buildChangelogReleasesContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);

  const changeColor = (cat?: string) => {
    const c = (cat || "").toLowerCase();
    if (c.includes("break") || c.includes("remov")) return t.error;
    if (c.includes("fix") || c.includes("bug")) return t.warning;
    if (c.includes("feat") || c.includes("add") || c.includes("new"))
      return t.success;
    return t.primary;
  };

  if (displayMode === "release-spotlight-slider") {
    const rawNodes = cloneNodes(dynamicSliderJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `swiper-indicator-ellipsis content-changelog__slider ${t.themeClass}`.trim();
    root.style = `${t.rootVarsDecl} --ellipsis-slider-bg: ${t.bg}; --ellipsis-slider-surface: ${t.surface}; --ellipsis-slider-surface-alt: ${t.surfaceAlt}; --ellipsis-slider-text: ${t.title}; --ellipsis-slider-muted: ${t.text}; --ellipsis-slider-border: ${t.border}; --ellipsis-slider-accent: ${t.primary}; --ellipsis-slider-accent-hover: ${t.primaryHover}; --ellipsis-slider-on-accent: ${t.onPrimary}; --ellipsis-slider-arrow-bg: ${t.surfaceAlt}; position: relative; padding: 32px 76px; width: 100%; box-sizing: border-box; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; @media (max-width: 640px) { padding: 24px 48px; } @media (max-width: 479px) { padding: 20px 36px; }`;

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    const tplSlide = wrapper?.children?.[0];
    if (wrapper && tplSlide) {
      wrapper.children = items.map((rel, idx) => {
        const slide = cloneNodes([tplSlide])[0];
        const card = findNodeByClass(
          slide.children || [],
          "ellipsis-slider__card",
        );
        const accent = changeColor(rel.category || rel.tag);
        if (card) {
          card.style = `height: 100%; min-height: 220px; padding: 28px; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; margin: 0 auto; display: flex; flex-direction: column; gap: 12px;`;
          card.children = [
            {
              tag: "div",
              text: "",
              class: "content-changelog__entry-head",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: "",
                  class: "content-changelog__entry-left",
                  style: "display: flex; align-items: center; gap: 8px;",
                  attributes: {},
                  children: [
                    {
                      tag: "span",
                      text: rel.badge || `v2.${items.length - idx}.0`,
                      class: "content-changelog__ver",
                      style: `padding: 3px 10px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                      attributes: {},
                      children: [],
                    },
                    {
                      tag: "span",
                      text: rel.category || rel.tag || "Feature",
                      class: "content-changelog__type",
                      style: `padding: 2px 8px; border-radius: 4px; background: color-mix(in srgb, ${accent} 16%, transparent); color: ${accent}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700;`,
                      attributes: {},
                      children: [],
                    },
                  ],
                },
                ...(rel.date
                  ? [
                      {
                        tag: "span",
                        text: rel.date,
                        class: "content-changelog__date",
                        style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
              ],
            },
            makeHeadingNode(
              "h3",
              rel.title,
              "ellipsis-slider__title",
              `margin: 0; color: ${t.title}; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.2; font-weight: 800;`,
            ),
            makeParagraphNode(
              rel.description,
              "content-changelog__desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            ...(Array.isArray(rel.bullets) && rel.bullets.length > 0
              ? [
                  {
                    tag: "ul",
                    text: "",
                    class: "content-changelog__notes",
                    style:
                      "margin: 2px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px;",
                    attributes: {},
                    children: rel.bullets.slice(0, 4).map((b) => ({
                      tag: "li",
                      text: b,
                      class: "content-changelog__note",
                      style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title};`,
                      attributes: {},
                      children: [],
                    })),
                  },
                ]
              : []),
          ];
        }
        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "content-changelog-slider");
    return { node: root, scripts, isStandaloneSection: true };
  }

  if (displayMode === "release-cards") {
    return {
      node: {
        tag: "div",
        text: "",
        class: "content-changelog__cards",
        style:
          "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 18px; width: 100%;",
        attributes: {},
        children: items.map((rel, idx) => {
          const accent = changeColor(rel.category || rel.tag);
          return {
            tag: "div",
            text: "",
            class: "content-changelog__card",
            style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px; display: flex; flex-direction: column; gap: 10px; box-shadow: ${t.shadow};`,
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "content-changelog__card-head",
                style:
                  "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
                attributes: {},
                children: [
                  {
                    tag: "span",
                    text: rel.badge || `v2.${items.length - idx}.0`,
                    class: "content-changelog__ver",
                    style: `padding: 3px 9px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                    attributes: {},
                    children: [],
                  },
                  {
                    tag: "span",
                    text: rel.category || rel.tag || "Release",
                    class: "content-changelog__type",
                    style: `padding: 2px 8px; border-radius: 4px; background: color-mix(in srgb, ${accent} 16%, transparent); color: ${accent}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700;`,
                    attributes: {},
                    children: [],
                  },
                ],
              },
              ...(rel.date
                ? [
                    {
                      tag: "span",
                      text: rel.date,
                      class: "content-changelog__date",
                      style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                      attributes: {},
                      children: [],
                    },
                  ]
                : []),
              makeHeadingNode(
                "h3",
                rel.title,
                "content-changelog__title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
              ),
              makeParagraphNode(
                rel.description,
                "content-changelog__desc",
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ],
          };
        }),
      },
      scripts: [],
    };
  }

  const kinds = Array.from(
    new Set(
      items
        .map((it) => (it.category || it.tag || "Feature").trim())
        .filter(Boolean),
    ),
  ).slice(0, 4);

  const filterBar: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-changelog__filters",
    style: "display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 22px;",
    attributes: {},
    children: ["All", ...kinds].map((k, idx) => ({
      tag: "button",
      text: k,
      class:
        idx === 0
          ? "content-changelog__filter _is-active"
          : "content-changelog__filter",
      style: `padding: 5px 12px; border-radius: 999px; border: ${t.borderWidth} solid ${t.border}; background: ${t.surface}; color: ${t.text}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; cursor: pointer; transition: all 0.2s ease; &._is-active, &:hover { background: ${t.primary}; border-color: ${t.primary}; color: ${t.onPrimary}; }`,
      attributes: {
        type: "button",
        "data-rel-kind": idx === 0 ? "all" : k.toLowerCase(),
      },
      children: [],
    })),
  };

  const timeline: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-changelog__timeline",
    style: `display: flex; flex-direction: column; gap: 18px; border-left: 2px solid ${t.border}; padding-left: 24px;`,
    attributes: {},
    children: items.map((rel, idx) => {
      const kind = (rel.category || rel.tag || "Feature").trim();
      const accent = changeColor(kind);
      return {
        tag: "article",
        text: "",
        class: "content-changelog__entry",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px 24px; display: flex; flex-direction: column; gap: 10px; box-shadow: ${t.shadow}; &._is-hidden { display: none; }`,
        attributes: { "data-rel-kind": kind.toLowerCase() },
        children: [
          {
            tag: "div",
            text: "",
            class: "content-changelog__entry-head",
            style:
              "display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;",
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "content-changelog__entry-left",
                style: "display: flex; align-items: center; gap: 8px;",
                attributes: {},
                children: [
                  {
                    tag: "span",
                    text: rel.badge || `v2.${items.length - idx}.0`,
                    class: "content-changelog__ver",
                    style: `padding: 3px 9px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                    attributes: {},
                    children: [],
                  },
                  {
                    tag: "span",
                    text: kind,
                    class: "content-changelog__type",
                    style: `padding: 2px 8px; border-radius: 4px; background: color-mix(in srgb, ${accent} 16%, transparent); color: ${accent}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700;`,
                    attributes: {},
                    children: [],
                  },
                ],
              },
              ...(rel.date
                ? [
                    {
                      tag: "span",
                      text: rel.date,
                      class: "content-changelog__date",
                      style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                      attributes: {},
                      children: [],
                    },
                  ]
                : []),
            ],
          },
          makeHeadingNode(
            "h3",
            rel.title,
            "content-changelog__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            rel.description,
            "content-changelog__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
          ...(Array.isArray(rel.bullets) && rel.bullets.length > 0
            ? [
                {
                  tag: "ul",
                  text: "",
                  class: "content-changelog__notes",
                  style:
                    "margin: 2px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 5px;",
                  attributes: {},
                  children: rel.bullets.slice(0, 4).map((b) => ({
                    tag: "li",
                    text: b,
                    class: "content-changelog__note",
                    style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title};`,
                    attributes: {},
                    children: [],
                  })),
                },
              ]
            : []),
        ],
      };
    }),
  };

  const script: HtmlNode = {
    tag: "script",
    text: `/* @component: content-changelog-filter */
(function () {
  if (window.__contentChangelogInit) return;
  window.__contentChangelogInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.content-changelog__filter');
    if (!btn) return;
    var root = btn.closest('.content-changelog__wrap');
    if (!root) return;
    var kind = btn.getAttribute('data-rel-kind') || 'all';
    root.querySelectorAll('.content-changelog__filter').forEach(function (b) {
      b.classList.toggle('_is-active', b === btn);
    });
    root.querySelectorAll('[data-rel-kind]').forEach(function (entry) {
      if (entry.classList.contains('content-changelog__filter')) return;
      var eKind = entry.getAttribute('data-rel-kind') || '';
      entry.classList.toggle('_is-hidden', !(kind === 'all' || eKind === kind));
    });
  });
})();
/* @end: content-changelog-filter */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-changelog__wrap",
      style: "width: 100%; max-width: 860px; margin: 0 auto;",
      attributes: {},
      children: [filterBar, timeline],
    },
    scripts: [script],
  };
}

function buildCourseCurriculumContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const modules = plan.items.slice(0, 6);

  if (displayMode === "video-lessons-slider") {
    const rawNodes = cloneNodes(videoGallerySliderJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `slider-full content-course__videos ${t.themeClass}`.trim();
    root.style = `${t.rootVarsDecl} --slider-full-bg: ${t.bg}; --slider-full-accent: ${t.primary}; --slider-full-on-accent: ${t.onPrimary}; --slider-full-slide-bg: ${t.surface}; --slider-full-border: ${t.border}; --slider-full-arrow-bg: ${t.surfaceAlt}; --slider-full-arrow-hover: ${t.primary}; --slider-full-arrow-color: ${t.title}; --slider-full-bullet-bg: ${t.border}; --plyr-color-main: ${t.primary}; width: 100%; position: relative; padding: 60px 0; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; box-sizing: border-box;`;

    styleSliderNavArrows(root, theme, "content-course-videos");
    return { node: root, scripts, isStandaloneSection: true };
  }

  if (displayMode === "learning-tracks") {
    return {
      node: {
        tag: "div",
        text: "",
        class: "content-course__tracks",
        style:
          "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr)); gap: 18px; width: 100%;",
        attributes: {},
        children: modules.map((mod, idx) => ({
          tag: "div",
          text: "",
          class: "content-course__track",
          style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 24px; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow};`,
          attributes: {},
          children: [
            {
              tag: "div",
              text: "",
              class: "content-course__track-top",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: mod.badge || `Track 0${idx + 1}`,
                  class: "content-course__mod-badge",
                  style: `padding: 3px 9px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
                  attributes: {},
                  children: [],
                },
                ...(mod.tag
                  ? [
                      {
                        tag: "span",
                        text: mod.tag,
                        class: "content-course__dur",
                        style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
              ],
            },
            makeHeadingNode(
              "h3",
              mod.title,
              "content-course__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              mod.description,
              "content-course__desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            ...(Array.isArray(mod.bullets) && mod.bullets.length > 0
              ? [
                  {
                    tag: "ul",
                    text: "",
                    class: "content-course__lessons",
                    style: `list-style: none; margin: 4px 0 0; padding: 12px 0 0; border-top: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 6px;`,
                    attributes: {},
                    children: mod.bullets.slice(0, 4).map((l) => ({
                      tag: "li",
                      text: `▶ ${l}`,
                      class: "content-course__lesson-txt",
                      style: `font-family: ${t.fontBody}; font-size: 12px; color: ${t.title};`,
                      attributes: {},
                      children: [],
                    })),
                  },
                ]
              : []),
          ],
        })),
      },
      scripts: [],
    };
  }

  // module-syllabus: Built on native public/json/sections/accordion.json!
  const summaryBar: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-course__summary",
    style: `display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 14px 18px; border-radius: ${t.radius}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; margin-bottom: 16px;`,
    attributes: {},
    children: [
      {
        tag: "span",
        text: plan.totalDuration || `${modules.length} Modules · Self-Paced`,
        class: "content-course__total",
        style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.title};`,
        attributes: {},
        children: [],
      },
      {
        tag: "span",
        text: plan.level || "Intermediate · Certificate Included",
        class: "content-course__level",
        style: `padding: 3px 10px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
        attributes: {},
        children: [],
      },
    ],
  };

  const rawAccordion = cloneNodes(accordionJson);
  const accContainer = normalizeLegacyTemplateVars(
    rawAccordion.find((n) => n.tag !== "script")!,
    theme,
  );
  const accScripts = rawAccordion.filter((n) => n.tag === "script");
  const tplAccordionItem = accContainer.children?.[0];

  accContainer.class = "accordion-container content-course__syllabus";
  accContainer.style = `--accordion-bg: ${t.surface}; --accordion-hover-bg: ${t.surfaceAlt}; --accordion-border: ${t.border}; --accordion-header-color: ${t.title}; --accordion-text: ${t.text}; --accordion-accent: ${t.primary}; --accordion-accent-hover: ${t.primaryHover}; width: 100%; display: flex; flex-direction: column; gap: 12px; position: relative; font-family: ${t.fontBody}; box-sizing: border-box;`;

  if (tplAccordionItem) {
    const itemStyle = `position: relative; background-color: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; overflow: hidden; transition: border-color 0.2s ease, box-shadow 0.2s ease; box-sizing: border-box; &._is-active { border-color: ${t.primary}; & > .accordion-header { color: ${t.primary}; .svg-wrapper { transform: rotate(180deg); } } & > .accordion-content { grid-template-rows: 1fr !important; opacity: 1; } }`;

    accContainer.children = modules.map((mod, idx) => {
      const itemNode = cloneNodes([tplAccordionItem])[0];
      const lessons =
        Array.isArray(mod.bullets) && mod.bullets.length > 0
          ? mod.bullets.slice(0, 5)
          : [
              "Lesson 1: Core Concepts (12 min)",
              "Lesson 2: Guided Lab (18 min)",
            ];

      itemNode.class = idx === 0 ? "accordion _is-active" : "accordion";
      itemNode.style = itemStyle;

      const header = findNodeByClass(
        itemNode.children || [],
        "accordion-header",
      );
      if (header) {
        header.text = "";
        header.style = `cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 18px 20px; color: ${t.title}; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; line-height: 1.3; text-align: left; user-select: none; box-sizing: border-box; transition: color 0.2s ease, background-color 0.2s ease; &:hover { color: ${t.primary}; background-color: ${t.surfaceAlt}; }`;
        header.children = [
          {
            tag: "div",
            text: "",
            class: "content-course__mod-left",
            style:
              "display: flex; align-items: center; gap: 12px; flex-wrap: wrap;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: mod.badge || `Module ${String(idx + 1).padStart(2, "0")}`,
                class: "content-course__mod-badge",
                style: `padding: 3px 9px; border-radius: 6px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                attributes: {},
                children: [],
              },
              {
                tag: "span",
                text: mod.title,
                class: "content-course__mod-title",
                style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: inherit;`,
                attributes: {},
                children: [],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "content-course__mod-right",
            style:
              "display: flex; align-items: center; gap: 12px; flex-shrink: 0;",
            attributes: {},
            children: [
              ...(mod.tag
                ? [
                    {
                      tag: "span",
                      text: mod.tag,
                      class: "content-course__dur",
                      style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                      attributes: {},
                      children: [],
                    },
                  ]
                : []),
              cloneChevronIcon(18, "svg-wrapper"),
            ],
          },
        ];
      }

      const body = findNodeByClass(itemNode.children || [], "accordion-body");
      if (body) {
        body.style = `padding: 0 20px 20px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 12px; box-sizing: border-box;`;
        body.children = [
          makeParagraphNode(
            mod.description,
            "accordion-text",
            `margin: 14px 0 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
          {
            tag: "ul",
            text: "",
            class: "content-course__lessons",
            style:
              "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px;",
            attributes: {},
            children: lessons.map((lesson) => ({
              tag: "li",
              text: "",
              class: "content-course__lesson",
              style: `padding: 10px 14px; border-radius: calc(${t.radius} * 0.7); background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; display: flex; align-items: center; gap: 10px; font-family: ${t.fontBody}; font-size: 13px; color: ${t.title};`,
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: "▶",
                  class: "content-course__play",
                  style: `color: ${t.primary}; font-size: 10px; flex-shrink: 0;`,
                  attributes: {},
                  children: [],
                },
                {
                  tag: "span",
                  text: lesson,
                  class: "content-course__lesson-txt",
                  style: "",
                  attributes: {},
                  children: [],
                },
              ],
            })),
          },
        ];
      }

      return itemNode;
    });
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-course__wrap",
      style: "width: 100%; max-width: 880px; margin: 0 auto;",
      attributes: {},
      children: [summaryBar, accContainer],
    },
    scripts: accScripts,
  };
}

function buildKnowledgeCategoriesContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);

  if (displayMode === "glossary-hover-cards") {
    const tpl = normalizeLegacyTemplateVars(cloneNodes(tabHoverJson)[0], theme);
    const nodes = items.map((term, idx) => {
      const card = cloneNodes([tpl])[0];
      card.style = `width: 100%; position: relative; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; font-family: ${t.fontBody}; overflow: hidden; box-sizing: border-box; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; & > .tab-hover__top { color: ${t.primary}; background-color: ${t.surfaceAlt}; .tab-hover__icon { transform: rotate(180deg); } } & > .tab-hover__bottom { grid-template-rows: 1fr; opacity: 1; visibility: visible; } }`;
      const top = findNodeByClass(card.children || [], "tab-hover__top");
      if (top) {
        top.text = `${term.badge || String.fromCharCode(65 + idx)} · ${term.title}`;
        top.style = `display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 18px; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title}; cursor: pointer; user-select: none; box-sizing: border-box;`;
      }
      const body = findNodeByClass(card.children || [], "tab-hover__body");
      if (body) {
        body.children = [
          makeParagraphNode(
            term.description,
            "tab-hover__text",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
          ...(Array.isArray(term.bullets) && term.bullets.length > 0
            ? [
                {
                  tag: "div",
                  text: term.bullets.slice(0, 3).join(" · "),
                  class: "content-kb__hover-links",
                  style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.primary}; font-weight: 600;`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
        ];
      }
      return card;
    });

    return {
      node: {
        tag: "div",
        text: "",
        class: "content-kb__hover-grid",
        style:
          "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 16px; width: 100%; align-items: start;",
        attributes: {},
        children: nodes,
      },
      scripts: [],
    };
  }

  const isGlossary = displayMode === "glossary-index";

  if (isGlossary) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "content-kb__glossary",
        style: `display: flex; flex-direction: column; border-top: ${t.borderWidth} solid ${t.border}; width: 100%;`,
        attributes: {},
        children: items.map((term, idx) => ({
          tag: "div",
          text: "",
          class: "content-kb__term-row",
          style: `display: grid; grid-template-columns: 72px minmax(180px, 0.8fr) 1.4fr; gap: 20px; padding: 18px 0; border-bottom: ${t.borderWidth} solid ${t.border}; align-items: baseline; @media (max-width: 767px) { grid-template-columns: 1fr; gap: 6px; }`,
          attributes: {},
          children: [
            {
              tag: "span",
              text: term.badge || String.fromCharCode(65 + idx),
              class: "content-kb__letter",
              style: `font-family: ${t.fontMono}; font-size: 16px; font-weight: 800; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              term.title,
              "content-kb__term",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              term.description,
              "content-kb__def",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ],
        })),
      },
      scripts: [],
    };
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-kb__grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 18px; width: 100%;",
      attributes: {},
      children: items.map((cat) => ({
        tag: "div",
        text: "",
        class: "content-kb__card",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow}; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "content-kb__top",
            style:
              "display: flex; align-items: center; justify-content: space-between; gap: 10px;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: "",
                class: "content-kb__icon-box",
                style: `width: 36px; height: 36px; border-radius: calc(${t.radius} * 0.75); background: ${t.accentSubtle}; color: ${t.primary}; display: inline-flex; align-items: center; justify-content: center;`,
                attributes: {},
                children: [
                  makeIconNode(
                    cat.svgPaths || [
                      "M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25",
                    ],
                    18,
                    "content-kb__icon svg-wrapper",
                  ),
                ],
              },
              {
                tag: "span",
                text: cat.badge || "12 articles",
                class: "content-kb__count",
                style: `padding: 3px 9px; border-radius: 999px; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                attributes: {},
                children: [],
              },
            ],
          },
          makeHeadingNode(
            "h3",
            cat.title,
            "content-kb__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            cat.description,
            "content-kb__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
          ...(Array.isArray(cat.bullets) && cat.bullets.length > 0
            ? [
                {
                  tag: "ul",
                  text: "",
                  class: "content-kb__links",
                  style: `list-style: none; margin: 2px 0 0; padding: 12px 0 0; border-top: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 7px;`,
                  attributes: {},
                  children: cat.bullets.slice(0, 4).map((lnk) => ({
                    tag: "li",
                    text: "",
                    class: "content-kb__link-li",
                    style: "",
                    attributes: {},
                    children: [
                      {
                        tag: "a",
                        text: `→ ${lnk}`,
                        class: "content-kb__link",
                        style: `font-family: ${t.fontBody}; font-size: 12px; font-weight: 600; color: ${t.primary}; text-decoration: none; &:hover { text-decoration: underline; }`,
                        attributes: { href: cat.ctaHref || "#docs-guide" },
                        children: [],
                      },
                    ],
                  })),
                },
              ]
            : []),
        ],
      })),
    },
    scripts: [],
  };
}

function buildAuthorDispatchContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const authors = plan.items.slice(0, 4);

  if (displayMode === "reader-reviews") {
    const rawNodes = cloneNodes(reviewsJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );

    root.class = `ai-reviews content-authors__reviews ${t.themeClass}`.trim();
    root.style = `${t.rootVarsDecl} width: 100%; padding: 72px 20px; background: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody}; box-sizing: border-box;`;

    const badgeEl = findNodeByClass(root.children || [], "ai-reviews__badge");
    if (badgeEl) badgeEl.text = plan.eyebrow || "Reader Reviews";
    const titleEl = findNodeByClass(root.children || [], "ai-reviews__title");
    if (titleEl) titleEl.text = plan.title;
    const subEl = findNodeByClass(root.children || [], "ai-reviews__subtitle");
    if (subEl) subEl.text = plan.subtitle;

    const gridEl = findNodeByClass(root.children || [], "ai-reviews__grid");
    const tplCard = gridEl?.children?.[0];
    if (gridEl && tplCard) {
      gridEl.children = authors.slice(0, 3).map((writer, idx) => {
        const card = cloneNodes([tplCard])[0];
        const quoteEl = findNodeByClass(
          card.children || [],
          "ai-reviews__quote",
        );
        if (quoteEl) quoteEl.text = `“${writer.description}”`;

        const imgEl = findNodeByClass(
          card.children || [],
          "ai-reviews__img-card",
        );
        if (imgEl) {
          imgEl.attributes = {
            ...(imgEl.attributes || {}),
            src: DEMO_AVATARS[idx % DEMO_AVATARS.length],
            alt: writer.author || writer.title,
          };
        }

        const nameEl = findNodeByClass(card.children || [], "ai-reviews__name");
        if (nameEl) nameEl.text = writer.author || writer.title;

        const roleEl = findNodeByClass(card.children || [], "ai-reviews__role");
        if (roleEl) {
          roleEl.text = [writer.role, writer.tag].filter(Boolean).join(" · ");
        }

        return card;
      });
    }

    return { node: root, scripts: [], isStandaloneSection: true };
  }

  const isSpotlight = displayMode === "author-spotlight";

  if (isSpotlight) {
    const lead = authors[0] || {
      title: "Elena Vance",
      author: "Elena Vance",
      role: "Chief Editor & Staff Architect",
      tag: "Systems & APIs",
      badge: "48 articles",
      description:
        "Writes weekly deep dives on web architecture, tokens, and reliable frontend engineering.",
    };
    return {
      node: {
        tag: "div",
        text: "",
        class: "content-authors__spotlight",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 28px; display: flex; align-items: center; justify-content: space-between; gap: 24px; flex-wrap: wrap; box-shadow: ${t.shadow};`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "content-authors__spot-left",
            style:
              "display: flex; align-items: center; gap: 18px; flex: 1 1 320px;",
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "content-authors__avatar",
                style: `width: 72px; height: 72px; border-radius: 50%; object-fit: cover; border: 2px solid ${t.primary}; flex-shrink: 0;`,
                attributes: {
                  src: DEMO_AVATARS[0],
                  alt: lead.author || lead.title,
                },
                children: [],
              },
              {
                tag: "div",
                text: "",
                class: "content-authors__bio-wrap",
                style: "display: flex; flex-direction: column; gap: 5px;",
                attributes: {},
                children: [
                  {
                    tag: "span",
                    text: [lead.tag || "Lead Writer", lead.badge]
                      .filter(Boolean)
                      .join(" · "),
                    class: "content-authors__beat",
                    style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
                    attributes: {},
                    children: [],
                  },
                  makeHeadingNode(
                    "h3",
                    lead.author || lead.title,
                    "content-authors__name",
                    `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
                  ),
                  makeParagraphNode(
                    lead.description,
                    "content-authors__desc",
                    `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                  ),
                ],
              },
            ],
          },
          makeButtonLinkNode(
            lead.ctaLabel || "All Dispatches →",
            lead.ctaHref || "#featured-story",
            "content-authors__cta",
            "secondary",
            theme,
          ),
        ],
      },
      scripts: [],
    };
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-authors__grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 18px; width: 100%;",
      attributes: {},
      children: authors.map((writer, idx) => ({
        tag: "div",
        text: "",
        class: "content-authors__card",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px; display: flex; flex-direction: column; gap: 12px; box-shadow: ${t.shadow};`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "content-authors__top",
            style: "display: flex; align-items: center; gap: 12px;",
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "content-authors__avatar",
                style: `width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: ${t.borderWidth} solid ${t.border}; flex-shrink: 0;`,
                attributes: {
                  src: DEMO_AVATARS[idx % DEMO_AVATARS.length],
                  alt: writer.author || writer.title,
                },
                children: [],
              },
              {
                tag: "div",
                text: "",
                class: "content-authors__head-meta",
                style: "display: flex; flex-direction: column; gap: 2px;",
                attributes: {},
                children: [
                  makeHeadingNode(
                    "h3",
                    writer.author || writer.title,
                    "content-authors__name",
                    `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
                  ),
                  {
                    tag: "span",
                    text: writer.role || "Contributing Editor",
                    class: "content-authors__role",
                    style: `font-family: ${t.fontBody}; font-size: 12px; color: ${t.text};`,
                    attributes: {},
                    children: [],
                  },
                ],
              },
            ],
          },
          makeParagraphNode(
            writer.description,
            "content-authors__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
          {
            tag: "div",
            text: "",
            class: "content-authors__foot",
            style: `margin-top: auto; padding-top: 10px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; align-items: center; justify-content: space-between; gap: 8px;`,
            attributes: {},
            children: [
              {
                tag: "span",
                text: writer.tag || "Engineering",
                class: "content-authors__beat",
                style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              {
                tag: "span",
                text: writer.badge || "24 articles",
                class: "content-authors__count",
                style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                attributes: {},
                children: [],
              },
            ],
          },
        ],
      })),
    },
    scripts: [],
  };
}

function buildNewsletterArchiveContent(
  plan: ContentAiPlan,
  displayMode: ContentDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): ContentBuiltContent {
  const t = theme.css!;
  const issues = plan.items.slice(0, 6);
  const scripts: HtmlNode[] = [];

  if (displayMode === "issue-flex-gallery") {
    const rawNodes = cloneNodes(flexibleSliderJson);
    const root = normalizeLegacyTemplateVars(
      rawNodes.find((n) => n.tag !== "script")!,
      theme,
    );
    const flexScripts = rawNodes.filter((n) => n.tag === "script");

    root.class =
      `slider-last-flexible content-newsletter__flex ${t.themeClass}`.trim();
    root.style = `${t.rootVarsDecl} --flex-slider-bg: ${t.bg}; --flex-slider-surface: ${t.surface}; --flex-slider-text: ${t.title}; --flex-slider-border: ${t.border}; --flex-slider-accent: ${t.primary}; --flex-slider-accent-hover: ${t.primaryHover}; --flex-slider-on-accent: ${t.onPrimary}; --flex-slider-arrow-bg: ${t.surfaceAlt}; width: 100%; position: relative; padding: 56px 0; box-sizing: border-box; background-color: ${t.bg}; color: ${t.title}; font-family: ${t.fontBody};`;

    const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
    const tplSlide = wrapper?.children?.[0];
    if (wrapper && tplSlide) {
      wrapper.children = issues.map((issue, idx) => {
        const slide = cloneNodes([tplSlide])[0];
        const card = findNodeByClass(
          slide.children || [],
          "flexible-slider__card",
        );
        if (card) {
          card.style = `height: 100%; min-height: 220px; padding: 22px; background-color: ${t.surface}; color: ${t.title}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px;`;
          card.children = [
            {
              tag: "span",
              text: [issue.badge || `Issue #${48 - idx}`, issue.date]
                .filter(Boolean)
                .join(" · "),
              class: "content-newsletter__issue-meta",
              style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              issue.title,
              "flexible-slider__title",
              `margin: 0; color: ${t.title}; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700;`,
            ),
            makeParagraphNode(
              issue.description,
              "content-newsletter__issue-desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.5; color: ${t.text};`,
            ),
          ];
        }
        return slide;
      });
    }

    styleSliderNavArrows(root, theme, "content-newsletter-flex");
    return { node: root, scripts: flexScripts, isStandaloneSection: true };
  }

  if (displayMode === "reader-banner") {
    const rawShild = cloneNodes(shildJson);
    const bar = normalizeLegacyTemplateVars(
      rawShild.find((n) => n.tag !== "script")!,
      theme,
    );
    const shildScripts = rawShild.filter((n) => n.tag === "script");

    bar.class = "content-newsletter__banner footer__cta-bar";
    bar.style = `display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 32px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; flex-wrap: wrap; box-sizing: border-box;`;

    const titleEl = findNodeByClass(bar.children || [], "footer__cta-title");
    if (titleEl) titleEl.text = plan.title;
    const descEl = findNodeByClass(bar.children || [], "footer__cta-desc");
    if (descEl) descEl.text = plan.subtitle;

    const uid = makeUid("banner-email");
    const inputEl = findNodeByClass(bar.children || [], "field-t-input");
    const labelEl = findNodeByClass(bar.children || [], "field-t-label");
    if (inputEl) {
      inputEl.attributes = {
        ...(inputEl.attributes || {}),
        id: uid,
        placeholder: plan.formEmailLabel || "reader@company.com",
      };
    }
    if (labelEl) {
      labelEl.text = plan.formEmailLabel || "reader@company.com";
      labelEl.attributes = { ...(labelEl.attributes || {}), for: uid };
    }
    const submitBtn = findNodeByClass(bar.children || [], "footer__submit");
    if (submitBtn) {
      submitBtn.text =
        plan.formSubmitLabel || plan.primaryButtonLabel || "Subscribe";
    }

    return { node: bar, scripts: shildScripts };
  }

  const formNode = cloneNodes(formJson)[0];
  formNode.class = "content-newsletter__form form";
  formNode.attributes = { action: "#", method: "post" };
  formNode.style =
    "display: flex; align-items: stretch; gap: 10px; flex-wrap: wrap; width: 100%;";

  const fieldNodes = cloneNodes(inputFieldJson);
  const fieldset = normalizeLegacyTemplateVars(
    fieldNodes.find((n) => n.tag !== "script")!,
    theme,
  );
  scripts.push(...fieldNodes.filter((n) => n.tag === "script"));

  const inputId = makeUid("dispatch-email");
  const placeholderText = plan.formEmailLabel || "reader@company.com";

  fieldset.class = "content-newsletter__field field-t js-container-input";
  fieldset.style = `position: relative; flex: 1 1 210px; min-width: 0; display: block; padding: 0 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; height: 44px; background: ${t.bg}; box-sizing: border-box; &:hover, &:has(input:focus) { border-color: ${t.primary}; } &:has(input:focus) > label, &:has(input:not(:placeholder-shown)) > label { top: 0; left: 10px; padding: 0 6px; font-size: 11px; color: ${t.primary}; transform: translateY(-50%); background: ${t.surface}; }`;

  const inputEl = findNodeByClass(fieldset.children || [], "field-t-input");
  if (inputEl) {
    inputEl.attributes = {
      id: inputId,
      name: "email",
      type: "email",
      required: "required",
      placeholder: " ",
    };
    inputEl.style = `width: 100%; height: 100%; border: 0; outline: none; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm};`;
  }
  const labelEl = findNodeByClass(fieldset.children || [], "field-t-label");
  if (labelEl) {
    labelEl.text = placeholderText;
    labelEl.attributes = { for: inputId };
    labelEl.style = `position: absolute; top: 50%; left: 12px; transform: translateY(-50%); font-family: ${t.fontBody}; font-size: 13px; color: ${t.text}; pointer-events: none; transition: all 0.2s ease;`;
  }

  const tplBtn = cloneNodes(buttonJson)[0];
  const submitBtn: HtmlNode = {
    ...tplBtn,
    tag: "button",
    text: plan.formSubmitLabel || plan.primaryButtonLabel || "Subscribe",
    class: "content-newsletter__submit btn",
    style: `display: inline-flex; align-items: center; justify-content: center; height: 44px; padding: 0 22px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; cursor: pointer; flex-shrink: 0; transition: background 0.2s ease; &:hover { background: ${t.primaryHover}; }`,
    attributes: { type: "submit" },
    children: [],
  };

  formNode.children = [fieldset, submitBtn];

  const subscribeCard: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-newsletter__box",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 28px; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow};`,
    attributes: {},
    children: [
      {
        tag: "span",
        text: plan.subscriberCount || "18,400+ weekly readers",
        class: "content-newsletter__proof",
        style: `align-self: flex-start; padding: 3px 10px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
        attributes: {},
        children: [],
      },
      makeHeadingNode(
        "h3",
        plan.title,
        "content-newsletter__title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 800; color: ${t.title};`,
      ),
      makeParagraphNode(
        plan.subtitle,
        "content-newsletter__desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
      ),
      formNode,
    ],
  };

  const archiveList: HtmlNode = {
    tag: "div",
    text: "",
    class: "content-newsletter__archive",
    style: `display: flex; flex-direction: column; border-top: ${t.borderWidth} solid ${t.border};`,
    attributes: {},
    children: issues.slice(0, 4).map((issue, idx) => ({
      tag: "div",
      text: "",
      class: "content-newsletter__issue",
      style: `padding: 16px 0; border-bottom: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 5px;`,
      attributes: {},
      children: [
        {
          tag: "div",
          text: [
            issue.badge || `Issue #${48 - idx}`,
            issue.date,
            issue.readTime,
          ]
            .filter(Boolean)
            .join(" · "),
          class: "content-newsletter__issue-meta",
          style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        makeHeadingNode(
          "h3",
          issue.title,
          "content-newsletter__issue-title",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
        ),
        makeParagraphNode(
          issue.description,
          "content-newsletter__issue-desc",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.5; color: ${t.text};`,
        ),
      ],
    })),
  };

  return {
    node: {
      tag: "div",
      text: "",
      class: "content-newsletter__grid",
      style:
        "display: grid; grid-template-columns: minmax(280px, 1fr) minmax(280px, 1fr); gap: 30px; width: 100%; align-items: start; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
      attributes: {},
      children: [subscribeCard, archiveList],
    },
    scripts,
  };
}

function buildContentSectionHeader(params: {
  eyebrow: string;
  title: string;
  subtitle: string;
  sectionClass: string;
  theme: ThemeConfig;
}): HtmlNode {
  const { eyebrow, title, subtitle, sectionClass, theme } = params;
  const t = theme.css!;
  return {
    tag: "div",
    text: "",
    class: `${sectionClass}__header`,
    style: `display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding-bottom: 18px; margin-bottom: 28px; border-bottom: ${t.borderWidth} solid ${t.border};`,
    attributes: {},
    children: [
      {
        tag: "span",
        text: eyebrow || "Documentation",
        class: `${sectionClass}__badge`,
        style: `padding: 3px 10px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
        attributes: {},
        children: [],
      },
      makeHeadingNode(
        "h2",
        title,
        `${sectionClass}__title`,
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: ${t.lhHeading}; font-weight: 800; letter-spacing: -0.02em; color: ${t.title};`,
      ),
      ...(subtitle
        ? [
            makeParagraphNode(
              subtitle,
              `${sectionClass}__subtitle`,
              `margin: 0; max-width: 680px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ]
        : []),
    ],
  };
}

export function buildContentSectionFromTemplates(
  params: ContentSectionBuildParams & { theme: ThemeConfig },
): HtmlNode[] {
  const {
    plan,
    sectionType,
    layoutVariant,
    displayMode = "default",
    theme,
    rootCssVars = "",
    anchorId,
    surfaceTone = "base",
    density = "rich",
    animPreset = "none",
    parallaxSpeed = 0,
    hasBgImage = false,
    bgOverlayOpacity = 0.9,
  } = params;

  const prefix = `content-${sectionType}`;
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, prefix);
  const scopeUid = makeShortUid();

  if (sectionType === "docs-hero") {
    const heroNodes = buildDocsHeroSection({
      plan,
      theme: dualTheme,
      layoutVariant,
      displayMode,
      rootCssVars,
      anchorId: anchorId || "hero",
      surfaceTone,
      density,
      animPreset,
      parallaxSpeed,
      hasBgImage,
      bgOverlayOpacity,
    });
    return applySectionScopeModifiers(heroNodes, scopeUid);
  }

  const sectionClass = `content-${sectionType}`;
  const scripts: HtmlNode[] = [];
  const addedSigs = new Set<string>();
  const pushUniqueScripts = (list: HtmlNode[]) => {
    for (const scr of list) {
      const sig = (scr.text || "").slice(0, 80);
      if (sig && !addedSigs.has(sig)) {
        addedSigs.add(sig);
        scripts.push(scr);
      }
    }
  };

  let built: ContentBuiltContent;
  switch (sectionType) {
    case "featured-editorial":
      built = buildFeaturedEditorialContent(
        plan,
        displayMode,
        density,
        dualTheme,
      );
      break;
    case "article-reader":
      built = buildArticleReaderContent(plan, displayMode, dualTheme);
      break;
    case "docs-sidebar-guide":
      built = buildDocsSidebarGuideContent(plan, displayMode, dualTheme);
      break;
    case "api-reference":
      built = buildApiReferenceContent(plan, displayMode, dualTheme);
      break;
    case "changelog-releases":
      built = buildChangelogReleasesContent(plan, displayMode, dualTheme);
      break;
    case "course-curriculum":
      built = buildCourseCurriculumContent(plan, displayMode, dualTheme);
      break;
    case "knowledge-categories":
      built = buildKnowledgeCategoriesContent(plan, displayMode, dualTheme);
      break;
    case "author-dispatch":
      built = buildAuthorDispatchContent(plan, displayMode, dualTheme);
      break;
    case "newsletter-archive":
    default:
      built = buildNewsletterArchiveContent(plan, displayMode, dualTheme);
      break;
  }

  pushUniqueScripts(built.scripts);

  const t = dualTheme.css!;
  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";
  const surfaceCss = getSectionSurfaceCss(surfaceTone, density, dualTheme);

  if (built.isStandaloneSection) {
    const standaloneSection: HtmlNode = {
      ...built.node,
      attributes: {
        ...(built.node.attributes || {}),
        ...(anchorId ? { id: anchorId } : {}),
      },
      style: mergeInlineStyleWithNested(
        built.node.style,
        `${rootPrefix}${surfaceCss} position: relative; overflow: hidden;`,
      ),
    };
    return applySectionScopeModifiers([standaloneSection, ...scripts], scopeUid);
  }

  const rootStyle = `${rootPrefix}${t.rootVarsDecl} width: 100%; ${surfaceCss} color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden; box-sizing: border-box;`;

  const wrapAttrs: Record<string, string> = {};
  if (animPreset && animPreset !== "none") {
    if (animPreset === "stagger-children") {
      built.node.attributes = {
        ...(built.node.attributes || {}),
        "data-anim-stagger": "70",
      };
    } else {
      wrapAttrs["data-anim"] = animPreset;
    }
  }

  const headerNode = buildContentSectionHeader({
    eyebrow: plan.eyebrow,
    title: plan.title,
    subtitle: plan.subtitle,
    sectionClass,
    theme: dualTheme,
  });

  const isFloating = layoutVariant === "floating-card";
  const wrapChildren = isFloating
    ? [
        {
          tag: "div",
          text: "",
          class: `${sectionClass}__frame`,
          style: `width: 100%; padding: 34px 30px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; box-sizing: border-box; @media (max-width: 767px) { padding: 22px 16px; }`,
          attributes: {},
          children: [headerNode, built.node],
        },
      ]
    : [headerNode, built.node];

  const container = cloneNodes(containerJson)[0];
  container.class = "container";
  container.children = [
    {
      tag: "div",
      text: "",
      class: `${sectionClass}__wrap`,
      style: "position: relative; z-index: 1; width: 100%;",
      attributes: wrapAttrs,
      children: wrapChildren,
    },
  ];

  const sectionChildren: HtmlNode[] = [];
  if (hasBgImage) {
    sectionChildren.push(
      makeSectionBackgroundNode({
        sectionClass,
        theme: dualTheme,
        bgImageSrc: DEMO_POSTERS[1],
        overlayOpacity: bgOverlayOpacity,
        parallaxSpeed,
      }),
    );
  }
  sectionChildren.push(container);

  const sectionNode: HtmlNode = {
    tag: "section",
    text: "",
    class: `${sectionClass} ${t.themeClass}`.trim(),
    style: rootStyle,
    attributes: anchorId ? { id: anchorId } : {},
    children: sectionChildren,
  };

  return applySectionScopeModifiers([sectionNode, ...scripts], scopeUid);
}