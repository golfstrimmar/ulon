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

const PRESERVED_EMPTY_EXACT_CLASSES = new Set([
  "active",
  "container",
  "is",
  "svg-wrapper",
  "svg-node-wrapper",
  "svg-select",
  "swiper",
  "swiper-wrapper",
  "swiper-slide",
  "swiper-button-prev",
  "swiper-button-next",
  "swiper-pagination",
  "swiper-scrollbar",
  "plyr",
  "relative",
  "absolute",
  "fixed",
  "sticky",
  "static",
  "block",
  "inline",
  "inline-block",
  "inline-flex",
  "inline-grid",
  "flex",
  "grid",
  "table",
  "hidden",
  "visible",
  "invisible",
  "truncate",
  "rounded",
  "shadow",
  "border",
  "uppercase",
  "lowercase",
  "capitalize",
  "italic",
  "underline",
  "line-through",
  "no-underline",
  "antialiased",
  "sr-only",
  "not-sr-only",
  "group",
  "peer",
  "grow",
  "shrink",
  "flex-1",
  "flex-auto",
  "flex-initial",
  "flex-none",
  "mx-auto",
  "my-auto",
]);

const PRESERVED_UTILITY_PREFIXES = [
  "swiper-",
  "plyr-",
  "js-",
  "font-",
  "flex-",
  "grid-",
  "items-",
  "justify-",
  "content-",
  "self-",
  "place-",
  "gap-",
  "space-",
  "w-",
  "h-",
  "min-w-",
  "max-w-",
  "min-h-",
  "max-h-",
  "size-",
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
  "text-",
  "leading-",
  "tracking-",
  "bg-",
  "from-",
  "via-",
  "to-",
  "border-",
  "divide-",
  "rounded-",
  "shadow-",
  "opacity-",
  "overflow-",
  "z-",
  "cursor-",
  "transition",
  "duration-",
  "ease-",
  "animate-",
  "scale-",
  "rotate-",
  "translate-",
  "col-",
  "row-",
  "order-",
  "pointer-events-",
  "select-",
  "whitespace-",
  "break-",
  "line-clamp-",
  "list-",
  "object-",
  "aspect-",
  "inset-",
  "top-",
  "right-",
  "bottom-",
  "left-",
  "fill-",
  "stroke-",
  "ring",
  "outline",
  "backdrop-",
  "blur-",
];

function hashCssBody(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).padStart(6, "0");
}

function isNonExtractableClass(cls: string): boolean {
  if (!cls || cls.includes(":")) return true;
  if (SHARED_NON_EXTRACT_CLASSES.has(cls)) return true;
  return (
    cls.startsWith("flex") ||
    cls.startsWith("grid") ||
    cls.startsWith("items-") ||
    cls.startsWith("justify-") ||
    cls.startsWith("gap-")
  );
}

export function isPreservedFrameworkOrUtilityClass(cls: string): boolean {
  if (!cls) return true;
  if (cls.startsWith("_")) return true;
  if (cls.includes(":") || cls.includes("[") || cls.includes("/")) return true;
  if (PRESERVED_EMPTY_EXACT_CLASSES.has(cls)) return true;
  return PRESERVED_UTILITY_PREFIXES.some((prefix) => cls.startsWith(prefix));
}

function stripCssComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function splitDeclarationsOutsideParens(text: string): string[] {
  const decls: string[] = [];
  let start = 0;
  let parenDepth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const prev = text[i - 1];
    if (inSingle) {
      if (ch === "'" && prev !== "\\") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== "\\") inDouble = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "(") parenDepth++;
    else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === ";" && parenDepth === 0) {
      const part = text.slice(start, i).trim();
      if (part) decls.push(part);
      start = i + 1;
    }
  }

  const tail = text.slice(start).trim();
  if (tail) decls.push(tail);
  return decls;
}

