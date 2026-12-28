import type { HtmlNode } from "@/types/HtmlNode";
import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type { ThemeConfig } from "../../themeTokens";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import {
  DEMO_POSTERS,
  DEMO_SCREENSHOTS,
  cloneChevronIcon,
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  getSectionSurfaceCss,
  makeButtonLinkNode,
  makeHeadingNode,
  makeIconNode,
  makeParagraphNode,
  makeSectionBackgroundNode,
  makeUid,
  normalizeLegacyTemplateVars,
  type SectionDisplayMode,
} from "../sections/sectionHelpers";
import { styleSliderNavArrows } from "../sections/landingBuilders";
import type {
  EcommerceAiPlan,
  EcommerceDisplayMode,
  EcommerceProductPlan,
} from "./ecommerceTypes";

import heroJson from "../../../../../public/json/sections/hero.json";
import containerJson from "../../../../../public/json/container.json";
import h1Json from "../../../../../public/json/h1.json";
import pJson from "../../../../../public/json/p.json";
import bunnerSliderJson from "../../../../../public/json/sliders/bunner-slider.json";
import cardsMoreJson from "../../../../../public/json/cards/cards-more.json";
import carouselJson from "../../../../../public/json/sliders/carousel.json";
import paginationJson from "../../../../../public/json/sections/pagination.json";
import accordionJson from "../../../../../public/json/sections/accordion.json";
import tabsJson from "../../../../../public/json/sections/tabs.json";
import fCheckJson from "../../../../../public/json/inputs/f-check.json";
import searchFJson from "../../../../../public/json/inputs/search-f.json";
import customSelectJson from "../../../../../public/json/sections/custom-select.json";

export interface EcommerceBuiltContent {
  node: HtmlNode;
  scripts: HtmlNode[];
  isStandaloneSection?: boolean;
}

const ECOM_IMAGES = [...DEMO_SCREENSHOTS, ...DEMO_POSTERS];

