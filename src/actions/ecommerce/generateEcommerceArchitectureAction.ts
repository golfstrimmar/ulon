"use server";

import {
  containsCyrillic,
  extractEnglishBrandName,
  extractEnglishTopic,
} from "../ai/themeTokens";
import { callGeminiJson } from "../ai/geminiClient";
import type {
  ArchitectureSectionInput,
  BgMediaMode,
  MotionLevel,
  PageArchitecturePlan,
  ParallaxScope,
  SectionAnimPreset,
  SectionBlueprintSlot,
  SectionSurfaceTone,
  SiteBriefInput,
  SiteLanguage,
  SiteTone,
  VisualDensity,
} from "../generatePageArchitectureAction";

const ECOM_DEFAULT_LABELS: Record<
  string,
  { en: string; ru: string; anchor: string; focus: string }
> = {
  "ecom-announcement-bar": {
    en: "Promo",
    ru: "Акция",
    anchor: "promo-bar",
    focus: "Top announcement strip with free shipping threshold and promo code",
  },
  "ecom-header": {
    en: "Top",
    ru: "Наверх",
    anchor: "top",
    focus: "Storefront header with catalog trigger, product search, wishlist and cart badge",
  },
  header: {
    en: "Top",
    ru: "Наверх",
    anchor: "top",
    focus: "Storefront navigation header",
  },
  "ecom-hero": {
    en: "Featured",
    ru: "Коллекция",
    anchor: "hero",
    focus: "Seasonal storefront hero with flagship deal card and shop CTA",
  },
  "ecom-category-grid": {
    en: "Categories",
    ru: "Категории",
    anchor: "categories",
    focus: "Shop by category tiles with product counts",
  },
  "ecom-category-sidebar": {
    en: "Departments",
    ru: "Разделы",
    anchor: "departments",
    focus: "Vertical category tree sidebar with item counts",
  },
  "ecom-catalog-toolbar": {
    en: "Catalog Bar",
    ru: "Сортировка",
    anchor: "catalog-toolbar",
    focus: "Breadcrumbs, active filter chips, item counter and sort dropdown",
  },
  "ecom-filter-sidebar": {
    en: "Filters",
    ru: "Фильтры",
    anchor: "filters",
    focus: "Faceted filter sidebar with checkboxes, price range slider and color swatches",
  },
  "ecom-top-filter-bar": {
    en: "Filter Bar",
    ru: "Фильтры",
    anchor: "top-filters",
    focus: "Horizontal quick category pills and filter reset",
  },
  "ecom-filter-drawer-bar": {
    en: "All Filters",
    ru: "Фильтры",
    anchor: "filter-drawer",
    focus: "Slide-out filter modal trigger with active filter pills",
  },
  "ecom-product-grid": {
    en: "Catalog",
    ru: "Каталог",
    anchor: "catalog",
    focus: "Filterable product grid with ratings, variants, wishlist and add-to-cart",
  },
  "ecom-product-list": {
    en: "B2B List",
    ru: "Прайс-лист",
    anchor: "catalog-list",
    focus: "Horizontal SKU rows with stock status, quantity stepper and quick add",
  },
  "ecom-product-carousel": {
    en: "Bestsellers",
    ru: "Хиты",
    anchor: "bestsellers",
    focus: "Horizontal carousel of bestselling and trending products",
  },
  "ecom-product-tabs": {
    en: "Collections",
    ru: "Подборки",
    anchor: "collections",
    focus: "Tabbed product collections: Bestsellers, New Arrivals, On Sale",
  },
  "ecom-bento-showcase": {
    en: "Showcase",
    ru: "Витрина",
    anchor: "showcase",
    focus: "Asymmetric bento mosaic spotlighting flagship drops",
  },
  "ecom-promo-banner": {
    en: "Deals",
    ru: "Скидки",
    anchor: "deals",
    focus: "Promotional offer banner with copyable coupon code",
  },
  "ecom-flash-deals": {
    en: "Flash Sale",
    ru: "Распродажа",
    anchor: "flash-deals",
    focus: "Limited-time markdowns with remaining stock bars",
  },
  "ecom-bundle-offer": {
    en: "Bundles",
    ru: "Комплекты",
    anchor: "bundles",
    focus: "Interactive bundle builder with checkboxes and automatic 15% savings",
  },
  "ecom-lookbook-media": {
    en: "Lookbook",
    ru: "Образ",
    anchor: "lookbook",
    focus: "Shop-the-look editorial photography with clickable product hotspots",
  },
  "ecom-trust-badges": {
    en: "Guarantees",
    ru: "Гарантии",
    anchor: "guarantees",
    focus: "Same-day dispatch, 2-year warranty, 30-day returns and secure checkout",
  },
  "ecom-newsletter": {
    en: "VIP Club",
    ru: "Скидка 10%",
    anchor: "newsletter",
    focus: "First-order 10% discount email capture",
  },
  "ecom-product-gallery": {
    en: "Gallery",
    ru: "Фото",
    anchor: "product-gallery",
    focus: "Product gallery slider with thumbnails or 2x2 photo grid",
  },
  "ecom-product-buybox": {
    en: "Buybox",
    ru: "Покупка",
    anchor: "product-buybox",
    focus: "Product price, edition/variant selector, quantity stepper and add-to-cart",
  },
  "ecom-product-specs-tabs": {
    en: "Specs",
    ru: "Характеристики",
    anchor: "product-specs",
    focus: "Tabbed product specifications, box contents and shipping policy",
  },
  "ecom-product-specs-inline": {
    en: "Specs Table",
    ru: "Параметры",
    anchor: "specs-table",
    focus: "Compact key-value technical specifications table",
  },
  "ecom-product-reviews": {
    en: "Reviews",
    ru: "Отзывы",
    anchor: "reviews",
    focus: "Verified buyer reviews and star ratings",
  },
  "ecom-product-detail": {
    en: "Quick View",
    ru: "Обзор",
    anchor: "product-detail",
    focus: "Sticky quick-view product card",
  },
  "ecom-mini-cart-rail": {
    en: "Mini Cart",
    ru: "Корзина",
    anchor: "cart-rail",
    focus: "Sticky right-hand order summary rail",
  },
  "ecom-cart-items": {
    en: "Cart",
    ru: "Корзина",
    anchor: "cart",
    focus: "Editable cart rows with quantity +/- steppers",
  },
  "ecom-order-summary": {
    en: "Summary",
    ru: "Итог",
    anchor: "order-summary",
    focus: "Order subtotal, promo code input, shipping and checkout button",
  },
  "ecom-checkout-form": {
    en: "Checkout",
    ru: "Оформление",
    anchor: "checkout",
    focus: "Express shipping and payment checkout form",
  },
  "ecom-compare-table": {
    en: "Compare",
    ru: "Сравнение",
    anchor: "compare",
    focus: "Side-by-side product specification table with differences-only toggle",
  },
  "ecom-order-tracking": {
    en: "Tracking",
    ru: "Заказ",
    anchor: "tracking",
    focus: "Live order status timeline and delivery steps",
  },
  "ecom-store-locator": {
    en: "Stores",
    ru: "Магазины",
    anchor: "stores",
    focus: "Pickup locations and flagship showroom hours",
  },
  footer: {
    en: "Footer",
    ru: "Подвал",
    anchor: "footer",
    focus: "Storefront sitemap, payment methods, support and legal links",
  },
};

