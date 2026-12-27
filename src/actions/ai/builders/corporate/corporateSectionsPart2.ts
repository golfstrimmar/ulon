import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import {
  applySectionScopeModifiers,
  buildDualLayerThemeProxy,
  makeShortUid,
  type ThemeConfig,
} from "../../themeTokens";
import type { VisualDensity } from "../../../generatePageArchitectureAction";
import {
  DEMO_AVATARS,
  DEMO_POSTERS,
  buildIntroNodes,
  cloneNodes,
  findAllNodesByClass,
  findNodeByClass,
  findNodeByTag,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeCardNode,
  makeHeadingNode,
  makeModalTriggerBlock,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  shouldUseActionModal,
  wrapInSectionLayout,
  type SectionAiPlan,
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

import imgJson from "../../../../../public/json/img.json";
import socJson from "../../../../../public/json/soc.json";
import contactFormJson from "../../../../../public/json/forms/contact-form.json";

function buildLeadershipContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const portraitPool = [...DEMO_AVATARS, ...DEMO_POSTERS];
  const isRows = displayMode === "partner-rows";

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-leadership__grid",
      style: isRows
        ? "display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; width: 100%;",
      attributes: {},
      children: items.map((person, idx) => {
        const card = makeCardNode(
          "corp-leadership__card",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: ${
            isRows ? "row" : "column"
          }; ${isRows ? "align-items: center;" : ""} gap: 14px; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
        );

        const imgNode = cloneNodes(imgJson)[0];
        imgNode.class = "corp-leadership__avatar";
        imgNode.attributes = {
          src: portraitPool[idx % portraitPool.length],
          alt: person.author || person.title,
        };
        imgNode.style = isRows
          ? `width: 78px; height: 78px; border-radius: 50%; object-fit: cover; object-position: top center; border: ${t.borderWidth} solid ${t.border}; flex-shrink: 0;`
          : `width: 100%; height: 220px; border-radius: calc(${t.radius} * 0.72); object-fit: cover; object-position: top center; display: block;`;

        const socNode = cloneNodes(socJson)[0];
        socNode.class = "corp-leadership__soc soc";
        socNode.style =
          "display: flex; align-items: center; gap: 8px; list-style: none; margin: auto 0 0; padding: 4px 0 0;";
        socNode.children = (socNode.children || []).slice(0, 3);
        for (const li of socNode.children) {
          li.class = "corp-leadership__soc-item soc-item";
          for (const a of li.children || []) {
            a.class = "corp-leadership__soc-link soc-link";
            a.style = `display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.text}; text-decoration: none; transition: background 0.2s ease, color 0.2s ease; &:hover { background: ${t.primary}; color: ${t.onPrimary}; }`;
            const iconWrap = findNodeByClass(
              a.children || [],
              "svg-node-wrapper",
            );
            if (iconWrap) {
              iconWrap.style =
                "display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; svg { width: 100%; height: 100%; display: block; }";
            }
          }
        }

        const metaBlock: HtmlNode = {
          tag: "div",
          text: "",
          class: "corp-leadership__body",
          style: "display: flex; flex-direction: column; gap: 6px; flex: 1;",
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
                .join(" · "),
              class: "corp-leadership__role",
              style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
            makeParagraphNode(
              person.description,
              "corp-leadership__bio",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            socNode,
          ],
        };

        card.children = [imgNode, metaBlock];
        return card;
      }),
    },
    scripts: [],
  };
}

function buildAwardsPressContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const isPress = displayMode === "press-quotes";

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-awards__grid",
      style: isPress
        ? "display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px; width: 100%;"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 18px; width: 100%;",
      attributes: {},
      children: items.map((item) => {
        const card = makeCardNode(
          "corp-awards__card",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; ${
            isPress ? `border-left: 3px solid ${t.primary};` : ""
          } border-radius: ${t.radius}; padding: 22px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 10px;`,
        );

        card.children = [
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
                style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              ...(item.year || item.badge
                ? [
                    {
                      tag: "span",
                      text: item.year || item.badge || "",
                      class: "corp-awards__year",
                      style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
                      attributes: {},
                      children: [],
                    },
                  ]
                : []),
            ],
          },
          makeHeadingNode(
            "h3",
            isPress ? `“${item.title}”` : item.title,
            "corp-awards__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            item.description,
            "corp-awards__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
        ];
        return card;
      }),
    },
    scripts: [],
  };
}

function buildCareersCultureContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode,
  theme: ThemeConfig,
): CorporateBuiltContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const scripts: HtmlNode[] = [];
  const isCulture = displayMode === "culture-cards";

  if (isCulture) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "corp-careers__culture-grid",
        style:
          "display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; width: 100%;",
        attributes: {},
        children: items.map((item, idx) => {
          const card = makeCardNode(
            "corp-careers__culture-card",
            `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 22px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 10px;`,
          );
          card.children = [
            {
              tag: "span",
              text: item.badge || item.tag || `0${idx + 1}`,
              class: "corp-careers__badge",
              style: `align-self: flex-start; padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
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
          ];
          return card;
        }),
      },
      scripts: [],
    };
  }

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-careers__roles",
      style: "display: flex; flex-direction: column; gap: 12px; width: 100%;",
      attributes: {},
      children: items.map((role) => {
        const row = makeCardNode(
          "corp-careers__role-row",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px 24px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
        );

        const applyLabel = role.ctaLabel || "Apply Now";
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

        const tags = [
          role.department,
          role.location,
          role.employmentType,
        ].filter(Boolean) as string[];

        row.children = [
          {
            tag: "div",
            text: "",
            class: "corp-careers__role-info",
            style:
              "display: flex; flex-direction: column; gap: 6px; flex: 1 1 280px;",
            attributes: {},
            children: [
              makeHeadingNode(
                "h3",
                role.title,
                "corp-careers__role-title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
              ),
              makeParagraphNode(
                role.description,
                "corp-careers__role-desc",
                `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
              ),
              ...(tags.length > 0
                ? [
                    {
                      tag: "div",
                      text: "",
                      class: "corp-careers__role-tags",
                      style:
                        "display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px;",
                      attributes: {},
                      children: tags.map((tg) => ({
                        tag: "span",
                        text: tg,
                        class: "corp-careers__role-tag",
                        style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; color: ${t.primary};`,
                        attributes: {},
                        children: [],
                      })),
                    },
                  ]
                : []),
            ],
          },
          actionNode,
        ];
        return row;
      }),
    },
    scripts,
  };
}

