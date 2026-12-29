"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { HtmlNode } from "@/types/HtmlNode";
import { applySectionScopeModifiers, makeShortUid } from "../../themeTokens";

export interface GenerateLibraryNodeParams {
  nodeType: string;
  customNote?: string;
  anchorId?: string;
}

export interface GenerateLibraryNodeResult {
  success: boolean;
  nodes?: HtmlNode[];
  error?: string;
}

function cloneHtmlNodes(nodes: HtmlNode[]): HtmlNode[] {
  return JSON.parse(JSON.stringify(nodes)) as HtmlNode[];
}

function applyCustomLabelIfNeeded(
  nodes: HtmlNode[],
  customNote?: string,
): void {
  const note = customNote?.trim();
  const root = nodes.find((n) => (n.tag || "").toLowerCase() !== "script");
  if (!root) return;

  const rootTag = (root.tag || "").toLowerCase();

  // Для кнопок без текста по умолчанию (button, button-grey, button-primary, button-teal)
  // ставим читаемую подпись, если пользователь не задал свой текст.
  if (rootTag === "button") {
    const cls = root.class || "";
    const isIconOnly =
      cls.includes("button-svg-l") || cls.includes("button-svg-r");
    if (!isIconOnly) {
      if (note) {
        root.text = note;
      } else if (!root.text || !root.text.trim()) {
        root.text = "Action";
      }
    }
    return;
  }

  if (!note) return;

  if (rootTag === "a" && root.text !== undefined) {
    root.text = note;
    return;
  }

  if (rootTag === "input" || rootTag === "textarea") {
    root.attributes = { ...(root.attributes || {}), placeholder: note };
    return;
  }

  // Попробуем обновить первый заголовок или label внутри компонента
  const stack: HtmlNode[] = [root];
  while (stack.length > 0) {
    const cur = stack.shift()!;
    const tag = (cur.tag || "").toLowerCase();
    if (/^h[1-6]$/.test(tag) || tag === "label") {
      if (typeof cur.text === "string" && cur.text.trim()) {
        cur.text = note;
        return;
      }
    }
    if (Array.isArray(cur.children)) {
      for (const ch of cur.children) {
        if (ch && typeof ch !== "string") stack.push(ch);
      }
    }
  }
}

export async function generateLibraryNodeAction({
  nodeType,
  customNote,
  anchorId,
}: GenerateLibraryNodeParams): Promise<GenerateLibraryNodeResult> {
  try {
    if (!nodeType || !nodeType.startsWith("lib:")) {
      return { success: false, error: `Неизвестный тип ноды: ${nodeType}` };
    }

    const rawSubPath = nodeType.slice("lib:".length).replace(/^\/+/, "");
    if (!rawSubPath || rawSubPath.includes("..") || rawSubPath.includes("\\")) {
      return { success: false, error: `Некорректный путь ноды: ${nodeType}` };
    }

    const relJsonPath = rawSubPath.endsWith(".json")
      ? rawSubPath
      : `${rawSubPath}.json`;

    const publicJsonDir = path.resolve(process.cwd(), "public", "json");
    const absPath = path.resolve(publicJsonDir, relJsonPath);
    if (!absPath.startsWith(publicJsonDir + path.sep)) {
      return { success: false, error: `Запрещённый путь ноды: ${nodeType}` };
    }

    const rawContent = await readFile(absPath, "utf-8");
    const parsed = JSON.parse(rawContent) as unknown;
    if (!Array.isArray(parsed)) {
      return {
        success: false,
        error: `Шаблон ${relJsonPath} должен содержать массив HtmlNode.`,
      };
    }

    const cloned = cloneHtmlNodes(parsed as HtmlNode[]);
    applyCustomLabelIfNeeded(cloned, customNote);

    if (anchorId) {
      const firstVisual = cloned.find(
        (n) => (n.tag || "").toLowerCase() !== "script",
      );
      if (firstVisual) {
        const attrs = firstVisual.attributes || {};
        if (!attrs.id) {
          firstVisual.attributes = { ...attrs, id: anchorId };
        }
      }
    }

    const scoped = applySectionScopeModifiers(cloned, makeShortUid());
    return { success: true, nodes: scoped };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : `Ошибка загрузки ноды библиотеки (${nodeType}).`,
    };
  }
}