const VALID_SURFACE_TONES: readonly SectionSurfaceTone[] = [
  "base",
  "alt",
  "accent",
  "contrast",
];

const VALID_ANIM_PRESETS: readonly SectionAnimPreset[] = [
  "none",
  "fade-up",
  "fade-in",
  "slide-left",
  "slide-right",
  "zoom-in",
  "stagger-children",
];

const STAGGER_TYPES = new Set([
  "ecom-product-grid",
  "ecom-category-grid",
  "ecom-flash-deals",
  "ecom-trust-badges",
  "ecom-store-locator",
  "ecom-order-tracking",
]);

function resolveEcomDefaults(brief: SiteBriefInput): {
  motionLevel: MotionLevel;
  parallaxScope: ParallaxScope;
  bgMediaMode: BgMediaMode;
} {
  const density: VisualDensity = brief.density ?? "rich";
  return {
    motionLevel:
      brief.motionLevel ?? (density === "clean" ? "subtle" : "expressive"),
    parallaxScope:
      brief.parallaxScope ?? (density === "clean" ? "none" : "hero-only"),
    bgMediaMode:
      brief.bgMediaMode ?? (density === "clean" ? "none" : "hero-only"),
  };
}

function assignEcomRhythm(
  sections: ArchitectureSectionInput[],
): SectionSurfaceTone[] {
  const tones: SectionSurfaceTone[] = [];
  let step = 0;
  for (const sec of sections) {
    if (
      sec.type === "header" ||
      sec.type === "ecom-header" ||
      sec.type === "ecom-announcement-bar" ||
      sec.type === "ecom-hero" ||
      sec.type === "hero"
    ) {
      tones.push("base");
      continue;
    }
    if (sec.type === "footer") {
      tones.push("contrast");
      continue;
    }
    if (sec.type === "ecom-promo-banner" || sec.type === "ecom-newsletter") {
      tones.push("accent");
      step += 1;
      continue;
    }
    tones.push(step % 2 === 0 ? "alt" : "base");
    step += 1;
  }
  return tones;
}

