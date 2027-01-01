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

function buildCanonicalStyleKey(declMap: Map<string, string>): string {
  return Array.from(declMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([prop, val]) => `${prop}:${val.replace(/\s+/g, " ").trim()}`)
    .join(";");
}

const FONT_CSS_PROPS = new Set([
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
  "color",
]);

const MARGIN_CSS_PROPS = new Set([
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
]);

const PRESERVED_COMPONENT_CLASSES = new Set([
  "header-menu",
  "burger",
  "burger-span",
  "burger-span--top",
  "burger-span--bottom",
  "header-menu__drawer",
  "header-menu__list",
  "menu-active-point",
  "menu-horisontal",
  "menu-horisontal-active-point",
  "menu-vertical",
  "menu-vertical-active-point",
  "menu-item",
  "menu-link",
  "burger-wrap",
  "burger-drawer",
  "search-slot",
  "search-small",
  "search-trigger",
  "svg-search",
  "search-dropdown",
  "search-slot-inner",
  "field-t",
  "js-container-input",
  "field-t-legend",
  "field-t-span",
  "field-t-input",
  "field-t-label",
  "search-f__submit",
  "input-submit",
]);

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
  const canonicalByClass = new Map<string, string>();
  const classOccurrenceCounter = new Map<string, number>();

  function allocateUniqueFallbackClass(baseCls: string): string {
    let count = classOccurrenceCounter.get(baseCls) || 1;
    let candidate = "";
    do {
      count += 1;
      candidate = `${baseCls}-${count}`;
    } while (classStylesMap.has(candidate));
    classOccurrenceCounter.set(baseCls, count);
    return candidate;
  }

  function extractAndClean(node: HtmlNode): HtmlNode {
    const clsList = (node.class || "")
      .trim()
      .split(/\s+/)
      .filter(
        (c) =>
          Boolean(c) && (c.startsWith("font-") || !isSyntheticNodeClass(c)),
      );
    const fontClass = clsList.find((c) => c.startsWith("font-"));
    const hasFontClass = Boolean(fontClass);
    const isServiceIs = clsList.includes("is");

    const bemClass = isServiceIs
      ? "is"
      : clsList.find((c) => c.startsWith(`${sectionClass}__`)) ||
        clsList.find((c) => c.includes("__")) ||
        clsList.find((c) => c === sectionClass) ||
        clsList.find((c) => c === "container") ||
        clsList.find((c) => PRESERVED_COMPONENT_CLASSES.has(c));

    let nextClassList = clsList;
    let nextStyle = node.style || "";

    if (bemClass || fontClass) {
      const trimmedStyle = nextStyle.trim();

      if (trimmedStyle.includes("{") && bemClass) {
        const finalBody = `  ${replaceHexColorsWithVars(trimmedStyle, colorMap)}`;
        if (!classStylesMap.has(bemClass)) {
          classStylesMap.set(bemClass, finalBody);
          canonicalByClass.set(bemClass, finalBody.trim());
        } else if (
          !isServiceIs &&
          canonicalByClass.get(bemClass) !== finalBody.trim()
        ) {
          const uniqueCls = allocateUniqueFallbackClass(bemClass);
          classStylesMap.set(uniqueCls, finalBody);
          canonicalByClass.set(uniqueCls, finalBody.trim());
          nextClassList = nextClassList.map((c) =>
            c === bemClass ? uniqueCls : c,
          );
        }
        nextStyle = "";
      } else {
        const fontDeclMap = new Map<string, string>();
        const declMap = new Map<string, string>();

        if (trimmedStyle) {
          for (const rawDecl of trimmedStyle.split(";")) {
            const trimmed = rawDecl.trim();
            if (!trimmed) continue;
            const colonIdx = trimmed.indexOf(":");
            if (colonIdx === -1) continue;
            const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
            const val = trimmed.slice(colonIdx + 1).trim();
            if (!prop || !val) continue;

            if (bemClass !== "container" && MARGIN_CSS_PROPS.has(prop)) {
              continue;
            }

            const finalVal = replaceHexColorsWithVars(val, colorMap);

            if (hasFontClass && FONT_CSS_PROPS.has(prop)) {
              fontDeclMap.set(prop, finalVal);
              continue;
            }

            declMap.set(prop, finalVal);
          }
        }

        if (fontClass && fontDeclMap.size > 0) {
          const fontScssBody = Array.from(fontDeclMap.entries())
            .map(([prop, val]) => `  ${prop}: ${val};`)
            .join("\n");
          const fontCanonicalKey = buildCanonicalStyleKey(fontDeclMap);

          if (!classStylesMap.has(fontClass)) {
            classStylesMap.set(fontClass, fontScssBody);
            canonicalByClass.set(fontClass, fontCanonicalKey);
          } else if (canonicalByClass.get(fontClass) !== fontCanonicalKey) {
            const uniqueFontCls = allocateUniqueFallbackClass(fontClass);
            classStylesMap.set(uniqueFontCls, fontScssBody);
            canonicalByClass.set(uniqueFontCls, fontCanonicalKey);
            nextClassList = nextClassList.map((c) =>
              c === fontClass ? uniqueFontCls : c,
            );
          }
        }

        if (bemClass) {
          if (declMap.size > 0) {
            const scssBody = Array.from(declMap.entries())
              .map(([prop, val]) => `  ${prop}: ${val};`)
              .join("\n");
            const canonicalKey = buildCanonicalStyleKey(declMap);

            if (!classStylesMap.has(bemClass)) {
              classStylesMap.set(bemClass, scssBody);
              canonicalByClass.set(bemClass, canonicalKey);
            } else if (
              !isServiceIs &&
              canonicalByClass.get(bemClass) !== canonicalKey
            ) {
              const uniqueCls = allocateUniqueFallbackClass(bemClass);
              classStylesMap.set(uniqueCls, scssBody);
              canonicalByClass.set(uniqueCls, canonicalKey);
              nextClassList = nextClassList.map((c) =>
                c === bemClass ? uniqueCls : c,
              );
            }
          } else if (
            bemClass.includes("__") &&
            !classStylesMap.has(bemClass)
          ) {
            classStylesMap.set(bemClass, "");
            canonicalByClass.set(bemClass, "");
          }
        }

        if (trimmedStyle) {
          nextStyle = "";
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