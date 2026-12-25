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
  buildFooterFromTemplates,
  type FooterAiPlan,
  type FooterBuilderOptions,
} from "./ai/builders/footer/footerTemplateBuilder";
import type { GenerateSiteResult } from "./generateAiSiteAction";
import type { SiteLanguage, SiteTone } from "./generatePageArchitectureAction";

export interface GenerateAiFooterParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  canvasTokens?: CanvasTokens;
  footerOptions: FooterBuilderOptions;
  isolatePalette?: boolean;
  language?: SiteLanguage;
  tone?: SiteTone;
  brandName?: string;
  navLinks?: Array<{ label: string; href: string }>;
  anchorId?: string;
}

function buildSystemPrompt(language: SiteLanguage): string {
  const langRule =
    language === "ru"
      ? `1. Language: Write ALL visible fields (summary, description, columns, newsletter copy, ctaButtonLabel, address, workingHours, copyright, legalLinks, backToTopLabel) in natural Russian.`
      : `1. Language: ALWAYS write ALL visible fields strictly in English ONLY, regardless of the language of the user's prompt. Never output Cyrillic.`;

  return `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content for a website <footer>, tailored to the user's business/topic.

RULES:
${langRule}
2. Logo SVG: Provide 1-3 simple, clean SVG path "d" strings for a 24x24 viewBox stroke icon matching the topic.
3. Columns: Provide EXACTLY the requested number of navigation columns ("menuColumnsCount", 3 to 5 links per column). Use PROVIDED_NAV_LINKS anchors where applicable so links match actual page sections. If menuColumnsCount is 0, return [].
4. Newsletter / CTA: Provide concise, domain-appropriate title, subtitle, short email label, button label, consent text, and CTA button label.
5. Contacts & Legal: Provide realistic phone, email, address, workingHours, 2-3 language codes, copyright notice with current year 2026, and 2-3 legal links.
6. Do NOT write HTML, CSS, or JS. Output ONLY JSON matching the schema.`;
}

function buildFallbackFooterPlan(params: GenerateAiFooterParams): FooterAiPlan {
  const {
    prompt,
    footerOptions: options,
    language = "en",
    brandName: forcedBrand,
    navLinks,
  } = params;
  const brandName = forcedBrand || extractEnglishBrandName(prompt, "Studio");
  const isRu = language === "ru";

  const sectionLinks =
    navLinks && navLinks.length > 0
      ? navLinks
      : [
          { label: isRu ? "Возможности" : "Features", href: "#features" },
          { label: isRu ? "Тарифы" : "Pricing", href: "#pricing" },
          { label: isRu ? "Отзывы" : "Reviews", href: "#reviews" },
          { label: isRu ? "Вопросы" : "FAQ", href: "#faq" },
        ];

  const allColumns = isRu
    ? [
        { title: "Навигация", links: sectionLinks },
        {
          title: "Компания",
          links: [
            { label: "О нас", href: "#hero" },
            { label: "Кейсы", href: "#cases" },
            { label: "Команда", href: "#team" },
          ],
        },
        {
          title: "Поддержка",
          links: [
            { label: "Частые вопросы", href: "#faq" },
            { label: "Документация", href: "#features" },
            { label: "Связаться", href: "#contact" },
          ],
        },
        {
          title: "Решения",
          links: [
            { label: "Для команд", href: "#features" },
            { label: "Для бизнеса", href: "#pricing" },
            { label: "Демо", href: "#contact" },
          ],
        },
      ]
    : [
        { title: "Product", links: sectionLinks },
        {
          title: "Company",
          links: [
            { label: "About Us", href: "#hero" },
            { label: "Case Studies", href: "#cases" },
            { label: "Team", href: "#team" },
          ],
        },
        {
          title: "Support",
          links: [
            { label: "Help Center", href: "#faq" },
            { label: "Documentation", href: "#features" },
            { label: "Contact", href: "#contact" },
          ],
        },
        {
          title: "Resources",
          links: [
            { label: "Guides", href: "#steps" },
            { label: "Compare", href: "#comparison" },
            { label: "System Status", href: "#stats" },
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
    description: isRu
      ? "Надёжная платформа и продуманные цифровые решения для уверенного роста вашей команды."
      : "Building reliable digital products and thoughtful experiences that help modern teams grow.",
    columns: allColumns.slice(0, options.menuColumnsCount),
    newsletterTitle: isRu ? "Будьте в курсе обновлений" : "Stay in the loop",
    newsletterSubtitle: isRu
      ? "Ключевые новости и практические разборы раз в неделю."
      : "Get product updates and curated insights once a week.",
    newsletterPlaceholder: isRu ? "Ваш email" : "Your email",
    newsletterButtonLabel: isRu ? "Подписаться" : "Subscribe",
    newsletterConsentText: isRu
      ? "Соглашаюсь с политикой конфиденциальности"
      : "I agree to the Privacy Policy",
    ctaButtonLabel: isRu ? "Связаться" : "Get in touch",
    ctaButtonHref: "#contact",
    phone: "+1 (800) 555-0199",
    email: "hello@example.com",
    address: isRu ? "Москва, ул. Тверская 12" : "120 Market St, Suite 400",
    workingHours: isRu ? "Пн–Пт: 09:00 – 18:00" : "Mon–Fri: 09:00 – 18:00",
    languages: isRu ? ["RU", "EN", "DE"] : ["EN", "DE", "FR"],
    copyright: isRu
      ? `© 2026 ${brandName}. Все права защищены.`
      : `© 2026 ${brandName}. All rights reserved.`,
    legalLinks: isRu
      ? [
          { label: "Конфиденциальность", href: "#privacy" },
          { label: "Условия", href: "#terms" },
        ]
      : [
          { label: "Privacy Policy", href: "#privacy" },
          { label: "Terms of Service", href: "#terms" },
          { label: "Cookies", href: "#cookies" },
        ],
    backToTopLabel: isRu ? "Наверх" : "Top",
  };
}

export async function generateAiFooterAction(
  params: GenerateAiFooterParams,
): Promise<GenerateSiteResult> {
  const {
    prompt,
    themeStyle,
    themeMapping,
    canvasTokens,
    footerOptions,
    isolatePalette = false,
    language = "en",
    tone = "saas",
    brandName,
    navLinks,
    anchorId = "footer",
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

  let plan: FooterAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `OUTPUT LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
      `TONE: ${tone}`,
      `USER PROMPT: ${prompt}`,
      brandName ? `FIXED BRAND NAME: ${brandName}` : "",
      navLinks?.length ? `PROVIDED_NAV_LINKS: ${JSON.stringify(navLinks)}` : "",
      `FOOTER OPTIONS: ${JSON.stringify(footerOptions)}`,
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
            languages: { type: "ARRAY", items: { type: "STRING" } },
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

    const { data } = await callGeminiJson<FooterAiPlan>({
      apiKey,
      body,
      timeoutMs: 20000,
      validate: (parsed) =>
        Array.isArray(parsed.columns) &&
        (language === "ru" || !containsCyrillic(parsed)),
    });
    plan = data;
  }

  if (!plan) {
    plan = buildFallbackFooterPlan(params);
  }

  if (brandName) {
    plan.brandName = brandName;
  }

  const rawNodes: HtmlNode[] = buildFooterFromTemplates({
    plan,
    options: footerOptions,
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
    summary: plan.summary || "Footer generated",
  };
}