function deduplicateFlatDeclarations(flatText: string): string {
  const decls = splitDeclarationsOutsideParens(flatText);
  if (decls.length <= 1) return flatText;

  const propOrder: string[] = [];
  const lastByProp = new Map<string, string>();
  const nonPropItems: string[] = [];
  let hasDuplicates = false;

  for (const rawDecl of decls) {
    const clean = stripCssComments(rawDecl).trim();
    if (!clean) continue;

    const colonIdx = clean.indexOf(":");
    if (colonIdx === -1 || clean.startsWith("@")) {
      nonPropItems.push(rawDecl.trim());
      continue;
    }

    const prop = clean.slice(0, colonIdx).trim().toLowerCase();
    const val = clean.slice(colonIdx + 1).trim();
    if (!prop || !val) continue;

    if (lastByProp.has(prop)) {
      hasDuplicates = true;
      const prevIdx = propOrder.indexOf(prop);
      if (prevIdx !== -1) propOrder.splice(prevIdx, 1);
    }
    propOrder.push(prop);
    lastByProp.set(prop, `${prop}: ${val};`);
  }

  if (!hasDuplicates) return flatText;

  const deduped = propOrder.map((prop) => lastByProp.get(prop)!);
  return [...deduped, ...nonPropItems].join(" ");
}

function stripNestedBlocksShallow(body: string): string {
  let out = "";
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    const prev = body[i - 1];
    if (inSingle) {
      if (ch === "'" && prev !== "\\") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== "\\") inDouble = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") depth = Math.max(0, depth - 1);
    else if (depth === 0) out += ch;
  }

  return out;
}

function hasDirectCssDeclaration(shallowBody: string): boolean {
  if (!shallowBody.trim()) return false;
  if (/@(?:include|extend|apply)\b/i.test(shallowBody)) return true;
  return splitDeclarationsOutsideParens(shallowBody).some((decl) =>
    /^(?:--)?[a-zA-Z_-][a-zA-Z0-9_-]*\s*:\s*[^;{}]+$/.test(decl),
  );
}

export function isEmptyScssBlockDeep(blockText: string): boolean {
  if (!blockText || isEmptyScssRuleBlock(blockText)) return true;
  const cleaned = stripCssComments(blockText).trim();
  if (!cleaned) return true;

  const openIdx = cleaned.indexOf("{");
  const closeIdx = cleaned.lastIndexOf("}");
  if (openIdx === -1 || closeIdx <= openIdx) return false;

  const body = cleaned.slice(openIdx + 1, closeIdx).trim();
  if (!body) return true;

  const shallowBody = stripNestedBlocksShallow(body).trim();
  if (hasDirectCssDeclaration(shallowBody)) return false;

  for (const nb of splitTopLevelCssBlocks(body)) {
    if (nb.full.includes("{") && !isEmptyScssBlockDeep(nb.full)) return false;
  }
  return true;
}

function normalizeSelectorKey(selector: string): string {
  return stripCssComments(selector)
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ",")
    .replace(/\s*([>+~])\s*/g, "$1")
    .trim();
}

function normalizeFlatDeclarationsKey(body: string): string {
  const decls = splitDeclarationsOutsideParens(stripCssComments(body));
  const normalizedMap = new Map<string, string>();
  const extra: string[] = [];

  for (const decl of decls) {
    const colonIdx = decl.indexOf(":");
    if (colonIdx === -1) {
      const clean = decl.replace(/\s+/g, " ").trim();
      if (clean) extra.push(clean);
      continue;
    }
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl
      .slice(colonIdx + 1)
      .replace(/\s+/g, " ")
      .trim();
    if (!prop || !val) continue;
    normalizedMap.set(prop, `${prop}:${val}`);
  }

  return [...Array.from(normalizedMap.values()).sort(), ...extra.sort()].join(
    ";",
  );
}

function extractRuleSegmentsFromBody(
  body: string,
): Array<
  | { kind: "decl"; text: string }
  | { kind: "block"; selector: string; full: string }