function parseNumericPrice(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.,]/g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function makeEcomCatalogEngineScript(): HtmlNode {
  return {
    tag: "script",
    text: `/* @component: ecom-catalog-engine */
(function () {
  if (window.__ecomCatalogEngineInit) return;
  window.__ecomCatalogEngineInit = true;

  var cartCount = 0;
  var cartTotal = 0;

  function parsePrice(str) {
    var num = parseFloat(String(str || '0').replace(/[^\\d.]/g, ''));
    return isNaN(num) ? 0 : num;
  }

  function formatMoney(num, currency) {
    var cur = currency || '$';
    var rounded = Math.round(num);
    return cur === '₽'
      ? String(rounded).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ') + ' ₽'
      : cur + String(rounded).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ');
  }

  function applyCatalogFilters() {
    var checkedCats = [];
    var checkedBrands = [];
    var inStockOnly = false;
    var onSaleOnly = false;
    var maxPrice = Infinity;

    document.querySelectorAll('.ecom-filter-input').forEach(function (inp) {
      if (inp.type === 'checkbox' && inp.checked) {
        var group = inp.getAttribute('data-filter-group') || '';
        var val = (inp.value || '').toLowerCase();
        if (group === 'category') checkedCats.push(val);
        else if (group === 'brand') checkedBrands.push(val);
        else if (val === 'in-stock') inStockOnly = true;
        else if (val === 'on-sale') onSaleOnly = true;
      }
      if (inp.type === 'range' && inp.getAttribute('data-filter-group') === 'price') {
        var pVal = parseFloat(inp.value);
        if (!isNaN(pVal)) maxPrice = pVal;
      }
    });

    var visibleCount = 0;
    document.querySelectorAll('.ecom-product-card, .ecom-product-row').forEach(function (card) {
      var cat = (card.getAttribute('data-category') || '').toLowerCase();
      var brand = (card.getAttribute('data-brand') || '').toLowerCase();
      var price = parseFloat(card.getAttribute('data-price') || '0') || 0;
      var inStock = card.getAttribute('data-in-stock') !== 'false';
      var onSale = card.getAttribute('data-on-sale') === 'true';

      var ok = true;
      if (checkedCats.length > 0 && checkedCats.indexOf(cat) === -1) ok = false;
      if (checkedBrands.length > 0 && checkedBrands.indexOf(brand) === -1) ok = false;
      if (inStockOnly && !inStock) ok = false;
      if (onSaleOnly && !onSale) ok = false;
      if (price > maxPrice) ok = false;

      card.style.display = ok ? '' : 'none';
      if (ok) visibleCount += 1;
    });

    document.querySelectorAll('.ecom-toolbar__count').forEach(function (el) {
      el.textContent = visibleCount + ' items';
    });
  }

  document.addEventListener('change', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('ecom-filter-input')) {
      if (e.target.type === 'range') {
        var box = e.target.closest('.ecom-filter__range-box');
        var valEl = box ? box.querySelector('.ecom-filter__range-val') : null;
        if (valEl) {
          var unit = e.target.getAttribute('data-unit') || '$';
          valEl.textContent = formatMoney(parseFloat(e.target.value || '0'), unit);
        }
      }
      applyCatalogFilters();
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('ecom-filter-input') && e.target.type === 'range') {
      var box = e.target.closest('.ecom-filter__range-box');
      var valEl = box ? box.querySelector('.ecom-filter__range-val') : null;
      if (valEl) {
        var unit = e.target.getAttribute('data-unit') || '$';
        valEl.textContent = formatMoney(parseFloat(e.target.value || '0'), unit);
      }
      applyCatalogFilters();
    }
  });

  document.addEventListener('click', function (e) {
    var resetBtn = e.target.closest('.ecom-filter__reset');
    if (resetBtn) {
      document.querySelectorAll('.ecom-filter-input').forEach(function (inp) {
        if (inp.type === 'checkbox') inp.checked = false;
        if (inp.type === 'range') {
          inp.value = inp.max || inp.value;
          var box = inp.closest('.ecom-filter__range-box');
          var valEl = box ? box.querySelector('.ecom-filter__range-val') : null;
          if (valEl) {
            valEl.textContent = formatMoney(parseFloat(inp.value || '0'), inp.getAttribute('data-unit') || '$');
          }
        }
      });
      applyCatalogFilters();
      return;
    }

    var catLink = e.target.closest('[data-ecom-cat-filter]');
    if (catLink) {
      e.preventDefault();
      var targetCat = (catLink.getAttribute('data-ecom-cat-filter') || 'all').toLowerCase();
      document.querySelectorAll('[data-ecom-cat-filter]').forEach(function (el) {
        el.classList.toggle('_is-active', el === catLink);
      });
      document.querySelectorAll('.ecom-filter-input[data-filter-group="category"]').forEach(function (cb) {
        cb.checked = targetCat !== 'all' && (cb.value || '').toLowerCase() === targetCat;
      });
      applyCatalogFilters();
      return;
    }

    var addBtn = e.target.closest('.ecom-add-to-cart');
    if (addBtn) {
      e.preventDefault();
      var card = addBtn.closest('[data-price]');
      var price = card ? parsePrice(card.getAttribute('data-price')) : parsePrice(addBtn.getAttribute('data-price'));
      var currency = (card && card.getAttribute('data-currency')) || addBtn.getAttribute('data-currency') || '$';
      var qtyEl = card ? card.querySelector('.ecom-qty-val') : null;
      var qty = qtyEl ? Math.max(1, parseInt(qtyEl.textContent || '1', 10) || 1) : 1;

      cartCount += qty;
      cartTotal += price * qty;

      document.querySelectorAll('.ecom-header__cart-badge').forEach(function (badge) {
        badge.textContent = cartCount + ' · ' + formatMoney(cartTotal, currency);
      });

      var orig = addBtn.getAttribute('data-orig') || addBtn.textContent || 'Add to Cart';
      addBtn.setAttribute('data-orig', orig);
      addBtn.textContent = 'Added ✓';
      setTimeout(function () { addBtn.textContent = orig; }, 1400);
      return;
    }

    var wishBtn = e.target.closest('.ecom-wish-btn');
    if (wishBtn) {
      e.preventDefault();
      var active = wishBtn.classList.toggle('_is-wished');
      wishBtn.textContent = active ? '♥' : '♡';
      return;
    }

    var qtyBtn = e.target.closest('.ecom-qty-btn');
    if (qtyBtn) {
      e.preventDefault();
      var wrap = qtyBtn.closest('.ecom-qty-box');
      var valSpan = wrap ? wrap.querySelector('.ecom-qty-val') : null;
      if (!valSpan) return;
      var cur = parseInt(valSpan.textContent || '1', 10) || 1;
      var delta = qtyBtn.getAttribute('data-delta') === '-1' ? -1 : 1;
      valSpan.textContent = String(Math.max(1, cur + delta));
      return;
    }

    var copyCoupon = e.target.closest('.ecom-copy-coupon');
    if (copyCoupon) {
      e.preventDefault();
      var code = copyCoupon.getAttribute('data-code') || copyCoupon.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(function () {});
      }
      var origLabel = copyCoupon.getAttribute('data-orig') || copyCoupon.textContent || code;
      copyCoupon.setAttribute('data-orig', origLabel);
      copyCoupon.textContent = 'Copied ✓';
      setTimeout(function () { copyCoupon.textContent = origLabel; }, 1500);
    }
  });
})();
/* @end: ecom-catalog-engine */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };
}

export function buildEcomAnnouncementBar(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
  anchorId?: string,
): HtmlNode[] {
  const t = theme.css!;
  const isCountdown = displayMode === "promo-countdown";
  const code = plan.promoCode || "SAVE15";

  const barNode: HtmlNode = {
    tag: "div",
    text: "",
    class: `ecom-announcement ${t.themeClass}`.trim(),
    style: `${t.rootVarsDecl} width: 100%; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; padding: 9px 16px; box-sizing: border-box;`,
    attributes: anchorId ? { id: anchorId } : {},
    children: [
      {
        tag: "div",
        text: "",
        class: "container",
        style:
          "max-width: 1790px; margin: 0 auto; display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; font-size: 13px;",
        attributes: {},
        children: [
          {
            tag: "span",
            text: isCountdown
              ? `⚡ ${plan.title || "Flash Sale"} — Ends in 04h : 28m : 19s`
              : `🚚 Free Express Shipping on orders over ${plan.freeShippingThreshold || "$120"} · Promo code:`,
            class: "ecom-announcement__text",
            style: "font-weight: 600;",
            attributes: {},
            children: [],
          },
          {
            tag: "button",
            text: code,
            class: "ecom-copy-coupon",
            style: `padding: 3px 10px; border-radius: ${t.radiusBtn}; border: 1px solid rgba(255,255,255,0.35); background: rgba(0,0,0,0.22); color: ${t.onPrimary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; cursor: pointer;`,
            attributes: { type: "button", "data-code": code },
            children: [],
          },
        ],
      },
    ],
  };

  return [barNode, makeEcomCatalogEngineScript()];
}

export function buildEcomHeader(params: {
  plan: EcommerceAiPlan;
  displayMode: EcommerceDisplayMode | SectionDisplayMode;
  theme: ThemeConfig;
  brandName?: string;
  navLinks?: Array<{ label: string; href: string }>;
  anchorId?: string;
}): HtmlNode[] {
  const {
    plan,
    displayMode,
    theme,
    brandName,
    navLinks,
    anchorId = "top",
  } = params;
  const t = theme.css!;
  const isMinimal = displayMode === "ecom-header-minimal";
  const scripts: HtmlNode[] = [makeEcomCatalogEngineScript()];

  const searchNodes = cloneNodes(searchFJson);
  const searchBox = normalizeLegacyTemplateVars(
    searchNodes.find((n) => n.tag !== "script")!,
    theme,
  );
  scripts.push(...searchNodes.filter((n) => n.tag === "script"));

  const searchId = makeUid("ecom-search");
  searchBox.class = "ecom-header__search search-slot";
  searchBox.style =
    "position: relative; flex: 1 1 260px; max-width: 440px; min-width: 180px; box-sizing: border-box; @media (max-width: 767px) { display: none; }";
  const sInput = findNodeByClass(searchBox.children || [], "field-t-input");
  const sLabel = findNodeByClass(searchBox.children || [], "field-t-label");
  if (sInput) {
    sInput.attributes = {
      ...(sInput.attributes || {}),
      id: searchId,
      placeholder: " ",
      type: "search",
    };
  }
  if (sLabel) {
    sLabel.text = "Search products, brands, SKU...";
    sLabel.attributes = { ...(sLabel.attributes || {}), for: searchId };
  }

  const container = cloneNodes(containerJson)[0];
  container.class = "container";

  const navItems = (
    navLinks && navLinks.length > 0
      ? navLinks
      : [
          { label: "Catalog", href: "#catalog" },
          { label: "Deals", href: "#deals" },
          { label: "Cart", href: "#cart" },
        ]
  ).slice(0, 4);

  container.children = [
    {
      tag: "div",
      text: "",
      class: "ecom-header__wrap",
      style:
        "display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 14px 0; flex-wrap: wrap;",
      attributes: {},
      children: [
        {
          tag: "div",
          text: "",
          class: "ecom-header__brand-row",
          style: "display: flex; align-items: center; gap: 14px; flex-shrink: 0;",
          attributes: {},
          children: [
            {
              tag: "a",
              text: brandName || "VoltGear",
              class: "ecom-header__logo",
              style: `display: inline-flex; align-items: center; gap: 8px; text-decoration: none; font-family: ${t.fontDisplay}; font-size: 20px; font-weight: 800; color: ${t.title};`,
              attributes: { href: "#top" },
              children: [],
            },
            ...(!isMinimal
              ? [
                  {
                    tag: "a",
                    text: "☰ Catalog",
                    class: "ecom-header__cat-btn",
                    style: `display: inline-flex; align-items: center; padding: 8px 14px; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: 13px; font-weight: 700; text-decoration: none;`,
                    attributes: { href: "#catalog" },
                    children: [],
                  },
                ]
              : []),
          ],
        },
        ...(isMinimal
          ? [
              {
                tag: "nav",
                text: "",
                class: "ecom-header__nav",
                style: "display: flex; align-items: center; gap: 20px;",
                attributes: {},
                children: navItems.map((n) => ({
                  tag: "a",
                  text: n.label,
                  class: "ecom-header__nav-link",
                  style: `text-decoration: none; font-size: 14px; font-weight: 600; color: ${t.title}; &:hover { color: ${t.primary}; }`,
                  attributes: { href: n.href },
                  children: [],
                })),
              },
            ]
          : [searchBox]),
        {
          tag: "div",
          text: "",
          class: "ecom-header__actions",
          style: "display: flex; align-items: center; gap: 10px; flex-shrink: 0;",
          attributes: {},
          children: [
            {
              tag: "a",
              text: "♡ Wishlist",
              class: "ecom-header__wish",
              style: `padding: 8px 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.title}; text-decoration: none; font-size: 12px; font-weight: 600;`,
              attributes: { href: "#wishlist" },
              children: [],
            },
            {
              tag: "a",
              text: `0 · ${plan.currency || "$"}0`,
              class: "ecom-header__cart-badge",
              style: `padding: 8px 14px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.primary}; background: ${t.accentSubtle}; color: ${t.primary}; text-decoration: none; font-family: ${t.fontMono}; font-size: 12px; font-weight: 800;`,
              attributes: { href: "#cart" },
              children: [],
            },
          ],
        },
      ],
    },
  ];

  const headerNode: HtmlNode = {
    tag: "header",
    text: "",
    class: `ecom-header site-header ${t.themeClass}`.trim(),
    style: `${t.rootVarsDecl} width: 100%; background: ${t.surface}; border-bottom: ${t.borderWidth} solid ${t.border}; position: sticky; top: 0; z-index: 4000; font-family: ${t.fontBody}; box-sizing: border-box;`,
    attributes: { id: anchorId },
    children: [container],
  };

  return [headerNode, ...scripts];
}

export function buildEcomHeroSection(params: {
  plan: EcommerceAiPlan;
  theme: ThemeConfig;
  displayMode: EcommerceDisplayMode | SectionDisplayMode;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
  parallaxSpeed?: number;
}): HtmlNode[] {
  const {
    plan,
    theme,
    displayMode,
    anchorId = "hero",
    surfaceTone = "base",
    density = "rich",
    hasBgImage = false,
    bgOverlayOpacity = 0.86,
    parallaxSpeed = 0,
  } = params;
  const t = theme.css!;
  const scripts: HtmlNode[] = [makeEcomCatalogEngineScript()];

  if (displayMode === "hero-slider-collection") {
    const rawSlider = cloneNodes(bunnerSliderJson);
    const sliderRoot = normalizeLegacyTemplateVars(
      rawSlider.find((n) => n.tag !== "script")!,
      theme,
    );
    scripts.push(...rawSlider.filter((n) => n.tag === "script"));
    sliderRoot.class = `ecom-hero__slider bunner-slider ${t.themeClass}`.trim();
    sliderRoot.attributes = { id: anchorId };
    styleSliderNavArrows(sliderRoot, theme, "ecom-hero-slider");
    return [sliderRoot, ...scripts];
  }

  const root = cloneNodes(heroJson)[0];
  const container = cloneNodes(containerJson)[0];
  const lead = plan.products[0];
  const surfaceCss = getSectionSurfaceCss(surfaceTone, density, theme);

  root.class = `ecom-hero hero ${t.themeClass}`.trim();
  root.attributes = { id: anchorId };
  root.style = `${t.rootVarsDecl} width: 100%; min-height: 460px; ${surfaceCss} color: ${t.title}; font-family: ${t.fontBody}; display: flex; align-items: center; position: relative; overflow: hidden; box-sizing: border-box;`;

  const h1 = cloneNodes(h1Json)[0];
  h1.text = plan.title;
  h1.class = "ecom-hero__title";
  h1.style = `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeDisplay}; line-height: 1.08; font-weight: 800; color: ${t.title}; @media (max-width: 767px) { font-size: ${t.sizeH1}; }`;

  const sub = cloneNodes(pJson)[0];
  sub.text = plan.subtitle;
  sub.class = "ecom-hero__subtitle";
  sub.style = `margin: 0; max-width: 580px; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; line-height: ${t.lhBody}; color: ${t.text};`;

  const copyCol: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-hero__copy",
    style:
      "display: flex; flex-direction: column; align-items: flex-start; gap: 16px;",
    attributes: {},
    children: [
      {
        tag: "span",
        text: plan.eyebrow || "New Collection",
        class: "ecom-hero__badge",
        style: `padding: 4px 12px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
        attributes: {},
        children: [],
      },
      h1,
      sub,
      {
        tag: "div",
        text: "",
        class: "ecom-hero__actions",
        style: "display: flex; flex-wrap: wrap; gap: 12px;",
        attributes: {},
        children: [
          makeButtonLinkNode(
            plan.primaryButtonLabel || "Shop Collection",
            plan.primaryButtonHref || "#catalog",
            "ecom-hero__btn-primary",
            "primary",
            theme,
          ),
          makeButtonLinkNode(
            plan.secondaryButtonLabel || "Flash Deals",
            plan.secondaryButtonHref || "#deals",
            "ecom-hero__btn-secondary",
            "secondary",
            theme,
          ),
        ],
      },
    ],
  };

  const dealCard: HtmlNode | null =
    lead && displayMode !== "hero-full-editorial"
      ? {
          tag: "div",
          text: "",
          class: "ecom-hero__deal-card ecom-product-card",
          style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden; box-shadow: ${t.shadow}; display: flex; flex-direction: column;`,
          attributes: {
            "data-price": String(parseNumericPrice(lead.price)),
            "data-currency": plan.currency || "$",
          },
          children: [
            {
              tag: "div",
              text: "",
              class: "ecom-hero__deal-media",
              style: `position: relative; height: 220px; background: ${t.surfaceAlt}; overflow: hidden;`,
              attributes: {},
              children: [
                {
                  tag: "img",
                  text: "",
                  class: "ecom-hero__deal-img",
                  style:
                    "width: 100%; height: 100%; object-fit: cover; display: block;",
                  attributes: { src: ECOM_IMAGES[0], alt: lead.title },
                  children: [],
                },
                ...(lead.discountBadge
                  ? [
                      {
                        tag: "span",
                        text: lead.discountBadge,
                        class: "ecom-hero__deal-badge",
                        style: `position: absolute; top: 12px; left: 12px; padding: 4px 10px; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
              ],
            },
            {
              tag: "div",
              text: "",
              class: "ecom-hero__deal-body",
              style:
                "padding: 18px 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px;",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: "",
                  class: "ecom-hero__deal-info",
                  style: "display: flex; flex-direction: column; gap: 4px;",
                  attributes: {},
                  children: [
                    makeHeadingNode(
                      "h3",
                      lead.title,
                      "ecom-hero__deal-title",
                      `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; font-weight: 700; color: ${t.title};`,
                    ),
                    {
                      tag: "div",
                      text: `${lead.price}${lead.oldPrice ? `  (was ${lead.oldPrice})` : ""}`,
                      class: "ecom-hero__deal-price",
                      style: `font-family: ${t.fontMono}; font-size: 14px; font-weight: 800; color: ${t.primary};`,
                      attributes: {},
                      children: [],
                    },
                  ],
                },
                {
                  tag: "button",
                  text: lead.ctaLabel || "Add",
                  class: "ecom-add-to-cart",
                  style: `padding: 10px 18px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: 13px; font-weight: 700; cursor: pointer; flex-shrink: 0;`,
                  attributes: { type: "button" },
                  children: [],
                },
              ],
            },
          ],
        }
      : null;

  container.class = "container";
  container.children = [
    {
      tag: "div",
      text: "",
      class: "ecom-hero__wrap",
      style: dealCard
        ? "position: relative; z-index: 2; display: grid; grid-template-columns: minmax(280px, 1.15fr) minmax(280px, 0.85fr); gap: 36px; align-items: center; @media (max-width: 1023px) { grid-template-columns: 1fr; }"
        : "position: relative; z-index: 2; max-width: 780px;",
      attributes: {},
      children: dealCard ? [copyCol, dealCard] : [copyCol],
    },
  ];

  root.children = hasBgImage
    ? [
        makeSectionBackgroundNode({
          sectionClass: "ecom-hero",
          theme,
          bgImageSrc: DEMO_POSTERS[0],
          overlayOpacity: bgOverlayOpacity,
          parallaxSpeed,
        }),
        container,
      ]
    : [container];

  return [root, ...scripts];
}

export function buildEcomFilterSidebarContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const groups = plan.filterGroups || [];
  const scripts: HtmlNode[] = [makeEcomCatalogEngineScript()];

  const rawAccordion = cloneNodes(accordionJson);
  const accContainer = normalizeLegacyTemplateVars(
    rawAccordion.find((n) => n.tag !== "script")!,
    theme,
  );
  scripts.push(...rawAccordion.filter((n) => n.tag === "script"));

  const rawCheck = cloneNodes(fCheckJson);
  scripts.push(...rawCheck.filter((n) => n.tag === "script"));

  const tplAcc = accContainer.children?.[0];
  accContainer.class = "accordion-container ecom-filter__groups";
  accContainer.style =
    "width: 100%; display: flex; flex-direction: column; gap: 10px;";

  if (tplAcc) {
    accContainer.children = groups.map((group) => {
      const itemNode = cloneNodes([tplAcc])[0];
      itemNode.class = "accordion _is-active";
      itemNode.style = `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden; &._is-active > .accordion-content { grid-template-rows: 1fr !important; opacity: 1; }`;

      const header = findNodeByClass(
        itemNode.children || [],
        "accordion-header",
      );
      if (header) {
        header.text = group.title;
        header.style = `cursor: pointer; display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; font-family: ${t.fontDisplay}; font-size: 13px; font-weight: 700; color: ${t.title};`;
        header.children = [cloneChevronIcon(15, "svg-wrapper")];
      }

      const body = findNodeByClass(itemNode.children || [], "accordion-body");
      if (body) {
        body.style =
          "padding: 0 14px 14px; display: flex; flex-direction: column; gap: 8px;";
        if (group.kind === "range") {
          const maxVal = group.max ?? 350;
          const minVal = group.min ?? 0;
          const unit = group.unit || plan.currency || "$";
          body.children = [
            {
              tag: "div",
              text: "",
              class: "ecom-filter__range-box",
              style: "display: flex; flex-direction: column; gap: 6px;",
              attributes: {},
              children: [
                {
                  tag: "div",
                  text: "",
                  class: "ecom-filter__range-head",
                  style:
                    "display: flex; justify-content: space-between; font-size: 12px;",
                  attributes: {},
                  children: [
                    {
                      tag: "span",
                      text: `Min ${minVal}`,
                      class: "ecom-filter__range-min",
                      style: `color: ${t.text}; font-family: ${t.fontMono}; font-size: 11px;`,
                      attributes: {},
                      children: [],
                    },
                    {
                      tag: "span",
                      text: unit === "₽" ? `${maxVal} ₽` : `${unit}${maxVal}`,
                      class: "ecom-filter__range-val",
                      style: `color: ${t.primary}; font-family: ${t.fontMono}; font-size: 12px; font-weight: 700;`,
                      attributes: {},
                      children: [],
                    },
                  ],
                },
                {
                  tag: "input",
                  text: "",
                  class: "ecom-filter-input ecom-filter__range",
                  style: `width: 100%; accent-color: ${t.primary}; cursor: pointer;`,
                  attributes: {
                    type: "range",
                    min: String(minVal),
                    max: String(maxVal),
                    step: String(group.step ?? 10),
                    value: String(maxVal),
                    "data-filter-group": "price",
                    "data-unit": unit,
                  },
                  children: [],
                },
              ],
            },
          ];
        } else if (group.kind === "swatch") {
          body.children = [
            {
              tag: "div",
              text: "",
              class: "ecom-filter__swatches",
              style: "display: flex; flex-wrap: wrap; gap: 8px;",
              attributes: {},
              children: group.options.map((opt) => ({
                tag: "label",
                text: "",
                class: "ecom-filter__swatch",
                style:
                  "display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; border-radius: 999px; border: 1px solid " +
                  t.border +
                  "; font-size: 11px; cursor: pointer;",
                attributes: {},
                children: [
                  {
                    tag: "input",
                    text: "",
                    class: "ecom-filter-input",
                    style: "margin: 0; accent-color: " + t.primary + ";",
                    attributes: {
                      type: "checkbox",
                      value: opt.value,
                      "data-filter-group": group.id,
                      ...(opt.checked ? { checked: "checked" } : {}),
                    },
                    children: [],
                  },
                  {
                    tag: "span",
                    text: "",
                    class: "ecom-filter__dot",
                    style: `width: 10px; height: 10px; border-radius: 50%; background: ${opt.swatchColor || t.primary}; display: inline-block;`,
                    attributes: {},
                    children: [],
                  },
                  {
                    tag: "span",
                    text: opt.label,
                    class: "ecom-filter__lbl",
                    style: `color: ${t.title};`,
                    attributes: {},
                    children: [],
                  },
                ],
              })),
            },
          ];
        } else {
          body.children = group.options.map((opt) => {
            const checkNode = normalizeLegacyTemplateVars(
              cloneNodes(fCheckJson).find((n) => n.tag !== "script")!,
              theme,
            );
            const uid = makeUid(`cb-${group.id}`);
            const native = findNodeByClass(
              checkNode.children || [],
              "input-check-native",
            );
            const lbl = findNodeByClass(
              checkNode.children || [],
              "input-check-label",
            );
            if (native) {
              native.class = "input-check-native ecom-filter-input";
              native.attributes = {
                id: uid,
                type: "checkbox",
                value: opt.value,
                "data-filter-group": group.id,
                ...(opt.checked ? { checked: "checked" } : {}),
              };
            }
            if (lbl) {
              lbl.text =
                typeof opt.count === "number"
                  ? `${opt.label} (${opt.count})`
                  : opt.label;
              lbl.attributes = { for: uid };
            }
            return checkNode;
          });
        }
      }

      return itemNode;
    });
  }

  const sidebarWrap: HtmlNode = {
    tag: "aside",
    text: "",
    class: "ecom-filter-sidebar",
    style: `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 18px; display: flex; flex-direction: column; gap: 14px; box-shadow: ${t.shadow}; box-sizing: border-box;`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-filter-sidebar__head",
        style: `display: flex; align-items: center; justify-content: space-between; padding-bottom: 10px; border-bottom: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: [
          makeHeadingNode(
            "h3",
            plan.title || "Filters",
            "ecom-filter-sidebar__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: 16px; font-weight: 700; color: ${t.title};`,
          ),
          {
            tag: "button",
            text: "Reset",
            class: "ecom-filter__reset",
            style: `background: transparent; border: none; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; cursor: pointer;`,
            attributes: { type: "button" },
            children: [],
          },
        ],
      },
      accContainer,
    ],
  };

  return { node: sidebarWrap, scripts };
}

export function buildEcomCategorySidebarContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const catGroup = plan.filterGroups?.find((g) => g.id === "category");
  const options = catGroup?.options || [
    { label: "Audio", value: "audio", count: 42 },
    { label: "Keyboards", value: "keyboards", count: 28 },
    { label: "Accessories", value: "accessories", count: 19 },
    { label: "Lighting", value: "lighting", count: 14 },
  ];

  const treeNode: HtmlNode = {
    tag: "aside",
    text: "",
    class: "ecom-cat-sidebar",
    style: `width: 100%; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 16px; display: flex; flex-direction: column; gap: 6px; box-sizing: border-box;`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "Departments",
        class: "ecom-cat-sidebar__head",
        style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: ${t.primary}; padding: 4px 8px 10px; border-bottom: ${t.borderWidth} solid ${t.border}; margin-bottom: 4px;`,
        attributes: {},
        children: [],
      },
      {
        tag: "a",
        text: `All Products (${plan.totalItemsCount ?? 103})`,
        class: "ecom-cat-sidebar__link _is-active",
        style: `display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-radius: ${t.radiusBtn}; text-decoration: none; font-size: 13px; font-weight: 600; color: ${t.title}; transition: background 0.15s ease; &._is-active, &:hover { background: ${t.accentSubtle}; color: ${t.primary}; }`,
        attributes: { href: "#catalog", "data-ecom-cat-filter": "all" },
        children: [],
      },
      ...options.map((opt) => ({
        tag: "a",
        text: "",
        class: "ecom-cat-sidebar__link",
        style: `display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-radius: ${t.radiusBtn}; text-decoration: none; font-size: 13px; font-weight: 500; color: ${t.title}; transition: background 0.15s ease; &._is-active, &:hover { background: ${t.accentSubtle}; color: ${t.primary}; }`,
        attributes: { href: "#catalog", "data-ecom-cat-filter": opt.value },
        children: [
          {
            tag: "span",
            text: opt.label,
            class: "ecom-cat-sidebar__name",
            style: "",
            attributes: {},
            children: [],
          },
          ...(typeof opt.count === "number"
            ? [
                {
                  tag: "span",
                  text: String(opt.count),
                  class: "ecom-cat-sidebar__cnt",
                  style: `font-family: ${t.fontMono}; font-size: 11px; color: ${t.text};`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
        ],
      })),
    ],
  };

  return { node: treeNode, scripts: [makeEcomCatalogEngineScript()] };
}

export function buildEcomCatalogToolbarContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const scripts: HtmlNode[] = [makeEcomCatalogEngineScript()];
  const crumbs = plan.breadcrumbs || ["Home", "Catalog", "All Products"];

  const pagRoot = cloneNodes(paginationJson)[0];
  const sepTpl = findNodeByClass(
    pagRoot.children || [],
    "pagination__separator",
  );
  pagRoot.class = "ecom-toolbar__crumbs pagination";
  pagRoot.style = `display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-family: ${t.fontMono}; font-size: 12px; color: ${t.text};`;

  const crumbChildren: HtmlNode[] = [];
  crumbs.forEach((c, idx) => {
    const isLast = idx === crumbs.length - 1;
    crumbChildren.push({
      tag: "a",
      text: c,
      class: isLast
        ? "pagination__link pagination__link--current"
        : "pagination__link",
      style: isLast
        ? `text-decoration: none; color: ${t.primary}; font-weight: 700;`
        : `text-decoration: none; color: ${t.text};`,
      attributes: { href: isLast ? "#!" : "#catalog" },
      children: [],
    });
    if (!isLast && sepTpl) {
      crumbChildren.push(cloneNodes([sepTpl])[0]);
    }
  });
  pagRoot.children = crumbChildren;

  if (displayMode === "toolbar-breadcrumbs-only") {
    return { node: pagRoot, scripts };
  }

  const selectNodes = cloneNodes(customSelectJson);
  const sortSelect = normalizeLegacyTemplateVars(
    selectNodes.find((n) => n.tag !== "script")!,
    theme,
  );
  scripts.push(...selectNodes.filter((n) => n.tag === "script"));
  sortSelect.style =
    "position: relative; width: 190px; min-width: 160px; flex-shrink: 0;";
  const sortList = findNodeByClass(
    sortSelect.children || [],
    "dropdown-list",
  );
  const sortBtnSpan = findNodeByTag(
    findNodeByClass(sortSelect.children || [], "dropdown-button")?.children ||
      [],
    "span",
  );
  const sortOpts = plan.sortOptions || [
    "Featured",
    "Price: Low to High",
    "Top Rated",
  ];
  if (sortBtnSpan) sortBtnSpan.text = sortOpts[0];
  if (sortList && sortList.children?.[0]) {
    const tplOpt = cloneNodes([sortList.children[0]])[0];
    sortList.children = sortOpts.map((opt, idx) => {
      const li = cloneNodes([tplOpt])[0];
      li.text = opt;
      li.class =
        idx === 0 ? "dropdown-list__item _is-selected" : "dropdown-list__item";
      li.attributes = { "data-value": opt };
      return li;
    });
  }

  const bar: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-toolbar",
    style: "width: 100%; display: flex; flex-direction: column; gap: 12px;",
    attributes: {},
    children: [
      pagRoot,
      {
        tag: "div",
        text: "",
        class: "ecom-toolbar__bar",
        style: `display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 12px 18px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius};`,
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-toolbar__left",
            style:
              "display: flex; align-items: center; gap: 10px; flex-wrap: wrap;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: `${plan.products.length} items`,
                class: "ecom-toolbar__count",
                style: `font-family: ${t.fontMono}; font-size: 12px; font-weight: 700; color: ${t.title};`,
                attributes: {},
                children: [],
              },
              ...(plan.filterGroups?.[0]?.options.slice(0, 3) || []).map(
                (opt) => ({
                  tag: "button",
                  text: opt.label,
                  class: "ecom-toolbar__chip",
                  style: `padding: 4px 10px; border-radius: 999px; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.title}; font-size: 11px; font-weight: 600; cursor: pointer; &._is-active, &:hover { border-color: ${t.primary}; color: ${t.primary}; }`,
                  attributes: { type: "button", "data-ecom-cat-filter": opt.value },
                  children: [],
                }),
              ),
            ],
          },
          sortSelect,
        ],
      },
    ],
  };

  return { node: bar, scripts };
}

export function buildEcomTopFilterBarContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const catOptions = plan.filterGroups?.[0]?.options || [];

  const bar: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-top-filters",
    style: `display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 14px 18px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius};`,
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-top-filters__pills",
        style:
          "display: flex; align-items: center; gap: 8px; flex-wrap: wrap;",
        attributes: {},
        children: [
          {
            tag: "button",
            text: "All",
            class: "ecom-top-filters__btn _is-active",
            style: `padding: 7px 14px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.title}; font-size: 12px; font-weight: 600; cursor: pointer; &._is-active, &:hover { background: ${t.primary}; border-color: ${t.primary}; color: ${t.onPrimary}; }`,
            attributes: { type: "button", "data-ecom-cat-filter": "all" },
            children: [],
          },
          ...catOptions.map((opt) => ({
            tag: "button",
            text: `${opt.label}${opt.count ? ` (${opt.count})` : ""}`,
            class: "ecom-top-filters__btn",
            style: `padding: 7px 14px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.surfaceAlt}; color: ${t.title}; font-size: 12px; font-weight: 600; cursor: pointer; &._is-active, &:hover { background: ${t.primary}; border-color: ${t.primary}; color: ${t.onPrimary}; }`,
            attributes: { type: "button", "data-ecom-cat-filter": opt.value },
            children: [],
          })),
        ],
      },
      {
        tag: "button",
        text: "Reset Filters",
        class: "ecom-filter__reset",
        style: `padding: 7px 12px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: transparent; color: ${t.text}; font-family: ${t.fontMono}; font-size: 11px; cursor: pointer;`,
        attributes: { type: "button" },
        children: [],
      },
    ],
  };

  return { node: bar, scripts: [makeEcomCatalogEngineScript()] };
}

function buildSingleProductCard(
  product: EcommerceProductPlan,
  idx: number,
  currency: string,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const numPrice = parseNumericPrice(product.price);
  const imgSrc =
    ECOM_IMAGES[(product.imageIndex ?? idx) % ECOM_IMAGES.length];

  return {
    tag: "article",
    text: "",
    class: "ecom-product-card",
    style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden; display: flex; flex-direction: column; box-shadow: ${t.shadow}; transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }`,
    attributes: {
      "data-category": (product.category || "").toLowerCase(),
      "data-brand": (product.brand || "").toLowerCase(),
      "data-price": String(numPrice),
      "data-currency": currency,
      "data-in-stock": product.inStock === false ? "false" : "true",
      "data-on-sale": product.oldPrice ? "true" : "false",
    },
    children: [
      {
        tag: "div",
        text: "",
        class: "ecom-product-card__media",
        style: `position: relative; height: 210px; background: ${t.surfaceAlt}; overflow: hidden; border-bottom: ${t.borderWidth} solid ${t.border};`,
        attributes: {},
        children: [
          {
            tag: "img",
            text: "",
            class: "ecom-product-card__img",
            style:
              "width: 100%; height: 100%; object-fit: cover; display: block;",
            attributes: { src: imgSrc, alt: product.title },
            children: [],
          },
          ...(product.discountBadge || product.badge
            ? [
                {
                  tag: "span",
                  text: product.discountBadge || product.badge || "",
                  class: "ecom-product-card__badge",
                  style: `position: absolute; top: 10px; left: 10px; padding: 3px 9px; border-radius: ${t.radiusBtn}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 800;`,
                  attributes: {},
                  children: [],
                },
              ]
            : []),
          {
            tag: "button",
            text: "♡",
            class: "ecom-wish-btn",
            style:
              "position: absolute; top: 10px; right: 10px; width: 30px; height: 30px; border-radius: 50%; border: none; background: rgba(0,0,0,0.55); color: #ffffff; cursor: pointer; font-size: 14px; display: inline-flex; align-items: center; justify-content: center;",
            attributes: { type: "button", "aria-label": "Save to wishlist" },
            children: [],
          },
        ],
      },
      {
        tag: "div",
        text: "",
        class: "ecom-product-card__body",
        style:
          "padding: 18px; display: flex; flex-direction: column; gap: 8px; flex: 1;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-product-card__meta",
            style:
              "display: flex; align-items: center; justify-content: space-between; gap: 8px; font-family: " +
              t.fontMono +
              "; font-size: 11px;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: product.brand || product.category,
                class: "ecom-product-card__brand",
                style: `color: ${t.text};`,
                attributes: {},
                children: [],
              },
              ...(product.rating
                ? [
                    {
                      tag: "span",
                      text: `★ ${product.rating}${product.reviewCount ? ` (${product.reviewCount})` : ""}`,
                      class: "ecom-product-card__rating",
                      style: `color: ${t.warning}; font-weight: 700;`,
                      attributes: {},
                      children: [],
                    },
                  ]
                : []),
            ],
          },
          makeHeadingNode(
            "h3",
            product.title,
            "ecom-product-card__title",
            `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeH3}; line-height: 1.25; font-weight: 700; color: ${t.title};`,
          ),
          makeParagraphNode(
            product.description,
            "ecom-product-card__desc",
            `margin: 0; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; line-height: 1.45; color: ${t.text};`,
          ),
          ...(product.colors && product.colors.length > 0
            ? [
                {
                  tag: "div",
                  text: "",
                  class: "ecom-product-card__swatches",
                  style:
                    "display: flex; align-items: center; gap: 6px; padding-top: 2px;",
                  attributes: {},
                  children: product.colors.slice(0, 4).map((c) => ({
                    tag: "span",
                    text: "",
                    class: "ecom-product-card__dot",
                    style: `width: 12px; height: 12px; border-radius: 50%; background: ${c}; border: 1px solid ${t.border}; display: inline-block;`,
                    attributes: {},
                    children: [],
                  })),
                },
              ]
            : []),
          {
            tag: "div",
            text: "",
            class: "ecom-product-card__foot",
            style: `margin-top: auto; padding-top: 12px; border-top: ${t.borderWidth} solid ${t.border}; display: flex; align-items: center; justify-content: space-between; gap: 10px;`,
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "ecom-product-card__prices",
                style: "display: flex; align-items: baseline; gap: 6px;",
                attributes: {},
                children: [
                  {
                    tag: "span",
                    text: product.price,
                    class: "ecom-product-card__price",
                    style: `font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 800; color: ${t.primary};`,
                    attributes: {},
                    children: [],
                  },
                  ...(product.oldPrice
                    ? [
                        {
                          tag: "span",
                          text: product.oldPrice,
                          class: "ecom-product-card__old",
                          style: `font-size: 12px; text-decoration: line-through; color: ${t.text};`,
                          attributes: {},
                          children: [],
                        },
                      ]
                    : []),
                ],
              },
              {
                tag: "button",
                text: product.ctaLabel || "Add to Cart",
                class: "ecom-add-to-cart",
                style: `padding: 8px 14px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: 12px; font-weight: 700; cursor: pointer; transition: background 0.2s ease; &:hover { background: ${t.primaryHover}; }`,
                attributes: { type: "button" },
                children: [],
              },
            ],
          },
        ],
      },
    ],
  };
}

