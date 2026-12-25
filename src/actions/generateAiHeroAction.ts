"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import type {
  GenerateSiteResult,
  SectionLayoutVariant,
} from "./generateAiSiteAction";
import {
  applySectionScopeModifiers,
  containsCyrillic,
  extractEnglishTopic,
  makeShortUid,
  resolveThemeProxy,
  type CanvasTokens,
} from "./ai/themeTokens";
import { callGeminiJson, loadServerThemeMapping } from "./ai/geminiClient";
import {
  buildHeroFromTemplates,
  type HeroAiPlan,
} from "./ai/builders/heroTemplateBuilder";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  SiteBriefInput,
  SiteLanguage,
  VisualDensity,
} from "./generatePageArchitectureAction";

export interface GenerateAiHeroParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  layoutVariant?: SectionLayoutVariant;
  heroAsSlider?: boolean;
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
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
}

export interface ExtendedHeroAiPlan extends HeroAiPlan {
  proofText?: string;
  mockupTitle?: string;
  mockupStatus?: string;
  mockupRows?: Array<{ label: string; value: string; delta?: string }>;
}

function buildSystemPrompt(language: SiteLanguage): string {
  const langRule =
    language === "ru"
      ? `1. Language: Write ALL visible fields (summary, badge, title, subtitle, primaryButtonLabel, secondaryButtonLabel, proofText, mockupTitle, mockupStatus, mockupRows, slides, metrics) strictly in natural, persuasive Russian.`
      : `1. Language: ALWAYS write every visible field strictly in English ONLY, regardless of the language of the prompt. Never output Cyrillic.`;

  return `You are a senior UI designer and conversion copywriter.
Create a concise JSON plan for a rich, high-converting hero section.
Output ONLY valid JSON matching the schema.
Rules:
${langRule}
2. Keep the headline strong, outcome-driven, and specific to the USP and target audience.
3. Provide 3 realistic KPI metrics (value + short label).
4. Provide "proofText" (short trust line like "Trusted by 2,400+ teams · 4.9/5 rating").
5. Provide "mockupTitle", "mockupStatus" (e.g. "Live" or "Active"), and 3 "mockupRows" (realistic product/service dashboard items with label, value, and positive delta like "+24%").
6. Provide 3 distinct slides for slider mode.
7. Do not write HTML, CSS, or external image URLs.`;
}

function buildFallbackHeroPlan(
  params: GenerateAiHeroParams,
): ExtendedHeroAiPlan {
  const language: SiteLanguage = params.brief?.language === "ru" ? "ru" : "en";
  const isRu = language === "ru";
  const topic = isRu
    ? params.brief?.usp?.trim() || "Современная платформа для роста бизнеса"
    : params.brief?.usp?.trim() ||
      extractEnglishTopic(
        params.prompt,
        80,
        "Modern solution for your business",
      );

  return {
    summary: "Hero section built from ULON templates",
    badge: isRu ? "Новое поколение" : "Next Generation",
    title: topic,
    subtitle: isRu
      ? "Быстрый запуск, прозрачные процессы и измеримый рост конверсии с первого дня работы."
      : "Fast launch, clean structure, and measurable results built to help your product grow.",
    primaryButtonLabel:
      params.primaryCtaLabel || (isRu ? "Начать бесплатно" : "Get Started"),
    primaryButtonHref: params.primaryCtaHref || "#contact",
    secondaryButtonLabel:
      params.secondaryCtaLabel ||
      (isRu ? "Смотреть возможности" : "Learn More"),
    secondaryButtonHref: params.secondaryCtaHref || "#features",
    backgroundImageAlt: "Product visualization",
    proofText: isRu
      ? "Нам доверяют 2 400+ команд · Оценка 4.9/5"
      : "Trusted by 2,400+ teams · 4.9/5 average rating",
    mockupTitle: isRu ? "Обзор показателей" : "Live Performance",
    mockupStatus: isRu ? "В реальном времени" : "Live Sync",
    mockupRows: isRu
      ? [
          { label: "Конверсия воронки", value: "38.4%", delta: "+14%" },
          { label: "Скорость отклика", value: "42 мс", delta: "-31%" },
          { label: "Удержание клиентов", value: "94.2%", delta: "+8.5%" },
        ]
      : [
          { label: "Funnel Conversion", value: "38.4%", delta: "+14%" },
          { label: "Response Time", value: "42 ms", delta: "-31%" },
          { label: "Net Retention", value: "94.2%", delta: "+8.5%" },
        ],
    slides: isRu
      ? [
          {
            title: "Запускайтесь быстрее",
            subtitle: "Готовая архитектура и чёткий фокус на результате.",
            buttonLabel: "Начать",
          },
          {
            title: "Управляйте метриками",
            subtitle: "Прозрачная аналитика по каждому этапу воронки.",
            buttonLabel: "Смотреть",
          },
          {
            title: "Масштабируйтесь уверенно",
            subtitle: "Надёжная инфраструктура для роста команды.",
            buttonLabel: "Подробнее",
          },
        ]
      : [
          {
            title: "Launch faster",
            subtitle: "A production-ready structure for your digital product.",
            buttonLabel: "Get Started",
          },
          {
            title: "Grow with clarity",
            subtitle: "Clear metrics and focused calls to action.",
            buttonLabel: "View Results",
          },
          {
            title: "Scale confidently",
            subtitle: "A thoughtful experience for teams and customers.",
            buttonLabel: "Learn More",
          },
        ],
    metrics: isRu
      ? [
          { value: "99.9%", label: "Надёжность" },
          { value: "2.4x", label: "Рост заявок" },
          { value: "<15м", label: "Запуск" },
        ]
      : [
          { value: "99.9%", label: "Uptime" },
          { value: "2.4x", label: "Conversion lift" },
          { value: "<15m", label: "Setup time" },
        ],
  };
}

