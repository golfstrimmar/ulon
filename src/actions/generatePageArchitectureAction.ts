"use server";

import {
  containsCyrillic,
  extractEnglishBrandName,
  extractEnglishTopic,
} from "./ai/themeTokens";
import { callGeminiJson } from "./ai/geminiClient";

export type SiteLanguage = "en" | "ru";
export type SiteTone = "saas" | "editorial" | "luxury" | "bold" | "friendly";
export type VisualDensity = "clean" | "rich" | "maximal";
export type SectionSurfaceTone = "base" | "alt" | "accent" | "contrast";

export type MotionLevel = "none" | "subtle" | "expressive" | "showcase";
export type ParallaxScope = "none" | "hero-only" | "ambient" | "sections";
export type BgMediaMode = "none" | "hero-only" | "alternating" | "rich";
export type SectionAnimPreset =
  | "none"
  | "fade-up"
  | "fade-in"
  | "slide-left"
  | "slide-right"
  | "zoom-in"
  | "stagger-children";

export interface SiteBriefInput {
  prompt: string;
  usp?: string;
  audience?: string;
  tone?: SiteTone;
  language?: SiteLanguage;
  density?: VisualDensity;
  motionLevel?: MotionLevel;
  parallaxScope?: ParallaxScope;
  bgMediaMode?: BgMediaMode;
}

export interface ArchitectureSectionInput {
  uid: string;
  type: string;
  customNote?: string;
}

export interface SectionBlueprintSlot {
  uid: string;
  type: string;
  anchorId: string;
  navLabel: string;
  surfaceTone: SectionSurfaceTone;
  focusAngle: string;
  animPreset: SectionAnimPreset;
  parallaxSpeed: number;
  hasBgImage: boolean;
  bgOverlayOpacity: number;
  countUpStats: boolean;
}

export interface PageArchitecturePlan {
  brandName: string;
  tagline: string;
  language: SiteLanguage;
  tone: SiteTone;
  motionLevel: MotionLevel;
  parallaxScope: ParallaxScope;
  bgMediaMode: BgMediaMode;
  enableScrollProgress: boolean;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  sections: SectionBlueprintSlot[];
  navLinks: Array<{ label: string; href: string }>;
}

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

const STAGGER_FRIENDLY_TYPES = new Set([
  "features",
  "services",
  "stats",
  "ratings",
  "steps",
  "integrations",
  "pricing",
  "testimonials",
  "team",
  "blog",
  "cases",
  "roadmap",
  "logos",
]);

const BG_MEDIA_FRIENDLY_TYPES = new Set([
  "hero",
  "cta",
  "story",
  "video",
  "countdown",
  "lead-magnet",
  "testimonials",
  "contact",
]);

const DEFAULT_LABELS: Record<
  string,
  { en: string; ru: string; anchor: string; focus: string }
