"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  generateAiSectionAction,
  type GenerateSiteResult,
  type SectionLayoutVariant,
  type SectionType,
} from "../generateAiSiteAction";
import {
  type CanvasTokens,
  containsCyrillic,
  resolveThemeProxy,
} from "../ai/themeTokens";
import { callGeminiJson, loadServerThemeMapping } from "../ai/geminiClient";
import {
  DEFAULT_HEADER_OPTIONS,
  type HeaderBuilderOptions,
} from "../ai/builders/header/headerTemplateBuilder";
import {
  DEFAULT_FOOTER_OPTIONS,
  type FooterBuilderOptions,
} from "../ai/builders/footer/footerTemplateBuilder";
import { buildEcommerceSectionFromTemplates } from "../ai/builders/ecommerce/ecommerceSectionsPart2";
import type { SectionDisplayMode } from "../ai/builders/sections/sectionHelpers";
import type {
  EcommerceAiPlan,
  EcommerceBlockType,
  EcommerceContentBlockType,
  EcommerceDisplayMode,
} from "../ai/builders/ecommerce/ecommerceTypes";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  SiteBriefInput,
  SiteLanguage,
  VisualDensity,
} from "../generatePageArchitectureAction";
import { buildFallbackEcommercePlan } from "./ecommerceFallbacks";

export interface GenerateEcommerceSectionParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  sectionType: EcommerceBlockType | string;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: EcommerceDisplayMode | SectionDisplayMode | string;
  heroAsSlider?: boolean;
  zoneRole?: string;
  sectionIndex?: number;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
  brief?: SiteBriefInput;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
  countUpStats?: boolean;
  focusAngle?: string;
  brandName?: string;
  navLinks?: Array<{ label: string; href: string }>;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
}

const NATIVE_ECOMMERCE_TYPES = new Set<string>([
  "ecom-announcement-bar",
  "ecom-header",
  "ecom-hero",
  "ecom-category-grid",
  "ecom-category-sidebar",
  "ecom-catalog-toolbar",
  "ecom-filter-sidebar",
  "ecom-top-filter-bar",
  "ecom-filter-drawer-bar",
  "ecom-product-grid",
  "ecom-product-list",
  "ecom-product-carousel",
  "ecom-product-tabs",
  "ecom-bento-showcase",
  "ecom-promo-banner",
  "ecom-flash-deals",
  "ecom-bundle-offer",
  "ecom-lookbook-media",
  "ecom-trust-badges",
  "ecom-newsletter",
  "ecom-product-gallery",
  "ecom-product-buybox",
  "ecom-product-specs-tabs",
  "ecom-product-specs-inline",
  "ecom-product-reviews",
  "ecom-product-detail",
  "ecom-mini-cart-rail",
  "ecom-cart-items",
  "ecom-order-summary",
  "ecom-checkout-form",
  "ecom-compare-table",
  "ecom-order-tracking",
  "ecom-store-locator",
]);

function buildEcommerceSystemPrompt(language: SiteLanguage): string {
  const langRule =
    language === "ru"
      ? `1. Language: Write ALL visible storefront text, product names, filter labels, categories, and reviews strictly in natural commercial Russian (SKUs and promo codes stay ASCII, currency "₽").`
      : `1. Language: ALWAYS write ALL visible storefront text, product names, filter labels, categories, and reviews strictly in English ONLY, regardless of the prompt language. Never output Cyrillic.`;

  return `You are a Principal E-Commerce Merchandiser & Conversion Architect.
Output ONLY a valid JSON object matching the schema for the requested E-COMMERCE SECTION TYPE.

RULES:
${langRule}
2. Domain Specificity: Invent realistic, domain-authentic products, brands, SKUs, prices, ratings, and filter categories matching the user's store niche (e.g. tech gadgets, fashion boutique, skincare, coffee, B2B hardware).
3. Required structured fields:
   - "currency": "$" (for en) or "₽" (for ru).
   - "promoCode": short uppercase coupon like "VOLT15" or "SAVE15".
   - "freeShippingThreshold": e.g. "$120" or "5 000 ₽".
   - "breadcrumbs": 3 short navigation crumbs.
   - "sortOptions": 4-5 sort labels.
   - "filterGroups": 3-4 facet groups:
     * id "category" (kind "checkbox", 4 options with lowercase slug value, label, count, checked)
     * id "price" (kind "range", min, max, step, unit)
     * id "brand" (kind "checkbox", 3 options with lowercase slug value, label, count)
     * id "stock" (kind "checkbox", options with value "in-stock" and "on-sale")
   - "products": 6 realistic products matching the store niche and filter categories/brands! Each product MUST have: sku, brand, category (matching a category label in filterGroups), title, description, price (formatted string with currency), oldPrice (optional), discountBadge (e.g. "-17%" or "NEW"), rating (4.6..5.0), reviewCount, inStock (boolean), stockLabel, badge, variants (2-3 options), colors (2-3 hex colors), specs (3 {label, value} pairs), ctaLabel.
   - "reviews": 3 verified buyer reviews (author, date, rating, verified: true, variantBought, title, text).
   - "trustItems": 4 service guarantees (badge "01".."04", title, description).
   - "trackingSteps": 4 order delivery stages (title, date, status "done"|"active"|"pending", description).
   - "stores": 2-3 showroom/pickup locations (name, address, hours, pickupBadge).
4. Do NOT output HTML, CSS, or external URLs. Output ONLY valid JSON.`;
}