export async function generateAiHeroAction(
  params: GenerateAiHeroParams,
): Promise<GenerateSiteResult> {
  const {
    prompt,
    themeStyle,
    themeMapping,
    layoutVariant = "auto",
    heroAsSlider,
    canvasTokens,
    isolatePalette = false,
    brief,
    anchorId = "hero",
    surfaceTone = "base",
    density = "rich",
    animPreset,
    parallaxSpeed,
    hasBgImage,
    bgOverlayOpacity,
    countUpStats,
    primaryCtaLabel,
    primaryCtaHref,
    secondaryCtaLabel,
    secondaryCtaHref,
  } = params;

  const language: SiteLanguage = brief?.language === "ru" ? "ru" : "en";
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

  let plan: ExtendedHeroAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `OUTPUT LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
      `TONE: ${brief?.tone ?? "saas"}`,
      `USER PROMPT: ${prompt}`,
      brief?.usp?.trim() ? `KEY OFFER / USP: ${brief.usp.trim()}` : "",
      brief?.audience?.trim()
        ? `TARGET AUDIENCE: ${brief.audience.trim()}`
        : "",
      `LAYOUT VARIANT: ${layoutVariant}`,
    ]
      .filter(Boolean)
      .join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: buildSystemPrompt(language) }] },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.45,
        responseSchema: {
          type: "OBJECT",
          properties: {
            summary: { type: "STRING" },
            badge: { type: "STRING" },
            title: { type: "STRING" },
            subtitle: { type: "STRING" },
            primaryButtonLabel: { type: "STRING" },
            primaryButtonHref: { type: "STRING" },
            secondaryButtonLabel: { type: "STRING" },
            secondaryButtonHref: { type: "STRING" },
            backgroundImageAlt: { type: "STRING" },
            proofText: { type: "STRING" },
            mockupTitle: { type: "STRING" },
            mockupStatus: { type: "STRING" },
            mockupRows: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  value: { type: "STRING" },
                  delta: { type: "STRING" },
                },
                required: ["label", "value"],
              },
            },
            slides: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  subtitle: { type: "STRING" },
                  buttonLabel: { type: "STRING" },
                },
                required: ["title", "subtitle", "buttonLabel"],
              },
            },
            metrics: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  value: { type: "STRING" },
                  label: { type: "STRING" },
                },
                required: ["value", "label"],
              },
            },
          },
          required: [
            "summary",
            "badge",
            "title",
            "subtitle",
            "primaryButtonLabel",
            "primaryButtonHref",
            "secondaryButtonLabel",
            "secondaryButtonHref",
            "backgroundImageAlt",
            "proofText",
            "mockupTitle",
            "mockupStatus",
            "mockupRows",
            "slides",
            "metrics",
          ],
        },
      },
    };

    const { data } = await callGeminiJson<ExtendedHeroAiPlan>({
      apiKey,
      body,
      timeoutMs: 20000,
      validate: (parsed) =>
        typeof parsed.title === "string" &&
        (language === "ru" || !containsCyrillic(parsed)),
    });
    plan = data;
  }

  if (!plan) plan = buildFallbackHeroPlan(params);

  if (primaryCtaLabel) plan.primaryButtonLabel = primaryCtaLabel;
  if (primaryCtaHref) plan.primaryButtonHref = primaryCtaHref;
  if (secondaryCtaLabel) plan.secondaryButtonLabel = secondaryCtaLabel;
  if (secondaryCtaHref) plan.secondaryButtonHref = secondaryCtaHref;

  const showSlider =
    typeof heroAsSlider === "boolean"
      ? heroAsSlider
      : /slider|слайдер|bunner|banner|баннер/i.test(prompt);

  const resolvedAnimPreset: SectionAnimPreset =
    animPreset ??
    (brief?.motionLevel && brief.motionLevel !== "none" ? "fade-up" : "none");

  const resolvedParallaxSpeed =
    typeof parallaxSpeed === "number"
      ? parallaxSpeed
      : brief?.parallaxScope && brief.parallaxScope !== "none"
        ? 0.22
        : 0;

  const resolvedHasBgImage =
    typeof hasBgImage === "boolean"
      ? hasBgImage
      : brief?.bgMediaMode
        ? brief.bgMediaMode !== "none"
        : undefined;

  const resolvedCountUp =
    typeof countUpStats === "boolean"
      ? countUpStats
      : Boolean(brief?.motionLevel && brief.motionLevel !== "none");

  const rawNodes: HtmlNode[] = buildHeroFromTemplates({
    plan,
    theme: renderTheme,
    layoutVariant,
    rootCssVars: "",
    showSlider,
    anchorId,
    surfaceTone,
    density,
    animPreset: resolvedAnimPreset,
    parallaxSpeed: resolvedParallaxSpeed,
    hasBgImage: resolvedHasBgImage,
    bgOverlayOpacity,
    countUpStats: resolvedCountUp,
  });

  const nodes = applySectionScopeModifiers(rawNodes, makeShortUid());

  return {
    success: true,
    nodes,
    summary: plan.summary || "Hero generated",
  };
}
