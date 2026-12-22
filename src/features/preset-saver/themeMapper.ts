import type { HtmlNode } from "@/types/HtmlNode";
import type {
  MappingChange,
  MappingConfidence,
  MappingOverrideEntry,
  MappingPlanItem,
  ThemeConfig,
  ThemeTokenEntry,
  TokenCategory,
  TokenScope,
} from "./types";

export interface SiteTokenOption {
  cssVar: string;
  label: string;
  category: TokenCategory;
}

export const SITE_TOKEN_OPTIONS: SiteTokenOption[] = [
  // Colors
  { cssVar: "--site-bg", label: "--site-bg (Фон страницы)", category: "color" },
  {
    cssVar: "--site-surface",
    label: "--site-surface (Поверхность / карточка)",
    category: "color",
  },
  {
    cssVar: "--site-surface-alt",
    label: "--site-surface-alt (Альт. поверхность)",
    category: "color",
  },
  {
    cssVar: "--site-overlay",
    label: "--site-overlay (Оверлей)",
    category: "color",
  },
  {
    cssVar: "--site-text",
    label: "--site-text (Основной текст)",
    category: "color",
  },
  {
    cssVar: "--site-text-muted",
    label: "--site-text-muted (Приглушённый текст)",
    category: "color",
  },
  {
    cssVar: "--site-border",
    label: "--site-border (Цвет рамки)",
    category: "color",
  },
  {
    cssVar: "--site-primary",
    label: "--site-primary (Основной акцент)",
    category: "color",
  },
  {
    cssVar: "--site-primary-hover",
    label: "--site-primary-hover (Основной hover)",
    category: "color",
  },
  {
    cssVar: "--site-on-primary",
    label: "--site-on-primary (Текст на primary)",
    category: "color",
  },
  {
    cssVar: "--site-secondary",
    label: "--site-secondary (Вторичный цвет)",
    category: "color",
  },
  {
    cssVar: "--site-secondary-hover",
    label: "--site-secondary-hover (Вторичный hover)",
    category: "color",
  },
  {
    cssVar: "--site-accent",
    label: "--site-accent (Доп. акцент)",
    category: "color",
  },
  {
    cssVar: "--site-accent-hover",
    label: "--site-accent-hover (Доп. акцент hover)",
    category: "color",
  },
  {
    cssVar: "--site-success",
    label: "--site-success (Успех)",
    category: "color",
  },
  {
    cssVar: "--site-warning",
    label: "--site-warning (Предупреждение)",
    category: "color",
  },
  { cssVar: "--site-error", label: "--site-error (Ошибка)", category: "color" },
  // Typography
  {
    cssVar: "--site-font-display",
    label: "--site-font-display (Шрифт заголовков)",
    category: "font",
  },
  {
    cssVar: "--site-font-body",
    label: "--site-font-body (Шрифт текста)",
    category: "font",
  },
  {
    cssVar: "--site-font-mono",
    label: "--site-font-mono (Моноширинный шрифт)",
    category: "font",
  },
  {
    cssVar: "--site-size-display",
    label: "--site-size-display (Размер Display)",
    category: "fontSize",
  },
  {
    cssVar: "--site-size-h1",
    label: "--site-size-h1 (Размер H1)",
    category: "fontSize",
  },
  {
    cssVar: "--site-size-h2",
    label: "--site-size-h2 (Размер H2)",
    category: "fontSize",
  },
  {
    cssVar: "--site-size-h3",
    label: "--site-size-h3 (Размер H3)",
    category: "fontSize",
  },
  {
    cssVar: "--site-size-body",
    label: "--site-size-body (Размер Body)",
    category: "fontSize",
  },
  {
    cssVar: "--site-size-sm",
    label: "--site-size-sm (Размер Small)",
    category: "fontSize",
  },
  {
    cssVar: "--site-line-height-heading",
    label: "--site-line-height-heading (Межстрочный заголовков)",
    category: "lineHeight",
  },
  {
    cssVar: "--site-line-height-body",
    label: "--site-line-height-body (Межстрочный текста)",
    category: "lineHeight",
  },
  // Shape
  {
    cssVar: "--site-radius",
    label: "--site-radius (Скругление блоков)",
    category: "radius",
  },
  {
    cssVar: "--site-radius-btn",
    label: "--site-radius-btn (Скругление кнопок)",
    category: "radius",
  },
  {
    cssVar: "--site-border-width",
    label: "--site-border-width (Толщина рамки)",
    category: "borderWidth",
  },
  {
    cssVar: "--site-shadow",
    label: "--site-shadow (Тень)",
    category: "shadow",
  },
];

const camelToKebab = (str: string) =>
  str.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

function unwrapVarFallback(value: string): string {
  const trimmed = value.trim();
  const match = trimmed.match(/^var\(\s*--[^,]+,\s*(.+)\s*\)$/);
  return match ? match[1].trim() : trimmed;
}