function resolveSlotMotion(params: {
  type: string;
  index: number;
  surfaceTone: SectionSurfaceTone;
  motionLevel: MotionLevel;
  parallaxScope: ParallaxScope;
  bgMediaMode: BgMediaMode;
}): {
  animPreset: SectionAnimPreset;
  parallaxSpeed: number;
  hasBgImage: boolean;
  bgOverlayOpacity: number;
  countUpStats: boolean;
} {
  const { type, index, surfaceTone, motionLevel, parallaxScope, bgMediaMode } =
    params;

  if (
    type === "header" ||
    type === "ecom-header" ||
    type === "ecom-announcement-bar" ||
    type === "footer" ||
    type === "ecom-filter-sidebar" ||
    type === "ecom-category-sidebar" ||
    type === "ecom-catalog-toolbar" ||
    type === "ecom-mini-cart-rail" ||
    type === "ecom-order-summary"
  ) {
    return {
      animPreset: "none",
      parallaxSpeed: 0,
      hasBgImage: false,
      bgOverlayOpacity: 0.9,
      countUpStats: false,
    };
  }

  let animPreset: SectionAnimPreset = "none";
  if (motionLevel === "subtle") {
    animPreset = type === "ecom-hero" || type === "hero" ? "fade-in" : "fade-up";
  } else if (motionLevel === "expressive" || motionLevel === "showcase") {
    animPreset = STAGGER_TYPES.has(type) ? "stagger-children" : "fade-up";
  }

  const isHero = type === "ecom-hero" || type === "hero";
  let parallaxSpeed = 0;
  if (parallaxScope === "hero-only" && isHero) {
    parallaxSpeed = 0.16;
  } else if (parallaxScope === "ambient") {
    if (isHero) parallaxSpeed = 0.18;
    else if (surfaceTone === "accent") parallaxSpeed = 0.12;
  } else if (parallaxScope === "sections") {
    parallaxSpeed = isHero ? 0.2 : index % 2 === 1 ? 0.12 : -0.08;
  }

  let hasBgImage = false;
  if (bgMediaMode === "hero-only") hasBgImage = isHero;
  else if (bgMediaMode === "alternating")
    hasBgImage = isHero || surfaceTone === "accent";
  else if (bgMediaMode === "rich")
    hasBgImage = isHero || surfaceTone === "accent" || index % 2 === 0;

  return {
    animPreset,
    parallaxSpeed,
    hasBgImage,
    bgOverlayOpacity: isHero ? 0.86 : 0.92,
    countUpStats: motionLevel !== "none" && type === "stats",
  };
}

function slugifyAnchor(raw: string, fallback: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || fallback;
}

