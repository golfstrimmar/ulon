import {
  DEFAULT_THEME_MAPPING,
  normalizeThemeMapping,
  type ThemeMapping,
  type ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";

export type CanvasTokens = Record<string, string>;

export type CanvasTextClass =
  "display" | "h1" | "h2" | "h3" | "body" | "sm" | "mono";

export type CanvasTokenVar = `--site-${string}`;

export interface ThemeCssTokens {
  themeClass: string;
  rootVarsDecl: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  overlay: string;
  title: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  secondary: string;
  secondaryHover: string;
  accent: string;
  accentHover: string;
  accentSubtle: string;
  success: string;
  warning: string;
  error: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  sizeDisplay: string;
  sizeH1: string;
  sizeH2: string;
  sizeH3: string;
  sizeBody: string;
  sizeSm: string;
  lhHeading: string;
  lhBody: string;
  radius: string;
  radiusBtn: string;
  borderWidth: string;
  shadow: string;
  backdropCss: string;
  [key: string]: string;
}

export interface ThemeConfig {
  id?: string;
  name?: string;
  tokens?: Record<string, string | undefined>;
  colors?: Record<string, string | undefined>;
  typography?: Record<string, string | undefined>;
  shape?: Record<string, string | undefined>;
  fonts?: Record<string, string | undefined>;
  radius?: Record<string, string | undefined>;
  css?: ThemeCssTokens;
  [key: string]: unknown;
}

export const CANDIDATE_MODELS: readonly string[] = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

function toKebabCase(input: string): string {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[_\s]+/g, "-")
    .toLowerCase();
}

export function getThemeClassName(themeId?: string): string {
  const safeId = (themeId || DEFAULT_THEME_MAPPING.id)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `theme-${safeId || DEFAULT_THEME_MAPPING.id}`;
}

export function buildInlineThemeVarsDecl(
  mapping: ThemeMapping,
  canvasTokens?: CanvasTokens,
): string {
  const c = mapping.colors;
  const tp = mapping.typography;
  const s = mapping.shape;

  const vars: string[] = [
    `--site-bg: ${c.bg};`,
    `--site-surface: ${c.surface};`,
    `--site-surface-alt: ${c.surfaceAlt};`,
    `--site-overlay: ${c.overlay};`,
    `--site-text: ${c.text};`,
    `--site-text-muted: ${c.textMuted};`,
    `--site-border: ${c.border};`,
    `--site-primary: ${c.primary};`,
    `--site-primary-hover: ${c.primaryHover};`,
    `--site-on-primary: ${c.onPrimary};`,
    `--site-secondary: ${c.secondary};`,
    `--site-secondary-hover: ${c.secondaryHover};`,
    `--site-accent: ${c.accent};`,
    `--site-accent-hover: ${c.accentHover};`,
    `--site-success: ${c.success};`,
    `--site-warning: ${c.warning};`,
    `--site-error: ${c.error};`,
    `--site-font-display: ${tp.fontDisplay};`,
    `--site-font-body: ${tp.fontBody};`,
    `--site-font-mono: ${tp.fontMono};`,
    `--site-size-display: ${tp.sizeDisplay};`,
    `--site-size-h1: ${tp.sizeH1};`,
    `--site-size-h2: ${tp.sizeH2};`,
    `--site-size-h3: ${tp.sizeH3};`,
    `--site-size-body: ${tp.sizeBody};`,
    `--site-size-sm: ${tp.sizeSm};`,
    `--site-line-height-heading: ${tp.lineHeightHeading};`,
    `--site-line-height-body: ${tp.lineHeightBody};`,
    `--site-radius: ${s.radius};`,
    `--site-radius-btn: ${s.radiusBtn};`,
    `--site-border-width: ${s.borderWidth};`,
    `--site-shadow: ${s.shadow};`,
  ];

  if (canvasTokens) {
    for (const [k, v] of Object.entries(canvasTokens)) {
      if (k.startsWith("--") && typeof v === "string" && v.trim()) {
        vars.push(`${k}: ${v.trim()};`);
      }
    }
  }

  return `${vars.join(" ")} `;
}

