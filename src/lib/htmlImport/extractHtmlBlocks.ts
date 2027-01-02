import type { HtmlNode } from "@/types/HtmlNode";

export interface HtmlBlock {
  id: string;
  tag: string;
  className: string;
  text: string;
  childCount: number;
  depth: number;
  style: string;
  hasImage: boolean;
  hasSvg: boolean;
  hasAction: boolean;
  node: HtmlNode;
}

export interface ExtractHtmlBlocksResult {
  blocks: HtmlBlock[];
  tree: HtmlNode[];
  totalNodes: number;
}

const BLOCK_LEVEL_TAGS = new Set([
  "section",
  "header",
  "footer",
  "nav",
  "main",
  "article",
  "aside",
  "div",
  "ul",
  "ol",
  "li",
  "form",
  "table",
  "tbody",
  "thead",
  "tr",
  "td",
  "th",
  "figure",
  "blockquote",
  "pre",
]);

function countNodes(node: HtmlNode): number {
  let n = 1;
  if (Array.isArray(node.children)) {
    for (const ch of node.children) {
      if (typeof ch !== "string") n += countNodes(ch);
    }
  }
  return n;
}

function containsTag(node: HtmlNode, tags: Set<string>): boolean {
  if (tags.has((node.tag || "").toLowerCase())) return true;
  if (Array.isArray(node.children)) {
    for (const ch of node.children) {
      if (typeof ch === "string") continue;
      if (containsTag(ch, tags)) return true;
    }
  }
  return false;
}

function collectText(node: HtmlNode): string {
  const parts: string[] = [];
  if (node.text && node.text.trim()) parts.push(node.text.trim());
  if (Array.isArray(node.children)) {
    for (const ch of node.children) {
      if (typeof ch === "string") continue;
      const sub = collectText(ch);
      if (sub) parts.push(sub);
    }
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * Собирает «предварительный пакет» — плоский список чистых блоков (block-level
 * элементов), которые можно показать пользователю для ревью перед тем, как
 * превращать их в наши ноды (AiLayoutInputNode / donors).
 *
 * Один блок = один верхнеуровневый block-level узел (section/header/footer/div/
 * ul/li/form/...). Внутренние inline-элементы (a, span, p, img, svg, button)
 * НЕ считаются отдельными блоками — они часть родителя.
 */
export function extractHtmlBlocks(nodes: HtmlNode[]): ExtractHtmlBlocksResult {
  const blocks: HtmlBlock[] = [];
  let totalNodes = 0;

  function walk(node: HtmlNode, depth: number): void {
    totalNodes += 1;
    const tag = (node.tag || "div").toLowerCase();

    if (BLOCK_LEVEL_TAGS.has(tag)) {
      const childCount = Array.isArray(node.children)
        ? node.children.filter((c) => typeof c !== "string").length
        : 0;

      blocks.push({
        id: node._key || `html-block-${blocks.length + 1}`,
        tag,
        className: node.class || "",
        text: collectText(node),
        childCount,
        depth,
        style: node.style || "",
        hasImage: containsTag(node, new Set(["img"])),
        hasSvg: containsTag(node, new Set(["svg"])),
        hasAction: containsTag(node, new Set(["a", "button"])),
        node,
      });
    }

    if (Array.isArray(node.children)) {
      for (const ch of node.children) {
        if (typeof ch === "string") continue;
        walk(ch, depth + 1);
      }
    }
  }

  for (const n of nodes) {
    walk(n, 0);
  }

  return { blocks, tree: nodes, totalNodes };
}