> {
  const segments: Array<
    | { kind: "decl"; text: string }
    | { kind: "block"; selector: string; full: string }
  > = [];

  let depth = 0;
  let segStart = 0;
  let blockSelectorStart = 0;
  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let inLineComment = false;

  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    const nextChar = body[i + 1];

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
      if (char === "\\" && nextChar) i++;
      else if (char === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (char === "\\" && nextChar) i++;
      else if (char === '"') inDouble = false;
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

    if (char === ";" && depth === 0) {
      const decl = body.slice(segStart, i + 1).trim();
      if (decl) segments.push({ kind: "decl", text: decl });
      segStart = i + 1;
      blockSelectorStart = i + 1;
    } else if (char === "{") {
      if (depth === 0) {
        const leading = body.slice(segStart, blockSelectorStart).trim();
        if (leading) segments.push({ kind: "decl", text: leading });
      }
      depth++;
    } else if (char === "}") {
      depth--;
      if (depth === 0) {
        const full = body.slice(blockSelectorStart, i + 1).trim();
        const openIdx = full.indexOf("{");
        const selector = openIdx !== -1 ? full.slice(0, openIdx).trim() : "";
        segments.push({ kind: "block", selector, full });
        segStart = i + 1;
        blockSelectorStart = i + 1;
      }
    }
  }

  const tail = body.slice(segStart).trim();
  if (tail) segments.push({ kind: "decl", text: tail });
  return segments;
}

function deduplicateNestedBlocksInRule(blockText: string): string {
  const openIdx = blockText.indexOf("{");
  const closeIdx = blockText.lastIndexOf("}");
  if (openIdx === -1 || closeIdx <= openIdx) return blockText;

  const header = blockText.slice(0, openIdx).trimEnd();
  const body = blockText.slice(openIdx + 1, closeIdx);
  const normHeader = normalizeSelectorKey(header);

  if (!body.includes("{")) {
    if (normHeader === ":root") return blockText;
    const dedupedFlat = deduplicateFlatDeclarations(body.trim());
    if (dedupedFlat === body.trim()) return blockText;
    return `${header} {\n  ${dedupedFlat}\n}`;
  }

  const segments = extractRuleSegmentsFromBody(body);
  const seenNested = new Set<string>();
  const flatDecls: string[] = [];
  const blockParts: string[] = [];

  for (const seg of segments) {
    if (seg.kind === "decl") {
      if (stripCssComments(seg.text).trim()) flatDecls.push(seg.text);
      continue;
    }
    if (isEmptyScssBlockDeep(seg.full)) continue;
    const dedupedChild = deduplicateNestedBlocksInRule(seg.full);
    const sig = normalizeBlockSignature(dedupedChild);
    if (!sig || seenNested.has(sig)) continue;
    seenNested.add(sig);
    blockParts.push(dedupedChild);
  }

  const dedupedFlatStr =
    normHeader === ":root"
      ? flatDecls.join(" ")
      : deduplicateFlatDeclarations(flatDecls.join(" "));

  const keptParts = [
    ...(dedupedFlatStr ? [dedupedFlatStr] : []),
    ...blockParts,
  ];

  if (keptParts.length === 0) return `${header} {}`;
  return `${header} {\n  ${keptParts.join("\n  ")}\n}`;
}

function normalizeBlockSignature(blockText: string): string {
  const stripped = stripCssComments(blockText).trim();
  if (!stripped) return "";

  const openIdx = stripped.indexOf("{");
  const closeIdx = stripped.lastIndexOf("}");
  if (openIdx === -1 || closeIdx <= openIdx) {
    return stripped
      .replace(/\s+/g, " ")
      .replace(/\s*([{}:;,])\s*/g, "$1")
      .trim();
  }

  const selector = normalizeSelectorKey(stripped.slice(0, openIdx));
  const body = stripped.slice(openIdx + 1, closeIdx);

  if (!body.includes("{")) {
    return `${selector}{${normalizeFlatDeclarationsKey(body)}}`;
  }

  const parts: string[] = [];
  for (const seg of extractRuleSegmentsFromBody(body)) {
    if (seg.kind === "decl") {
      const key = normalizeFlatDeclarationsKey(seg.text);
      if (key) parts.push(key);
    } else if (!isEmptyScssBlockDeep(seg.full)) {
      const nestedSig = normalizeBlockSignature(seg.full);
      if (nestedSig) parts.push(nestedSig);
    }
  }
  return `${selector}{${parts.join(";")}}`;
}

