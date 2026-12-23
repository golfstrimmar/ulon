"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  ThemeMapping,
  ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  applySectionScopeModifiers,
  type CanvasTokens,
  CANDIDATE_MODELS,
  containsCyrillic,
  extractEnglishBrandName,
  makeShortUid,
  resolveThemeProxy,
} from "./aiSectionTokenUtils";
import {
  buildHeaderFromTemplates,
  type HeaderAiPlan,
  type HeaderBuilderOptions,
} from "./headerTemplateBuilder";
import type { GenerateSiteResult } from "./generateAiSiteAction";

export interface GenerateAiHeaderParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  canvasTokens?: CanvasTokens;
  headerOptions: HeaderBuilderOptions;
  isolatePalette?: boolean;
}

const HEADER_PLAN_SYSTEM_PROMPT = `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content and visual style tweaks for a website <header>, tailored to the user's business/topic.

RULES:
1. Language: ALWAYS write summary, brandName, menu items, submenu items, button labels, searchPlaceholder, and contact info strictly in English ONLY, regardless of the language of the user's prompt. If the prompt is in another language (e.g. Russian), translate and transliterate/adapt everything into natural English. Never output Cyrillic or non-English words.
2. Logo SVG: Provide 1-3 simple, clean SVG path "d" strings for a 24x24 viewBox stroke icon matching the topic (e.g. shield, leaf, bolt, cube, sparkles).
3. Menu items:
   - Provide 4 to 6 realistic English navigation items with anchor links like "#features", "#services", "#pricing", "#about", "#contact".
   - If "cascadingMenu" is true, make 1 or 2 menu items dropdowns by populating their "children" array (2-4 subitems, and optionally 1 subitem with nested 2nd-level "children" for cascading submenu!).
   - Mark the first plain item with isActive: true.
4. Buttons: Provide realistic English CTA button labels matching requested "buttonsCount" (e.g. primary "Get Started", secondary outline "Log in").
5. Search, Contacts & Languages: Set "searchPlaceholder" to a single short English word with no ellipsis (e.g. "Search"). Provide realistic domain-appropriate phone, email, English address, and 2-3 short language codes (e.g. ["EN", "DE", "FR"]).
6. Do NOT write HTML, CSS, or JS. Output ONLY JSON matching the schema.`;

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

function buildFallbackHeaderPlan(
  prompt: string,
  options: HeaderBuilderOptions,
): HeaderAiPlan {
  const brandName = extractEnglishBrandName(prompt, "Studio");

  const menuItems = [
    { label: "Home", href: "#top", isActive: true },
    {
      label: "Solutions",
      href: "#solutions",
      children: options.cascadingMenu
        ? [
            {
              label: "Platform",
              href: "#platform",
              children: [
                { label: "Analytics", href: "#analytics" },
                { label: "Automation", href: "#automation" },
              ],
            },
            { label: "Integrations", href: "#integrations" },
            { label: "Enterprise", href: "#enterprise" },
          ]
        : undefined,
    },
    { label: "Pricing", href: "#pricing" },
    { label: "Reviews", href: "#testimonials" },
    { label: "Contact", href: "#contact" },
  ];

  const buttons = [
    { label: "Get Started", variant: "primary" as const, href: "#contact" },
    { label: "Sign In", variant: "outline" as const, href: "#login" },
  ];

  return {
    summary: "Header built from ULON component templates",
    brandName,
    logoSvgPaths: [
      "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
      "M12 12l8-4.5M12 12v9M12 12 4 7.5",
    ],
    menuItems,
    buttons: buttons.slice(0, options.buttonsCount),
    searchPlaceholder: "Search",
    phone: "+1 (800) 555-0199",
    email: "hello@example.com",
    address: "120 Market St, Suite 400",
    languages: ["EN", "DE", "FR"],
    styleTweaks: {
      menuGapPx: 22,
    },
  };
}