function buildOfficesContactContent(
  plan: CorporateAiPlan,
  displayMode: CorporateDisplayMode,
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
  formNode.style = `${contactVars} display: flex; flex-direction: column; gap: 16px; width: 100%; min-width: 0; margin: 0; text-align: left; background: ${t.surface}; padding: 28px; border-radius: ${t.radius}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; ${t.backdropCss} box-sizing: border-box;`;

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
  }

  const offices = plan.items.slice(0, 4);
  const isRfp = displayMode === "rfp-split";

  const leftCards: HtmlNode[] = isRfp
    ? [
        (() => {
          const rfpCard = makeCardNode(
            "corp-contact__rfp",
            `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 26px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 12px;`,
          );
          rfpCard.children = [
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
            ...(plan.contactEmail
              ? [
                  makeParagraphNode(
                    `✉ ${plan.contactEmail}`,
                    "corp-contact__email",
                    `margin: 0; font-family: ${t.fontMono}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.primary};`,
                  ),
                ]
              : []),
            ...(plan.contactPhone
              ? [
                  makeParagraphNode(
                    `☎ ${plan.contactPhone}`,
                    "corp-contact__phone",
                    `margin: 0; font-family: ${t.fontMono}; font-size: ${t.sizeSm}; color: ${t.title};`,
                  ),
                ]
              : []),
          ];
          return rfpCard;
        })(),
      ]
    : offices.map((office) => {
        const card = makeCardNode(
          "corp-contact__office",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; box-shadow: ${t.shadow}; ${t.backdropCss} display: flex; flex-direction: column; gap: 6px;`,
        );
        card.children = [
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
                      style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700;`,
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
        ];
        return card;
      });

  return {
    node: {
      tag: "div",
      text: "",
      class: "corp-contact__grid",
      style:
        "display: grid; grid-template-columns: minmax(260px, 0.9fr) minmax(320px, 1.1fr); gap: 28px; width: 100%; align-items: start; @media (max-width: 1023px) { grid-template-columns: 1fr; }",
      attributes: {},
      children: [
        {
          tag: "div",
          text: "",
          class: "corp-contact__offices",
          style: "display: flex; flex-direction: column; gap: 14px;",
          attributes: {},
          children: leftCards,
        },
        formNode,
      ],
    },
    scripts,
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

  const alignLeft =
    effectiveLayout === "split-left" ||
    effectiveLayout === "split-right" ||
    effectiveLayout === "sticky-sidebar";

  const sectionClass = `corp-${sectionType}`;
  const introPlan: SectionAiPlan = {
    summary: plan.summary,
    eyebrow: plan.eyebrow,
    title: plan.title,
    subtitle: plan.subtitle,
    primaryButtonLabel: plan.primaryButtonLabel,
    primaryButtonHref: plan.primaryButtonHref,
    secondaryButtonLabel: plan.secondaryButtonLabel,
    secondaryButtonHref: plan.secondaryButtonHref,
    items: [],
  };

  const introNodes = buildIntroNodes(
    introPlan,
    sectionClass,
    dualTheme,
    alignLeft,
    density as VisualDensity,
  );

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

  if (alignLeft && plan.primaryButtonLabel) {
    const href = plan.primaryButtonHref || "#contact";
    if (shouldUseActionModal(plan.primaryButtonLabel, href)) {
      const modalRes = makeModalTriggerBlock({
        label: plan.primaryButtonLabel,
        modalTitle: plan.title,
        modalText: plan.subtitle,
        submitLabel: plan.primaryButtonLabel,
        className: `${sectionClass}__intro-cta`,
        variant: "primary",
        theme: dualTheme,
      });
      introNodes.push(modalRes.node);
      pushUniqueScripts(modalRes.scripts);
    } else {
      introNodes.push(
        makeButtonLinkNode(
          plan.primaryButtonLabel,
          href,
          `${sectionClass}__intro-cta`,
          "primary",
          dualTheme,
        ),
      );
    }
  }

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
    sectionNode = wrapInSectionLayout({
      introNodes,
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
      bgImageSrc: DEMO_POSTERS[2],
      bgOverlayOpacity,
    });
  }

  return applySectionScopeModifiers([sectionNode, ...scripts], scopeUid);
}
