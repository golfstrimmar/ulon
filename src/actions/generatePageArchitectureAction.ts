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

export interface SiteBriefInput {
  prompt: string;
  usp?: string;
  audience?: string;
  tone?: SiteTone;
  language?: SiteLanguage;
  density?: VisualDensity;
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
}

export interface PageArchitecturePlan {
  brandName: string;
  tagline: string;
  language: SiteLanguage;
  tone: SiteTone;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  sections: SectionBlueprintSlot[];
  navLinks: Array<{ label: string; href: string }>;
}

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

    return {
      uid: sec.uid,
      type: sec.type,
      anchorId,
      navLabel: language === "ru" ? meta.ru : meta.en,
      surfaceTone: rhythm[idx] ?? "base",
      focusAngle: sec.customNote?.trim() || meta.focus,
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
    primaryCtaLabel: language === "ru" ? "Начать сейчас" : "Get Started",
    primaryCtaHref: contactSlot ? `#${contactSlot.anchorId}` : "#contact",
    secondaryCtaLabel: language === "ru" ? "Подробнее" : "Explore Features",
    secondaryCtaHref: featureSlot ? `#${featureSlot.anchorId}` : "#features",
    sections: slots,
    navLinks,
  };
}

const ARCHITECT_SYSTEM_PROMPT = `You are a Principal Product Strategist & Conversion Architect.
Given a project brief and a list of page sections in order, output a unified PageArchitecturePlan JSON so every block on the landing page forms one cohesive story with matching navigation anchors and alternating visual contrast.

RULES:
1. Language:
   - If requested language is "ru": write tagline, primaryCtaLabel, secondaryCtaLabel, and all section navLabel & focusAngle in natural, sharp Russian. (brandName may stay Latin if appropriate).
   - If requested language is "en": write EVERYTHING strictly in English ONLY (never Cyrillic).
2. Brand & Positioning:
   - Pick a sharp, memorable brandName (use the one from prompt if provided).
   - Write a crisp positioning tagline reflecting the prompt, USP, and target audience.
3. Sections alignment:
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
              },
              required: [
                "uid",
                "type",
                "anchorId",
                "navLabel",
                "surfaceTone",
                "focusAngle",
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
    sections?: SectionBlueprintSlot[];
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
    const byUid = new Map(parsed.sections.map((s) => [s.uid, s]));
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

        const validTone: SectionSurfaceTone = [
          "base",
          "alt",
          "accent",
          "contrast",
        ].includes(aiSlot.surfaceTone)
          ? aiSlot.surfaceTone
          : fbSlot.surfaceTone;

        return {
          uid: fbSlot.uid,
          type: fbSlot.type,
          anchorId,
          navLabel: aiSlot.navLabel?.trim() || fbSlot.navLabel,
          surfaceTone: fbSlot.type === "cta" ? validTone : fbSlot.surfaceTone,
          focusAngle: aiSlot.focusAngle?.trim() || fbSlot.focusAngle,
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
      primaryCtaLabel:
        parsed.primaryCtaLabel?.trim() || fallback.primaryCtaLabel,
      primaryCtaHref: contactSlot ? `#${contactSlot.anchorId}` : "#contact",
      secondaryCtaLabel:
        parsed.secondaryCtaLabel?.trim() || fallback.secondaryCtaLabel,
      secondaryCtaHref: featureSlot
        ? `#${featureSlot.anchorId}`
        : "#features",
      sections: mergedSections,
      navLinks: navLinks.length > 0 ? navLinks : fallback.navLinks,
    };
  }

  return fallback;
}