export async function generateAiHeaderAction({
  prompt,
  themeStyle,
  themeMapping,
  canvasTokens,
  headerOptions,
  isolatePalette = false,
}: GenerateAiHeaderParams): Promise<GenerateSiteResult> {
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

  let plan: HeaderAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `OUTPUT LANGUAGE: English ONLY (translate/transliterate non-English prompt concepts into natural English; never output Cyrillic or non-English text).`,
      `USER PROMPT: ${prompt}`,
      `HEADER OPTIONS: ${JSON.stringify({
        includeLogo: headerOptions.includeLogo,
        includeMenu: headerOptions.includeMenu,
        cascadingMenu: headerOptions.cascadingMenu,
        buttonsCount: headerOptions.buttonsCount,
        searchType: headerOptions.searchType,
        includePhone: headerOptions.includePhone,
        includeEmail: headerOptions.includeEmail,
        includeAddress: headerOptions.includeAddress,
        includeLanguageSwitcher: headerOptions.includeLanguageSwitcher,
        arrangement: headerOptions.arrangement,
      })}`,
    ].join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: HEADER_PLAN_SYSTEM_PROMPT }] },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.45,
        responseSchema: {
          type: "OBJECT",
          properties: {
            summary: { type: "STRING" },
            brandName: { type: "STRING" },
            logoSvgPaths: {
              type: "ARRAY",
              items: { type: "STRING" },
            },
            menuItems: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  href: { type: "STRING" },
                  isActive: { type: "BOOLEAN" },
                  children: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        label: { type: "STRING" },
                        href: { type: "STRING" },
                        children: {
                          type: "ARRAY",
                          items: {
                            type: "OBJECT",
                            properties: {
                              label: { type: "STRING" },
                              href: { type: "STRING" },
                            },
                            required: ["label", "href"],
                          },
                        },
                      },
                      required: ["label", "href"],
                    },
                  },
                },
                required: ["label", "href"],
              },
            },
            buttons: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  variant: {
                    type: "STRING",
                    enum: ["primary", "outline", "ghost"],
                  },
                  href: { type: "STRING" },
                },
                required: ["label", "variant"],
              },
            },
            searchPlaceholder: { type: "STRING" },
            phone: { type: "STRING" },
            email: { type: "STRING" },
            address: { type: "STRING" },
            languages: {
              type: "ARRAY",
              items: { type: "STRING" },
            },
            styleTweaks: {
              type: "OBJECT",
              properties: {
                buttonRadiusPx: { type: "NUMBER" },
                menuGapPx: { type: "NUMBER" },
              },
            },
          },
          required: [
            "summary",
            "brandName",
            "logoSvgPaths",
            "menuItems",
            "buttons",
            "searchPlaceholder",
            "phone",
            "email",
            "address",
            "languages",
          ],
        },
      },
    };

    for (const model of CANDIDATE_MODELS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (!response.ok) continue;

        const resJson = await response.json();
        const rawText = extractGeminiJsonText(resJson);
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as HeaderAiPlan;
        if (
          parsed &&
          Array.isArray(parsed.menuItems) &&
          !containsCyrillic(parsed)
        ) {
          plan = parsed;
          break;
        }
      } catch {
        // try next model or fallback
      }
    }
  }

  if (!plan) {
    plan = buildFallbackHeaderPlan(prompt, headerOptions);
  }

  const singleSearchWord = (plan.searchPlaceholder || "")
    .replace(/\.+$/, "")
    .trim()
    .split(/\s+/)[0];
  plan.searchPlaceholder =
    singleSearchWord && /^[A-Za-z0-9-]+$/.test(singleSearchWord)
      ? singleSearchWord
      : "Search";

  const rawNodes: HtmlNode[] = buildHeaderFromTemplates({
    plan,
    options: headerOptions,
    theme: renderTheme,
    rootCssVars: "",
  });

  const nodes = applySectionScopeModifiers(rawNodes, makeShortUid());

  return {
    success: true,
    nodes,
    summary: plan.summary || "Header generated",
  };
}
