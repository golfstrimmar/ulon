"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import {
  type CanvasTokens,
  type ThemeConfig,
  applyCanvasTokensToNodes,
  buildCssVarThemeProxy,
  buildDefaultPaletteVars,
  buildRootStyleNode,
  buildThemeFromCanvasTokens,
} from "./aiSectionTokenUtils";

export type {
  CanvasTextClass,
  CanvasTokens,
  CanvasTokenVar,
  ThemeConfig,
} from "./aiSectionTokenUtils";

const PLACEHOLDER_IMG_SRC =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500' fill='%23f1f5f9'><rect width='800' height='500' fill='%23e2e8f0'/><g fill='%2394a3b8'><circle cx='340' cy='200' r='40'/><path d='M220 360h360l-110-150-80 100-50-65-120 115z'/></g><text x='50%25' y='86%25' font-family='sans-serif' font-size='18' font-weight='600' fill='%2394a3b8' text-anchor='middle'>Image</text></svg>";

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

export interface GenerateSectionParams {
  prompt: string;
  themeStyle?: string;
  sectionType?: SectionType;
  canvasTokens?: CanvasTokens;
}

export interface GenerateSiteParams {
  prompt: string;
  themeStyle?: string;
  sectionType?: SectionType;
  canvasTokens?: CanvasTokens;
}

export interface GenerateSiteResult {
  success: boolean;
  nodes?: HtmlNode[];
  summary?: string;
  error?: string;
}

const THEME_PALETTES: Record<string, ThemeConfig> = {
  emerald: {
    id: "emerald",
    name: "Emerald Eco",
    accent: "#10b981",
    accentHover: "#059669",
    accentSubtle: "rgba(16, 185, 129, 0.12)",
    bg: "#f0fdf4",
    cardBg: "#ffffff",
    titleColor: "#064e3b",
    textColor: "#374151",
    borderColor: "#bbf7d0",
    isDark: false,
  },
  dark: {
    id: "dark",
    name: "Dark Premium",
    accent: "#f59e0b",
    accentHover: "#d97706",
    accentSubtle: "rgba(245, 158, 11, 0.15)",
    bg: "#090d16",
    cardBg: "#131b2e",
    titleColor: "#f8fafc",
    textColor: "#94a3b8",
    borderColor: "#1e293b",
    isDark: true,
  },
  "light-blue": {
    id: "light-blue",
    name: "Light Business",
    accent: "#2563eb",
    accentHover: "#1d4ed8",
    accentSubtle: "rgba(37, 99, 235, 0.1)",
    bg: "#f8fafc",
    cardBg: "#ffffff",
    titleColor: "#0f172a",
    textColor: "#475569",
    borderColor: "#e2e8f0",
    isDark: false,
  },
  purple: {
    id: "purple",
    name: "Neon Purple",
    accent: "#8b5cf6",
    accentHover: "#7c3aed",
    accentSubtle: "rgba(139, 92, 246, 0.15)",
    bg: "#09090b",
    cardBg: "#141419",
    titleColor: "#fafafa",
    textColor: "#a1a1aa",
    borderColor: "#27272a",
    isDark: true,
  },
  "warm-orange": {
    id: "warm-orange",
    name: "Warm Craft",
    accent: "#ea580c",
    accentHover: "#c2410c",
    accentSubtle: "rgba(234, 88, 12, 0.12)",
    bg: "#fffbeb",
    cardBg: "#ffffff",
    titleColor: "#78350f",
    textColor: "#92400e",
    borderColor: "#fed7aa",
    isDark: false,
  },
};

const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-flash-latest",
];

