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

const CONTENT_DEFAULT_LABELS: Record<
  string,
  { en: string; ru: string; anchor: string; focus: string }
> = {
  header: {
    en: "Top",
    ru: "Наверх",
    anchor: "top",
    focus: "Documentation & publication header with brand and navigation",
  },
  "docs-hero": {
    en: "Docs Home",
    ru: "База знаний",
    anchor: "hero",
    focus:
      "Knowledge portal hero with quick search, popular topic pills, and CLI/cover card",
  },
  "featured-editorial": {
    en: "Articles",
    ru: "Статьи",
    anchor: "featured-story",
    focus:
      "Curated editorial frontpage with lead story and category-filtered dispatches",
  },
  "article-reader": {
    en: "Deep Dive",
    ru: "Разбор",
    anchor: "article-reader",
    focus:
      "Longform article reader with sticky table of contents, callout, and pull-quote",
  },
  "docs-sidebar-guide": {
    en: "Guides",
    ru: "Гайды",
    anchor: "docs-guide",
    focus:
      "Interactive multi-topic documentation guide with sidebar tree and admonitions",
  },
  "api-reference": {
    en: "API Spec",
    ru: "API",
    anchor: "api-reference",
    focus:
      "REST endpoint specification, parameters table, and multi-language code playground",
  },
  "changelog-releases": {
    en: "Changelog",
    ru: "Релизы",
    anchor: "changelog",
    focus:
      "SemVer release timeline with Feature/Improvement/Fix/Breaking filters",
  },
  "course-curriculum": {
    en: "Curriculum",
    ru: "Курс",
    anchor: "curriculum",
    focus:
      "Structured course modules, lesson breakdowns, durations, and learning tracks",
  },
  "knowledge-categories": {
    en: "Directory",
    ru: "Разделы",
    anchor: "knowledge-hub",
    focus: "Help center topic directory with article counts and direct links",
  },
  "author-dispatch": {
    en: "Writers",
    ru: "Авторы",
    anchor: "writers",
    focus: "Editorial contributors, technical maintainers, and writing beats",
  },
  "newsletter-archive": {
    en: "Newsletter",
    ru: "Рассылка",
    anchor: "newsletter",
    focus: "Weekly editorial dispatch signup paired with past issue archive",
  },
  footer: {
    en: "Footer",
    ru: "Подвал",
    anchor: "footer",
    focus: "Knowledge hub sitemap, status, and legal links",
  },
  // Поддержка смешанных блоков Landing и Corporate
  hero: {
    en: "Overview",
    ru: "Обзор",
    anchor: "hero",
    focus: "Core value proposition and primary CTA",
  },
  "corp-hero": {
    en: "Overview",
    ru: "Главная",
    anchor: "hero",
    focus: "Company positioning statement and flagship showcase",
  },
  features: {
    en: "Features",
    ru: "Возможности",
    anchor: "features",
    focus: "Key platform capabilities",
  },
  faq: {
    en: "FAQ",
    ru: "Вопросы",
    anchor: "faq",
    focus: "Answers to common questions",
  },
  cta: {
    en: "Start",
    ru: "Начать",
    anchor: "get-started",
    focus: "Call to action banner",
  },
  contact: {
    en: "Contact",
    ru: "Контакты",
    anchor: "contact",
    focus: "Contact form",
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
  "featured-editorial",
  "knowledge-categories",
  "author-dispatch",
  "changelog-releases",
  "course-curriculum",
  "features",
  "stats",
  "pricing",
  "testimonials",
  "blog",
]);

function resolveContentDefaults(brief: SiteBriefInput): {
  motionLevel: MotionLevel;
  parallaxScope: ParallaxScope;
  bgMediaMode: BgMediaMode;
} {
  const density: VisualDensity = brief.density ?? "rich";
  return {
    motionLevel:
      brief.motionLevel ??
      (density === "clean" ? "subtle" : "expressive"),
    parallaxScope:
      brief.parallaxScope ??
      (density === "clean" ? "none" : "hero-only"),
    bgMediaMode:
      brief.bgMediaMode ??
      (density === "clean" ? "none" : "hero-only"),
  };
}

