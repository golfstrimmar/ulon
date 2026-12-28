import type { HtmlNode } from "@/types/HtmlNode";
import {
  applySectionScopeModifiers,
  buildDualLayerThemeProxy,
  makeShortUid,
  type ThemeConfig,
} from "../../themeTokens";
import {
  DEMO_AVATARS,
  DEMO_POSTERS,
  DEMO_SCREENSHOTS,
  cloneNodes,
  findNodeByClass,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeHeadingNode,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeUid,
  mergeInlineStyleWithNested,
  normalizeLegacyTemplateVars,
  type SectionDisplayMode,
} from "../sections/sectionHelpers";
import { styleSliderNavArrows } from "../sections/landingBuilders";
import {
  buildEcomAnnouncementBar,
  buildEcomCatalogToolbarContent,
  buildEcomCategoryGridContent,
  buildEcomCategorySidebarContent,
  buildEcomFilterSidebarContent,
  buildEcomHeader,
  buildEcomHeroSection,
  buildEcomProductCarouselContent,
  buildEcomProductGridContent,
  buildEcomProductListContent,
  buildEcomProductTabsContent,
  buildEcomTopFilterBarContent,
  makeEcomCatalogEngineScript,
  type EcommerceBuiltContent,
} from "./ecommerceSectionsPart1";
import type {
  EcommerceAiPlan,
  EcommerceDisplayMode,
  EcommerceSectionBuildParams,
} from "./ecommerceTypes";

import containerJson from "../../../../../public/json/container.json";
import doubleSliderJson from "../../../../../public/json/sliders/double-slider.json";
import tabsJson from "../../../../../public/json/sections/tabs.json";
import reviewsJson from "../../../../../public/json/cards/reviews.json";
import shildJson from "../../../../../public/json/forms/shild.json";
import fCheckJson from "../../../../../public/json/inputs/f-check.json";
import fNumberJson from "../../../../../public/json/inputs/f-number.json";
import fieldsetRadioJson from "../../../../../public/json/inputs/fieldset-radio.json";
import inputPlaceholderJson from "../../../../../public/json/inputs/input-placeholder.json";
import modalJson from "../../../../../public/json/sections/modal.json";

const ECOM_IMAGES = [...DEMO_SCREENSHOTS, ...DEMO_POSTERS];

function parseNumericPrice(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.,]/g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatPriceWithCurrency(amount: number, currency: string): string {
  const rounded = Math.round(amount);
  const formatted = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return currency === "₽" ? `${formatted} ₽` : `${currency}${formatted}`;
}

function buildEcomFilterDrawerBarContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const scripts: HtmlNode[] = [makeEcomCatalogEngineScript()];
  const rawModal = cloneNodes(modalJson);
  const modalRoot = normalizeLegacyTemplateVars(
    rawModal.find((n) => n.tag !== "script")!,
    theme,
  );
  scripts.push(...rawModal.filter((n) => n.tag === "script"));

  const modalId = makeUid("ecom-filter-drawer");
  const openBtn = findNodeByClass(modalRoot.children || [], "btn-open");
  if (openBtn) {
    openBtn.text = "⚙ All Filters";
    openBtn.class = "ecom-drawer-bar__btn btn-open";
    openBtn.attributes = { type: "button", "data-target": modalId };
    openBtn.style = `display: inline-flex; align-items: center; justify-content: center; height: 38px; padding: 0 16px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.primary}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: 13px; font-weight: 700; cursor: pointer;`;
  }

  const dialog = findNodeByClass(modalRoot.children || [], "mod-popup");
  if (dialog) {
    dialog.attributes = { ...(dialog.attributes || {}), id: modalId };
  }

  const modTitle = findNodeByClass(modalRoot.children || [], "mod__title");
  if (modTitle) modTitle.text = "Filter Products";
  const modText = findNodeByClass(modalRoot.children || [], "mod__text");
  if (modText) {
    modText.text =
      "Select categories, brands, or price cap — catalog updates immediately.";
  }

  const sidebarBuilt = buildEcomFilterSidebarContent(plan, theme);
  scripts.push(...sidebarBuilt.scripts);

  const modInner = findNodeByClass(modalRoot.children || [], "mod__inner");
  if (modInner) {
    const formIdx = (modInner.children || []).findIndex((ch) =>
      (ch.class || "").split(/\s+/).includes("mod__form"),
    );
    sidebarBuilt.node.style = mergeInlineStyleWithNested(
      sidebarBuilt.node.style,
      "margin-top: 14px; border: none; padding: 0; box-shadow: none;",
    );
    if (formIdx >= 0 && Array.isArray(modInner.children)) {
      modInner.children[formIdx] = sidebarBuilt.node;
    } else if (Array.isArray(modInner.children)) {
      modInner.children.push(sidebarBuilt.node);
    }
  }

  const activeChips = (plan.filterGroups?.[0]?.options || [])
    .filter((o) => o.checked)
    .slice(0, 3);

  const bar: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-drawer-bar",
    style: `display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 12px 18px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius};`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-drawer-bar__left",
        style: "display: flex; align-items: center; gap: 10px; flex-wrap: wrap;",
        attributes: {},
        children: [
          modalRoot,
          ...activeChips.map((chip) => ({
            tag: "button",
            text: chip.label,
            class: "ecom-drawer-bar__chip",
            style: `padding: 6px 12px; border-radius: 999px; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.title}; font-size: 12px; font-weight: 600; cursor: pointer;`,
            attributes: { type: "button", "data-ecom-cat-filter": chip.value },
            children: [],
          })),
        ],
      },
      {
        tag: "span",
        text: `${plan.products.length} items`,
        class: "ecom-toolbar__count",
        style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.text};`,
        attributes: {},
        children: [],
      },
    ],
  };

  return { node: bar, scripts };
}

function buildEcomBentoShowcaseContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const items = plan.products.slice(0, 5);
  const lead = items[0];
  const rest = items.slice(1, displayMode === "bento-mosaic-5" ? 5 : 3);

  const leadTile: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-bento__lead",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radius}; overflow: hidden; display: flex; flex-direction: column; box-shadow: ${t.shadow}; grid-column: span 2; @media (max-width: 767px) { grid-column: span 1; }`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-bento__media",
        style: `height: 240px; overflow: hidden; background: ${t.surfaceAlt}; border-bottom: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "ecom-bento__img",
            style: "width: 100%; height: 100%; object-fit: cover; display: block;",
            attributes: { src: ECOM_IMAGES[0], alt: lead?.title || plan.title },
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ecom-bento__body",
        style:
          "padding: 20px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-bento__copy",
            style: "display: flex; flex-direction: column; gap: 4px;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: lead?.badge || "Flagship Drop",
                class: "ecom-bento__tag",
                style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              makeHeadingNode(
                "h3",
                lead?.title || plan.title,
                "ecom-bento__title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
              ),
            ],
          },
          makeButtonLinkNode(
            lead?.ctaLabel || "Shop Collection →",
            "#catalog",
            "ecom-bento__cta",
            "primary",
            theme,
          ),
        ],
      },
    ],
  };

  const sideTiles: HtmlNode[] = rest.map((p, idx) => ({
    tag: "a",
    text: "",
    class: "ecom-bento__tile",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 18px; text-decoration: none; color: ${t.title}; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; transition: border-color 0.2s ease; &:hover { border-color: ${t.primary}; }`,
    attributes: { href: "#catalog" },
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-bento__tile-img-wrap",
        style: `height: 110px; border-radius: calc(${t.radius} * 0.6); overflow: hidden; background: ${t.surfaceAlt};`,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "ecom-bento__tile-img",
            style: "width: 100%; height: 100%; object-fit: cover; display: block;",
            attributes: {
              src: ECOM_IMAGES[(idx + 1) % ECOM_IMAGES.length],
              alt: p.title,
            },
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ecom-bento__tile-meta",
        style: "display: flex; flex-direction: column; gap: 3px;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: p.discountBadge || p.category,
            class: "ecom-bento__tile-cat",
            style: `font-family: ${t.fontMono}; font-size: 10px; font-weight: 700; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
          makeHeadingNode(
            "h3",
            p.title,
            "ecom-bento__tile-title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; color: ${t.title};`,
          ),
          {
            tag: "span",
            text: p.price,
            class: "ecom-bento__tile-price",
            style: `font-family: ${t.fontMono}; font-size: 13px; font-weight: 800; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
        ],
      },
    ],
  }));

  return {
    node: {
      tag: "div",
      text: "",
      class: "ecom-bento__grid",
      style:
        "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; width: 100%; @media (max-width: 900px) { grid-template-columns: 1fr; }",
      attributes: {},
      children: [leadTile, ...sideTiles],
    },
    scripts: [],
  };
}

function buildEcomPromoBannerContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const code = plan.promoCode || "VOLT15";
  const isCoupon = displayMode === "banner-coupon-card";

  const banner: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-promo-banner",
    style: `background: linear-gradient(135deg, color-mix(in srgb, ${t.primary} 16%, ${t.surface}), ${t.surface}); border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radius}; padding: 28px 32px; display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; box-shadow: ${t.shadow};`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-promo-banner__copy",
        style: "display: flex; flex-direction: column; gap: 6px; max-width: 540px;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: `LIMITED OFFER · CODE ${code}`,
            class: "ecom-promo-banner__eyebrow",
            style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
          makeHeadingNode(
            "h3",
            plan.title || "Extra 15% Off Your First Setup",
            "ecom-promo-banner__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; font-weight: 800; color: ${t.title};`,
          ),
          makeParagraphNode(
            plan.subtitle || "Apply coupon at checkout on orders over $120.",
            "ecom-promo-banner__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; color: ${t.text};`,
          ),
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ecom-promo-banner__actions",
        style: "display: flex; align-items: center; gap: 10px; flex-wrap: wrap;",
        attributes: {},
        children: isCoupon
          ? [
              {
                tag: "button",
                text: `Copy ${code}`,
                class: "ecom-copy-coupon",
                style: `padding: 11px 20px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} dashed ${t.primary}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 13px; font-weight: 800; cursor: pointer;`,
                attributes: { type: "button", "data-code": code },
                children: [],
              },
              makeButtonLinkNode(
                plan.primaryButtonLabel || "Shop Now",
                "#catalog",
                "ecom-promo-banner__btn",
                "primary",
                theme,
              ),
            ]
          : [
              makeButtonLinkNode(
                plan.primaryButtonLabel || "Claim Offer →",
                "#catalog",
                "ecom-promo-banner__btn",
                "primary",
                theme,
              ),
            ],
      },
    ],
  };

  return { node: banner, scripts: [makeEcomCatalogEngineScript()] };
}

function buildEcomFlashDealsContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const currency = plan.currency || "$";

  const cards: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-deals__grid",
    style:
      "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 18px; width: 100%;",
    attributes: {},
    children: plan.products.slice(0, 4).map((p, idx) => {
      const priceNum = parseNumericPrice(p.price);
      const stockPct = Math.max(25, 85 - idx * 18);
      return {
        tag: "article",
        text: "",
        class: "ecom-deals__card ecom-product-card",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 18px; display: flex; flex-direction: column; gap: 10px; box-shadow: ${t.shadow};`,
        attributes: {
          "data-price": String(priceNum),
          "data-currency": currency,
        },
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-deals__top",
            style:
              "display: flex; align-items: center; justify-content: space-between; font-family: " +
              t.fontMono +
              "; font-size: 11px;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: p.discountBadge || "-20%",
                class: "ecom-deals__badge",
                style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: ${t.error}; color: #ffffff; font-weight: 800;`,
                attributes: {},
                children: [],
              },
              {
                tag: "span",
                text: p.stockLabel || "Limited stock",
                class: "ecom-deals__stock",
                style: `color: ${t.text};`,
                attributes: {},
                children: [],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "ecom-deals__media",
            style: `height: 150px; border-radius: calc(${t.radius} * 0.6); overflow: hidden; background: ${t.surfaceAlt};`,
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "ecom-deals__img",
                style: "width: 100%; height: 100%; object-fit: cover; display: block;",
                attributes: {
                  src: ECOM_IMAGES[(p.imageIndex ?? idx) % ECOM_IMAGES.length],
                  alt: p.title,
                },
                children: [],
              },
            ],
          },
          makeHeadingNode(
            "h3",
            p.title,
            "ecom-deals__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: 16px; font-weight: 700; color: ${t.title};`,
          ),
          {
            tag: "div",
            text: "",
            class: "ecom-deals__bar-track",
            style: `width: 100%; height: 6px; border-radius: 999px; background: ${t.surfaceAlt}; overflow: hidden;`,
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "ecom-deals__bar-fill",
                style: `width: ${stockPct}%; height: 100%; background: ${t.error}; border-radius: 999px;`,
                attributes: {},
                children: [],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "ecom-deals__foot",
            style:
              "margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 10px;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: p.price,
                class: "ecom-deals__price",
                style: `font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 800; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              {
                tag: "button",
                text: "Grab Deal",
                class: "ecom-add-to-cart",
                style: `padding: 8px 14px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-size: 12px; font-weight: 700; cursor: pointer;`,
                attributes: { type: "button" },
                children: [],
              },
            ],
          },
        ],
      };
    }),
  };

  return { node: cards, scripts: [makeEcomCatalogEngineScript()] };
}

function buildEcomBundleOfferContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const currency = plan.currency || "$";
  const bundleItems = plan.products.slice(0, 3);
  const rawSum = bundleItems.reduce(
    (sum, p) => sum + parseNumericPrice(p.price),
    0,
  );
  const discountedSum = Math.round(rawSum * 0.85);
  const savedSum = rawSum - discountedSum;

  const rawCheck = cloneNodes(fCheckJson);
  const scripts: HtmlNode[] = [
    ...rawCheck.filter((n) => n.tag === "script"),
    makeEcomCatalogEngineScript(),
  ];

  const bundleScript: HtmlNode = {
    tag: "script",
    text: `/* @component: ecom-bundle-calc */
(function () {
  if (window.__ecomBundleCalcInit) return;
  window.__ecomBundleCalcInit = true;
  function fmt(num, cur) {
    var r = Math.round(num);
    var s = String(r).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ');
    return cur === '₽' ? s + ' ₽' : cur + s;
  }
  document.addEventListener('change', function (e) {
    if (!e.target || !e.target.classList || !e.target.classList.contains('ecom-bundle__check')) return;
    var wrap = e.target.closest('.ecom-bundle');
    if (!wrap) return;
    var cur = wrap.getAttribute('data-currency') || '$';
    var total = 0;
    var count = 0;
    wrap.querySelectorAll('.ecom-bundle__check').forEach(function (cb) {
      if (cb.checked) {
        total += parseFloat(cb.getAttribute('data-price') || '0') || 0;
        count += 1;
      }
    });
    var disc = Math.round(total * 0.85);
    var saved = Math.max(0, Math.round(total - disc));
    var totalEl = wrap.querySelector('.ecom-bundle__total');
    var saveEl = wrap.querySelector('.ecom-bundle__savings');
    var addBtn = wrap.querySelector('.ecom-add-to-cart');
    if (totalEl) totalEl.textContent = fmt(disc, cur);
    if (saveEl) saveEl.textContent = 'Save ' + fmt(saved, cur) + ' (15% off · ' + count + ' items)';
    if (addBtn) addBtn.setAttribute('data-price', String(disc));
  });
})();
/* @end: ecom-bundle-calc */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };
  scripts.push(bundleScript);

  const bundleNode: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-bundle",
    style:
      "display: grid; grid-template-columns: minmax(280px, 1.3fr) minmax(240px, 0.7fr); gap: 20px; width: 100%; align-items: stretch; @media (max-width: 900px) { grid-template-columns: 1fr; }",
    attributes: { "data-currency": currency },
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-bundle__list",
        style: "display: flex; flex-direction: column; gap: 10px;",
        attributes: {},
        children: bundleItems.map((p, idx) => {
          const priceNum = parseNumericPrice(p.price);
          const cbWrap = normalizeLegacyTemplateVars(
            cloneNodes(fCheckJson).find((n) => n.tag !== "script")!,
            theme,
          );
          const uid = makeUid("bundle-cb");
          const native = findNodeByClass(
            cbWrap.children || [],
            "input-check-native",
          );
          const lbl = findNodeByClass(
            cbWrap.children || [],
            "input-check-label",
          );
          if (native) {
            native.class = "input-check-native ecom-bundle__check";
            native.attributes = {
              id: uid,
              type: "checkbox",
              checked: "checked",
              "data-price": String(priceNum),
            };
          }
          if (lbl) {
            lbl.text = p.title;
            lbl.attributes = { for: uid };
          }

          return {
            tag: "div",
            text: "",
            class: "ecom-bundle__row",
            style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px;`,
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "ecom-bundle__left",
                style: "display: flex; align-items: center; gap: 12px;",
                attributes: {},
                children: [
                  {
                    tag: "img",
                    text: "",
                    class: "ecom-bundle__img",
                    style: `width: 48px; height: 48px; border-radius: calc(${t.radius} * 0.5); object-fit: cover; border: ${t.borderWidth} solid ${t.border};`,
                    attributes: {
                      src: ECOM_IMAGES[(p.imageIndex ?? idx) % ECOM_IMAGES.length],
                      alt: p.title,
                    },
                    children: [],
                  },
                  cbWrap,
                ],
              },
              {
                tag: "span",
                text: p.price,
                class: "ecom-bundle__price",
                style: `font-family: ${t.fontMono}; font-size: 13px; font-weight: 800; color: ${t.title};`,
                attributes: {},
                children: [],
              },
            ],
          };
        }),
      },
      {
        tag: "div",
        text: "",
        class: "ecom-bundle__summary",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radius}; padding: 24px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; box-shadow: ${t.shadow};`,
        attributes: {
          "data-price": String(discountedSum),
          "data-currency": currency,
        },
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-bundle__summary-top",
            style: "display: flex; flex-direction: column; gap: 6px;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: "BUNDLE TOTAL",
                class: "ecom-bundle__kicker",
                style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.text};`,
                attributes: {},
                children: [],
              },
              {
                tag: "div",
                text: formatPriceWithCurrency(discountedSum, currency),
                class: "ecom-bundle__total",
                style: `font-family: ${t.fontDisplay}; font-size: 32px; font-weight: 800; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
              {
                tag: "div",
                text: `Save ${formatPriceWithCurrency(savedSum, currency)} (15% off · ${bundleItems.length} items)`,
                class: "ecom-bundle__savings",
                style: `font-size: 12px; font-weight: 700; color: ${t.success};`,
                attributes: {},
                children: [],
              },
            ],
          },
          {
            tag: "button",
            text: "Add Bundle to Cart",
            class: "ecom-add-to-cart",
            style: `width: 100%; padding: 12px 20px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-size: 13px; font-weight: 700; cursor: pointer;`,
            attributes: {
              type: "button",
              "data-price": String(discountedSum),
              "data-currency": currency,
            },
            children: [],
          },
        ],
      },
    ],
  };

  return { node: bundleNode, scripts };
}

function buildEcomLookbookMediaContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const spots = plan.products.slice(0, 3);
  const coords = [
    { top: "26%", left: "32%" },
    { top: "54%", left: "62%" },
    { top: "70%", left: "38%" },
  ];

  const lookbookScript: HtmlNode = {
    tag: "script",
    text: `/* @component: ecom-lookbook-spots */
(function () {
  if (window.__ecomLookbookInit) return;
  window.__ecomLookbookInit = true;
  document.addEventListener('click', function (e) {
    var spot = e.target.closest('.ecom-lookbook__spot');
    if (!spot) return;
    var root = spot.closest('.ecom-lookbook');
    if (!root) return;
    var idx = spot.getAttribute('data-spot-idx');
    root.querySelectorAll('.ecom-lookbook__spot').forEach(function (b) {
      b.classList.toggle('_is-active', b === spot);
    });
    root.querySelectorAll('.ecom-lookbook__card').forEach(function (c) {
      c.style.display = c.getAttribute('data-spot-card') === idx ? 'flex' : 'none';
    });
  });
})();
/* @end: ecom-lookbook-spots */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };

  const lookbookNode: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-lookbook",
    style: "display: flex; flex-direction: column; gap: 14px; width: 100%;",
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-lookbook__stage",
        style: `position: relative; width: 100%; height: 360px; border-radius: ${t.radius}; overflow: hidden; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "ecom-lookbook__img",
            style: "width: 100%; height: 100%; object-fit: cover; display: block;",
            attributes: { src: ECOM_IMAGES[0], alt: plan.title },
            children: [],
          },
          ...spots.map((p, idx) => ({
            tag: "button",
            text: "+",
            class:
              idx === 0
                ? "ecom-lookbook__spot _is-active"
                : "ecom-lookbook__spot",
            style: `position: absolute; top: ${coords[idx].top}; left: ${coords[idx].left}; width: 30px; height: 30px; border-radius: 50%; border: 2px solid #ffffff; background: rgba(15,23,42,0.8); color: #ffffff; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; &._is-active { background: ${t.primary}; transform: scale(1.15); }`,
            attributes: {
              type: "button",
              "data-spot-idx": String(idx),
              "aria-label": p.title,
            },
            children: [],
          })),
        ],
      },
      ...spots.map((p, idx) => ({
        tag: "div",
        text: "",
        class: "ecom-lookbook__card",
        style: `display: ${idx === 0 ? "flex" : "none"}; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius};`,
        attributes: {
          "data-spot-card": String(idx),
          "data-price": String(parseNumericPrice(p.price)),
          "data-currency": plan.currency || "$",
        },
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-lookbook__card-info",
            style: "display: flex; flex-direction: column; gap: 2px;",
            attributes: {},
            children: [
              makeHeadingNode(
                "h3",
                p.title,
                "ecom-lookbook__card-title",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; color: ${t.title};`,
              ),
              {
                tag: "span",
                text: p.price,
                class: "ecom-lookbook__card-price",
                style: `font-family: ${t.fontMono}; font-size: 13px; font-weight: 800; color: ${t.primary};`,
                attributes: {},
                children: [],
              },
            ],
          },
          {
            tag: "button",
            text: p.ctaLabel || "Shop Item",
            class: "ecom-add-to-cart",
            style: `padding: 8px 16px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-size: 12px; font-weight: 700; cursor: pointer;`,
            attributes: { type: "button" },
            children: [],
          },
        ],
      })),
    ],
  };

  return {
    node: lookbookNode,
    scripts: [lookbookScript, makeEcomCatalogEngineScript()],
  };
}

function buildEcomTrustBadgesContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const items =
    plan.trustItems && plan.trustItems.length > 0
      ? plan.trustItems.slice(0, 4)
      : [
          { badge: "01", title: "Same-Day Dispatch", description: "Free express shipping over $120" },
          { badge: "02", title: "2-Year Warranty", description: "Full hardware coverage" },
          { badge: "03", title: "30-Day Returns", description: "Prepaid courier pickup" },
          { badge: "04", title: "Secure Checkout", description: "Cards, Apple Pay & B2B" },
        ];

  return {
    node: {
      tag: "div",
      text: "",
      class: "ecom-trust__grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 16px; width: 100%;",
      attributes: {},
      children: items.map((item, idx) => ({
        tag: "div",
        text: "",
        class: "ecom-trust__card",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; display: flex; flex-direction: column; gap: 8px;`,
        attributes: {},
        children: [
          {
            tag: "span",
            text: item.badge || String(idx + 1).padStart(2, "0"),
            class: "ecom-trust__badge",
            style: `align-self: flex-start; padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
            attributes: {},
            children: [],
          },
          makeHeadingNode(
            "h3",
            item.title,
            "ecom-trust__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            item.description,
            "ecom-trust__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: 12px; color: ${t.text};`,
          ),
        ],
      })),
    },
    scripts: [],
  };
}

function buildEcomNewsletterContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const rawShild = cloneNodes(shildJson);
  const bar = normalizeLegacyTemplateVars(
    rawShild.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = rawShild.filter((n) => n.tag === "script");

  bar.class = "ecom-newsletter footer__cta-bar";
  bar.style = `display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 32px; border-radius: ${t.radius}; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; flex-wrap: wrap; box-sizing: border-box;`;

  const titleEl = findNodeByClass(bar.children || [], "footer__cta-title");
  if (titleEl) titleEl.text = "Unlock 10% Off Your First Order";
  const descEl = findNodeByClass(bar.children || [], "footer__cta-desc");
  if (descEl) {
    descEl.text =
      plan.subtitle || "Early access to limited drops and restock alerts.";
  }

  const uid = makeUid("ecom-news-email");
  const inputEl = findNodeByClass(bar.children || [], "field-t-input");
  const labelEl = findNodeByClass(bar.children || [], "field-t-label");
  if (inputEl) {
    inputEl.attributes = {
      ...(inputEl.attributes || {}),
      id: uid,
      placeholder: "you@domain.com",
    };
  }
  if (labelEl) {
    labelEl.text = "you@domain.com";
    labelEl.attributes = { ...(labelEl.attributes || {}), for: uid };
  }
  const submitBtn = findNodeByClass(bar.children || [], "footer__submit");
  if (submitBtn) submitBtn.text = "Get -10% Code";

  return { node: bar, scripts };
}

function buildEcomProductGalleryContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const prod = plan.products[0];

  if (displayMode === "pdp-gallery-2x2") {
    return {
      node: {
        tag: "div",
        text: "",
        class: "ecom-pdp-gallery-2x2",
        style:
          "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; width: 100%;",
        attributes: {},
        children: ECOM_IMAGES.slice(0, 4).map((src, idx) => ({
          tag: "div",
          text: "",
          class: "ecom-pdp-gallery-2x2__cell",
          style: `height: 220px; border-radius: ${t.radius}; overflow: hidden; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt};`,
          attributes: {},
          children: [
            {
              tag: "img",
              text: "",
              class: "ecom-pdp-gallery-2x2__img",
              style:
                "width: 100%; height: 100%; object-fit: cover; display: block;",
              attributes: {
                src,
                alt: `${prod?.title || "Product"} view ${idx + 1}`,
              },
              children: [],
            },
          ],
        })),
      },
      scripts: [],
    };
  }

  const rawDouble = cloneNodes(doubleSliderJson);
  const root = normalizeLegacyTemplateVars(
    rawDouble.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = rawDouble.filter((n) => n.tag === "script");

  root.class = `double-slider-section ecom-pdp-gallery ${t.themeClass}`.trim();
  const titleEl = findNodeByClass(root.children || [], "double-slider__title");
  if (titleEl) titleEl.style = "display: none;";
  styleSliderNavArrows(root, theme, "ecom-pdp-gallery");

  return { node: root, scripts, isStandaloneSection: true };
}

function buildEcomProductBuyboxContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const prod = plan.products[0];
  const currency = plan.currency || "$";
  const priceNum = parseNumericPrice(prod?.price);
  const isSub = displayMode === "pdp-buybox-subscription";

  const rawNum = cloneNodes(fNumberJson);
  const numNode = normalizeLegacyTemplateVars(
    rawNum.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts: HtmlNode[] = [
    ...rawNum.filter((n) => n.tag === "script"),
    makeEcomCatalogEngineScript(),
  ];

  const numInput = findNodeByClass(numNode.children || [], "num-input");
  if (numInput) {
    numInput.attributes = {
      ...(numInput.attributes || {}),
      id: makeUid("pdp-qty"),
      value: "1",
      min: "1",
      max: "20",
    };
  }

  const variantScript: HtmlNode = {
    tag: "script",
    text: `/* @component: ecom-buybox-variants */
(function () {
  if (window.__ecomBuyboxVarInit) return;
  window.__ecomBuyboxVarInit = true;
  document.addEventListener('click', function (e) {
    var opt = e.target.closest('.ecom-buybox__opt');
    if (!opt) return;
    var group = opt.closest('.ecom-buybox__group');
    if (!group) return;
    group.querySelectorAll('.ecom-buybox__opt').forEach(function (b) {
      b.classList.toggle('_is-selected', b === opt);
    });
  });
})();
/* @end: ecom-buybox-variants */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };
  scripts.push(variantScript);

  const subToggleNodes: HtmlNode[] = [];
  if (isSub) {
    const radioBox = normalizeLegacyTemplateVars(
      cloneNodes(fieldsetRadioJson)[0],
      theme,
    );
    const uid = makeUid("pdp-sub");
    const subOpts = [
      {
        label: `One-time purchase · ${prod?.price || "$249"}`,
        val: "once",
        checked: true,
      },
      {
        label: `Subscribe & Save 15% · ${formatPriceWithCurrency(priceNum * 0.85, currency)}`,
        val: "sub",
        checked: false,
      },
    ];
    radioBox.children = subOpts.map((so, idx) => ({
      tag: "div",
      text: "",
      class: "f-radio",
      style: "position: relative; display: flex; align-items: center;",
      attributes: {},
      children: [
        {
          tag: "input",
          text: "",
          class: "f-radio-native sr-only",
          style: "position: absolute; opacity: 0; width: 1px; height: 1px;",
          attributes: {
            id: `${uid}-${idx}`,
            name: uid,
            type: "radio",
            value: so.val,
            ...(so.checked ? { checked: "checked" } : {}),
          },
          children: [],
        },
        {
          tag: "label",
          text: so.label,
          class: "f-radio-label",
          style: `display: inline-flex; align-items: center; padding-left: 24px; font-size: 13px; font-weight: 600; color: ${t.title}; cursor: pointer;`,
          attributes: { for: `${uid}-${idx}` },
          children: [],
        },
      ],
    }));
    subToggleNodes.push(radioBox);
  }

  const buybox: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-buybox",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 26px; display: flex; flex-direction: column; gap: 16px; box-shadow: ${t.shadow};`,
    attributes: {
      "data-price": String(priceNum),
      "data-currency": currency,
    },
    children: [
      {
        tag: "div",
        text: `${prod?.brand || "VoltGear"} · SKU: ${prod?.sku || "VG-ANC-01"} · ★ ${prod?.rating || 4.9} (${prod?.reviewCount || 184})`,
        class: "ecom-buybox__meta",
        style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
        attributes: {},
        children: [],
      },
      makeHeadingNode(
        "h3",
        prod?.title || plan.title,
        "ecom-buybox__title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: 1.15; font-weight: 800; color: ${t.title};`,
      ),
      {
        tag: "div",
        text: "",
        class: "ecom-buybox__price-row",
        style: "display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: prod?.price || "$249",
            class: "ecom-buybox__price",
            style: `font-family: ${t.fontDisplay}; font-size: 28px; font-weight: 800; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
          ...(prod?.oldPrice
            ? [
                {
                  tag: "span",
                  text: prod.oldPrice,
                  class: "ecom-buybox__old",
                  style: `font-size: 14px; text-decoration: line-through; color: ${t.text};`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
          {
            tag: "span",
            text: prod?.stockLabel || "In Stock",
            class: "ecom-buybox__stock",
            style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: color-mix(in srgb, ${t.success} 16%, transparent); color: ${t.success}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
            attributes: {},
            children: [],
          },
        ],
      },
      makeParagraphNode(
        prod?.description || plan.subtitle,
        "ecom-buybox__desc",
        `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
      ),
      {
        tag: "div",
        text: "",
        class: "ecom-buybox__group",
        style: "display: flex; align-items: center; gap: 8px; flex-wrap: wrap;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: "Edition:",
            class: "ecom-buybox__lbl",
            style: `font-size: 12px; font-weight: 600; color: ${t.text}; margin-right: 4px;`,
            attributes: {},
            children: [],
          },
          ...(prod?.variants || ["Standard", "Pro", "Studio"]).map((v, idx) => ({
            tag: "button",
            text: v,
            class:
              idx === 0
                ? "ecom-buybox__opt _is-selected"
                : "ecom-buybox__opt",
            style: `padding: 6px 14px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.title}; font-size: 12px; font-weight: 700; cursor: pointer; &._is-selected { background: ${t.primary}; border-color: ${t.primary}; color: ${t.onPrimary}; }`,
            attributes: { type: "button" },
            children: [],
          })),
        ],
      },
      ...subToggleNodes,
      {
        tag: "div",
        text: "",
        class: "ecom-buybox__cta-row",
        style: "display: flex; align-items: center; gap: 12px; flex-wrap: wrap;",
        attributes: {},
        children: [
          numNode,
          {
            tag: "button",
            text: prod?.ctaLabel || "Add to Cart",
            class: "ecom-add-to-cart",
            style: `flex: 1 1 180px; height: 42px; padding: 0 22px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-size: 14px; font-weight: 700; cursor: pointer;`,
            attributes: { type: "button" },
            children: [],
          },
        ],
      },
    ],
  };

  return { node: buybox, scripts };
}

function buildEcomProductSpecsTabsContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const prod = plan.products[0];
  const specs =
    prod?.specs && prod.specs.length > 0
      ? prod.specs
      : [
          { label: "Drivers", value: "40mm Beryllium" },
          { label: "Battery Life", value: "60 Hours" },
          { label: "Connectivity", value: "Bluetooth 5.4 / USB-C" },
        ];

  const rawTabs = cloneNodes(tabsJson);
  const tabsRoot = normalizeLegacyTemplateVars(
    rawTabs.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = rawTabs.filter((n) => n.tag === "script");

  const nav = findNodeByClass(tabsRoot.children || [], "tabs__nav")!;
  const content = findNodeByClass(tabsRoot.children || [], "tabs__content")!;
  const tplBtn = nav.children?.[0] ? cloneNodes([nav.children[0]])[0] : null;
  const tplPane = content.children?.[0]
    ? cloneNodes([content.children[0]])[0]
    : null;

  const tabItems = [
    {
      label: "Specifications",
      body: specs.map((s) => `${s.label}: ${s.value}`).join(" · "),
    },
    {
      label: "In the Box",
      body: "Main unit, braided USB-C cable, travel hard case, quickstart guide & 2-year warranty card.",
    },
    {
      label: "Shipping & Returns",
      body: "Same-day dispatch on orders before 16:00. 30-day free courier return.",
    },
  ];

  nav.children = tabItems.map((tab, idx) => {
    const btn = tplBtn
      ? cloneNodes([tplBtn])[0]
      : {
          tag: "button",
          text: tab.label,
          class: "tabs__btn",
          style: "",
          attributes: { type: "button" },
          children: [],
        };
    btn.text = tab.label;
    btn.class = idx === 0 ? "tabs__btn _is-active" : "tabs__btn";
    btn.children = [];
    return btn;
  });

  content.children = tabItems.map((tab, idx) => {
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
    pane.class = idx === 0 ? "tabs__pane _is-active" : "tabs__pane";
    const inner = findNodeByClass(pane.children || [], "tabs__pane-inner");
    if (inner) inner.text = tab.body;
    return pane;
  });

  return { node: tabsRoot, scripts };
}

function buildEcomProductSpecsInlineContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const prod = plan.products[0];
  const specs =
    prod?.specs && prod.specs.length > 0
      ? prod.specs
      : [
          { label: "Drivers", value: "40mm Beryllium" },
          { label: "Battery Life", value: "60 Hours" },
          { label: "Connectivity", value: "Bluetooth 5.4 / USB-C" },
          { label: "Warranty", value: "24 Months" },
        ];

  return {
    node: {
      tag: "div",
      text: "",
      class: "ecom-specs-table",
      style: `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden;`,
      attributes: {},
      children: specs.map((row, idx) => ({
        tag: "div",
        text: "",
        class: "ecom-specs-table__row",
        style: `display: grid; grid-template-columns: 1fr 1.3fr; gap: 14px; padding: 12px 18px; background: ${
          idx % 2 === 0 ? t.surfaceAlt : t.surface
        }; border-bottom: ${t.borderWidth} solid ${t.border}; font-size: 13px;`,
        attributes: {},
        children: [
          {
            tag: "span",
            text: row.label,
            class: "ecom-specs-table__key",
            style: `color: ${t.text}; font-weight: 600;`,
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: row.value,
            class: "ecom-specs-table__val",
            style: `color: ${t.title}; font-weight: 700;`,
            attributes: {},
            children: [],
          },
        ],
      })),
    },
    scripts: [],
  };
}

function buildEcomProductReviewsContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const rawReviews = cloneNodes(reviewsJson);
  const root = normalizeLegacyTemplateVars(
    rawReviews.find((n) => n.tag !== "script")!,
    theme,
  );
  const reviews = plan.reviews || [];

  root.class = `ai-reviews ecom-pdp-reviews ${t.themeClass}`.trim();
  const badgeEl = findNodeByClass(root.children || [], "ai-reviews__badge");
  if (badgeEl) badgeEl.text = "Verified Buyers · 4.9 ★";
  const titleEl = findNodeByClass(root.children || [], "ai-reviews__title");
  if (titleEl) titleEl.text = "Customer Reviews & Ratings";
  const subEl = findNodeByClass(root.children || [], "ai-reviews__subtitle");
  if (subEl) subEl.text = "Real feedback from verified buyers.";

  const gridEl = findNodeByClass(root.children || [], "ai-reviews__grid");
  const tplCard = gridEl?.children?.[0];
  if (gridEl && tplCard && reviews.length > 0) {
    gridEl.children = reviews.slice(0, 3).map((r, idx) => {
      const card = cloneNodes([tplCard])[0];
      const quoteEl = findNodeByClass(card.children || [], "ai-reviews__quote");
      if (quoteEl) quoteEl.text = `“${r.text}”`;
      const imgEl = findNodeByClass(
        card.children || [],
        "ai-reviews__img-card",
      );
      if (imgEl) {
        imgEl.attributes = {
          ...(imgEl.attributes || {}),
          src: DEMO_AVATARS[idx % DEMO_AVATARS.length],
          alt: r.author,
        };
      }
      const nameEl = findNodeByClass(card.children || [], "ai-reviews__name");
      if (nameEl) nameEl.text = r.author;
      const roleEl = findNodeByClass(card.children || [], "ai-reviews__role");
      if (roleEl) {
        roleEl.text = [r.variantBought, r.date].filter(Boolean).join(" · ");
      }
      return card;
    });
  }

  return { node: root, scripts: [], isStandaloneSection: true };
}

function buildEcomCartItemsContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const currency = plan.currency || "$";
  const items = plan.products.slice(0, 3);

  return {
    node: {
      tag: "div",
      text: "",
      class: "ecom-cart__list",
      style: "display: flex; flex-direction: column; gap: 12px; width: 100%;",
      attributes: {},
      children: items.map((p, idx) => ({
        tag: "div",
        text: "",
        class: "ecom-cart__row",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 16px 18px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;`,
        attributes: {
          "data-price": String(parseNumericPrice(p.price)),
          "data-currency": currency,
        },
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-cart__left",
            style:
              "display: flex; align-items: center; gap: 14px; flex: 1 1 240px;",
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "ecom-cart__img",
                style: `width: 64px; height: 64px; border-radius: calc(${t.radius} * 0.6); object-fit: cover; border: ${t.borderWidth} solid ${t.border}; flex-shrink: 0;`,
                attributes: {
                  src: ECOM_IMAGES[(p.imageIndex ?? idx) % ECOM_IMAGES.length],
                  alt: p.title,
                },
                children: [],
              },
              {
                tag: "div",
                text: "",
                class: "ecom-cart__meta",
                style: "display: flex; flex-direction: column; gap: 4px;",
                attributes: {},
                children: [
                  makeHeadingNode(
                    "h3",
                    p.title,
                    "ecom-cart__title",
                    `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; color: ${t.title};`,
                  ),
                  {
                    tag: "span",
                    text: `SKU: ${p.sku || "VG-01"} · ${p.variants?.[0] || "Standard"}`,
                    class: "ecom-cart__sku",
                    style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                    attributes: {},
                    children: [],
                  },
                ],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "ecom-cart__right",
            style: "display: flex; align-items: center; gap: 14px;",
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "ecom-qty-box",
                style: `display: inline-flex; align-items: center; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt};`,
                attributes: {},
                children: [
                  {
                    tag: "button",
                    text: "−",
                    class: "ecom-qty-btn",
                    style: `padding: 6px 10px; border: none; background: transparent; color: ${t.title}; cursor: pointer;`,
                    attributes: { type: "button", "data-delta": "-1" },
                    children: [],
                  },
                  {
                    tag: "span",
                    text: "1",
                    class: "ecom-qty-val",
                    style: `padding: 0 8px; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.title};`,
                    attributes: {},
                    children: [],
                  },
                  {
                    tag: "button",
                    text: "+",
                    class: "ecom-qty-btn",
                    style: `padding: 6px 10px; border: none; background: transparent; color: ${t.title}; cursor: pointer;`,
                    attributes: { type: "button", "data-delta": "1" },
                    children: [],
                  },
                ],
              },
              {
                tag: "span",
                text: p.price,
                class: "ecom-cart__price",
                style: `font-family: ${t.fontDisplay}; font-size: 16px; font-weight: 800; color: ${t.title};`,
                attributes: {},
                children: [],
              },
            ],
          },
        ],
      })),
    },
    scripts: [makeEcomCatalogEngineScript()],
  };
}

function buildEcomOrderSummaryContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const inputNode = normalizeLegacyTemplateVars(
    cloneNodes(inputPlaceholderJson)[0],
    theme,
  );
  inputNode.attributes = {
    type: "text",
    name: "promo_code",
    placeholder: plan.promoCode || "VOLT15",
  };
  inputNode.style = `flex: 1; min-width: 0; height: 38px; padding: 0 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.bg}; color: ${t.title}; font-size: 12px;`;

  const card: HtmlNode = {
    tag: "aside",
    text: "",
    class: "ecom-summary",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.primary}; border-radius: ${t.radius}; padding: 24px; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow}; width: 100%; box-sizing: border-box;`,
    attributes: {},
    children: [
      makeHeadingNode(
        "h3",
        "Order Summary",
        "ecom-summary__title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 800; color: ${t.title};`,
      ),
      {
        tag: "div",
        text: "",
        class: "ecom-summary__rows",
        style:
          "display: flex; flex-direction: column; gap: 8px; font-size: 13px;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-summary__row",
            style: "display: flex; justify-content: space-between;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: "Subtotal",
                class: "ecom-summary__lbl",
                style: `color: ${t.text};`,
                attributes: {},
                children: [],
              },
              {
                tag: "span",
                text: plan.cartSubtotal || "$607",
                class: "ecom-summary__val",
                style: `font-weight: 700; color: ${t.title};`,
                attributes: {},
                children: [],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "ecom-summary__row",
            style: "display: flex; justify-content: space-between;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: "Shipping",
                class: "ecom-summary__lbl",
                style: `color: ${t.text};`,
                attributes: {},
                children: [],
              },
              {
                tag: "span",
                text: plan.cartShipping || "Free",
                class: "ecom-summary__val",
                style: `font-weight: 700; color: ${t.success};`,
                attributes: {},
                children: [],
              },
            ],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ecom-summary__promo",
        style: "display: flex; gap: 8px;",
        attributes: {},
        children: [
          inputNode,
          {
            tag: "button",
            text: "Apply",
            class: "ecom-copy-coupon",
            style: `padding: 0 14px; height: 38px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.title}; font-size: 12px; font-weight: 700; cursor: pointer;`,
            attributes: {
              type: "button",
              "data-code": plan.promoCode || "VOLT15",
            },
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ecom-summary__total-row",
        style: `padding-top: 12px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; justify-content: space-between; align-items: baseline;`,
        attributes: {},
        children: [
          {
            tag: "span",
            text: "Total",
            class: "ecom-summary__total-lbl",
            style: `font-family: ${t.fontDisplay}; font-size: 16px; font-weight: 800; color: ${t.title};`,
            attributes: {},
            children: [],
          },
          {
            tag: "span",
            text: plan.cartTotal || "$546",
            class: "ecom-summary__total-val",
            style: `font-family: ${t.fontDisplay}; font-size: 24px; font-weight: 800; color: ${t.primary};`,
            attributes: {},
            children: [],
          },
        ],
      },
      makeButtonLinkNode(
        "Proceed to Checkout →",
        "#checkout",
        "ecom-summary__cta",
        "primary",
        theme,
      ),
    ],
  };

  return { node: card, scripts: [makeEcomCatalogEngineScript()] };
}