function buildFallbackEcommerceArchitecture(
  brief: SiteBriefInput,
  sections: ArchitectureSectionInput[],
): PageArchitecturePlan {
  const language: SiteLanguage = brief.language === "ru" ? "ru" : "en";
  const tone: SiteTone = brief.tone ?? "saas";
  const { motionLevel, parallaxScope, bgMediaMode } = resolveEcomDefaults(brief);

  const brandName = extractEnglishBrandName(brief.prompt, "VoltGear");
  const usedAnchors = new Set<string>();
  const rhythm = assignEcomRhythm(sections);

  const slots: SectionBlueprintSlot[] = sections.map((sec, idx) => {
    const meta = ECOM_DEFAULT_LABELS[sec.type] ?? {
      en: sec.type,
      ru: sec.type,
      anchor: sec.type,
      focus: "Structured e-commerce storefront block",
    };

    let anchorId = slugifyAnchor(meta.anchor, `section-${idx + 1}`);
    if (usedAnchors.has(anchorId)) anchorId = `${anchorId}-${idx + 1}`;
    usedAnchors.add(anchorId);

    const surfaceTone = rhythm[idx] ?? "base";
    const fx = resolveSlotMotion({
      type: sec.type,
      index: idx,
      surfaceTone,
      motionLevel,
      parallaxScope,
      bgMediaMode,
    });

    return {
      uid: sec.uid,
      type: sec.type,
      anchorId,
      navLabel: language === "ru" ? meta.ru : meta.en,
      surfaceTone,
      focusAngle: sec.customNote?.trim() || meta.focus,
      ...fx,
    };
  });

  const navLinks = slots
    .filter(
      (s) =>
        s.type !== "header" &&
        s.type !== "ecom-header" &&
        s.type !== "ecom-announcement-bar" &&
        s.type !== "footer" &&
        s.type !== "ecom-hero" &&
        s.type !== "hero",
    )
    .slice(0, 5)
    .map((s) => ({ label: s.navLabel, href: `#${s.anchorId}` }));

  const catalogSlot = slots.find(
    (s) =>
      s.type === "ecom-product-grid" ||
      s.type === "ecom-product-list" ||
      s.type === "ecom-category-grid",
  );
  const dealSlot = slots.find(
    (s) =>
      s.type === "ecom-flash-deals" ||
      s.type === "ecom-promo-banner" ||
      s.type === "ecom-bundle-offer",
  );

  return {
    brandName,
    tagline:
      brief.usp?.trim() ||
      (language === "ru"
        ? "Оригинальные товары, быстрая доставка и гарантия качества"
        : extractEnglishTopic(
            brief.prompt,
            72,
            "Curated online storefront with same-day dispatch",
          )),
    language,
    tone,
    motionLevel,
    parallaxScope,
    bgMediaMode,
    enableScrollProgress: false,
    primaryCtaLabel: language === "ru" ? "В каталог" : "Shop Catalog",
    primaryCtaHref: catalogSlot ? `#${catalogSlot.anchorId}` : "#catalog",
    secondaryCtaLabel: language === "ru" ? "Скидки" : "Flash Deals",
    secondaryCtaHref: dealSlot ? `#${dealSlot.anchorId}` : "#deals",
    sections: slots,
    navLinks,
  };
}

const ECOM_ARCHITECT_PROMPT = `You are a Principal E-Commerce Merchandising Architect.
Given an online store brief and its ordered sections, output a cohesive PageArchitecturePlan JSON so navigation anchors, surface rhythm, and merchandising focus feel unified and high-converting.

RULES:
1. Language:
   - If language is "ru": write tagline, primaryCtaLabel, secondaryCtaLabel, navLabel, and focusAngle in crisp commercial Russian.
   - If language is "en": write EVERYTHING strictly in English ONLY (never Cyrillic).
2. Return one entry in "sections" for EACH input section preserving its exact "uid" and "type".
3. "anchorId": unique lowercase ASCII slug (e.g. "catalog", "categories", "deals", "cart", "checkout").
4. "navLabel": 1-2 word navigation label.
5. "surfaceTone": alternate "base" and "alt" for middle sections, "base" for header/hero, "accent" for promo/newsletter, "contrast" for footer.
6. "animPreset": follow MOTION_LEVEL ("none" if "none" or header/footer/sidebars/toolbars; "stagger-children" for product/category grids; "fade-up" otherwise).
7. Output ONLY valid JSON matching the schema.`;

