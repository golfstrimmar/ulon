/**
 * @file productionBuilder.ts
 * @description Собирает production-бандл: index.html + styles.css + scripts.js.
 * Всё происходит в браузере (IndexedDB → чистые файлы).
 */

import {
  getHtmlJson,
  getGlobalScss,
  getGlobalJs,
  getFontsSettings,
} from "@/store/htmlStorage";
import { getColorVariables } from "@/store/figmaColorStorage";
import { getActiveThemeMapping } from "@/store/themeMappingStorage";
import { themeMappingToCss } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  buildUlonMotionScript,
  ULON_MOTION_COMPONENT_NAME,
} from "@/actions/ai/motionPresets";
import { compileScssToCss } from "@/lib/scssCompiler";
import { purgeUnusedCss, type PurgeResult } from "@/lib/cssPurger";
import { deduplicateCss } from "@/lib/cssDeduper";
import {
  renderTree,
  extractFontFamilies,
  parseFontHeaderTag,
} from "@/app/plaza/components/PreviewArea/models/previewModel";
import type { HtmlNode } from "@/types/HtmlNode";

const DB_KEY = "plaza_tree";

/* ============================================================================
   ТИПЫ
   ============================================================================ */

export interface SeoMetadata {
  title: string;
  description: string;
  lang: string;
  locale: string;
  siteName?: string;
  image?: string;
  favicon?: string;
  themeColor?: string;
  robots?: string;
  canonicalUrl?: string;
  keywords?: string;
}

export interface BuildOptions {
  purge?: boolean;
  dedup?: boolean;
  seo?: Partial<SeoMetadata>;
}

export interface BundleAsset {
  name: string;
  path: string;
  blob: Blob;
  size: number;
  mimeType: string;
}

export interface ProductionBundle {
  html: string;
  css: string;
  js: string;
  /** Полный HTML для iframe-превью (css + js инлайн) */
  previewDoc: string;
  /** Контейнер SVG-спрайта для встраивания в HTML */
  spriteContainer: string;
  assets: BundleAsset[];
  stats: {
    htmlBytes: number;
    cssBytes: number;
    jsBytes: number;
    assetsBytes?: number;
    assetsCount?: number;
    htmlLines: number;
    cssLines: number;
    jsLines: number;
    cssRulesKept: number;
    cssRulesRemoved: number;
  };
}

/* ============================================================================
   ДЕДУПЛИКАЦИЯ ОДНОТИПНЫХ <dialog class="mod-popup"> МОДАЛОК
   ============================================================================ */

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildSharedActionModalScript(): string {
  return `/* @component: action-modal-shared */
(function () {
  if (window.__actionModalHydratorInit) return;
  window.__actionModalHydratorInit = true;
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.btn-open[data-target="action-modal-shared"]') : null;
    if (!btn) return;
    var modal = document.getElementById('action-modal-shared');
    if (!modal) return;
    var titleEl = modal.querySelector('.mod__title');
    var textEl = modal.querySelector('.mod__text');
    var submitBtn = modal.querySelector('.btn-primary');
    if (titleEl && btn.dataset.modalTitle) titleEl.textContent = btn.dataset.modalTitle;
    if (textEl && btn.dataset.modalText) textEl.textContent = btn.dataset.modalText;
    if (submitBtn && btn.dataset.modalSubmit) {
      var icon = submitBtn.querySelector('svg');
      submitBtn.textContent = btn.dataset.modalSubmit + ' ';
      if (icon) submitBtn.appendChild(icon);
    }
  }, true);
})();
/* @end: action-modal-shared */`;
}

