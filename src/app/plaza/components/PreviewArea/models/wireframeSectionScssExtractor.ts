import type { HtmlNode } from "@/types/HtmlNode";
import { generateNodeKey } from "@/store/htmlTree";
import {
  applyBemClassesToSection,
  getNodeKey,
  isSyntheticNodeClass,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { ColorVariableMap } from "@/app/design/models/figmaTextNode.model";

function replaceHexColorsWithVars(
  cssValue: string,
  colorMap?: ColorVariableMap,
): string {
  if (!colorMap || colorMap.size === 0) return cssValue;
  return cssValue.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) => {
    const mapped = colorMap.get(hex.toLowerCase());
    return mapped || hex;
  });
}

const FONT_CSS_PROPS = new Set(["font-family", "font-size", "font-weight"]);

export function applySectionClassAndExtractScss(
  nodes: HtmlNode[],
  rawSectionClass: string,
  colorMap?: ColorVariableMap,
): {
  nodes: HtmlNode[];
  classStylesMap: Map<string, string>;
} {
  const sectionClass = rawSectionClass
    .trim()
    .replace(/^\.+/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!sectionClass || nodes.length === 0) {
    return { nodes, classStylesMap: new Map() };
  }

  let preparedRoots: HtmlNode[];
  if (nodes.length === 1) {
    const root = nodes[0];
    const filteredClasses = (root.class || "")
      .trim()
      .split(/\s+/)
      .filter((c) => c && !c.startsWith("section-"));
    const nextClass = [sectionClass, ...filteredClasses].join(" ");
    preparedRoots = [
      {
        ...root,
        tag: root.tag || "section",
        class: nextClass,
      },
    ];
  } else {
    preparedRoots = [
      {
        tag: "section",
        text: "",
        class: sectionClass,
        style: "",
        children: nodes,
        _key: generateNodeKey(),
      },
    ];
  }

  const rootKey = getNodeKey(preparedRoots[0]);
  const bemNodes = applyBemClassesToSection(preparedRoots, rootKey, {
    forceSectionStructure: true,
  });

  const classStylesMap = new Map<string, string>();
  const classOccurrenceCounter = new Map<string, number>();

  function extractAndClean(node: HtmlNode): HtmlNode {
    const clsList = (node.class || "")
      .trim()
      .split(/\s+/)
      .filter((c) => Boolean(c) && !isSyntheticNodeClass(c));
    const hasFontClass = clsList.some((c) => c.startsWith("font-"));
    const isServiceIs = clsList.includes("is");

    const bemClass = isServiceIs
      ? "is"
      : clsList.find((c) => c.startsWith(`${sectionClass}__`)) ||
        clsList.find((c) => c === sectionClass);

    let nextClassList = clsList;
    let nextStyle = node.style || "";

    if (bemClass) {
      if (nextStyle.trim()) {
        const trimmedStyle = nextStyle.trim();

        if (trimmedStyle.includes("{")) {
          const finalBody = `  ${replaceHexColorsWithVars(trimmedStyle, colorMap)}`;
          if (!classStylesMap.has(bemClass)) {
            classStylesMap.set(bemClass, finalBody);
          }
        } else {
          const declLines: string[] = [];
          for (const rawDecl of trimmedStyle.split(";")) {
            const trimmed = rawDecl.trim();
            if (!trimmed) continue;
            const colonIdx = trimmed.indexOf(":");
            if (colonIdx === -1) continue;
            const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
            const val = trimmed.slice(colonIdx + 1).trim();
            if (!prop || !val) continue;

            if (hasFontClass && FONT_CSS_PROPS.has(prop)) continue;

            const finalVal = replaceHexColorsWithVars(val, colorMap);
            declLines.push(`  ${prop}: ${finalVal};`);
          }

          if (declLines.length > 0) {
            const scssBody = declLines.join("\n");
            const count = (classOccurrenceCounter.get(bemClass) || 0) + 1;
            classOccurrenceCounter.set(bemClass, count);

            if (!classStylesMap.has(bemClass)) {
              classStylesMap.set(bemClass, scssBody);
              nextStyle = "";
            } else if (classStylesMap.get(bemClass) === scssBody) {
              nextStyle = "";
            } else if (!isServiceIs) {
              const modClass = `${bemClass}--${count}`;
              classStylesMap.set(modClass, scssBody);
              nextClassList = [...clsList, modClass];
              nextStyle = "";
            }
          }
        }
      }
    }

    return {
      ...node,
      class: nextClassList.join(" "),
      style: nextStyle,
      children: Array.isArray(node.children)
        ? node.children.map(extractAndClean)
        : node.children,
    };
  }

  const cleanNodes = bemNodes.map(extractAndClean);
  return { nodes: cleanNodes, classStylesMap };
}