export async function generateEcommerceSectionAction(
  params: GenerateEcommerceSectionParams,
): Promise<GenerateSiteResult> {
  const {
    prompt,
    themeStyle,
    themeMapping,
    sectionType,
    layoutVariant = "auto",
    displayMode = "default",
    heroAsSlider,
    zoneRole,
    sectionIndex = 1,
    headerOptions,
    footerOptions,
    canvasTokens,
    isolatePalette = false,
    brief,
    anchorId,
    surfaceTone = "base",
    density = "rich",
    animPreset,
    parallaxSpeed = 0,
    hasBgImage = false,
    bgOverlayOpacity,
    countUpStats,
    focusAngle,
    brandName,
    navLinks,
    primaryCtaLabel,
    primaryCtaHref,
    secondaryCtaLabel,
    secondaryCtaHref,
  } = params;

  const language: SiteLanguage = brief?.language === "ru" ? "ru" : "en";

  if (sectionType === "header") {
    const { generateAiHeaderAction } =
      await import("../generateAiHeaderAction");
    return generateAiHeaderAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      headerOptions: headerOptions ?? DEFAULT_HEADER_OPTIONS,
      language,
      tone: brief?.tone ?? "saas",
      brandName,
      navLinks,
      primaryCtaLabel,
      primaryCtaHref,
      anchorId: anchorId || "top",
    });
  }

  if (sectionType === "footer") {
    const { generateAiFooterAction } =
      await import("../generateAiFooterAction");
    return generateAiFooterAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      footerOptions: footerOptions ?? DEFAULT_FOOTER_OPTIONS,
      language,
      tone: brief?.tone ?? "saas",
      brandName,
      navLinks,
      anchorId: anchorId || "footer",
    });
  }

  if (!NATIVE_ECOMMERCE_TYPES.has(sectionType)) {
    if (sectionType === "hero") {
      const { generateAiHeroAction } = await import("../generateAiHeroAction");
      return generateAiHeroAction({
        prompt,
        themeStyle,
        themeMapping,
        layoutVariant,
        heroAsSlider,
        canvasTokens,
        isolatePalette,
        brief,
        anchorId: anchorId || "hero",
        surfaceTone,
        density,
        animPreset,
        parallaxSpeed,
        hasBgImage,
        bgOverlayOpacity,
        countUpStats,
        primaryCtaLabel,
        primaryCtaHref,
        secondaryCtaLabel,
        secondaryCtaHref,
      });
    }

    return generateAiSectionAction({
      prompt,
      themeStyle,
      themeMapping,
      sectionType: sectionType as SectionType,
      layoutVariant,
      displayMode: displayMode as SectionDisplayMode,
      canvasTokens,
      isolatePalette,
      brief,
      anchorId,
      surfaceTone,
      density,
      animPreset,
      parallaxSpeed,
      hasBgImage,
      bgOverlayOpacity,
      countUpStats,
      focusAngle,
      brandName,
      primaryCtaLabel,
      primaryCtaHref,
    });
  }

  const ecomType = sectionType as EcommerceContentBlockType;
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();
  const resolvedMapping = await loadServerThemeMapping(
    themeStyle,
    themeMapping,
  );
  const renderTheme = resolveThemeProxy({
    themeMapping: resolvedMapping,
    canvasTokens,
    isolatePalette,
  });

  let plan: EcommerceAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `ECOMMERCE SECTION TYPE: ${ecomType}`,
      `DISPLAY MODE: ${displayMode}`,
      zoneRole ? `SKELETON ZONE ROLE: ${zoneRole}` : "",
      `OUTPUT LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
      `TONE: ${brief?.tone ?? "saas"}`,
      brandName ? `STORE BRAND NAME: ${brandName}` : "",
      brief?.usp?.trim() ? `KEY STORE USP: ${brief.usp.trim()}` : "",
      brief?.audience?.trim()
        ? `TARGET SHOPPERS: ${brief.audience.trim()}`
        : "",
      focusAngle ? `SECTION FOCUS: ${focusAngle}` : "",
      `USER PROMPT: ${prompt}`,
    ]
      .filter(Boolean)
      .join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: {
        parts: [{ text: buildEcommerceSystemPrompt(language) }],
      },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.45,
        responseSchema: {
          type: "OBJECT",
          properties: {
            summary: { type: "STRING" },
            eyebrow: { type: "STRING" },
            title: { type: "STRING" },
            subtitle: { type: "STRING" },
            currency: { type: "STRING" },
            primaryButtonLabel: { type: "STRING" },
            primaryButtonHref: { type: "STRING" },
            secondaryButtonLabel: { type: "STRING" },
            secondaryButtonHref: { type: "STRING" },
            promoCode: { type: "STRING" },
            freeShippingThreshold: { type: "STRING" },
            totalItemsCount: { type: "NUMBER" },
            breadcrumbs: { type: "ARRAY", items: { type: "STRING" } },
            sortOptions: { type: "ARRAY", items: { type: "STRING" } },
            cartSubtotal: { type: "STRING" },
            cartShipping: { type: "STRING" },
            cartTotal: { type: "STRING" },
            filterGroups: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  title: { type: "STRING" },
                  kind: {
                    type: "STRING",
                    enum: ["checkbox", "swatch", "range", "rating"],
                  },
                  min: { type: "NUMBER" },
                  max: { type: "NUMBER" },
                  step: { type: "NUMBER" },
                  unit: { type: "STRING" },
                  options: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        label: { type: "STRING" },
                        value: { type: "STRING" },
                        count: { type: "NUMBER" },
                        checked: { type: "BOOLEAN" },
                        swatchColor: { type: "STRING" },
                      },
                      required: ["label", "value"],
                    },
                  },
                },
                required: ["id", "title", "kind", "options"],
              },
            },
            products: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  sku: { type: "STRING" },
                  brand: { type: "STRING" },
                  category: { type: "STRING" },
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                  price: { type: "STRING" },
                  oldPrice: { type: "STRING" },
                  discountBadge: { type: "STRING" },
                  rating: { type: "NUMBER" },
                  reviewCount: { type: "NUMBER" },
                  inStock: { type: "BOOLEAN" },
                  stockLabel: { type: "STRING" },
                  badge: { type: "STRING" },
                  variants: { type: "ARRAY", items: { type: "STRING" } },
                  colors: { type: "ARRAY", items: { type: "STRING" } },
                  specs: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        label: { type: "STRING" },
                        value: { type: "STRING" },
                      },
                      required: ["label", "value"],
                    },
                  },
                  ctaLabel: { type: "STRING" },
                },
                required: ["title", "category", "description", "price"],
              },
            },
            reviews: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  author: { type: "STRING" },
                  date: { type: "STRING" },
                  rating: { type: "NUMBER" },
                  variantBought: { type: "STRING" },
                  title: { type: "STRING" },
                  text: { type: "STRING" },
                },
                required: ["author", "rating", "title", "text"],
              },
            },
            trustItems: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  badge: { type: "STRING" },
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                },
                required: ["title", "description"],
              },
            },
            trackingSteps: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  date: { type: "STRING" },
                  status: { type: "STRING", enum: ["done", "active", "pending"] },
                  description: { type: "STRING" },
                },
                required: ["title", "date", "status", "description"],
              },
            },
            stores: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  name: { type: "STRING" },
                  address: { type: "STRING" },
                  hours: { type: "STRING" },
                  pickupBadge: { type: "STRING" },
                },
                required: ["name", "address", "hours"],
              },
            },
          },
          required: [
            "summary",
            "eyebrow",
            "title",
            "subtitle",
            "primaryButtonLabel",
            "primaryButtonHref",
            "secondaryButtonLabel",
            "secondaryButtonHref",
            "products",
          ],
        },
      },
    };

    const { data } = await callGeminiJson<EcommerceAiPlan>({
      apiKey,
      body,
      timeoutMs: 22000,
      validate: (parsed) =>
        typeof parsed.title === "string" &&
        Array.isArray(parsed.products) &&
        parsed.products.length > 0 &&
        (language === "ru" || !containsCyrillic(parsed)),
    });
    plan = data;
  }

  if (!plan) {
    plan = buildFallbackEcommercePlan(prompt, ecomType, language, brandName);
  }

  if (ecomType === "ecom-hero") {
    if (primaryCtaLabel) plan.primaryButtonLabel = primaryCtaLabel;
    if (primaryCtaHref) plan.primaryButtonHref = primaryCtaHref;
    if (secondaryCtaLabel) plan.secondaryButtonLabel = secondaryCtaLabel;
    if (secondaryCtaHref) plan.secondaryButtonHref = secondaryCtaHref;
  }

  const resolvedAnimPreset: SectionAnimPreset =
    animPreset ??
    (brief?.motionLevel && brief.motionLevel !== "none" ? "fade-up" : "none");

  const nodes: HtmlNode[] = buildEcommerceSectionFromTemplates({
    plan,
    sectionType: ecomType,
    layoutVariant,
    displayMode: displayMode as EcommerceDisplayMode,
    zoneRole,
    sectionIndex,
    theme: renderTheme,
    rootCssVars: "",
    anchorId: anchorId || ecomType,
    surfaceTone,
    density,
    animPreset: resolvedAnimPreset,
    parallaxSpeed,
    hasBgImage,
    bgOverlayOpacity,
    brandName,
    navLinks,
  });

  return {
    success: true,
    nodes,
    summary: plan.summary || "E-commerce section generated",
  };
}