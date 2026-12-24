import type { HtmlNode } from "@/types/HtmlNode";
import { generateNodeKey } from "@/store/htmlTree";
import {
  isEmptyScssRuleBlock,
  updateClassInGlobalScss,
} from "@/lib/scssCompiler";

const SHARED_NON_EXTRACT_CLASSES = new Set([
  "svg-wrapper",
  "is",
  "swiper",
  "swiper-wrapper",
  "swiper-slide",
  "swiper-button-prev",
  "swiper-button-next",
  "swiper-pagination",
  "relative",
  "absolute",
  "fixed",
  "sticky",
  "block",
  "inline-block",
  "inline-flex",
  "hidden",
]);

function isNonExtractableClass(cls: string): boolean {
  if (!cls || cls.includes(":")) return true;
  if (SHARED_NON_EXTRACT_CLASSES.has(cls)) return true;
  if (
    cls.startsWith("flex") ||
    cls.startsWith("grid") ||
    cls.startsWith("items-") ||
    cls.startsWith("justify-") ||
    cls.startsWith("gap-")
  ) {
    return true;
  }
  return false;
}

export function sanitizeCssBody(css: string): string {
  return css.replace(/\}\s*;/g, "}").trim();
}

export function extractStylesAndScriptsFromNodes(nodes: HtmlNode[]): {
  cleanNodes: HtmlNode[];
  extractedScss: string;
  extractedScripts: { name: string; code: string }[];
} {
  const extractedRules: string[] = [];
  const extractedScripts: { name: string; code: string }[] = [];

  function processNode(node: HtmlNode): HtmlNode | null {
    const key = node._key || generateNodeKey();
    const tag = (node.tag || "div").toLowerCase();
    const classList = (node.class || "").split(/\s+/).filter(Boolean);

    if (tag === "script") {
      const code = (node.text || "").trim();
      if (code) {
        const componentMatch = /\/\*\s*@component:\s*\.?([a-zA-Z0-9_-]+)/.exec(
          code,
        );
        const scriptName = componentMatch
          ? componentMatch[1]
          : classList[0] || `${tag}-script`;
        extractedScripts.push({ name: scriptName, code });
      }
      return null;
    }

    if (tag === "style") {
      const css = (node.text || "").trim();
      if (css) {
        extractedRules.push(css);
      }
      return null;
    }

    const anyNode = node as any;
    const directScript = anyNode.script || anyNode.js;
    if (typeof directScript === "string" && directScript.trim()) {
      const code = directScript.trim();
      const componentMatch = /\/\*\s*@component:\s*\.?([a-zA-Z0-9_-]+)/.exec(
        code,
      );
      const scriptName = componentMatch
        ? componentMatch[1]
        : classList[0] || `${tag}-script`;
      extractedScripts.push({ name: scriptName, code });
    }

    let keepInlineStyle = false;
    let remainingInlineStyle = "";

    if (node.style && node.style.trim()) {
      let cleanBody = node.style.trim();

      const rootRegex = /:root\s*\{[\s\S]*?\}/gi;
      let rootMatch: RegExpExecArray | null;
      while ((rootMatch = rootRegex.exec(cleanBody)) !== null) {
        extractedRules.push(rootMatch[0].trim());
      }
      cleanBody = cleanBody.replace(rootRegex, "").trim();

      if (cleanBody) {
        let targetClass = classList.find((c) => !isNonExtractableClass(c));

        if (!targetClass && cleanBody.includes("{")) {
          const safeSuffix =
            key.replace(/[^a-zA-Z0-9]/g, "").slice(-10) ||
            Math.random().toString(36).slice(2, 8);
          targetClass = `el-${safeSuffix}`;
          classList.unshift(targetClass);
        }

        if (targetClass) {
          if (cleanBody.startsWith(`.${targetClass}`)) {
            extractedRules.push(cleanBody);
          } else {
            extractedRules.push(`.${targetClass} {\n  ${cleanBody}\n}`);
          }
        } else {
          keepInlineStyle = true;
          remainingInlineStyle = cleanBody;
        }
      }
    }

    let processedChildren: HtmlNode[] = [];
    if (Array.isArray(node.children)) {
      processedChildren = node.children
        .map(processNode)
        .filter(Boolean) as HtmlNode[];
    }

    const cleaned: any = {
      ...node,
      _key: key,
      class: classList.length > 0 ? classList.join(" ") : undefined,
      children: processedChildren,
    };
    if (keepInlineStyle && remainingInlineStyle) {
      cleaned.style = remainingInlineStyle;
    } else {
      delete cleaned.style;
    }
    delete cleaned.script;
    delete cleaned.js;

    return cleaned;
  }

  const cleanNodes = nodes.map(processNode).filter(Boolean) as HtmlNode[];

  return {
    cleanNodes,
    extractedScss: extractedRules.join("\n\n"),
    extractedScripts,
  };
}