const SECTION_SYSTEM_PROMPT = `You are a senior frontend UI engineer building a single, production-ready web section in ULON HtmlNode JSON format.
Return ONLY valid JSON matching this exact structure:
{
  "summary": "Short 1-line description of the generated section",
  "nodes": [
    {
      "tag": "section",
      "text": "",
      "class": "ulon-section",
      "style": "...",
      "attributes": {},
      "children": [...]
    }
  ]
}

STRICT RULES FOR HtmlNode:
1. Every node MUST have ALL 6 keys:
   - "tag": string (semantic HTML tag: section, header, footer, div, h1, h2, h3, p, span, a, button, ul, li, form, input, textarea, label, img, svg, path)
   - "text": string (empty "" if node only contains children)
   - "class": string (meaningful BEM-like class name, e.g. "pricing-card__title")
   - "style": string (clean CSS declarations; nested SCSS like "&:hover { ... }" and "@media (max-width: 768px) { ... }" ARE supported)
   - "attributes": object of string->string (e.g. {"href": "#contact"} or {"type": "email", "placeholder": "you@example.com"})
   - "children": array of HtmlNode (never strings, never null)

2. CLEAN & MINIMAL CSS (CRITICAL):
   - Write ONLY necessary CSS properties. Do NOT dump redundant properties (no unnecessary position: relative, z-index, float, or unused CSS variables).
   - Root section: "width: 100%; padding: 72px 20px; background: <bg>; box-sizing: border-box;"
   - Inner container: "max-width: 1160px; margin: 0 auto; box-sizing: border-box;"
   - Use modern Flexbox or CSS Grid ("display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;") so layouts are naturally responsive.
   - Always add "box-sizing: border-box;" on inputs, cards, and containers with padding.
   - COLORS & TOKENS (MANDATORY):
     * If "EXISTING CANVAS COLOR VARIABLES" are provided in the prompt, you MUST use ONLY those exact CSS custom properties via var(--exact-name) for all backgrounds, cards, headings, body text, borders, buttons, accents, and SVG fills/strokes. Do NOT invent new variable names and do NOT hardcode raw hex/rgb colors.
     * If "THEME CSS VARIABLES" are provided instead, use those var(--...) tokens for all colors.
   - FONTS & TYPOGRAPHY CLASSES (MANDATORY):
     * If "EXISTING CANVAS TYPOGRAPHY CLASSES" are provided, attach the best matching class (e.g. "font-roboto-500-24") as a SECOND class in "class" after the element's own layout class (e.g. "hero__title font-roboto-500-24"), and keep ONLY layout/spacing/alignment properties in "style" (omit font-family, font-size, font-weight, line-height, letter-spacing).
     * Otherwise, if "EXISTING CANVAS FONTS" are provided, use the exact font CSS variable var(--...) or loaded font family (or omit font-family to inherit the site default font). Never introduce unrelated Google Fonts or random font-family values.
   - Never use external image URLs (no unsplash/http links). For visuals use clean inline <svg> icons or omit images unless requested (if <img> is needed, set src to "").
   - Do NOT put inline event handlers like "onclick" in attributes.

3. INTERACTIVITY (only when needed, e.g. FAQ accordion, tabs, or form submit):
   - You may include ONE sibling node at the end of "nodes" with "tag": "script", "class": "", "style": "", "attributes": {}, "children": [], and "text" containing a clean self-invoking IIFE using event delegation.

4. LANGUAGE & COPY:
   - Write all visible UI text in the same language as the user's prompt.
   - Make copy specific, realistic, and tailored to the user's topic — no generic "Lorem ipsum".`;

function resolveTheme(themeId?: string, promptText: string = ""): ThemeConfig {
  if (themeId && themeId !== "auto" && THEME_PALETTES[themeId]) {
    return THEME_PALETTES[themeId];
  }

  const p = promptText.toLowerCase();
  if (p.includes("барбер") || p.includes("темн") || p.includes("dark") || p.includes("брутал") || p.includes("crypto")) {
    return THEME_PALETTES.dark;
  }
  if (p.includes("фитнес") || p.includes("эко") || p.includes("зелен") || p.includes("здоров") || p.includes("eco")) {
    return THEME_PALETTES.emerald;
  }
  if (p.includes("кофе") || p.includes("еда") || p.includes("пекарн") || p.includes("крафт") || p.includes("coffee")) {
    return THEME_PALETTES["warm-orange"];
  }
  if (p.includes("кибер") || p.includes("гейм") || p.includes("неон") || p.includes("ai") || p.includes("saas")) {
    return THEME_PALETTES.purple;
  }
  return THEME_PALETTES["light-blue"];
}

