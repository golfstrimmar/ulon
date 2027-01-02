import type { HtmlNode } from "@/types/HtmlNode";
import { generateNodeKey } from "@/store/htmlTree";

export interface ParsedHtmlResult {
  nodes: HtmlNode[];
  extractedScripts: { name: string; code: string }[];
  extractedScss: string;
}

const HARD_SKIP_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "iframe",
  "link",
  "meta",
  "object",
  "embed",
  "template",
  "canvas",
  "audio",
  "video",
  "source",
  "track",
  "picture",
  "head",
  "title",
  "base",
]);

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const NOISE_ATTR_RE =
  /^(?:data-(?:react|v-|svelte|emotion|styled|styled-components|next|rac|radix|headlessui|flutter|gtm|analytics|track|ga|fb|ya|clarity|bing)|jsaction|jscontroller|jsmodel|jsshadow|jsname|jsdata|on[a-z]+|style)$/i;

const NOISE_CLASS_RE =
  /^(?:sc-[a-zA-Z0-9]+|css-[a-zA-Z0-9]+|jsx-\d+|svelte-[a-zA-Z0-9]+|v-[a-zA-Z0-9]+|emotion-[a-zA-Z0-9]+|styled-[a-zA-Z0-9]+|e-[a-zA-Z0-9]+|tw-[a-zA-Z0-9]+)$/;

const LONG_HASH_RE = /\d{5,}/;

function isSkippableTag(tag: string): boolean {
  return HARD_SKIP_TAGS.has(tag.toLowerCase());
}

function isVoidTag(tag: string): boolean {
  return VOID_TAGS.has(tag.toLowerCase());
}

function cleanClassName(raw?: string | null): string {
  if (!raw) return "";
  const tokens = raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .filter((c) => !NOISE_CLASS_RE.test(c))
    .filter((c) => !LONG_HASH_RE.test(c));
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const t of tokens) {
    if (!seen.has(t)) {
      seen.add(t);
      unique.push(t);
    }
  }
  return unique.join(" ");
}

function cleanAttributes(el: Element): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    const name = attr.name;
    const lower = name.toLowerCase();
    if (lower === "class") continue;
    if (NOISE_ATTR_RE.test(lower)) continue;
    if (/^\s*javascript:/i.test(attr.value)) continue;
    if (/^\s*data:/i.test(attr.value)) continue;
    attrs[name] = attr.value;
  }
  return attrs;
}

function extractOwnText(el: Element): string {
  let text = "";
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === 3) {
      text += node.textContent || "";
    }
  }
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Парсит CSS-декларации из строки (внутри фигурных скобок) в Map.
 */
function parseDeclBlock(body: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const rawDecl of body.split(";")) {
    const trimmed = rawDecl.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const prop = trimmed.slice(0, idx).trim().toLowerCase();
    const val = trimmed.slice(idx + 1).trim();
    if (prop && val) map.set(prop, val);
  }
  return map;
}

/**
 * Парсит содержимое <style> в Map<className, Map<prop, value>>.
 * Поддерживает только простые селекторы `.foo { ... }` (одно правило = один класс).
 * Псевдо, медиа, вложенные — игнорируются (пока).
 */
function parseStyleRules(
  css: string,
): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  if (!css || !css.trim()) return rules;

  // Убираем комментарии
  const cleaned = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  let i = 0;
  let depth = 0;
  let selectorStart = 0;
  let openIdx = -1;
  let inSingle = false;
  let inDouble = false;

  for (let pos = 0; pos < cleaned.length; pos++) {
    const ch = cleaned[pos];
    const prev = cleaned[pos - 1];

    if (inSingle) {
      if (ch === "'" && prev !== "\\") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== "\\") inDouble = false;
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
      if (depth === 0) openIdx = pos;
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0 && openIdx !== -1) {
        const selector = cleaned.slice(selectorStart, openIdx).trim();
        const body = cleaned.slice(openIdx + 1, pos);

        // Только простые селекторы вида ".foo" (один класс, без запятых, без псевдо, без медиа)
        if (/^\.[a-zA-Z_][a-zA-Z0-9_-]*$/.test(selector)) {
          const cls = selector.slice(1);
          const decls = parseDeclBlock(body);
          if (decls.size > 0) {
            const existing = rules.get(cls);
            if (existing) {
              for (const [p, v] of decls.entries()) existing.set(p, v);
            } else {
              rules.set(cls, decls);
            }
          }
        }

        selectorStart = pos + 1;
        openIdx = -1;
      }
    }
  }

  return rules;
}

