"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import {
  type CanvasTokens,
  type ThemeConfig,
  CANDIDATE_MODELS,
  resolveTheme,
  applyCanvasTokensToNodes,
  applyIsolatedPaletteVars,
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
  sectionType?: SectionType;
  layoutVariant?: SectionLayoutVariant;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
}

export interface GenerateSiteParams {
  prompt: string;
  themeStyle?: string;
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

const LAYOUT_PROMPT_INSTRUCTIONS: Record<SectionLayoutVariant, string> = {
  auto: "Choose the most engaging layout for this topic (avoid boring generic centered cards unless truly best).",
  centered:
    "LAYOUT — CENTERED: Center the heading/subtitle stack at the top, followed by a balanced symmetric grid (2 or 3 columns) or centered narrow stack.",
  "split-left":
    "LAYOUT — SPLIT 50/50 (TEXT LEFT, VISUAL/CARDS RIGHT): Use a 2-column CSS Grid ('display: grid; grid-template-columns: minmax(280px, 1fr) minmax(300px, 1.15fr); gap: 48px; align-items: center; @media (max-width: 860px) { grid-template-columns: 1fr; }'). Put headline, description & CTA on the left; put cards, feature stack, form, or rich SVG showcase/metrics on the right.",
  "split-right":
    "LAYOUT — SPLIT REVERSED (VISUAL/CARDS LEFT, TEXT RIGHT): Use a 2-column CSS Grid ('display: grid; grid-template-columns: minmax(300px, 1.15fr) minmax(280px, 1fr); gap: 48px; align-items: center; @media (max-width: 860px) { grid-template-columns: 1fr; }'). Put the visual showcase, metrics, form, or cards on the LEFT, and the headline + copy + CTA on the RIGHT.",
  bento:
    "LAYOUT — BENTO MOSAIC GRID: Use a CSS Grid ('display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; @media (max-width: 900px) { grid-template-columns: 1fr; }') where the 1st feature/highlight card spans 2 columns ('grid-column: span 2; @media (max-width: 900px) { grid-column: span 1; }') and remaining cards fill the mosaic cleanly with varied visual weight.",
  "sticky-sidebar":
    "LAYOUT — STICKY SIDEBAR + VERTICAL LIST: Use a 2-column CSS Grid ('display: grid; grid-template-columns: minmax(240px, 0.9fr) minmax(320px, 1.6fr); gap: 48px; align-items: start; @media (max-width: 860px) { grid-template-columns: 1fr; }'). Left column holds eyebrow, section title, subtitle & CTA ('position: sticky; top: 32px;'); right column holds a vertical list of numbered/bordered items or FAQ/reviews.",
  alternating:
    "LAYOUT — EDITORIAL HORIZONTAL ROWS: Stack full-width horizontal row cards/strips vertically ('display: flex; flex-direction: column; gap: 16px;'). Each row uses a horizontal flex/grid layout with an index badge ('01', '02', ...) or icon on the left, title + description in the middle/side, and meta/action on the right.",
  "floating-card":
    "LAYOUT — FLOATING SHOWCASE FRAME: Wrap the entire section content inside a prominent elevated inner container card ('max-width: 1120px; margin: 0 auto; padding: 48px; border-radius: ...; border: ...; box-shadow: ...;') contrasting against the outer section background.",
};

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
   - Use modern Flexbox or CSS Grid so layouts are naturally responsive.
   - Always add "box-sizing: border-box;" on inputs, cards, and containers with padding.
   - VISUAL STYLE DNA (MANDATORY): Strictly follow the requested border-radius, border-width, box-shadow, and backdrop-filter instructions provided in the prompt!
   - LAYOUT STRUCTURE (MANDATORY): Strictly implement the requested LAYOUT arrangement provided in the prompt!
   - COLORS & TOKENS (MANDATORY):
     * If "EXISTING CANVAS COLOR VARIABLES" are provided in the prompt, you MUST use ONLY those exact CSS custom properties via var(--exact-name) for all backgrounds, cards, headings, body text, borders, buttons, accents, and SVG fills/strokes. Do NOT invent new variable names and do NOT hardcode raw hex/rgb colors.
     * If "THEME CSS VARIABLES" are provided instead, use those var(--...) tokens for all colors.
   - FONTS & TYPOGRAPHY CLASSES (MANDATORY):
     * If "EXISTING CANVAS TYPOGRAPHY CLASSES" are provided, attach the best matching class (e.g. "font-roboto-500-24") as a SECOND class in "class" after the element's own layout class (e.g. "hero__title font-roboto-500-24"), and keep ONLY layout/spacing/alignment properties in "style" (omit font-family, font-size, font-weight, line-height, letter-spacing).
     * Otherwise, if "EXISTING CANVAS FONTS" are provided, use the exact font CSS variable var(--...) or loaded font family (or omit font-family to inherit the site default font). Never introduce unrelated Google Fonts or random font-family values.
   - Never use external image URLs (no unsplash/http links). For visuals use clean inline <svg> icons or structured UI mockups/metrics cards (if <img> is needed, set src to "").
   - Do NOT put inline event handlers like "onclick" in attributes.

3. INTERACTIVITY (only when needed, e.g. FAQ accordion, tabs, or form submit):
   - You may include ONE sibling node at the end of "nodes" with "tag": "script", "class": "", "style": "", "attributes": {}, "children": [], and "text" containing a clean self-invoking IIFE wrapped in "/* @component: ai-section */ ... /* @end: ai-section */" using event delegation.

3.1. HERO SLIDER RULES (mandatory when the prompt requests a hero slider, banner slider, or bunner-slider):
   - The root section and active slide must span 100% of the available page width; never put the background image in a padded container or a 50/50 split column.
   - Each slide background must use position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; and a separate readable overlay if needed.
   - Use a max-width inner content frame (around 1160px) for the left-aligned copy and CTAs only. The copy position must remain fixed across slides.
   - Render previous/next buttons as siblings outside the swiper-wrapper, with 44px or 48px circles, inline chevron SVGs, glass/accent background, border/shadow, and 16px to 24px edge offset.
   - Render pagination as a sibling outside the swiper-wrapper, either numbered or short pills, with a clearly active state and hover state.
   - The script must initialize Swiper with loop, navigation, pagination, autoplay, and observer; navigation and pagination selectors must target sibling elements outside the swiper-wrapper.

4. LANGUAGE & COPY:
   - Write all visible UI text in the same language as the user's prompt.
   - Make copy specific, realistic, and tailored to the user's topic — no generic "Lorem ipsum".`;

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

function sanitizeNode(raw: unknown): HtmlNode | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const tag =
    typeof obj.tag === "string" && obj.tag.trim()
      ? obj.tag.trim().toLowerCase()
      : "div";
  const text = typeof obj.text === "string" ? obj.text : "";
  const className = typeof obj.class === "string" ? obj.class.trim() : "";
  const style =
    typeof obj.style === "string" ? obj.style.replace(/\s+/g, " ").trim() : "";

