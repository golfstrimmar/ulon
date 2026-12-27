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

export interface BuildOptions {
  purge?: boolean;
  dedup?: boolean;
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
    assetsBytes: number;
    assetsCount: number;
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
   ОПТИМИЗАЦИЯ ШРИФТОВ (GOOGLE FONTS + @font-face)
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

function buildProductionHtml({
  bodyHtml,
  fontTags,
  compiledCss,
  spriteContainer = "",
  usesTailwind = false,
  usesSwiper = false,
  usesPlyr = false,
}: {
  bodyHtml: string;
  fontTags: string[];
  compiledCss: string;
  spriteContainer?: string;
  usesTailwind?: boolean;
  usesSwiper?: boolean;
  usesPlyr?: boolean;
}): string {
  const fontsHtml = fontTags.join("\n  ");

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
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${tailwindHeadHtml}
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
  spriteContainer = "",
  usesTailwind = false,
  usesSwiper = false,
  usesPlyr = false,
}: {
  bodyHtml: string;
  fontTags: string[];
  css: string;
  js: string;
  spriteContainer?: string;
  usesTailwind?: boolean;
  usesSwiper?: boolean;
  usesPlyr?: boolean;
}): string {
  const fontsHtml = fontTags.join("\n  ");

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
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${tailwindHeadHtml}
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
  _options?: BuildOptions,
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
    productionCss: css,
    assets: imageAssets,
  } = await extractAndProcessAssets(bodyHtmlWithSprite, previewCss);

  const usedFontFamilies = extractUsedFontFamilies(css, productionBodyHtml);
  const optimizedFontTags = optimizeFontEntries(fontEntries, usedFontFamilies);

  const usesTailwind = detectTailwindUsage(
    productionBodyHtml,
    css,
    effectiveRawJs,
  );

  const allAssets: BundleAsset[] = [...imageAssets];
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

  const html = buildProductionHtml({
    bodyHtml: productionBodyHtml,
    fontTags: optimizedFontTags,
    compiledCss: css,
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
