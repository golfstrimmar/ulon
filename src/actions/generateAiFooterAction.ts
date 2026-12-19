"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import {
  type CanvasTokens,
  type ThemeConfig,
  applyCanvasTokensToNodes,
  applyIsolatedPaletteVars,
  buildCssVarThemeProxy,
  buildDefaultPaletteVars,
  buildThemeFromCanvasTokens,
  CANDIDATE_MODELS,
  resolveTheme,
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
  canvasTokens?: CanvasTokens;
  footerOptions: FooterBuilderOptions;
  isolatePalette?: boolean;
}

const FOOTER_PLAN_SYSTEM_PROMPT = `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content for a website <footer>, tailored to the user's business/topic and language.

RULES:
1. Language: Write ALL visible fields (brandName, description, columns, newsletter copy, ctaButtonLabel, workingHours, copyright, legalLinks, backToTopLabel) in the SAME language as the user's prompt.
2. Logo SVG: Provide 1-3 simple, clean SVG path "d" strings for a 24x24 viewBox stroke icon matching the topic.
3. Columns: Provide EXACTLY the requested number of navigation columns ("menuColumnsCount", 3 to 5 links per column) with realistic anchor links like "#features", "#pricing", "#about", "#blog", "#contact". If menuColumnsCount is 0, return an empty array [].
4. Newsletter / CTA: Provide concise, domain-appropriate title, subtitle, short email input label ("Email" or "Ваш email"), button label ("Subscribe" / "Подписаться"), consent text, and CTA button label.
5. Contacts & Legal: Provide realistic phone, email, address, workingHours, 2-3 short language codes (e.g. ["EN", "DE", "RU"]), copyright notice with current year 2026, and 2-3 legal links (Privacy Policy, Terms of Use, Cookies).
6. Do NOT write HTML or JS. Output ONLY JSON matching the schema.`;

function buildFallbackFooterPlan(
  prompt: string,
  options: FooterBuilderOptions,
): FooterAiPlan {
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

  const allColumns = isRu
    ? [
        {
          title: "Продукт",
          links: [
            { label: "Возможности", href: "#features" },
            { label: "Тарифы", href: "#pricing" },
            { label: "Кейсы", href: "#cases" },
            { label: "Обновления", href: "#updates" },
          ],
        },
        {
          title: "Компания",
          links: [
            { label: "О нас", href: "#about" },
            { label: "Команда", href: "#team" },
            { label: "Карьера", href: "#careers" },
            { label: "Блог", href: "#blog" },
          ],
        },
        {
          title: "Поддержка",
          links: [
            { label: "Частые вопросы", href: "#faq" },
            { label: "Документация", href: "#docs" },
            { label: "Контакты", href: "#contact" },
          ],
        },
        {
          title: "Ресурсы",
          links: [
            { label: "Гайды", href: "#guides" },
            { label: "Партнёрам", href: "#partners" },
            { label: "Статус сервиса", href: "#status" },
          ],
        },
      ]
    : [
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
    summary: isRu
      ? "Footer собран из готовых шаблонов ULON"
      : "Footer built from ULON component templates",
    brandName,
    logoSvgPaths: [
      "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z",
      "M12 12l8-4.5M12 12v9M12 12 4 7.5",
    ],
    description: isRu
      ? "Создаём продуманные цифровые решения и сервисы, которые помогают вашему бизнесу расти."
      : "Building reliable digital products and thoughtful experiences that help modern teams grow.",
    columns: allColumns.slice(0, options.menuColumnsCount),
    newsletterTitle: isRu ? "Подпишитесь на новости" : "Stay in the loop",
    newsletterSubtitle: isRu
      ? "Полезные материалы и обновления без спама раз в неделю."
      : "Get product updates and curated insights once a week.",
    newsletterPlaceholder: isRu ? "Ваш email" : "Your email",
    newsletterButtonLabel: isRu ? "Подписаться" : "Subscribe",
    newsletterConsentText: isRu
      ? "Согласен с политикой конфиденциальности"
      : "I agree to the Privacy Policy",
    ctaButtonLabel: isRu ? "Обсудить проект" : "Get in touch",
    ctaButtonHref: "#contact",
    phone: "+1 (800) 555-0199",
    email: "hello@example.com",
    address: isRu ? "ул. Центральная, 12" : "120 Market St, Suite 400",
    workingHours: isRu ? "Пн–Пт: 09:00 – 19:00" : "Mon–Fri: 09:00 – 18:00",
    languages: isRu ? ["RU", "EN", "DE"] : ["EN", "DE", "FR"],
    copyright: isRu
      ? `© 2026 ${brandName}. Все права защищены.`
      : `© 2026 ${brandName}. All rights reserved.`,
    legalLinks: isRu
      ? [
          { label: "Политика конфиденциальности", href: "#privacy" },
          { label: "Условия использования", href: "#terms" },
          { label: "Cookies", href: "#cookies" },
        ]
      : [
          { label: "Privacy Policy", href: "#privacy" },
          { label: "Terms of Service", href: "#terms" },
          { label: "Cookies", href: "#cookies" },
        ],
    backToTopLabel: isRu ? "Наверх" : "Top",
  };
}

function applyDarkSurfaceOverride(theme: ThemeConfig): ThemeConfig {
  if (theme.isDark) return theme;
  return {
    ...theme,
    id: `${theme.id}-dark-footer`,
    bg: "#090d16",
    cardBg: "#131b2e",
    titleColor: "#f8fafc",
    textColor: "#94a3b8",
    borderColor: "#1e293b",
    isDark: true,
  };
}

export async function generateAiFooterAction({
  prompt,
  themeStyle,
  canvasTokens,
  footerOptions,
  isolatePalette = false,
}: GenerateAiFooterParams): Promise<GenerateSiteResult> {
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();

  const existingColors = canvasTokens?.colors ?? [];
  const hasCanvasColors = existingColors.length > 0;
  const resolvedTheme = resolveTheme(themeStyle, prompt);
  const defaultVars = hasCanvasColors
    ? []
    : buildDefaultPaletteVars(resolvedTheme);

  let renderTheme: ThemeConfig = hasCanvasColors
    ? buildThemeFromCanvasTokens(existingColors, resolvedTheme)
    : buildCssVarThemeProxy(resolvedTheme);

  const isContrastDarkOverride =
    footerOptions.darkSurface && !renderTheme.isDark;
  if (isContrastDarkOverride) {
    renderTheme = applyDarkSurfaceOverride(renderTheme);
  }

  const activeTokens: CanvasTokens = {
    colors: hasCanvasColors ? existingColors : defaultVars,
    fontVars: canvasTokens?.fontVars ?? [],
    defaultFont: canvasTokens?.defaultFont,
    fontFamilies: canvasTokens?.fontFamilies,
    textClasses: isContrastDarkOverride
      ? []
      : (canvasTokens?.textClasses ?? []),
  };

  const rootCssVars =
    hasCanvasColors || isolatePalette
      ? ""
      : `:root {\n${defaultVars.map((v) => `  ${v.name}: ${v.value};`).join("\n")}\n}`;

  let plan: FooterAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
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
        const rawText = resJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as FooterAiPlan;
        if (parsed && Array.isArray(parsed.columns)) {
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
    summary: plan.summary || "Footer generated",
  };
}