function buildThemeCssTokens(
  mapping: ThemeMapping,
  options?: {
    canvasTokens?: CanvasTokens;
    isolatePalette?: boolean;
  },
): ThemeCssTokens {
  const c = mapping.colors;
  const tp = mapping.typography;
  const s = mapping.shape;
  const ct = options?.canvasTokens || {};

  const pickVar = (cssVar: string, fallback: string): string => {
    const tokenOverride = ct[cssVar];
    const resolvedFallback =
      typeof tokenOverride === "string" && tokenOverride.trim()
        ? tokenOverride.trim()
        : fallback;
    return `var(${cssVar}, ${resolvedFallback})`;
  };

  const isGlass =
    mapping.id === "glass-aurora" ||
    /rgba\([^)]*,\s*0\.[0-8]/i.test(c.surface || "");

  const primaryExpr = pickVar("--site-primary", c.primary);
  const rootVarsDecl = options?.isolatePalette
    ? buildInlineThemeVarsDecl(mapping, options.canvasTokens)
    : "";

  const baseCss: ThemeCssTokens = {
    themeClass: getThemeClassName(mapping.id),
    rootVarsDecl,
    bg: pickVar("--site-bg", c.bg),
    surface: pickVar("--site-surface", c.surface),
    surfaceAlt: pickVar("--site-surface-alt", c.surfaceAlt),
    overlay: pickVar("--site-overlay", c.overlay),
    title: pickVar("--site-text", c.text),
    text: pickVar("--site-text-muted", c.textMuted),
    textMuted: pickVar("--site-text-muted", c.textMuted),
    border: pickVar("--site-border", c.border),
    primary: primaryExpr,
    primaryHover: pickVar("--site-primary-hover", c.primaryHover),
    onPrimary: pickVar("--site-on-primary", c.onPrimary),
    secondary: pickVar("--site-secondary", c.secondary),
    secondaryHover: pickVar("--site-secondary-hover", c.secondaryHover),
    accent: pickVar("--site-accent", c.accent),
    accentHover: pickVar("--site-accent-hover", c.accentHover),
    accentSubtle: `color-mix(in srgb, ${primaryExpr} 14%, transparent)`,
    success: pickVar("--site-success", c.success),
    warning: pickVar("--site-warning", c.warning),
    error: pickVar("--site-error", c.error),
    fontDisplay: pickVar("--site-font-display", tp.fontDisplay),
    fontBody: pickVar("--site-font-body", tp.fontBody),
    fontMono: pickVar("--site-font-mono", tp.fontMono),
    sizeDisplay: pickVar("--site-size-display", tp.sizeDisplay),
    sizeH1: pickVar("--site-size-h1", tp.sizeH1),
    sizeH2: pickVar("--site-size-h2", tp.sizeH2),
    sizeH3: pickVar("--site-size-h3", tp.sizeH3),
    sizeBody: pickVar("--site-size-body", tp.sizeBody),
    sizeSm: pickVar("--site-size-sm", tp.sizeSm),
    lhHeading: pickVar("--site-line-height-heading", tp.lineHeightHeading),
    lhBody: pickVar("--site-line-height-body", tp.lineHeightBody),
    radius: pickVar("--site-radius", s.radius),
    radiusBtn: pickVar("--site-radius-btn", s.radiusBtn),
    borderWidth: pickVar("--site-border-width", s.borderWidth),
    shadow: pickVar("--site-shadow", s.shadow),
    backdropCss: isGlass
      ? "backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); "
      : "",
  };

  return new Proxy<ThemeCssTokens>(baseCss, {
    get(target, prop) {
      if (typeof prop !== "string") return Reflect.get(target, prop);
      if (prop in target) return target[prop];
      return `var(--site-${toKebabCase(prop)}, currentColor)`;
    },
  });
}