  const attributes: Record<string, string> = {};
  if (
    obj.attributes &&
    typeof obj.attributes === "object" &&
    !Array.isArray(obj.attributes)
  ) {
    for (const [k, v] of Object.entries(
      obj.attributes as Record<string, unknown>,
    )) {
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
  layoutVariant: SectionLayoutVariant = "auto",
): { summary: string; nodes: HtmlNode[] } {
  const isRu = /[а-яё]/i.test(prompt);
  const shortTopic =
    prompt.length > 4 && prompt.length <= 64
      ? prompt
      : isRu
        ? "Современное решение для вашего бизнеса"
        : "Modern solutions for your business";

  const borderW = theme.borderWidthPx ?? 1;
  const radius = theme.radiusPx ?? 12;
  const btnRadius = theme.buttonRadiusPx ?? 8;
  const shadowCss =
    theme.cardShadow && theme.cardShadow !== "none"
      ? `box-shadow: ${theme.cardShadow};`
      : "";
  const blurCss = theme.backdropBlurPx
    ? `backdrop-filter: blur(${theme.backdropBlurPx}px); -webkit-backdrop-filter: blur(${theme.backdropBlurPx}px);`
    : "";
  const brutalBtnShadow =
    theme.cardShadow && theme.cardShadow.includes("0px")
      ? `box-shadow: 4px 4px 0px ${theme.borderColor};`
      : "";

  const btnStyle = `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: ${btnRadius}px; border: ${borderW}px solid ${borderW > 1 ? theme.borderColor : theme.accent}; background: ${theme.accent}; color: #ffffff; font-size: 15px; font-weight: 600; cursor: pointer; text-decoration: none; ${brutalBtnShadow} transition: background 0.2s ease, transform 0.15s ease; &:hover { background: ${theme.accentHover}; }`;
  const secondaryBtnStyle = `display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: ${btnRadius}px; border: ${borderW}px solid ${theme.borderColor}; background: ${theme.cardBg}; color: ${theme.titleColor}; font-size: 15px; font-weight: 600; text-decoration: none; ${blurCss}`;
  const cardStyle = `background: ${theme.cardBg}; border: ${borderW}px solid ${theme.borderColor}; border-radius: ${radius}px; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; ${shadowCss} ${blurCss}`;

  const effectiveLayout: Exclude<SectionLayoutVariant, "auto"> =
    layoutVariant === "auto" ? "centered" : layoutVariant;

  const wrapInSectionLayout = (
    introNodes: HtmlNode[],
    contentNode: HtmlNode,
    sectionClass: string,
  ): HtmlNode => {
    if (effectiveLayout === "split-left" || effectiveLayout === "split-right") {
      const cols =
        effectiveLayout === "split-left"
          ? [
              node("div", {
                class: `${sectionClass}__intro`,
                style:
                  "display: flex; flex-direction: column; align-items: flex-start; gap: 16px;",
                children: introNodes,
              }),
              contentNode,
            ]
          : [
              contentNode,
              node("div", {
                class: `${sectionClass}__intro`,
                style:
                  "display: flex; flex-direction: column; align-items: flex-start; gap: 16px;",
                children: introNodes,
              }),
            ];

      return node("section", {
        class: sectionClass,
        style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
        children: [
          node("div", {
            class: `${sectionClass}__container`,
            style:
              "max-width: 1160px; margin: 0 auto; display: grid; grid-template-columns: minmax(280px, 1fr) minmax(300px, 1.2fr); gap: 44px; align-items: center; @media (max-width: 860px) { grid-template-columns: 1fr; gap: 28px; }",
            children: cols,
          }),
        ],
      });
    }

    if (effectiveLayout === "sticky-sidebar") {
      return node("section", {
        class: sectionClass,
        style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
        children: [
          node("div", {
            class: `${sectionClass}__container`,
            style:
              "max-width: 1160px; margin: 0 auto; display: grid; grid-template-columns: minmax(240px, 0.9fr) minmax(320px, 1.6fr); gap: 44px; align-items: start; @media (max-width: 860px) { grid-template-columns: 1fr; gap: 28px; }",
            children: [
              node("div", {
                class: `${sectionClass}__sticky`,
                style:
                  "position: sticky; top: 28px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px; @media (max-width: 860px) { position: static; }",
                children: introNodes,
              }),
              contentNode,
            ],
          }),
        ],
      });
    }

    if (effectiveLayout === "floating-card") {
      return node("section", {
        class: sectionClass,
        style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
        children: [
          node("div", {
            class: `${sectionClass}__frame`,
            style: `max-width: 1140px; margin: 0 auto; padding: 48px; background: ${theme.cardBg}; border: ${borderW}px solid ${theme.borderColor}; border-radius: ${radius}px; ${shadowCss} ${blurCss} display: flex; flex-direction: column; gap: 36px; box-sizing: border-box; @media (max-width: 768px) { padding: 28px 20px; }`,
            children: [
              node("div", {
                class: `${sectionClass}__header`,
                style:
                  "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 680px; margin: 0 auto;",
                children: introNodes,
              }),
              contentNode,
            ],
          }),
        ],
      });
    }

    return node("section", {
      class: sectionClass,
      style: `width: 100%; padding: 72px 20px; background: ${theme.bg}; box-sizing: border-box;`,
      children: [
        node("div", {
          class: `${sectionClass}__container`,
          style:
            "max-width: 1160px; margin: 0 auto; display: flex; flex-direction: column; gap: 36px;",
          children: [
            node("div", {
              class: `${sectionClass}__header`,
              style:
                "display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; max-width: 680px; margin: 0 auto;",
              children: introNodes,
            }),
            contentNode,
          ],
        }),
      ],
    });
  };

  if (sectionType === "hero") {
    const isSplit =
      effectiveLayout === "split-left" ||
      effectiveLayout === "split-right" ||
      effectiveLayout === "sticky-sidebar";
    const heroIntro = [
      node("span", {
        class: "ai-hero__badge",
        text: isRu ? "Новое поколение" : "Next Generation",
        style: `padding: 6px 14px; border-radius: ${btnRadius}px; border: ${borderW}px solid ${theme.borderColor}; background: ${theme.accentSubtle}; color: ${theme.accent}; font-size: 13px; font-weight: 700;`,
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
        style: `margin: 0; font-size: 18px; line-height: 1.6; color: ${theme.textColor}; max-width: 600px;`,
      }),
      node("div", {
        class: "ai-hero__actions",
        style: `display: flex; gap: 12px; flex-wrap: wrap; justify-content: ${isSplit ? "flex-start" : "center"}; margin-top: 6px;`,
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
            style: secondaryBtnStyle,
          }),
        ],
      }),
    ];

