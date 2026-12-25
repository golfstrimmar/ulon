import {
  escapeRegex,
  extractClassSnippet,
  updateNestedSnippetInClass,
  updateClassInGlobalScss,
} from "@/lib/scssCompiler";
import { splitTopLevelCssBlocks } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import { replaceRootInScss } from "@/app/plaza/components/CanvasArea/components/ModalTokens/tokensModel";

/**
 * 🔹 Извлекает блок :root из SCSS, если он содержит переменные
 */
export function extractRelatedRootSnippet(
  scss: string,
  _classNames: string[],
): string | null {
  if (!scss) return null;
  const rootMatch = scss.match(/:root\s*\{([\s\S]*?)\}/i);
  if (!rootMatch) return null;

  const lines = rootMatch[1].split("\n");
  const relevantLines = lines.filter((l) => {
    const trimmed = l.trim();
    if (!trimmed || trimmed.startsWith("/*") || trimmed.startsWith("//"))
      return false;
    return true;
  });

  if (relevantLines.length === 0) return null;
  return `:root {\n${relevantLines
    .map((l) => (l.startsWith("  ") ? l : `  ${l.trim()}`))
    .join("\n")}\n}`;
}

/**
 * 🔹 Собирает базовый BEM-блок и все связанные элементы (.block__... и .block--...)
 */
export function collectRelatedBemClasses(
  baseClasses: string[],
  scss: string,
): string[] {
  const result = new Set<string>();
  for (const raw of baseClasses) {
    const cls = raw.trim().replace(/^\./, "");
    if (!cls) continue;
    result.add(cls);

    const parts = cls.split("__");
    const blockName = parts[0];
    if (blockName) {
      result.add(blockName);

      const escaped = escapeRegex(blockName);
      const relatedRegex = new RegExp(
        `(^|\\n)\\.(${escaped}[a-zA-Z0-9_-]+)\\s*\\{`,
        "g",
      );
      let m: RegExpExecArray | null;
      while ((m = relatedRegex.exec(scss)) !== null) {
        result.add(m[2]);
      }
    }
  }
  return Array.from(result);
}

/**
 * 🔹 Extracts snippet with fallback to inline style if SCSS block is empty
 */
export function getSnippetWithFallback(
  cls: string | null,
  scss: string,
  fallbackStyle?: string,
): string {
  if (!cls) return "";
  const extracted = extractClassSnippet(scss, cls);
  const isEmpty =
    !extracted ||
    extracted.trim() === `.${cls} {\n  \n}` ||
    extracted.trim() === `.${cls} {}` ||
    extracted.trim() === `.${cls} {\n}`;

  if (isEmpty && fallbackStyle && fallbackStyle.trim()) {
    const trimmed = fallbackStyle.trim();
    if (trimmed.includes("{")) {
      return `.${cls} {\n  ${trimmed.split("\n").join("\n  ")}\n}`;
    }
    const formatted = trimmed
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `  ${s};`)
      .join("\n");
    if (formatted) {
      return `.${cls} {\n${formatted}\n}`;
    }
  }

  return extracted;
}

/**
 * 🔹 Собирает SCSS-блоки только для классов, которые реально принадлежат кликнутой ноде
 */
export function buildAllClassesSnippet(
  classes: string[],
  scss: string,
  fallbackStyle?: string,
): string {
  const ownClasses = Array.from(
    new Set(classes.map((c) => c.trim().replace(/^\./, "")).filter(Boolean)),
  );
  if (ownClasses.length === 0) return "";

  const snippets: string[] = [];

  for (let i = 0; i < ownClasses.length; i++) {
    const cls = ownClasses[i];
    const fb = i === 0 ? fallbackStyle : undefined;
    const s = getSnippetWithFallback(cls, scss, fb);
    if (s && !snippets.includes(s)) {
      snippets.push(s);
    }
  }

  return snippets.join("\n\n");
}

/**
 * 🔹 Guarantees that code is wrapped inside .className { ... } selector
 */
export function ensureSelectorWrapper(className: string, code: string): string {
  const cls = className.trim().replace(/^\./, "");
  const trimmed = (code || "").trim();
  if (!cls) return trimmed;
  if (!trimmed) return `.${cls} {\n  \n}`;

  const escaped = escapeRegex(cls);
  const regex = new RegExp(`^\\.${escaped}(?![a-zA-Z0-9_.-])`);
  if (regex.test(trimmed)) {
    return trimmed;
  }

  return `.${cls} {\n  ${trimmed
    .split("\n")
    .map((l) => (l.trim() ? `  ${l}` : ""))
    .join("\n")}\n}`;
}

