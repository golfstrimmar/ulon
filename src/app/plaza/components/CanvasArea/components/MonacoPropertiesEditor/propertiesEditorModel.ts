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

type BodyItem =
  | { kind: "decl"; prop: string; val: string; raw: string }
  | { kind: "block"; selector: string; raw: string }
  | { kind: "comment"; raw: string };

function parseClassBodyItems(body: string): BodyItem[] {
  const items: BodyItem[] = [];
  const len = body.length;
  let depth = 0;
  let parenDepth = 0;
  let start = 0;
  let blockStart = 0;
  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let inLineComment = false;

  const pushDecl = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    if (trimmed.startsWith("/*") || trimmed.startsWith("//")) {
      items.push({ kind: "comment", raw: trimmed });
      return;
    }
    const cleanForColon = trimmed.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (!cleanForColon) return;
    if (cleanForColon.startsWith("@")) {
      items.push({
        kind: "comment",
        raw: trimmed.endsWith(";") ? trimmed : `${trimmed};`,
      });
      return;
    }
    const colonIdx = cleanForColon.indexOf(":");
    if (colonIdx === -1) return;
    const prop = cleanForColon.slice(0, colonIdx).trim().toLowerCase();
    const val = cleanForColon
      .slice(colonIdx + 1)
      .trim()
      .replace(/;$/, "")
      .trim();
    if (/^(?:--[a-z0-9_-]+|[a-z-][a-z0-9_-]*)$/i.test(prop) && val) {
      items.push({ kind: "decl", prop, val, raw: `${prop}: ${val};` });
    }
  };

  for (let i = 0; i < len; i++) {
    const ch = body[i];
    const next = body[i + 1];

    if (inLineComment) {
      if (ch === "\n") {
        if (depth === 0) {
          const comment = body.slice(start, i).trim();
          if (comment) items.push({ kind: "comment", raw: comment });
          start = i + 1;
          blockStart = i + 1;
        }
        inLineComment = false;
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i++;
        if (depth === 0) {
          const comment = body.slice(start, i + 1).trim();
          if (comment) items.push({ kind: "comment", raw: comment });
          start = i + 1;
          blockStart = i + 1;
        }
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
      if (depth === 0 && parenDepth === 0) {
        const before = body.slice(start, i).trim();
        if (before) pushDecl(before);
        start = i;
      }
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "/" && next === "/") {
      if (depth === 0 && parenDepth === 0) {
        const before = body.slice(start, i).trim();
        if (before) pushDecl(before);
        start = i;
      }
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
    if (ch === "(" && depth === 0) {
      parenDepth++;
      continue;
    }
    if (ch === ")" && depth === 0) {
      parenDepth = Math.max(0, parenDepth - 1);
      continue;
    }

    if (ch === ";" && depth === 0 && parenDepth === 0) {
      pushDecl(body.slice(start, i));
      start = i + 1;
      blockStart = i + 1;
    } else if (ch === "{") {
      if (depth === 0) {
        blockStart = start;
      }
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0) {
        const fullBlock = body.slice(blockStart, i + 1).trim();
        const openIdx = fullBlock.indexOf("{");
        const selector =
          openIdx !== -1 ? fullBlock.slice(0, openIdx).trim() : "";
        if (fullBlock) {
          items.push({ kind: "block", selector, raw: fullBlock });
        }
        start = i + 1;
        blockStart = i + 1;
      }
    }
  }

  if (depth === 0 && start < len) {
    pushDecl(body.slice(start));
  }

  return items;
}