function deduplicateActionModals(
  html: string,
  rawJs: string,
): { html: string; js: string } {
  if (!html || !html.includes("mod-popup")) {
    return { html, js: rawJs };
  }

  const dialogRe =
    /<dialog\b[^>]*\bclass=(["'])[^"']*\bmod-popup\b[^"']*\1[^>]*>[\s\S]*?<\/dialog>/gi;

  interface ParsedActionDialog {
    fullMatch: string;
    id: string;
    title: string;
    text: string;
    submitLabel: string;
  }

  const actionDialogs: ParsedActionDialog[] = [];
  let m: RegExpExecArray | null;

  while ((m = dialogRe.exec(html)) !== null) {
    const fullMatch = m[0];
    const idMatch = fullMatch.match(/\bid=(["'])(action-modal-[^"']+)\1/i);
    if (!idMatch?.[2]) continue;

    const titleMatch = fullMatch.match(
      /<h3\b[^>]*\bmod__title[^>]*>([\s\S]*?)<\/h3>/i,
    );
    const textMatch = fullMatch.match(
      /<p\b[^>]*\bmod__text[^>]*>([\s\S]*?)<\/p>/i,
    );
    const submitMatch = fullMatch.match(
      /<button\b[^>]*\bbtn-primary\b[^>]*>([\s\S]*?)<\/button>/i,
    );

    const cleanInner = (raw?: string) =>
      raw
        ? decodeHtmlEntities(
            raw
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim(),
          )
        : "";

    actionDialogs.push({
      fullMatch,
      id: idMatch[2],
      title: cleanInner(titleMatch?.[1]),
      text: cleanInner(textMatch?.[1]),
      submitLabel: cleanInner(submitMatch?.[1]),
    });
  }

  if (actionDialogs.length < 2) {
    return { html, js: rawJs };
  }

  const SHARED_ID = "action-modal-shared";
  const metaById = new Map(actionDialogs.map((d) => [d.id, d]));

  // 1. Удаляем все дублирующиеся <dialog id="action-modal-..."> из исходных мест
  let nextHtml = html;
  for (const dlg of actionDialogs) {
    nextHtml = nextHtml.replace(dlg.fullMatch, "");
  }

  // 2. Перенаправляем все кнопки .btn-open на один общий #action-modal-shared
  nextHtml = nextHtml.replace(
    /<button\b([^>]*\bdata-target=(["'])(action-modal-[^"']+)\2[^>]*)>/gi,
    (fullBtn, attrs: string, _q: string, targetId: string) => {
      const meta = metaById.get(targetId);
      let updatedAttrs = attrs.replace(
        /\bdata-target=(["'])action-modal-[^"']+\1/i,
        `data-target="${SHARED_ID}"`,
      );
      if (meta) {
        if (!/\bdata-modal-title=/i.test(updatedAttrs) && meta.title) {
          updatedAttrs += ` data-modal-title="${escapeHtmlAttr(meta.title)}"`;
        }
        if (!/\bdata-modal-text=/i.test(updatedAttrs) && meta.text) {
          updatedAttrs += ` data-modal-text="${escapeHtmlAttr(meta.text)}"`;
        }
        if (!/\bdata-modal-submit=/i.test(updatedAttrs) && meta.submitLabel) {
          updatedAttrs += ` data-modal-submit="${escapeHtmlAttr(meta.submitLabel)}"`;
        }
      }
      return `<button${updatedAttrs}>`;
    },
  );

  // 3. Оставляем один общий <dialog> в конце <body> внутри .modal-container
  const sharedDialog = actionDialogs[0].fullMatch.replace(
    /\bid=(["'])action-modal-[^"']+\1/i,
    `id="${SHARED_ID}"`,
  );
  nextHtml = `${nextHtml.trimEnd()}\n<div class="modal-container">\n  ${sharedDialog}\n</div>`;

  // 4. Добавляем capture-скрипт подстановки заголовка/текста/кнопки
  const hydratorScript = buildSharedActionModalScript();
  const nextJs = rawJs.includes("__actionModalHydratorInit")
    ? rawJs
    : rawJs.trim()
      ? `${hydratorScript}\n\n${rawJs}`
      : hydratorScript;

  return { html: nextHtml, js: nextJs };
}

/* ============================================================================
   TAILWIND ДЕТЕКТОР
   ============================================================================ */

const TAILWIND_EXACT_UTILITIES = new Set([
  "flex",
  "inline-flex",
  "grid",
  "inline-grid",
  "block",
  "inline-block",
  "inline",
  "hidden",
  "table",
  "relative",
  "absolute",
  "fixed",
  "sticky",
  "static",
  "truncate",
  "rounded",
  "border",
  "shadow",
  "italic",
  "underline",
  "line-through",
  "no-underline",
  "uppercase",
  "lowercase",
  "capitalize",
  "grow",
  "shrink",
  "sr-only",
  "not-sr-only",
  "mx-auto",
  "my-auto",
]);

const TAILWIND_UTILITY_PREFIXES = [
  "p-",
  "px-",
  "py-",
  "pt-",
  "pr-",
  "pb-",
  "pl-",
  "m-",
  "mx-",
  "my-",
  "mt-",
  "mr-",
  "mb-",
  "ml-",
  "w-",
  "h-",
  "min-w-",
  "max-w-",
  "min-h-",
  "max-h-",
  "size-",
  "flex-",
  "grid-cols-",
  "grid-rows-",
  "col-",
  "row-",
  "gap-",
  "space-x-",
  "space-y-",
  "items-",
  "justify-",
  "content-",
  "self-",
  "place-",
  "text-",
  "font-",
  "leading-",
  "tracking-",
  "bg-",
  "from-",
  "via-",
  "to-",
  "border-",
  "rounded-",
  "shadow-",
  "opacity-",
  "overflow-",
  "z-",
  "inset-",
  "top-",
  "right-",
  "bottom-",
  "left-",
  "transition",
  "duration-",
  "ease-",
  "scale-",
  "rotate-",
  "translate-",
  "cursor-",
  "select-",
  "object-",
  "aspect-",
  "ring-",
  "outline-",
  "backdrop-",
  "blur-",
];

function extractDefinedCssClasses(compiledCss: string): Set<string> {
  const defined = new Set<string>();
  if (!compiledCss) return defined;

  const withoutUrlsAndStrings = compiledCss
    .replace(/url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)/gi, "")
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");

  const re = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(withoutUrlsAndStrings)) !== null) {
    defined.add(m[1]);
  }
  return defined;
}

function isLikelyTailwindClass(cls: string): boolean {
  if (!cls) return false;
  if (
    /^(?:sm|md|lg|xl|2xl|hover|focus|focus-within|focus-visible|active|disabled|group-hover|peer-checked|dark|before|after):/.test(
      cls,
    ) ||
    /\[[^\]]+\]/.test(cls)
  ) {
    return true;
  }
  if (TAILWIND_EXACT_UTILITIES.has(cls)) return true;
  return TAILWIND_UTILITY_PREFIXES.some((prefix) => cls.startsWith(prefix));
}

function detectTailwindUsage(
  html: string,
  compiledCss: string,
  rawJs = "",
): boolean {
  const definedCssClasses = extractDefinedCssClasses(compiledCss);
  const classTokens = new Set<string>();

  const attrRe = /\bclass=(["'])([^"']*)\1/gi;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(html)) !== null) {
    for (const token of m[2].split(/\s+/)) {
      if (token) classTokens.add(token.trim());
    }
  }

  if (rawJs) {
    const jsClassRe = /classList\.(?:add|toggle|replace)\s*\(([^)]+)\)/g;
    while ((m = jsClassRe.exec(rawJs)) !== null) {
      const quoted = /(['"])([^'"]+)\1/g;
      let qm: RegExpExecArray | null;
      while ((qm = quoted.exec(m[1])) !== null) {
        for (const token of qm[2].split(/\s+/)) {
          if (token) classTokens.add(token.trim());
        }
      }
    }
  }

  for (const cls of classTokens) {
    if (definedCssClasses.has(cls)) continue;
    if (
      cls.includes("__") ||
      cls.startsWith("swiper") ||
      cls.startsWith("plyr") ||
      cls.startsWith("js-") ||
      cls.startsWith("_")
    ) {
      continue;
    }
    if (isLikelyTailwindClass(cls)) {
      return true;
    }
  }

  return false;
}

/* ============================================================================
   ОЧИСТКА RESET И ТОКЕНОВ (:root)
   ============================================================================ */

async function fetchTextSafe(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  }
}

/**
 * Удаляет невалидные // SCSS-комментарии, убирает мешающие !important на <a>
 * и сжимает лишние пустые строки в null.css.
 */
function sanitizeResetCss(rawResetCss: string): string {
  if (!rawResetCss || !rawResetCss.trim()) return "";

  return rawResetCss
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(
      /text-decoration\s*:\s*none\s*!important\s*;/gi,
      "text-decoration: none;",
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Вырезает из всех :root-блоков CSS-переменные, на которые нигде нет ссылок var(--...),
 * с учётом транзитивных зависимостей (--site-* -> --font-* / --cyan-*).
 * Исключение: защищённые переменные из figmaColorStorage (protectedVars).
 */
function pruneUnusedRootVariables(
  css: string,
  bodyHtml: string,
  rawJs = "",
  protectedVars: Set<string> = new Set(),
): string {
  if (!css || !css.includes(":root")) return css;

  const rootVarMap = new Map<string, string>();
  const rootBlockRe = /:root\s*\{([\s\S]*?)\}/gi;
  const declRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);/g;

  let m: RegExpExecArray | null;
  while ((m = rootBlockRe.exec(css)) !== null) {
    const body = m[1];
    let dm: RegExpExecArray | null;
    declRe.lastIndex = 0;
    while ((dm = declRe.exec(body)) !== null) {
      rootVarMap.set(dm[1].trim(), dm[2].trim());
    }
  }

  if (rootVarMap.size === 0) return css;

  const usedVars = new Set<string>(protectedVars);
  const queue: string[] = Array.from(protectedVars);
  const addUsed = (varName: string) => {
    if (!usedVars.has(varName)) {
      usedVars.add(varName);
      queue.push(varName);
    }
  };

  const nonRootCss = css.replace(/:root\s*\{[\s\S]*?\}/gi, "");
  const varRefRe = /var\(\s*(--[a-zA-Z0-9_-]+)/g;
  for (const source of [nonRootCss, bodyHtml]) {
    varRefRe.lastIndex = 0;
    while ((m = varRefRe.exec(source)) !== null) {
      addUsed(m[1]);
    }
  }

  if (rawJs) {
    const jsVarRe = /['"`](--[a-zA-Z0-9_-]+)['"`]/g;
    while ((m = jsVarRe.exec(rawJs)) !== null) {
      addUsed(m[1]);
    }
  }

  while (queue.length > 0) {
    const cur = queue.pop()!;
    const val = rootVarMap.get(cur);
    if (!val) continue;
    varRefRe.lastIndex = 0;
    while ((m = varRefRe.exec(val)) !== null) {
      addUsed(m[1]);
    }
  }

  const cleaned = css.replace(
    /(?:\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/\s*)?:root\s*\{([\s\S]*?)\}/gi,
    (fullMatch, body: string) => {
      const keptLines: string[] = [];
      for (const rawLine of body.split("\n")) {
        const line = rawLine.trim();
        if (!line || line.startsWith("/*")) continue;
        const dm = /^(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);?/.exec(line);
        if (!dm) continue;
        if (usedVars.has(dm[1].trim())) {
          keptLines.push(`  ${dm[1].trim()}: ${dm[2].trim()};`);
        }
      }

      if (keptLines.length === 0) return "";

      const commentMatch = /^(\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/\s*):root/i.exec(
        fullMatch,
      );
      const headerComment = commentMatch ? commentMatch[1] : "";
      return `${headerComment}:root {\n${keptLines.join("\n")}\n}`;
    },
  );

  return cleaned.replace(/\n{3,}/g, "\n\n").trim();
}

/* ============================================================================
   ОПТИМИЗАЦИЯ ШРИФТОВ (SELF-HOSTING GOOGLE FONTS + @font-face ДЛЯ DSGVO)
   ============================================================================ */

const GENERIC_FONT_FAMILIES = new Set([
  "sans-serif",
  "serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
  "emoji",
  "math",
  "fangsong",
  "inherit",
  "initial",
  "unset",
]);

function splitTopLevelCssList(raw: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let quote: string | null = null;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      if (ch === "\\" && i + 1 < raw.length) {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === "(") {
      depth += 1;
    } else if (ch === ")") {
      depth = Math.max(0, depth - 1);
    } else if (ch === "," && depth === 0) {
      const part = raw.slice(start, i).trim();
      if (part) parts.push(part);
      start = i + 1;
    }
  }

  const tail = raw.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function resolveCssVarRefs(
  expr: string,
  definedVars: Map<string, string>,
  depth = 0,
): string {
  if (depth > 4 || !expr.includes("var(")) return expr;

  return expr.replace(
    /var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/g,
    (full, varName: string, fallback?: string) => {
      const resolved = definedVars.get(varName);
      if (resolved) {
        return resolveCssVarRefs(resolved, definedVars, depth + 1);
      }
      if (fallback) {
        return resolveCssVarRefs(fallback, definedVars, depth + 1);
      }
      return full;
    },
  );
}

function collectFontNamesFromExpr(
  rawExpr: string,
  definedVars: Map<string, string>,
  out: Set<string>,
) {
  const resolved = resolveCssVarRefs(rawExpr, definedVars);
  for (const token of splitTopLevelCssList(resolved)) {
    const unquoted = token
      .replace(/\s*!important\s*$/i, "")
      .trim()
      .replace(/^['"]|['"]$/g, "")
      .trim();

    if (!unquoted || unquoted.startsWith("var(")) continue;
    const lower = unquoted.toLowerCase();
    if (!GENERIC_FONT_FAMILIES.has(lower)) {
      out.add(lower);
    }
  }
}

function extractUsedFontFamilies(css: string, html: string): Set<string> {
  const used = new Set<string>();
  const definedVars = new Map<string, string>();

  const varDefRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);/g;
  let m: RegExpExecArray | null;
  while ((m = varDefRe.exec(css)) !== null) {
    definedVars.set(m[1].trim(), m[2].trim());
  }

  const cssWithoutFontFace = css.replace(/@font-face\s*\{[^}]*\}/gi, "");
  const fontPropRe = /(?:^|[;{\s])font-family\s*:\s*([^;{}]+)/gi;
  while ((m = fontPropRe.exec(cssWithoutFontFace)) !== null) {
    collectFontNamesFromExpr(m[1], definedVars, used);
  }

  const inlineStyleRe = /\bstyle=(["'])([^"']*)\1/gi;
  while ((m = inlineStyleRe.exec(html)) !== null) {
    const styleBody = m[2];
    let fm: RegExpExecArray | null;
    const innerRe = /font-family\s*:\s*([^;]+)/gi;
    while ((fm = innerRe.exec(styleBody)) !== null) {
      collectFontNamesFromExpr(fm[1], definedVars, used);
    }
  }

  return used;
}

function optimizeFontEntries(
  fontEntries: string[],
  usedFamilies: Set<string>,
): string[] {
  if (!fontEntries.length) return [];

  const googleFamilySpecs = new Map<string, string>();
  const otherTags: string[] = [];
  const seenOther = new Set<string>();

  const processGoogleFontsUrl = (rawUrl: string) => {
    const decodedUrl = rawUrl.replace(/&amp;/g, "&").trim();
    const familyRe = /[?&]family=([^&#]+)/g;
    let fm: RegExpExecArray | null;
    while ((fm = familyRe.exec(decodedUrl)) !== null) {
      const spec = fm[1].trim();
      if (!spec) continue;
      const rawName = spec.split(":")[0];
      const familyName = decodeURIComponent(rawName.replace(/\+/g, " "))
        .trim()
        .toLowerCase();

      if (!usedFamilies.has(familyName)) continue;

      const existingSpec = googleFamilySpecs.get(familyName);
      if (!existingSpec || spec.length > existingSpec.length) {
        googleFamilySpecs.set(familyName, spec);
      }
    }
  };

  for (const rawEntry of fontEntries) {
    const parsed = parseFontHeaderTag(rawEntry);
    if (!parsed) continue;

    const tagChunks = parsed.match(
      /<(?:link|style)\b[\s\S]*?(?:<\/style>|\/?>)/gi,
    ) || [parsed];

    for (const chunk of tagChunks) {
      const trimmed = chunk.trim();
      if (!trimmed) continue;

      if (
        /<link\b/i.test(trimmed) &&
        /\brel=(["'])preconnect\1/i.test(trimmed) &&
        /fonts\.g(?:oogleapis|static)\.com/i.test(trimmed)
      ) {
        continue;
      }

      if (/fonts\.googleapis\.com\/css/i.test(trimmed)) {
        const hrefMatch = trimmed.match(/\bhref=(["'])([^"']+)\1/i);
        const targetUrl = hrefMatch ? hrefMatch[2] : trimmed;
        processGoogleFontsUrl(targetUrl);
        continue;
      }

      if (/^<style\b/i.test(trimmed) && /@font-face\b/i.test(trimmed)) {
        const famMatch = /font-family\s*:\s*(['"]?)([^;'"]+)\1/i.exec(trimmed);
        if (famMatch?.[2]) {
          const famLower = famMatch[2].trim().toLowerCase();
          if (!usedFamilies.has(famLower)) continue;
        }
      }

      const norm = trimmed.replace(/\s+/g, " ");
      if (!seenOther.has(norm)) {
        seenOther.add(norm);
        otherTags.push(trimmed);
      }
    }
  }

  const result: string[] = [];

  if (googleFamilySpecs.size > 0) {
    const familiesQuery = Array.from(googleFamilySpecs.values())
      .map((spec) => `family=${spec}`)
      .join("&");
    result.push(
      `<link rel="preconnect" href="https://fonts.googleapis.com" />`,
      `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`,
      `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${familiesQuery}&display=swap" />`,
    );
  }

  result.push(...otherTags);
  return result;
}

function getFontExtensionFromUrlOrMime(url: string, mimeType: string): string {
  const clean = url.split(/[?#]/)[0].toLowerCase();
  if (clean.endsWith(".woff2") || mimeType.includes("woff2")) return "woff2";
  if (clean.endsWith(".woff") || mimeType.includes("woff")) return "woff";
  if (clean.endsWith(".ttf") || mimeType.includes("ttf") || mimeType.includes("truetype"))
    return "ttf";
  if (clean.endsWith(".otf") || mimeType.includes("otf") || mimeType.includes("opentype"))
    return "otf";
  return "woff2";
}

function buildFontSlug(rawUrl: string): string {
  const clean = rawUrl.split(/[?#]/)[0];
  const gMatch = clean.match(/\/s\/([^/]+)\//i);
  if (gMatch?.[1]) {
    return gMatch[1].toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  }
  const filePart = (clean.split("/").pop() || "font").replace(/\.[^.]+$/, "");
  const decoded = decodeURIComponent(filePart)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return decoded || "font";
}

/**
 * Скачивает внешние шрифты (Google Fonts) и локальные /fonts/* в assets/fonts/,
 * встраивает @font-face в styles.css и удаляет внешние <link> к Google (для соблюдения DSGVO/GDPR).
 */
async function selfHostFontTags(fontTags: string[]): Promise<{
  productionFontTags: string[];
  inlineFontCss: string;
  fontAssets: BundleAsset[];
}> {
  if (!fontTags.length) {
    return { productionFontTags: [], inlineFontCss: "", fontAssets: [] };
  }

  const fontAssets: BundleAsset[] = [];
  const downloadedMap = new Map<string, string>();
  const usedFilenames = new Set<string>();
  const cssBlocks: string[] = [];
  const keptTags: string[] = [];

  const downloadFontFile = async (fontUrl: string): Promise<string | null> => {
    if (downloadedMap.has(fontUrl)) {
      return downloadedMap.get(fontUrl)!;
    }

    try {
      const res = await fetch(fontUrl);
      if (!res.ok) return null;
      const blob = await res.blob();
      if (blob.size === 0 || blob.type.includes("text/html")) return null;

      const ext = getFontExtensionFromUrlOrMime(fontUrl, blob.type || "");
      const baseSlug = buildFontSlug(fontUrl);
      let filename = `${baseSlug}.${ext}`;
      let counter = 1;
      while (usedFilenames.has(filename)) {
        filename = `${baseSlug}-${counter++}.${ext}`;
      }
      usedFilenames.add(filename);

      const assetPath = `assets/fonts/${filename}`;
      fontAssets.push({
        name: filename,
        path: assetPath,
        blob,
        size: blob.size,
        mimeType: blob.type || `font/${ext}`,
      });
      downloadedMap.set(fontUrl, assetPath);
      return assetPath;
    } catch {
      return null;
    }
  };

  const localizeCssFontUrls = async (
    rawCss: string,
  ): Promise<{ css: string; fullyLocalized: boolean }> => {
    const urlRe = /url\(\s*(["']?)([^)"']+)\1\s*\)/gi;
    const matches: Array<{ rawUrl: string }> = [];
    let m: RegExpExecArray | null;
    while ((m = urlRe.exec(rawCss)) !== null) {
      const rawUrl = (m[2] || "").trim();
      if (
        rawUrl &&
        !rawUrl.startsWith("data:") &&
        !rawUrl.startsWith("assets/")
      ) {
        matches.push({ rawUrl });
      }
    }

    if (matches.length === 0) {
      return { css: rawCss, fullyLocalized: true };
    }

    let nextCss = rawCss;
    let allOk = true;
    const uniqueUrls = Array.from(new Set(matches.map((x) => x.rawUrl))).sort(
      (a, b) => b.length - a.length,
    );

    for (const fontUrl of uniqueUrls) {
      const localPath = await downloadFontFile(fontUrl);
      if (!localPath) {
        allOk = false;
        continue;
      }
      nextCss = nextCss.replaceAll(fontUrl, localPath);
    }

    return { css: nextCss, fullyLocalized: allOk };
  };

  let hasLocalizedGoogleFonts = false;
  const pendingGooglePreconnects: string[] = [];

  for (const tag of fontTags) {
    if (
      /<link\b/i.test(tag) &&
      /\brel=(["'])preconnect\1/i.test(tag) &&
      /fonts\.g(?:oogleapis|static)\.com/i.test(tag)
    ) {
      pendingGooglePreconnects.push(tag);
      continue;
    }

    const googleCssMatch = tag.match(
      /<link\b[^>]*\bhref=(["'])(https:\/\/fonts\.googleapis\.com\/css[^"']+)\1[^>]*>/i,
    );
    if (googleCssMatch?.[2]) {
      const cssUrl = googleCssMatch[2].replace(/&amp;/g, "&");
      try {
        const res = await fetch(cssUrl);
        if (res.ok) {
          const googleCssText = await res.text();
          if (googleCssText.includes("@font-face")) {
            const { css: localizedCss, fullyLocalized } =
              await localizeCssFontUrls(googleCssText);
            if (fullyLocalized) {
              cssBlocks.push(`/* === Self-Hosted Google Fonts === */\n${localizedCss.trim()}`);
              hasLocalizedGoogleFonts = true;
              continue;
            }
          }
        }
      } catch {
        // Если сеть недоступна, оставляем исходный <link> как фоллбек
      }
      keptTags.push(tag);
      continue;
    }

    if (/^<style\b/i.test(tag) && /@font-face\b/i.test(tag)) {
      const innerCss = tag
        .replace(/^<style\b[^>]*>/i, "")
        .replace(/<\/style>\s*$/i, "")
        .trim();
      const { css: localizedCss } = await localizeCssFontUrls(innerCss);
      cssBlocks.push(`/* === Local Fonts === */\n${localizedCss}`);
      continue;
    }

    keptTags.push(tag);
  }

  // Если Google Fonts НЕ удалось скачать (офлайн), возвращаем их preconnect-теги
  const productionFontTags =
    !hasLocalizedGoogleFonts && pendingGooglePreconnects.length > 0
      ? [...pendingGooglePreconnects, ...keptTags]
      : keptTags;

  return {
    productionFontTags,
    inlineFontCss: cssBlocks.join("\n\n"),
    fontAssets,
  };
}

/* ============================================================================
   ОЧИСТКА РАЗМЕТКИ И АССЕТОВ
   ============================================================================ */

const IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "svg",
  "avif",
  "ico",
  "bmp",
]);

/**
 * Удаляет служебные атрибуты редактора (data-node-key) из HTML-разметки
 */
export function stripEditorAttributes(html: string): string {
  if (!html) return "";
  return html.replace(/\s+data-node-key=(?:"[^"]*"|'[^']*'|[^\s>]+)/g, "");
}

function getExtensionFromUrl(url: string): string | null {
  const clean = url.split(/[?#]/)[0];
  const lastSegment = clean.split("/").pop() || "";
  const dotIdx = lastSegment.lastIndexOf(".");
  if (dotIdx === -1) return null;
  const ext = lastSegment.slice(dotIdx + 1).toLowerCase();
  return IMAGE_EXTENSIONS.has(ext) ? ext : null;
}

function getBaseNameFromUrl(url: string): string {
  const clean = url.split(/[?#]/)[0];
  const lastSegment = clean.split("/").pop() || "";
  const withoutExt = lastSegment.replace(/\.[^.]+$/, "");
  return withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9а-яё_-]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function getExtensionFromMime(mimeType: string, fallbackUrl = ""): string {
  const mime = mimeType.toLowerCase();
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("svg")) return "svg";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("avif")) return "avif";
  if (mime.includes("icon") || mime.includes("ico")) return "ico";
  return getExtensionFromUrl(fallbackUrl) || "png";
}

function isIgnorableAssetUrl(rawUrl: string): boolean {
  const u = rawUrl.trim();
  return (
    !u ||
    u.startsWith("#") ||
    u.startsWith("assets/") ||
    u.startsWith("javascript:") ||
    u.startsWith("mailto:") ||
    u.startsWith("tel:")
  );
}

function isCssImageAssetUrl(rawUrl: string): boolean {
  const u = rawUrl.trim();
  if (isIgnorableAssetUrl(u)) return false;
  if (u.startsWith("blob:") || u.startsWith("data:image/")) return true;
  if (u.startsWith("data:")) return false;
  return Boolean(getExtensionFromUrl(u));
}

function splitSrcsetEntry(entry: string): string | null {
  const trimmed = entry.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("data:")) {
    const spaceIdx = trimmed.search(/\s/);
    return spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx);
  }
  const url = trimmed.split(/\s+/)[0];
  return url || null;
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIndex = dataUrl.indexOf(",");
    if (commaIndex === -1) return null;
    const header = dataUrl.slice(0, commaIndex);
    const payload = dataUrl.slice(commaIndex + 1);
    const mimeMatch = header.match(/^data:([^;]+)/);
    const mimeType = mimeMatch ? mimeMatch[1] : "image/png";

    if (!/;base64$/i.test(header)) {
      const decoded = decodeURIComponent(payload);
      return new Blob([decoded], { type: mimeType });
    }

    const binary = atob(payload);
    const len = binary.length;
    const u8 = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      u8[i] = binary.charCodeAt(i);
    }
    return new Blob([u8], { type: mimeType });
  } catch {
    return null;
  }
}

/**
 * Находит все изображения в HTML и CSS (data:image/, blob:, локальные /demo/..., /uploads/... и внешние URL),
 * скачивает/декодирует их в папку assets/images/ и заменяет ссылки в разметке и стилях.
 */
export async function extractAndProcessAssets(
  html: string,
  css = "",
): Promise<{
  productionHtml: string;
  productionCss: string;
  assets: BundleAsset[];
}> {
  if (!html && !css) {
    return { productionHtml: "", productionCss: "", assets: [] };
  }

  const imageSources = new Map<string, string>();
  const registerSource = (rawUrl: string, alt = "") => {
    const src = rawUrl.trim();
    if (isIgnorableAssetUrl(src)) return;
    if (!imageSources.has(src)) {
      imageSources.set(src, alt.trim());
    }
  };

  if (html) {
    const imgTagRegex = /<img\b([^>]*?)>/gi;
    let match: RegExpExecArray | null;
    while ((match = imgTagRegex.exec(html)) !== null) {
      const tagAttrs = match[1];
      const altMatch = tagAttrs.match(/\balt=(["'])(.*?)\1/i);
      const alt = altMatch ? altMatch[2].trim() : "";

      const srcMatch = tagAttrs.match(/\bsrc=(["'])([^"']+)\1/i);
      if (srcMatch?.[2]) {
        registerSource(srcMatch[2], alt);
      }

      const srcsetMatch = tagAttrs.match(/\bsrcset=(["'])([^"']+)\1/i);
      if (srcsetMatch?.[2]) {
        for (const part of srcsetMatch[2].split(",")) {
          const url = splitSrcsetEntry(part);
          if (url) registerSource(url, alt);
        }
      }
    }

    const mediaTagRegex = /<(?:video|source)\b([^>]*?)>/gi;
    while ((match = mediaTagRegex.exec(html)) !== null) {
      const tagAttrs = match[1];
      const posterMatch = tagAttrs.match(/\bposter=(["'])([^"']+)\1/i);
      if (posterMatch?.[2]) registerSource(posterMatch[2]);

      const srcsetMatch = tagAttrs.match(/\bsrcset=(["'])([^"']+)\1/i);
      if (srcsetMatch?.[2]) {
        for (const part of srcsetMatch[2].split(",")) {
          const url = splitSrcsetEntry(part);
          if (url) registerSource(url);
        }
      }

      const srcMatch = tagAttrs.match(/\bsrc=(["'])([^"']+)\1/i);
      if (srcMatch?.[2] && isCssImageAssetUrl(srcMatch[2])) {
        registerSource(srcMatch[2]);
      }
    }

    const inlineUrlRegex =
      /url\(\s*(?:&quot;|&#39;|&#x27;|["'])?([^)"']+?)(?:&quot;|&#39;|&#x27;|["'])?\s*\)/gi;
    while ((match = inlineUrlRegex.exec(html)) !== null) {
      if (match[1] && isCssImageAssetUrl(match[1])) {
        registerSource(match[1]);
      }
    }
  }

  if (css) {
    const cssUrlRegex = /url\(\s*(["']?)([^)"']+)\1\s*\)/gi;
    let match: RegExpExecArray | null;
    while ((match = cssUrlRegex.exec(css)) !== null) {
      if (match[2] && isCssImageAssetUrl(match[2])) {
        registerSource(match[2]);
      }
    }
  }

  if (imageSources.size === 0) {
    return { productionHtml: html, productionCss: css, assets: [] };
  }

  const assets: BundleAsset[] = [];
  const replacements = new Map<string, string>();
  const usedFilenames = new Set<string>();
  let imageCounter = 1;

  for (const [src, alt] of imageSources.entries()) {
    let blob: Blob | null = null;
    let mimeType = "";

    if (src.startsWith("data:")) {
      blob = dataUrlToBlob(src);
      if (blob?.type) mimeType = blob.type;
    } else {
      try {
        const response = await fetch(src);
        if (response.ok) {
          const fetched = await response.blob();
          if (fetched.size > 0 && !fetched.type.includes("text/html")) {
            blob = fetched;
            mimeType = fetched.type || "";
          }
        }
      } catch (e) {
        console.warn(
          "[productionBuilder] Не удалось получить изображение:",
          src,
          e,
        );
      }
    }

    if (!blob) {
      continue;
    }

    const ext = getExtensionFromMime(mimeType, src);
    let baseName = "";
    if (alt) {
      baseName = alt
        .toLowerCase()
        .replace(/[^a-z0-9а-яё_-]+/gi, "-")
        .replace(/^-+|-+$/g, "");
    }
    if (!baseName && !src.startsWith("data:") && !src.startsWith("blob:")) {
      baseName = getBaseNameFromUrl(src);
    }
    if (!baseName) {
      baseName = `image-${imageCounter++}`;
    }

    let filename = `${baseName}.${ext}`;
    let counter = 1;
    while (usedFilenames.has(filename)) {
      filename = `${baseName}-${counter++}.${ext}`;
    }
    usedFilenames.add(filename);

    const assetPath = `assets/images/${filename}`;
    assets.push({
      name: filename,
      path: assetPath,
      blob,
      size: blob.size,
      mimeType: mimeType || `image/${ext === "svg" ? "svg+xml" : ext}`,
    });

    replacements.set(src, assetPath);
  }

  let productionHtml = html;
  let productionCss = css;

  const sortedReplacements = Array.from(replacements.entries()).sort(
    (a, b) => b[0].length - a[0].length,
  );
  for (const [origSrc, newPath] of sortedReplacements) {
    if (productionHtml) {
      productionHtml = productionHtml.replaceAll(origSrc, newPath);
    }
    if (productionCss) {
      productionCss = productionCss.replaceAll(origSrc, newPath);
    }
  }

  return { productionHtml, productionCss, assets };
}

export interface SvgSpriteResult {
  bodyHtml: string;
  spriteContainer: string;
  standaloneSpriteSvg: string;
  symbolCount: number;
}

/**
 * Находит следующий верхнеуровневый <svg ...>...</svg> с учётом вложенных <svg>.
 */
function findNextTopLevelSvg(
  html: string,
  fromIndex: number,
): {
  index: number;
  endIndex: number;
  fullMatch: string;
  tagAttrs: string;
  innerContent: string;
} | null {
  const openRe = /<svg\b([^>]*)>/gi;
  openRe.lastIndex = fromIndex;
  const openMatch = openRe.exec(html);
  if (!openMatch) return null;

  const startIndex = openMatch.index;
  const tagAttrs = openMatch[1];
  const contentStart = openRe.lastIndex;

  if (/\/\s*$/.test(tagAttrs)) {
    return {
      index: startIndex,
      endIndex: contentStart,
      fullMatch: openMatch[0],
      tagAttrs: tagAttrs.replace(/\/\s*$/, ""),
      innerContent: "",
    };
  }

  const tokenRe = /<svg\b[^>]*>|<\/svg>/gi;
  tokenRe.lastIndex = contentStart;
  let depth = 1;
  let token: RegExpExecArray | null;

  while ((token = tokenRe.exec(html)) !== null) {
    if (token[0].toLowerCase().startsWith("</svg")) {
      depth--;
      if (depth === 0) {
        const endIndex = tokenRe.lastIndex;
        return {
          index: startIndex,
          endIndex,
          fullMatch: html.slice(startIndex, endIndex),
          tagAttrs,
          innerContent: html.slice(contentStart, token.index),
        };
      }
    } else if (!/\/\s*>$/.test(token[0])) {
      depth++;
    }
  }

  return null;
}

export function extractAndProcessSvgSprite(html: string): SvgSpriteResult {
  if (!html) {
    return {
      bodyHtml: "",
      spriteContainer: "",
      standaloneSpriteSvg: "",
      symbolCount: 0,
    };
  }

  const symbols: string[] = [];
  const contentToSymbolId = new Map<string, string>();
  const usedIds = new Set<string>();

  let lastIndex = 0;
  let bodyHtml = "";
  let match: ReturnType<typeof findNextTopLevelSvg>;
  let iconCounter = 1;

  while ((match = findNextTopLevelSvg(html, lastIndex)) !== null) {
    const fullMatch = match.fullMatch;
    const tagAttrs = match.tagAttrs;
    const innerContent = match.innerContent;

    bodyHtml += html.slice(lastIndex, match.index);
    lastIndex = match.endIndex;

    if (/<use\b/i.test(innerContent)) {
      bodyHtml += fullMatch;
      continue;
    }

    let viewBox = "";
    const viewBoxM = tagAttrs.match(/\bviewBox=(["'])(.*?)\1/i);
    if (viewBoxM) {
      viewBox = viewBoxM[2].trim();
    } else {
      const widthM = tagAttrs.match(/\bwidth=(["'])(.*?)\1/i);
      const heightM = tagAttrs.match(/\bheight=(["'])(.*?)\1/i);
      const w = widthM ? parseFloat(widthM[2]) : 0;
      const h = heightM ? parseFloat(heightM[2]) : 0;
      if (w > 0 && h > 0) {
        viewBox = `0 0 ${w} ${h}`;
      }
    }

    const fillM = tagAttrs.match(/\bfill=(["'])(.*?)\1/i);
    const strokeM = tagAttrs.match(/\bstroke=(["'])(.*?)\1/i);
    const symbolFill = fillM ? ` fill="${fillM[2]}"` : "";
    const symbolStroke = strokeM ? ` stroke="${strokeM[2]}"` : "";

    const cleanInner = innerContent
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s*xmlns(:[a-z]+)?=(["'])[^"']*\2/gi, "")
      .trim();

    const normalizedForHash = cleanInner
      .replace(/>\s+</g, "><")
      .replace(/\s+/g, " ")
      .trim();

    const contentHash = (viewBox || "") + ":::" + normalizedForHash;

    let symbolId: string;
    if (contentToSymbolId.has(contentHash)) {
      symbolId = contentToSymbolId.get(contentHash)!;
    } else {
      const idM = tagAttrs.match(/\bid=(["'])(.*?)\1/i);
      const dataNameM = tagAttrs.match(/\bdata-name=(["'])(.*?)\1/i);
      let candidate = (idM?.[2] || dataNameM?.[2] || "").trim();

      if (candidate) {
        candidate = candidate
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, "-")
          .replace(/^-+|-+$/g, "");
      }
      if (!candidate || candidate === "icon" || candidate === "svg") {
        candidate = `icon-${iconCounter++}`;
      } else if (!candidate.startsWith("icon-")) {
        candidate = `icon-${candidate}`;
      }

      let uniqueId = candidate;
      let suffix = 2;
      while (usedIds.has(uniqueId)) {
        uniqueId = `${candidate}-${suffix++}`;
      }
      usedIds.add(uniqueId);
      symbolId = uniqueId;
      contentToSymbolId.set(contentHash, symbolId);

      const viewBoxAttr = viewBox ? ` viewBox="${viewBox}"` : "";
      symbols.push(
        `<symbol id="${symbolId}"${viewBoxAttr}${symbolFill}${symbolStroke}>\n      ${cleanInner}\n    </symbol>`,
      );
    }

    let cleanAttrs = tagAttrs
      .replace(/\s+data-node-key=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/\s+id=(["'])?[^"'\s>]+\1?/gi, "")
      .trim();

    if (viewBox && !/\bviewBox=/i.test(cleanAttrs)) {
      cleanAttrs = cleanAttrs
        ? `${cleanAttrs} viewBox="${viewBox}"`
        : `viewBox="${viewBox}"`;
    }

    const attrsPrefix = cleanAttrs ? ` ${cleanAttrs}` : "";

    const replacement = `<svg${attrsPrefix}>\n    <use href="#${symbolId}" xlink:href="#${symbolId}"></use>\n  </svg>`;
    bodyHtml += replacement;
  }

  bodyHtml += html.slice(lastIndex);

  if (symbols.length === 0) {
    return {
      bodyHtml: html,
      spriteContainer: "",
      standaloneSpriteSvg: "",
      symbolCount: 0,
    };
  }

  const spriteContainer = `<!-- SVG Sprite (Symbol Definitions) -->\n  <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" style="position: absolute; width: 0; height: 0; overflow: hidden;">\n    <defs>\n      ${symbols.join("\n      ")}\n    </defs>\n  </svg>`;

  const standaloneSpriteSvg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">\n  <defs>\n    ${symbols.join("\n    ")}\n  </defs>\n</svg>`;

  return {
    bodyHtml,
    spriteContainer,
    standaloneSpriteSvg,
    symbolCount: symbols.length,
  };
}

/* ============================================================================
   FAVICON & SEO-ГЕНЕРАТОР ДЛЯ <head>
   ============================================================================ */

function cleanTextFromHtml(raw: string): string {
  return decodeHtmlEntities(raw.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function truncateAtWord(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, Math.max(10, maxLen - 1));
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > maxLen * 0.55 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,.;:!?-]+$/, "").trim()}…`;
}

function isValidCssColor(color?: string): string | undefined {
  if (!color || typeof color !== "string") return undefined;
  const trimmed = color.trim();
  if (
    /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed) ||
    /^rgba?\([^)]+\)$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function buildFaviconAsset(params: {
  bodyHtml: string;
  spriteContainer: string;
  themeColor?: string;
}): { svgText: string; dataUri: string } {
  const { bodyHtml, spriteContainer, themeColor } = params;
  const bgColor = isValidCssColor(themeColor) || "#4f46e5";

  let innerIconSvg =
    `<svg x="5" y="5" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"/>` +
    `<path d="M12 12l8-4.5M12 12v9M12 12 4 7.5"/>` +
    `</svg>`;

  const logoUseMatch = bodyHtml.match(
    /class=(["'])[^"']*(?:header__logo-icon|footer__logo-icon)[^"']*\1[\s\S]*?<use[^>]*href=(["'])#([^"']+)\2/i,
  );
  const symbolId = logoUseMatch?.[3];

  if (symbolId && spriteContainer) {
    const escapedId = symbolId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const symbolMatch = spriteContainer.match(
      new RegExp(
        `<symbol\\b([^>]*\\bid=["']${escapedId}["'][^>]*)>([\\s\\S]*?)<\\/symbol>`,
        "i",
      ),
    );
    if (symbolMatch?.[2]?.trim()) {
      const symbolAttrs = symbolMatch[1] || "";
      const vbMatch = symbolAttrs.match(/\bviewBox=(["'])(.*?)\1/i);
      const vb = vbMatch?.[2]?.trim() || "0 0 24 24";
      const fillMatch = symbolAttrs.match(/\bfill=(["'])(.*?)\1/i);
      const strokeMatch = symbolAttrs.match(/\bstroke=(["'])(.*?)\1/i);

      const resolvedFill = fillMatch
        ? fillMatch[2].replace(/currentColor/gi, "#ffffff")
        : "none";
      const resolvedStroke = strokeMatch
        ? strokeMatch[2].replace(/currentColor/gi, "#ffffff")
        : resolvedFill === "none"
          ? "#ffffff"
          : "none";

      const cleanedInner = symbolMatch[2]
        .replace(/currentColor/gi, "#ffffff")
        .replace(/\s+/g, " ")
        .trim();

      innerIconSvg =
        `<svg x="5" y="5" width="22" height="22" viewBox="${vb}" fill="${resolvedFill}" stroke="${resolvedStroke}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">` +
        `${cleanedInner}` +
        `</svg>`;
    }
  }

  const svgText =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<rect width="32" height="32" rx="8" fill="${bgColor}"/>` +
    `${innerIconSvg}` +
    `</svg>`;

  const compactForUri = svgText.replace(/"/g, "'");
  const dataUri = `data:image/svg+xml,${encodeURIComponent(compactForUri)}`;

  return { svgText, dataUri };
}

function resolveAbsoluteUrl(
  maybeRelative: string | undefined,
  baseUrl: string | undefined,
): string | undefined {
  if (!maybeRelative) return undefined;
  if (/^https?:\/\//i.test(maybeRelative) || maybeRelative.startsWith("data:")) {
    return maybeRelative;
  }
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
    return maybeRelative;
  }
  try {
    return new URL(maybeRelative.replace(/^\/+/, ""), baseUrl).toString();
  } catch {
    return maybeRelative;
  }
}

export function extractSeoMetadata({
  bodyHtml,
  themeColor,
  overrides,
}: {
  bodyHtml: string;
  themeColor?: string;
  overrides?: Partial<SeoMetadata>;
}): SeoMetadata {
  const strippedAll = (bodyHtml || "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ")
    .replace(/<dialog\b[^>]*>[\s\S]*?<\/dialog>/gi, " ");

  const plainAll = cleanTextFromHtml(strippedAll);
  const hasCyrillic = /[\u0400-\u04FF]/.test(plainAll);

  const lang = overrides?.lang?.trim() || (hasCyrillic ? "ru" : "en");
  const locale = overrides?.locale?.trim() || (lang === "ru" ? "ru_RU" : "en_US");

  const brandMatch = strippedAll.match(
    /<span\b[^>]*\bclass=(["'])[^"']*logo-text\b[^"']*\1[^>]*>([\s\S]*?)<\/span>/i,
  );
  const detectedBrand = brandMatch?.[2] ? cleanTextFromHtml(brandMatch[2]) : "";
  const siteName = overrides?.siteName?.trim() || detectedBrand || undefined;

  const h1Match = strippedAll.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const h2Match = strippedAll.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
  const h1Text = h1Match?.[1] ? cleanTextFromHtml(h1Match[1]) : "";
  const h2Text = h2Match?.[1] ? cleanTextFromHtml(h2Match[1]) : "";

  let defaultTitle = "";
  if (h1Text && siteName && !h1Text.toLowerCase().includes(siteName.toLowerCase())) {
    const separator = " — ";
    const maxHeadlineLen = Math.max(24, 70 - siteName.length - separator.length);
    defaultTitle = `${truncateAtWord(h1Text, maxHeadlineLen)}${separator}${siteName}`;
  } else if (h1Text) {
    defaultTitle = truncateAtWord(h1Text, 70);
  } else if (siteName && h2Text) {
    defaultTitle = `${truncateAtWord(h2Text, 46)} — ${siteName}`;
  } else if (siteName) {
    defaultTitle = siteName;
  } else if (h2Text) {
    defaultTitle = truncateAtWord(h2Text, 70);
  } else {
    defaultTitle = lang === "ru" ? "Веб-страница" : "Production Page";
  }

  const title = overrides?.title?.trim() || defaultTitle;

  const bodyWithoutChrome = strippedAll
    .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, " ");

  let defaultDescription = "";
  const heroSubtitleMatch = bodyWithoutChrome.match(
    /<p\b[^>]*\bclass=(["'])[^"']*\b(?:hero__subtitle|corp-hero__subtitle|ai-hero__subtitle)\b[^"']*\1[^>]*>([\s\S]*?)<\/p>/i,
  );
  if (heroSubtitleMatch?.[2]) {
    defaultDescription = cleanTextFromHtml(heroSubtitleMatch[2]);
  }

  if (!defaultDescription) {
    const pRe = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
    for (const source of [bodyWithoutChrome, strippedAll]) {
      pRe.lastIndex = 0;
      let pm: RegExpExecArray | null;
      while ((pm = pRe.exec(source)) !== null) {
        const candidate = cleanTextFromHtml(pm[1]);
        if (candidate.length >= 20 && !candidate.startsWith("©")) {
          defaultDescription = candidate;
          break;
        }
      }
      if (defaultDescription) break;
    }
  }

  if (!defaultDescription && h1Text && h1Text !== title) {
    defaultDescription = h1Text;
  }

  const description = overrides?.description?.trim()
    ? truncateAtWord(overrides.description.trim(), 160)
    : defaultDescription
      ? truncateAtWord(defaultDescription, 160)
      : "";

  const headingKeywords: string[] = [];
  const seenKw = new Set<string>();
  const headingRe = /<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let hm: RegExpExecArray | null;
  while ((hm = headingRe.exec(bodyWithoutChrome)) !== null) {
    const txt = cleanTextFromHtml(hm[1]);
    if (txt.length < 3 || txt.length > 60) continue;
    const norm = txt.toLowerCase();
    if (!seenKw.has(norm)) {
      seenKw.add(norm);
      headingKeywords.push(txt);
    }
    if (headingKeywords.length >= 6) break;
  }
  const keywords =
    overrides?.keywords?.trim() ||
    (headingKeywords.length > 0 ? headingKeywords.join(", ") : undefined);

  let bestImage: string | undefined = overrides?.image?.trim() || undefined;
  if (!bestImage && bodyHtml) {
    const imgRe = /<img\b([^>]*?)>/gi;
    let im: RegExpExecArray | null;
    let bestScore = -999;

    while ((im = imgRe.exec(bodyHtml)) !== null) {
      const attrs = im[1];
      if (/\baria-hidden=(["'])true\1/i.test(attrs)) continue;
      const srcMatch = attrs.match(/\bsrc=(["'])([^"']+)\1/i);
      const src = srcMatch?.[2]?.trim();
      if (!src || src.startsWith("data:image/svg+xml")) continue;

      let score = 0;
      if (/\b(?:hero|showcase|screenshot|poster|cover)\b/i.test(attrs)) {
        score += 3;
      }
      if (/\b(?:logo|avatar|icon|section-bg)\b/i.test(attrs)) {
        score -= 2;
      }
      if (score > bestScore) {
        bestScore = score;
        bestImage = src;
      }
    }
  }

  const rawCanonical = overrides?.canonicalUrl?.trim();
  let canonicalUrl = rawCanonical || "/";
  if (/^https?:\/\/[^/]+$/i.test(canonicalUrl)) {
    canonicalUrl = `${canonicalUrl}/`;
  }

  const resolvedImage = resolveAbsoluteUrl(bestImage, canonicalUrl);

  return {
    title,
    description,
    lang,
    locale,
    siteName,
    image: resolvedImage,
    favicon: overrides?.favicon?.trim() || "favicon.svg",
    themeColor: isValidCssColor(overrides?.themeColor) || isValidCssColor(themeColor),
    robots: overrides?.robots?.trim() || "index, follow",
    canonicalUrl,
    keywords,
  };
}

function buildSeoHeadTags(seo: SeoMetadata): string {
  const tags: string[] = [
    `<title>${escapeHtmlText(seo.title)}</title>`,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots || "index, follow")}" />`,
  ];

  if (seo.favicon) {
    tags.push(
      `<link rel="icon" type="image/svg+xml" href="${escapeHtmlAttr(seo.favicon)}" />`,
    );
  }
  if (seo.description) {
    tags.push(
      `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`,
    );
  }
  if (seo.keywords) {
    tags.push(
      `<meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`,
    );
  }
  if (seo.themeColor) {
    tags.push(
      `<meta name="theme-color" content="${escapeHtmlAttr(seo.themeColor)}" />`,
    );
  }
  if (seo.canonicalUrl) {
    tags.push(
      `<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    );
  }

  const isAbsoluteCanonical = Boolean(
    seo.canonicalUrl && /^https?:\/\//i.test(seo.canonicalUrl),
  );

  // Open Graph
  tags.push(
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="${escapeHtmlAttr(seo.locale)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
  );
  if (seo.description) {
    tags.push(
      `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`,
    );
  }
  if (seo.siteName) {
    tags.push(
      `<meta property="og:site_name" content="${escapeHtmlAttr(seo.siteName)}" />`,
    );
  }
  if (isAbsoluteCanonical && seo.canonicalUrl) {
    tags.push(
      `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    );
  }
  if (seo.image) {
    tags.push(
      `<meta property="og:image" content="${escapeHtmlAttr(seo.image)}" />`,
    );
  }

  // Twitter Card
  tags.push(
    `<meta name="twitter:card" content="${seo.image ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`,
  );
  if (seo.description) {
    tags.push(
      `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`,
    );
  }
  if (seo.image) {
    tags.push(
      `<meta name="twitter:image" content="${escapeHtmlAttr(seo.image)}" />`,
    );
  }

  // JSON-LD (Schema.org WebPage)
  const jsonLdObj: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: seo.title,
    inLanguage: seo.lang,
  };
  if (seo.description) jsonLdObj.description = seo.description;
  if (isAbsoluteCanonical && seo.canonicalUrl) jsonLdObj.url = seo.canonicalUrl;
  if (seo.image) jsonLdObj.image = seo.image;
  if (seo.siteName) {
    jsonLdObj.isPartOf = {
      "@type": "WebSite",
      name: seo.siteName,
    };
  }
  const safeJsonLd = JSON.stringify(jsonLdObj).replace(/</g, "\\u003c");
  tags.push(`<script type="application/ld+json">${safeJsonLd}</script>`);

  return tags.join("\n  ");
}

function buildProductionHtml({
  bodyHtml,
  fontTags,
  compiledCss,
  seo,
  spriteContainer = "",
  usesTailwind = false,
  usesSwiper = false,
  usesPlyr = false,
}: {
  bodyHtml: string;
  fontTags: string[];
  compiledCss: string;
  seo: SeoMetadata;
  spriteContainer?: string;
  usesTailwind?: boolean;
  usesSwiper?: boolean;
  usesPlyr?: boolean;
}): string {
  const fontsHtml = fontTags.join("\n  ");
  const seoHeadHtml = buildSeoHeadTags(seo);

  let tailwindHeadHtml = "";
  if (usesTailwind) {
    const detectedFamilies = extractFontFamilies(fontTags, compiledCss);
    const tailwindFamiliesObj = detectedFamilies
      .map((name) => {
        const slug = name.toLowerCase().replace(/\s+/g, "-");
        return `'${slug}': ["'${name}'", 'sans-serif']`;
      })
      .join(",\n          ");

    const tailwindConfigBlock = detectedFamilies.length
      ? `\n  <script>\n    tailwind.config = {\n      theme: {\n        extend: {\n          fontFamily: {\n            ${tailwindFamiliesObj}\n          }\n        }\n      }\n    }\n  </script>`
      : "";

    tailwindHeadHtml = `\n  <script src="assets/vendor/tailwindcss.js"></script>${tailwindConfigBlock}`;
  }

  const vendorCssHtml = [
    usesSwiper && !/id=["']swiper-css["']/i.test(bodyHtml)
      ? `<link id="swiper-css" rel="stylesheet" href="assets/vendor/swiper/swiper-bundle.min.css" />`
      : "",
    usesPlyr && !/id=["']plyr-css["']/i.test(bodyHtml)
      ? `<link id="plyr-css" rel="stylesheet" href="assets/vendor/plyr/plyr.css" />`
      : "",
  ]
    .filter(Boolean)
    .join("\n  ");

  return `<!DOCTYPE html>
<html lang="${escapeHtmlAttr(seo.lang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${seoHeadHtml}${tailwindHeadHtml}
${fontsHtml ? "\n  " + fontsHtml : ""}${vendorCssHtml ? "\n  " + vendorCssHtml : ""}

  <!-- Project styles -->
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
${spriteContainer ? `  ${spriteContainer}\n` : ""}
${bodyHtml}

  <!-- Project scripts -->
  <script src="scripts.js"></script>
</body>
</html>`;
}

/* ============================================================================
   PREVIEW DOC ГЕНЕРАТОР (CSS + JS инлайн для iframe)
   ============================================================================ */

function buildPreviewDoc({
  bodyHtml,
  fontTags,
  css,
  js,
  seo,
  spriteContainer = "",
  usesTailwind = false,
  usesSwiper = false,
  usesPlyr = false,
}: {
  bodyHtml: string;
  fontTags: string[];
  css: string;
  js: string;
  seo: SeoMetadata;
  spriteContainer?: string;
  usesTailwind?: boolean;
  usesSwiper?: boolean;
  usesPlyr?: boolean;
}): string {
  const fontsHtml = fontTags.join("\n  ");
  const seoHeadHtml = buildSeoHeadTags(seo);

  let tailwindHeadHtml = "";
  if (usesTailwind) {
    const detectedFamilies = extractFontFamilies(fontTags, css);
    const tailwindFamiliesObj = detectedFamilies
      .map((name) => {
        const slug = name.toLowerCase().replace(/\s+/g, "-");
        return `'${slug}': ["'${name}'", 'sans-serif']`;
      })
      .join(",\n          ");

    const tailwindConfigBlock = detectedFamilies.length
      ? `\n  <script>\n    tailwind.config = {\n      theme: {\n        extend: {\n          fontFamily: {\n            ${tailwindFamiliesObj}\n          }\n        }\n      }\n    }\n  </script>`
      : "";

    tailwindHeadHtml = `\n  <script src="/vendor/tailwindcss.js"></script>${tailwindConfigBlock}`;
  }

  const vendorCssHtml = [
    usesSwiper && !/id=["']swiper-css["']/i.test(bodyHtml)
      ? `<link id="swiper-css" rel="stylesheet" href="/vendor/swiper/swiper-bundle.min.css" />`
      : "",
    usesPlyr && !/id=["']plyr-css["']/i.test(bodyHtml)
      ? `<link id="plyr-css" rel="stylesheet" href="/vendor/plyr/plyr.css" />`
      : "",
  ]
    .filter(Boolean)
    .join("\n  ");

  return `<!DOCTYPE html>
<html lang="${escapeHtmlAttr(seo.lang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${seoHeadHtml}${tailwindHeadHtml}
${fontsHtml ? "\n  " + fontsHtml : ""}${vendorCssHtml ? "\n  " + vendorCssHtml : ""}
${css ? `\n  <style id="compiled-classes-styles">\n${css}\n  </style>` : ""}
</head>
<body>
${spriteContainer ? `  ${spriteContainer}\n` : ""}
${bodyHtml}
${js ? `\n<script>\n${js}\n</script>` : ""}
</body>
</html>`;
}

/* ============================================================================
   CSS-ГЕНЕРАТОР
   ============================================================================ */

async function buildProductionCss({
  rawScss,
  colorVariables,
  themeMappingCss = "",
  fontEntries,
  defaultFont,
  bodyHtml,
  rawJs = "",
  nullResetCss = "",
  colorsTokenCss = "",
  typographyTokenCss = "",
}: {
  rawScss: string;
  colorVariables: string[];
  themeMappingCss?: string;
  fontEntries: string[];
  defaultFont: string;
  bodyHtml: string;
  rawJs?: string;
  nullResetCss?: string;
  colorsTokenCss?: string;
  typographyTokenCss?: string;
}): Promise<{ css: string; purgeResult: PurgeResult }> {
  const hasThemeBodyFont = /--site-font-body\s*:/i.test(themeMappingCss);
  const bodyFontLine = hasThemeBodyFont
    ? "font-family: var(--site-font-body, sans-serif);"
    : defaultFont
      ? `font-family: '${defaultFont}', sans-serif;`
      : "";

  const cleanedNullCss = sanitizeResetCss(nullResetCss);
  const boxSizingRule = cleanedNullCss
    ? ""
    : "*, *::before, *::after { box-sizing: border-box; }\n";

  const baseReset = `/* === Reset === */
    ${cleanedNullCss ? `${cleanedNullCss}\n` : ""}${boxSizingRule}html, body {
      margin: 0;
      padding: 0;
      background: var(--site-bg, #ffffff);
      color: var(--site-text, #171717);
      min-height: 100%;
      ${bodyFontLine}
    }
    body > header,
    body > .site-header,
    body > *:has(> header),
    body > *:has(> .site-header) {
      z-index: 100 !important;
    }`;

  const figmaVarsBlock = buildCssColorVariables(colorVariables);
  const protectedFigmaVarNames = new Set<string>();
  for (const item of colorVariables) {
    if (typeof item !== "string") continue;
    const m = item.trim().match(/^(\$[\w-]+|--[\w-]+)\s*:/);
    if (m) {
      protectedFigmaVarNames.add(m[1].replace(/^\$/, "--"));
    }
  }

  const scssColorDefs = colorVariables
    .filter((v) => typeof v === "string" && v.trim().startsWith("$"))
    .join("\n");
  const scssWithColors = scssColorDefs
    ? `${scssColorDefs}\n${rawScss}`
    : rawScss;
  const compiledScss = await compileScssToCss(scssWithColors);

  const detectedFamilies = extractFontFamilies(fontEntries, compiledScss);
  const fontHelpers = detectedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `.${slug}, .font-${slug} {\n  font-family: '${name}', sans-serif !important;\n}`;
    })
    .join("\n\n");

  const combinedCss = [
    baseReset,
    colorsTokenCss,
    typographyTokenCss,
    figmaVarsBlock,
    themeMappingCss,
    fontHelpers,
    compiledScss,
  ]
    .filter(Boolean)
    .join("\n\n");

  const dedupedCss = deduplicateCss(combinedCss);

  const purgeResult: PurgeResult = bodyHtml.trim()
    ? purgeUnusedCss(bodyHtml, dedupedCss, rawJs)
    : { css: dedupedCss, kept: 0, removed: 0 };

  const prunedCss = pruneUnusedRootVariables(
    purgeResult.css,
    bodyHtml,
    rawJs,
    protectedFigmaVarNames,
  );

  return { css: prunedCss, purgeResult };
}

function buildCssColorVariables(variables: string[]): string {
  if (!variables.length) return "";
  const lines = variables
    .map((item) => {
      if (!item || typeof item !== "string") return null;
      const trimmed = item.trim().replace(/;$/, "");
      if (!trimmed) return null;
      const match = trimmed.match(/^(\$[\w-]+|--[\w-]+)\s*:\s*([^;/]+)/);
      if (match) {
        const varName = match[1].replace(/^\$/, "--");
        return `  ${varName}: ${match[2].trim()};`;
      }
      return null;
    })
    .filter(Boolean);

  if (!lines.length) return "";
  return `/* === Figma Color Variables === */\n:root {\n${lines.join("\n")}\n}`;
}

/* ============================================================================
   JS-ГЕНЕРАТОР
   ============================================================================ */

function buildProductionJs(rawJs: string): string {
  if (!rawJs.trim()) return "";
  return rawJs
    .replace(/\/\* --- \[script:[^\]]+\] --- \*\//g, "")
    .replace(/\/\* --- \[end:[^\]]+\] --- \*\//g, "")
    .replace(/\/\* --- Скрипт:[^*]+\*\//g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ============================================================================
   ГЛАВНАЯ ФУНКЦИЯ
   ============================================================================ */

export async function buildProductionBundle(
  options?: BuildOptions,
): Promise<ProductionBundle> {
  const [
    rawTree,
    rawScss,
    rawJs,
    fontsData,
    colorVars,
    activeThemeMapping,
    nullResetCss,
    colorsTokenCss,
    typographyTokenCss,
  ] = await Promise.all([
    getHtmlJson(DB_KEY).catch(() => null),
    getGlobalScss().catch(() => ""),
    getGlobalJs().catch(() => ""),
    getFontsSettings().catch(() => ({ fonts: [], defaultFont: "" })),
    getColorVariables().catch(() => []),
    getActiveThemeMapping().catch(() => null),
    fetchTextSafe("/api/tokens/null.css"),
    fetchTextSafe("/api/tokens/colors.css"),
    fetchTextSafe("/api/tokens/typography.css"),
  ]);

  const fontEntries: string[] = fontsData?.fonts || [];
  const defaultFont: string = fontsData?.defaultFont || "";
  const colorVariables: string[] = Array.isArray(colorVars)
    ? colorVars
    : Array.isArray((colorVars as any)?.variables)
      ? (colorVars as any).variables
      : [];
  const themeMappingCss = activeThemeMapping
    ? themeMappingToCss(activeThemeMapping)
    : "";

  let rawBodyHtml = "";
  if (rawTree) {
    const nodes: HtmlNode[] = Array.isArray(rawTree) ? rawTree : [rawTree];
    if (nodes.length > 0) {
      rawBodyHtml = stripEditorAttributes(renderTree(nodes));
    }
  }

  const needsAutoMotion =
    /\bdata-(?:anim|anim-stagger|parallax|countup|scroll-progress)\b/i.test(
      rawBodyHtml,
    );

  let effectiveRawJs = rawJs || "";
  if (
    needsAutoMotion &&
    !effectiveRawJs.includes(ULON_MOTION_COMPONENT_NAME) &&
    !effectiveRawJs.includes("__ulonMotionReinit")
  ) {
    effectiveRawJs = effectiveRawJs
      ? `${effectiveRawJs}\n\n${buildUlonMotionScript()}`
      : buildUlonMotionScript();
  }

  const dedupedModals = deduplicateActionModals(rawBodyHtml, effectiveRawJs);
  const bodyHtmlAfterModalDedup = dedupedModals.html;
  effectiveRawJs = dedupedModals.js;

  const {
    bodyHtml: bodyHtmlWithSprite,
    spriteContainer,
    standaloneSpriteSvg,
    symbolCount,
  } = extractAndProcessSvgSprite(bodyHtmlAfterModalDedup);

  const { css: previewCss, purgeResult } = await buildProductionCss({
    rawScss: rawScss || "",
    colorVariables,
    themeMappingCss,
    fontEntries,
    defaultFont,
    bodyHtml: bodyHtmlWithSprite,
    rawJs: effectiveRawJs,
    nullResetCss,
    colorsTokenCss,
    typographyTokenCss,
  });

  const {
    productionHtml: productionBodyHtml,
    productionCss: extractedCss,
    assets: imageAssets,
  } = await extractAndProcessAssets(bodyHtmlWithSprite, previewCss);

  const usedFontFamilies = extractUsedFontFamilies(
    extractedCss,
    productionBodyHtml,
  );
  const optimizedFontTags = optimizeFontEntries(fontEntries, usedFontFamilies);

  const {
    productionFontTags,
    inlineFontCss,
    fontAssets,
  } = await selfHostFontTags(optimizedFontTags);

  const css = inlineFontCss
    ? `${inlineFontCss}\n\n${extractedCss}`
    : extractedCss;

  const usesTailwind = detectTailwindUsage(
    productionBodyHtml,
    css,
    effectiveRawJs,
  );

  const allAssets: BundleAsset[] = [...imageAssets, ...fontAssets];
  const localVendorFiles: Array<{
    url: string;
    name: string;
    path: string;
    mimeType: string;
  }> = [];

  if (usesTailwind) {
    localVendorFiles.push({
      url: "/vendor/tailwindcss.js",
      name: "tailwindcss.js",
      path: "assets/vendor/tailwindcss.js",
      mimeType: "application/javascript",
    });
  }

  const combinedSource = `${bodyHtmlAfterModalDedup}\n${effectiveRawJs}`;
  const usesSwiper =
    combinedSource.includes("/vendor/swiper/") ||
    /\bswiper\b/i.test(bodyHtmlAfterModalDedup);
  const usesPlyr =
    combinedSource.includes("/vendor/plyr/") ||
    /\bplyr\b/i.test(bodyHtmlAfterModalDedup);

  if (usesSwiper) {
    localVendorFiles.push(
      {
        url: "/vendor/swiper/swiper-bundle.min.css",
        name: "swiper-bundle.min.css",
        path: "assets/vendor/swiper/swiper-bundle.min.css",
        mimeType: "text/css",
      },
      {
        url: "/vendor/swiper/swiper-bundle.min.js",
        name: "swiper-bundle.min.js",
        path: "assets/vendor/swiper/swiper-bundle.min.js",
        mimeType: "application/javascript",
      },
    );
  }
  if (usesPlyr) {
    localVendorFiles.push(
      {
        url: "/vendor/plyr/plyr.css",
        name: "plyr.css",
        path: "assets/vendor/plyr/plyr.css",
        mimeType: "text/css",
      },
      {
        url: "/vendor/plyr/plyr.js",
        name: "plyr.js",
        path: "assets/vendor/plyr/plyr.js",
        mimeType: "application/javascript",
      },
      {
        url: "/vendor/plyr/plyr.svg",
        name: "plyr.svg",
        path: "assets/vendor/plyr/plyr.svg",
        mimeType: "image/svg+xml",
      },
    );
  }

  await Promise.all(
    localVendorFiles.map(async (item) => {
      try {
        const res = await fetch(item.url);
        if (!res.ok) return;
        const blob = await res.blob();
        allAssets.push({
          name: item.name,
          path: item.path,
          blob,
          size: blob.size,
          mimeType: item.mimeType,
        });
      } catch {
        // Ignore if unavailable during offline/SSR context
      }
    }),
  );

  if (symbolCount > 0 && standaloneSpriteSvg) {
    const spriteBlob = new Blob([standaloneSpriteSvg], {
      type: "image/svg+xml",
    });
    allAssets.push({
      name: "sprite.svg",
      path: "assets/sprite.svg",
      blob: spriteBlob,
      size: spriteBlob.size,
      mimeType: "image/svg+xml",
    });
  }

  const themeColor =
    activeThemeMapping?.colors?.primary || activeThemeMapping?.colors?.bg;

  const { svgText: faviconSvg, dataUri: faviconDataUri } = buildFaviconAsset({
    bodyHtml: productionBodyHtml,
    spriteContainer,
    themeColor,
  });

  const faviconBlob = new Blob([faviconSvg], { type: "image/svg+xml" });
  allAssets.push({
    name: "favicon.svg",
    path: "favicon.svg",
    blob: faviconBlob,
    size: faviconBlob.size,
    mimeType: "image/svg+xml",
  });

  const seo = extractSeoMetadata({
    bodyHtml: productionBodyHtml,
    themeColor,
    overrides: {
      favicon: "favicon.svg",
      ...options?.seo,
    },
  });

  const previewSeo = extractSeoMetadata({
    bodyHtml: bodyHtmlWithSprite,
    themeColor,
    overrides: {
      favicon: faviconDataUri,
      ...options?.seo,
    },
  });

  const html = buildProductionHtml({
    bodyHtml: productionBodyHtml,
    fontTags: productionFontTags,
    compiledCss: css,
    seo,
    spriteContainer,
    usesTailwind,
    usesSwiper,
    usesPlyr,
  });

  const previewJs = buildProductionJs(effectiveRawJs);
  const js = buildProductionJs(
    effectiveRawJs.replace(/(['"])\/vendor\//g, "$1assets/vendor/"),
  );

  const previewDoc = buildPreviewDoc({
    bodyHtml: bodyHtmlWithSprite,
    fontTags: optimizedFontTags,
    css: previewCss,
    js: previewJs,
    seo: previewSeo,
    spriteContainer,
    usesTailwind,
    usesSwiper,
    usesPlyr,
  });

  const enc = (s: string) => new TextEncoder().encode(s).length;
  const lines = (s: string) => (s.trim() ? s.split("\n").length : 0);
  const assetsBytes = allAssets.reduce((sum, a) => sum + a.size, 0);

  return {
    html,
    css,
    js,
    previewDoc,
    spriteContainer,
    assets: allAssets,
    stats: {
      htmlBytes: enc(html),
      cssBytes: enc(css),
      jsBytes: enc(js),
      assetsBytes,
      assetsCount: allAssets.length,
      htmlLines: lines(html),
      cssLines: lines(css),
      jsLines: lines(js),
      cssRulesKept: purgeResult.kept,
      cssRulesRemoved: purgeResult.removed,
    },
  };
}