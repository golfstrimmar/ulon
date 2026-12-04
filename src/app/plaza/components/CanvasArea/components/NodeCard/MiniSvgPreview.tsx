"use client";

import React from "react";
import type { HtmlNode } from "@/types/HtmlNode";

function MiniSvgChild({ node }: { node: HtmlNode }) {
  const Tag = (node.tag || "path").toLowerCase() as React.ElementType;
  const attrs = node.attributes || {};
  const { class: _cls, style: _stl, ...validAttrs } = attrs;

  return (
    <Tag {...validAttrs}>
      {Array.isArray(node.children) &&
        node.children.map((child, idx) => (
          <MiniSvgChild key={child._key || idx} node={child} />
        ))}
    </Tag>
  );
}

export function MiniSvgPreview({ node }: { node: HtmlNode }) {
  const attrs = node.attributes || {};
  const viewBox = attrs.viewBox || attrs.viewbox || "0 0 24 24";

  return (
    <svg
      viewBox={viewBox}
      className="w-full h-full text-zinc-300 pointer-events-none"
      fill={attrs.fill || "currentColor"}
      stroke={attrs.stroke || "none"}
    >
      {Array.isArray(node.children) &&
        node.children.map((child, idx) => (
          <MiniSvgChild key={child._key || idx} node={child} />
        ))}
    </svg>
  );
}