function getConflictingPropNames(prop: string, val: string): Set<string> {
  const conflicts = new Set<string>();

  if (prop === "padding") {
    conflicts.add("padding-top");
    conflicts.add("padding-right");
    conflicts.add("padding-bottom");
    conflicts.add("padding-left");
  } else if (prop.startsWith("padding-")) {
    conflicts.add("padding");
  } else if (prop === "margin") {
    conflicts.add("margin-top");
    conflicts.add("margin-right");
    conflicts.add("margin-bottom");
    conflicts.add("margin-left");
  } else if (prop.startsWith("margin-")) {
    conflicts.add("margin");
  } else if (prop === "border") {
    conflicts.add("border-top");
    conflicts.add("border-right");
    conflicts.add("border-bottom");
    conflicts.add("border-left");
    conflicts.add("border-width");
    conflicts.add("border-style");
    conflicts.add("border-color");
  } else if (
    prop === "border-top" ||
    prop === "border-right" ||
    prop === "border-bottom" ||
    prop === "border-left"
  ) {
    conflicts.add("border");
  } else if (prop === "gap") {
    conflicts.add("row-gap");
    conflicts.add("column-gap");
  } else if (prop === "row-gap" || prop === "column-gap") {
    conflicts.add("gap");
  } else if (prop === "background") {
    conflicts.add("background-color");
    conflicts.add("background-image");
    conflicts.add("background-position");
    conflicts.add("background-size");
    conflicts.add("background-repeat");
    conflicts.add("background-attachment");
    conflicts.add("background-origin");
    conflicts.add("background-clip");
  } else if (prop === "background-color") {
    conflicts.add("background");
  } else if (prop === "backdrop-filter") {
    conflicts.add("-webkit-backdrop-filter");
  } else if (prop === "-webkit-backdrop-filter") {
    conflicts.add("backdrop-filter");
  } else if (prop === "display" && /^grid$/i.test(val)) {
    conflicts.add("flex-direction");
    conflicts.add("flex-wrap");
  } else if (prop === "display" && /^flex$/i.test(val)) {
    conflicts.add("grid-template-columns");
    conflicts.add("grid-template-rows");
    conflicts.add("grid-auto-flow");
  }

  return conflicts;
}

function unwrapOuterClassBody(
  cssText: string,
  className?: string,
): { header: string | null; body: string } {
  const trimmed = cssText.trim();
  if (!trimmed) return { header: null, body: "" };

  const selectorMatch = className
    ? trimmed.match(
        new RegExp(`^(\\.${escapeRegex(className)}(?![a-zA-Z0-9_-])[^{]*)\\{`),
      )
    : trimmed.match(/^(\.[a-zA-Z0-9_-][^{]*)\{/);

  if (!selectorMatch) {
    return { header: null, body: trimmed };
  }

  const openIdx = trimmed.indexOf("{");
  const closeIdx = trimmed.lastIndexOf("}");
  if (openIdx === -1 || closeIdx <= openIdx) {
    return { header: null, body: trimmed };
  }

  return {
    header: trimmed.slice(0, openIdx).trim(),
    body: trimmed.slice(openIdx + 1, closeIdx),
  };
}

function serializeBodyItems(items: BodyItem[]): string {
  return items
    .map((item) => {
      if (item.kind === "decl") {
        return `  ${item.raw}`;
      }
      const lines = item.raw.split("\n");
      return lines
        .map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return "";
          if (idx === 0) return `  ${trimmed}`;
          if (idx === lines.length - 1 && trimmed === "}") return "  }";
          if (line.startsWith("    ")) return line.trimEnd();
          if (line.startsWith("  ")) return `  ${line.trimEnd()}`;
          return `    ${trimmed}`;
        })
        .filter(Boolean)
        .join("\n");
    })
    .filter(Boolean)
    .join("\n");
}

/**
 * 🔹 Обновляет/вставляет CSS-свойства внутри тела блока по имени свойства (на месте старого),
 * корректно заменяя конфликтующие shorthand/longhand свойства и префиксы.
 */