/**
 * 🔹 Updates global SCSS from multi-class editor text
 */
export function updateGlobalScssFromMultiClass(
  currentGlobalScss: string,
  multiClassText: string,
  nodeClasses: string[],
): string {
  let nextScss = currentGlobalScss;
  const blocks = splitTopLevelCssBlocks(multiClassText);
  const processedClasses = new Set<string>();

  const cleanNodeClasses = nodeClasses
    .map((c) => c.trim().replace(/^\./, ""))
    .filter(Boolean);

  for (const block of blocks) {
    const norm = block.selector.replace(/\s+/g, " ").trim();
    if (norm === ":root" || norm.startsWith(":root")) {
      nextScss = replaceRootInScss(nextScss, block.full);
      continue;
    }

    let targetClass: string | null = null;
    if (block.classes.length > 0) {
      targetClass =
        block.classes.find((c) => cleanNodeClasses.includes(c)) ||
        block.classes[0];
    } else if (block.selector.startsWith(".")) {
      targetClass = block.selector.replace(/^\./, "").trim();
    }

    if (targetClass) {
      processedClasses.add(targetClass);
      nextScss = updateClassInGlobalScss(nextScss, targetClass, block.full);
    }
  }

  for (const rawCls of nodeClasses) {
    const cls = rawCls.trim().replace(/^\./, "");
    if (!cls || processedClasses.has(cls)) continue;
    const escaped = cls.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const exactClassRegex = new RegExp(`\\.${escaped}(?![a-zA-Z0-9_-])`);
    if (!exactClassRegex.test(multiClassText)) {
      nextScss = updateClassInGlobalScss(nextScss, cls, "");
    }
  }

  return nextScss;
}

/**
 * 🔹 Извлекает из сниппета только верхнеуровневые CSS-свойства (вне вложенных блоков { ... })
 */
function extractTopLevelPropertyNames(snippet: string): {
  names: string[];
  topLevelDeclarations: string[];
} {
  const names: string[] = [];
  const topLevelDeclarations: string[] = [];

  let depth = 0;
  let declStart = 0;
  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let inLineComment = false;

  const pushDecl = (raw: string) => {
    const clean = raw.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (!clean || clean.startsWith("//")) return;
    const colonIdx = clean.indexOf(":");
    if (colonIdx === -1) return;
    const prop = clean.slice(0, colonIdx).trim().toLowerCase();
    if (/^[a-z-][a-z0-9_-]*$/.test(prop)) {
      names.push(prop);
      topLevelDeclarations.push(clean);
    }
  };

  for (let i = 0; i < snippet.length; i++) {
    const ch = snippet[i];
    const next = snippet[i + 1];

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === "\\" && next) i++;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === "\\" && next) i++;
      else if (ch === '"') inDouble = false;
      continue;
    }

    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "/" && next === "/") {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }

    if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0) declStart = i + 1;
    } else if (ch === ";" && depth === 0) {
      pushDecl(snippet.slice(declStart, i));
      declStart = i + 1;
    }
  }

  if (depth === 0 && declStart < snippet.length) {
    pushDecl(snippet.slice(declStart));
  }

  return { names, topLevelDeclarations };
}

/**
 * 🔹 Cleans mutually exclusive and conflicting CSS properties:
 * - padding vs padding-top/bottom/left/right
 * - margin vs margin-top/bottom/left/right
 * - gap vs row-gap/column-gap
 * - grid vs flex properties
 */
