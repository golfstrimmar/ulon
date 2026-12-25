"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  applySectionScopeModifiers,
  type CanvasTokens,
  containsCyrillic,
  extractEnglishBrandName,
  makeShortUid,
  resolveThemeProxy,
} from "./ai/themeTokens";
import { callGeminiJson, loadServerThemeMapping } from "./ai/geminiClient";
import {
  buildHeaderFromTemplates,
  type HeaderAiPlan,
  type HeaderBuilderOptions,
} from "./ai/builders/header/headerTemplateBuilder";
import type { GenerateSiteResult } from "./generateAiSiteAction";
import type { SiteLanguage, SiteTone } from "./generatePageArchitectureAction";

export interface GenerateAiHeaderParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  canvasTokens?: CanvasTokens;
  headerOptions: HeaderBuilderOptions;
  isolatePalette?: boolean;
  language?: SiteLanguage;
  tone?: SiteTone;
  brandName?: string;
  navLinks?: Array<{ label: string; href: string }>;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  anchorId?: string;
}

function buildSystemPrompt(language: SiteLanguage): string {
  const langRule =
    language === "ru"
      ? `1. Language: Write ALL visible fields (summary, menu items, submenu items, button labels, searchPlaceholder, address) in natural, concise Russian (brandName can stay Latin if appropriate).`
      : `1. Language: ALWAYS write summary, brandName, menu items, submenu items, button labels, searchPlaceholder, and contact info strictly in English ONLY, regardless of the language of the user's prompt. Never output Cyrillic.`;

  return `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content and visual style tweaks for a website <header>, tailored to the user's business/topic.

RULES:
${langRule}
2. Logo SVG: Provide 1-3 simple, clean SVG path "d" strings for a 24x24 viewBox stroke icon matching the topic.
3. Menu items:
   - If PROVIDED_NAV_LINKS are supplied, use those EXACT labels and hrefs as your primary menu items so navigation matches actual sections on the page!
   - Otherwise provide 4 to 6 realistic navigation items with anchor links.
   - If "cascadingMenu" is true, make 1 or 2 menu items dropdowns by populating their "children" array (2-4 subitems, and optionally 1 subitem with nested 2nd-level "children").
   - Mark the first plain item with isActive: true.
4. Buttons: Provide realistic CTA button labels matching requested "buttonsCount".
5. Search, Contacts & Languages: Set "searchPlaceholder" to a single short word with no ellipsis (e.g. "Search" or "Поиск"). Provide realistic phone, email, address, and 2-3 language codes (e.g. ["EN", "DE", "FR"]).
6. Do NOT write HTML, CSS, or JS. Output ONLY JSON matching the schema.`;
}

function buildFallbackHeaderPlan(params: GenerateAiHeaderParams): HeaderAiPlan {
  const {
    prompt,
    headerOptions: options,
    language = "en",
    brandName: forcedBrand,
    navLinks,
    primaryCtaLabel,
    primaryCtaHref,
  } = params;
  const brandName = forcedBrand || extractEnglishBrandName(prompt, "Studio");
  const isRu = language === "ru";

  const baseMenu =
    navLinks && navLinks.length > 0
      ? navLinks.map((lnk, idx) => ({
          label: lnk.label,
          href: lnk.href,
          isActive: idx === 0,
          ...(idx === 1 && options.cascadingMenu
            ? {
                children: [
                  {
                    label: isRu ? "Модули" : "Platform",
                    href: lnk.href,
                    children: [
                      {
                        label: isRu ? "Аналитика" : "Analytics",
                        href: lnk.href,
                      },
                      {
                        label: isRu ? "Автоматизация" : "Automation",
                        href: lnk.href,
                      },
                    ],
                  },
                  {
                    label: isRu ? "Интеграции" : "Integrations",
                    href: lnk.href,
                  },
                ],
              }
            : {}),
        }))
      : [
          { label: isRu ? "Главная" : "Home", href: "#top", isActive: true },
          {
            label: isRu ? "Решения" : "Solutions",
            href: "#features",
            children: options.cascadingMenu
              ? [
                  {
                    label: isRu ? "Платформа" : "Platform",
                    href: "#platform",
                    children: [
                      {
                        label: isRu ? "Аналитика" : "Analytics",
                        href: "#stats",
                      },
                      {
                        label: isRu ? "Автоматизация" : "Automation",
                        href: "#features",
                      },
                    ],
                  },
                  {
                    label: isRu ? "Интеграции" : "Integrations",
                    href: "#features",
                  },
                ]
              : undefined,
          },
          { label: isRu ? "Тарифы" : "Pricing", href: "#pricing" },
          { label: isRu ? "Отзывы" : "Reviews", href: "#reviews" },
          { label: isRu ? "Контакты" : "Contact", href: "#contact" },
        ];

  const buttons = [
    {
      label: primaryCtaLabel || (isRu ? "Начать" : "Get Started"),
      variant: "primary" as const,
      href: primaryCtaHref || "#contact",
    },
    {
      label: isRu ? "Войти" : "Sign In",
      variant: "outline" as const,
      href: "#login",
    },
  ];

  return {
    summary: "Header built from ULON component templates",
    brandName,
    logoSvgPaths: [
      "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
      "M12 12l8-4.5M12 12v9M12 12 4 7.5",
    ],
    menuItems: baseMenu,
    buttons: buttons.slice(0, options.buttonsCount),
    searchPlaceholder: isRu ? "Поиск" : "Search",
    phone: "+1 (800) 555-0199",
    email: "hello@example.com",
    address: isRu ? "Москва, ул. Тверская 12" : "120 Market St, Suite 400",
    languages: isRu ? ["RU", "EN", "DE"] : ["EN", "DE", "FR"],
    styleTweaks: { menuGapPx: 22 },
  };
}