export function buildEcomProductGridContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const currency = plan.currency || "$";
  const products = plan.products.slice(0, 9);

  if (displayMode === "grid-load-more") {
    const rawMore = cloneNodes(cardsMoreJson);
    const root = normalizeLegacyTemplateVars(
      rawMore.find((n) => n.tag !== "script")!,
      theme,
    );
    const scripts = [
      ...rawMore.filter((n) => n.tag === "script"),
      makeEcomCatalogEngineScript(),
    ];
    root.class = `cards-more ecom-grid-more ${t.themeClass}`.trim();
    const listEl = findNodeByClass(root.children || [], "cards-more__list");
    if (listEl) {
      listEl.children = products.map((p, idx) => {
        const card = buildSingleProductCard(p, idx, currency, theme);
        card.class =
          idx >= 6
            ? "ecom-product-card card-more _is-hidden"
            : "ecom-product-card card-more";
        return card;
      });
    }
    return { node: root, scripts, isStandaloneSection: true };
  }

  const minWidth =
    displayMode === "grid-4col-compact"
      ? "185px"
      : displayMode === "grid-2col-editorial"
        ? "320px"
        : "215px";

  const grid: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-product-grid",
    style: `display: grid; grid-template-columns: repeat(auto-fit, minmax(min(${minWidth}, 100%), 1fr)); gap: 20px; width: 100%;`,
    attributes: {},
    children: products.map((p, idx) =>
      buildSingleProductCard(p, idx, currency, theme),
    ),
  };

  return { node: grid, scripts: [makeEcomCatalogEngineScript()] };
}

