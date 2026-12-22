import type { HtmlNode } from "@/types/HtmlNode";

/**
 * Рекурсивно очищает дерево HtmlNode от служебных полей канваса (_key, _isNew и любых _*),
 * приводя JSON к чистому формату библиотеки public/json/inputs/*.json.
 */
export function sanitizeHtmlNodes(nodes: HtmlNode[]): HtmlNode[] {
  return nodes.map((node) => sanitizeNode(node));
}

function sanitizeNode(node: HtmlNode): HtmlNode {
  const cleanAttributes = node.attributes
    ? Object.fromEntries(
        Object.entries(node.attributes).filter(
          ([key, val]) => !key.startsWith("_") && val !== undefined,
        ),
      )
    : {};

  const cleanChildren = Array.isArray(node.children)
    ? sanitizeHtmlNodes(node.children)
    : (node.children ?? "");

  return {
    tag: node.tag,
    text: node.text ?? "",
    class: node.class ?? "",
    style: node.style ?? "",
    attributes: cleanAttributes,
    children: cleanChildren,
  };
}
