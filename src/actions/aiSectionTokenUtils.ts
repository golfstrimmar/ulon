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
  "gemini-2.5-pro",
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

const PRESERVED_CLASS_PREFIXES = [
  "_",
  "is-",
  "js-",
  "theme-",
  "active",
  "hidden",
  "open",
  "selected",
];

function pickScopeBaseClass(
  classes: string[],
  tag: string,
  uid: string,
): string {
  const ownSuffix = `--${uid}`;
  for (const cls of classes) {
    if (!cls) continue;
    const isModifierOrHook = PRESERVED_CLASS_PREFIXES.some(
      (prefix) => cls === prefix || cls.startsWith(prefix),
    );
    if (!isModifierOrHook) {
      return cls.endsWith(ownSuffix) ? cls.slice(0, -ownSuffix.length) : cls;
    }
  }
  return tag || "el";
}

function resolveUniqueScopedClass(
  base: string,
  uid: string,
  nodeStyle: string,
  styleRegistry: Map<string, string>,
): string {
  const primaryCandidate = `${base}--${uid}`;
  if (!nodeStyle) return primaryCandidate;

  const existing = styleRegistry.get(primaryCandidate);
  if (existing === undefined || existing === nodeStyle) {
    styleRegistry.set(primaryCandidate, nodeStyle);
    return primaryCandidate;
  }

  let counter = 2;
  while (counter < 100) {
    const nextCandidate = `${base}-${counter}--${uid}`;
    const nextExisting = styleRegistry.get(nextCandidate);
    if (nextExisting === undefined || nextExisting === nodeStyle) {
      styleRegistry.set(nextCandidate, nodeStyle);
      return nextCandidate;
    }
    counter += 1;
  }

  return `${base}-${counter}--${uid}`;
}

function addScopeClassToString(
  classStr: string,
  tag: string,
  uid: string,
  nodeStyle: string,
  styleRegistry: Map<string, string>,
  chosenScopedClass?: string,
): { value: string; scopedClass: string } {
  const classes = classStr
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const suffix = `--${uid}`;
  const existingScoped = classes.find((c) => c.endsWith(suffix));
  if (existingScoped) {
    return { value: classes.join(" "), scopedClass: existingScoped };
  }

  const base = pickScopeBaseClass(classes, tag, uid);
  const scopedClass =
    chosenScopedClass ||
    resolveUniqueScopedClass(base, uid, nodeStyle, styleRegistry);
  return {
    value: [scopedClass, ...classes].join(" "),
    scopedClass,
  };
}

function scopeNodeRecursive<T>(
  node: T,
  uid: string,
  styleRegistry: Map<string, string>,
): T {
  if (!node || typeof node !== "object") return node;

  const rec = node as Record<string, unknown>;
  const tag = typeof rec.tag === "string" ? rec.tag.toLowerCase() : "";
  if (SKIP_SCOPE_TAGS.has(tag)) return node;

  const next: Record<string, unknown> = { ...rec };
  const nodeStyle = typeof rec.style === "string" ? rec.style.trim() : "";
  let chosenScopedClass: string | undefined;

  if (typeof rec.class === "string") {
    const res = addScopeClassToString(
      rec.class,
      tag,
      uid,
      nodeStyle,
      styleRegistry,
      chosenScopedClass,
    );
    next.class = res.value;
    chosenScopedClass = res.scopedClass;
  } else if (typeof rec.className === "string") {
    const res = addScopeClassToString(
      rec.className,
      tag,
      uid,
      nodeStyle,
      styleRegistry,
      chosenScopedClass,
    );
    next.className = res.value;
    chosenScopedClass = res.scopedClass;
  }

  if (rec.attrs && typeof rec.attrs === "object" && !Array.isArray(rec.attrs)) {
    const attrs = { ...(rec.attrs as Record<string, unknown>) };
    if (typeof attrs.class === "string") {
      const res = addScopeClassToString(
        attrs.class,
        tag,
        uid,
        nodeStyle,
        styleRegistry,
        chosenScopedClass,
      );
      attrs.class = res.value;
      chosenScopedClass = res.scopedClass;
    } else if (typeof attrs.className === "string") {
      const res = addScopeClassToString(
        attrs.className,
        tag,
        uid,
        nodeStyle,
        styleRegistry,
        chosenScopedClass,
      );
      attrs.className = res.value;
      chosenScopedClass = res.scopedClass;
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
      const res = addScopeClassToString(
        attributes.class,
        tag,
        uid,
        nodeStyle,
        styleRegistry,
        chosenScopedClass,
      );
      attributes.class = res.value;
      chosenScopedClass = res.scopedClass;
    }
    next.attributes = attributes;
  }

  if (Array.isArray(rec.children)) {
    next.children = rec.children.map((child) =>
      scopeNodeRecursive(child, uid, styleRegistry),
    );
  }

  return next as T;
}

export function applySectionScopeModifiers<T>(
  nodes: T[],
  uid: string = makeShortUid(),
): T[] {
  const styleRegistry = new Map<string, string>();
  return nodes.map((node) => scopeNodeRecursive(node, uid, styleRegistry));
}