export function cleanConflictingProperties(
  existingCss: string,
  newSnippet: string,
): string {
  const { names: newPropertyNames, topLevelDeclarations } =
    extractTopLevelPropertyNames(newSnippet);

  if (newPropertyNames.includes("padding")) {
    newPropertyNames.push(
      "padding-top",
      "padding-right",
      "padding-bottom",
      "padding-left",
    );
  }

  if (newPropertyNames.includes("margin")) {
    newPropertyNames.push(
      "margin-top",
      "margin-right",
      "margin-bottom",
      "margin-left",
    );
  }

  if (newPropertyNames.some((p) => p.startsWith("padding-"))) {
    newPropertyNames.push("padding");
  }

  if (newPropertyNames.some((p) => p.startsWith("margin-"))) {
    newPropertyNames.push("margin");
  }

  if (newPropertyNames.includes("border")) {
    newPropertyNames.push(
      "border-top",
      "border-right",
      "border-bottom",
      "border-left",
      "border-width",
      "border-style",
      "border-color",
    );
  }

  if (
    newPropertyNames.some((p) =>
      ["border-top", "border-right", "border-bottom", "border-left"].includes(
        p,
      ),
    )
  ) {
    newPropertyNames.push("border");
  }

  if (newPropertyNames.includes("gap")) {
    newPropertyNames.push("row-gap", "column-gap");
  }

  if (
    newPropertyNames.includes("row-gap") ||
    newPropertyNames.includes("column-gap")
  ) {
    newPropertyNames.push("gap");
  }

  if (topLevelDeclarations.some((d) => /^display\s*:\s*grid$/i.test(d))) {
    newPropertyNames.push("flex-direction", "flex-wrap");
  }

  if (topLevelDeclarations.some((d) => /^display\s*:\s*flex$/i.test(d))) {
    newPropertyNames.push(
      "grid-template-columns",
      "grid-template-rows",
      "grid-auto-flow",
    );
  }

  const hasOuterWrapper = /^\s*\./.test(existingCss);
  const targetDepth = hasOuterWrapper ? 1 : 0;
  let braceDepth = 0;

  const filteredLines = existingCss.split("\n").filter((line) => {
    const trimmed = line.trim();
    const openBraces = (trimmed.match(/\{/g) || []).length;
    const closeBraces = (trimmed.match(/\}/g) || []).length;
    const currentDepth = braceDepth;
    braceDepth = Math.max(0, braceDepth + openBraces - closeBraces);

    if (openBraces > 0 || closeBraces > 0 || currentDepth !== targetDepth) {
      return true;
    }

    if (!trimmed || trimmed.startsWith("/*") || trimmed.startsWith("//")) {
      return true;
    }

    const colonIndex = trimmed.indexOf(":");
    if (colonIndex !== -1) {
      const propName = trimmed.slice(0, colonIndex).trim().toLowerCase();
      if (newPropertyNames.includes(propName)) {
        return false;
      }
    }
    return true;
  });

  return filteredLines.join("\n");
}

/**
 * 🔹 Applies a CSS/SCSS snippet (rules, pseudo-elements, @media) to the current class body
 */
export function applySnippetToClassCss(
  className: string,
  currentCssText: string,
  snippetCss: string,
): string {
  let text = currentCssText.trim();
  const trimmedSnippet = snippetCss.trim();

  // 1. Full class replacement
  if (trimmedSnippet.startsWith(`.${className}`)) {
    return trimmedSnippet;
  }

  // 2. Pseudo-selectors (&:hover, &:before) or media queries (@media ...)
  if (trimmedSnippet.startsWith("&") || trimmedSnippet.startsWith("@media")) {
    let nestedSelector: string | null = null;
    if (trimmedSnippet.startsWith("&")) {
      const match = trimmedSnippet.match(/^(&[:a-zA-Z0-9_()-]+)/);
      nestedSelector = match ? match[1] : null;
    } else if (trimmedSnippet.startsWith("@media")) {
      const match = trimmedSnippet.match(/^(@media[^{]+)/);
      nestedSelector = match ? match[1].trim() : null;
    }

    if (
      !text ||
      text === `.${className} {\n  \n}` ||
      text === `.${className} {}`
    ) {
      return `.${className} {\n  ${trimmedSnippet.split("\n").join("\n  ")}\n}`;
    }

    if (nestedSelector) {
      return updateNestedSnippetInClass(text, nestedSelector, trimmedSnippet);
    }

    const lastBraceIndex = text.lastIndexOf("}");
    if (lastBraceIndex !== -1) {
      const before = text.slice(0, lastBraceIndex).trimEnd();
      return `${before}\n\n  ${trimmedSnippet.split("\n").join("\n  ")}\n}`;
    }
    return `${text}\n  ${trimmedSnippet}`;
  }

  // 3. Regular CSS properties (remove conflicts, append cleanly)
  if (text) {
    text = cleanConflictingProperties(text, snippetCss);
  }

  if (
    !text ||
    text === `.${className} {\n  \n}` ||
    text === `.${className} {}`
  ) {
    return `.${className} {\n  ${snippetCss}\n}`;
  }

  if (text.endsWith("}")) {
    const lastBraceIndex = text.lastIndexOf("}");
    const before = text.slice(0, lastBraceIndex).trimEnd();
    return `${before}\n  ${snippetCss.split("\n").join("\n  ")}\n}`;
  }

  return `${text}\n  ${snippetCss}`;
}
