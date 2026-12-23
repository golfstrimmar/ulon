"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  ThemeMapping,
  ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import type {
  GenerateSiteResult,
  SectionLayoutVariant,
} from "./generateAiSiteAction";
import {
  applySectionScopeModifiers,
  CANDIDATE_MODELS,
  containsCyrillic,
  extractEnglishTopic,
  makeShortUid,
  resolveThemeProxy,
  type CanvasTokens,
} from "./aiSectionTokenUtils";
import { buildHeroFromTemplates, type HeroAiPlan } from "./heroTemplateBuilder";

export interface GenerateAiHeroParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  layoutVariant?: SectionLayoutVariant;
  heroAsSlider?: boolean;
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
1. ALWAYS write every visible field (summary, badge, title, subtitle, primaryButtonLabel, secondaryButtonLabel, backgroundImageAlt, slides, metrics) strictly in English ONLY, regardless of the language of the prompt. If the prompt is in another language, translate and adapt the meaning into natural English. Never output Cyrillic or non-English words.
2. Keep the headline strong and specific to the topic.
3. Provide 2 or 3 realistic metrics.
4. For slider prompts, provide exactly 3 distinct slides.
5. Do not write HTML or CSS.
6. Do not invent external image URLs.`;

async function loadServerThemeMapping(
  themeStyle?: string,
  themeMapping?: ThemeMapping,
): Promise<ThemeMapping | ThemeMappingPresetInput | undefined> {
  if (themeMapping) return themeMapping;
  if (!themeStyle || !themeStyle.trim()) return undefined;

  const safeId = themeStyle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  if (!safeId) return undefined;

  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "themes",
      `${safeId}.json`,
    );
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as ThemeMappingPresetInput;
  } catch {
    return undefined;
  }
}

function extractGeminiJsonText(responseJson: unknown): string | null {
  const candidates = (
    responseJson as {
      candidates?: Array<{
        content?: { parts?: Array<{ thought?: boolean; text?: string }> };
      }>;
    }
  )?.candidates;
  const parts = candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;

  const textPart =
    parts.find((p) => !p?.thought && typeof p?.text === "string")?.text ??
    parts[0]?.text;
  if (typeof textPart !== "string") return null;

  return textPart
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function buildFallbackHeroPlan(prompt: string): HeroAiPlan {
  const topic = extractEnglishTopic(
    prompt,
    80,
    "Modern solution for your business",
  );

  return {
    summary: "Hero section built from ULON templates",
    badge: "Next Generation",
    title: topic,
    subtitle:
      "Fast launch, clean structure, and measurable results built to help your product grow.",
    primaryButtonLabel: "Get Started",
    primaryButtonHref: "#contact",
    secondaryButtonLabel: "Learn More",
    secondaryButtonHref: "#features",
    backgroundImageAlt: "Product visualization",
    slides: [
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
    metrics: [
      { value: "99.9%", label: "Uptime" },
      { value: "2.4x", label: "Conversion lift" },
      { value: "<15m", label: "Setup time" },
    ],
  };
}

export async function generateAiHeroAction({
  prompt,
  themeStyle,
  themeMapping,
  layoutVariant = "auto",
  heroAsSlider,
  canvasTokens,
  isolatePalette = false,
}: GenerateAiHeroParams): Promise<GenerateSiteResult> {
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

  let plan: HeroAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `OUTPUT LANGUAGE: English ONLY (translate non-English prompt concepts into natural English; never output Cyrillic or non-English text).`,
      `USER PROMPT: ${prompt}`,
      `LAYOUT VARIANT: ${layoutVariant}`,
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
        const rawText = extractGeminiJsonText(responseJson);
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as HeroAiPlan;
        if (
          parsed &&
          typeof parsed.title === "string" &&
          !containsCyrillic(parsed)
        ) {
          plan = parsed;
          break;
        }
      } catch {
        // Try the next candidate model or the local template fallback.
      }
    }
  }

  if (!plan) plan = buildFallbackHeroPlan(prompt);

  const showSlider =
    typeof heroAsSlider === "boolean"
      ? heroAsSlider
      : /slider|слайдер|bunner|banner|баннер/i.test(prompt);

  const rawNodes: HtmlNode[] = buildHeroFromTemplates({
    plan,
    theme: renderTheme,
    layoutVariant,
    rootCssVars: "",
    showSlider,
  });

  const nodes = applySectionScopeModifiers(rawNodes, makeShortUid());

  return {
    success: true,
    nodes,
    summary: plan.summary || "Hero generated",
  };
}
