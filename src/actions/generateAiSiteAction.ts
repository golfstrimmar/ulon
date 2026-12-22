"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  type CanvasTokens,
  CANDIDATE_MODELS,
  getDefaultSiteThemeProxy,
} from "./aiSectionTokenUtils";
import {
  buildSectionFromTemplates,
  type SectionAiPlan,
  type TemplateSectionType,
} from "./sectionTemplateBuilder";

export type {
  CanvasTextClass,
  CanvasTokens,
  CanvasTokenVar,
  ThemeConfig,
} from "./aiSectionTokenUtils";

export type SectionType =
  | "auto"
  | "hero"
  | "features"
  | "pricing"
  | "faq"
  | "testimonials"
  | "contact"
  | "cta"
  | "header"
  | "footer";

export type SectionLayoutVariant =
  | "auto"
  | "centered"
  | "split-left"
  | "split-right"
  | "bento"
  | "sticky-sidebar"
  | "alternating"
  | "floating-card";

export interface GenerateSectionParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  sectionType?: SectionType;
  layoutVariant?: SectionLayoutVariant;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
}

export interface GenerateSiteParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  sectionType?: SectionType;
  layoutVariant?: SectionLayoutVariant;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
}

export interface GenerateSiteResult {
  success: boolean;
  nodes?: HtmlNode[];
  summary?: string;
  error?: string;
}

const SECTION_PLAN_SYSTEM_PROMPT = `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content for a website section, tailored to the user's topic, sectionType, and language.

RULES:
1. Language: Write ALL visible fields (eyebrow, title, subtitle, buttons, items, form labels) in the SAME language as the user's prompt.
2. Items by sectionType:
   - "features": provide 4 to 6 feature items. Each item has title, description, optional badge ("01", "02", ...), and 1-2 clean 24x24 viewBox SVG stroke path "d" strings in "svgPaths".
   - "pricing": provide 3 pricing tiers (Starter/Pro/Enterprise or local equivalents) with price (e.g. "$29/mo" / "₽2 900/мес"), description, 3-4 short bullets, ctaLabel, and featured: true on the middle tier.
   - "faq": provide 4 to 6 realistic Q&A items (title = question, description = clear concise answer).
   - "testimonials": provide 3 to 4 realistic reviews (title = short highlight, description = quote without quotation marks, author = full name, role = position & company).
   - "contact": provide section eyebrow/title/subtitle plus formNameLabel, formEmailLabel, formMessageLabel, formConsentText, formSubmitLabel (leave items as []).
   - "cta": provide compelling eyebrow, title, subtitle, primaryButtonLabel, secondaryButtonLabel (leave items as []).
3. Do NOT write HTML, CSS, or JS. Output ONLY valid JSON matching the schema.`;

function detectSectionType(
  prompt: string,
  explicit?: SectionType,
): Exclude<SectionType, "auto"> {
  if (explicit && explicit !== "auto") return explicit;
  const p = prompt.toLowerCase();
  if (
    p.includes("hero") ||
    p.includes("первый экран") ||
    p.includes("баннер") ||
    p.includes("главн")
  ) {
    return "hero";
  }
  if (
    p.includes("pric") ||
    p.includes("тариф") ||
    p.includes("цен") ||
    p.includes("план")
  ) {
    return "pricing";
  }
  if (
    p.includes("faq") ||
    p.includes("вопрос") ||
    p.includes("аккордеон") ||
    p.includes("accordion")
  ) {
    return "faq";
  }
  if (
    p.includes("отзыв") ||
    p.includes("testimonial") ||
    p.includes("review")
  ) {
    return "testimonials";
  }
  if (
    p.includes("форм") ||
    p.includes("заявк") ||
    p.includes("контакт") ||
    p.includes("contact") ||
    p.includes("booking")
  ) {
    return "contact";
  }
  if (p.includes("cta") || p.includes("призыв")) return "cta";
  if (
    p.includes("header") ||
    p.includes("шапк") ||
    p.includes("меню") ||
    p.includes("навигац")
  ) {
    return "header";
  }
  if (p.includes("footer") || p.includes("подвал") || p.includes("футер")) {
    return "footer";
  }
  return "features";
}