export function upsertDeclarationsInBody(
  existingBody: string,
  snippetBody: string,
): string {
  const items = parseClassBodyItems(existingBody);
  const incomingItems = parseClassBodyItems(snippetBody);

  for (const inc of incomingItems) {
    if (inc.kind === "decl") {
      const conflicts = getConflictingPropNames(inc.prop, inc.val);
      const isInitialReset = inc.val.toLowerCase() === "initial";

      if (inc.prop === "animation") {
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (it.kind === "block" && /^@keyframes\s+ulon/i.test(it.selector)) {
            const kfName = it.selector.replace(/^@keyframes\s+/i, "").trim();
            if (!inc.val.includes(kfName)) {
              items.splice(i, 1);
            }
          }
        }
      }

      let insertAnchorIdx = -1;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.kind === "decl" && conflicts.has(it.prop)) {
          insertAnchorIdx = i;
          items.splice(i, 1);
        }
      }

      let replaced = false;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.kind === "decl" && it.prop === inc.prop) {
          if (isInitialReset) {
            items.splice(i, 1);
            i--;
            replaced = true;
          } else if (!replaced) {
            items[i] = { ...inc };
            replaced = true;
          } else {
            items.splice(i, 1);
            i--;
          }
        }
      }

      if (!replaced && !isInitialReset) {
        if (insertAnchorIdx !== -1 && insertAnchorIdx <= items.length) {
          items.splice(insertAnchorIdx, 0, { ...inc });
        } else {
          const firstBlockIdx = items.findIndex((it) => it.kind === "block");
          if (firstBlockIdx !== -1) {
            items.splice(firstBlockIdx, 0, { ...inc });
          } else {
            items.push({ ...inc });
          }
        }
      }
    } else if (inc.kind === "block") {
      const normSel = inc.selector.replace(/\s+/g, " ").trim();
      const existingIdx = items.findIndex(
        (it) =>
          it.kind === "block" &&
          it.selector.replace(/\s+/g, " ").trim() === normSel,
      );

      if (existingIdx !== -1) {
        const existingBlock = items[existingIdx];
        if (
          existingBlock.kind === "block" &&
          !normSel.startsWith("@keyframes")
        ) {
          const exOpen = existingBlock.raw.indexOf("{");
          const exClose = existingBlock.raw.lastIndexOf("}");
          const inOpen = inc.raw.indexOf("{");
          const inClose = inc.raw.lastIndexOf("}");
          if (
            exOpen !== -1 &&
            exClose > exOpen &&
            inOpen !== -1 &&
            inClose > inOpen
          ) {
            const mergedInner = upsertDeclarationsInBody(
              existingBlock.raw.slice(exOpen + 1, exClose),
              inc.raw.slice(inOpen + 1, inClose),
            );
            items[existingIdx] = {
              kind: "block",
              selector: inc.selector,
              raw: `${inc.selector} {\n${mergedInner}\n}`,
            };
            continue;
          }
        }
        items[existingIdx] = { ...inc };
      } else {
        items.push({ ...inc });
      }
    }
  }

  return serializeBodyItems(items);
}

/**
 * 🔹 Cleans mutually exclusive and conflicting CSS properties:
 * - padding vs padding-top/bottom/left/right
 * - margin vs margin-top/bottom/left/right
 * - gap vs row-gap/column-gap
 * - backdrop-filter vs -webkit-backdrop-filter
 * - grid vs flex properties
 */
export function cleanConflictingProperties(
  existingCss: string,
  newSnippet: string,
): string {
  const incomingDecls = parseClassBodyItems(newSnippet).filter(
    (it): it is Extract<BodyItem, { kind: "decl" }> => it.kind === "decl",
  );
  if (incomingDecls.length === 0) return existingCss;

  const toRemove = new Set<string>();
  for (const d of incomingDecls) {
    toRemove.add(d.prop);
    for (const c of getConflictingPropNames(d.prop, d.val)) {
      toRemove.add(c);
    }
  }

  const { header, body } = unwrapOuterClassBody(existingCss);
  const filtered = parseClassBodyItems(body).filter(
    (it) => it.kind !== "decl" || !toRemove.has(it.prop),
  );
  const serialized = serializeBodyItems(filtered);

  return header ? `${header} {\n${serialized}\n}` : serialized;
}

/**
 * 🔹 Applies a CSS/SCSS snippet (rules, pseudo-elements, @media) to the current class body
 */
export function applySnippetToClassCss(
  className: string,
  currentCssText: string,
  snippetCss: string,
): string {
  const text = currentCssText.trim();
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

  // 3. Regular CSS properties (ищем по имени свойства и обновляем на месте)
  const { body } = unwrapOuterClassBody(text, className);
  const nextBody = upsertDeclarationsInBody(body, trimmedSnippet);
  return nextBody
    ? `.${className} {\n${nextBody}\n}`
    : `.${className} {\n  \n}`;
}