export function splitTopLevelCssBlocks(scss: string): {
  selector: string;
  full: string;
  classes: string[];
}[] {
  const blocks: { selector: string; full: string; classes: string[] }[] = [];
  let depth = 0;
  let selector = "";
  let startIdx = 0;
  const len = scss.length;

  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let inLineComment = false;

  for (let i = 0; i < len; i++) {
    const char = scss[i];
    const nextChar = scss[i + 1];

    if (inLineComment) {
      if (char === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (char === "*" && nextChar === "/") {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (char === "\\" && nextChar) {
        i++;
      } else if (char === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (char === "\\" && nextChar) {
        i++;
      } else if (char === '"') {
        inDouble = false;
      }
      continue;
    }

    if (char === "/" && nextChar === "*") {
      inBlockComment = true;
      i++;
      continue;
    }
    if (char === "/" && nextChar === "/") {
      inLineComment = true;
      i++;
      continue;
    }
    if (char === "'") {
      inSingle = true;
      continue;
    }
    if (char === '"') {
      inDouble = true;
      continue;
    }

    if (char === "{") {
      if (depth === 0) {
        selector = scss
          .slice(startIdx, i)
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .trim();
      }
      depth++;
    } else if (char === "}") {
      depth--;
      if (depth === 0) {
        const full = scss.slice(startIdx, i + 1).trim();
        const classes: string[] = [];
        const classRegex = /\.([a-zA-Z0-9_-]+)/g;
        let m: RegExpExecArray | null;
        while ((m = classRegex.exec(selector)) !== null) {
          classes.push(m[1]);
        }
        blocks.push({ selector, full, classes });
        startIdx = i + 1;
        selector = "";
      }
    }
  }

  const remainder = scss.slice(startIdx).trim();
  if (remainder) {
    blocks.push({ selector: remainder, full: remainder, classes: [] });
  }

  return blocks;
}

function mergeTwoRootBlocks(
  existingRoot: string,
  incomingRoot: string,
): string {
  const innerMatch = incomingRoot.match(/:root\s*\{([\s\S]*?)\}/i);
  if (!innerMatch) return existingRoot;

  let merged = existingRoot;
  const lines = innerMatch[1].split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("/*") || line.startsWith("//")) continue;
    const m = line.match(/^(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);?/);
    if (!m) continue;
    const name = m[1].trim();
    const val = m[2].trim();
    const escaped = name.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    const propRegex = new RegExp(`(${escaped}\\s*:\\s*)([^;]+)(;)`, "i");
    if (propRegex.test(merged)) {
      merged = merged.replace(propRegex, `$1${val}$3`);
    } else {
      merged = merged.replace(/\}\s*$/, `  ${name}: ${val};\n}`);
    }
  }
  return merged;
}

export function mergeScssWithoutDuplicates(
  currentScss: string,
  incomingScss: string,
): string {
  const nonEmptyCurrent = splitTopLevelCssBlocks(currentScss)
    .filter((b) => !isEmptyScssRuleBlock(b.full))
    .map((b) => b.full)
    .join("\n\n");

  if (!incomingScss.trim()) return nonEmptyCurrent;
  if (!nonEmptyCurrent.trim()) {
    return splitTopLevelCssBlocks(incomingScss)
      .filter((b) => !isEmptyScssRuleBlock(b.full))
      .map((b) => b.full)
      .join("\n\n");
  }

  const currentBlocks = splitTopLevelCssBlocks(nonEmptyCurrent);
  const existingSelectors = new Set<string>();
  const existingRules = new Set<string>();

  for (const block of currentBlocks) {
    existingRules.add(block.full);
    const norm = block.selector.replace(/\s+/g, " ").trim();
    if (norm) existingSelectors.add(norm);
  }

  const incomingBlocks = splitTopLevelCssBlocks(incomingScss);
  let result = nonEmptyCurrent.trim();

  for (const block of incomingBlocks) {
    if (isEmptyScssRuleBlock(block.full)) continue;
    if (existingRules.has(block.full)) continue;

    const norm = block.selector.replace(/\s+/g, " ").trim();
    if (norm === ":root") {
      const existingRootMatch = result.match(/:root\s*\{[\s\S]*?\}/i);
      if (existingRootMatch) {
        const mergedRoot = mergeTwoRootBlocks(existingRootMatch[0], block.full);
        result = result.replace(existingRootMatch[0], mergedRoot);
      } else {
        result = `${block.full}\n\n${result}`;
      }
      existingRules.add(block.full);
      continue;
    }

    if (norm && !norm.startsWith("@font-face") && existingSelectors.has(norm)) {
      // Не перезаписываем настроенный пользователем .container и не ломаем составные селекторы
      if (norm === ".container") {
        continue;
      }

      if (!existingRules.has(block.full) && /^\.[a-zA-Z0-9_-]+$/.test(norm)) {
        const cls = norm.slice(1);
        result = updateClassInGlobalScss(result, cls, block.full);
        existingRules.add(block.full);
      }
      continue;
    }

    if (block.classes.length > 0 || !result.includes(block.full)) {
      result = result ? `${result}\n\n${block.full}` : block.full;
      if (norm) existingSelectors.add(norm);
      existingRules.add(block.full);
    }
  }

  return result.trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function mergeScriptsWithoutDuplicates(
  currentBundle: string,
  incomingScripts: { name: string; code: string }[],
): string {
  if (!incomingScripts || incomingScripts.length === 0) return currentBundle;

  let result = (currentBundle || "").trim();

  for (const script of incomingScripts) {
    const name = script.name.trim();
    const safeName = escapeRegExp(name);
    const cleanCode = script.code
      .replace(/\/\*\s*@component:\s*.*?\*\//g, "")
      .replace(/\/\*\s*@end:\s*.*?\*\//g, "")
      .trim();

    if (!cleanCode) continue;

    const blockRegex = new RegExp(
      `\\/\\*\\s*@component:\\s*${safeName}\\s*\\*\\/[\\s\\S]*?\\/\\*\\s*@end:\\s*${safeName}\\s*\\*\\/`,
      "g",
    );

    const formattedBlock = `/* @component: ${name} */\n${cleanCode}\n/* @end: ${name} */`;

    if (blockRegex.test(result)) {
      const existingMatch = result.match(blockRegex);
      if (existingMatch && existingMatch[0].trim() === formattedBlock.trim()) {
        continue;
      }
      result = result.replace(blockRegex, formattedBlock);
    } else {
      result = result ? `${result}\n\n${formattedBlock}` : formattedBlock;
    }
  }

  return result.trim();
}