export function deduplicateScssBlocks(scss: string): string {
  if (!scss || !scss.trim()) return "";

  const blocks = splitTopLevelCssBlocks(scss);
  const seenSignatures = new Set<string>();
  const keptBlocks: string[] = [];
  let rootIndex = -1;

  for (const block of blocks) {
    const rawFull = block.full.trim();
    if (!rawFull) continue;

    if (!rawFull.includes("{")) {
      const sig = normalizeBlockSignature(rawFull);
      if (!sig || seenSignatures.has(sig)) continue;
      seenSignatures.add(sig);
      keptBlocks.push(rawFull);
      continue;
    }

    if (isEmptyScssBlockDeep(rawFull)) continue;
    const cleanedBlock = deduplicateNestedBlocksInRule(rawFull);
    if (isEmptyScssBlockDeep(cleanedBlock)) continue;

    const normSel = normalizeSelectorKey(block.selector);
    if (normSel === ":root") {
      if (rootIndex === -1) {
        rootIndex = keptBlocks.length;
        keptBlocks.push(cleanedBlock);
      } else {
        keptBlocks[rootIndex] = mergeTwoRootBlocks(
          keptBlocks[rootIndex],
          cleanedBlock,
        );
      }
      continue;
    }

    const sig = normalizeBlockSignature(cleanedBlock);
    if (!sig || seenSignatures.has(sig)) continue;
    seenSignatures.add(sig);
    keptBlocks.push(cleanedBlock);
  }

  return keptBlocks.join("\n\n").trim();
}

function addTokensFromString(raw: string, out: Set<string>) {
  for (const token of raw.split(/[\s,]+/).filter(Boolean)) {
    if (/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(token)) {
      out.add(token);
    }
  }
}