function detectSectionType(prompt: string, explicit?: SectionType): Exclude<SectionType, "auto"> {
  if (explicit && explicit !== "auto") return explicit;
  const p = prompt.toLowerCase();
  if (p.includes("hero") || p.includes("первый экран") || p.includes("баннер") || p.includes("главн")) return "hero";
  if (p.includes("pric") || p.includes("тариф") || p.includes("цен") || p.includes("план")) return "pricing";
  if (p.includes("faq") || p.includes("вопрос") || p.includes("аккордеон") || p.includes("accordion")) return "faq";
  if (p.includes("отзыв") || p.includes("testimonial") || p.includes("review")) return "testimonials";
  if (p.includes("форм") || p.includes("заявк") || p.includes("контакт") || p.includes("contact") || p.includes("booking")) return "contact";
  if (p.includes("cta") || p.includes("призыв")) return "cta";
  if (p.includes("header") || p.includes("шапк") || p.includes("меню") || p.includes("навигац")) return "header";
  if (p.includes("footer") || p.includes("подвал") || p.includes("футер")) return "footer";
  return "features";
}

function sanitizeNode(raw: unknown): HtmlNode | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const tag = typeof obj.tag === "string" && obj.tag.trim() ? obj.tag.trim().toLowerCase() : "div";
  const text = typeof obj.text === "string" ? obj.text : "";
  const className = typeof obj.class === "string" ? obj.class.trim() : "";
  const style = typeof obj.style === "string" ? obj.style.replace(/\s+/g, " ").trim() : "";

  const attributes: Record<string, string> = {};
  if (obj.attributes && typeof obj.attributes === "object" && !Array.isArray(obj.attributes)) {
    for (const [k, v] of Object.entries(obj.attributes as Record<string, unknown>)) {
      if (k.toLowerCase().startsWith("on")) continue;
      if (typeof v === "string") {
        attributes[k] = v;
      } else if (typeof v === "number" || typeof v === "boolean") {
        attributes[k] = String(v);
      }
    }
  }

  if (tag === "img") {
    const src = attributes.src || "";
    if (!src || (!src.startsWith("data:image/") && !src.startsWith("/"))) {
      attributes.src = PLACEHOLDER_IMG_SRC;
    }
    if (!attributes.alt) {
      attributes.alt = "Section illustration";
    }
  }

  const children: HtmlNode[] = [];
  if (Array.isArray(obj.children)) {
    for (const child of obj.children) {
      const sanitizedChild = sanitizeNode(child);
      if (sanitizedChild) children.push(sanitizedChild);
    }
  }

  return {
    tag,
    text,
    class: className,
    style,
    attributes,
    children,
  };
}

function node(
  tag: string,
  opts: {
    text?: string;
    class?: string;
    style?: string;
    attributes?: Record<string, string>;
    children?: HtmlNode[];
  } = {},
): HtmlNode {
  return {
    tag,
    text: opts.text ?? "",
    class: opts.class ?? "",
    style: opts.style ?? "",
    attributes: opts.attributes ?? {},
    children: opts.children ?? [],
  };
}