    const metricsGrid = node("div", {
      class: "ai-hero__metrics",
      style:
        effectiveLayout === "bento"
          ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; @media (max-width: 768px) { grid-template-columns: 1fr; }"
          : "display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; width: 100%;",
      children: [
        { val: "99.9%", label: isRu ? "Аптайм системы" : "System Uptime" },
        { val: "2.4x", label: isRu ? "Рост конверсии" : "Conversion Lift" },
        { val: "< 15m", label: isRu ? "Быстрый старт" : "Setup Time" },
      ].map((m, idx) =>
        node("div", {
          class: "ai-hero__metric-card",
          style: `${cardStyle} ${effectiveLayout === "bento" && idx === 0 ? "grid-column: span 2; @media (max-width: 768px) { grid-column: span 1; }" : ""}`,
          children: [
            node("div", {
              text: m.val,
              style: `font-size: 28px; font-weight: 800; color: ${theme.accent};`,
            }),
            node("div", {
              text: m.label,
              style: `font-size: 13.5px; color: ${theme.textColor};`,
            }),
          ],
        }),
      ),
    });

    return {
      summary: isRu ? "Hero-секция" : "Hero section",
      nodes: [wrapInSectionLayout(heroIntro, metricsGrid, "ai-hero")],
    };
  }

  if (sectionType === "pricing") {
    const tiers = isRu
      ? [
          {
            name: "Старт",
            price: "₽2 900/мес",
            desc: "Базовые инструменты для запуска проекта",
            cta: "Выбрать Старт",
          },
          {
            name: "Про",
            price: "₽6 900/мес",
            desc: "Оптимальный набор для растущей команды",
            cta: "Выбрать Про",
            featured: true,
          },
          {
            name: "Бизнес",
            price: "₽14 900/мес",
            desc: "Расширенные лимиты и приоритетная поддержка",
            cta: "Связаться",
          },
        ]
      : [
          {
            name: "Starter",
            price: "$29/mo",
            desc: "Essential tools to launch your project",
            cta: "Choose Starter",
          },
          {
            name: "Pro",
            price: "$69/mo",
            desc: "Everything growing teams need to scale",
            cta: "Choose Pro",
            featured: true,
          },
          {
            name: "Enterprise",
            price: "$149/mo",
            desc: "Custom limits and dedicated support",
            cta: "Contact Sales",
          },
        ];

    const intro = [
      node("h2", {
        class: "ai-pricing__title",
        text: isRu ? "Тарифы и планы" : "Simple, transparent pricing",
        style: `margin: 0; font-size: 32px; font-weight: 700; color: ${theme.titleColor};`,
      }),
      node("p", {
        class: "ai-pricing__subtitle",
        text: isRu
          ? "Выберите подходящий план без скрытых платежей."
          : "Pick a plan that fits your workflow.",
        style: `margin: 0; font-size: 16px; color: ${theme.textColor};`,
      }),
    ];

    const grid = node("div", {
      class: "ai-pricing__grid",
      style:
        effectiveLayout === "alternating"
          ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
          : "display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; width: 100%;",
      children: tiers.map((t) =>
        node("div", {
          class: "ai-pricing__card",
          style: `${cardStyle} ${
            effectiveLayout === "alternating"
              ? "flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;"
              : ""
          } ${t.featured ? `border-color: ${theme.accent};` : ""}`,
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
              style: `margin: 0; font-size: 14px; line-height: 1.5; color: ${theme.textColor};`,
            }),
            node("a", {
              text: t.cta,
              attributes: { href: "#contact" },
              style: btnStyle,
            }),
          ],
        }),
      ),
    });

    return {
      summary: isRu ? "Секция тарифов" : "Pricing section",
      nodes: [wrapInSectionLayout(intro, grid, "ai-pricing")],
    };
  }

  if (sectionType === "faq") {
    const items = isRu
      ? [
          {
            q: "Как быстро можно начать работу?",
            a: "Сразу после оформления заявки — базовый запуск занимает меньше 15 минут.",
          },
          {
            q: "Можно ли изменить тариф позже?",
            a: "Да, вы можете перейти на другой план в любой момент без потери данных.",
          },
          {
            q: "Есть ли поддержка и сопровождение?",
            a: "Да, команда поддержки отвечает ежедневно и помогает с настройкой.",
          },
        ]
      : [
          {
            q: "How fast can we get started?",
            a: "Right away — initial setup takes less than 15 minutes.",
          },
          {
            q: "Can I switch plans later?",
            a: "Yes, you can upgrade or downgrade at any time with zero data loss.",
          },
          {
            q: "Do you provide customer support?",
            a: "Yes, our team is available daily to help you with onboarding.",
          },
        ];

    const intro = [
      node("h2", {
        text: isRu ? "Частые вопросы" : "Frequently Asked Questions",
        style: `margin: 0; font-size: 32px; font-weight: 700; color: ${theme.titleColor};`,
      }),
      node("p", {
        text: isRu
          ? "Ответы на основные вопросы о подключении и работе сервиса."
          : "Clear answers to the most common questions.",
        style: `margin: 0; font-size: 16px; color: ${theme.textColor};`,
      }),
    ];

    const list = node("div", {
      class: "ai-faq__list",
      style:
        "display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 780px; margin: 0 auto;",
      children: items.map((item, idx) =>
        node("div", {
          class: idx === 0 ? "ai-faq-item is-open" : "ai-faq-item",
          style: `background: ${theme.cardBg}; border: ${borderW}px solid ${theme.borderColor}; border-radius: ${radius}px; overflow: hidden; ${shadowCss} ${blurCss}`,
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
    });

    return {
      summary: isRu ? "Секция FAQ с аккордеоном" : "FAQ accordion section",
      nodes: [
        wrapInSectionLayout(intro, list, "ai-faq"),
        node("script", {
          text: `/* @component: ai-faq */
(function(){if(window.__aiFaqInit)return;window.__aiFaqInit=true;document.addEventListener('click',function(e){var btn=e.target.closest('.ai-faq-trigger');if(!btn)return;var item=btn.closest('.ai-faq-item');if(!item)return;var panel=item.querySelector('.ai-faq-panel');if(!panel)return;var open=panel.style.display==='block';panel.style.display=open?'none':'block';item.classList.toggle('is-open',!open);});})();
/* @end: ai-faq */`,
        }),
      ],
    };
  }

  if (sectionType === "testimonials") {
    const reviews = isRu
      ? [
          {
            quote:
              "Запустили обновлённую витрину за три дня и сразу получили прирост заявок на 38%.",
            name: "Анна Соколова",
            role: "CEO, NovaTech",
          },
          {
            quote:
              "Очень чистая структура кода и удобная визуальная настройка без лишних костылей.",
            name: "Дмитрий Волков",
            role: "Product Lead, CraftLab",
          },
          {
            quote:
              "Команда поддержки помогла перенести все стили за вечер. Рекомендуем!",
            name: "Елена Орлова",
            role: "Основатель, Bloom Studio",
          },
        ]
      : [
          {
            quote:
              "We launched our redesigned landing page in three days and saw a 38% lift in qualified leads.",
            name: "Sarah Jenkins",
            role: "CEO, NovaTech",
          },
          {
            quote:
              "Clean structure, crisp typography, and zero CSS bloat right out of the box.",
            name: "Marcus Chen",
            role: "Product Lead, CraftLab",
          },
          {
            quote:
              "Our design and dev workflow became twice as fast from day one.",
            name: "Elena Rostova",
            role: "Founder, Bloom Studio",
          },
        ];

    const intro = [
      node("h2", {
        text: isRu ? "Отзывы клиентов" : "Loved by teams worldwide",
        style: `margin: 0; font-size: 32px; font-weight: 700; color: ${theme.titleColor};`,
      }),
      node("p", {
        text: isRu
          ? "Реальные впечатления компаний, которые уже работают с нами."
          : "Real feedback from customers building with our platform.",
        style: `margin: 0; font-size: 16px; color: ${theme.textColor};`,
      }),
    ];

    const grid = node("div", {
      class: "ai-reviews__grid",
      style:
        effectiveLayout === "alternating"
          ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
          : "display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; width: 100%;",
      children: reviews.map((r, idx) =>
        node("div", {
          class: "ai-reviews__card",
          style: `${cardStyle} ${effectiveLayout === "bento" && idx === 0 ? "grid-column: span 2; @media (max-width: 768px) { grid-column: span 1; }" : ""}`,
          children: [
            node("div", {
              text: "★★★★★",
              style: `color: ${theme.accent}; font-size: 14px; letter-spacing: 2px;`,
            }),
            node("p", {
              text: `“${r.quote}”`,
              style: `margin: 0; font-size: 15px; line-height: 1.6; color: ${theme.titleColor};`,
            }),
            node("div", {
              style: "margin-top: auto; padding-top: 8px;",
              children: [
                node("div", {
                  text: r.name,
                  style: `font-size: 14px; font-weight: 700; color: ${theme.titleColor};`,
                }),
                node("div", {
                  text: r.role,
                  style: `font-size: 12.5px; color: ${theme.textColor};`,
                }),
              ],
            }),
          ],
        }),
      ),
    });

    return {
      summary: isRu ? "Секция отзывов" : "Testimonials section",
      nodes: [wrapInSectionLayout(intro, grid, "ai-reviews")],
    };
  }

  if (sectionType === "cta") {
    const intro = [
      node("span", {
        text: isRu ? "Готовы начать?" : "Ready to launch?",
        style: `padding: 5px 12px; border-radius: ${btnRadius}px; background: ${theme.accentSubtle}; color: ${theme.accent}; font-size: 12.5px; font-weight: 700;`,
      }),
      node("h2", {
        text: shortTopic,
        style: `margin: 0; font-size: 34px; line-height: 1.2; font-weight: 800; color: ${theme.titleColor};`,
      }),
      node("p", {
        text: isRu
          ? "Оставьте заявку сегодня и получите персональный план внедрения под ваши задачи."
          : "Start your free trial today and ship faster with zero setup friction.",
        style: `margin: 0; font-size: 16px; line-height: 1.6; color: ${theme.textColor};`,
      }),
    ];

    const actions = node("div", {
      style:
        "display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: center;",
      children: [
        node("a", {
          text: isRu ? "Попробовать бесплатно" : "Start Free Trial",
          attributes: { href: "#contact" },
          style: btnStyle,
        }),
        node("a", {
          text: isRu ? "Запросить демо" : "Book a Demo",
          attributes: { href: "#contact" },
          style: secondaryBtnStyle,
        }),
      ],
    });

    return {
      summary: isRu ? "CTA-баннер" : "CTA banner section",
      nodes: [wrapInSectionLayout(intro, actions, "ai-cta")],
    };
  }

  if (sectionType === "contact") {
    const intro = [
      node("h2", {
        text: isRu ? "Оставьте заявку" : "Get in touch",
        style: `margin: 0; font-size: 30px; font-weight: 700; color: ${theme.titleColor};`,
      }),
      node("p", {
        text: isRu
          ? "Заполните форму и мы свяжемся с вами в ближайшее время."
          : "Send us a message and we will reply shortly.",
        style: `margin: 0; font-size: 15px; line-height: 1.6; color: ${theme.textColor};`,
      }),
    ];

    const formCard = node("div", {
      style: `${cardStyle} width: 100%; max-width: 560px; margin: 0 auto; padding: 32px;`,
      children: [
        node("form", {
          style: "display: flex; flex-direction: column; gap: 14px;",
          children: [
            node("input", {
              attributes: {
                type: "text",
                name: "name",
                placeholder: isRu ? "Ваше имя" : "Your name",
              },
              style: `width: 100%; padding: 12px 14px; border-radius: ${Math.min(12, btnRadius)}px; border: ${borderW}px solid ${theme.borderColor}; background: ${theme.bg}; color: ${theme.titleColor}; font-size: 14px; box-sizing: border-box;`,
            }),
            node("input", {
              attributes: {
                type: "email",
                name: "email",
                placeholder: "Email",
              },
              style: `width: 100%; padding: 12px 14px; border-radius: ${Math.min(12, btnRadius)}px; border: ${borderW}px solid ${theme.borderColor}; background: ${theme.bg}; color: ${theme.titleColor}; font-size: 14px; box-sizing: border-box;`,
            }),
            node("textarea", {
              attributes: {
                name: "message",
                rows: "4",
                placeholder: isRu ? "Комментарий или задача" : "Your message",
              },
              style: `width: 100%; padding: 12px 14px; border-radius: ${Math.min(12, btnRadius)}px; border: ${borderW}px solid ${theme.borderColor}; background: ${theme.bg}; color: ${theme.titleColor}; font-size: 14px; box-sizing: border-box; resize: vertical;`,
            }),
            node("button", {
              attributes: { type: "submit" },
              text: isRu ? "Отправить" : "Send message",
              style: btnStyle,
            }),
          ],
        }),
      ],
    });

    return {
      summary: isRu ? "Форма заявки" : "Contact form section",
      nodes: [wrapInSectionLayout(intro, formCard, "ai-contact")],
    };
  }

  const cards = isRu
    ? [
        {
          num: "01",
          title: "Быстрый старт",
          desc: "Готовая структура без лишней настройки и сложных зависимостей.",
        },
        {
          num: "02",
          title: "Чистый дизайн",
          desc: "Сбалансированная типографика, отступы и адаптивная сетка.",
        },
        {
          num: "03",
          title: "Гибкая настройка",
          desc: "Любой элемент легко отредактировать прямо на холсте.",
        },
        {
          num: "04",
          title: "Чистый экспорт",
          desc: "Готовый HTML, SCSS и JS без стороннего мусора.",
        },
      ]
    : [
        {
          num: "01",
          title: "Fast Launch",
          desc: "Ready-to-use layout with clean structure and zero bloat.",
        },
        {
          num: "02",
          title: "Clean Design",
          desc: "Balanced typography, spacing, and responsive grid.",
        },
        {
          num: "03",
          title: "Flexible Editing",
          desc: "Every block can be customized directly on the canvas.",
        },
        {
          num: "04",
          title: "Production Export",
          desc: "Clean semantic HTML, SCSS & JS ready for deployment.",
        },
      ];

  const intro = [
    node("h2", {
      text: shortTopic,
      style: `margin: 0; font-size: 32px; font-weight: 700; color: ${theme.titleColor};`,
    }),
    node("p", {
      text: isRu
        ? "Ключевые преимущества и возможности"
        : "Key features and highlights",
      style: `margin: 0; font-size: 16px; color: ${theme.textColor};`,
    }),
  ];

  const grid = node("div", {
    class: "ai-features__grid",
    style:
      effectiveLayout === "bento"
        ? "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; width: 100%; @media (max-width: 860px) { grid-template-columns: 1fr; }"
        : effectiveLayout === "alternating" ||
            effectiveLayout === "sticky-sidebar"
          ? "display: flex; flex-direction: column; gap: 16px; width: 100%;"
          : "display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; width: 100%;",
    children: cards.map((c, idx) =>
      node("div", {
        class: "ai-features__card",
        style: `${cardStyle} ${
          effectiveLayout === "bento" && (idx === 0 || idx === 3)
            ? "grid-column: span 2; @media (max-width: 860px) { grid-column: span 1; }"
            : ""
        } ${
          effectiveLayout === "alternating"
            ? "flex-direction: row; align-items: center; gap: 20px;"
            : ""
        }`,
        children: [
          node("span", {
            text: c.num,
            style: `font-size: 12px; font-weight: 800; color: ${theme.accent}; padding: 4px 10px; border-radius: ${btnRadius}px; background: ${theme.accentSubtle}; align-self: flex-start;`,
          }),
          node("div", {
            style: "display: flex; flex-direction: column; gap: 6px;",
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
        ],
      }),
    ),
  });

  return {
    summary: isRu ? "Секция преимуществ" : "Features grid section",
    nodes: [wrapInSectionLayout(intro, grid, "ai-features")],
  };
}

export async function generateAiSectionAction({
  prompt,
  themeStyle,
  sectionType = "auto",
  layoutVariant = "auto",
  canvasTokens,
  isolatePalette = false,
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

  const styleDnaLines = [
    `VISUAL STYLE DNA (${resolvedTheme.name}):`,
    `- Card border-radius: ${resolvedTheme.radiusPx}px`,
    `- Button/badge border-radius: ${resolvedTheme.buttonRadiusPx}px`,
    `- Border width: ${resolvedTheme.borderWidthPx}px solid var(--border-color)`,
    `- Card box-shadow: ${resolvedTheme.cardShadow}`,
    ...(resolvedTheme.backdropBlurPx
      ? [
          `- Glassmorphism: backdrop-filter: blur(${resolvedTheme.backdropBlurPx}px); -webkit-backdrop-filter: blur(${resolvedTheme.backdropBlurPx}px);`,
        ]
      : []),
    `- Aesthetic guidance: ${resolvedTheme.stylePromptHint}`,
    `LAYOUT INSTRUCTION: ${LAYOUT_PROMPT_INSTRUCTIONS[layoutVariant] || LAYOUT_PROMPT_INSTRUCTIONS.auto}`,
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

  const finalizePaletteNodes = (nodes: HtmlNode[]): HtmlNode[] => {
    if (hasCanvasColors) return nodes;
    if (isolatePalette) {
      return applyIsolatedPaletteVars(nodes, defaultVars, resolvedTheme.id);
    }
    return [buildRootStyleNode(defaultVars), ...nodes];
  };

  if (apiKey) {
    const userInstruction = [
      `SECTION TYPE: ${sectionType === "auto" ? `auto-detect (hint: ${resolvedType})` : sectionType}`,
      `USER PROMPT: ${prompt}`,
      ...styleDnaLines,
      ...colorPromptLines,
      ...fontPromptLines,
    ].join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: SECTION_SYSTEM_PROMPT }] },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.55,
      },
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
            return {
              success: true,
              nodes: finalizePaletteNodes(alignedNodes),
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
    ? buildThemeFromCanvasTokens(existingColors, resolvedTheme)
    : buildCssVarThemeProxy(resolvedTheme);
  const fallback = buildFallbackSection(
    prompt,
    fallbackTheme,
    resolvedType,
    layoutVariant,
  );
  const alignedFallback = applyCanvasTokensToNodes(
    fallback.nodes,
    activeTokens,
  );

  return {
    success: true,
    nodes: finalizePaletteNodes(alignedFallback),
    summary: fallback.summary,
  };
}

export async function generateAiSiteAction(
  params: GenerateSiteParams,
): Promise<GenerateSiteResult> {
  return generateAiSectionAction(params);
}