function buildEcomCheckoutFormContent(
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const makeInput = (name: string, placeholder: string, type = "text") => {
    const inp = normalizeLegacyTemplateVars(
      cloneNodes(inputPlaceholderJson)[0],
      theme,
    );
    inp.attributes = { type, name, placeholder, required: "required" };
    inp.style = `width: 100%; height: 42px; padding: 0 14px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.bg}; color: ${t.title}; font-size: 13px; box-sizing: border-box;`;
    return inp;
  };

  const form: HtmlNode = {
    tag: "form",
    text: "",
    class: "ecom-checkout",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 28px; display: flex; flex-direction: column; gap: 16px; box-shadow: ${t.shadow};`,
    attributes: { action: "#", method: "post" },
    children: [
      makeHeadingNode(
        "h3",
        "Shipping & Payment Details",
        "ecom-checkout__title",
        `margin: 0; font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 800; color: ${t.title};`,
      ),
      {
        tag: "div",
        text: "",
        class: "ecom-checkout__row",
        style:
          "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; @media (max-width: 639px) { grid-template-columns: 1fr; }",
        attributes: {},
        children: [
          makeInput("full_name", "Full Name"),
          makeInput("email", "Email for Receipt", "email"),
        ],
      },
      makeInput("address", "Street Address, City & Postal Code"),
      makeInput("phone", "Phone Number for Courier", "tel"),
      {
        tag: "button",
        text: "Complete Order →",
        class: "ecom-checkout__submit",
        style: `height: 46px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-size: 14px; font-weight: 700; cursor: pointer;`,
        attributes: { type: "submit" },
        children: [],
      },
    ],
  };

  return { node: form, scripts: [] };
}

function buildEcomCompareTableContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const prods = plan.products.slice(0, 3);
  const rawCheck = cloneNodes(fCheckJson);
  const scripts = [...rawCheck.filter((n) => n.tag === "script")];

  const diffCb = normalizeLegacyTemplateVars(
    rawCheck.find((n) => n.tag !== "script")!,
    theme,
  );
  const diffId = makeUid("compare-diff");
  const native = findNodeByClass(diffCb.children || [], "input-check-native");
  const lbl = findNodeByClass(diffCb.children || [], "input-check-label");
  if (native) {
    native.class = "input-check-native ecom-compare__diff-toggle";
    native.attributes = { id: diffId, type: "checkbox" };
  }
  if (lbl) {
    lbl.text = "Highlight differences only";
    lbl.attributes = { for: diffId };
  }

  const compareScript: HtmlNode = {
    tag: "script",
    text: `/* @component: ecom-compare-diff */
(function () {
  if (window.__ecomCompareDiffInit) return;
  window.__ecomCompareDiffInit = true;
  document.addEventListener('change', function (e) {
    if (!e.target || !e.target.classList || !e.target.classList.contains('ecom-compare__diff-toggle')) return;
    var wrap = e.target.closest('.ecom-compare');
    if (!wrap) return;
    var onlyDiff = e.target.checked;
    wrap.querySelectorAll('.ecom-compare__row[data-same="true"]').forEach(function (row) {
      row.style.display = onlyDiff ? 'none' : '';
    });
  });
})();
/* @end: ecom-compare-diff */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };
  scripts.push(compareScript);

  const rows = [
    { key: "Price", vals: prods.map((p) => p.price), same: false },
    {
      key: "Brand",
      vals: prods.map((p) => p.brand || "VoltGear"),
      same: false,
    },
    { key: "Warranty", vals: prods.map(() => "24 Months"), same: true },
    {
      key: "Rating",
      vals: prods.map((p) => `${p.rating || 4.8} ★`),
      same: false,
    },
  ];

  const wrap: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-compare",
    style: "display: flex; flex-direction: column; gap: 14px; width: 100%;",
    attributes: {},
    children: [
      diffCb,
      {
        tag: "div",
        text: "",
        class: "ecom-compare__table-wrap",
        style: `width: 100%; overflow-x: auto; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius};`,
        attributes: {},
        children: [
          {
            tag: "table",
            text: "",
            class: "ecom-compare__table",
            style:
              "width: 100%; border-collapse: collapse; min-width: 540px; text-align: left;",
            attributes: {},
            children: [
              {
                tag: "thead",
                text: "",
                class: "ecom-compare__head",
                style: `background: ${t.surfaceAlt}; border-bottom: ${t.borderWidth} solid ${t.border};`,
                attributes: {},
                children: [
                  {
                    tag: "tr",
                    text: "",
                    class: "ecom-compare__tr",
                    style: "",
                    attributes: {},
                    children: [
                      {
                        tag: "th",
                        text: "Specification",
                        class: "ecom-compare__th",
                        style: "padding: 14px 16px; font-size: 12px;",
                        attributes: {},
                        children: [],
                      },
                      ...prods.map((p) => ({
                        tag: "th",
                        text: p.title,
                        class: "ecom-compare__th",
                        style: `padding: 14px 16px; font-family: ${t.fontDisplay}; font-size: 14px; font-weight: 700; color: ${t.title};`,
                        attributes: {},
                        children: [],
                      })),
                    ],
                  },
                ],
              },
              {
                tag: "tbody",
                text: "",
                class: "ecom-compare__body",
                style: "",
                attributes: {},
                children: rows.map((r) => ({
                  tag: "tr",
                  text: "",
                  class: "ecom-compare__row",
                  style: `border-bottom: ${t.borderWidth} solid ${t.border};`,
                  attributes: { "data-same": r.same ? "true" : "false" },
                  children: [
                    {
                      tag: "td",
                      text: r.key,
                      class: "ecom-compare__key",
                      style: `padding: 12px 16px; font-size: 13px; color: ${t.text}; font-weight: 600;`,
                      attributes: {},
                      children: [],
                    },
                    ...r.vals.map((v) => ({
                      tag: "td",
                      text: v,
                      class: "ecom-compare__val",
                      style: `padding: 12px 16px; font-size: 13px; font-weight: 700; color: ${t.title};`,
                      attributes: {},
                      children: [],
                    })),
                  ],
                })),
              },
            ],
          },
        ],
      },
    ],
  };

  return { node: wrap, scripts };
}

function buildEcomOrderTrackingContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const steps = plan.trackingSteps || [
    {
      title: "Order Placed",
      date: "Dec 26",
      status: "done",
      description: "Confirmed & paid",
    },
    {
      title: "Packed",
      date: "Dec 26",
      status: "done",
      description: "Handed to carrier",
    },
    {
      title: "In Transit",
      date: "Dec 27",
      status: "active",
      description: "At local hub",
    },
    {
      title: "Delivered",
      date: "Tomorrow",
      status: "pending",
      description: "Courier drop-off",
    },
  ];

  return {
    node: {
      tag: "div",
      text: "",
      class: "ecom-tracking__grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr)); gap: 14px; width: 100%;",
      attributes: {},
      children: steps.map((st, idx) => {
        const isDoneOrActive = st.status === "done" || st.status === "active";
        return {
          tag: "div",
          text: "",
          class: "ecom-tracking__step",
          style: `background: ${t.surface}; border: ${t.borderWidth} solid ${
            st.status === "active" ? t.primary : t.border
          }; border-radius: ${t.radius}; padding: 18px; display: flex; flex-direction: column; gap: 6px;`,
          attributes: {},
          children: [
            {
              tag: "span",
              text: `${isDoneOrActive ? "✓" : String(idx + 1)} · ${st.date}`,
              class: "ecom-tracking__date",
              style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${
                isDoneOrActive ? t.primary : t.text
              };`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h3",
              st.title,
              "ecom-tracking__title",
              `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; color: ${t.title};`,
            ),
            makeParagraphNode(
              st.description,
              "ecom-tracking__desc",
              `margin: 0; font-size: 12px; color: ${t.text};`,
            ),
          ],
        };
      }),
    },
    scripts: [],
  };
}

function buildEcomStoreLocatorContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const stores = plan.stores || [
    {
      name: "Berlin Mitte Flagship",
      address: "Torstraße 112, Berlin",
      hours: "10:00–20:00",
      pickupBadge: "Pickup in 2h",
    },
    {
      name: "Munich Showroom",
      address: "Maximilianstraße 24, München",
      hours: "10:00–19:30",
      pickupBadge: "In Stock",
    },
  ];

  return {
    node: {
      tag: "div",
      text: "",
      class: "ecom-locator__grid",
      style:
        "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr)); gap: 16px; width: 100%;",
      attributes: {},
      children: stores.map((st) => ({
        tag: "div",
        text: "",
        class: "ecom-locator__card",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 20px; display: flex; flex-direction: column; gap: 8px;`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-locator__top",
            style:
              "display: flex; align-items: center; justify-content: space-between; gap: 8px;",
            attributes: {},
            children: [
              makeHeadingNode(
                "h3",
                st.name,
                "ecom-locator__name",
                `margin: 0; font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; color: ${t.title};`,
              ),
              ...(st.pickupBadge
                ? [
                    {
                      tag: "span",
                      text: st.pickupBadge,
                      class: "ecom-locator__badge",
                      style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: color-mix(in srgb, ${t.success} 16%, transparent); color: ${t.success}; font-family: ${t.fontMono}; font-size: 10px; font-weight: 700;`,
                      attributes: {},
                      children: [],
                    },
                  ]
                : []),
            ],
          },
          makeParagraphNode(
            st.address,
            "ecom-locator__addr",
            `margin: 0; font-size: 13px; color: ${t.title};`,
          ),
          makeParagraphNode(
            st.hours,
            "ecom-locator__hours",
            `margin: 0; font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
          ),
        ],
      })),
    },
    scripts: [],
  };
}

export function buildEcommerceSectionFromTemplates(
  params: EcommerceSectionBuildParams & {
    theme: ThemeConfig;
    brandName?: string;
    navLinks?: Array<{ label: string; href: string }>;
  },
): HtmlNode[] {
  const {
    plan,
    sectionType,
    displayMode = "default",
    theme,
    rootCssVars = "",
    anchorId,
    surfaceTone = "base",
    density = "rich",
    animPreset = "none",
    parallaxSpeed = 0,
    hasBgImage = false,
    bgOverlayOpacity = 0.88,
    brandName,
    navLinks,
  } = params;

  const prefix = `ecom-${sectionType}`;
  const dualTheme = theme.css ? theme : buildDualLayerThemeProxy(theme, prefix);
  const scopeUid = makeShortUid();
  const t = dualTheme.css!;

  if (sectionType === "ecom-announcement-bar") {
    return applySectionScopeModifiers(
      buildEcomAnnouncementBar(plan, displayMode, dualTheme, anchorId),
      scopeUid,
    );
  }
  if (sectionType === "ecom-header") {
    return applySectionScopeModifiers(
      buildEcomHeader({
        plan,
        displayMode,
        theme: dualTheme,
        brandName,
        navLinks,
        anchorId,
      }),
      scopeUid,
    );
  }
  if (sectionType === "ecom-hero") {
    return applySectionScopeModifiers(
      buildEcomHeroSection({
        plan,
        theme: dualTheme,
        displayMode,
        anchorId,
        surfaceTone,
        density,
        hasBgImage,
        bgOverlayOpacity,
        parallaxSpeed,
      }),
      scopeUid,
    );
  }

  let built: EcommerceBuiltContent;
  switch (sectionType) {
    case "ecom-filter-sidebar":
      built = buildEcomFilterSidebarContent(plan, dualTheme);
      break;
    case "ecom-category-sidebar":
      built = buildEcomCategorySidebarContent(plan, dualTheme);
      break;
    case "ecom-catalog-toolbar":
      built = buildEcomCatalogToolbarContent(plan, displayMode, dualTheme);
      break;
    case "ecom-top-filter-bar":
      built = buildEcomTopFilterBarContent(plan, dualTheme);
      break;
    case "ecom-filter-drawer-bar":
      built = buildEcomFilterDrawerBarContent(plan, dualTheme);
      break;
    case "ecom-product-grid":
      built = buildEcomProductGridContent(plan, displayMode, dualTheme);
      break;
    case "ecom-product-list":
      built = buildEcomProductListContent(plan, displayMode, dualTheme);
      break;
    case "ecom-category-grid":
      built = buildEcomCategoryGridContent(plan, displayMode, dualTheme);
      break;
    case "ecom-product-carousel":
      built = buildEcomProductCarouselContent(plan, displayMode, dualTheme);
      break;
    case "ecom-product-tabs":
      built = buildEcomProductTabsContent(plan, dualTheme);
      break;
    case "ecom-bento-showcase":
      built = buildEcomBentoShowcaseContent(plan, displayMode, dualTheme);
      break;
    case "ecom-promo-banner":
      built = buildEcomPromoBannerContent(plan, displayMode, dualTheme);
      break;
    case "ecom-flash-deals":
      built = buildEcomFlashDealsContent(plan, dualTheme);
      break;
    case "ecom-bundle-offer":
      built = buildEcomBundleOfferContent(plan, dualTheme);
      break;
    case "ecom-lookbook-media":
      built = buildEcomLookbookMediaContent(plan, dualTheme);
      break;
    case "ecom-trust-badges":
      built = buildEcomTrustBadgesContent(plan, dualTheme);
      break;
    case "ecom-newsletter":
      built = buildEcomNewsletterContent(plan, dualTheme);
      break;
    case "ecom-product-gallery":
      built = buildEcomProductGalleryContent(plan, displayMode, dualTheme);
      break;
    case "ecom-product-buybox":
    case "ecom-product-detail":
      built = buildEcomProductBuyboxContent(plan, displayMode, dualTheme);
      break;
    case "ecom-product-specs-tabs":
      built = buildEcomProductSpecsTabsContent(plan, dualTheme);
      break;
    case "ecom-product-specs-inline":
      built = buildEcomProductSpecsInlineContent(plan, dualTheme);
      break;
    case "ecom-product-reviews":
      built = buildEcomProductReviewsContent(plan, dualTheme);
      break;
    case "ecom-mini-cart-rail":
    case "ecom-order-summary":
      built = buildEcomOrderSummaryContent(plan, dualTheme);
      break;
    case "ecom-cart-items":
      built = buildEcomCartItemsContent(plan, dualTheme);
      break;
    case "ecom-checkout-form":
      built = buildEcomCheckoutFormContent(dualTheme);
      break;
    case "ecom-compare-table":
      built = buildEcomCompareTableContent(plan, dualTheme);
      break;
    case "ecom-order-tracking":
      built = buildEcomOrderTrackingContent(plan, dualTheme);
      break;
    case "ecom-store-locator":
    default:
      built = buildEcomStoreLocatorContent(plan, dualTheme);
      break;
  }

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
    return applySectionScopeModifiers(
      [standaloneSection, ...built.scripts],
      scopeUid,
    );
  }

  const compactSectionTypes = new Set([
    "ecom-filter-sidebar",
    "ecom-category-sidebar",
    "ecom-catalog-toolbar",
    "ecom-top-filter-bar",
    "ecom-filter-drawer-bar",
    "ecom-mini-cart-rail",
    "ecom-order-summary",
    "ecom-product-gallery",
    "ecom-product-buybox",
    "ecom-product-detail",
  ]);
  const isCompactZone = compactSectionTypes.has(sectionType);

  const sectionHeader: HtmlNode[] = isCompactZone
    ? []
    : [
        {
          tag: "div",
          text: "",
          class: `${sectionType}__header`,
          style: `display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding-bottom: 16px; margin-bottom: 24px; border-bottom: ${t.borderWidth} solid ${t.border};`,
          attributes: {},
          children: [
            {
              tag: "span",
              text: plan.eyebrow || "Storefront",
              class: `${sectionType}__badge`,
              style: `padding: 3px 10px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
              attributes: {},
              children: [],
            },
            makeHeadingNode(
              "h2",
              plan.title,
              `${sectionType}__title`,
              `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH2}; line-height: ${t.lhHeading}; font-weight: 800; color: ${t.title};`,
            ),
            ...(plan.subtitle
              ? [
                  makeParagraphNode(
                    plan.subtitle,
                    `${sectionType}__subtitle`,
                    `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: ${t.lhBody}; color: ${t.text};`,
                  ),
                ]
              : []),
          ],
        },
      ];

  const container = cloneNodes(containerJson)[0];
  container.class = "container";
  container.children = [
    {
      tag: "div",
      text: "",
      class: `${sectionType}__wrap`,
      style: "position: relative; z-index: 1; width: 100%;",
      attributes:
        animPreset && animPreset !== "none" ? { "data-anim": animPreset } : {},
      children: [...sectionHeader, built.node],
    },
  ];

  const sectionChildren: HtmlNode[] = [];
  if (hasBgImage) {
    sectionChildren.push(
      makeSectionBackgroundNode({
        sectionClass: sectionType,
        theme: dualTheme,
        bgImageSrc: DEMO_POSTERS[0],
        overlayOpacity: bgOverlayOpacity,
        parallaxSpeed,
      }),
    );
  }
  sectionChildren.push(container);

  const sectionNode: HtmlNode = {
    tag: "section",
    text: "",
    class: `${sectionType} ${t.themeClass}`.trim(),
    style: `${rootPrefix}${t.rootVarsDecl} width: 100%; ${
      isCompactZone
        ? `padding: 16px 0px; background: transparent;`
        : surfaceCss
    } color: ${t.title}; font-family: ${t.fontBody}; position: relative; overflow: hidden; box-sizing: border-box;`,
    attributes: anchorId ? { id: anchorId } : {},
    children: sectionChildren,
  };

  return applySectionScopeModifiers([sectionNode, ...built.scripts], scopeUid);
}