export async function generateAiHeaderAction(
  params: GenerateAiHeaderParams,
): Promise<GenerateSiteResult> {
  const {
    prompt,
    themeStyle,
    themeMapping,
    canvasTokens,
    headerOptions,
    isolatePalette = false,
    language = "en",
    tone = "saas",
    brandName,
    navLinks,
    primaryCtaLabel,
    primaryCtaHref,
    anchorId = "top",
  } = params;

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
      `OUTPUT LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
      `TONE: ${tone}`,
      `USER PROMPT: ${prompt}`,
      brandName ? `FIXED BRAND NAME: ${brandName}` : "",
      navLinks?.length ? `PROVIDED_NAV_LINKS: ${JSON.stringify(navLinks)}` : "",
      primaryCtaLabel
        ? `PRIMARY CTA: "${primaryCtaLabel}" -> ${primaryCtaHref || "#contact"}`
        : "",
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
            brandName: { type: "STRING" },
            logoSvgPaths: { type: "ARRAY", items: { type: "STRING" } },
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
            languages: { type: "ARRAY", items: { type: "STRING" } },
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

    const { data } = await callGeminiJson<HeaderAiPlan>({
      apiKey,
      body,
      timeoutMs: 20000,
      validate: (parsed) =>
        Array.isArray(parsed.menuItems) &&
        (language === "ru" || !containsCyrillic(parsed)),
    });
    plan = data;
  }

  if (!plan) {
    plan = buildFallbackHeaderPlan(params);
  }

  if (
    headerOptions.cascadingMenu &&
    Array.isArray(plan.menuItems) &&
    plan.menuItems.length > 0 &&
    !plan.menuItems.some((m) => Array.isArray(m.children) && m.children.length > 0)
  ) {
    const targetIdx = plan.menuItems.length > 1 ? 1 : 0;
    const targetItem = plan.menuItems[targetIdx];
    const isRu = language === "ru";
    targetItem.children = [
      {
        label: isRu ? "Модули" : "Platform",
        href: targetItem.href || "#features",
        children: [
          { label: isRu ? "Аналитика" : "Analytics", href: "#stats" },
          { label: isRu ? "Автоматизация" : "Automation", href: "#features" },
        ],
      },
      {
        label: isRu ? "Интеграции" : "Integrations",
        href: "#integrations",
      },
      {
        label: isRu ? "Кейсы" : "Case Studies",
        href: "#cases",
      },
    ];
  }

  if (brandName) {
    plan.brandName = brandName;
  }

  const singleSearchWord = (plan.searchPlaceholder || "")
    .replace(/\.+$/, "")
    .trim()
    .split(/\s+/)[0];
  plan.searchPlaceholder =
    singleSearchWord || (language === "ru" ? "Поиск" : "Search");

  const rawNodes: HtmlNode[] = buildHeaderFromTemplates({
    plan,
    options: headerOptions,
    theme: renderTheme,
    rootCssVars: "",
  });

  if (rawNodes[0] && anchorId) {
    rawNodes[0].attributes = {
      ...(rawNodes[0].attributes || {}),
      id: anchorId,
    };
  }

  const nodes = applySectionScopeModifiers(rawNodes, makeShortUid());

  return {
    success: true,
    nodes,
    summary: plan.summary || "Header generated",
  };
}