function buildFallbackSection(
  prompt: string,
  theme: ThemeConfig,
  sectionType: Exclude<SectionType, "auto">,
): { summary: string; nodes: HtmlNode[] } {
  const isRu = /[а-яё]/i.test(prompt);
  const shortTopic =
    prompt.length > 4 && prompt.length <= 64
      ? prompt
      : isRu
        ? "Современное решение для вашего бизнеса"
        : "Modern solutions for your business";

  const btnStyle = `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: 8px; border: none; background: ${theme.accent}; color: #ffffff; font-size: 15px; font-weight: 600; cursor: pointer; text-decoration: none; transition: background 0.2s ease; &:hover { background: ${theme.accentHover}; }`;
  const cardStyle = `background: ${theme.cardBg}; border: 1px solid ${theme.borderColor}; border-radius: 12px; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px;`;

  if (sectionType === "hero") {
    return {
      summary: isRu ? "Hero-секция (fallback)" : "Hero section (fallback)",
      nodes: [
        node("section", {
          class: "ai-hero",
          style: `width: 100%; padding: 88px 20px; background: ${theme.bg}; box-sizing: border-box;`,
          children: [
            node("div", {
              class: "ai-hero__container",
              style:
                "max-width: 820px; margin: 0 auto; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 20px;",
              children: [
                node("span", {
                  class: "ai-hero__badge",
                  text: isRu ? "Новое поколение" : "Next Generation",
                  style: `padding: 6px 14px; border-radius: 999px; background: ${theme.accentSubtle}; color: ${theme.accent}; font-size: 13px; font-weight: 600;`,
                }),
                node("h1", {
                  class: "ai-hero__title",
                  text: shortTopic,
                  style: `margin: 0; font-size: 44px; line-height: 1.15; font-weight: 800; color: ${theme.titleColor}; @media (max-width: 768px) { font-size: 32px; }`,
                }),
                node("p", {
                  class: "ai-hero__subtitle",
                  text: isRu
                    ? "Быстрый запуск, продуманная структура и результат, который помогает расти вашему проекту."
                    : "Fast launch, clean structure, and measurable results built to help your product grow.",
                  style: `margin: 0; font-size: 18px; line-height: 1.6; color: ${theme.textColor}; max-width: 620px;`,
                }),
                node("div", {
                  class: "ai-hero__actions",
                  style: "display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; margin-top: 8px;",
                  children: [
                    node("a", {
                      class: "ai-hero__btn-primary",
                      text: isRu ? "Начать сейчас" : "Get Started",
                      attributes: { href: "#contact" },
                      style: btnStyle,
                    }),
                    node("a", {
                      class: "ai-hero__btn-secondary",
                      text: isRu ? "Узнать больше" : "Learn More",
                      attributes: { href: "#features" },
                      style: `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: 8px; border: 1px solid ${theme.borderColor}; background: ${theme.cardBg}; color: ${theme.titleColor}; font-size: 15px; font-weight: 600; text-decoration: none;`,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    };
  }

  if (sectionType === "pricing") {
    const tiers = isRu
      ? [
          { name: "Старт", price: "₽2 900/мес", desc: "Базовые инструменты для запуска проекта", cta: "Выбрать Старт" },
          { name: "Про", price: "₽6 900/мес", desc: "Оптимальный набор для растущей команды", cta: "Выбрать Про", featured: true },
          { name: "Бизнес", price: "₽14 900/мес", desc: "Расширенные лимиты и приоритетная поддержка", cta: "Связаться" },
        ]
      : [
          { name: "Starter", price: "$29/mo", desc: "Essential tools to launch your project", cta: "Choose Starter" },
          { name: "Pro", price: "$69/mo", desc: "Everything growing teams need to scale", cta: "Choose Pro", featured: true },
          { name: "Enterprise", price: "$149/mo", desc: "Custom limits and dedicated support", cta: "Contact Sales" },
        ];

    return {
      summary: isRu ? "Секция тарифов (fallback)" : "Pricing section (fallback)",
      nodes: [
        node("section", {
          class: "ai-pricing",
          style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
          children: [
            node("div", {
              class: "ai-pricing__container",
              style: "max-width: 1120px; margin: 0 auto;",
              children: [
                node("h2", {
                  class: "ai-pricing__title",
                  text: isRu ? "Тарифы и планы" : "Simple, transparent pricing",
                  style: `margin: 0 0 12px 0; text-align: center; font-size: 32px; font-weight: 700; color: ${theme.titleColor};`,
                }),
                node("p", {
                  class: "ai-pricing__subtitle",
                  text: isRu ? "Выберите подходящий план без скрытых платежей." : "Pick a plan that fits your workflow.",
                  style: `margin: 0 0 40px 0; text-align: center; font-size: 16px; color: ${theme.textColor};`,
                }),
                node("div", {
                  class: "ai-pricing__grid",
                  style: "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px;",
                  children: tiers.map((t) =>
                    node("div", {
                      class: "ai-pricing__card",
                      style: `${cardStyle} ${t.featured ? `border-color: ${theme.accent}; box-shadow: 0 10px 30px ${theme.accentSubtle};` : ""}`,
                      children: [
                        node("h3", {
                          text: t.name,
                          style: `margin: 0; font-size: 18px; font-weight: 700; color: ${theme.titleColor};`,
                        }),
                        node("div", {
                          text: t.price,
                          style: `font-size: 30px; font-weight: 800; color: ${theme.accent};`,
                        }),
                        node("p", {
                          text: t.desc,
                          style: `margin: 0 0 12px 0; font-size: 14px; line-height: 1.5; color: ${theme.textColor};`,
                        }),
                        node("a", {
                          text: t.cta,
                          attributes: { href: "#contact" },
                          style: btnStyle,
                        }),
                      ],
                    }),
                  ),
                }),
              ],
            }),
          ],
        }),
      ],
    };
  }

  if (sectionType === "faq") {
    const items = isRu
      ? [
          { q: "Как быстро можно начать работу?", a: "Сразу после оформления заявки — базовый запуск занимает меньше 15 минут." },
          { q: "Можно ли изменить тариф позже?", a: "Да, вы можете перейти на другой план в любой момент без потери данных." },
          { q: "Есть ли поддержка и сопровождение?", a: "Да, команда поддержки отвечает ежедневно и помогает с настройкой." },
        ]
      : [
          { q: "How fast can we get started?", a: "Right away — initial setup takes less than 15 minutes." },
          { q: "Can I switch plans later?", a: "Yes, you can upgrade or downgrade at any time with zero data loss." },
          { q: "Do you provide customer support?", a: "Yes, our team is available daily to help you with onboarding." },
        ];

    return {
      summary: isRu ? "Секция FAQ с аккордеоном (fallback)" : "FAQ accordion section (fallback)",
      nodes: [
        node("section", {
          class: "ai-faq",
          style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
          children: [
            node("div", {
              class: "ai-faq__container",
              style: "max-width: 780px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px;",
              children: [
                node("h2", {
                  text: isRu ? "Частые вопросы" : "Frequently Asked Questions",
                  style: `margin: 0 0 16px 0; text-align: center; font-size: 32px; font-weight: 700; color: ${theme.titleColor};`,
                }),
                ...items.map((item, idx) =>
                  node("div", {
                    class: idx === 0 ? "ai-faq-item is-open" : "ai-faq-item",
                    style: `background: ${theme.cardBg}; border: 1px solid ${theme.borderColor}; border-radius: 10px; overflow: hidden;`,
                    children: [
                      node("button", {
                        class: "ai-faq-trigger",
                        text: item.q,
                        attributes: { type: "button" },
                        style: `width: 100%; padding: 18px 20px; background: transparent; border: none; text-align: left; font-size: 16px; font-weight: 600; color: ${theme.titleColor}; cursor: pointer;`,
                      }),
                      node("div", {
                        class: "ai-faq-panel",
                        style: `padding: 0 20px 18px 20px; display: ${idx === 0 ? "block" : "none"};`,
                        children: [
                          node("p", {
                            text: item.a,
                            style: `margin: 0; font-size: 15px; line-height: 1.6; color: ${theme.textColor};`,
                          }),
                        ],
                      }),
                    ],
                  }),
                ),
              ],
            }),
          ],
        }),
        node("script", {
          text: `(function(){if(window.__aiFaqInit)return;window.__aiFaqInit=true;document.addEventListener('click',function(e){var btn=e.target.closest('.ai-faq-trigger');if(!btn)return;var item=btn.closest('.ai-faq-item');if(!item)return;var panel=item.querySelector('.ai-faq-panel');if(!panel)return;var open=panel.style.display==='block';panel.style.display=open?'none':'block';item.classList.toggle('is-open',!open);});})();`,
        }),
      ],
    };
  }

  if (sectionType === "contact") {
    return {
      summary: isRu ? "Форма заявки (fallback)" : "Contact form section (fallback)",
      nodes: [
        node("section", {
          class: "ai-contact",
          attributes: { id: "contact" },
          style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
          children: [
            node("div", {
              style: `max-width: 560px; margin: 0 auto; ${cardStyle} padding: 32px;`,
              children: [
                node("h2", {
                  text: isRu ? "Оставьте заявку" : "Get in touch",
                  style: `margin: 0; font-size: 28px; font-weight: 700; color: ${theme.titleColor}; text-align: center;`,
                }),
                node("p", {
                  text: isRu ? "Заполните форму и мы свяжемся с вами в ближайшее время." : "Send us a message and we will reply shortly.",
                  style: `margin: 0 0 8px 0; font-size: 15px; color: ${theme.textColor}; text-align: center;`,
                }),
                node("form", {
                  style: "display: flex; flex-direction: column; gap: 14px;",
                  children: [
                    node("input", {
                      attributes: { type: "text", name: "name", placeholder: isRu ? "Ваше имя" : "Your name" },
                      style: `width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid ${theme.borderColor}; background: ${theme.bg}; color: ${theme.titleColor}; font-size: 14px; box-sizing: border-box;`,
                    }),
                    node("input", {
                      attributes: { type: "email", name: "email", placeholder: "Email" },
                      style: `width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid ${theme.borderColor}; background: ${theme.bg}; color: ${theme.titleColor}; font-size: 14px; box-sizing: border-box;`,
                    }),
                    node("textarea", {
                      attributes: { name: "message", rows: "4", placeholder: isRu ? "Комментарий или задача" : "Your message" },
                      style: `width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid ${theme.borderColor}; background: ${theme.bg}; color: ${theme.titleColor}; font-size: 14px; box-sizing: border-box; resize: vertical;`,
                    }),
                    node("button", {
                      attributes: { type: "submit" },
                      text: isRu ? "Отправить" : "Send message",
                      style: btnStyle,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    };
  }

  // Default: features / cards grid
  const cards = isRu
    ? [
        { title: "Быстрый старт", desc: "Готовая структура без лишней настройки и сложных зависимостей." },
        { title: "Чистый дизайн", desc: "Сбалансированная типографика, отступы и адаптивная сетка." },
        { title: "Гибкая настройка", desc: "Любой элемент легко отредактировать прямо на холсте." },
      ]
    : [
        { title: "Fast Launch", desc: "Ready-to-use layout with clean structure and zero bloat." },
        { title: "Clean Design", desc: "Balanced typography, spacing, and responsive grid." },
        { title: "Flexible Editing", desc: "Every block can be customized directly on the canvas." },
      ];

  return {
    summary: isRu ? "Секция преимуществ (fallback)" : "Features grid section (fallback)",
    nodes: [
      node("section", {
        class: "ai-features",
        attributes: { id: "features" },
        style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
        children: [
          node("div", {
            style: "max-width: 1120px; margin: 0 auto;",
            children: [
              node("h2", {
                text: shortTopic,
                style: `margin: 0 0 12px 0; text-align: center; font-size: 32px; font-weight: 700; color: ${theme.titleColor};`,
              }),
              node("p", {
                text: isRu ? "Ключевые преимущества и возможности" : "Key features and highlights",
                style: `margin: 0 0 40px 0; text-align: center; font-size: 16px; color: ${theme.textColor};`,
              }),
              node("div", {
                style: "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px;",
                children: cards.map((c) =>
                  node("div", {
                    style: cardStyle,
                    children: [
                      node("h3", {
                        text: c.title,
                        style: `margin: 0; font-size: 18px; font-weight: 700; color: ${theme.titleColor};`,
                      }),
                      node("p", {
                        text: c.desc,
                        style: `margin: 0; font-size: 14px; line-height: 1.6; color: ${theme.textColor};`,
                      }),
                    ],
                  }),
                ),
              }),
            ],
          }),
        ],
      }),
    ],
  };
}

export async function generateAiSectionAction({
  prompt,
  themeStyle,
  sectionType = "auto",
  canvasTokens,
}: GenerateSectionParams): Promise<GenerateSiteResult> {
  const resolvedType = detectSectionType(prompt, sectionType);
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

  const hasCanvasFonts = Boolean(
    activeTokens.defaultFont ||
      (activeTokens.fontFamilies?.length ?? 0) > 0 ||
      activeTokens.fontVars.length > 0,
  );

  const colorPromptLines = hasCanvasColors
    ? [
        "EXISTING CANVAS COLOR VARIABLES (MANDATORY — use ONLY these exact var(--name) tokens, ignore any other palette):",
        ...existingColors.map((c) => `- ${c.name}: ${c.value}`),
      ]
    : [
        `THEME CSS VARIABLES (${resolvedTheme.name} — use these var(--name) tokens):`,
        ...defaultVars.map((c) => `- ${c.name}: ${c.value}`),
      ];

  const fontPromptLines: string[] = [];
  if (activeTokens.textClasses && activeTokens.textClasses.length > 0) {
    fontPromptLines.push(
      "EXISTING CANVAS TYPOGRAPHY CLASSES (append as a second class after the element's own BEM class):",
    );
    for (const tc of activeTokens.textClasses) {
      const meta = [
        tc.fontSizePx ? `${tc.fontSizePx}px` : null,
        tc.fontWeight ? `weight ${tc.fontWeight}` : null,
        tc.fontFamily ? `font ${tc.fontFamily}` : null,
        tc.color ? `color ${tc.color}` : null,
      ]
        .filter(Boolean)
        .join(", ");
      fontPromptLines.push(`- .${tc.className}${meta ? ` (${meta})` : ""}`);
    }
  }
  if (hasCanvasFonts) {
    fontPromptLines.push("EXISTING CANVAS FONTS (MANDATORY):");
    if (activeTokens.fontVars.length > 0) {
      fontPromptLines.push(
        `- Font CSS variables: ${activeTokens.fontVars.map((v) => `${v.name}: ${v.value}`).join("; ")}`,
      );
    }
    if (activeTokens.defaultFont) {
      fontPromptLines.push(`- Default site font: ${activeTokens.defaultFont}`);
    }
    if (activeTokens.fontFamilies && activeTokens.fontFamilies.length > 0) {
      fontPromptLines.push(
        `- Loaded font families: ${activeTokens.fontFamilies.join(", ")}`,
      );
    }
  }

  if (apiKey) {
    const userInstruction = [
      `SECTION TYPE: ${sectionType === "auto" ? `auto-detect (hint: ${resolvedType})` : sectionType}`,
      `USER PROMPT: ${prompt}`,
      ...colorPromptLines,
      ...fontPromptLines,
    ].join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: SECTION_SYSTEM_PROMPT }] },
      generationConfig: { responseMimeType: "application/json", temperature: 0.5 },
    };

    for (const model of CANDIDATE_MODELS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);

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

        const parsed = JSON.parse(rawText) as {
          summary?: string;
          nodes?: unknown[];
        };

        if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
          const cleanNodes = parsed.nodes
            .map(sanitizeNode)
            .filter((n): n is HtmlNode => n !== null);

          if (cleanNodes.length > 0) {
            const alignedNodes = applyCanvasTokensToNodes(
              cleanNodes,
              activeTokens,
            );
            const finalNodes = hasCanvasColors
              ? alignedNodes
              : [buildRootStyleNode(defaultVars), ...alignedNodes];
            return {
              success: true,
              nodes: finalNodes,
              summary: parsed.summary || "Section generated",
            };
          }
        }
      } catch {
        // Fall through to next model or fallback
      }
    }
  }

  const fallbackTheme = hasCanvasColors
    ? buildThemeFromCanvasTokens(existingColors)
    : buildCssVarThemeProxy(defaultVars);
  const fallback = buildFallbackSection(prompt, fallbackTheme, resolvedType);
  const alignedFallback = applyCanvasTokensToNodes(fallback.nodes, activeTokens);
  const finalFallbackNodes = hasCanvasColors
    ? alignedFallback
    : [buildRootStyleNode(defaultVars), ...alignedFallback];

  return {
    success: true,
    nodes: finalFallbackNodes,
    summary: fallback.summary,
  };
}

export async function generateAiSiteAction(
  params: GenerateSiteParams,
): Promise<GenerateSiteResult> {
  return generateAiSectionAction(params);
}