> = {
  header: {
    en: "Top",
    ru: "Наверх",
    anchor: "top",
    focus: "Navigation bar with brand and clear primary action",
  },
  hero: {
    en: "Overview",
    ru: "Главная",
    anchor: "hero",
    focus: "Core value proposition, visual proof, and primary CTA",
  },
  logos: {
    en: "Partners",
    ru: "Клиенты",
    anchor: "partners",
    focus: "Social proof strip of recognized customer brands",
  },
  stats: {
    en: "Impact",
    ru: "Результаты",
    anchor: "stats",
    focus: "Hard KPI numbers that prove credibility immediately",
  },
  ratings: {
    en: "Ratings",
    ru: "Рейтинги",
    anchor: "ratings",
    focus: "Third-party trust scores and review platform badges",
  },
  story: {
    en: "Story",
    ru: "О подходе",
    anchor: "story",
    focus: "Founder perspective and editorial manifesto building trust",
  },
  features: {
    en: "Features",
    ru: "Возможности",
    anchor: "features",
    focus: "Key product capabilities tied to the main USP",
  },
  services: {
    en: "Services",
    ru: "Услуги",
    anchor: "services",
    focus: "Clear service packages with deliverables and pricing",
  },
  integrations: {
    en: "Integrations",
    ru: "Интеграции",
    anchor: "integrations",
    focus: "Connected ecosystem, API, and native workflow tools",
  },
  steps: {
    en: "How It Works",
    ru: "Как это работает",
    anchor: "steps",
    focus: "Simple step-by-step onboarding removing friction",
  },
  roadmap: {
    en: "Roadmap",
    ru: "Дорожная карта",
    anchor: "roadmap",
    focus: "Clear milestones, delivery timeline, and upcoming releases",
  },
  tabs: {
    en: "Platform",
    ru: "Платформа",
    anchor: "platform",
    focus: "Interactive deep-dive into core modules",
  },
  cases: {
    en: "Cases",
    ru: "Кейсы",
    anchor: "cases",
    focus: "Concrete client outcomes and measurable results",
  },
  video: {
    en: "Demo",
    ru: "Демо",
    anchor: "demo",
    focus: "Product walkthrough showing real workflow in action",
  },
  blog: {
    en: "Resources",
    ru: "Статьи",
    anchor: "articles",
    focus: "Actionable guides, insights, and domain expertise",
  },
  pricing: {
    en: "Pricing",
    ru: "Тарифы",
    anchor: "pricing",
    focus: "Transparent tiers anchoring value on the middle plan",
  },
  calculator: {
    en: "Estimator",
    ru: "Калькулятор",
    anchor: "calculator",
    focus: "Interactive cost or ROI estimator tailored to user scale",
  },
  comparison: {
    en: "Compare",
    ru: "Сравнение",
    anchor: "comparison",
    focus: "Clear contrast versus legacy alternatives",
  },
  testimonials: {
    en: "Reviews",
    ru: "Отзывы",
    anchor: "reviews",
    focus: "Social proof quotes from target customer roles",
  },
  team: {
    en: "Team",
    ru: "Команда",
    anchor: "team",
    focus: "Credible specialists behind the product or service",
  },
  faq: {
    en: "FAQ",
    ru: "Вопросы",
    anchor: "faq",
    focus: "Objection handling on setup, security, and billing",
  },
  "lead-magnet": {
    en: "Playbook",
    ru: "Гайд",
    anchor: "guide",
    focus: "Low-friction lead magnet download in exchange for work email",
  },
  countdown: {
    en: "Launch",
    ru: "Запуск",
    anchor: "launch",
    focus: "Time-bound launch or cohort window with clear deadline",
  },
  cta: {
    en: "Get Started",
    ru: "Начать",
    anchor: "get-started",
    focus: "High-contrast conversion banner closing the pitch",
  },
  contact: {
    en: "Contact",
    ru: "Контакты",
    anchor: "contact",
    focus: "Low-friction lead capture form with clear expectations",
  },
  footer: {
    en: "Footer",
    ru: "Подвал",
    anchor: "footer",
    focus: "Structured sitemap matching real section anchors",
  },
};

function resolveMotionDefaults(brief: SiteBriefInput): {
  motionLevel: MotionLevel;
  parallaxScope: ParallaxScope;
  bgMediaMode: BgMediaMode;
} {
  const density: VisualDensity = brief.density ?? "rich";

  const motionLevel: MotionLevel =
    brief.motionLevel ??
    (density === "clean"
      ? "subtle"
      : density === "maximal"
        ? "showcase"
        : "expressive");

  const parallaxScope: ParallaxScope =
    brief.parallaxScope ??
    (density === "clean"
      ? "none"
      : density === "maximal"
        ? "sections"
        : "hero-only");

  const bgMediaMode: BgMediaMode =
    brief.bgMediaMode ??
    (density === "clean"
      ? "none"
      : density === "maximal"
        ? "alternating"
        : "hero-only");

  return { motionLevel, parallaxScope, bgMediaMode };
}

function assignSurfaceRhythm(
  sections: ArchitectureSectionInput[],
): SectionSurfaceTone[] {
  const tones: SectionSurfaceTone[] = [];
  let contentStep = 0;

  for (let i = 0; i < sections.length; i += 1) {
    const type = sections[i].type;
    if (type === "header") {
      tones.push("base");
      continue;
    }
    if (type === "footer") {
      tones.push("contrast");
      continue;
    }
    if (type === "hero") {
      tones.push("base");
      continue;
    }
    if (type === "cta") {
      tones.push("accent");
      contentStep += 1;
      continue;
    }
    if ((type === "stats" || type === "logos") && contentStep === 0) {
      tones.push("alt");
      contentStep += 1;
      continue;
    }
    tones.push(contentStep % 2 === 0 ? "alt" : "base");
    contentStep += 1;
  }

  return tones;
}

