import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type { ThemeConfig } from "../../themeTokens";
import type { BuiltSectionContent } from "./landingBuilders";
import {
  DEMO_AVATARS,
  DEMO_LOGOS,
  DEMO_POSTERS,
  cloneNodes,
  findAllNodesByClass,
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
import { asNodeChildren } from "../../nodeHelpers";
import type { VisualDensity } from "../../../generatePageArchitectureAction";

import formJson from "../../../../../public/json/forms/form.json";
import inputFieldJson from "../../../../../public/json/inputs/input-field.json";
import buttonJson from "../../../../../public/json/button.json";
import calculatorJson from "../../../../../public/json/features/calculator.json";
import estimatorJson from "../../../../../public/json/features/estimator.json";
import adscalcJson from "../../../../../public/json/features/adscalc.json";

const LOGO_SVG_POOL: string[][] = [
  ["M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z", "M12 12l8-4.5M12 12v9M12 12 4 7.5"],
  ["M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07"],
  ["M4 17V7l8-4 8 4v10l-8 4-8-4Z", "M8 12h8"],
  ["M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0Z", "M12 7v5l3 3"],
  ["M4 6h16M4 12h10M4 18h14"],
  ["M6 4h12v16H6z", "M10 9h4M10 14h4"],
];

export function buildLogosContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 8);
  const isMarquee = displayMode === "logos-marquee";

  const makeLogoTile = (
    item: SectionAiPlan["items"][number],
    idx: number,
  ): HtmlNode => ({
    tag: "div",
    text: "",
    class: "ai-logos__item",
    style: isMarquee
      ? `display: inline-flex; align-items: center; gap: 12px; padding: 12px 20px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; color: ${t.title}; box-shadow: ${t.shadow}; transition: transform 0.2s ease, border-color 0.2s ease; flex-shrink: 0; box-sizing: border-box; &:hover { transform: translateY(-2px); border-color: ${t.primary}; }`
      : `display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; color: ${t.title}; box-shadow: ${t.shadow}; transition: transform 0.2s ease, border-color 0.2s ease; box-sizing: border-box; min-width: 0; &:hover { transform: translateY(-2px); border-color: ${t.primary}; }`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ai-logos__icon-wrap",
        style: `width: ${isMarquee ? "38px" : "46px"}; height: ${isMarquee ? "38px" : "46px"}; padding: ${isMarquee ? "6px" : "8px"}; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; box-sizing: border-box;`,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "ai-logos__icon",
            style:
              "width: 100%; height: 100%; object-fit: contain; display: block;",
            attributes: {
              src: DEMO_LOGOS[idx % DEMO_LOGOS.length],
              alt: item.title,
            },
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ai-logos__meta",
        style: isMarquee
          ? "display: inline-flex; align-items: center; gap: 8px; min-width: 0;"
          : "display: flex; flex-direction: column; gap: 2px; min-width: 0;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: item.title,
            class: "ai-logos__name",
            style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; line-height: 1.25; color: ${t.title}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`,
            attributes: {},
            children: [],
          },
          ...(item.tag
            ? [
                {
                  tag: "span",
                  text: item.tag,
                  class: "ai-logos__tag",
                  style: isMarquee
                    ? `padding: 2px 7px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700; color: ${t.primary}; white-space: nowrap;`
                    : `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text}; opacity: 0.78; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
        ],
      },
    ],
  });

  if (isMarquee) {
    const tiles = items.map((item, idx) => makeLogoTile(item, idx));
    const trackStyle =
      "display: flex; align-items: center; gap: 16px; width: max-content; padding-top: 5px; padding-bottom: 5px; animation: aiLogosMarquee 26s linear infinite; &:hover { animation-play-state: paused; } @keyframes aiLogosMarquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }";

    return {
      node: {
        tag: "div",
        text: "",
        class: "ai-logos__marquee",
        style:
          "width: 100%; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent); -webkit-mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ai-logos__track",
            style: trackStyle,
            attributes: {},
            children: [...tiles, ...cloneNodes(tiles)],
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
      class: "ai-logos__grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(215px, 100%), 1fr)); gap: 16px; width: 100%; align-items: stretch;",
      attributes: {},
      children: items.map((item, idx) => makeLogoTile(item, idx)),
    },
    scripts: [],
  };
}

function hydrateStandaloneHeader(
  root: HtmlNode,
  prefix: string,
  plan: SectionAiPlan,
): void {
  const badge = findNodeByClass(root.children, `${prefix}__badge`);
  const title = findNodeByClass(root.children, `${prefix}__title`);
  const subtitle = findNodeByClass(root.children, `${prefix}__subtitle`);
  if (badge && plan.eyebrow) badge.text = plan.eyebrow;
  if (title && plan.title) title.text = plan.title;
  if (subtitle && plan.subtitle) subtitle.text = plan.subtitle;
}