export function resolveThemeProxy(params?: {
  themeMapping?: ThemeMapping | ThemeMappingPresetInput | null;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
}): ThemeConfig & CanvasTokens {
  const mapping = normalizeThemeMapping(params?.themeMapping);
  const cssTokens = buildThemeCssTokens(mapping, {
    canvasTokens: params?.canvasTokens,
    isolatePalette: params?.isolatePalette,
  });

  const base: ThemeConfig & CanvasTokens = {
    id: mapping.id,
    name: mapping.name,
    colors: { ...mapping.colors },
    typography: { ...mapping.typography },
    shape: { ...mapping.shape },
    css: cssTokens,
  };

  const tokenFlatMap: Record<string, string> = {
    "--site-bg": cssTokens.bg,
    "--site-surface": cssTokens.surface,
    "--site-surface-alt": cssTokens.surfaceAlt,
    "--site-overlay": cssTokens.overlay,
    "--site-text": cssTokens.title,
    "--site-text-muted": cssTokens.text,
    "--site-border": cssTokens.border,
    "--site-primary": cssTokens.primary,
    "--site-primary-hover": cssTokens.primaryHover,
    "--site-on-primary": cssTokens.onPrimary,
    "--site-secondary": cssTokens.secondary,
    "--site-secondary-hover": cssTokens.secondaryHover,
    "--site-accent": cssTokens.accent,
    "--site-accent-hover": cssTokens.accentHover,
    "--site-success": cssTokens.success,
    "--site-warning": cssTokens.warning,
    "--site-error": cssTokens.error,
    "--site-font-display": cssTokens.fontDisplay,
    "--site-font-body": cssTokens.fontBody,
    "--site-font-mono": cssTokens.fontMono,
    "--site-size-display": cssTokens.sizeDisplay,
    "--site-size-h1": cssTokens.sizeH1,
    "--site-size-h2": cssTokens.sizeH2,
    "--site-size-h3": cssTokens.sizeH3,
    "--site-size-body": cssTokens.sizeBody,
    "--site-size-sm": cssTokens.sizeSm,
    "--site-line-height-heading": cssTokens.lhHeading,
    "--site-line-height-body": cssTokens.lhBody,
    "--site-radius": cssTokens.radius,
    "--site-radius-btn": cssTokens.radiusBtn,
    "--site-border-width": cssTokens.borderWidth,
    "--site-shadow": cssTokens.shadow,
  };

  return new Proxy(base, {
    get(target, prop) {
      if (prop === "css") return cssTokens;
      if (typeof prop !== "string") return Reflect.get(target, prop);
      if (prop === "then" || prop === "toJSON" || prop === "$$typeof") {
        return undefined;
      }
      if (prop in target) return target[prop];
      if (prop in tokenFlatMap) return tokenFlatMap[prop];
      if (prop in cssTokens) return cssTokens[prop];
      if (prop.startsWith("--site-")) {
        return `var(${prop}, ${cssTokens.primary})`;
      }
      return `var(--site-${toKebabCase(prop)}, currentColor)`;
    },
    has(target, prop) {
      if (prop === "css") return true;
      if (typeof prop !== "string") return Reflect.has(target, prop);
      return (
        prop in target ||
        prop in tokenFlatMap ||
        prop in cssTokens ||
        prop.startsWith("--site-")
      );
    },
  });
}

export function getDefaultSiteThemeProxy(
  overrides?: Record<string, string | undefined> | null,
): ThemeConfig & CanvasTokens {
  const cleanOverrides: CanvasTokens = {};
  if (overrides && typeof overrides === "object") {
    for (const [k, v] of Object.entries(overrides)) {
      if (typeof v === "string" && v.trim()) {
        cleanOverrides[k] = v.trim();
      }
    }
  }
  return resolveThemeProxy({
    themeMapping: DEFAULT_THEME_MAPPING,
    canvasTokens: cleanOverrides,
  });
}

