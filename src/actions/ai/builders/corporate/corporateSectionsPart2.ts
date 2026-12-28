import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import {
  applySectionScopeModifiers,
  buildDualLayerThemeProxy,
  makeShortUid,
  type ThemeConfig,
} from "../../themeTokens";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import {
  DEMO_AVATARS,
  DEMO_POSTERS,
  cloneNodes,
  findAllNodesByClass,
  findNodeByClass,
  findNodeByTag,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeHeadingNode,
  makeModalTriggerBlock,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  shouldUseActionModal,
  type SectionDisplayMode,
} from "../sections/sectionHelpers";
import {
  buildAboutMissionContent,
  buildClientImpactContent,
  buildCorpHeroSection,
  buildPortfolioShowcaseContent,
  buildPracticeAreasContent,
  type CorporateBuiltContent,
} from "./corporateSectionsPart1";
import type {
  CorporateAiPlan,
  CorporateDisplayMode,
  CorporateSectionBuildParams,
} from "./corporateTypes";

import containerJson from "../../../../../public/json/container.json";
import imgJson from "../../../../../public/json/img.json";
import socJson from "../../../../../public/json/soc.json";
import contactFormJson from "../../../../../public/json/forms/contact-form.json";

function buildLeadershipContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const portraitPool = [...DEMO_AVATARS, ...DEMO_POSTERS];
  const isRows = displayMode === "partner-rows";

  if (isRows) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-leadership__rows",
        style: `display: flex; flex-direction: column; width: 100%; border-top: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: items.map((person, idx) => {
          const imgNode = cloneNodes(imgJson)[0];
          imgNode.class = "corp-leadership__avatar";
          imgNode.attributes = {
            src: portraitPool[idx % portraitPool.length],
            alt: person.author || person.title,
          };
          imgNode.style = `width: 72px; height: 72px; object-fit: cover; object-position: top center; border: ${t.borderWidth} solid ${t.border}; flex-shrink: 0; filter: grayscale(20%);`;

          return {
            tag: "div",
            text: "",
            class: "corp-leadership__row",
            style: `display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; padding: 20px 0; border-bottom: ${t.borderWidth} solid ${t.border};`,
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "corp-leadership__person",
                style:
                  "display: flex; align-items: center; gap: 16px; flex: 1 1 280px;",
                attributes: {},
                children: [
                  imgNode,
                  {
                    tag: "div",
                    text: "",
                    class: "corp-leadership__body",
                    style: "display: flex; flex-direction: column; gap: 4px;",
                    attributes: {},
                    children: [
                      makeHeadingNode(
                        "h3",
                        person.author || person.title,
                        "corp-leadership__name",
                        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
                      ),
                      {
                        tag: "div",
                        text: [person.role || person.badge, person.credentials]
                          .filter(Boolean)
                          .join("  ·  "),
                        class: "corp-leadership__role",
                        style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; color: ${t.primary};`,
                        attributes: {},
                        children: [],
                      },
                    ],
                  },
                ],
              },
              makeParagraphNode(
                person.description,
                "corp-leadership__bio",
                `margin: 0; flex: 1 1 260px; max-width: 460px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ],
          };
        }),
      },
      scripts: [],
    };
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-leadership__grid",
      style: `display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%;`,
      attributes: {},
      children: items.map((person, idx) => {
        const imgNode = cloneNodes(imgJson)[0];
        imgNode.class = "corp-leadership__avatar";
        imgNode.attributes = {
          src: portraitPool[idx % portraitPool.length],
          alt: person.author || person.title,
        };
        imgNode.style = `width: 100%; height: 230px; object-fit: cover; object-position: top center; display: block; border-bottom: ${t.borderWidth} solid ${t.border}; filter: grayscale(20%); transition: filter 0.3s ease; &:hover { filter: grayscale(0%); }`;

        const socNode = cloneNodes(socJson)[0];
        socNode.class = "corp-leadership__soc soc";
        socNode.style =
          "display: flex; align-items: center; gap: 8px; list-style: none; margin: auto 0 0; padding: 6px 0 0;";
        socNode.children = (socNode.children || []).slice(0, 3);
        for (const li of socNode.children) {
          li.class = "corp-leadership__soc-item soc-item";
          for (const a of li.children || []) {
            a.class = "corp-leadership__soc-link soc-link";
            a.style = `display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border: ${t.borderWidth} solid ${t.border}; border-radius: 2px; background: transparent; color: ${t.text}; text-decoration: none; transition: border-color 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; color: ${t.primary}; }`;
            const iconWrap = findNodeByClass(
              a.children || [],
              "svg-node-wrapper",
            );
            if (iconWrap) {
              iconWrap.style =
                "display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; svg { width: 100%; height: 100%; display: block; }";
            }
          }
        }

        return {
          tag: "div",
          text: "",
          class: "corp-leadership__card",
          style: `background: ${t.surface}; display: flex; flex-direction: column;`,
          attributes: {},
          children: [
            imgNode,
            {
              tag: "div",
              text: "",
              class: "corp-leadership__body",
              style:
                "padding: 20px; display: flex; flex-direction: column; gap: 8px; flex: 1;",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: [person.role || person.badge, person.credentials]
                    .filter(Boolean)
                    .join("  ·  "),
                  class: "corp-leadership__role",
                  style: `font-family: ${t.fontMono}; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: ${t.primary};`,
                  attributes: {},
                  children: [],
                },
                makeHeadingNode(
                  "h3",
                  person.author || person.title,
                  "corp-leadership__name",
                  `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
                ),
                makeParagraphNode(
                  person.description,
                  "corp-leadership__bio",
                  `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                ),
                socNode,
              ],
            },
          ],
        };
      }),
    },
    scripts: [],
  };
}

function buildAwardsPressContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const isPress = displayMode === "press-quotes";

  if (isPress) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-awards__press-grid",
        style:
          "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 28px; width: 100%;",
        attributes: {},
        children: items.map((item) => ({
          tag: "div",
          text: "",
          class: "corp-awards__quote-col",
          style: `border-top: 2px solid ${t.primary}; padding-top: 18px; display: flex; flex-direction: column; gap: 10px;`,
          attributes: {},
          children: [
            {
              tag: "div",
              text: [item.client || "Press", item.year]
                .filter(Boolean)
                .join("  ·  "),
              class: "corp-awards__issuer",
              style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              `“${item.title}”`,
              "corp-awards__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.35; font-weight: 600; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "corp-awards__desc",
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
      class: "corp-awards__grid",
      style: `display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%;`,
      attributes: {},
      children: items.map((item) => ({
        tag: "div",
        text: "",
        class: "corp-awards__card",
        style: `background: ${t.surface}; padding: 24px; display: flex; flex-direction: column; gap: 10px; transition: background 0.2s ease; &:hover { background: ${t.surfaceAlt}; }`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "corp-awards__head",
            style:
              "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: item.client || item.tag || "Recognition",
                class: "corp-awards__issuer",
                style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              ...(item.year || item.badge
                ? [
                    {
                      tag: "span",
                      text: item.year || item.badge || "",
                      class: "corp-awards__year",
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
            item.title,
            "corp-awards__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            item.description,
            "corp-awards__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
        ],
      })),
    },
    scripts: [],
  };
}

function buildCareersCultureContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const scripts: HtmlNode[] = [];

  if (displayMode === "culture-cards") {
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-careers__culture-grid",
        style: `display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 1px; background: ${t.border}; border: ${t.borderWidth} solid ${t.border}; width: 100%;`,
        attributes: {},
        children: items.map((item, idx) => ({
          tag: "div",
          text: "",
          class: "corp-careers__culture-card",
          style: `background: ${t.surface}; padding: 24px; display: flex; flex-direction: column; gap: 10px;`,
          attributes: {},
          children: [
            {
              tag: "span",
              text: item.badge || item.tag || String(idx + 1).padStart(2, "0"),
              class: "corp-careers__badge",
              style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              item.title,
              "corp-careers__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "corp-careers__desc",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
          ],
        })),
      },
      scripts: [],
    };
  }

  const departments = Array.from(
    new Set(
      items.map((r) => (r.department || "General").trim()).filter(Boolean),
    ),
  );

  const filterBar: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-careers__filters",
    style: "display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px;",
    attributes: {},
    children: ["All", ...departments].map((dept, idx) => ({
      tag: "button",
      text: dept,
      class:
        idx === 0
          ? "corp-careers__filter-btn _is-active"
          : "corp-careers__filter-btn",
      style: `padding: 6px 14px; border: ${t.borderWidth} solid ${t.border}; border-radius: 2px; background: transparent; color: ${t.text}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; cursor: pointer; transition: all 0.2s ease; &._is-active, &:hover { border-color: ${t.primary}; background: ${t.primary}; color: ${t.onPrimary}; }`,
      attributes: {
        type: "button",
        "data-dept": idx === 0 ? "all" : dept.toLowerCase(),
      },
      children: [],
    })),
  };

  const rolesList: HtmlNode = {
    tag: "div",
    text: "",
    class: "corp-careers__roles",
    style: `display: flex; flex-direction: column; width: 100%; border-top: ${t.borderWidth} solid ${t.border};`,
    attributes: {},
    children: items.map((role) => {
      const applyLabel = role.ctaLabel || "Apply →";
      const applyHref = role.ctaHref || "#contact";
      let actionNode: HtmlNode;
      if (shouldUseActionModal(applyLabel, applyHref)) {
        const modal = makeModalTriggerBlock({
          label: applyLabel,
          modalTitle: `Apply: ${role.title}`,
          modalText: [role.department, role.location, role.employmentType]
            .filter(Boolean)
            .join(" · "),
          submitLabel: applyLabel,
          className: "corp-careers__apply",
          variant: "secondary",
          buttonStyle: `padding: 8px 16px; border: ${t.borderWidth} solid ${t.border}; border-radius: 2px; background: transparent; color: ${t.title}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; cursor: pointer; transition: border-color 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; color: ${t.primary}; }`,
          theme,
        });
        actionNode = modal.node;
        scripts.push(...modal.scripts);
      } else {
        actionNode = makeButtonLinkNode(
          applyLabel,
          applyHref,
          "corp-careers__apply",
          "secondary",
          theme,
        );
      }

      const deptSlug = (role.department || "General").trim().toLowerCase();
      const metaLine = [role.department, role.location, role.employmentType]
        .filter(Boolean)
        .join("  /  ");

      return {
        tag: "div",
        text: "",
        class: "corp-careers__role-row",
        style: `display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; padding: 20px 0; border-bottom: ${t.borderWidth} solid ${t.border};`,
        attributes: { "data-dept": deptSlug },
        children: [
          {
            tag: "div",
            text: "",
            class: "corp-careers__role-info",
            style:
              "display: flex; flex-direction: column; gap: 5px; flex: 1 1 280px;",
            attributes: {},
            children: [
              ...(metaLine
                ? [
                    {
                      tag: "span",
                      text: metaLine,
                      class: "corp-careers__role-meta",
                      style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; color: ${t.primary};`,
                      attributes: {},
                      children: [],
                    },
                  ]
                : []),
              makeHeadingNode(
                "h3",
                role.title,
                "corp-careers__role-title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
              ),
              makeParagraphNode(
                role.description,
                "corp-careers__role-desc",
                `margin: 0; max-width: 620px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ],
          },
          actionNode,
        ],
      };
    }),
  };

  const filterScript: HtmlNode = {
    tag: "script",
    text: `/* @component: corp-careers-filter */
(function () {
  if (window.__corpCareersFilterInit) return;
  window.__corpCareersFilterInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.corp-careers__filter-btn');
    if (!btn) return;
    var root = btn.closest('.corp-careers__roles-wrap');
    if (!root) return;
    var dept = btn.getAttribute('data-dept') || 'all';
    root.querySelectorAll('.corp-careers__filter-btn').forEach(function (b) {
      b.classList.toggle('_is-active', b === btn);
    });
    root.querySelectorAll('.corp-careers__role-row').forEach(function (row) {
      var rDept = row.getAttribute('data-dept') || '';
      row.style.display = (dept === 'all' || rDept === dept) ? 'flex' : 'none';
    });
  });
})();
/* @end: corp-careers-filter */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };

  scripts.push(filterScript);

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-careers__roles-wrap",
      style: "width: 100%;",
      attributes: {},
      children: [filterBar, rolesList],
    },
    scripts,
  };
}

function buildOfficesContactContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const rawContact = cloneNodes(contactFormJson);
  const contactSection = normalizeLegacyTemplateVars(
    rawContact.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = rawContact.filter((n) => n.tag === "script");

  const formNode = findNodeByClass(
    contactSection.children || [],
    "contact-form",
  )!;
  const contactVars = `--contact-bg: ${t.bg}; --contact-card-bg: ${t.surface}; --contact-title: ${t.title}; --contact-text: ${t.text}; --contact-accent: ${t.primary}; --contact-accent-hover: ${t.primaryHover}; --contact-on-accent: ${t.onPrimary}; --contact-border: ${t.border};`;

  formNode.class = "contact-form corp-contact__form";
  formNode.attributes = { action: "#", method: "post" };
  formNode.style = `${contactVars} display: flex; flex-direction: column; gap: 16px; width: 100%; min-width: 0; margin: 0; text-align: left; background: ${t.surface}; padding: 28px; border-radius: 2px; border: ${t.borderWidth} solid ${t.border}; border-top: 3px solid ${t.primary}; box-sizing: border-box; @media (max-width: 479px) { padding: 20px 16px; }`;

  const fieldsets = findAllNodesByClass(
    formNode.children || [],
    "js-container-input",
  );
  const labels = [
    "Your Name / Company",
    "Business Email",
    "Project Scope or RFP",
  ];
  const names = ["name", "email", "message"];
  fieldsets.forEach((fs, idx) => {
    fs.style = mergeInlineStyleWithNested(fs.style, "min-width: 0;");
    const fieldId = makeUid(`corp-${names[idx] || "field"}`);
    const spanEl =
      findNodeByClass(fs.children || [], "field-t-span") ||
      findNodeByClass(fs.children || [], "field-textarea-span");
    if (spanEl && labels[idx]) spanEl.text = labels[idx];

    const inputEl =
      findNodeByClass(fs.children || [], "field-t-input") ||
      findNodeByClass(fs.children || [], "field-textarea-textarea") ||
      findNodeByTag(fs.children || [], idx === 2 ? "textarea" : "input");
    if (inputEl) {
      inputEl.attributes = {
        ...(inputEl.attributes || {}),
        id: fieldId,
        name: names[idx] || "field",
        placeholder: " ",
        ...(idx < 2
          ? { type: idx === 1 ? "email" : "text", required: "required" }
          : {}),
      };
    }

    const labelEl =
      findNodeByClass(fs.children || [], "field-t-label") ||
      findNodeByClass(fs.children || [], "field-textarea-label") ||
      findNodeByTag(fs.children || [], "label");
    if (labelEl && labels[idx]) {
      labelEl.text = labels[idx];
      labelEl.attributes = { ...(labelEl.attributes || {}), for: fieldId };
    }
  });

  const submitBtn = findNodeByClass(
    formNode.children || [],
    "contact-form__submit",
  );
  if (submitBtn) {
    submitBtn.text = plan.primaryButtonLabel || "Submit Inquiry";
    submitBtn.attributes = { type: "submit" };
    submitBtn.style = mergeInlineStyleWithNested(
      submitBtn.style,
      "border-radius: 2px;",
    );
  }

  const offices = plan.items.slice(0, 4);
  const isRfp = displayMode === "rfp-split";

  let leftBlock: HtmlNode;

  if (isRfp) {
    leftBlock = {
      tag: "div",
      text: "",
      class: "corp-contact__rfp",
      style: `min-width: 0; border-top: 2px solid ${t.primary}; border-bottom: ${t.borderWidth} solid ${t.border}; padding: 24px 0; display: flex; flex-direction: column; gap: 14px;`,
      attributes: {},
      children: [
        makeHeadingNode(
          "h3",
          "New Business & RFP Desk",
          "corp-contact__rfp-title",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
        ),
        makeParagraphNode(
          plan.rfpNote ||
            "Share your timeline, budget range, and goals — our partners respond within 1 business day.",
          "corp-contact__rfp-note",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
        {
          tag: "div",
          text: "",
          class: "corp-contact__rfp-steps",
          style: `display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-top: ${t.borderWidth} solid ${t.border}; border-bottom: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; color: ${t.title};`,
          attributes: {},
          children: [
            "01 / Scope & target launch window",
            "02 / NDA ready before technical review",
            "03 / Partner response within 1 business day",
          ].map((line) => ({
            tag: "div",
            text: line,
            class: "corp-contact__rfp-step",
            style: "",
            attributes: {},
            children: [],
          })),
        },
        ...(plan.contactEmail
          ? [
              makeParagraphNode(
                plan.contactEmail,
                "corp-contact__email",
                `margin: 0; font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.primary};`,
              ),
            ]
          : []),
        ...(plan.contactPhone
          ? [
              makeParagraphNode(
                plan.contactPhone,
                "corp-contact__phone",
                `margin: 0; font-family: ${t.fontMono}; font-size: ${t.sizeSm}; color: ${t.title};`,
              ),
            ]
          : []),
      ],
    };
  } else {
    const cityTabs: HtmlNode = {
      tag: "div",
      text: "",
      class: "corp-contact__city-tabs",
      style: `display: flex; flex-wrap: wrap; border-bottom: ${t.borderWidth} solid ${t.border};`,
      attributes: {},
      children: offices.map((office, idx) => ({
        tag: "button",
        text: office.location || office.title,
        class:
          idx === 0
            ? "corp-contact__city-tab _is-active"
            : "corp-contact__city-tab",
        style: `padding: 10px 16px; border: none; border-bottom: 2px solid transparent; background: transparent; color: ${t.text}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; cursor: pointer; transition: color 0.2s ease, border-color 0.2s ease; &._is-active, &:hover { color: ${t.primary}; border-bottom-color: ${t.primary}; }`,
        attributes: { type: "button", "data-office-idx": String(idx) },
        children: [],
      })),
    };

    const cityPanels: HtmlNode[] = offices.map((office, idx) => ({
      tag: "div",
      text: "",
      class: "corp-contact__city-panel",
      style: `display: ${idx === 0 ? "flex" : "none"}; flex-direction: column; gap: 10px; padding: 22px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border};`,
      attributes: { "data-office-panel": String(idx) },
      children: [
        {
          tag: "div",
          text: "",
          class: "corp-contact__office-head",
          style:
            "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
          attributes: {},
          children: [
            makeHeadingNode(
              "h3",
              office.location || office.title,
              "corp-contact__city",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
            ),
            ...(office.badge || office.tag
              ? [
                  {
                    tag: "span",
                    text: office.badge || office.tag || "",
                    class: "corp-contact__hq",
                    style: `font-family: ${t.fontMono}; font-size: 10px; text-transform: uppercase; font-weight: 700; color: ${t.primary};`,
                    attributes: {},
                    children: [],
                  },
                ]
              : []),
          ],
        },
        makeParagraphNode(
          office.description,
          "corp-contact__addr",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
        ...(plan.contactEmail
          ? [
              makeParagraphNode(
                plan.contactEmail,
                "corp-contact__email",
                `margin: 4px 0 0; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary};`,
              ),
            ]
          : []),
      ],
    }));

    const officesScript: HtmlNode = {
      tag: "script",
      text: `/* @component: corp-offices-tabs */
(function () {
  if (window.__corpOfficesTabsInit) return;
  window.__corpOfficesTabsInit = true;
  document.addEventListener('click', function (e) {
    var tab = e.target.closest('.corp-contact__city-tab');
    if (!tab) return;
    var root = tab.closest('.corp-contact__offices');
    if (!root) return;
    var idx = tab.getAttribute('data-office-idx');
    root.querySelectorAll('.corp-contact__city-tab').forEach(function (b) {
      b.classList.toggle('_is-active', b === tab);
    });
    root.querySelectorAll('.corp-contact__city-panel').forEach(function (p) {
      p.style.display = p.getAttribute('data-office-panel') === idx ? 'flex' : 'none';
    });
  });
})();
/* @end: corp-offices-tabs */`,
      class: "",
      style: "",
      attributes: {},
      children: [],
    };
    scripts.push(officesScript);

    leftBlock = {
      tag: "div",
      text: "",
      class: "corp-contact__offices",
      style: "min-width: 0; display: flex; flex-direction: column; gap: 16px;",
      attributes: {},
      children: [cityTabs, ...cityPanels],
    };
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-contact__grid",
      style:
        "display: grid; grid-template-columns: minmax(260px, 0.9fr) minmax(320px, 1.1fr); gap: 32px; width: 100%; align-items: start; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
      attributes: {},
      children: [leftBlock, formNode],
    },
    scripts,
  };
}

function buildCorporateEditorialHeader(params: {
  sectionIndex: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
  ctaHref?: string;
  sectionClass: string;
  theme: ThemeConfig;
}): HtmlNode {
  const {
    sectionIndex,
    eyebrow,
    title,
    subtitle,
    ctaLabel,
    ctaHref,
    sectionClass,
    theme,
  } = params;
  const t = theme.css!;
  const numPrefix = String(Math.max(1, sectionIndex)).padStart(2, "0");

  return {
    tag: "div",
    text: "",
    class: `${sectionClass}__ed-header`,
    style: `display: grid; grid-template-columns: minmax(260px, 1.2fr) minmax(240px, 0.8fr); gap: 24px; align-items: end; padding-bottom: 22px; margin-bottom: 32px; border-bottom: ${t.borderWidth} solid ${t.border}; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 12px; }`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: `${sectionClass}__ed-left`,
        style: "display: flex; flex-direction: column; gap: 8px; min-width: 0;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: `${numPrefix}  /  ${(eyebrow || "Overview").toUpperCase()}`,
            class: `${sectionClass}__ed-kicker`,
            style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
          makeHeadingNode(
            "h2",
            title,
            `${sectionClass}__title`,
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: ${t.lhHeading}; font-weight: 700; letter-spacing: -0.025em; color: ${t.title};`,
          ),
        ],
      },
      {
        tag: "div",
        text: "",
        class: `${sectionClass}__ed-right`,
        style:
          "display: flex; flex-direction: column; align-items: flex-start; gap: 10px; min-width: 0;",
        attributes: {},
        children: [
          ...(subtitle
            ? [
                makeParagraphNode(
                  subtitle,
                  `${sectionClass}__subtitle`,
                  `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                ),
              ]
            : []),
          ...(ctaLabel
            ? [
                {
                  tag: "a",
                  text: `${ctaLabel} →`,
                  class: `${sectionClass}__ed-link`,
                  style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: ${t.primary}; text-decoration: none; border-bottom: 1px solid currentColor; padding-bottom: 2px;`,
                  attributes: { href: ctaHref || "#contact" },
                  children: [],
                },
              ]
            : []),
        ],
      },
    ],
  };
}

function wrapInCorporateEditorialLayout(params: {
  plan: CorporateAiPlan;
  sectionIndex: number;
  contentNode: HtmlNode;
  sectionClass: string;
  layoutVariant: SectionLayoutVariant;
  theme: ThemeConfig;
  rootCssVars?: string;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
}): HtmlNode {
  const {
    plan,
    sectionIndex,
    contentNode,
    sectionClass,
    layoutVariant,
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

  const t = theme.css!;
  const rootPrefix = rootCssVars ? `${rootCssVars}\n` : "";
  const surfaceCss = getSectionSurfaceCss(surfaceTone, density, theme);
  const rootStyle = `${rootPrefix}${t.rootVarsDecl} width: 100%; ${surfaceCss} color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden; box-sizing: border-box;`;

  const isSplitOrSticky =
    layoutVariant === "split-left" ||
    layoutVariant === "split-right" ||
    layoutVariant === "sticky-sidebar";

  const wrapAttrs: Record<string, string> = {};
  if (animPreset && animPreset !== "none") {
    if (animPreset === "stagger-children") {
      contentNode.attributes = {
        ...(contentNode.attributes || {}),
        "data-anim-stagger": "75",
      };
    } else {
      wrapAttrs["data-anim"] = animPreset;
    }
  }

  let wrapChildren: HtmlNode[];
  let wrapStyle = "position: relative; z-index: 1; width: 100%;";

  if (isSplitOrSticky) {
    contentNode.style = mergeInlineStyleWithNested(
      contentNode.style,
      "min-width: 0;",
    );

    const numPrefix = String(Math.max(1, sectionIndex)).padStart(2, "0");
    const sideIntro: HtmlNode = {
      tag: "div",
      text: "",
      class: `${sectionClass}__ed-side`,
      style: `${
        layoutVariant === "sticky-sidebar"
          ? "position: sticky; top: 28px; @media (max-width: 1023px) { position: static; }"
          : ""
      } display: flex; flex-direction: column; align-items: flex-start; gap: 12px; min-width: 0;`,
      attributes: {},
      children: [
        {
          tag: "span",
          text: `${numPrefix}  /  ${(plan.eyebrow || "Overview").toUpperCase()}`,
          class: `${sectionClass}__ed-kicker`,
          style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        makeHeadingNode(
          "h2",
          plan.title,
          `${sectionClass}__title`,
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: ${t.lhHeading}; font-weight: 700; letter-spacing: -0.025em; color: ${t.title};`,
        ),
        ...(plan.subtitle
          ? [
              makeParagraphNode(
                plan.subtitle,
                `${sectionClass}__subtitle`,
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
            ]
          : []),
      ],
    };

    wrapStyle +=
      " display: grid; grid-template-columns: minmax(240px, 0.85fr) minmax(320px, 1.5fr); gap: 40px; align-items: start; @media (max-width: 1023px) { grid-template-columns: 1fr; gap: 24px; }";
    wrapChildren =
      layoutVariant === "split-right"
        ? [contentNode, sideIntro]
        : [sideIntro, contentNode];
  } else {
    const headerNode = buildCorporateEditorialHeader({
      sectionIndex,
      eyebrow: plan.eyebrow,
      title: plan.title,
      subtitle: plan.subtitle,
      ctaLabel:
        sectionClass === "corp-offices-contact"
          ? undefined
          : plan.primaryButtonLabel,
      ctaHref: plan.primaryButtonHref,
      sectionClass,
      theme,
    });

    if (layoutVariant === "floating-card") {
      wrapChildren = [
        {
          tag: "div",
          text: "",
          class: `${sectionClass}__frame`,
          style: `width: 100%; padding: 40px 36px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-sizing: border-box; @media (max-width: 767px) { padding: 24px 18px; }`,
          attributes: {},
          children: [headerNode, contentNode],
        },
      ];
    } else {
      wrapChildren = [headerNode, contentNode];
    }
  }

  const container = cloneNodes(containerJson)[0];
  container.class = "container";
  container.children = [
    {
      tag: "div",
      text: "",
      class: `${sectionClass}__wrap`,
      style: wrapStyle,
      attributes: wrapAttrs,
      children: wrapChildren,
    },
  ];

  const sectionChildren: HtmlNode[] = [];
  if (hasBgImage) {
    sectionChildren.push(
      makeSectionBackgroundNode({
        sectionClass,
        theme,
        bgImageSrc: DEMO_POSTERS[2],
        overlayOpacity: bgOverlayOpacity,
        parallaxSpeed,
      }),
    );
  }
  sectionChildren.push(container);

  return {
    tag: "section",
    text: "",
    class: `${sectionClass} ${t.themeClass}`.trim(),
    style: rootStyle,
    attributes: anchorId ? { id: anchorId } : {},
    children: sectionChildren,
  };
}