function normalizeColor(input: string): string {
  const v = input.trim().toLowerCase();

  const shortHex = v.match(/^#([0-9a-f]{3})$/i);
  if (shortHex) {
    const [r, g, b] = shortHex[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  if (/^#[0-9a-f]{6}$/i.test(v)) return v;

  const rgb = v.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/,
  );
  if (rgb) {
    const alpha = rgb[4] !== undefined ? parseFloat(rgb[4]) : 1;
    if (alpha === 1) {
      const toHex = (n: string) =>
        Math.max(0, Math.min(255, Number(n)))
          .toString(16)
          .padStart(2, "0");
      return `#${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`;
    }
    return `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${alpha})`;
  }

  return v.replace(/\s+/g, " ");
}

function normalizeFontSize(input: string): string {
  const v = input.trim().toLowerCase();
  const remMatch = v.match(/^([0-9.]+)rem$/);
  if (remMatch) {
    const px = Math.round(parseFloat(remMatch[1]) * 16 * 100) / 100;
    return `${px}px`;
  }
  return v;
}

function normalizeGeneric(val: string): string {
  return val.trim().toLowerCase().replace(/["']/g, "").replace(/\s+/g, " ");
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function colorDistance(hexA: string, hexB: string): number {
  const a = parseHexToRgb(hexA);
  const b = parseHexToRgb(hexB);
  if (!a || !b) return Infinity;
  const rMean = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db,
  );
}

/**
 * Определяет короткий префикс для локальных переменных компонента (например "card", "hero", "btn").
 */
export function inferComponentVarPrefix(
  nodes: HtmlNode[],
  fileName = "",
): string {
  const firstVisual = nodes.find(
    (n) => n.tag !== "script" && n.tag !== "style",
  );
  const firstCls = (firstVisual?.class || "")
    .trim()
    .split(/\s+/)
    .find(
      (c) =>
        Boolean(c) &&
        !c.startsWith("font-") &&
        !c.startsWith("flex") &&
        !c.startsWith("grid") &&
        c !== "container",
    );

  const rawSource = firstCls
    ? firstCls.split("__")[0].split("--")[0]
    : fileName || firstVisual?.tag || "preset";

  const clean = rawSource
    .trim()
    .toLowerCase()
    .replace(/\.json$/i, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return clean || "preset";
}

export function sanitizeLocalVarName(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  const withDashes = trimmed.startsWith("--") ? trimmed : `--${trimmed}`;
  const clean = withDashes.replace(/[^a-z0-9_-]+/g, "-").replace(/-+$/g, "");
  return clean.length > 2 ? clean : null;
}

export function buildThemeIndex(theme: ThemeConfig): ThemeTokenEntry[] {
  const entries: ThemeTokenEntry[] = [];

  for (const [key, rawValue] of Object.entries(theme.colors || {})) {
    const fallback = unwrapVarFallback(rawValue);
    entries.push({
      key,
      cssVar: `--site-${camelToKebab(key)}`,
      rawValue,
      fallback,
      normalized: normalizeColor(fallback),
      category: "color",
    });
  }

  for (const [key, rawValue] of Object.entries(theme.typography || {})) {
    const fallback = unwrapVarFallback(rawValue);
    let category: TokenCategory = "font";
    let normalized = normalizeGeneric(fallback);

    if (key.startsWith("size")) {
      category = "fontSize";
      normalized = normalizeFontSize(fallback);
    } else if (key.startsWith("lineHeight")) {
      category = "lineHeight";
    }

    entries.push({
      key,
      cssVar: `--site-${camelToKebab(key)}`,
      rawValue,
      fallback,
      normalized,
      category,
    });
  }

  for (const [key, rawValue] of Object.entries(theme.shape || {})) {
    const fallback = unwrapVarFallback(rawValue);
    let category: TokenCategory = "radius";
    if (key === "borderWidth") category = "borderWidth";
    else if (key === "shadow") category = "shadow";

    entries.push({
      key,
      cssVar: `--site-${camelToKebab(key)}`,
      rawValue,
      fallback,
      normalized: normalizeGeneric(fallback),
      category,
    });
  }

  return entries;
}

function getExpectedCategories(propName: string): TokenCategory[] {
  const p = propName.toLowerCase();

  if (p.startsWith("--")) {
    if (p.includes("radius")) return ["radius"];
    if (p.includes("shadow")) return ["shadow"];
    if (p.includes("font")) return ["font"];
    if (p.includes("size")) return ["fontSize"];
    return ["color"];
  }

  if (p === "font-family") return ["font"];
  if (p === "font-size") return ["fontSize"];
  if (p === "line-height") return ["lineHeight"];
  if (p.includes("radius")) return ["radius"];
  if (p === "box-shadow") return ["shadow"];
  if (
    p === "border-width" ||
    (p.startsWith("border") && p.endsWith("-width"))
  ) {
    return ["borderWidth"];
  }
  if (p === "border" || p.startsWith("border-") || p === "outline") {
    return ["color", "borderWidth"];
  }
  if (
    p === "color" ||
    p === "background" ||
    p === "background-color" ||
    p === "fill" ||
    p === "stroke" ||
    p === "accent-color" ||
    p === "outline-color" ||
    p.endsWith("-color")
  ) {
    return ["color"];
  }

  return [];
}

function isButtonElement(node: HtmlNode): boolean {
  const tag = (node.tag || "").toLowerCase();
  if (tag === "button") return true;
  const cls = (node.class || "").toLowerCase();
  return (
    /\b(btn|button)\b/.test(cls) ||
    cls.includes("__button") ||
    cls.includes("__btn")
  );
}

function pickBestExactToken(
  matches: ThemeTokenEntry[],
  propName: string,
  tagName: string,
  isBtn: boolean,
  isHover: boolean,
): ThemeTokenEntry {
  if (matches.length === 1) return matches[0];

  const prop = propName.toLowerCase();

  if (isBtn) {
    if (prop.includes("background")) {
      const targetKey = isHover ? "primaryHover" : "primary";
      const found =
        matches.find((m) => m.key === targetKey) ||
        matches.find((m) => m.key === "primary" || m.key === "secondary");
      if (found) return found;
    }
    if (prop === "color") {
      const found =
        matches.find((m) => m.key === "onPrimary") ||
        matches.find((m) => m.key === "text");
      if (found) return found;
    }
    if (prop.includes("border")) {
      const targetKey = isHover ? "primaryHover" : "primary";
      const found =
        matches.find((m) => m.key === targetKey) ||
        matches.find((m) => m.key === "border");
      if (found) return found;
    }
    if (prop.includes("radius")) {
      const found = matches.find((m) => m.key === "radiusBtn");
      if (found) return found;
    }
  }

  if (prop.includes("border") || prop.includes("outline")) {
    if (isHover) {
      const accent = matches.find(
        (m) => m.key === "primary" || m.key === "accent",
      );
      if (accent) return accent;
    }
    const found = matches.find((m) => m.key === "border");
    if (found) return found;
  }

  if (prop.includes("background")) {
    const surf = matches.find(
      (m) => m.key === "surface" || m.key === "bg" || m.key === "surfaceAlt",
    );
    if (surf) return surf;
  }

  if (prop === "color" || prop.includes("text")) {
    const txt = matches.find((m) => m.key === "text" || m.key === "textMuted");
    if (txt) return txt;
  }

  if (prop.includes("radius")) {
    const targetKey = tagName === "button" ? "radiusBtn" : "radius";
    const r = matches.find((m) => m.key === targetKey);
    if (r) return r;
  }

  return matches[0];
}

function suggestTokenForValue(
  category: TokenCategory,
  normalizedVal: string,
  rawVal: string,
  propName: string,
  tagName: string,
  isBtn: boolean,
  isHover: boolean,
  index: ThemeTokenEntry[],
): { cssVar: string | null; confidence: MappingConfidence } {
  const candidates = index.filter((t) => t.category === category);
  if (candidates.length === 0) {
    return { cssVar: null, confidence: "none" };
  }

  const exactMatches = candidates.filter((t) => t.normalized === normalizedVal);
  if (exactMatches.length > 0) {
    const chosen = pickBestExactToken(
      exactMatches,
      propName,
      tagName,
      isBtn,
      isHover,
    );
    return { cssVar: chosen.cssVar, confidence: "exact" };
  }

  const prop = propName.toLowerCase();
  const tag = tagName.toLowerCase();

  if (category === "color") {
    if (
      normalizedVal === "transparent" ||
      normalizedVal === "currentcolor" ||
      normalizedVal === "inherit"
    ) {
      return { cssVar: null, confidence: "none" };
    }

    let preferredKeys: string[] | null = null;
    if (isBtn) {
      if (prop.includes("background")) {
        preferredKeys = isHover
          ? ["primaryHover", "accentHover", "primary"]
          : ["primary", "secondary", "accent"];
      } else if (prop === "color") {
        preferredKeys = ["onPrimary", "text", "primary"];
      } else if (prop.includes("border")) {
        preferredKeys = isHover
          ? ["primaryHover", "primary", "border"]
          : ["primary", "border", "accent"];
      }
    } else if (
      prop.includes("border") ||
      prop.includes("outline") ||
      (prop.startsWith("--") && prop.includes("border"))
    ) {
      preferredKeys = isHover
        ? ["primary", "accent", "border"]
        : ["border", "primary", "accent"];
    } else if (prop === "color" || prop.includes("text")) {
      preferredKeys = ["text", "textMuted", "primary", "accent"];
    } else if (prop.includes("background") || prop.includes("bg")) {
      preferredKeys = ["surface", "bg", "surfaceAlt", "primary"];
    }

    const pool = preferredKeys
      ? candidates.filter((c) => preferredKeys!.includes(c.key))
      : candidates;

    let best: { cssVar: string; dist: number } | null = null;
    for (const c of pool.length ? pool : candidates) {
      const dist = colorDistance(normalizedVal, c.normalized);
      if (!best || dist < best.dist) {
        best = { cssVar: c.cssVar, dist };
      }
    }

    if (best && Number.isFinite(best.dist)) {
      return { cssVar: best.cssVar, confidence: "guessed" };
    }
    return { cssVar: null, confidence: "none" };
  }

  if (category === "font") {
    const low = rawVal.toLowerCase();
    if (low.includes("mono")) {
      return { cssVar: "--site-font-mono", confidence: "guessed" };
    }
    if (/^h[1-3]$/.test(tag)) {
      return { cssVar: "--site-font-display", confidence: "guessed" };
    }
    return { cssVar: "--site-font-body", confidence: "guessed" };
  }

  if (category === "fontSize") {
    const pxNum = parseFloat(normalizedVal);
    if (Number.isNaN(pxNum)) return { cssVar: null, confidence: "none" };

    let best: { cssVar: string; diff: number } | null = null;
    for (const c of candidates) {
      const targetPx = parseFloat(c.normalized);
      if (Number.isNaN(targetPx)) continue;
      const diff = Math.abs(pxNum - targetPx);
      if (!best || diff < best.diff) {
        best = { cssVar: c.cssVar, diff };
      }
    }
    return best
      ? { cssVar: best.cssVar, confidence: "guessed" }
      : { cssVar: null, confidence: "none" };
  }

  if (category === "lineHeight") {
    const isHeading = /^h[1-6]$/.test(tag);
    return {
      cssVar: isHeading
        ? "--site-line-height-heading"
        : "--site-line-height-body",
      confidence: "guessed",
    };
  }

  if (category === "radius") {
    if (normalizedVal === "0" || normalizedVal === "0px") {
      return { cssVar: null, confidence: "none" };
    }
    return {
      cssVar: isBtn ? "--site-radius-btn" : "--site-radius",
      confidence: "guessed",
    };
  }

  if (category === "shadow") {
    if (normalizedVal === "none") return { cssVar: null, confidence: "none" };
    if (isHover) {
      // На :hover тень часто отличается от базовой — не затираем её базовой тенью, оставляем отдельной переменной --card-shadow-hover
      return { cssVar: null, confidence: "none" };
    }
    return { cssVar: "--site-shadow", confidence: "guessed" };
  }

  if (category === "borderWidth") {
    return { cssVar: "--site-border-width", confidence: "guessed" };
  }

  return { cssVar: null, confidence: "none" };
}

/**
 * Подбирает понятное имя локальной чувствительной переменной (--card-bg, --card-text, --btn-bg...).
 * Для типографики и толщины рамки возвращает null — они подключаются напрямую через var(--site-*).
 */
function suggestLocalVarName(params: {
  prefix: string;
  scope: TokenScope;
  category: TokenCategory;
  prop: string;
  cssVar: string | null;
  isHover: boolean;
}): string | null {
  const { prefix, scope, category, prop, cssVar, isHover } = params;
  const p = prop.toLowerCase();

  // Если свойство само уже локальная переменная (--card-bg: ...), сохраняем её имя
  if (p.startsWith("--")) {
    return p;
  }

  // Типографика и border-width обычно напрямую идут из --site-*
  if (
    category === "font" ||
    category === "fontSize" ||
    category === "lineHeight" ||
    category === "borderWidth"
  ) {
    return null;
  }

  // Кнопочные переменные (--btn-bg, --btn-hover-bg, --btn-color, --btn-border, --btn-radius)
  if (scope === "button") {
    if (category === "radius") return "--btn-radius";
    if (category === "shadow")
      return isHover ? "--btn-shadow-hover" : "--btn-shadow";
    if (category === "color") {
      if (p.includes("background"))
        return isHover ? "--btn-hover-bg" : "--btn-bg";
      if (p === "color") return isHover ? "--btn-hover-color" : "--btn-color";
      if (p.includes("border") || p.includes("outline")) {
        return isHover ? "--btn-hover-border" : "--btn-border";
      }
      return "--btn-accent";
    }
    return null;
  }

  // Переменные корневого компонента (--card-bg, --card-text, --card-muted, --card-border, --card-accent...)
  if (category === "radius") return `--${prefix}-radius`;
  if (category === "shadow") {
    return isHover ? `--${prefix}-shadow-hover` : `--${prefix}-shadow`;
  }

  if (category === "color") {
    if (cssVar === "--site-text-muted") return `--${prefix}-muted`;
    if (cssVar === "--site-text") return `--${prefix}-text`;
    if (cssVar === "--site-primary" || cssVar === "--site-accent") {
      return isHover && !p.includes("background")
        ? `--${prefix}-accent`
        : `--${prefix}-accent`;
    }
    if (cssVar === "--site-primary-hover" || cssVar === "--site-accent-hover") {
      return `--${prefix}-accent-hover`;
    }
    if (cssVar === "--site-border") {
      return isHover ? `--${prefix}-accent` : `--${prefix}-border`;
    }
    if (cssVar === "--site-surface" || cssVar === "--site-bg") {
      return isHover ? `--${prefix}-bg-hover` : `--${prefix}-bg`;
    }
    if (cssVar === "--site-surface-alt") {
      return `--${prefix}-surface-alt`;
    }

    if (p.includes("background"))
      return isHover ? `--${prefix}-bg-hover` : `--${prefix}-bg`;
    if (p === "color") return `--${prefix}-text`;
    if (p.includes("border") || p.includes("outline")) {
      return isHover ? `--${prefix}-accent` : `--${prefix}-border`;
    }
    return `--${prefix}-accent`;
  }

  return null;
}

interface ParsedCssDeclaration {
  prop: string;
  value: string;
  leadingWs: string;
  isHover: boolean;
}

function walkStyleString(
  style: string,
  onDeclaration: (decl: ParsedCssDeclaration) => string,
  inHover = false,
): string {
  if (!style.trim()) return style;

  let result = "";
  let i = 0;
  let tokenStart = 0;
  let parenDepth = 0;
  let quote: '"' | "'" | null = null;

  while (i < style.length) {
    const ch = style[i];

    if (quote) {
      if (ch === quote && style[i - 1] !== "\\") quote = null;
      i++;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      i++;
      continue;
    }

    if (ch === "(") parenDepth++;
    else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);
    else if (parenDepth === 0 && ch === "{") {
      const selectorPart = style.slice(tokenStart, i + 1);
      const nextHover = inHover || /:hover\b/i.test(selectorPart);

      let braceDepth = 1;
      let j = i + 1;
      while (j < style.length && braceDepth > 0) {
        if (style[j] === "{") braceDepth++;
        else if (style[j] === "}") braceDepth--;
        j++;
      }
      const innerStyle = style.slice(i + 1, j - 1);
      const transformedInner = walkStyleString(
        innerStyle,
        onDeclaration,
        nextHover,
      );
      result += `${selectorPart}${transformedInner}}`;
      i = j;
      tokenStart = j;
      continue;
    } else if (parenDepth === 0 && ch === ";") {
      const rawDecl = style.slice(tokenStart, i);
      result += `${processDeclString(rawDecl, onDeclaration, inHover)};`;
      tokenStart = i + 1;
    }

    i++;
  }

  if (tokenStart < style.length) {
    const tail = style.slice(tokenStart);
    result += tail.trim()
      ? processDeclString(tail, onDeclaration, inHover)
      : tail;
  }

  return result;
}

function processDeclString(
  rawDecl: string,
  onDeclaration: (decl: ParsedCssDeclaration) => string,
  isHover: boolean,
): string {
  const colonIdx = rawDecl.indexOf(":");
  if (colonIdx === -1) return rawDecl;

  const leadingWs = rawDecl.match(/^\s*/)?.[0] ?? "";
  const prop = rawDecl.slice(0, colonIdx).trim();
  const value = rawDecl.slice(colonIdx + 1).trim();

  return onDeclaration({ prop, value, leadingWs, isHover });
}

interface ExtractedTokenOccurrence {
  scope: TokenScope;
  category: TokenCategory;
  isHover: boolean;
  originalValue: string;
  normalizedValue: string;
  prop: string;
  tag: string;
  isBtn: boolean;
}

function extractOccurrencesFromDecl(
  prop: string,
  value: string,
  node: HtmlNode,
  isHover: boolean,
): ExtractedTokenOccurrence[] {
  if (!value || value.includes("var(--site-")) return [];

  // Если значение уже ссылается на локальную переменную (например var(--card-bg)), пропускаем
  if (/^var\(\s*--[a-z0-9_-]+\s*\)$/i.test(value.trim())) return [];

  const categories = getExpectedCategories(prop);
  if (categories.length === 0) return [];

  const isBtn = isButtonElement(node);
  const scope: TokenScope = isBtn ? "button" : "root";
  const tag = node.tag || "div";
  const results: ExtractedTokenOccurrence[] = [];

  for (const cat of categories) {
    if (
      cat === "font" ||
      cat === "lineHeight" ||
      cat === "radius" ||
      cat === "shadow"
    ) {
      const norm = normalizeGeneric(unwrapVarFallback(value));
      if (norm === "none" || norm === "inherit" || norm === "auto") return [];
      results.push({
        scope,
        category: cat,
        isHover,
        originalValue: value,
        normalizedValue: norm,
        prop,
        tag,
        isBtn,
      });
      return results;
    }
    if (cat === "fontSize") {
      const norm = normalizeFontSize(unwrapVarFallback(value));
      results.push({
        scope,
        category: "fontSize",
        isHover,
        originalValue: value,
        normalizedValue: norm,
        prop,
        tag,
        isBtn,
      });
      return results;
    }
    if (
      cat === "borderWidth" &&
      (prop === "border-width" || prop.endsWith("-width"))
    ) {
      results.push({
        scope,
        category: "borderWidth",
        isHover,
        originalValue: value,
        normalizedValue: normalizeGeneric(unwrapVarFallback(value)),
        prop,
        tag,
        isBtn,
      });
      return results;
    }
  }

  if (
    categories.includes("borderWidth") &&
    (prop === "border" || prop.startsWith("border-") || prop === "outline")
  ) {
    const bwMatch = value.match(/^(\d+(?:\.\d+)?px)\b/);
    if (bwMatch) {
      results.push({
        scope,
        category: "borderWidth",
        isHover,
        originalValue: bwMatch[1],
        normalizedValue: normalizeGeneric(bwMatch[1]),
        prop,
        tag,
        isBtn,
      });
    }
  }

  if (categories.includes("color")) {
    const colorMatches = value.match(/#[0-9a-fA-F]{3,6}\b|rgba?\([^)]+\)/g);
    if (colorMatches) {
      for (const c of colorMatches) {
        results.push({
          scope,
          category: "color",
          isHover,
          originalValue: c,
          normalizedValue: normalizeColor(c),
          prop,
          tag,
          isBtn,
        });
      }
    }
  }

  return results;
}

function makePlanItemId(
  occ: ExtractedTokenOccurrence,
  suggestedCssVar: string | null,
  suggestedLocalVar: string | null,
): string {
  return `${occ.scope}::${occ.category}::${occ.normalizedValue}::${suggestedLocalVar ?? "direct"}::${suggestedCssVar ?? "fixed"}`;
}

/**
 * Шаг 1: анализирует дерево нод и строит план генерации локальных переменных (--card-*, --btn-*) и маппинга в --site-*.
 */
export function buildMappingPlan(
  nodes: HtmlNode[],
  theme: ThemeConfig | null,
  options?: {
    prefix?: string;
    generateLocalVars?: boolean;
  },
): MappingPlanItem[] {
  const prefix = options?.prefix || inferComponentVarPrefix(nodes);
  const useLocalVars = options?.generateLocalVars ?? true;
  const index = theme ? buildThemeIndex(theme) : [];
  const planMap = new Map<string, MappingPlanItem>();

  const visit = (list: HtmlNode[]) => {
    for (const node of list) {
      if (node.tag !== "script" && node.tag !== "style" && node.style) {
        walkStyleString(node.style, ({ prop, value, leadingWs, isHover }) => {
          const occurrences = extractOccurrencesFromDecl(
            prop,
            value,
            node,
            isHover,
          );
          for (const occ of occurrences) {
            const suggestion = theme
              ? suggestTokenForValue(
                  occ.category,
                  occ.normalizedValue,
                  occ.originalValue,
                  occ.prop,
                  occ.tag,
                  occ.isBtn,
                  occ.isHover,
                  index,
                )
              : { cssVar: null, confidence: "none" as MappingConfidence };

            const suggestedLocalVar = useLocalVars
              ? suggestLocalVarName({
                  prefix,
                  scope: occ.scope,
                  category: occ.category,
                  prop: occ.prop,
                  cssVar: suggestion.cssVar,
                  isHover: occ.isHover,
                })
              : null;

            const itemId = makePlanItemId(
              occ,
              suggestion.cssVar,
              suggestedLocalVar,
            );
            const existing = planMap.get(itemId);

            if (existing) {
              if (!existing.properties.includes(occ.prop)) {
                existing.properties.push(occ.prop);
              }
            } else {
              planMap.set(itemId, {
                id: itemId,
                scope: occ.scope,
                category: occ.category,
                isHover: occ.isHover,
                originalValue: occ.originalValue,
                normalizedValue: occ.normalizedValue,
                properties: [occ.prop],
                suggestedLocalVar,
                suggestedCssVar: suggestion.cssVar,
                confidence: suggestion.confidence,
              });
            }
          }
          return `${leadingWs}${prop}: ${value}`;
        });
      }

      if (Array.isArray(node.children)) {
        visit(node.children);
      }
    }
  };

  visit(nodes);
  return Array.from(planMap.values());
}

/**
 * Шаг 2: применяет план маппинга, выносит локальные переменные (--card-*, --btn-*) на корень / кнопки
 * и подставляет var(--card-*) / var(--site-*, fallback) в свойства.
 */
export function applyMappingPlanToNodes(
  nodes: HtmlNode[],
  plan: MappingPlanItem[],
  overrides: Record<string, MappingOverrideEntry>,
  theme: ThemeConfig | null,
  options?: {
    prefix?: string;
    generateLocalVars?: boolean;
  },
): { nodes: HtmlNode[]; changes: MappingChange[] } {
  const prefix = options?.prefix || inferComponentVarPrefix(nodes);
  const useLocalVars = options?.generateLocalVars ?? true;
  const index = theme ? buildThemeIndex(theme) : [];
  const planById = new Map(plan.map((item) => [item.id, item]));
  const changes: MappingChange[] = [];

  // Собранные объявления локальных переменных: rootVars идут на первый визуальный элемент, btnVars — на саму кнопку
  const rootDeclarations = new Map<string, string>();
  const buttonDeclarationsMap = new WeakMap<HtmlNode, Map<string, string>>();

  const resolveItemMapping = (
    occ: ExtractedTokenOccurrence,
  ): { localVar: string | null; cssVar: string | null } => {
    const suggestion = theme
      ? suggestTokenForValue(
          occ.category,
          occ.normalizedValue,
          occ.originalValue,
          occ.prop,
          occ.tag,
          occ.isBtn,
          occ.isHover,
          index,
        )
      : { cssVar: null, confidence: "none" as MappingConfidence };

    const suggestedLocalVar = useLocalVars
      ? suggestLocalVarName({
          prefix,
          scope: occ.scope,
          category: occ.category,
          prop: occ.prop,
          cssVar: suggestion.cssVar,
          isHover: occ.isHover,
        })
      : null;

    const itemId = makePlanItemId(occ, suggestion.cssVar, suggestedLocalVar);
    const planItem = planById.get(itemId);
    const ov = overrides[itemId];

    const cssVar =
      ov && Object.prototype.hasOwnProperty.call(ov, "cssVar")
        ? (ov.cssVar ?? null)
        : (planItem?.suggestedCssVar ?? suggestion.cssVar);

    const rawLocal =
      ov && Object.prototype.hasOwnProperty.call(ov, "localVar")
        ? ov.localVar
        : (planItem?.suggestedLocalVar ?? suggestedLocalVar);

    const localVar = rawLocal ? sanitizeLocalVarName(rawLocal) : null;
    return { localVar, cssVar };
  };

  const registerLocalDeclaration = (
    scope: TokenScope,
    node: HtmlNode,
    localVar: string,
    cssVar: string | null,
    rawFallback: string,
  ) => {
    const declVal = cssVar ? `var(${cssVar}, ${rawFallback})` : rawFallback;
    if (scope === "button") {
      let btnMap = buttonDeclarationsMap.get(node);
      if (!btnMap) {
        btnMap = new Map<string, string>();
        buttonDeclarationsMap.set(node, btnMap);
      }
      if (!btnMap.has(localVar)) {
        btnMap.set(localVar, declVal);
      }
    } else if (!rootDeclarations.has(localVar)) {
      rootDeclarations.set(localVar, declVal);
    }
  };

  const transformNodeList = (list: HtmlNode[]): HtmlNode[] =>
    list.map((node) => {
      if (node.tag === "script" || node.tag === "style") {
        return node;
      }

      const isBtn = isButtonElement(node);
      const scope: TokenScope = isBtn ? "button" : "root";

      const newStyle = node.style
        ? walkStyleString(node.style, ({ prop, value, leadingWs, isHover }) => {
            if (
              !value ||
              value.includes("var(--site-") ||
              /^var\(\s*--[a-z0-9_-]+\s*\)$/i.test(value.trim())
            ) {
              return `${leadingWs}${prop}: ${value}`;
            }

            const categories = getExpectedCategories(prop);
            if (categories.length === 0) {
              return `${leadingWs}${prop}: ${value}`;
            }

            // Если в исходнике уже была локальная переменная (--card-bg: #fff), обновляем её значение с привязкой к --site-*
            if (prop.startsWith("--")) {
              const cat = categories[0];
              const norm =
                cat === "color"
                  ? normalizeColor(unwrapVarFallback(value))
                  : cat === "fontSize"
                    ? normalizeFontSize(unwrapVarFallback(value))
                    : normalizeGeneric(unwrapVarFallback(value));
              const { cssVar } = resolveItemMapping({
                scope,
                category: cat,
                isHover,
                originalValue: value,
                normalizedValue: norm,
                prop,
                tag: node.tag,
                isBtn,
              });
              if (cssVar) {
                const replacement = `var(${cssVar}, ${value})`;
                changes.push({ property: prop, from: value, to: replacement });
                return `${leadingWs}${prop}: ${replacement}`;
              }
              return `${leadingWs}${prop}: ${value}`;
            }

            let updatedValue = value;

            const singleCat = categories.find(
              (c) =>
                c === "font" ||
                c === "fontSize" ||
                c === "lineHeight" ||
                c === "radius" ||
                c === "shadow" ||
                (c === "borderWidth" &&
                  (prop === "border-width" || prop.endsWith("-width"))),
            );

            if (singleCat) {
              const norm =
                singleCat === "fontSize"
                  ? normalizeFontSize(unwrapVarFallback(value))
                  : normalizeGeneric(unwrapVarFallback(value));
              const { localVar, cssVar } = resolveItemMapping({
                scope,
                category: singleCat,
                isHover,
                originalValue: value,
                normalizedValue: norm,
                prop,
                tag: node.tag,
                isBtn,
              });

              if (localVar) {
                registerLocalDeclaration(scope, node, localVar, cssVar, value);
                const replacement = `var(${localVar})`;
                changes.push({ property: prop, from: value, to: replacement });
                updatedValue = replacement;
              } else if (cssVar) {
                const replacement = `var(${cssVar}, ${value})`;
                changes.push({ property: prop, from: value, to: replacement });
                updatedValue = replacement;
              }

              return `${leadingWs}${prop}: ${updatedValue}`;
            }

            if (
              categories.includes("borderWidth") &&
              (prop === "border" ||
                prop.startsWith("border-") ||
                prop === "outline")
            ) {
              updatedValue = updatedValue.replace(
                /^(\d+(?:\.\d+)?px)\b/,
                (pxStr) => {
                  const { localVar, cssVar } = resolveItemMapping({
                    scope,
                    category: "borderWidth",
                    isHover,
                    originalValue: pxStr,
                    normalizedValue: normalizeGeneric(pxStr),
                    prop,
                    tag: node.tag,
                    isBtn,
                  });
                  if (localVar) {
                    registerLocalDeclaration(
                      scope,
                      node,
                      localVar,
                      cssVar,
                      pxStr,
                    );
                    const replacement = `var(${localVar})`;
                    changes.push({
                      property: prop,
                      from: pxStr,
                      to: replacement,
                    });
                    return replacement;
                  }
                  if (cssVar) {
                    const replacement = `var(${cssVar}, ${pxStr})`;
                    changes.push({
                      property: prop,
                      from: pxStr,
                      to: replacement,
                    });
                    return replacement;
                  }
                  return pxStr;
                },
              );
            }

            if (categories.includes("color")) {
              updatedValue = updatedValue.replace(
                /#[0-9a-fA-F]{3,6}\b|rgba?\([^)]+\)/g,
                (colorToken) => {
                  const { localVar, cssVar } = resolveItemMapping({
                    scope,
                    category: "color",
                    isHover,
                    originalValue: colorToken,
                    normalizedValue: normalizeColor(colorToken),
                    prop,
                    tag: node.tag,
                    isBtn,
                  });
                  if (localVar) {
                    registerLocalDeclaration(
                      scope,
                      node,
                      localVar,
                      cssVar,
                      colorToken,
                    );
                    const replacement = `var(${localVar})`;
                    changes.push({
                      property: prop,
                      from: colorToken,
                      to: replacement,
                    });
                    return replacement;
                  }
                  if (cssVar) {
                    const replacement = `var(${cssVar}, ${colorToken})`;
                    changes.push({
                      property: prop,
                      from: colorToken,
                      to: replacement,
                    });
                    return replacement;
                  }
                  return colorToken;
                },
              );
            }

            return `${leadingWs}${prop}: ${updatedValue}`;
          })
        : node.style;

      const nextNode: HtmlNode = {
        ...node,
        style: newStyle,
        children: Array.isArray(node.children)
          ? transformNodeList(node.children)
          : node.children,
      };

      // Если на кнопке накопились --btn-* переменные, вставляем их в начало style самой кнопки
      const btnDecls = buttonDeclarationsMap.get(node);
      if (btnDecls && btnDecls.size > 0) {
        const declStr = prependMissingLocalDecls(
          nextNode.style || "",
          btnDecls,
        );
        nextNode.style = declStr;
      }

      return nextNode;
    });

  let finalNodes = transformNodeList(nodes);

  // Вставляем --<prefix>-* переменные в начало style первого визуального (корневого) узла
  if (rootDeclarations.size > 0) {
    let injectedRoot = false;
    finalNodes = finalNodes.map((n) => {
      if (!injectedRoot && n.tag !== "script" && n.tag !== "style") {
        injectedRoot = true;
        return {
          ...n,
          style: prependMissingLocalDecls(n.style || "", rootDeclarations),
        };
      }
      return n;
    });
  }

  return {
    nodes: finalNodes,
    changes,
  };
}

function prependMissingLocalDecls(
  existingStyle: string,
  decls: Map<string, string>,
): string {
  const parts: string[] = [];
  for (const [varName, val] of decls.entries()) {
    const escaped = varName.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    const alreadyDeclared = new RegExp(`(?:^|[;{\\s])${escaped}\\s*:`).test(
      existingStyle,
    );
    if (!alreadyDeclared) {
      parts.push(`${varName}: ${val};`);
    }
  }
  if (parts.length === 0) return existingStyle;
  const prefix = parts.join(" ");
  return existingStyle.trim() ? `${prefix} ${existingStyle.trim()}` : prefix;
}