export function buildDualLayerThemeProxy(
  primary?: ThemeConfig | ThemeMapping | CanvasTokens | null,
  fallback?: ThemeConfig | ThemeMapping | CanvasTokens | string | null,
): ThemeConfig & CanvasTokens {
  const fallbackObj =
    fallback && typeof fallback === "object"
      ? (fallback as ThemeConfig)
      : undefined;
  const primaryObj =
    primary && typeof primary === "object"
      ? (primary as ThemeConfig)
      : undefined;

  const mergedMapping = normalizeThemeMapping({
    id: primaryObj?.id || fallbackObj?.id || DEFAULT_THEME_MAPPING.id,
    name: primaryObj?.name || fallbackObj?.name || DEFAULT_THEME_MAPPING.name,
    colors: {
      ...(fallbackObj?.colors || {}),
      ...(primaryObj?.colors || {}),
    } as Partial<ThemeMapping["colors"]>,
    typography: {
      ...(fallbackObj?.typography || {}),
      ...(primaryObj?.typography || {}),
    } as Partial<ThemeMapping["typography"]>,
    shape: {
      ...(fallbackObj?.shape || {}),
      ...(primaryObj?.shape || {}),
    } as Partial<ThemeMapping["shape"]>,
  });

  const canvasTokens: CanvasTokens = {};
  for (const src of [fallbackObj, primaryObj]) {
    if (!src) continue;
    for (const [k, v] of Object.entries(src)) {
      if (k.startsWith("--") && typeof v === "string" && v.trim()) {
        canvasTokens[k] = v.trim();
      }
    }
  }

  return resolveThemeProxy({
    themeMapping: mergedMapping,
    canvasTokens,
  });
}

const CYRILLIC_RE = /[\u0400-\u04FF]/;

export function containsCyrillic(value: unknown): boolean {
  if (typeof value === "string") {
    return CYRILLIC_RE.test(value);
  }
  if (Array.isArray(value)) {
    return value.some((item) => containsCyrillic(item));
  }
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some((v) =>
      containsCyrillic(v),
    );
  }
  return false;
}

export function makeShortUid(length = 6): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function extractEnglishTopic(
  prompt: string,
  maxLengthOrFallback: number | string = 80,
  fallbackArg = "Modern Digital Product",
): string {
  const maxLen =
    typeof maxLengthOrFallback === "number" ? maxLengthOrFallback : 80;
  const fallback =
    typeof maxLengthOrFallback === "string" ? maxLengthOrFallback : fallbackArg;

  const cleaned = prompt
    .replace(/[\u0400-\u04FF]+/g, " ")
    .replace(/[^\x20-\x7E]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return fallback;

  const words = cleaned
    .split(" ")
    .map((word) => word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9&-]+$/g, ""))
    .filter((word) => word.length >= 2 && /[A-Za-z]/.test(word))
    .slice(0, 8);

  if (words.length === 0) return fallback;

  const joined = words.join(" ");
  return joined.length > maxLen ? `${joined.slice(0, maxLen).trim()}` : joined;
}