function assignContentRhythm(
  sections: ArchitectureSectionInput[],
): SectionSurfaceTone[] {
  const tones: SectionSurfaceTone[] = [];
  let step = 0;
  for (const sec of sections) {
    if (
      sec.type === "header" ||
      sec.type === "docs-hero" ||
      sec.type === "hero" ||
      sec.type === "corp-hero"
    ) {
      tones.push("base");
      continue;
    }
    if (sec.type === "footer") {
      tones.push("contrast");
      continue;
    }
    if (sec.type === "newsletter-archive" || sec.type === "cta") {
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

  if (type === "header" || type === "footer") {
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
    animPreset =
      type === "docs-hero" || type === "hero" ? "fade-in" : "fade-up";
  } else if (motionLevel === "expressive" || motionLevel === "showcase") {
    if (STAGGER_TYPES.has(type)) animPreset = "stagger-children";
    else animPreset = "fade-up";
  }

  const isHero =
    type === "docs-hero" || type === "hero" || type === "corp-hero";
  let parallaxSpeed = 0;
  if (parallaxScope === "hero-only" && isHero) {
    parallaxSpeed = 0.18;
  } else if (parallaxScope === "ambient") {
    if (isHero) parallaxSpeed = 0.2;
    else if (surfaceTone === "accent") parallaxSpeed = 0.12;
  } else if (parallaxScope === "sections") {
    parallaxSpeed = isHero ? 0.22 : index % 2 === 1 ? 0.14 : -0.1;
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
    bgOverlayOpacity: isHero ? 0.88 : 0.92,
    countUpStats: motionLevel !== "none" && (isHero || type === "stats"),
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

function buildFallbackContentArchitecture(
  brief: SiteBriefInput,
  sections: ArchitectureSectionInput[],
): PageArchitecturePlan {
  const language: SiteLanguage = brief.language === "ru" ? "ru" : "en";
  const tone: SiteTone = brief.tone ?? "editorial";
  const { motionLevel, parallaxScope, bgMediaMode } =
    resolveContentDefaults(brief);

  const brandName = extractEnglishBrandName(
    brief.prompt,
    language === "ru" ? "PulseDocs" : "PulseDocs",
  );
  const usedAnchors = new Set<string>();
  const rhythm = assignContentRhythm(sections);

  const slots: SectionBlueprintSlot[] = sections.map((sec, idx) => {
    const meta = CONTENT_DEFAULT_LABELS[sec.type] ?? {
      en: sec.type,
      ru: sec.type,
      anchor: sec.type,
      focus: "Structured editorial or documentation section",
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
        s.type !== "docs-hero" &&
        s.type !== "hero" &&
        s.type !== "corp-hero",
    )
    .slice(0, 5)
    .map((s) => ({ label: s.navLabel, href: `#${s.anchorId}` }));

  const guideSlot = slots.find(
    (s) =>
      s.type === "docs-sidebar-guide" ||
      s.type === "featured-editorial" ||
      s.type === "course-curriculum",
  );
  const apiOrNewsSlot = slots.find(
    (s) =>
      s.type === "api-reference" ||
      s.type === "newsletter-archive" ||
      s.type === "contact",
  );

  return {
    brandName,
    tagline:
      brief.usp?.trim() ||
      (language === "ru"
        ? "Структурированная документация, статьи и учебные курсы"
        : extractEnglishTopic(
            brief.prompt,
            72,
            "Technical documentation, editorial guides & developer portal",
          )),
    language,
    tone,
    motionLevel,
    parallaxScope,
    bgMediaMode,
    enableScrollProgress:
      motionLevel === "expressive" || motionLevel === "showcase",
    primaryCtaLabel: language === "ru" ? "Начать чтение" : "Read Quickstart",
    primaryCtaHref: guideSlot ? `#${guideSlot.anchorId}` : "#docs-guide",
    secondaryCtaLabel: language === "ru" ? "Справочник API" : "API Reference",
    secondaryCtaHref: apiOrNewsSlot
      ? `#${apiOrNewsSlot.anchorId}`
      : "#api-reference",
    sections: slots,
    navLinks,
  };
}

const CONTENT_ARCHITECT_PROMPT = `You are a Principal Technical Writer, Editorial Director & Knowledge Architect.
Given a brief for a Documentation portal, Editorial Blog, Wiki, or Online Course and its ordered sections, output a cohesive PageArchitecturePlan JSON so navigation anchors, surface rhythm, and content angles work together cleanly.

RULES:
1. Language:
   - If language is "ru": write tagline, primaryCtaLabel, secondaryCtaLabel, navLabel, and focusAngle in crisp Russian.
   - If language is "en": write EVERYTHING strictly in English ONLY (never Cyrillic).
2. Return one entry in "sections" for EACH input section preserving its exact "uid" and "type".
3. "anchorId": unique lowercase ASCII slug (e.g. "docs-guide", "api-reference", "featured-story", "changelog", "curriculum", "newsletter").
4. "navLabel": 1-2 word navigation label.
5. "surfaceTone": alternate "base" and "alt" for middle sections, "base" for header/hero, "accent" for newsletter/cta, "contrast" for footer.
6. "animPreset": follow MOTION_LEVEL ("none" if "none" or header/footer; "stagger-children" for card/directory grids; "fade-up" otherwise).
7. Output ONLY valid JSON matching the schema.`;

export async function generateContentArchitectureAction(params: {
  brief: SiteBriefInput;
  sections: ArchitectureSectionInput[];
}): Promise<PageArchitecturePlan> {
  const { brief, sections } = params;
  const fallback = buildFallbackContentArchitecture(brief, sections);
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
    brief.usp?.trim() ? `KEY OFFER / FOCUS: ${brief.usp.trim()}` : "",
    brief.audience?.trim() ? `READER / LEARNER PROFILE: ${brief.audience.trim()}` : "",
    `SECTIONS: ${JSON.stringify(sections)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const body = {
    contents: [{ role: "user", parts: [{ text: userInstruction }] }],
    systemInstruction: { parts: [{ text: CONTENT_ARCHITECT_PROMPT }] },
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

  type RawContentArch = {
    brandName?: string;
    tagline?: string;
    primaryCtaLabel?: string;
    secondaryCtaLabel?: string;
    sections?: Array<Partial<SectionBlueprintSlot>>;
  };

  const { data: parsed } = await callGeminiJson<RawContentArch>({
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
          s.type !== "docs-hero" &&
          s.type !== "hero" &&
          s.type !== "corp-hero",
      )
      .slice(0, 5)
      .map((s) => ({ label: s.navLabel, href: `#${s.anchorId}` }));

    const guideSlot = mergedSections.find(
      (s) =>
        s.type === "docs-sidebar-guide" ||
        s.type === "featured-editorial" ||
        s.type === "course-curriculum",
    );
    const apiOrNewsSlot = mergedSections.find(
      (s) =>
        s.type === "api-reference" ||
        s.type === "newsletter-archive" ||
        s.type === "contact",
    );

    return {
      ...fallback,
      brandName: parsed.brandName?.trim() || fallback.brandName,
      tagline: parsed.tagline?.trim() || fallback.tagline,
      primaryCtaLabel:
        parsed.primaryCtaLabel?.trim() || fallback.primaryCtaLabel,
      primaryCtaHref: guideSlot ? `#${guideSlot.anchorId}` : "#docs-guide",
      secondaryCtaLabel:
        parsed.secondaryCtaLabel?.trim() || fallback.secondaryCtaLabel,
      secondaryCtaHref: apiOrNewsSlot
        ? `#${apiOrNewsSlot.anchorId}`
        : "#api-reference",
      sections: mergedSections,
      navLinks: navLinks.length > 0 ? navLinks : fallback.navLinks,
    };
  }

  return fallback;
}