function resolveSectionFxDefaults(params: {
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

  if (type === "header" || type === "footer") {
    return {
      animPreset: "none",
      parallaxSpeed: 0,
      hasBgImage: false,
      bgOverlayOpacity: 0.85,
      countUpStats: false,
    };
  }

  let animPreset: SectionAnimPreset = "none";
  if (motionLevel === "subtle") {
    animPreset = type === "hero" ? "fade-in" : "fade-up";
  } else if (motionLevel === "expressive") {
    if (type === "hero") {
      animPreset = "fade-up";
    } else if (STAGGER_FRIENDLY_TYPES.has(type)) {
      animPreset = "stagger-children";
    } else if (type === "cta" || type === "video") {
      animPreset = "zoom-in";
    } else {
      animPreset = "fade-up";
    }
  } else if (motionLevel === "showcase") {
    if (type === "hero") {
      animPreset = "zoom-in";
    } else if (STAGGER_FRIENDLY_TYPES.has(type)) {
      animPreset = "stagger-children";
    } else if (type === "comparison" || type === "contact" || type === "tabs") {
      animPreset = index % 2 === 0 ? "slide-left" : "slide-right";
    } else if (type === "cta" || type === "countdown" || type === "video") {
      animPreset = "zoom-in";
    } else {
      animPreset = "fade-up";
    }
  }

  let parallaxSpeed = 0;
  if (parallaxScope === "hero-only") {
    parallaxSpeed = type === "hero" ? 0.22 : 0;
  } else if (parallaxScope === "ambient") {
    if (type === "hero") parallaxSpeed = 0.25;
    else if (surfaceTone === "accent" || type === "cta") parallaxSpeed = 0.14;
  } else if (parallaxScope === "sections") {
    if (type === "hero") parallaxSpeed = 0.28;
    else if (index % 2 === 1) parallaxSpeed = 0.16;
    else parallaxSpeed = -0.1;
  }

  let hasBgImage = false;
  if (bgMediaMode === "hero-only") {
    hasBgImage = type === "hero";
  } else if (bgMediaMode === "alternating") {
    hasBgImage =
      type === "hero" ||
      surfaceTone === "accent" ||
      (BG_MEDIA_FRIENDLY_TYPES.has(type) && index % 2 === 0);
  } else if (bgMediaMode === "rich") {
    hasBgImage =
      type === "hero" ||
      surfaceTone === "accent" ||
      BG_MEDIA_FRIENDLY_TYPES.has(type) ||
      index % 2 === 1;
  }

  const bgOverlayOpacity =
    type === "hero" ? 0.82 : surfaceTone === "accent" ? 0.86 : 0.9;

  const countUpStats =
    motionLevel !== "none" &&
    (type === "stats" || type === "ratings" || type === "hero");

  return {
    animPreset,
    parallaxSpeed,
    hasBgImage,
    bgOverlayOpacity,
    countUpStats,
  };
}

function clampParallaxSpeed(raw: unknown, fallback: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  return Math.round(Math.max(-0.5, Math.min(0.5, raw)) * 100) / 100;
}

function slugifyAnchor(raw: string, fallback: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || fallback;
}

function buildFallbackArchitecture(
  brief: SiteBriefInput,
  sections: ArchitectureSectionInput[],
): PageArchitecturePlan {
  const language: SiteLanguage = brief.language === "ru" ? "ru" : "en";
  const tone: SiteTone = brief.tone ?? "saas";
  const { motionLevel, parallaxScope, bgMediaMode } =
    resolveMotionDefaults(brief);

  const brandName = extractEnglishBrandName(
    brief.prompt,
    language === "ru" ? "PulseFlow" : "PulseGrid",
  );

  const usedAnchors = new Set<string>();
  const rhythm = assignSurfaceRhythm(sections);

  const slots: SectionBlueprintSlot[] = sections.map((sec, idx) => {
    const meta = DEFAULT_LABELS[sec.type] ?? {
      en: sec.type,
      ru: sec.type,
      anchor: sec.type,
      focus: "Structured landing section",
    };

    let anchorId = slugifyAnchor(meta.anchor, `section-${idx + 1}`);
    if (usedAnchors.has(anchorId)) {
      anchorId = `${anchorId}-${idx + 1}`;
    }
    usedAnchors.add(anchorId);

    const surfaceTone = rhythm[idx] ?? "base";
    const fx = resolveSectionFxDefaults({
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
      (s) => s.type !== "header" && s.type !== "footer" && s.type !== "hero",
    )
    .slice(0, 5)
    .map((s) => ({
      label: s.navLabel,
      href: `#${s.anchorId}`,
    }));

  const contactSlot = slots.find(
    (s) => s.type === "contact" || s.type === "cta",
  );
  const featureSlot = slots.find(
    (s) => s.type === "features" || s.type === "services" || s.type === "tabs",
  );

  return {
    brandName,
    tagline:
      brief.usp?.trim() ||
      (language === "ru"
        ? "Современное решение для роста вашего бизнеса"
        : extractEnglishTopic(
            brief.prompt,
            72,
            "Modern platform built for measurable growth",
          )),
    language,
    tone,
    motionLevel,
    parallaxScope,
    bgMediaMode,
    enableScrollProgress:
      motionLevel === "expressive" || motionLevel === "showcase",
    primaryCtaLabel: language === "ru" ? "Начать сейчас" : "Get Started",
    primaryCtaHref: contactSlot ? `#${contactSlot.anchorId}` : "#contact",
    secondaryCtaLabel: language === "ru" ? "Подробнее" : "Explore Features",
    secondaryCtaHref: featureSlot ? `#${featureSlot.anchorId}` : "#features",
    sections: slots,
    navLinks,
  };
}

const ARCHITECT_SYSTEM_PROMPT = `You are a Principal Product Strategist, Motion Director & Conversion Architect.
Given a project brief and a list of page sections in order, output a unified PageArchitecturePlan JSON so every block on the landing page forms one cohesive story with matching navigation anchors, alternating visual contrast, and purposeful scroll choreography.

RULES:
1. Language:
   - If requested language is "ru": write tagline, primaryCtaLabel, secondaryCtaLabel, and all section navLabel & focusAngle in natural, sharp Russian. (brandName may stay Latin if appropriate).
   - If requested language is "en": write EVERYTHING strictly in English ONLY (never Cyrillic).
2. Brand & Positioning:
   - Pick a sharp, memorable brandName (use the one from prompt if provided).
   - Write a crisp positioning tagline reflecting the prompt, USP, and target audience.
3. Sections alignment & Motion/Background Choreography:
   - Return one entry in "sections" for EACH input section preserving its exact "uid" and "type".
   - "anchorId": clean lowercase ASCII slug (e.g. "hero", "features", "pricing", "reviews", "faq", "contact"). Must be unique across sections.
   - "navLabel": short 1-2 word menu label (e.g. "Features", "Pricing", "Возможности", "Тарифы").
   - "surfaceTone": create visual rhythm across the page using "base", "alt", "accent", "contrast":
     * "header" -> "base"
     * "hero" -> "base"
     * "cta" -> "accent" (or "contrast")
     * "footer" -> "contrast"
     * Avoid placing two identical non-hero tones back-to-back when possible ("alt" -> "base" -> "alt").
   - "focusAngle": specific strategic angle this section must cover so sections don't repeat the same generic claims.
   - "animPreset": choose scroll-reveal animation respecting MOTION_LEVEL:
     * If MOTION_LEVEL is "none" or section is "header"/"footer": MUST be "none".
     * If "subtle": use "fade-in" (hero) or "fade-up".
     * If "expressive"/"showcase": use "stagger-children" for card/grid/list sections (features, services, stats, pricing, testimonials, steps, team), "zoom-in" for cta/video/hero, "slide-left"/"slide-right" for split/comparison sections, and "fade-up" otherwise.
   - "parallaxSpeed": number in [-0.35, 0.35]. MUST be 0 when PARALLAX_SCOPE is "none" or for "header"/"footer".
   - "hasBgImage": boolean. MUST be false when BG_MEDIA_MODE is "none" or for "header"/"footer". When "hero-only", true only for "hero". When "alternating" or "rich", enable selectively on hero, cta, and atmospheric sections.
4. "navLinks": pick 4-5 best anchor links from the middle sections (excluding header/footer/hero) with href="#<anchorId>".
5. Output ONLY valid JSON matching the schema.`;

export async function generatePageArchitectureAction(params: {
  brief: SiteBriefInput;
  sections: ArchitectureSectionInput[];
}): Promise<PageArchitecturePlan> {
  const { brief, sections } = params;
  const fallback = buildFallbackArchitecture(brief, sections);
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();

  if (!apiKey || sections.length === 0) {
    return fallback;
  }

  const language: SiteLanguage = brief.language === "ru" ? "ru" : "en";
  const userInstruction = [
    `LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
    `TONE: ${brief.tone ?? "saas"}`,
    `VISUAL DENSITY: ${brief.density ?? "rich"}`,
    `MOTION_LEVEL: ${fallback.motionLevel}`,
    `PARALLAX_SCOPE: ${fallback.parallaxScope}`,
    `BG_MEDIA_MODE: ${fallback.bgMediaMode}`,
    `PROJECT PROMPT: ${brief.prompt}`,
    brief.usp?.trim() ? `KEY OFFER / USP: ${brief.usp.trim()}` : "",
    brief.audience?.trim() ? `TARGET AUDIENCE: ${brief.audience.trim()}` : "",
    `SECTIONS BLUEPRINT: ${JSON.stringify(sections)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const body = {
    contents: [{ role: "user", parts: [{ text: userInstruction }] }],
    systemInstruction: { parts: [{ text: ARCHITECT_SYSTEM_PROMPT }] },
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
                parallaxSpeed: { type: "NUMBER" },
                hasBgImage: { type: "BOOLEAN" },
              },
              required: [
                "uid",
                "type",
                "anchorId",
                "navLabel",
                "surfaceTone",
                "focusAngle",
                "animPreset",
                "parallaxSpeed",
                "hasBgImage",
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

  type RawArchitectureResponse = {
    brandName?: string;
    tagline?: string;
    primaryCtaLabel?: string;
    secondaryCtaLabel?: string;
    sections?: Array<Partial<SectionBlueprintSlot>>;
  };

  const { data: parsed } = await callGeminiJson<RawArchitectureResponse>({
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
      (fbSlot) => {
        const aiSlot = byUid.get(fbSlot.uid);
        if (!aiSlot) return fbSlot;

        let anchorId = slugifyAnchor(aiSlot.anchorId || "", fbSlot.anchorId);
        if (usedAnchors.has(anchorId)) {
          anchorId = fbSlot.anchorId;
        }
        usedAnchors.add(anchorId);

        const validTone: SectionSurfaceTone =
          aiSlot.surfaceTone && VALID_SURFACE_TONES.includes(aiSlot.surfaceTone)
            ? aiSlot.surfaceTone
            : fbSlot.surfaceTone;

        const isChrome = fbSlot.type === "header" || fbSlot.type === "footer";

        const animPreset: SectionAnimPreset =
          isChrome || fallback.motionLevel === "none"
            ? "none"
            : aiSlot.animPreset &&
                VALID_ANIM_PRESETS.includes(aiSlot.animPreset)
              ? aiSlot.animPreset
              : fbSlot.animPreset;

        const parallaxSpeed =
          isChrome || fallback.parallaxScope === "none"
            ? 0
            : fallback.parallaxScope === "hero-only" && fbSlot.type !== "hero"
              ? 0
              : clampParallaxSpeed(aiSlot.parallaxSpeed, fbSlot.parallaxSpeed);

        const hasBgImage =
          isChrome || fallback.bgMediaMode === "none"
            ? false
            : fallback.bgMediaMode === "hero-only"
              ? fbSlot.type === "hero"
              : typeof aiSlot.hasBgImage === "boolean"
                ? aiSlot.hasBgImage
                : fbSlot.hasBgImage;

        return {
          uid: fbSlot.uid,
          type: fbSlot.type,
          anchorId,
          navLabel: aiSlot.navLabel?.trim() || fbSlot.navLabel,
          surfaceTone: fbSlot.type === "cta" ? validTone : fbSlot.surfaceTone,
          focusAngle: aiSlot.focusAngle?.trim() || fbSlot.focusAngle,
          animPreset,
          parallaxSpeed,
          hasBgImage,
          bgOverlayOpacity: fbSlot.bgOverlayOpacity,
          countUpStats: fbSlot.countUpStats,
        };
      },
    );

    const navLinks = mergedSections
      .filter(
        (s) => s.type !== "header" && s.type !== "footer" && s.type !== "hero",
      )
      .slice(0, 5)
      .map((s) => ({
        label: s.navLabel,
        href: `#${s.anchorId}`,
      }));

    const contactSlot = mergedSections.find(
      (s) => s.type === "contact" || s.type === "cta",
    );
    const featureSlot = mergedSections.find(
      (s) =>
        s.type === "features" || s.type === "services" || s.type === "tabs",
    );

    return {
      brandName: parsed.brandName?.trim() || fallback.brandName,
      tagline: parsed.tagline?.trim() || fallback.tagline,
      language,
      tone: brief.tone ?? "saas",
      motionLevel: fallback.motionLevel,
      parallaxScope: fallback.parallaxScope,
      bgMediaMode: fallback.bgMediaMode,
      enableScrollProgress: fallback.enableScrollProgress,
      primaryCtaLabel:
        parsed.primaryCtaLabel?.trim() || fallback.primaryCtaLabel,
      primaryCtaHref: contactSlot ? `#${contactSlot.anchorId}` : "#contact",
      secondaryCtaLabel:
        parsed.secondaryCtaLabel?.trim() || fallback.secondaryCtaLabel,
      secondaryCtaHref: featureSlot ? `#${featureSlot.anchorId}` : "#features",
      sections: mergedSections,
      navLinks: navLinks.length > 0 ? navLinks : fallback.navLinks,
    };
  }

  return fallback;
}