export function extractEnglishBrandName(
  prompt: string,
  fallback = "Brand Studio",
): string {
  const quoted = prompt.match(/["'«»]([A-Za-z][A-Za-z0-9\s&-]{1,28})["'«»]/);
  if (quoted?.[1]) return quoted[1].trim();

  const brandHint = prompt.match(
    /(?:brand|company|product|named|called|бренд|компания|продукт|название)\s*[:—-]?\s*([A-Za-z][A-Za-z0-9&-]{1,24})/i,
  );
  if (brandHint?.[1]) return brandHint[1].trim();

  const latinToken = prompt.match(/\b[A-Z][A-Za-z0-9]{2,20}\b/);
  if (latinToken?.[0]) return latinToken[0];

  const anyWord = prompt.match(/\b[A-Za-z][A-Za-z0-9-]{2,18}\b/);
  if (anyWord?.[0]) {
    const word = anyWord[0];
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  return fallback;
}

const SKIP_SCOPE_TAGS = new Set([
  "script",
  "style",
  "meta",
  "link",
  "br",
  "hr",
]);

const GENERIC_WRAPPER_CLASSES = new Set([
  "container",
  "card",
  "btn",
  "is",
  "svg-wrapper",
]);

const JS_SELECTOR_HOOK_CLASSES = new Set([
  "carousel-section",
  "carouselSwiper",
  "carousel__btn--prev",
  "carousel__btn--next",
  "swiper-custom",
  "custom-swiper",
  "custom-swiper__prev",
  "custom-swiper__next",
  "swiper-center-scale",
  "center-scale-slider__swiper",
  "center-scale-slider__prev",
  "center-scale-slider__next",
  "double-slider-section",
  "double-slider__top",
  "double-slider__thumbs",
  "bunner-slider",
  "bunner-slider__swiper",
  "fade-slider-section",
  "fade-slider__swiper",
  "slider-last-flexible",
  "flexible-slider__swiper",
  "flexible-slider__prev",
  "flexible-slider__next",
  "gallery--slider",
  "gs-filter-btn",
  "gs-source",
  "gs-item",
  "ms-swiper-container",
  "ms-prev",
  "ms-next",
  "gallery-section",
  "gal-filter-btn",
  "gal-item",
  "gallery--popup",
  "gp-filter-btn",
  "gp-item",
  "gp-modal",
  "gp-modal-backdrop",
  "gp-modal-close",
  "gallery--slider-popup",
  "gsp-filter-btn",
  "gsp-item",
  "gsp-modal",
  "gsp-swiper-container",
  "gsp-prev",
  "gsp-next",
  "tabs",
  "tabs__nav",
  "tabs__btn",
  "tabs__content",
  "tabs__pane",
  "tabsG",
  "tabsG__nav",
  "tabsG__btn",
  "tabsG__content",
  "tabsG__pane",
  "tab-uno",
  "tab-uno__btn",
  "tab-uno__pane",
  "video-gallery",
  "accordion",
  "accordion-header",
  "accordion-content",
]);

function normalizeStyleForCompare(style: string): string {
  return style.replace(/\s+/g, " ").trim();
}

function normalizeClassListWithoutHashes(
  classStr: string,
  nodeStyle: string,
  styleRegistry: Map<string, string>,
  resolvedPrimaryClass?: string,
): { value: string; primaryClass?: string } {
  const classes = classStr
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (classes.length === 0) {
    return { value: "", primaryClass: resolvedPrimaryClass };
  }

  // Если на ноде стоит общий `container` перед секционным `ai-*__container`, поднимаем секционный вперёд,
  // чтобы layout-стили секции экстрактились в него, а не затирали глобальный `.container`.
  let ordered = [...classes];
  if (ordered[0] === "container" && ordered.length > 1) {
    const sectionContainerIdx = ordered.findIndex(
      (c, idx) => idx > 0 && c.endsWith("__container"),
    );
    if (sectionContainerIdx !== -1) {
      const [secContainer] = ordered.splice(sectionContainerIdx, 1);
      ordered = [secContainer, ...ordered];
    }
  }

  const primaryIdx = ordered.findIndex(
    (c) =>
      !c.includes(":") &&
      !c.startsWith("flex") &&
      !c.startsWith("grid") &&
      !c.startsWith("_") &&
      !c.startsWith("theme-"),
  );

  if (primaryIdx === -1) {
    return { value: ordered.join(" "), primaryClass: resolvedPrimaryClass };
  }

  const primary = ordered[primaryIdx];
  const normStyle = normalizeStyleForCompare(nodeStyle);

  if (!normStyle || GENERIC_WRAPPER_CLASSES.has(primary)) {
    return { value: ordered.join(" "), primaryClass: primary };
  }

  if (resolvedPrimaryClass) {
    if (resolvedPrimaryClass !== primary) {
      ordered[primaryIdx] = resolvedPrimaryClass;
    }
    return { value: ordered.join(" "), primaryClass: resolvedPrimaryClass };
  }

  const registeredStyle = styleRegistry.get(primary);
  if (registeredStyle === undefined) {
    styleRegistry.set(primary, normStyle);
    return { value: ordered.join(" "), primaryClass: primary };
  }

  if (registeredStyle === normStyle) {
    return { value: ordered.join(" "), primaryClass: primary };
  }

  // Реальный конфликт стилей на одном и том же первичном классе внутри одной генерации:
  // заменяем класс на уникальный `-2`, `-3`, не оставляя пустой дубль базового класса.
  let counter = 2;
  let uniquePrimary = `${primary}-${counter}`;
  while (counter < 100) {
    const existing = styleRegistry.get(uniquePrimary);
    if (existing === undefined || existing === normStyle) {
      styleRegistry.set(uniquePrimary, normStyle);
      ordered[primaryIdx] = uniquePrimary;
      if (JS_SELECTOR_HOOK_CLASSES.has(primary) && !ordered.includes(primary)) {
        ordered.push(primary);
      }
      return { value: ordered.join(" "), primaryClass: uniquePrimary };
    }
    counter += 1;
    uniquePrimary = `${primary}-${counter}`;
  }

  ordered[primaryIdx] = uniquePrimary;
  if (JS_SELECTOR_HOOK_CLASSES.has(primary) && !ordered.includes(primary)) {
    ordered.push(primary);
  }
  return { value: ordered.join(" "), primaryClass: uniquePrimary };
}

function cleanNodeClassesRecursive<T>(
  node: T,
  styleRegistry: Map<string, string>,
): T {
  if (!node || typeof node !== "object") return node;

  const rec = node as Record<string, unknown>;
  const tag = typeof rec.tag === "string" ? rec.tag.toLowerCase() : "";
  if (SKIP_SCOPE_TAGS.has(tag)) return node;

  const next: Record<string, unknown> = { ...rec };
  const nodeStyle = typeof rec.style === "string" ? rec.style.trim() : "";
  let chosenPrimary: string | undefined;

  if (typeof rec.class === "string") {
    const res = normalizeClassListWithoutHashes(
      rec.class,
      nodeStyle,
      styleRegistry,
      chosenPrimary,
    );
    next.class = res.value;
    chosenPrimary = res.primaryClass;
  } else if (typeof rec.className === "string") {
    const res = normalizeClassListWithoutHashes(
      rec.className,
      nodeStyle,
      styleRegistry,
      chosenPrimary,
    );
    next.className = res.value;
    chosenPrimary = res.primaryClass;
  }

  if (rec.attrs && typeof rec.attrs === "object" && !Array.isArray(rec.attrs)) {
    const attrs = { ...(rec.attrs as Record<string, unknown>) };
    if (typeof attrs.class === "string") {
      const res = normalizeClassListWithoutHashes(
        attrs.class,
        nodeStyle,
        styleRegistry,
        chosenPrimary,
      );
      attrs.class = res.value;
      chosenPrimary = res.primaryClass;
    } else if (typeof attrs.className === "string") {
      const res = normalizeClassListWithoutHashes(
        attrs.className,
        nodeStyle,
        styleRegistry,
        chosenPrimary,
      );
      attrs.className = res.value;
      chosenPrimary = res.primaryClass;
    }
    next.attrs = attrs;
  }

  if (
    rec.attributes &&
    typeof rec.attributes === "object" &&
    !Array.isArray(rec.attributes)
  ) {
    const attributes = { ...(rec.attributes as Record<string, unknown>) };
    if (typeof attributes.class === "string") {
      const res = normalizeClassListWithoutHashes(
        attributes.class,
        nodeStyle,
        styleRegistry,
        chosenPrimary,
      );
      attributes.class = res.value;
      chosenPrimary = res.primaryClass;
    }
    next.attributes = attributes;
  }

  if (Array.isArray(rec.children)) {
    next.children = rec.children.map((child) =>
      cleanNodeClassesRecursive(child, styleRegistry),
    );
  }

  return next as T;
}

/**
 * Сохраняет чистые семантические классы темы без случайных `--uid` хешей.
 * Одинаковые элементы используют один общий класс; уникальный суффикс `-2`
 * добавляется только если внутри секции у одного класса реально разные inline-стили.
 */
export function applySectionScopeModifiers<T>(
  nodes: T[],
  _uid: string = makeShortUid(),
): T[] {
  const styleRegistry = new Map<string, string>();
  return nodes.map((node) => cleanNodeClassesRecursive(node, styleRegistry));
}

const SLOT_CONTAINER_CSS =
  "container-type: inline-size; container-name: sb-slot; min-width: 0; width: 100%; box-sizing: border-box; " +
  "@container sb-slot (max-width: 560px) { " +
  "section, .container { padding-left: 12px !important; padding-right: 12px !important; max-width: 100% !important; min-width: 0 !important; } " +
  '[style*="grid-template-columns"] { grid-template-columns: minmax(0, 1fr) !important; } ' +
  "}";

export function getSlotContainerCss(): string {
  return SLOT_CONTAINER_CSS;
}

function convertMediaToContainerInStyle(style: string): string {
  if (!style.includes("@media")) return style;
  return style.replace(
    /@media\s+(?:screen\s+and\s+)?\(\s*(max-width|min-width)\s*:\s*([^)]+)\)/gi,
    "@container sb-slot ($1: $2)",
  );
}

function hasClassToken(classStr: unknown, token: string): boolean {
  if (typeof classStr !== "string" || !classStr) return false;
  return classStr.split(/\s+/).includes(token);
}

function unwrapSingleNodeContainer(node: unknown): unknown[] {
  if (!node || typeof node !== "object") return [node];
  const raw = node as Record<string, unknown>;
  const tag = typeof raw.tag === "string" ? raw.tag.toLowerCase() : "";

  if (tag === "script" || tag === "style") return [node];

  if (hasClassToken(raw.class, "container")) {
    if (Array.isArray(raw.children) && raw.children.length > 0) {
      return raw.children.flatMap(unwrapSingleNodeContainer);
    }
    return [node];
  }

  if (
    (tag === "section" || tag === "div" || tag === "aside" || tag === "main") &&
    Array.isArray(raw.children)
  ) {
    const hasContainerChild = raw.children.some(
      (ch) =>
        ch &&
        typeof ch === "object" &&
        hasClassToken((ch as Record<string, unknown>).class, "container"),
    );

    if (hasContainerChild) {
      const nextChildren = raw.children.flatMap((ch) => {
        if (
          ch &&
          typeof ch === "object" &&
          hasClassToken((ch as Record<string, unknown>).class, "container")
        ) {
          const inner = (ch as Record<string, unknown>).children;
          return Array.isArray(inner)
            ? inner.flatMap(unwrapSingleNodeContainer)
            : [];
        }
        return [ch];
      });

      const baseStyle = typeof raw.style === "string" ? raw.style : "";
      const slotReset =
        "width: 100%; max-width: 100%; min-width: 0; padding: 0; margin: 0; box-sizing: border-box;";

      return [
        {
          ...raw,
          tag: tag === "section" ? "div" : raw.tag,
          style: baseStyle ? `${baseStyle} ${slotReset}` : slotReset,
          children: nextChildren,
        },
      ];
    }
  }

  return [node];
}

export function unwrapSlotContainers<T>(nodes: T[]): T[] {
  const unwrapped = nodes.flatMap((n) => unwrapSingleNodeContainer(n)) as T[];
  return adaptNodesToSlotContainer(unwrapped);
}

export function adaptNodesToSlotContainer<T>(nodes: T[]): T[] {
  return nodes.map((node) => {
    if (!node || typeof node !== "object") return node;
    const raw = node as Record<string, unknown>;
    const next: Record<string, unknown> = { ...raw };

    if (typeof raw.style === "string" && raw.style.length > 0) {
      next.style = convertMediaToContainerInStyle(raw.style);
    }

    if (Array.isArray(raw.children)) {
      next.children = adaptNodesToSlotContainer(raw.children);
    }

    return next as T;
  });
}