function buildFallbackSectionPlan(
  prompt: string,
  sectionType: TemplateSectionType,
): SectionAiPlan {
  const isRu = /[а-яё]/i.test(prompt);
  const shortTopic =
    prompt.trim().length > 4 && prompt.trim().length <= 64
      ? prompt.trim()
      : isRu
        ? "Современное решение для вашего бизнеса"
        : "Modern solutions for your business";

  if (sectionType === "pricing") {
    return {
      summary: isRu ? "Секция тарифов" : "Pricing section",
      eyebrow: isRu ? "Тарифы" : "Pricing",
      title: isRu ? "Тарифы и планы" : "Simple, transparent pricing",
      subtitle: isRu
        ? "Выберите подходящий план без скрытых платежей."
        : "Pick a plan that fits your workflow.",
      primaryButtonLabel: isRu ? "Выбрать план" : "Get Started",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: isRu ? "Связаться" : "Contact Sales",
      secondaryButtonHref: "#contact",
      items: isRu
        ? [
            {
              title: "Старт",
              price: "₽2 900/мес",
              description: "Базовые инструменты для запуска проекта",
              bullets: ["До 3 проектов", "Базовая аналитика", "Поддержка 24/7"],
              ctaLabel: "Выбрать Старт",
              ctaHref: "#contact",
            },
            {
              title: "Про",
              price: "₽6 900/мес",
              description: "Оптимальный набор для растущей команды",
              bullets: [
                "Безлимит проектов",
                "Расширенная аналитика",
                "Командный доступ",
              ],
              ctaLabel: "Выбрать Про",
              ctaHref: "#contact",
              featured: true,
            },
            {
              title: "Бизнес",
              price: "₽14 900/мес",
              description: "Расширенные лимиты и приоритетная поддержка",
              bullets: [
                "Выделенный менеджер",
                "SLA 99.9%",
                "Индивидуальные интеграции",
              ],
              ctaLabel: "Связаться",
              ctaHref: "#contact",
            },
          ]
        : [
            {
              title: "Starter",
              price: "$29/mo",
              description: "Essential tools to launch your project",
              bullets: ["Up to 3 projects", "Core analytics", "Email support"],
              ctaLabel: "Choose Starter",
              ctaHref: "#contact",
            },
            {
              title: "Pro",
              price: "$69/mo",
              description: "Everything growing teams need to scale",
              bullets: [
                "Unlimited projects",
                "Advanced analytics",
                "Team collaboration",
              ],
              ctaLabel: "Choose Pro",
              ctaHref: "#contact",
              featured: true,
            },
            {
              title: "Enterprise",
              price: "$149/mo",
              description: "Custom limits and dedicated support",
              bullets: [
                "Dedicated manager",
                "99.9% SLA",
                "Custom integrations",
              ],
              ctaLabel: "Contact Sales",
              ctaHref: "#contact",
            },
          ],
    };
  }

  if (sectionType === "faq") {
    return {
      summary: isRu ? "Секция FAQ с аккордеоном" : "FAQ accordion section",
      eyebrow: "FAQ",
      title: isRu ? "Частые вопросы" : "Frequently Asked Questions",
      subtitle: isRu
        ? "Ответы на основные вопросы о подключении и работе сервиса."
        : "Clear answers to the most common questions.",
      primaryButtonLabel: isRu ? "Задать вопрос" : "Ask a Question",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Как быстро можно начать работу?",
              description:
                "Сразу после оформления заявки — базовый запуск занимает меньше 15 минут.",
            },
            {
              title: "Можно ли изменить тариф позже?",
              description:
                "Да, вы можете перейти на другой план в любой момент без потери данных.",
            },
            {
              title: "Есть ли поддержка и сопровождение?",
              description:
                "Да, команда поддержки отвечает ежедневно и помогает с настройкой.",
            },
            {
              title: "Как работает экспорт готового проекта?",
              description:
                "Вы получаете чистый код без лишних зависимостей, готовый к публикации.",
            },
          ]
        : [
            {
              title: "How fast can we get started?",
              description:
                "Right away — initial setup takes less than 15 minutes.",
            },
            {
              title: "Can I switch plans later?",
              description:
                "Yes, you can upgrade or downgrade at any time with zero data loss.",
            },
            {
              title: "Do you provide customer support?",
              description:
                "Yes, our team is available daily to help you with onboarding.",
            },
            {
              title: "What does the production export include?",
              description:
                "Clean, dependency-free markup and styles ready to ship anywhere.",
            },
          ],
    };
  }

  if (sectionType === "testimonials") {
    return {
      summary: isRu ? "Секция отзывов" : "Testimonials section",
      eyebrow: isRu ? "Отзывы" : "Testimonials",
      title: isRu ? "Отзывы клиентов" : "Loved by teams worldwide",
      subtitle: isRu
        ? "Реальные впечатления компаний, которые уже работают с нами."
        : "Real feedback from customers building with our platform.",
      primaryButtonLabel: isRu ? "Оставить отзыв" : "Read More",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Быстрый запуск",
              description:
                "Запустили обновлённую витрину за три дня и сразу получили прирост заявок на 38%.",
              author: "Анна Соколова",
              role: "CEO, NovaTech",
            },
            {
              title: "Чистая архитектура",
              description:
                "Очень чистая структура кода и удобная визуальная настройка без лишних костылей.",
              author: "Дмитрий Волков",
              role: "Product Lead, CraftLab",
            },
            {
              title: "Надёжная команда",
              description:
                "Команда поддержки помогла перенести все стили за вечер. Рекомендуем!",
              author: "Елена Орлова",
              role: "Основатель, Bloom Studio",
            },
          ]
        : [
            {
              title: "Fast results",
              description:
                "We launched our redesigned landing page in three days and saw a 38% lift in qualified leads.",
              author: "Sarah Jenkins",
              role: "CEO, NovaTech",
            },
            {
              title: "Clean code",
              description:
                "Clean structure, crisp typography, and zero CSS bloat right out of the box.",
              author: "Marcus Chen",
              role: "Product Lead, CraftLab",
            },
            {
              title: "2x faster workflow",
              description:
                "Our design and dev workflow became twice as fast from day one.",
              author: "Elena Rostova",
              role: "Founder, Bloom Studio",
            },
          ],
    };
  }

  if (sectionType === "contact") {
    return {
      summary: isRu ? "Форма заявки" : "Contact form section",
      eyebrow: isRu ? "Контакты" : "Contact",
      title: isRu ? "Оставьте заявку" : "Get in touch",
      subtitle: isRu
        ? "Заполните форму и мы свяжемся с вами в ближайшее время."
        : "Send us a message and we will reply shortly.",
      primaryButtonLabel: isRu ? "Отправить" : "Send message",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [],
      formNameLabel: isRu ? "Ваше имя" : "Your name",
      formEmailLabel: "Email",
      formMessageLabel: isRu ? "Комментарий или задача" : "Your message",
      formConsentText: isRu
        ? "Согласен с политикой конфиденциальности"
        : "I agree to the Privacy Policy",
      formSubmitLabel: isRu ? "Отправить" : "Send message",
    };
  }

  if (sectionType === "cta") {
    return {
      summary: isRu ? "CTA-баннер" : "CTA banner section",
      eyebrow: isRu ? "Готовы начать?" : "Ready to launch?",
      title: shortTopic,
      subtitle: isRu
        ? "Оставьте заявку сегодня и получите персональный план внедрения под ваши задачи."
        : "Start your free trial today and ship faster with zero setup friction.",
      primaryButtonLabel: isRu ? "Попробовать бесплатно" : "Start Free Trial",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: isRu ? "Запросить демо" : "Book a Demo",
      secondaryButtonHref: "#contact",
      items: [],
    };
  }

  return {
    summary: isRu ? "Секция преимуществ" : "Features grid section",
    eyebrow: isRu ? "Преимущества" : "Features",
    title: shortTopic,
    subtitle: isRu
      ? "Ключевые преимущества и возможности"
      : "Key features and highlights",
    primaryButtonLabel: isRu ? "Начать сейчас" : "Get Started",
    primaryButtonHref: "#contact",
    secondaryButtonLabel: "",
    secondaryButtonHref: "",
    items: isRu
      ? [
          {
            badge: "01",
            title: "Быстрый старт",
            description:
              "Готовая структура без лишней настройки и сложных зависимостей.",
            svgPaths: ["M13 10V3L4 14h7v7l9-11h-7Z"],
          },
          {
            badge: "02",
            title: "Чистый дизайн",
            description:
              "Сбалансированная типографика, отступы и адаптивная сетка.",
            svgPaths: [
              "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
            ],
          },
          {
            badge: "03",
            title: "Гибкая настройка",
            description: "Любой элемент легко отредактировать прямо на холсте.",
            svgPaths: [
              "M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75",
            ],
          },
          {
            badge: "04",
            title: "Чистый экспорт",
            description: "Готовый HTML, SCSS и JS без стороннего мусора.",
            svgPaths: [
              "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z",
            ],
          },
        ]
      : [
          {
            badge: "01",
            title: "Fast Launch",
            description:
              "Ready-to-use layout with clean structure and zero bloat.",
            svgPaths: ["M13 10V3L4 14h7v7l9-11h-7Z"],
          },
          {
            badge: "02",
            title: "Clean Design",
            description: "Balanced typography, spacing, and responsive grid.",
            svgPaths: [
              "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
            ],
          },
          {
            badge: "03",
            title: "Flexible Editing",
            description:
              "Every block can be customized directly on the canvas.",
            svgPaths: [
              "M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75",
            ],
          },
          {
            badge: "04",
            title: "Production Export",
            description: "Clean semantic HTML, SCSS & JS ready for deployment.",
            svgPaths: [
              "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z",
            ],
          },
        ],
  };
}