export function buildCorporateSectionFromTemplates(
  params: CorporateSectionBuildParams & { theme: ThemeConfig },
): HtmlNode[] {
  const {
    plan,
    sectionType,
    layoutVariant,
    displayMode = "default",
    sectionIndex = 1,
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

  const prefix = `corp-${sectionType}`;
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, prefix);
  const scopeUid = makeShortUid();

  if (sectionType === "corp-hero") {
    const heroNodes = buildCorpHeroSection({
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
      countUpStats,
    });
    return applySectionScopeModifiers(heroNodes, scopeUid);
  }

  const effectiveLayout: SectionLayoutVariant =
    sectionType === "offices-contact" ? "centered" : layoutVariant;
  const sectionClass = `corp-${sectionType}`;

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

  let built: CorporateBuiltContent;
  switch (sectionType) {
    case "about-mission":
      built = buildAboutMissionContent(
        plan,
        effectiveLayout,
        displayMode,
        dualTheme,
      );
      break;
    case "portfolio-showcase":
      built = buildPortfolioShowcaseContent(
        plan,
        effectiveLayout,
        displayMode,
        density,
        dualTheme,
      );
      break;
    case "client-impact":
      built = buildClientImpactContent(plan, displayMode, dualTheme);
      break;
    case "practice-areas":
      built = buildPracticeAreasContent(
        plan,
        effectiveLayout,
        displayMode,
        dualTheme,
      );
      break;
    case "leadership":
      built = buildLeadershipContent(plan, displayMode, dualTheme);
      break;
    case "awards-press":
      built = buildAwardsPressContent(plan, displayMode, dualTheme);
      break;
    case "careers-culture":
      built = buildCareersCultureContent(plan, displayMode, dualTheme);
      break;
    case "offices-contact":
    default:
      built = buildOfficesContactContent(plan, displayMode, dualTheme);
      break;
  }

  pushUniqueScripts(built.scripts);

  let sectionNode: HtmlNode;
  if (built.isStandaloneSection) {
    const surfaceCss = getSectionSurfaceCss(surfaceTone, density, dualTheme);
    const innerContainer = findNodeByClass(
      built.node.children || [],
      "container",
    );
    if (innerContainer) {
      innerContainer.style = mergeInlineStyleWithNested(
        innerContainer.style,
        "position: relative; z-index: 1;",
      );
    }

    const children = hasBgImage
      ? [
          makeSectionBackgroundNode({
            sectionClass,
            theme: dualTheme,
            bgImageSrc: DEMO_POSTERS[1],
            overlayOpacity: bgOverlayOpacity,
            parallaxSpeed,
          }),
          ...(Array.isArray(built.node.children) ? built.node.children : []),
        ]
      : built.node.children;

    sectionNode = {
      ...built.node,
      attributes: {
        ...(built.node.attributes || {}),
        ...(anchorId ? { id: anchorId } : {}),
      },
      style: mergeInlineStyleWithNested(
        built.node.style,
        `${surfaceCss} position: relative; overflow: hidden;`,
      ),
      children,
    };
  } else {
    sectionNode = wrapInCorporateEditorialLayout({
      plan,
      sectionIndex,
      contentNode: built.node,
      sectionClass,
      layoutVariant: effectiveLayout,
      theme: dualTheme,
      rootCssVars,
      anchorId: anchorId || sectionType,
      surfaceTone,
      density,
      animPreset,
      parallaxSpeed,
      hasBgImage,
      bgOverlayOpacity,
    });
  }

  return applySectionScopeModifiers([sectionNode, ...scripts], scopeUid);
}