function hydrateCalculatorBullets(
  bulletsList: HtmlNode | null,
  bullets: string[] | undefined,
  bulletClass: string,
  t: NonNullable<ThemeConfig["css"]>,
): void {
  if (!bulletsList || !bullets?.length) return;
  bulletsList.children = bullets.slice(0, 3).map((b) => ({
    tag: "li",
    text: `✓ ${b}`,
    class: bulletClass,
    style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.title}; font-weight: 500;`,
    attributes: {},
    children: [],
  }));
}

function hydrateCalculatorCta(
  ctaNode: HtmlNode | null,
  label: string | undefined,
  href: string | undefined,
): void {
  if (!ctaNode) return;
  if (label) ctaNode.text = label;
  ctaNode.attributes = {
    ...(ctaNode.attributes || {}),
    href: href || "#contact",
  };
}

function scopeCalculatorInstance(params: {
  grid: HtmlNode | null | undefined;
  gridSelectorClass: string;
  fields: HtmlNode[];
  scripts: HtmlNode[];
  uidPrefix: string;
}): HtmlNode[] {
  const { grid, gridSelectorClass, fields, scripts, uidPrefix } = params;
  if (!grid) return scripts;

  const calcUid = makeUid(uidPrefix).replace(/[^a-zA-Z0-9_-]/g, "");
  const scopeClass = `${gridSelectorClass}--${calcUid}`;
  grid.class = `${grid.class || gridSelectorClass} ${scopeClass}`.trim();
  grid.attributes = {
    ...(grid.attributes || {}),
    "data-calc-uid": calcUid,
  };

  fields.forEach((field, idx) => {
    const labelEl = findNodeByTag(field.children, "label");
    const rangeEl = findNodeByTag(field.children, "input");
    if (rangeEl) {
      const rangeId = `range-${calcUid}-${idx}`;
      rangeEl.attributes = {
        ...(rangeEl.attributes || {}),
        id: rangeId,
      };
      if (labelEl) {
        labelEl.attributes = {
          ...(labelEl.attributes || {}),
          for: rangeId,
        };
      }
    }
  });

  const componentTag = `${uidPrefix}-${calcUid}`;
  return scripts.map((scr) => {
    let code = scr.text || "";
    code = code
      .replace(
        /\/\*\s*@component:\s*[^\s*]+\s*\*\//g,
        `/* @component: ${componentTag} */`,
      )
      .replace(/\/\*\s*@end:\s*[^\s*]+\s*\*\//g, `/* @end: ${componentTag} */`)
      .replace(
        `document.querySelectorAll('.${gridSelectorClass}')`,
        `document.querySelectorAll('.${scopeClass}, [data-calc-uid="${calcUid}"]')`,
      )
      .replace(
        /grid\.dataset\.(calcBound|adsBound|estBound)\s*!==\s*'true'/g,
        `grid.dataset.$1 !== '${calcUid}'`,
      )
      .replace(
        /grid\.dataset\.(calcBound|adsBound|estBound)\s*=\s*'true'/g,
        `grid.dataset.$1 = '${calcUid}'`,
      );

    return {
      ...scr,
      text: code,
    };
  });
}

function normalizeRangeParams(
  item: SectionAiPlan["items"][number],
  rangeEl: HtmlNode,
  fallbackPrice: number,
) {
  const tplMin = Number(rangeEl.attributes?.min ?? 0);
  const tplMax = Number(rangeEl.attributes?.max ?? 100);
  const tplStep = Number(rangeEl.attributes?.step ?? 1);
  const tplVal = Number(rangeEl.attributes?.value ?? tplMin);

  const min =
    typeof item.minVal === "number" && Number.isFinite(item.minVal)
      ? item.minVal
      : Number.isFinite(tplMin)
        ? tplMin
        : 0;

  const rawMax =
    typeof item.maxVal === "number" && Number.isFinite(item.maxVal)
      ? item.maxVal
      : Number.isFinite(tplMax)
        ? tplMax
        : min + 100;
  const max = rawMax > min ? rawMax : min + Math.max(100, Math.abs(min) * 9);

  const span = max - min;
  const rawStep =
    typeof item.stepVal === "number" && Number.isFinite(item.stepVal)
      ? item.stepVal
      : Number.isFinite(tplStep)
        ? tplStep
        : 1;
  const step =
    rawStep > 0 && rawStep <= span
      ? rawStep
      : span >= 20
        ? Math.max(1, Math.round(span / 20))
        : Number((span / 20).toFixed(2)) || 0.1;

  const rawDef =
    typeof item.defaultVal === "number" && Number.isFinite(item.defaultVal)
      ? item.defaultVal
      : tplVal > min && tplVal <= max
        ? tplVal
        : Math.round((min + max) / 4);
  const def = Math.min(max, Math.max(min, rawDef));

  const price =
    typeof item.multiplier === "number" &&
    Number.isFinite(item.multiplier) &&
    item.multiplier > 0
      ? item.multiplier
      : fallbackPrice;

  return { min, max, step, def, price };
}

export function buildCalculatorContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const currency = plan.calculatorCurrency || "$";

  if (displayMode === "calculator-estimator") {
    const rawNodes = cloneNodes(estimatorJson);
    const root = normalizeLegacyTemplateVars(rawNodes[0], theme);
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = `${root.class || "ai-estimator"} ${t.themeClass}`.trim();
    hydrateStandaloneHeader(root, "ai-estimator", plan);

    const grid = findNodeByClass(root.children, "ai-est__grid");
    const fields = grid
      ? findAllNodesByClass(grid.children, "ai-est__field")
      : [];
    if (grid) {
      grid.attributes = {
        ...(grid.attributes || {}),
        "data-currency": currency,
      };

      fields.forEach((field, idx) => {
        const item = plan.items[idx];
        if (!item) return;
        const labelEl = findNodeByClass(field.children, "ai-est__label");
        const rangeEl = findNodeByClass(field.children, "ai-est__range");
        if (labelEl) labelEl.text = item.title;
        if (rangeEl) {
          const tplPrice = Number(rangeEl.attributes?.["data-price"] ?? 150);
          const { min, max, step, def, price } = normalizeRangeParams(
            item,
            rangeEl,
            Number.isFinite(tplPrice) && tplPrice > 0 ? tplPrice : 150,
          );
          const unit = item.unit ?? rangeEl.attributes?.["data-unit"] ?? "";
          rangeEl.attributes = {
            ...(rangeEl.attributes || {}),
            min: String(min),
            max: String(max),
            step: String(step),
            value: String(def),
            "data-price": String(price),
            "data-unit": unit,
          };
          const valEl = findNodeByClass(field.children, "ai-est__val");
          if (valEl) valEl.text = `${def}${unit ? ` ${unit}` : ""}`;
        }
      });

      const summaryLabel = findNodeByClass(
        grid.children,
        "ai-est__summary-label",
      );
      if (summaryLabel && plan.calculatorResultLabel) {
        summaryLabel.text = plan.calculatorResultLabel;
      }

      hydrateCalculatorBullets(
        findNodeByClass(grid.children, "ai-est__bullets"),
        plan.proofBullets,
        "ai-est__bullet",
        t,
      );
      hydrateCalculatorCta(
        findNodeByClass(grid.children, "ai-est__cta"),
        plan.primaryButtonLabel,
        plan.primaryButtonHref,
      );
    }

    return {
      node: root,
      scripts: scopeCalculatorInstance({
        grid,
        gridSelectorClass: "ai-est__grid",
        fields,
        scripts,
        uidPrefix: "ai-estimator",
      }),
      isStandaloneSection: true,
    };
  }

  if (displayMode === "calculator-ads") {
    const rawNodes = cloneNodes(adscalcJson);
    const root = normalizeLegacyTemplateVars(rawNodes[0], theme);
    const scripts = rawNodes.filter((n) => n.tag === "script");

    root.class = `${root.class || "ai-adscalc"} ${t.themeClass}`.trim();
    hydrateStandaloneHeader(root, "ai-adscalc", plan);

    const grid = findNodeByClass(root.children, "ai-ads__grid");
    const fields = grid
      ? findAllNodesByClass(grid.children, "ai-ads__field")
      : [];
    if (grid) {
      grid.attributes = {
        ...(grid.attributes || {}),
        "data-currency": currency,
      };

      fields.forEach((field, idx) => {
        const item = plan.items[idx];
        if (!item) return;
        const labelEl = findNodeByClass(field.children, "ai-ads__label");
        const rangeEl = findNodeByClass(field.children, "ai-ads__range");
        if (labelEl) labelEl.text = item.title;
        if (rangeEl) {
          const { min, max, step, def } = normalizeRangeParams(
            item,
            rangeEl,
            1,
          );
          const unit =
            item.unit ??
            (rangeEl.attributes?.["data-unit"] === "$"
              ? currency
              : (rangeEl.attributes?.["data-unit"] ?? ""));
          rangeEl.attributes = {
            ...(rangeEl.attributes || {}),
            min: String(min),
            max: String(max),
            step: String(step),
            value: String(def),
            "data-unit": unit,
          };
          const valEl = findNodeByClass(field.children, "ai-ads__val");
          if (valEl) valEl.text = `${def}${unit ? ` ${unit}` : ""}`;
        }
      });

      const summaryLabel = findNodeByClass(
        grid.children,
        "ai-ads__summary-label",
      );
      if (summaryLabel && plan.calculatorResultLabel) {
        summaryLabel.text = plan.calculatorResultLabel;
      }

      hydrateCalculatorCta(
        findNodeByClass(grid.children, "ai-ads__cta"),
        plan.primaryButtonLabel,
        plan.primaryButtonHref,
      );
    }

    return {
      node: root,
      scripts: scopeCalculatorInstance({
        grid,
        gridSelectorClass: "ai-ads__grid",
        fields,
        scripts,
        uidPrefix: "ai-adscalc",
      }),
      isStandaloneSection: true,
    };
  }

  const rawNodes = cloneNodes(calculatorJson);
  const root = normalizeLegacyTemplateVars(rawNodes[0], theme);
  const scripts = rawNodes.filter((n) => n.tag === "script");

  root.class = `${root.class || "ai-calculator"} ${t.themeClass}`.trim();
  hydrateStandaloneHeader(root, "ai-calculator", plan);

  const grid = findNodeByClass(root.children, "ai-calc__grid");
  let fields: HtmlNode[] = [];
  if (grid) {
    const sliders = plan.items.slice(0, 3);

    grid.attributes = {
      ...(grid.attributes || {}),
      "data-formula": "net",
      "data-base-cost": "0",
      "data-currency": currency,
    };

    const controlsCol = findNodeByClass(grid.children, "ai-calc__controls");
    fields = findAllNodesByClass(controlsCol?.children ?? [], "ai-calc__field");

    fields.slice(0, 3).forEach((field, idx) => {
      const item = sliders[idx];
      if (!item) return;

      const labelEl = findNodeByClass(field.children, "ai-calc__label");
      const valEl = findNodeByClass(field.children, "ai-calc__val");
      const rangeEl = findNodeByClass(field.children, "ai-calc__range");
      const hintEl = findNodeByClass(field.children, "ai-calc__hint");

      if (labelEl) labelEl.text = item.title;
      if (rangeEl) {
        const isDropoff =
          idx === 2 || rangeEl.attributes?.["data-role"] === "dropoff";
        const normalizedItem = isDropoff
          ? {
              ...item,
              minVal: Math.max(0, Math.min(90, item.minVal ?? 0)),
              maxVal: Math.max(10, Math.min(100, item.maxVal ?? 100)),
              stepVal:
                item.stepVal && item.stepVal > 0 && item.stepVal <= 25
                  ? item.stepVal
                  : 1,
              defaultVal: Math.max(0, Math.min(95, item.defaultVal ?? 25)),
              unit: "%",
            }
          : item;
        const { min, max, step, def } = normalizeRangeParams(
          normalizedItem,
          rangeEl,
          1,
        );
        const unit = isDropoff
          ? "%"
          : (normalizedItem.unit ?? rangeEl.attributes?.["data-unit"] ?? "");

        rangeEl.attributes = {
          ...(rangeEl.attributes || {}),
          min: String(min),
          max: String(max),
          step: String(step),
          value: String(def),
          "data-role": idx === 0 ? "users" : idx === 1 ? "aov" : "dropoff",
          "data-unit": unit,
        };
        if (valEl) {
          valEl.text = `${def}${unit ? ` ${unit}` : ""}`;
        }
      }
      if (hintEl && item.description) {
        hintEl.text = item.description;
      }
    });

    const summaryLabel = findNodeByClass(
      grid.children,
      "ai-calc__summary-label",
    );
    if (summaryLabel && plan.calculatorResultLabel) {
      summaryLabel.text = plan.calculatorResultLabel;
    }

    hydrateCalculatorBullets(
      findNodeByClass(grid.children, "ai-calc__bullets"),
      plan.proofBullets,
      "ai-calc__bullet",
      t,
    );
    hydrateCalculatorCta(
      findNodeByClass(grid.children, "ai-calc__cta"),
      plan.primaryButtonLabel,
      plan.primaryButtonHref,
    );
  }

  return {
    node: root,
    scripts: scopeCalculatorInstance({
      grid,
      gridSelectorClass: "ai-calc__grid",
      fields,
      scripts,
      uidPrefix: "ai-calculator",
    }),
    isStandaloneSection: true,
  };
}

export function buildIntegrationsContent(
  plan: SectionAiPlan,
  layoutVariant: SectionLayoutVariant,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const isBento = layoutVariant === "bento";
  const items = plan.items.slice(0, 8);
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-2px); border-color: ${t.primary}; }`;

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-integrations__grid",
    style: isBento
      ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; width: 100%; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
      : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr)); gap: 16px; width: 100%;",
    attributes: {},
    children: items.map((item, idx) => {
      const card = makeCardNode(
        "ai-integrations__card",
        `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; box-shadow: ${t.shadow}; ${t.backdropCss} ${hoverCss}`,
      );
      card.children = [
        {
          tag: "div",
          text: "",
          class: "ai-integrations__head",
          style:
            "display: flex; align-items: center; justify-content: space-between; gap: 10px;",
          attributes: {},
          children: [
            {
              tag: "div",
              text: "",
              class: "ai-integrations__icon-box",
              style: `display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; flex-shrink: 0;`,
              attributes: {},
              children: [
                {
                  tag: "img",
                  text: "",
                  class: "ai-integrations__icon",
                  style:
                    "width: 24px; height: 24px; object-fit: contain; display: block;",
                  attributes: {
                    src: DEMO_LOGOS[idx % DEMO_LOGOS.length],
                    alt: item.title,
                  },
                  children: [],
                },
              ],
            },
            {
              tag: "span",
              text: item.status || item.tag || "Native",
              class: "ai-integrations__status",
              style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
              attributes: {},
              children: [],
            },
          ],
        },
        makeHeadingNode(
          "h3",
          item.title,
          "ai-integrations__title",
          `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
        ),
        makeParagraphNode(
          item.description,
          "ai-integrations__desc",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
      ];
      return card;
    }),
  };

  return { node: grid, scripts: [] };
}

export function buildLeadMagnetContent(
  plan: SectionAiPlan,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const scripts: HtmlNode[] = [];

  const formNode = cloneNodes(formJson)[0];
  formNode.class = "ai-lead__form form";
  formNode.attributes = { action: "#", method: "post" };
  formNode.style =
    "display: flex; flex-direction: column; gap: 12px; width: 100%;";

  const fieldNodes = cloneNodes(inputFieldJson);
  const fieldset = normalizeLegacyTemplateVars(
    fieldNodes.find((n) => n.tag !== "script")!,
    theme,
  );
  scripts.push(...fieldNodes.filter((n) => n.tag === "script"));

  const inputId = makeUid("lead-email");
  const placeholderText = plan.formEmailLabel || "Work email";

  fieldset.class = "ai-lead__field field-t js-container-input";
  fieldset.style = `position: relative; width: 100%; display: block; padding: 0 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; height: 46px; background: ${t.bg}; box-sizing: border-box; &:hover, &:has(input:focus) { border-color: ${t.primary}; } &:has(input:focus) > label, &:has(input:not(:placeholder-shown)) > label { top: 0; left: 10px; padding: 0 6px; font-size: 11px; color: ${t.primary}; transform: translateY(-50%); background: ${t.surface}; }`;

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
    text:
      plan.formSubmitLabel || plan.primaryButtonLabel || "Download Free Guide",
    class: "ai-lead__submit btn",
    style: `--btn-bg: ${t.primary}; --btn-hover: ${t.primaryHover}; --btn-color: ${t.onPrimary}; --btn-radius: ${t.radiusBtn}; display: inline-flex; align-items: center; justify-content: center; width: 100%; height: 46px; padding: 0 22px; border-radius: var(--btn-radius); border: none; background: var(--btn-bg); color: var(--btn-color); font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; cursor: pointer; box-shadow: ${t.shadow}; transition: background 0.2s ease; &:hover { background: var(--btn-hover); }`,
    attributes: { type: "submit" },
    children: [],
  };

  formNode.children = [fieldset, submitBtn];

  const previewCard = makeCardNode(
    "ai-lead__guide-card",
    `background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; border-radius: calc(${t.radius} * 0.85); padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; gap: 14px;`,
  );
  previewCard.children = [
    {
      tag: "span",
      text: plan.leadMagnetFileLabel || "PDF Playbook · 28 pages",
      class: "ai-lead__file-badge",
      style: `align-self: flex-start; padding: 4px 10px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
      attributes: {},
      children: [],
    },
    makeHeadingNode(
      "h3",
      plan.items[0]?.title || plan.title,
      "ai-lead__guide-title",
      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
    ),
    ...(plan.proofBullets?.length
      ? [
          {
            tag: "ul",
            text: "",
            class: "ai-lead__bullets",
            style:
              "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px;",
            attributes: {},
            children: plan.proofBullets.slice(0, 3).map((b) => ({
              tag: "li",
              text: `✓ ${b}`,
              class: "ai-lead__bullet",
              style: `font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
              attributes: {},
              children: [],
            })),
          },
        ]
      : []),
  ];

  const mainCard = makeCardNode(
    "ai-lead__card",
    `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 32px; box-sizing: border-box; display: grid; grid-template-columns: minmax(240px, 1fr) minmax(260px, 1fr); gap: 28px; align-items: center; box-shadow: ${t.shadow}; ${t.backdropCss} @media (max-width: 1023px) { grid-template-columns: 1fr; padding: 24px; }`,
  );
  mainCard.children = [
    previewCard,
    {
      tag: "div",
      text: "",
      class: "ai-lead__form-wrap",
      style: "display: flex; flex-direction: column; gap: 14px;",
      attributes: {},
      children: [
        makeParagraphNode(
          plan.items[0]?.description || plan.subtitle,
          "ai-lead__form-note",
          `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
        formNode,
      ],
    },
  ];

  return { node: mainCard, scripts };
}

export function buildRoadmapContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const isHorizontal = displayMode === "timeline-horizontal";

  if (isHorizontal) {
    return {
      node: {
        tag: "div",
        text: "",
        class: "ai-roadmap__row",
        style:
          "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr)); gap: 18px; width: 100%;",
        attributes: {},
        children: items.map((item, idx) => {
          const card = makeCardNode(
            "ai-roadmap__card",
            `background: ${t.surface}; border: ${t.borderWidth} solid ${idx === 0 ? t.primary : t.border}; border-radius: ${t.radius}; padding: 22px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
          );
          card.children = [
            {
              tag: "div",
              text: "",
              class: "ai-roadmap__head",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: item.date || item.badge || `Q${idx + 1}`,
                  class: "ai-roadmap__date",
                  style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary};`,
                  attributes: {},
                  children: [],
                },
                ...(item.status || item.tag
                  ? [
                      {
                        tag: "span",
                        text: item.status || item.tag || "",
                        class: "ai-roadmap__status",
                        style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700;`,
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
              "ai-roadmap__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              item.description,
              "ai-roadmap__desc",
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
      class: "ai-roadmap__timeline",
      style: `display: flex; flex-direction: column; gap: 16px; width: 100%; max-width: 820px; margin: 0 auto; border-left: 2px solid ${t.border}; padding-left: 24px; box-sizing: border-box;`,
      attributes: {},
      children: items.map((item, idx) => {
        const card = makeCardNode(
          "ai-roadmap__milestone",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
        );
        card.children = [
          {
            tag: "div",
            text: "",
            class: "ai-roadmap__head",
            style:
              "display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: item.date || item.badge || `Phase 0${idx + 1}`,
                class: "ai-roadmap__date",
                style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 800; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              ...(item.status || item.tag
                ? [
                    {
                      tag: "span",
                      text: item.status || item.tag || "",
                      class: "ai-roadmap__status",
                      style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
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
            "ai-roadmap__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            item.description,
            "ai-roadmap__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
          ),
        ];
        return card;
      }),
    },
    scripts: [],
  };
}

export function buildBlogContent(
  plan: SectionAiPlan,
  density: VisualDensity,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const items = plan.items.slice(0, 6);
  const hoverCss = `transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`;

  return {
    node: {
      tag: "div",
      text: "",
      class: "ai-blog__grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(270px, 100%), 1fr)); gap: 22px; width: 100%;",
      attributes: {},
      children: items.map((article, idx) => {
        const card = makeCardNode(
          "ai-blog__card",
          `background: ${t.surface}; border: ${t.borderWidth} solid ${density === "maximal" ? `color-mix(in srgb, ${t.primary} 30%, ${t.border})` : t.border}; border-radius: ${t.radius}; overflow: hidden; box-sizing: border-box; display: flex; flex-direction: column; box-shadow: ${density === "maximal" ? `0 8px 20px -6px color-mix(in srgb, ${t.primary} 18%, rgba(0,0,0,0.16)), ${t.shadow}` : density === "clean" ? "none" : t.shadow}; ${t.backdropCss} ${hoverCss}`,
        );

        const mediaNode: HtmlNode | null =
          density !== "clean"
            ? {
                tag: "div",
                text: "",
                class: "ai-blog__media",
                style: `width: 100%; height: ${density === "maximal" ? "230px" : "180px"}; overflow: hidden; background: ${t.surfaceAlt}; border-bottom: ${t.borderWidth} solid ${t.border};`,
                attributes: {},
                children: [
                  {
                    tag: "img",
                    text: "",
                    class: "ai-blog__img",
                    style:
                      "width: 100%; height: 100%; object-fit: cover; display: block;",
                    attributes: {
                      src: DEMO_POSTERS[idx % DEMO_POSTERS.length],
                      alt: article.title,
                    },
                    children: [],
                  },
                ],
              }
            : null;

        const metaText = [article.date, article.readTime]
          .filter(Boolean)
          .join(" · ");

        const bodyNode: HtmlNode = {
          tag: "div",
          text: "",
          class: "ai-blog__body",
          style:
            "padding: 22px; display: flex; flex-direction: column; gap: 10px; flex: 1;",
          attributes: {},
          children: [
            {
              tag: "div",
              text: "",
              class: "ai-blog__meta",
              style:
                "display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;",
              attributes: {},
              children: [
                ...(article.category || article.tag
                  ? [
                      {
                        tag: "span",
                        text: article.category || article.tag || "Guide",
                        class: "ai-blog__tag",
                        style: `padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
                ...(metaText
                  ? [
                      {
                        tag: "span",
                        text: metaText,
                        class: "ai-blog__date",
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
              article.title,
              "ai-blog__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhHeading}; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              article.description,
              "ai-blog__excerpt",
              `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
            ),
            {
              tag: "a",
              text: article.ctaLabel || "Read Article →",
              class: "ai-blog__link",
              style: `margin-top: auto; padding-top: 6px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.primary}; text-decoration: none;`,
              attributes: { href: article.ctaHref || "#contact" },
              children: [],
            },
          ],
        };

        card.children = mediaNode ? [mediaNode, bodyNode] : [bodyNode];
        return card;
      }),
    },
    scripts: [],
  };
}

export function buildStoryContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const isQuote = displayMode === "story-quote";
  const authorName = plan.quoteAuthor || plan.items[0]?.author || "Alex Mercer";
  const authorRole =
    plan.quoteRole || plan.items[0]?.role || "Founder & Architect";
  const mainCopy =
    plan.items[0]?.description ||
    plan.subtitle ||
    "We built this product to remove unnecessary complexity and give teams their speed back.";
  const extraCopy =
    plan.expandedText ||
    plan.items[1]?.description ||
    "Our architecture focuses on clarity, predictable outcomes, and zero redundant bloat so your team stays focused on customers.";
  const moreLabel = plan.primaryButtonLabel || "Read full story ↓";
  const lessLabel = "Collapse ↑";

  const authorBar: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-story__author",
    style: `display: flex; align-items: center; gap: 12px; padding-top: 16px; border-top: ${t.borderWidth} solid ${t.border};`,
    attributes: {},
    children: [
      {
        tag: "img",
        text: "",
        class: "ai-story__avatar",
        style: `width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: ${t.borderWidth} solid ${t.border};`,
        attributes: { src: DEMO_AVATARS[0], alt: authorName },
        children: [],
      },
      {
        tag: "div",
        text: "",
        class: "ai-story__author-meta",
        style: "display: flex; flex-direction: column; gap: 2px;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: authorName,
            class: "ai-story__name",
            style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeSm}; font-weight: 700; color: ${t.title};`,
            attributes: {},
            children: [],
          },
          {
            tag: "div",
            text: authorRole,
            class: "ai-story__role",
            style: `font-family: ${t.fontBody}; font-size: 12px; color: ${t.text};`,
            attributes: {},
            children: [],
          },
        ],
      },
    ],
  };

  if (isQuote) {
    const quoteCard = makeCardNode(
      "ai-story__quote-card",
      `max-width: 860px; margin: 0 auto; width: 100%; min-width: 0; overflow: hidden; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-left: 4px solid ${t.primary}; border-radius: ${t.radius}; padding: 34px; box-sizing: border-box; display: flex; flex-direction: column; gap: 18px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
    );
    quoteCard.children = [
      {
        tag: "div",
        text: "“",
        class: "ai-story__mark",
        style: `font-family: ${t.fontDisplay}; font-size: 48px; line-height: 0.8; color: ${t.primary};`,
        attributes: {},
        children: [],
      },
      makeParagraphNode(
        mainCopy,
        "ai-story__quote-text",
        `margin: 0; max-width: 100%; white-space: normal; overflow-wrap: anywhere; word-break: break-word; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: ${t.lhBody}; font-weight: 600; color: ${t.title};`,
      ),
      authorBar,
    ];
    return { node: quoteCard, scripts: [] };
  }

  const card = makeCardNode(
    "ai-story__card",
    `max-width: 860px; margin: 0 auto; width: 100%; min-width: 0; overflow: hidden; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 32px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; box-shadow: ${t.shadow}; ${t.backdropCss}`,
  );
  card.children = [
    makeParagraphNode(
      mainCopy,
      "ai-story__lead",
      `margin: 0; max-width: 100%; white-space: normal; overflow-wrap: anywhere; word-break: break-word; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.title};`,
    ),
    {
      tag: "div",
      text: "",
      class: "ai-story__more-wrap",
      style:
        "width: 100%; min-width: 0; overflow: hidden; max-height: 0; opacity: 0; transition: max-height 0.35s ease, opacity 0.3s ease; &._is-open { max-height: 2000px; opacity: 1; }",
      attributes: {},
      children: [
        makeParagraphNode(
          extraCopy,
          "ai-story__extra",
          `margin: 0; padding-top: 4px; max-width: 100%; white-space: normal; overflow-wrap: anywhere; word-break: break-word; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`,
        ),
      ],
    },
    {
      tag: "button",
      text: moreLabel,
      class: "ai-story__toggle",
      style: `align-self: flex-start; padding: 8px 16px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.primary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; cursor: pointer; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
      attributes: {
        type: "button",
        "data-more-label": moreLabel,
        "data-less-label": lessLabel,
      },
      children: [],
    },
    authorBar,
  ];

  const script: HtmlNode = {
    tag: "script",
    text: `/* @component: ai-story-more */
(function () {
  if (window.__aiStoryMoreInit) return;
  window.__aiStoryMoreInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.ai-story__toggle');
    if (!btn) return;
    var card = btn.closest('.ai-story__card');
    var wrap = card ? card.querySelector('.ai-story__more-wrap') : null;
    if (!wrap) return;
    var isOpen = wrap.classList.toggle('_is-open');
    btn.textContent = isOpen ? (btn.dataset.lessLabel || 'Collapse ↑') : (btn.dataset.moreLabel || 'Read full story ↓');
  });
})();
/* @end: ai-story-more */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };

  return { node: card, scripts: [script] };
}

export function buildCountdownContent(
  plan: SectionAiPlan,
  displayMode: SectionDisplayMode,
  theme: ThemeConfig,
): BuiltSectionContent {
  const t = theme.css!;
  const days = Math.max(1, Math.min(90, plan.deadlineDays ?? 5));
  const isCard = displayMode === "countdown-card";

  const units: Array<{ key: string; label: string; init: string }> = [
    { key: "days", label: "Days", init: String(days).padStart(2, "0") },
    { key: "hours", label: "Hours", init: "14" },
    { key: "mins", label: "Minutes", init: "38" },
    { key: "secs", label: "Seconds", init: "52" },
  ];

  const timerGrid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ai-countdown__timer",
    style:
      "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(72px, 100%), 1fr)); gap: 12px; width: 100%; max-width: 440px;",
    attributes: { "data-deadline-days": String(days) },
    children: units.map((u) => ({
      tag: "div",
      text: "",
      class: "ai-countdown__cell",
      style: `padding: 14px 10px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; text-align: center; display: flex; flex-direction: column; gap: 4px; box-sizing: border-box;`,
      attributes: {},
      children: [
        {
          tag: "span",
          text: u.init,
          class: `ai-countdown__num ai-countdown__num--${u.key}`,
          style: `font-family: ${t.fontMono}; font-size: ${t.sizeH2}; line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        {
          tag: "span",
          text: u.label,
          class: "ai-countdown__unit",
          style: `font-family: ${t.fontMono}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: ${t.text};`,
          attributes: {},
          children: [],
        },
      ],
    })),
  };

  const containerCard = makeCardNode(
    isCard ? "ai-countdown__card" : "ai-countdown__strip",
    `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: ${isCard ? "34px" : "24px 28px"}; box-sizing: border-box; display: flex; ${
      isCard
        ? "flex-direction: column; align-items: center; text-align: center; gap: 22px; max-width: 680px; margin: 0 auto;"
        : "flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 24px;"
    } box-shadow: ${t.shadow}; ${t.backdropCss}`,
  );

  const countdownScripts: HtmlNode[] = [];
  const ctaLabel = plan.primaryButtonLabel || "Reserve Access";
  const ctaHref = plan.primaryButtonHref || "#contact";
  let actionsNode: HtmlNode;
  if (shouldUseActionModal(ctaLabel, ctaHref)) {
    const modalRes = makeModalTriggerBlock({
      label: ctaLabel,
      modalTitle: plan.title,
      modalText: plan.subtitle,
      submitLabel: ctaLabel,
      className: "ai-countdown__cta",
      variant: "primary",
      theme,
    });
    actionsNode = modalRes.node;
    countdownScripts.push(...modalRes.scripts);
  } else {
    actionsNode = makeButtonLinkNode(
      ctaLabel,
      ctaHref,
      "ai-countdown__cta",
      "primary",
      theme,
    );
  }

  containerCard.children = [
    {
      tag: "div",
      text: "",
      class: "ai-countdown__meta",
      style: `display: flex; flex-direction: column; gap: 6px; ${isCard ? "align-items: center;" : "align-items: flex-start;"}`,
      attributes: {},
      children: [
        {
          tag: "span",
          text: plan.countdownLabel || "Next milestone window",
          class: "ai-countdown__kicker",
          style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.primary};`,
          attributes: {},
          children: [],
        },
        ...(plan.items[0]?.title
          ? [
              makeHeadingNode(
                "h3",
                plan.items[0].title,
                "ai-countdown__title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
              ),
            ]
          : []),
      ],
    },
    timerGrid,
    actionsNode,
  ];

  const script: HtmlNode = {
    tag: "script",
    text: `/* @component: ai-countdown */
(function () {
  function initCountdown() {
    document.querySelectorAll('.ai-countdown__timer').forEach(function (el) {
      if (el.dataset.cdInit === 'true') return;
      el.dataset.cdInit = 'true';
      var days = parseInt(el.dataset.deadlineDays || '5', 10) || 5;
      var targetMs = Date.now() + ((days * 86400) + (14 * 3600) + (38 * 60) + 52) * 1000;
      var dEl = el.querySelector('.ai-countdown__num--days');
      var hEl = el.querySelector('.ai-countdown__num--hours');
      var mEl = el.querySelector('.ai-countdown__num--mins');
      var sEl = el.querySelector('.ai-countdown__num--secs');
      function pad(n) { return n < 10 ? '0' + n : String(n); }
      function tick() {
        var diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
        var d = Math.floor(diff / 86400);
        var h = Math.floor((diff % 86400) / 3600);
        var m = Math.floor((diff % 3600) / 60);
        var s = diff % 60;
        if (dEl) dEl.textContent = pad(d);
        if (hEl) hEl.textContent = pad(h);
        if (mEl) mEl.textContent = pad(m);
        if (sEl) sEl.textContent = pad(s);
      }
      tick();
      setInterval(tick, 1000);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCountdown);
  else initCountdown();
  setTimeout(initCountdown, 250);
})();
/* @end: ai-countdown */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };

  return { node: containerCard, scripts: [script, ...countdownScripts] };
}

export function buildPricingMatrixContent(
  plan: SectionAiPlan,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const tiers = plan.items.slice(0, 3);
  while (tiers.length < 3) {
    tiers.push({
      title: `Tier ${tiers.length + 1}`,
      price: "$49/mo",
      description: "",
      bullets: [],
    });
  }

  const featureRows = Array.from(
    new Set(tiers.flatMap((tier) => tier.bullets || [])),
  ).slice(0, 7);

  const rowsToRender =
    featureRows.length > 0
      ? featureRows
      : [
          "Core Analytics & Funnels",
          "Custom Domain & SSL",
          "Team Collaboration",
          "API & Webhooks",
          "Priority SLA Support",
        ];

  return {
    tag: "div",
    text: "",
    class: "ai-pricing__matrix-wrap",
    style: `width: 100%; overflow-x: auto; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; box-shadow: ${t.shadow}; ${t.backdropCss}`,
    attributes: {},
    children: [
      {
        tag: "table",
        text: "",
        class: "ai-pricing__matrix",
        style:
          "width: 100%; border-collapse: collapse; min-width: 620px; text-align: left;",
        attributes: {},
        children: [
          {
            tag: "thead",
            text: "",
            class: "ai-pricing__matrix-head",
            style: `border-bottom: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
            attributes: {},
            children: [
              {
                tag: "tr",
                text: "",
                class: "ai-pricing__matrix-tr",
                style: "",
                attributes: {},
                children: [
                  {
                    tag: "th",
                    text: "Included Features",
                    class: "ai-pricing__matrix-th",
                    style: `padding: 18px 20px; font-family: ${t.fontMono}; font-size: 12px; text-transform: uppercase; color: ${t.text};`,
                    attributes: {},
                    children: [],
                  },
                  ...tiers.map((tier, idx) => ({
                    tag: "th",
                    text: "",
                    class: tier.featured
                      ? "ai-pricing__matrix-th--featured ai-pricing__matrix-th"
                      : "ai-pricing__matrix-th",
                    style: `padding: 18px 20px; text-align: center; ${
                      tier.featured || idx === 1
                        ? `background: color-mix(in srgb, ${t.primary} 8%, transparent);`
                        : ""
                    }`,
                    attributes: {},
                    children: [
                      {
                        tag: "div",
                        text: tier.title,
                        class: "ai-pricing__matrix-name",
                        style: `font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
                        attributes: {},
                        children: [],
                      },
                      {
                        tag: "div",
                        text: tier.price || "",
                        class: "ai-pricing__matrix-price",
                        style: `margin-top: 4px; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 800; color: ${t.primary};`,
                        attributes: {},
                        children: [],
                      },
                    ],
                  })),
                ],
              },
            ],
          },
          {
            tag: "tbody",
            text: "",
            class: "ai-pricing__matrix-body",
            style: "",
            attributes: {},
            children: rowsToRender.map((feat, rowIdx) => ({
              tag: "tr",
              text: "",
              class: "ai-pricing__matrix-tr",
              style: `border-bottom: ${t.borderWidth} solid ${t.border};`,
              attributes: {},
              children: [
                {
                  tag: "td",
                  text: feat,
                  class: "ai-pricing__matrix-td",
                  style: `padding: 14px 20px; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 500; color: ${t.title};`,
                  attributes: {},
                  children: [],
                },
                ...tiers.map((tier, colIdx) => {
                  const hasFeat =
                    tier.matrixValues?.[rowIdx] ??
                    ((tier.bullets || []).includes(feat) ||
                    colIdx >= Math.min(2, Math.floor(rowIdx / 2))
                      ? "✓"
                      : "—");
                  const isCheck = hasFeat === "✓";
                  return {
                    tag: "td",
                    text: hasFeat,
                    class: "ai-pricing__matrix-cell",
                    style: `padding: 14px 20px; text-align: center; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 700; color: ${
                      isCheck ? t.primary : t.text
                    }; ${
                      tier.featured || colIdx === 1
                        ? `background: color-mix(in srgb, ${t.primary} 5%, transparent);`
                        : ""
                    }`,
                    attributes: {},
                    children: [],
                  };
                }),
              ],
            })),
          },
        ],
      },
    ],
  };
}