export function buildEcomProductListContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const currency = plan.currency || "$";
  const isSpecCards = displayMode === "list-spec-cards";

  const listNode: HtmlNode = {
    tag: "div",
    text: "",
    class: "ecom-product-list",
    style: "display: flex; flex-direction: column; gap: 14px; width: 100%;",
    attributes: {},
    children: plan.products.slice(0, 6).map((product, idx) => {
      const numPrice = parseNumericPrice(product.price);
      const imgSrc =
        ECOM_IMAGES[(product.imageIndex ?? idx) % ECOM_IMAGES.length];
      return {
        tag: "article",
        text: "",
        class: "ecom-product-row",
        style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; box-sizing: border-box;`,
        attributes: {
          "data-category": (product.category || "").toLowerCase(),
          "data-brand": (product.brand || "").toLowerCase(),
          "data-price": String(numPrice),
          "data-currency": currency,
          "data-in-stock": product.inStock === false ? "false" : "true",
          "data-on-sale": product.oldPrice ? "true" : "false",
        },
        children: [
          {
            tag: "div",
            text: "",
            class: "ecom-product-row__left",
            style:
              "display: flex; align-items: center; gap: 16px; flex: 1 1 280px;",
            attributes: {},
            children: [
              {
                tag: "img",
                text: "",
                class: "ecom-product-row__img",
                style: `width: ${isSpecCards ? "88px" : "72px"}; height: ${isSpecCards ? "88px" : "72px"}; border-radius: calc(${t.radius} * 0.6); object-fit: cover; border: ${t.borderWidth} solid ${t.border}; flex-shrink: 0;`,
                attributes: { src: imgSrc, alt: product.title },
                children: [],
              },
              {
                tag: "div",
                text: "",
                class: "ecom-product-row__info",
                style: "display: flex; flex-direction: column; gap: 5px;",
                attributes: {},
                children: [
                  {
                    tag: "span",
                    text: [
                      product.sku ? `SKU: ${product.sku}` : "",
                      product.stockLabel || "In Stock",
                    ]
                      .filter(Boolean)
                      .join(" · "),
                    class: "ecom-product-row__sku",
                    style: `font-family: ${t.fontMono}; font-size: 11px; font-weight: 700; color: ${t.primary};`,
                    attributes: {},
                    children: [],
                  },
                  makeHeadingNode(
                    "h3",
                    product.title,
                    "ecom-product-row__title",
                    `margin: 0; font-family: ${t.fontDisplay}; font-size: ${t.sizeBody}; font-weight: 700; color: ${t.title};`,
                  ),
                  makeParagraphNode(
                    product.description,
                    "ecom-product-row__desc",
                    `margin: 0; font-family: ${t.fontBody}; font-size: 12px; color: ${t.text};`,
                  ),
                  ...(isSpecCards &&
                  Array.isArray(product.specs) &&
                  product.specs.length > 0
                    ? [
                        {
                          tag: "div",
                          text: "",
                          class: "ecom-product-row__specs",
                          style:
                            "display: flex; flex-wrap: wrap; gap: 6px; padding-top: 4px;",
                          attributes: {},
                          children: product.specs.slice(0, 3).map((sp) => ({
                            tag: "span",
                            text: `${sp.label}: ${sp.value}`,
                            class: "ecom-product-row__spec-chip",
                            style: `padding: 2px 8px; border-radius: ${t.radiusBtn}; background: ${t.surfaceAlt}; border: ${t.borderWidth} solid ${t.border}; font-family: ${t.fontMono}; font-size: 10px; color: ${t.text};`,
                            attributes: {},
                            children: [],
                          })),
                        },
                      ]
                    : []),
                ],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "ecom-product-row__actions",
            style:
              "display: flex; align-items: center; gap: 12px; flex-shrink: 0;",
            attributes: {},
            children: [
              {
                tag: "span",
                text: product.price,
                class: "ecom-product-row__price",
                style: `font-family: ${t.fontDisplay}; font-size: 18px; font-weight: 800; color: ${t.title};`,
                attributes: {},
                children: [],
              },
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
                tag: "button",
                text: product.ctaLabel || "Add",
                class: "ecom-add-to-cart",
                style: `padding: 9px 16px; border-radius: ${t.radiusBtn}; border: none; background: ${t.primary}; color: ${t.onPrimary}; font-size: 12px; font-weight: 700; cursor: pointer;`,
                attributes: { type: "button" },
                children: [],
              },
            ],
          },
        ],
      };
    }),
  };

  return { node: listNode, scripts: [makeEcomCatalogEngineScript()] };
}

export function buildEcomCategoryGridContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const catOptions = plan.filterGroups?.[0]?.options || [
    { label: "Audio", value: "audio", count: 42 },
    { label: "Keyboards", value: "keyboards", count: 28 },
    { label: "Accessories", value: "accessories", count: 19 },
    { label: "Lighting", value: "lighting", count: 14 },
  ];

  if (displayMode === "category-pills") {
    return {
      node: {
        tag: "div",
        text: "",
        class: "ecom-cat-pills",
        style: "display: flex; flex-wrap: wrap; gap: 10px; width: 100%;",
        attributes: {},
        children: catOptions.map((opt) => ({
          tag: "a",
          text: `${opt.label}${opt.count ? ` · ${opt.count}` : ""}`,
          class: "ecom-cat-pill",
          style: `padding: 9px 16px; border-radius: 999px; background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; color: ${t.title}; text-decoration: none; font-size: 13px; font-weight: 600; &:hover { border-color: ${t.primary}; color: ${t.primary}; }`,
          attributes: { href: "#catalog", "data-ecom-cat-filter": opt.value },
          children: [],
        })),
      },
      scripts: [makeEcomCatalogEngineScript()],
    };
  }

  const isBento = displayMode === "category-bento";

  return {
    node: {
      tag: "div",
      text: "",
      class: "ecom-cat-grid",
      style: isBento
        ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; width: 100%; @media (max-width: 900px) { grid-template-columns: repeat(2, minmax(0, 1fr)); } @media (max-width: 560px) { grid-template-columns: 1fr; }"
        : "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 18px; width: 100%;",
      attributes: {},
      children: catOptions.slice(0, 6).map((opt, idx) => {
        const isWide = isBento && idx === 0;
        return {
          tag: "a",
          text: "",
          class: isWide
            ? "ecom-cat-card ecom-cat-card--wide"
            : "ecom-cat-card",
          style: `background: ${t.surface}; border: ${t.borderWidth} solid ${t.border}; border-radius: ${t.radius}; overflow: hidden; text-decoration: none; color: ${t.title}; display: flex; flex-direction: column; box-shadow: ${t.shadow}; transition: transform 0.2s ease, border-color 0.2s ease; &:hover { transform: translateY(-3px); border-color: ${t.primary}; }${
            isWide
              ? " grid-column: span 2; @media (max-width: 560px) { grid-column: span 1; }"
              : ""
          }`,
          attributes: { href: "#catalog", "data-ecom-cat-filter": opt.value },
          children: [
            {
              tag: "div",
              text: "",
              class: "ecom-cat-card__media",
              style: `height: ${isWide ? "180px" : "150px"}; background: ${t.surfaceAlt}; overflow: hidden;`,
              attributes: {},
              children: [
                {
                  tag: "img",
                  text: "",
                  class: "ecom-cat-card__img",
                  style:
                    "width: 100%; height: 100%; object-fit: cover; display: block;",
                  attributes: {
                    src: ECOM_IMAGES[idx % ECOM_IMAGES.length],
                    alt: opt.label,
                  },
                  children: [],
                },
              ],
            },
            {
              tag: "div",
              text: "",
              class: "ecom-cat-card__body",
              style:
                "padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 8px;",
              attributes: {},
              children: [
                {
                  tag: "span",
                  text: opt.label,
                  class: "ecom-cat-card__name",
                  style: `font-family: ${t.fontDisplay}; font-size: 15px; font-weight: 700; color: ${t.title};`,
                  attributes: {},
                  children: [],
                },
                ...(typeof opt.count === "number"
                  ? [
                      {
                        tag: "span",
                        text: `${opt.count}`,
                        class: "ecom-cat-card__count",
                        style: `padding: 2px 8px; border-radius: 999px; background: ${t.accentSubtle}; color: ${t.primary}; font-family: ${t.fontMono}; font-size: 11px; font-weight: 700;`,
                        attributes: {},
                        children: [],
                      },
                    ]
                  : []),
              ],
            },
          ],
        };
      }),
    },
    scripts: [makeEcomCatalogEngineScript()],
  };
}

export function buildEcomProductCarouselContent(
  plan: EcommerceAiPlan,
  displayMode: EcommerceDisplayMode | SectionDisplayMode,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const currency = plan.currency || "$";
  const rawCarousel = cloneNodes(carouselJson);
  const root = normalizeLegacyTemplateVars(
    rawCarousel.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = [
    ...rawCarousel.filter((n) => n.tag === "script"),
    makeEcomCatalogEngineScript(),
  ];

  root.class = `carousel-section ecom-carousel ${t.themeClass}`.trim();
  const titleEl = findNodeByClass(root.children || [], "carousel__title");
  if (titleEl) {
    titleEl.text =
      displayMode === "carousel-recently-viewed"
        ? "Recently Viewed"
        : plan.title;
  }
  const textEl = findNodeByClass(root.children || [], "carousel__text");
  if (textEl) textEl.text = plan.subtitle;

  const wrapper = findNodeByClass(root.children || [], "swiper-wrapper");
  const tplSlide = wrapper?.children?.[0];
  if (wrapper && tplSlide) {
    wrapper.children = plan.products.slice(0, 6).map((p, idx) => {
      const slide = cloneNodes([tplSlide])[0];
      const card = findNodeByClass(slide.children || [], "carousel__card");
      if (card) {
        card.style =
          "padding: 0; background: transparent; border: none; box-shadow: none;";
        card.children = [buildSingleProductCard(p, idx, currency, theme)];
      }
      return slide;
    });
  }

  styleSliderNavArrows(root, theme, "ecom-carousel");
  return { node: root, scripts, isStandaloneSection: true };
}

export function buildEcomProductTabsContent(
  plan: EcommerceAiPlan,
  theme: ThemeConfig,
): EcommerceBuiltContent {
  const t = theme.css!;
  const currency = plan.currency || "$";
  const rawTabs = cloneNodes(tabsJson);
  const tabsRoot = normalizeLegacyTemplateVars(
    rawTabs.find((n) => n.tag !== "script")!,
    theme,
  );
  const scripts = [
    ...rawTabs.filter((n) => n.tag === "script"),
    makeEcomCatalogEngineScript(),
  ];

  const nav = findNodeByClass(tabsRoot.children || [], "tabs__nav")!;
  const content = findNodeByClass(tabsRoot.children || [], "tabs__content")!;
  const tplBtn = nav.children?.[0] ? cloneNodes([nav.children[0]])[0] : null;
  const tplPane = content.children?.[0]
    ? cloneNodes([content.children[0]])[0]
    : null;

  const collections = [
    { label: "Bestsellers", items: plan.products.slice(0, 3) },
    { label: "New Arrivals", items: plan.products.slice(2, 5) },
    {
      label: "On Sale",
      items: plan.products
        .filter((p) => p.oldPrice || p.discountBadge)
        .slice(0, 3),
    },
  ];

  nav.children = collections.map((col, idx) => {
    const btn = tplBtn
      ? cloneNodes([tplBtn])[0]
      : {
          tag: "button",
          text: col.label,
          class: "tabs__btn",
          style: "",
          attributes: { type: "button" },
          children: [],
        };
    btn.text = col.label;
    btn.class = idx === 0 ? "tabs__btn _is-active" : "tabs__btn";
    btn.children = [];
    return btn;
  });

  content.children = collections.map((col, idx) => {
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
    if (inner) {
      inner.text = "";
      inner.style = "padding: 20px;";
      inner.children = [
        {
          tag: "div",
          text: "",
          class: "ecom-product-grid",
          style:
            "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 18px;",
          attributes: {},
          children: (col.items.length > 0
            ? col.items
            : plan.products.slice(0, 3)
          ).map((p, pIdx) => buildSingleProductCard(p, pIdx, currency, theme)),
        },
      ];
    }
    return pane;
  });

  return { node: tabsRoot, scripts };
}