export async function generateAiSectionAction({
  prompt,
  sectionType = "auto",
  layoutVariant = "auto",
}: GenerateSectionParams): Promise<GenerateSiteResult> {
  const resolvedType = detectSectionType(prompt, sectionType);

  if (resolvedType === "header") {
    const [{ generateAiHeaderAction }, { DEFAULT_HEADER_OPTIONS }] =
      await Promise.all([
        import("./generateAiHeaderAction"),
        import("./headerTemplateBuilder"),
      ]);
    return generateAiHeaderAction({
      prompt,
      headerOptions: DEFAULT_HEADER_OPTIONS,
    });
  }

  if (resolvedType === "footer") {
    const [{ generateAiFooterAction }, { DEFAULT_FOOTER_OPTIONS }] =
      await Promise.all([
        import("./generateAiFooterAction"),
        import("./footerTemplateBuilder"),
      ]);
    return generateAiFooterAction({
      prompt,
      footerOptions: DEFAULT_FOOTER_OPTIONS,
    });
  }

  if (resolvedType === "hero") {
    const { generateAiHeroAction } = await import("./generateAiHeroAction");
    return generateAiHeroAction({
      prompt,
      layoutVariant,
    });
  }

  const templateType: TemplateSectionType = resolvedType;
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();
  const renderTheme = getDefaultSiteThemeProxy();

  let plan: SectionAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `SECTION TYPE: ${templateType}`,
      `LAYOUT VARIANT: ${layoutVariant}`,
      `USER PROMPT: ${prompt}`,
    ].join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: SECTION_PLAN_SYSTEM_PROMPT }] },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.45,
        responseSchema: {
          type: "OBJECT",
          properties: {
            summary: { type: "STRING" },
            eyebrow: { type: "STRING" },
            title: { type: "STRING" },
            subtitle: { type: "STRING" },
            primaryButtonLabel: { type: "STRING" },
            primaryButtonHref: { type: "STRING" },
            secondaryButtonLabel: { type: "STRING" },
            secondaryButtonHref: { type: "STRING" },
            items: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                  badge: { type: "STRING" },
                  price: { type: "STRING" },
                  ctaLabel: { type: "STRING" },
                  ctaHref: { type: "STRING" },
                  author: { type: "STRING" },
                  role: { type: "STRING" },
                  featured: { type: "BOOLEAN" },
                  svgPaths: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                  },
                  bullets: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                  },
                },
                required: ["title", "description"],
              },
            },
            formNameLabel: { type: "STRING" },
            formEmailLabel: { type: "STRING" },
            formMessageLabel: { type: "STRING" },
            formConsentText: { type: "STRING" },
            formSubmitLabel: { type: "STRING" },
          },
          required: [
            "summary",
            "eyebrow",
            "title",
            "subtitle",
            "primaryButtonLabel",
            "primaryButtonHref",
            "secondaryButtonLabel",
            "secondaryButtonHref",
            "items",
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

        const parsed = JSON.parse(rawText) as SectionAiPlan;
        if (
          parsed &&
          typeof parsed.title === "string" &&
          Array.isArray(parsed.items)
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
    plan = buildFallbackSectionPlan(prompt, templateType);
  }

  const nodes: HtmlNode[] = buildSectionFromTemplates({
    plan,
    sectionType: templateType,
    layoutVariant,
    theme: renderTheme,
    rootCssVars: "",
  });

  return {
    success: true,
    nodes,
    summary: plan.summary || "Section generated",
  };
}

export async function generateAiSiteAction(
  params: GenerateSiteParams,
): Promise<GenerateSiteResult> {
  return generateAiSectionAction(params);
}
