"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import type { GenerateSiteResult } from "./generateAiSiteAction";
import type { SectionLayoutVariant } from "./generateAiSiteAction";
import {
  CANDIDATE_MODELS,
  applyCanvasTokensToNodes,
  applyIsolatedPaletteVars,
  buildCssVarThemeProxy,
  buildDefaultPaletteVars,
  buildRootStyleNode,
  buildThemeFromCanvasTokens,
  resolveTheme,
  type CanvasTokens,
} from "./aiSectionTokenUtils";
import {
  buildHeroFromTemplates,
  type HeroAiPlan,
} from "./heroTemplateBuilder";

export interface GenerateAiHeroParams {
  prompt: string;
  themeStyle?: string;
  layoutVariant?: SectionLayoutVariant;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
}

const HERO_PLAN_SYSTEM_PROMPT = `You are a senior UI designer and content strategist.
Create a concise JSON plan for a production hero section.
Output ONLY valid JSON matching this schema:
{
  "summary": "Short description",
  "badge": "Short badge or eyebrow",
  "title": "Specific headline",
  "subtitle": "Specific supporting copy",
  "primaryButtonLabel": "CTA label",
  "primaryButtonHref": "#contact",
  "secondaryButtonLabel": "Secondary CTA label",
  "secondaryButtonHref": "#features",
  "backgroundImageAlt": "Descriptive image alternative",
  "slides": [{ "title": "Slide headline", "subtitle": "Slide copy", "buttonLabel": "Slide CTA" }],
  "metrics": [{ "value": "99.9%", "label": "Short metric label" }]
}
Rules:
1. Write every visible field in the same language as the prompt.
2. Keep the headline strong and specific to the topic.
3. Provide 2 or 3 realistic metrics.
4. For slider prompts, provide exactly 3 distinct slides.
5. Do not write HTML or CSS.
5. Do not invent external image URLs.`;

function buildFallbackHeroPlan(prompt: string): HeroAiPlan {
  const isRu = /[а-яё]/i.test(prompt);
  const topic = prompt.trim().slice(0, 80) || (isRu ? "Современное решение для бизнеса" : "Modern solution for your business");

  return {
    summary: isRu ? "Hero-секция собрана из шаблонов ULON" : "Hero section built from ULON templates",
    badge: isRu ? "Новое поколение" : "Next Generation",
    title: topic,
    subtitle: isRu
      ? "Быстрый запуск, продуманная структура и результат, который помогает расти вашему проекту."
      : "Fast launch, clean structure, and measurable results built to help your product grow.",
    primaryButtonLabel: isRu ? "Начать сейчас" : "Get Started",
    primaryButtonHref: "#contact",
    secondaryButtonLabel: isRu ? "Узнать больше" : "Learn More",
    secondaryButtonHref: "#features",
    backgroundImageAlt: isRu ? "Визуализация решения" : "Product visualization",
    slides: isRu
      ? [
          { title: "Запускайте быстрее", subtitle: "Готовая структура для вашего цифрового продукта.", buttonLabel: "Начать" },
          { title: "Увеличивайте рост", subtitle: "Понятные метрики и акцентные действия.", buttonLabel: "Посмотреть" },
          { title: "Масштабируйте смело", subtitle: "Продуманный опыт для команды и клиентов.", buttonLabel: "Подробнее" },
        ]
      : [
          { title: "Launch faster", subtitle: "A production-ready structure for your digital product.", buttonLabel: "Get Started" },
          { title: "Grow with clarity", subtitle: "Clear metrics and focused calls to action.", buttonLabel: "View Results" },
          { title: "Scale confidently", subtitle: "A thoughtful experience for teams and customers.", buttonLabel: "Learn More" },
        ],
    metrics: isRu
      ? [
          { value: "99.9%", label: "Аптайм" },
          { value: "2.4x", label: "Рост конверсии" },
          { value: "<15m", label: "Быстрый старт" },
        ]
      : [
          { value: "99.9%", label: "Uptime" },
          { value: "2.4x", label: "Conversion lift" },
          { value: "<15m", label: "Setup time" },
        ],
  };
}

export async function generateAiHeroAction({
  prompt,
  themeStyle,
  layoutVariant = "auto",
  canvasTokens,
  isolatePalette = false,
}: GenerateAiHeroParams): Promise<GenerateSiteResult> {
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();
  const existingColors = canvasTokens?.colors ?? [];
  const hasCanvasColors = existingColors.length > 0;
  const resolvedTheme = resolveTheme(themeStyle, prompt);
  const defaultVars = hasCanvasColors ? [] : buildDefaultPaletteVars(resolvedTheme);

  const activeTokens: CanvasTokens = {
    colors: hasCanvasColors ? existingColors : defaultVars,
    fontVars: canvasTokens?.fontVars ?? [],
    defaultFont: canvasTokens?.defaultFont,
    fontFamilies: canvasTokens?.fontFamilies,
    textClasses: canvasTokens?.textClasses ?? [],
  };

  const renderTheme = hasCanvasColors
    ? buildThemeFromCanvasTokens(existingColors, resolvedTheme)
    : buildCssVarThemeProxy(resolvedTheme);

  const rootCssVars = hasCanvasColors || isolatePalette
    ? ""
    : `:root {\n${defaultVars.map((variable) => `  ${variable.name}: ${variable.value};`).join("\n")}\n}`;

  let plan: HeroAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `USER PROMPT: ${prompt}`,
      `LAYOUT VARIANT: ${layoutVariant}`,
      `THEME: ${resolvedTheme.name}`,
    ].join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: HERO_PLAN_SYSTEM_PROMPT }] },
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
            "slides",
            "metrics",
          ],
        },
      },
    };

    for (const model of CANDIDATE_MODELS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: controller.signal,
          },
        );
        clearTimeout(timeoutId);

        if (!response.ok) continue;

        const responseJson = await response.json();
        const rawText = responseJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as HeroAiPlan;
        if (parsed && typeof parsed.title === "string") {
          plan = parsed;
          break;
        }
      } catch {
        // Try the next candidate model or the local template fallback.
      }
    }
  }

  if (!plan) plan = buildFallbackHeroPlan(prompt);

  const showSlider = /slider|слайдер|bunner|banner|баннер/i.test(prompt);
  const rawNodes: HtmlNode[] = buildHeroFromTemplates({
    plan,
    theme: renderTheme,
    layoutVariant,
    rootCssVars,
    showSlider,
  });

  let alignedNodes = applyCanvasTokensToNodes(rawNodes, activeTokens, {
    rewriteColors: false,
  });

  if (rootCssVars) {
    alignedNodes = [buildRootStyleNode(defaultVars), ...alignedNodes];
  }

  if (!hasCanvasColors && isolatePalette) {
    alignedNodes = applyIsolatedPaletteVars(
      alignedNodes,
      defaultVars,
      resolvedTheme.id,
    );
  }

  return {
    success: true,
    nodes: alignedNodes,
    summary: plan.summary || "Hero generated",
  };
}
