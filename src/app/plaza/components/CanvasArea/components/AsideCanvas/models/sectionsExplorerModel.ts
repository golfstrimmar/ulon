import { getNodeKey } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { HtmlNode } from "@/types/HtmlNode";

export type SidebarDropPosition = "before" | "after" | "inside";

export function countAllDescendants(node: HtmlNode): number {
  if (!Array.isArray(node.children) || node.children.length === 0) return 0;
  let count = node.children.length;
  for (const child of node.children) {
    count += countAllDescendants(child);
  }
  return count;
}

export function collectAllKeysWithChildren(nodes: HtmlNode[]): string[] {
  const keys: string[] = [];
  function walk(list: HtmlNode[]) {
    for (const node of list) {
      const k = getNodeKey(node);
      if (Array.isArray(node.children) && node.children.length > 0) {
        if (k) keys.push(k);
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return keys;
}

const ROOT_TAG_STYLES: Record<string, { icon: string; badge: string }> = {
  header: {
    icon: "🔝",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  },
  nav: {
    icon: "🧭",
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/40",
  },
  main: {
    icon: "🏛️",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  },
  aside: {
    icon: "📑",
    badge: "bg-purple-500/15 text-purple-300 border-purple-500/40",
  },
  footer: {
    icon: "🔻",
    badge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/40",
  },
  article: {
    icon: "📄",
    badge: "bg-teal-500/15 text-teal-300 border-teal-500/40",
  },
  form: {
    icon: "📝",
    badge: "bg-orange-500/15 text-orange-300 border-orange-500/40",
  },
};

const LEAF_TAG_STYLES: Record<string, { icon: string; badge: string }> = {
  img: {
    icon: "🖼️",
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  svg: {
    icon: "🎨",
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
  path: {
    icon: "🎨",
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
  a: {
    icon: "🔗",
    badge: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
  button: {
    icon: "🔘",
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  input: {
    icon: "✏️",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  textarea: {
    icon: "✏️",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  select: {
    icon: "✏️",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  h1: { icon: "🏷️", badge: "bg-pink-500/15 text-pink-300 border-pink-500/30" },
  h2: { icon: "🏷️", badge: "bg-pink-500/15 text-pink-300 border-pink-500/30" },
  h3: { icon: "🏷️", badge: "bg-pink-500/15 text-pink-300 border-pink-500/30" },
  h4: { icon: "🏷️", badge: "bg-pink-500/15 text-pink-300 border-pink-500/30" },
  h5: { icon: "🏷️", badge: "bg-pink-500/15 text-pink-300 border-pink-500/30" },
  h6: { icon: "🏷️", badge: "bg-pink-500/15 text-pink-300 border-pink-500/30" },
  p: { icon: "📄", badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60" },
  span: { icon: "📄", badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60" },
  b: { icon: "📄", badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60" },
  strong: {
    icon: "📄",
    badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60",
  },
  i: { icon: "📄", badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60" },
  em: { icon: "📄", badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60" },
};

export function getNodePresentation(
  rawTag: string,
  hasChildren: boolean,
  isExpanded: boolean,
  isRoot: boolean,
): { icon: string; badge: string } {
  const t = (rawTag || "div").toLowerCase();

  if (isRoot) {
    if (t === "section") {
      return {
        icon: isExpanded ? "📂" : "📁",
        badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
      };
    }
    if (t === "div") {
      return {
        icon: isExpanded ? "📂" : "📁",
        badge: "bg-sky-500/15 text-sky-300 border-sky-500/40",
      };
    }
    if (ROOT_TAG_STYLES[t]) return ROOT_TAG_STYLES[t];
  }

  if (hasChildren) {
    return {
      icon: isExpanded ? "📂" : "📁",
      badge: "bg-zinc-800 text-zinc-300 border-zinc-700",
    };
  }

  return (
    LEAF_TAG_STYLES[t] || {
      icon: "▫️",
      badge: "bg-zinc-800/80 text-zinc-400 border-zinc-700/60",
    }
  );
}