function mergeStyles(
  base: string | undefined,
  patch: string | undefined,
): string {
  const map = new Map<string, string>();
  for (const raw of [base, patch]) {
    if (!raw || !raw.trim()) continue;
    for (const decl of raw.split(";")) {
      const t = decl.trim();
      if (!t) continue;
      const idx = t.indexOf(":");
      if (idx === -1) continue;
      const prop = t.slice(0, idx).trim().toLowerCase();
      const val = t.slice(idx + 1).trim();
      if (prop && val) map.set(prop, val);
    }
  }
  return Array.from(map.entries())
    .map(([p, v]) => `${p}: ${v}`)
    .join("; ") + (map.size > 0 ? ";" : "");
}

function hasMeaningfulChild(el: Element): boolean {
  for (const child of Array.from(el.children)) {
    const tag = child.tagName.toLowerCase();
    if (isSkippableTag(tag)) continue;
    return true;
  }
  return false;
}

function domToHtmlNode(
  el: Element,
  styleRules: Map<string, Map<string, string>>,
): HtmlNode | null {
  const tag = (el.tagName || "div").toLowerCase();
  if (isSkippableTag(tag)) return null;

  const children: HtmlNode[] = [];
  for (const child of Array.from(el.children)) {
    const converted = domToHtmlNode(child, styleRules);
    if (converted) children.push(converted);
  }

  const ownText = extractOwnText(el);
  const hasChildren = children.length > 0;
  const rawClass = el.getAttribute("class");
  const cleanCls = cleanClassName(rawClass);
  const inlineStyle = el.getAttribute("style") || "";
  const attributes = cleanAttributes(el);

  // Собираем стили из <style>-правил по классам
  let classStyles = "";
  if (cleanCls) {
    for (const cls of cleanCls.split(/\s+/).filter(Boolean)) {
      const rule = styleRules.get(cls);
      if (rule && rule.size > 0) {
        classStyles = mergeStyles(classStyles, Array.from(rule.entries()).map(([p, v]) => `${p}: ${v}`).join("; "));
      }
    }
  }

  // Inline style — поверх class-стилей
  const finalStyle = mergeStyles(classStyles, inlineStyle);

  const isVoid = isVoidTag(tag);
  const isLeaf = !hasChildren && !isVoid;

  if (
    isLeaf &&
    !ownText &&
    !cleanCls &&
    !finalStyle &&
    Object.keys(attributes).length === 0
  ) {
    return null;
  }

  if (
    !hasChildren &&
    !isVoid &&
    !ownText &&
    !finalStyle &&
    !attributes["src"] &&
    !attributes["alt"] &&
    !attributes["href"]
  ) {
    return null;
  }

  return {
    tag,
    text: ownText,
    class: cleanCls,
    style: finalStyle,
    attributes,
    children,
    _key: generateNodeKey(),
  };
}

function extractScriptsAndStyles(doc: Document): {
  extractedScripts: { name: string; code: string }[];
  extractedScss: string;
  styleRules: Map<string, Map<string, string>>;
} {
  const extractedScripts: { name: string; code: string }[] = [];
  const scssParts: string[] = [];

  doc.querySelectorAll("script").forEach((script) => {
    const src = script.getAttribute("src");
    if (src) {
      extractedScripts.push({ name: src, code: "" });
      return;
    }
    const code = (script.textContent || "").trim();
    if (code) {
      extractedScripts.push({ name: "inline-script", code });
    }
  });

  doc.querySelectorAll("style").forEach((style) => {
    const css = (style.textContent || "").trim();
    if (css) scssParts.push(css);
  });

  const extractedScss = scssParts.join("\n\n");
  const styleRules = parseStyleRules(extractedScss);

  return {
    extractedScripts,
    extractedScss,
    styleRules,
  };
}

/**
 * Парсит HTML в «чистые» HtmlNode[].
 *
 * Дополнительно: парсит <style> в правила `.class { ... }` и применяет их
 * к `node.style` (inline style — поверх). Так стили из <style> не теряются,
 * а доходят до доноров → в итоговый HtmlNode.style.
 */
export function parseHtmlToNodes(html: string): ParsedHtmlResult {
  if (!html || !html.trim()) {
    return { nodes: [], extractedScripts: [], extractedScss: "" };
  }
  if (typeof DOMParser === "undefined") {
    return { nodes: [], extractedScripts: [], extractedScss: "" };
  }

  const doc = new DOMParser().parseFromString(html, "text/html");
  const { extractedScripts, extractedScss, styleRules } =
    extractScriptsAndStyles(doc);

  const root = doc.body || doc.documentElement;
  const nodes: HtmlNode[] = [];

  if (root) {
    for (const child of Array.from(root.children)) {
      const converted = domToHtmlNode(child, styleRules);
      if (converted) nodes.push(converted);
    }
  }

  return { nodes, extractedScripts, extractedScss };
}