export function extractScriptReferencedClasses(jsCode: string): Set<string> {
  const classes = new Set<string>();
  if (!jsCode || !jsCode.trim()) return classes;

  const stringLiteralRegex =
    /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;
  let strMatch: RegExpExecArray | null;
  while ((strMatch = stringLiteralRegex.exec(jsCode)) !== null) {
    const dotClassRegex = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
    let clsMatch: RegExpExecArray | null;
    while ((clsMatch = dotClassRegex.exec(strMatch[0])) !== null) {
      classes.add(clsMatch[1]);
    }
  }

  const callWithArgsRegex =
    /(?:classList\.(?:add|remove|toggle|contains|replace)|getElementsByClassName)\s*\(([^)]*)\)/g;
  let callMatch: RegExpExecArray | null;
  while ((callMatch = callWithArgsRegex.exec(jsCode)) !== null) {
    const quotedRegex = /(['"])([^'"]+)\1/g;
    let qm: RegExpExecArray | null;
    while ((qm = quotedRegex.exec(callMatch[1])) !== null) {
      addTokensFromString(qm[2], classes);
    }
  }

  const directApiRegex =
    /(?:setAttribute\s*\(\s*['"]class['"]\s*,|className\s*[+=!]{1,3}\s*|[a-zA-Z0-9_$]*Class(?:es)?\s*:\s*)\s*(['"])([^'"]+)\1/g;
  let apiMatch: RegExpExecArray | null;
  while ((apiMatch = directApiRegex.exec(jsCode)) !== null) {
    addTokensFromString(apiMatch[2], classes);
  }

  return classes;
}

export function extractClassesWithCssProperties(scss: string): Set<string> {
  const result = new Set<string>();
  if (!scss || !scss.trim()) return result;

  function visitBlocks(source: string) {
    for (const b of splitTopLevelCssBlocks(source)) {
      if (!b.full.includes("{") || isEmptyScssBlockDeep(b.full)) continue;

      const openIdx = b.full.indexOf("{");
      const closeIdx = b.full.lastIndexOf("}");
      if (openIdx === -1 || closeIdx <= openIdx) continue;

      const body = b.full.slice(openIdx + 1, closeIdx);
      const hasOwnDeclarations = hasDirectCssDeclaration(
        stripNestedBlocksShallow(body),
      );
      const hasNonEmptyNested = splitTopLevelCssBlocks(body).some(
        (nb) => nb.full.includes("{") && !isEmptyScssBlockDeep(nb.full),
      );

      if (hasNonEmptyNested) visitBlocks(body);

      if (hasOwnDeclarations || hasNonEmptyNested) {
        const lastSep = Math.max(
          b.selector.lastIndexOf(";"),
          b.selector.lastIndexOf("}"),
        );
        const cleanSelector = (
          lastSep !== -1 ? b.selector.slice(lastSep + 1) : b.selector
        )
          .replace(/\[[^\]]*\]/g, "")
          .replace(/'[^']*'|"[^"]*"/g, "");

        const classRegex = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
        let m: RegExpExecArray | null;
        while ((m = classRegex.exec(cleanSelector)) !== null) {
          result.add(m[1]);
        }
      }
    }
  }

  visitBlocks(stripCssComments(scss));
  return result;
}

export function pruneEmptyClassesFromNodes(
  nodes: HtmlNode[],
  scss: string,
  jsCode: string,
): HtmlNode[] {
  const classesWithCss = extractClassesWithCssProperties(scss);
  const scriptClasses = extractScriptReferencedClasses(jsCode);

  function cleanNode(node: HtmlNode): HtmlNode {
    let classChanged = false;
    let nextClass = node.class;

    if (typeof node.class === "string" && node.class.trim()) {
      const seen = new Set<string>();
      const kept: string[] = [];

      for (const cls of node.class.trim().split(/\s+/).filter(Boolean)) {
        if (seen.has(cls)) {
          classChanged = true;
          continue;
        }
        if (
          classesWithCss.has(cls) ||
          scriptClasses.has(cls) ||
          isPreservedFrameworkOrUtilityClass(cls)
        ) {
          seen.add(cls);
          kept.push(cls);
        } else {
          classChanged = true;
        }
      }

      nextClass = kept.length > 0 ? kept.join(" ") : undefined;
      if (nextClass !== node.class) classChanged = true;
    }

    let childrenChanged = false;
    let nextChildren = node.children;
    if (Array.isArray(node.children)) {
      const mapped = node.children.map(cleanNode);
      if (mapped.some((c, i) => c !== node.children![i])) {
        childrenChanged = true;
        nextChildren = mapped;
      }
    }

    if (!classChanged && !childrenChanged) return node;

    const updated: HtmlNode = { ...node, children: nextChildren };
    if (nextClass) updated.class = nextClass;
    else delete updated.class;
    return updated;
  }

  let anyChanged = false;
  const result = nodes.map((n) => {
    const cleaned = cleanNode(n);
    if (cleaned !== n) anyChanged = true;
    return cleaned;
  });

  return anyChanged ? result : nodes;
}

export function pruneSpecificEmptyClassesFromNodes(
  nodes: HtmlNode[],
  targetRemovedClasses: Set<string>,
  scriptClasses: Set<string>,
): HtmlNode[] {
  if (targetRemovedClasses.size === 0) return nodes;

  function cleanNode(node: HtmlNode): HtmlNode {
    let classChanged = false;
    let nextClass = node.class;

    if (typeof node.class === "string" && node.class.trim()) {
      const kept = node.class
        .trim()
        .split(/\s+/)
        .filter((cls) => {
          if (!cls) return false;
          if (
            targetRemovedClasses.has(cls) &&
            !scriptClasses.has(cls) &&
            !isPreservedFrameworkOrUtilityClass(cls)
          ) {
            classChanged = true;
            return false;
          }
          return true;
        });
      nextClass = kept.length > 0 ? kept.join(" ") : undefined;
    }

    let childrenChanged = false;
    let nextChildren = node.children;
    if (Array.isArray(node.children)) {
      const mapped = node.children.map(cleanNode);
      if (mapped.some((c, i) => c !== node.children![i])) {
        childrenChanged = true;
        nextChildren = mapped;
      }
    }

    if (!classChanged && !childrenChanged) return node;

    const updated: HtmlNode = { ...node, children: nextChildren };
    if (nextClass) updated.class = nextClass;
    else delete updated.class;
    return updated;
  }

  let anyChanged = false;
  const result = nodes.map((n) => {
    const cleaned = cleanNode(n);
    if (cleaned !== n) anyChanged = true;
    return cleaned;
  });

  return anyChanged ? result : nodes;
}

export function sanitizeCssBody(css: string): string {
  return css.replace(/\}\s*;/g, "}").trim();
}

export function extractStylesAndScriptsFromNodes(
  nodes: HtmlNode[],
  options?: { existingScss?: string; existingJs?: string },
): {
  cleanNodes: HtmlNode[];
  extractedScss: string;
  extractedScripts: { name: string; code: string }[];
} {
  const extractedRules: string[] = [];
  const seenSignatures = new Set<string>();
  const extractedScripts: { name: string; code: string }[] = [];

  const pushRuleUnique = (ruleText: string) => {
    const trimmed = ruleText.trim();
    if (!trimmed || isEmptyScssBlockDeep(trimmed)) return;

    const blocks = splitTopLevelCssBlocks(trimmed);
    if (blocks.length > 1) {
      for (const block of blocks) pushRuleUnique(block.full);
      return;
    }

    const dedupedNested = deduplicateNestedBlocksInRule(trimmed);
    const sig = normalizeBlockSignature(dedupedNested);
    if (!sig || seenSignatures.has(sig)) return;
    seenSignatures.add(sig);
    extractedRules.push(dedupedNested);
  };

  function processNode(node: HtmlNode): HtmlNode | null {
    const key = node._key || generateNodeKey();
    const tag = (node.tag || "div").toLowerCase();
    const classList = (node.class || "").split(/\s+/).filter(Boolean);

    if (tag === "script") {
      const code = (node.text || "").trim();
      if (code) {
        const m = /\/\*\s*@component:\s*\.?([a-zA-Z0-9_-]+)/.exec(code);
        extractedScripts.push({
          name: m ? m[1] : classList[0] || `${tag}-script`,
          code,
        });
      }
      return null;
    }

    if (tag === "style") {
      const css = (node.text || "").trim();
      if (css) pushRuleUnique(css);
      return null;
    }

    const anyNode = node as any;
    const directScript = anyNode.script || anyNode.js;
    if (typeof directScript === "string" && directScript.trim()) {
      const code = directScript.trim();
      const m = /\/\*\s*@component:\s*\.?([a-zA-Z0-9_-]+)/.exec(code);
      extractedScripts.push({
        name: m ? m[1] : classList[0] || `${tag}-script`,
        code,
      });
    }

    let keepInlineStyle = false;
    let remainingInlineStyle = "";

    if (node.style && node.style.trim()) {
      let cleanBody = node.style.trim();

      const rootRegex = /:root\s*\{[\s\S]*?\}/gi;
      let rootMatch: RegExpExecArray | null;
      while ((rootMatch = rootRegex.exec(cleanBody)) !== null) {
        pushRuleUnique(rootMatch[0].trim());
      }
      cleanBody = cleanBody.replace(rootRegex, "").trim();

      if (cleanBody) {
        let targetClass = classList.find((c) => !isNonExtractableClass(c));

        if (
          !targetClass &&
          (cleanBody.includes("{") || classList.includes("svg-wrapper"))
        ) {
          const normalizedCssForHash = cleanBody.replace(/\s+/g, " ").trim();
          targetClass = `el-${hashCssBody(normalizedCssForHash)}`;
          classList.unshift(targetClass);
        }

        if (targetClass) {
          if (cleanBody.startsWith(`.${targetClass}`)) {
            pushRuleUnique(cleanBody);
          } else {
            pushRuleUnique(`.${targetClass} {\n  ${cleanBody}\n}`);
          }
        } else {
          keepInlineStyle = true;
          remainingInlineStyle = cleanBody;
        }
      }
    }

    const processedChildren = Array.isArray(node.children)
      ? (node.children.map(processNode).filter(Boolean) as HtmlNode[])
      : [];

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

  let cleanNodes = nodes.map(processNode).filter(Boolean) as HtmlNode[];
  const extractedScss = deduplicateScssBlocks(extractedRules.join("\n\n"));

  const combinedScss = [options?.existingScss || "", extractedScss]
    .filter(Boolean)
    .join("\n\n");
  const combinedJs = [
    options?.existingJs || "",
    ...extractedScripts.map((s) => s.code),
  ]
    .filter(Boolean)
    .join("\n\n");

  if (combinedScss.trim() || combinedJs.trim()) {
    cleanNodes = pruneEmptyClassesFromNodes(
      cleanNodes,
      combinedScss,
      combinedJs,
    );
  }

  return { cleanNodes, extractedScss, extractedScripts };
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
      if (char === "\\" && nextChar) i++;
      else if (char === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (char === "\\" && nextChar) i++;
      else if (char === '"') inDouble = false;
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
  for (const rawLine of innerMatch[1].split("\n")) {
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
  const dedupedCurrent = deduplicateScssBlocks(currentScss);
  if (!incomingScss.trim()) return dedupedCurrent;

  const currentBlocks = dedupedCurrent.trim()
    ? splitTopLevelCssBlocks(dedupedCurrent)
    : [];
  const existingSelectors = new Set<string>();
  const existingSignatures = new Set<string>();

  for (const block of currentBlocks) {
    const sig = normalizeBlockSignature(block.full);
    if (sig) existingSignatures.add(sig);
    const norm = normalizeSelectorKey(block.selector);
    if (norm) existingSelectors.add(norm);
  }

  const dedupedIncoming = deduplicateScssBlocks(incomingScss);
  const incomingBlocks = dedupedIncoming
    ? splitTopLevelCssBlocks(dedupedIncoming)
    : [];
  let result = dedupedCurrent;

  for (const block of incomingBlocks) {
    if (isEmptyScssBlockDeep(block.full)) continue;
    const sig = normalizeBlockSignature(block.full);
    if (!sig || existingSignatures.has(sig)) continue;

    const norm = normalizeSelectorKey(block.selector);
    if (norm === ":root") {
      const existingRootMatch = result.match(/:root\s*\{[\s\S]*?\}/i);
      if (existingRootMatch) {
        const mergedRoot = mergeTwoRootBlocks(existingRootMatch[0], block.full);
        result = result.replace(existingRootMatch[0], mergedRoot);
      } else {
        result = result ? `${block.full}\n\n${result}` : block.full;
      }
      existingSignatures.add(sig);
      continue;
    }

    if (norm && !norm.startsWith("@font-face") && existingSelectors.has(norm)) {
      if (norm === ".container") continue;
      if (/^\.[a-zA-Z0-9_-]+$/.test(norm)) {
        const cls = norm.slice(1);
        result = updateClassInGlobalScss(result, cls, block.full);
        existingSignatures.add(sig);
      }
      continue;
    }

    if (block.classes.length > 0 || !result.includes(block.full)) {
      result = result ? `${result}\n\n${block.full}` : block.full;
      if (norm) existingSelectors.add(norm);
      existingSignatures.add(sig);
    }
  }

  return deduplicateScssBlocks(result);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeJsBodyForDedup(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function mergeScriptsWithoutDuplicates(
  currentBundle: string,
  incomingScripts: { name: string; code: string }[],
): string {
  if (!incomingScripts || incomingScripts.length === 0) return currentBundle;

  let result = (currentBundle || "").trim();
  const seenNormalizedBodies = new Set<string>();

  if (result) {
    const existingBlocks = result.match(
      /\/\*\s*@component:\s*.*?\*\/[\s\S]*?\/\*\s*@end:\s*.*?\*\//g,
    );
    if (existingBlocks) {
      for (const blk of existingBlocks) {
        const norm = normalizeJsBodyForDedup(blk);
        if (norm) seenNormalizedBodies.add(norm);
      }
    }
  }

  for (const script of incomingScripts) {
    const name = script.name.trim();
    const safeName = escapeRegExp(name);
    const cleanCode = script.code
      .replace(/\/\*\s*@component:\s*.*?\*\//g, "")
      .replace(/\/\*\s*@end:\s*.*?\*\//g, "")
      .trim();

    if (!cleanCode) continue;

    const normBody = normalizeJsBodyForDedup(cleanCode);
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
      if (normBody) seenNormalizedBodies.add(normBody);
    } else if (!normBody || !seenNormalizedBodies.has(normBody)) {
      result = result ? `${result}\n\n${formattedBlock}` : formattedBlock;
      if (normBody) seenNormalizedBodies.add(normBody);
    }
  }

  return result.trim();
}