export async function generateEcommerceArchitectureAction(params: {
  brief: SiteBriefInput;
  sections: ArchitectureSectionInput[];
}): Promise<PageArchitecturePlan> {
  const { brief, sections } = params;
  const fallback = buildFallbackEcommerceArchitecture(brief, sections);
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();

  if (!apiKey || sections.length === 0) {
    return fallback;
  }

  const language: SiteLanguage = brief.language === "ru" ? "ru" : "en";
  const userInstruction = [
    `LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
    `TONE: ${brief.tone ?? "saas"}`,
    `MOTION_LEVEL: ${fallback.motionLevel}`,
    `STORE PROMPT: ${brief.prompt}`,
    brief.usp?.trim() ? `KEY STORE USP: ${brief.usp.trim()}` : "",
    brief.audience?.trim() ? `TARGET SHOPPERS: ${brief.audience.trim()}` : "",
    `SECTIONS: ${JSON.stringify(sections)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const body = {
    contents: [{ role: "user", parts: [{ text: userInstruction }] }],
    systemInstruction: { parts: [{ text: ECOM_ARCHITECT_PROMPT }] },
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.4,
      responseSchema: {
        type: "OBJECT",
        properties: {
          brandName: { type: "STRING" },
          tagline: { type: "STRING" },
          primaryCtaLabel: { type: "STRING" },
          secondaryCtaLabel: { type: "STRING" },
          sections: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                uid: { type: "STRING" },
                type: { type: "STRING" },
                anchorId: { type: "STRING" },
                navLabel: { type: "STRING" },
                surfaceTone: {
                  type: "STRING",
                  enum: ["base", "alt", "accent", "contrast"],
                },
                focusAngle: { type: "STRING" },
                animPreset: {
                  type: "STRING",
                  enum: [
                    "none",
                    "fade-up",
                    "fade-in",
                    "slide-left",
                    "slide-right",
                    "zoom-in",
                    "stagger-children",
                  ],
                },
              },
              required: [
                "uid",
                "type",
                "anchorId",
                "navLabel",
                "surfaceTone",
                "focusAngle",
                "animPreset",
              ],
            },
          },
        },
        required: [
          "brandName",
          "tagline",
          "primaryCtaLabel",
          "secondaryCtaLabel",
          "sections",
        ],
      },
    },
  };

  type RawEcomArch = {
    brandName?: string;
    tagline?: string;
    primaryCtaLabel?: string;
    secondaryCtaLabel?: string;
    sections?: Array<Partial<SectionBlueprintSlot>>;
  };

  const { data: parsed } = await callGeminiJson<RawEcomArch>({
    apiKey,
    body,
    timeoutMs: 18000,
    validate: (res) =>
      Array.isArray(res.sections) &&
      (language !== "en" || !containsCyrillic(res)),
  });

  if (parsed && Array.isArray(parsed.sections)) {
    const byUid = new Map(
      parsed.sections
        .filter((s): s is Partial<SectionBlueprintSlot> & { uid: string } =>
          Boolean(s.uid),
        )
        .map((s) => [s.uid, s]),
    );
    const usedAnchors = new Set<string>();

    const mergedSections: SectionBlueprintSlot[] = fallback.sections.map(
      (fb) => {
        const ai = byUid.get(fb.uid);
        if (!ai) return fb;

        let anchorId = slugifyAnchor(ai.anchorId || "", fb.anchorId);
        if (usedAnchors.has(anchorId)) anchorId = fb.anchorId;
        usedAnchors.add(anchorId);

        const isChrome =
          fb.type === "header" ||
          fb.type === "ecom-header" ||
          fb.type === "ecom-announcement-bar" ||
          fb.type === "footer";
        const surfaceTone: SectionSurfaceTone =
          ai.surfaceTone && VALID_SURFACE_TONES.includes(ai.surfaceTone)
            ? ai.surfaceTone
            : fb.surfaceTone;

        const animPreset: SectionAnimPreset =
          isChrome || fallback.motionLevel === "none"
            ? "none"
            : ai.animPreset && VALID_ANIM_PRESETS.includes(ai.animPreset)
              ? ai.animPreset
              : fb.animPreset;

        return {
          ...fb,
          anchorId,
          navLabel: ai.navLabel?.trim() || fb.navLabel,
          surfaceTone: isChrome ? fb.surfaceTone : surfaceTone,
          focusAngle: ai.focusAngle?.trim() || fb.focusAngle,
          animPreset,
        };
      },
    );

    const navLinks = mergedSections
      .filter(
        (s) =>
          s.type !== "header" &&
          s.type !== "ecom-header" &&
          s.type !== "ecom-announcement-bar" &&
          s.type !== "footer" &&
          s.type !== "ecom-hero" &&
          s.type !== "hero",
      )
      .slice(0, 5)
      .map((s) => ({ label: s.navLabel, href: `#${s.anchorId}` }));

    const catalogSlot = mergedSections.find(
      (s) =>
        s.type === "ecom-product-grid" ||
        s.type === "ecom-product-list" ||
        s.type === "ecom-category-grid",
    );
    const dealSlot = mergedSections.find(
      (s) =>
        s.type === "ecom-flash-deals" ||
        s.type === "ecom-promo-banner" ||
        s.type === "ecom-bundle-offer",
    );

    return {
      ...fallback,
      brandName: parsed.brandName?.trim() || fallback.brandName,
      tagline: parsed.tagline?.trim() || fallback.tagline,
      primaryCtaLabel:
        parsed.primaryCtaLabel?.trim() || fallback.primaryCtaLabel,
      primaryCtaHref: catalogSlot ? `#${catalogSlot.anchorId}` : "#catalog",
      secondaryCtaLabel:
        parsed.secondaryCtaLabel?.trim() || fallback.secondaryCtaLabel,
      secondaryCtaHref: dealSlot ? `#${dealSlot.anchorId}` : "#deals",
      sections: mergedSections,
      navLinks: navLinks.length > 0 ? navLinks : fallback.navLinks,
    };
  }

  return fallback;
}