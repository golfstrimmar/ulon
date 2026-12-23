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
  buildFooterFromTemplates,
  type FooterAiPlan,
  type FooterBuilderOptions,
} from "./footerTemplateBuilder";
import type { GenerateSiteResult } from "./generateAiSiteAction";

export interface GenerateAiFooterParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  canvasTokens?: CanvasTokens;
  footerOptions: FooterBuilderOptions;
  isolatePalette?: boolean;
}

const FOOTER_PLAN_SYSTEM_PROMPT = `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content for a website <footer>, tailored to the user's business/topic.

RULES:
1. Language: ALWAYS write ALL visible fields (summary, brandName, description, columns, newsletter copy, ctaButtonLabel, address, workingHours, copyright, legalLinks, backToTopLabel) strictly in English ONLY, regardless of the language of the user's prompt. If the prompt is in another language (e.g. Russian), translate and transliterate/adapt everything into natural English. Never output Cyrillic or non-English words.
2. Logo SVG: Provide 1-3 simple, clean SVG path "d" strings for a 24x24 viewBox stroke icon matching the topic.
3. Columns: Provide EXACTLY the requested number of navigation columns ("menuColumnsCount", 3 to 5 links per column) with realistic English labels and anchor links like "#features", "#pricing", "#about", "#blog", "#contact". If menuColumnsCount is 0, return an empty array [].
4. Newsletter / CTA: Provide concise, domain-appropriate English title, subtitle, short email input label ("Email" or "Your email"), button label ("Subscribe"), consent text, and CTA button label.
5. Contacts & Legal: Provide realistic phone, email, English address, workingHours, 2-3 short language codes (e.g. ["EN", "DE", "FR"]), English copyright notice with current year 2026, and 2-3 English legal links (Privacy Policy, Terms of Service, Cookies).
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

function buildFallbackFooterPlan(
  prompt: string,
  options: FooterBuilderOptions,
): FooterAiPlan {
  const brandName = extractEnglishBrandName(prompt, "Studio");

  const allColumns = [
    {
      title: "Product",
      links: [
        { label: "Features", href: "#features" },
        { label: "Pricing", href: "#pricing" },
        { label: "Integrations", href: "#integrations" },
        { label: "Changelog", href: "#changelog" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About Us", href: "#about" },
        { label: "Careers", href: "#careers" },
        { label: "Blog", href: "#blog" },
        { label: "Press", href: "#press" },
      ],
    },
    {
      title: "Support",
      links: [
        { label: "Help Center", href: "#faq" },
        { label: "Documentation", href: "#docs" },
        { label: "Contact", href: "#contact" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Case Studies", href: "#cases" },
        { label: "Partners", href: "#partners" },
        { label: "System Status", href: "#status" },
      ],
    },
  ];

  return {
    summary: "Footer built from ULON component templates",
    brandName,
    logoSvgPaths: [
      "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
      "M12 12l8-4.5M12 12v9M12 12 4 7.5",
    ],
    description:
      "Building reliable digital products and thoughtful experiences that help modern teams grow.",
    columns: allColumns.slice(0, options.menuColumnsCount),
    newsletterTitle: "Stay in the loop",
    newsletterSubtitle: "Get product updates and curated insights once a week.",
    newsletterPlaceholder: "Your email",
    newsletterButtonLabel: "Subscribe",
    newsletterConsentText: "I agree to the Privacy Policy",
    ctaButtonLabel: "Get in touch",
    ctaButtonHref: "#contact",
    phone: "+1 (800) 555-0199",
    email: "hello@example.com",
    address: "120 Market St, Suite 400",
    workingHours: "Mon–Fri: 09:00 – 18:00",
    languages: ["EN", "DE", "FR"],
    copyright: `© 2026 ${brandName}. All rights reserved.`,
    legalLinks: [
      { label: "Privacy Policy", href: "#privacy" },
      { label: "Terms of Service", href: "#terms" },
      { label: "Cookies", href: "#cookies" },
    ],
    backToTopLabel: "Top",
  };
}

export async function generateAiFooterAction({
  prompt,
  themeStyle,
  themeMapping,
  canvasTokens,
  footerOptions,
  isolatePalette = false,
}: GenerateAiFooterParams): Promise<GenerateSiteResult> {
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

  let plan: FooterAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `OUTPUT LANGUAGE: English ONLY (translate/transliterate non-English prompt concepts into natural English; never output Cyrillic or non-English text).`,
      `USER PROMPT: ${prompt}`,
      `FOOTER OPTIONS: ${JSON.stringify(footerOptions)}`,
    ].join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: FOOTER_PLAN_SYSTEM_PROMPT }] },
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
            description: { type: "STRING" },
            columns: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  links: {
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
                required: ["title", "links"],
              },
            },
            newsletterTitle: { type: "STRING" },
            newsletterSubtitle: { type: "STRING" },
            newsletterPlaceholder: { type: "STRING" },
            newsletterButtonLabel: { type: "STRING" },
            newsletterConsentText: { type: "STRING" },
            ctaButtonLabel: { type: "STRING" },
            ctaButtonHref: { type: "STRING" },
            phone: { type: "STRING" },
            email: { type: "STRING" },
            address: { type: "STRING" },
            workingHours: { type: "STRING" },
            languages: {
              type: "ARRAY",
              items: { type: "STRING" },
            },
            copyright: { type: "STRING" },
            legalLinks: {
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
            backToTopLabel: { type: "STRING" },
          },
          required: [
            "summary",
            "brandName",
            "logoSvgPaths",
            "description",
            "columns",
            "newsletterTitle",
            "newsletterSubtitle",
            "newsletterPlaceholder",
            "newsletterButtonLabel",
            "newsletterConsentText",
            "ctaButtonLabel",
            "ctaButtonHref",
            "phone",
            "email",
            "address",
            "workingHours",
            "languages",
            "copyright",
            "legalLinks",
            "backToTopLabel",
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

        const parsed = JSON.parse(rawText) as FooterAiPlan;
        if (
          parsed &&
          Array.isArray(parsed.columns) &&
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
    plan = buildFallbackFooterPlan(prompt, footerOptions);
  }

  const rawNodes: HtmlNode[] = buildFooterFromTemplates({
    plan,
    options: footerOptions,
    theme: renderTheme,
    rootCssVars: "",
  });

  const nodes = applySectionScopeModifiers(rawNodes, makeShortUid());

  return {
    success: true,
    nodes,
    summary: plan.summary || "Footer generated",
  };
}
