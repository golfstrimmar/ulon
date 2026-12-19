"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import {
  type CanvasTokens,
  applyCanvasTokensToNodes,
  applyIsolatedPaletteVars,
  buildCssVarThemeProxy,
  buildDefaultPaletteVars,
  buildThemeFromCanvasTokens,
  CANDIDATE_MODELS,
  resolveTheme,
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
  canvasTokens?: CanvasTokens;
  headerOptions: HeaderBuilderOptions;
  isolatePalette?: boolean;
}

const HEADER_PLAN_SYSTEM_PROMPT = `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content and visual style tweaks for a website <header>, tailored to the user's business/topic and language.

RULES:
1. Language: Write brandName, menu items, submenu items, button labels, searchPlaceholder, and contact info in the SAME language as the user's prompt.
2. Logo SVG: Provide 1-3 simple, clean SVG path "d" strings for a 24x24 viewBox stroke icon matching the topic (e.g. shield, leaf, bolt, cube, sparkles).
3. Menu items:
   - Provide 4 to 6 realistic navigation items with anchor links like "#features", "#services", "#pricing", "#about", "#contact".
   - If "cascadingMenu" is true, make 1 or 2 menu items dropdowns by populating their "children" array (2-4 subitems, and optionally 1 subitem with nested 2nd-level "children" for cascading submenu!).
   - Mark the first plain item with isActive: true.
4. Buttons: Provide realistic CTA button labels matching requested "buttonsCount" (e.g. primary "Get Started" / "Записаться", secondary outline "Log in" / "Войти").
5. Search, Contacts & Languages: Set "searchPlaceholder" to a single short word with no ellipsis (e.g. "Search" or "Поиск"). Provide realistic domain-appropriate phone, email, address, and 2-3 short language codes (e.g. ["EN", "DE", "RU"]).
6. Do NOT write HTML or JS. Output ONLY JSON matching the schema.`;

function buildFallbackHeaderPlan(
  prompt: string,
  options: HeaderBuilderOptions,
): HeaderAiPlan {
  const isRu = /[а-яё]/i.test(prompt);
  const words = prompt
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const brandName = words[0]
    ? words[0].charAt(0).toUpperCase() + words[0].slice(1, 14)
    : isRu
      ? "Студия"
      : "Studio";

  const menuItems = isRu
    ? [
        { label: "Главная", href: "#top", isActive: true },
        {
          label: "Услуги",
          href: "#services",
          children: options.cascadingMenu
            ? [
                {
                  label: "Разработка",
                  href: "#dev",
                  children: [
                    { label: "Веб-сайты", href: "#websites" },
                    { label: "Интернет-магазины", href: "#shops" },
                  ],
                },
                { label: "Дизайн и UX", href: "#design" },
                { label: "Поддержка", href: "#support" },
              ]
            : undefined,
        },
        { label: "Тарифы", href: "#pricing" },
        { label: "Отзывы", href: "#testimonials" },
        { label: "Контакты", href: "#contact" },
      ]
    : [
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

  const buttons = isRu
    ? [
        {
          label: "Оставить заявку",
          variant: "primary" as const,
          href: "#contact",
        },
        { label: "Войти", variant: "outline" as const, href: "#login" },
      ]
    : [
        { label: "Get Started", variant: "primary" as const, href: "#contact" },
        { label: "Sign In", variant: "outline" as const, href: "#login" },
      ];

  return {
    summary: isRu
      ? "Header собран из готовых шаблонов ULON"
      : "Header built from ULON component templates",
    brandName,
    logoSvgPaths: [
      "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
      "M12 12l8-4.5M12 12v9M12 12 4 7.5",
    ],
    menuItems,
    buttons: buttons.slice(0, options.buttonsCount),
    searchPlaceholder: isRu ? "Поиск" : "Search",
    phone: "+1 (800) 555-0199",
    email: "hello@example.com",
    address: isRu ? "ул. Центральная, 12" : "120 Market St, Suite 400",
    languages: isRu ? ["RU", "EN", "DE"] : ["EN", "DE", "FR"],
    styleTweaks: {
      menuGapPx: 22,
    },
  };
}

export async function generateAiHeaderAction({
  prompt,
  themeStyle,
  canvasTokens,
  headerOptions,
  isolatePalette = false,
}: GenerateAiHeaderParams): Promise<GenerateSiteResult> {
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();

  const existingColors = canvasTokens?.colors ?? [];
  const hasCanvasColors = existingColors.length > 0;
  const resolvedTheme = resolveTheme(themeStyle, prompt);
  const defaultVars = hasCanvasColors
    ? []
    : buildDefaultPaletteVars(resolvedTheme);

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

  const rootCssVars =
    hasCanvasColors || isolatePalette
      ? ""
      : `:root {\n${defaultVars.map((v) => `  ${v.name}: ${v.value};`).join("\n")}\n}`;

  let plan: HeaderAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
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
        const rawText = resJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as HeaderAiPlan;
        if (parsed && Array.isArray(parsed.menuItems)) {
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
    singleSearchWord || (/[а-яё]/i.test(prompt) ? "Поиск" : "Search");

  const rawNodes: HtmlNode[] = buildHeaderFromTemplates({
    plan,
    options: headerOptions,
    theme: renderTheme,
    rootCssVars,
  });

  const alignedNodes = applyCanvasTokensToNodes(rawNodes, activeTokens, {
    rewriteColors: false,
  });

  const finalNodes =
    !hasCanvasColors && isolatePalette
      ? applyIsolatedPaletteVars(alignedNodes, defaultVars, resolvedTheme.id)
      : alignedNodes;

  return {
    success: true,
    nodes: finalNodes,
    summary: plan.summary || "Header generated",
  };
}
