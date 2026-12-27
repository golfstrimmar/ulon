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

const CORPORATE_DEFAULT_LABELS: Record<
  string,
  { en: string; ru: string; anchor: string; focus: string }
> = {
  header: {
    en: "Top",
    ru: "Наверх",
    anchor: "top",
    focus: "Executive corporate header with brand mark and primary navigation",
  },
  "corp-hero": {
    en: "Overview",
    ru: "Главная",
    anchor: "hero",
    focus:
      "Agency/company positioning statement, key credentials, and flagship work",
  },
  "about-mission": {
    en: "About",
    ru: "О компании",
    anchor: "about",
    focus:
      "Company heritage, core philosophy, values, and leadership principles",
  },
  "portfolio-showcase": {
    en: "Work",
    ru: "Проекты",
    anchor: "portfolio",
    focus:
      "Flagship case studies with client, year, deliverables, and measurable outcome",
  },
  "client-impact": {
    en: "Clients",
    ru: "Клиенты",
    anchor: "clients",
    focus: "Enterprise client roster and verified business outcomes",
  },
  "practice-areas": {
    en: "Capabilities",
    ru: "Практики",
    anchor: "capabilities",
    focus: "Core consulting, design, and engineering practice areas",
  },
  leadership: {
    en: "Leadership",
    ru: "Команда",
    anchor: "leadership",
    focus: "Managing partners, directors, and executive credentials",
  },
  "awards-press": {
    en: "Recognition",
    ru: "Награды",
    anchor: "awards",
    focus:
      "Industry awards, security certifications, and editorial press mentions",
  },
  "careers-culture": {
    en: "Careers",
    ru: "Карьера",
    anchor: "careers",
    focus: "Open roles, team culture, and direct application flow",
  },
  "offices-contact": {
    en: "Contact",
    ru: "Контакты",
    anchor: "contact",
    focus: "Global offices, RFP desk details, and business inquiry form",
  },
  footer: {
    en: "Footer",
    ru: "Подвал",
    anchor: "footer",
    focus: "Corporate sitemap, office info, and legal links",
  },
  // Импортируемые секции из Landing Page
  hero: {
    en: "Overview",
    ru: "Обзор",
    anchor: "hero",
    focus: "Core value proposition and primary CTA",
  },
  logos: {
    en: "Partners",
    ru: "Партнёры",
    anchor: "partners",
    focus: "Partner and client brand strip",
  },
  stats: {
    en: "Impact",
    ru: "Цифры",
    anchor: "stats",
    focus: "Key company metrics and measurable impact",
  },
  ratings: {
    en: "Ratings",
    ru: "Рейтинги",
    anchor: "ratings",
    focus: "Verified third-party ratings and awards",
  },
  story: {
    en: "Story",
    ru: "История",
    anchor: "story",
    focus: "Founder perspective and editorial manifesto",
  },
  features: {
    en: "Advantages",
    ru: "Преимущества",
    anchor: "features",
    focus: "Core organizational advantages and differentiators",
  },
  services: {
    en: "Services",
    ru: "Услуги",
    anchor: "services",
    focus: "Structured service packages and deliverables",
  },
  integrations: {
    en: "Ecosystem",
    ru: "Интеграции",
    anchor: "integrations",
    focus: "Enterprise integrations and technology stack",
  },
  steps: {
    en: "Process",
    ru: "Процесс",
    anchor: "steps",
    focus: "Step-by-step client engagement workflow",
  },
  roadmap: {
    en: "Roadmap",
    ru: "План",
    anchor: "roadmap",
    focus: "Strategic milestones and delivery roadmap",
  },
  tabs: {
    en: "Solutions",
    ru: "Решения",
    anchor: "platform",
    focus: "Interactive breakdown of core offerings",
  },
  cases: {
    en: "Cases",
    ru: "Кейсы",
    anchor: "cases",
    focus: "Filterable portfolio and case study gallery",
  },
  video: {
    en: "Showreel",
    ru: "Видео",
    anchor: "video",
    focus: "Company showreel or product walkthrough",
  },
  blog: {
    en: "Insights",
    ru: "Публикации",
    anchor: "articles",
    focus: "Editorial articles, research, and whitepapers",
  },
  pricing: {
    en: "Engagement",
    ru: "Форматы",
    anchor: "pricing",
    focus: "Engagement models, retainers, and transparent pricing",
  },
  calculator: {
    en: "Estimator",
    ru: "Калькулятор",
    anchor: "calculator",
    focus: "Interactive project cost or ROI estimator",
  },
  comparison: {
    en: "Compare",
    ru: "Сравнение",
    anchor: "comparison",
    focus: "Comparison against traditional agencies or vendors",
  },
  testimonials: {
    en: "Reviews",
    ru: "Отзывы",
    anchor: "reviews",
    focus: "Client testimonials from executive stakeholders",
  },
  team: {
    en: "Team",
    ru: "Специалисты",
    anchor: "team",
    focus: "Key specialists and project leads",
  },
  faq: {
    en: "FAQ",
    ru: "Вопросы",
    anchor: "faq",
    focus: "Answers on procurement, NDAs, timelines, and pricing",
  },
  "lead-magnet": {
    en: "Whitepaper",
    ru: "Материалы",
    anchor: "guide",
    focus: "Downloadable corporate report or research PDF",
  },
  countdown: {
    en: "Event",
    ru: "Событие",
    anchor: "launch",
    focus: "Upcoming cohort, summit, or release date",
  },
  cta: {
    en: "Start",
    ru: "Запрос",
    anchor: "get-started",
    focus: "Direct call to action for project inquiries",
  },
  contact: {
    en: "Inquiry",
    ru: "Заявка",
    anchor: "contact",
    focus: "Direct project contact form",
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
  "portfolio-showcase",
  "client-impact",
  "practice-areas",
  "leadership",
  "awards-press",
  "careers-culture",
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

function resolveCorporateDefaults(brief: SiteBriefInput): {
  motionLevel: MotionLevel;
  parallaxScope: ParallaxScope;
  bgMediaMode: BgMediaMode;
} {
  const density: VisualDensity = brief.density ?? "rich";
  return {
    motionLevel:
      brief.motionLevel ??
      (density === "clean"
        ? "subtle"
        : density === "maximal"
          ? "showcase"
          : "expressive"),
    parallaxScope:
      brief.parallaxScope ??
      (density === "clean"
        ? "none"
        : density === "maximal"
          ? "sections"
          : "hero-only"),
    bgMediaMode:
      brief.bgMediaMode ??
      (density === "clean"
        ? "none"
        : density === "maximal"
          ? "alternating"
          : "hero-only"),
  };
}

function assignCorporateRhythm(
  sections: ArchitectureSectionInput[],
): SectionSurfaceTone[] {
  const tones: SectionSurfaceTone[] = [];
  let step = 0;
  for (const sec of sections) {
    if (
      sec.type === "header" ||
      sec.type === "corp-hero" ||
      sec.type === "hero"
    ) {
      tones.push("base");
      continue;
    }
    if (sec.type === "footer") {
      tones.push("contrast");
      continue;
    }
    if (sec.type === "cta") {
      tones.push("accent");
      step += 1;
      continue;
    }
    if (sec.type === "offices-contact" || sec.type === "contact") {
      tones.push("alt");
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

  if (type === "header" || type === "footer") {
    return {
      animPreset: "none",
      parallaxSpeed: 0,
      hasBgImage: false,
      bgOverlayOpacity: 0.88,
      countUpStats: false,
    };
  }

  let animPreset: SectionAnimPreset = "none";
  if (motionLevel === "subtle") {
    animPreset =
      type === "corp-hero" || type === "hero" ? "fade-in" : "fade-up";
  } else if (motionLevel === "expressive" || motionLevel === "showcase") {
    if (type === "corp-hero" || type === "hero") animPreset = "fade-up";
    else if (STAGGER_TYPES.has(type)) animPreset = "stagger-children";
    else if (type === "about-mission")
      animPreset = index % 2 === 0 ? "slide-left" : "fade-up";
    else animPreset = "fade-up";
  }

  const isHero = type === "corp-hero" || type === "hero";
  let parallaxSpeed = 0;
  if (parallaxScope === "hero-only" && isHero) {
    parallaxSpeed = 0.2;
  } else if (parallaxScope === "ambient") {
    if (isHero) parallaxSpeed = 0.22;
    else if (surfaceTone === "accent") parallaxSpeed = 0.14;
  } else if (parallaxScope === "sections") {
    parallaxSpeed = isHero ? 0.25 : index % 2 === 1 ? 0.15 : -0.1;
  }

  let hasBgImage = false;
  if (bgMediaMode === "hero-only") hasBgImage = isHero;
  else if (bgMediaMode === "alternating")
    hasBgImage = isHero || index % 2 === 0;
  else if (bgMediaMode === "rich") hasBgImage = true;

  return {
    animPreset,
    parallaxSpeed,
    hasBgImage,
    bgOverlayOpacity: isHero ? 0.84 : 0.9,
    countUpStats:
      motionLevel !== "none" &&
      (isHero || type === "stats" || type === "ratings"),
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

function buildFallbackCorporateArchitecture(
  brief: SiteBriefInput,
  sections: ArchitectureSectionInput[],
): PageArchitecturePlan {
  const language: SiteLanguage = brief.language === "ru" ? "ru" : "en";
  const tone: SiteTone = brief.tone ?? "editorial";
  const { motionLevel, parallaxScope, bgMediaMode } =
    resolveCorporateDefaults(brief);

  const brandName = extractEnglishBrandName(
    brief.prompt,
    language === "ru" ? "NorthCraft" : "NorthCraft Studio",
  );
  const usedAnchors = new Set<string>();
  const rhythm = assignCorporateRhythm(sections);

  const slots: SectionBlueprintSlot[] = sections.map((sec, idx) => {
    const meta = CORPORATE_DEFAULT_LABELS[sec.type] ?? {
      en: sec.type,
      ru: sec.type,
      anchor: sec.type,
      focus: "Structured corporate section",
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
        s.type !== "footer" &&
        s.type !== "corp-hero" &&
        s.type !== "hero",
    )
    .slice(0, 5)
    .map((s) => ({ label: s.navLabel, href: `#${s.anchorId}` }));

  const contactSlot = slots.find(
    (s) =>
      s.type === "offices-contact" || s.type === "contact" || s.type === "cta",
  );
  const workSlot = slots.find(
    (s) =>
      s.type === "portfolio-showcase" ||
      s.type === "practice-areas" ||
      s.type === "cases" ||
      s.type === "services" ||
      s.type === "features",
  );

  return {
    brandName,
    tagline:
      brief.usp?.trim() ||
      (language === "ru"
        ? "Корпоративный дизайн, стратегия и цифровая разработка"
        : extractEnglishTopic(
            brief.prompt,
            72,
            "Strategic product design & digital engineering",
          )),
    language,
    tone,
    motionLevel,
    parallaxScope,
    bgMediaMode,
    enableScrollProgress:
      motionLevel === "expressive" || motionLevel === "showcase",
    primaryCtaLabel: language === "ru" ? "Обсудить проект" : "Start a Project",
    primaryCtaHref: contactSlot ? `#${contactSlot.anchorId}` : "#contact",
    secondaryCtaLabel: language === "ru" ? "Наши кейсы" : "Selected Work",
    secondaryCtaHref: workSlot ? `#${workSlot.anchorId}` : "#portfolio",
    sections: slots,
    navLinks,
  };
}

const CORP_ARCHITECT_PROMPT = `You are a Principal Brand Strategist & Corporate Web Architect.
Given a company/studio/agency brief and its ordered Corporate & Portfolio sections (plus any supplementary landing blocks), output a cohesive PageArchitecturePlan JSON so navigation anchors, visual rhythm, and section narratives feel unified and authoritative.

RULES:
1. Language:
   - If language is "ru": write tagline, primaryCtaLabel, secondaryCtaLabel, navLabel, and focusAngle in sharp executive Russian.
   - If language is "en": write EVERYTHING strictly in English ONLY (never Cyrillic).
2. Return one entry in "sections" for EACH input section preserving its exact "uid" and "type".
3. "anchorId": unique lowercase ASCII slug (e.g. "about", "portfolio", "capabilities", "leadership", "awards", "careers", "contact").
4. "navLabel": 1-2 word navigation label.
5. "surfaceTone": alternate "base" and "alt" for middle sections, "base" for header/corp-hero, "contrast" for footer.
6. "animPreset": follow MOTION_LEVEL ("none" if "none" or header/footer; "stagger-children" for card grids; "fade-up" otherwise).
7. Output ONLY valid JSON matching the schema.`;

export async function generateCorporateArchitectureAction(params: {
  brief: SiteBriefInput;
  sections: ArchitectureSectionInput[];
}): Promise<PageArchitecturePlan> {
  const { brief, sections } = params;
  const fallback = buildFallbackCorporateArchitecture(brief, sections);
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();

  if (!apiKey || sections.length === 0) {
    return fallback;
  }

  const language: SiteLanguage = brief.language === "ru" ? "ru" : "en";
  const userInstruction = [
    `LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
    `TONE: ${brief.tone ?? "editorial"}`,
    `MOTION_LEVEL: ${fallback.motionLevel}`,
    `PROJECT PROMPT: ${brief.prompt}`,
    brief.usp?.trim() ? `KEY POSITIONING / USP: ${brief.usp.trim()}` : "",
    brief.audience?.trim() ? `CLIENT PROFILE: ${brief.audience.trim()}` : "",
    `SECTIONS: ${JSON.stringify(sections)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const body = {
    contents: [{ role: "user", parts: [{ text: userInstruction }] }],
    systemInstruction: { parts: [{ text: CORP_ARCHITECT_PROMPT }] },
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

  type RawCorpArch = {
    brandName?: string;
    tagline?: string;
    primaryCtaLabel?: string;
    secondaryCtaLabel?: string;
    sections?: Array<Partial<SectionBlueprintSlot>>;
  };

  const { data: parsed } = await callGeminiJson<RawCorpArch>({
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

        const isChrome = fb.type === "header" || fb.type === "footer";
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
          s.type !== "footer" &&
          s.type !== "corp-hero" &&
          s.type !== "hero",
      )
      .slice(0, 5)
      .map((s) => ({ label: s.navLabel, href: `#${s.anchorId}` }));

    const contactSlot = mergedSections.find(
      (s) =>
        s.type === "offices-contact" ||
        s.type === "contact" ||
        s.type === "cta",
    );
    const workSlot = mergedSections.find(
      (s) =>
        s.type === "portfolio-showcase" ||
        s.type === "practice-areas" ||
        s.type === "cases" ||
        s.type === "services" ||
        s.type === "features",
    );

    return {
      ...fallback,
      brandName: parsed.brandName?.trim() || fallback.brandName,
      tagline: parsed.tagline?.trim() || fallback.tagline,
      primaryCtaLabel:
        parsed.primaryCtaLabel?.trim() || fallback.primaryCtaLabel,
      primaryCtaHref: contactSlot ? `#${contactSlot.anchorId}` : "#contact",
      secondaryCtaLabel:
        parsed.secondaryCtaLabel?.trim() || fallback.secondaryCtaLabel,
      secondaryCtaHref: workSlot ? `#${workSlot.anchorId}` : "#portfolio",
      sections: mergedSections,
      navLinks: navLinks.length > 0 ? navLinks : fallback.navLinks,
    };
  }

  return fallback;
}
