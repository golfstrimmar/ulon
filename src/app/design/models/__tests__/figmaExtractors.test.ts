import { describe, it, expect } from "vitest";
import {
  resolveHeadingTagByFontSize,
  resolveSemanticTextTag,
  buildColorMap,
  resolveColorWithMap,
  createHtmlNodeFromText,
  extractTextsFromJson,
} from "../figmaTextNode.model";
import { extractSvgsFromJson } from "../figmaSvgNode.model";
import { createHtmlNodeFromImage } from "../figmaImageNode.model";

describe("/design figmaTextNode.model", () => {
  it("resolves heading tags by font size and semantic rules", () => {
    expect(resolveHeadingTagByFontSize(36)).toBe("h2");
    expect(resolveHeadingTagByFontSize(26)).toBe("h3");
    expect(resolveHeadingTagByFontSize(20)).toBe("h4");
    expect(resolveHeadingTagByFontSize(17)).toBe("h5");
    expect(resolveHeadingTagByFontSize(14)).toBe("h6");

    expect(
      resolveSemanticTextTag({
        rawTag: "p",
        fontWeight: 700,
        fontSize: 32,
        hasChildren: false,
      }),
    ).toBe("h2");

    expect(
      resolveSemanticTextTag({
        rawTag: "a",
        fontWeight: 700,
        fontSize: 32,
      }),
    ).toBe("a");

    expect(
      resolveSemanticTextTag({
        rawTag: "p",
        text: "Catalog",
        hasChildren: false,
        hasBorder: true,
        hasPadding: true,
      }),
    ).toBe("button");

    expect(
      resolveSemanticTextTag({
        rawTag: "p",
        text: "Contact us",
        hasChildren: false,
        hasShadow: true,
        hasPadding: true,
      }),
    ).toBe("button");
  });

  it("maps hex colors to CSS/SCSS variables", () => {
    const colorMap = buildColorMap([
      "--color-1: #FF0000;",
      "$brand-dark: #112233;",
    ]);

    expect(resolveColorWithMap("#ff0000", colorMap)).toBe("var(--color-1)");
    expect(resolveColorWithMap("#112233", colorMap)).toBe("$brand-dark");
    expect(resolveColorWithMap("#999999", colorMap)).toBe("#999999");
  });

  it("extracts texts from Figma JSON and creates HtmlNode", () => {
    const input = JSON.stringify([
      {
        texts: [
          {
            id: "txt-1",
            tag: "p",
            text: "Hero Title",
            fontFamily: "Inter",
            fontSize: 32,
            fontWeight: 700,
            color: "#ff0000",
          },
        ],
      },
    ]);

    const items = extractTextsFromJson(input);
    expect(items).toHaveLength(1);
    expect(items[0].text).toBe("Hero Title");

    const colorMap = buildColorMap(["--color-1: #ff0000;"]);
    const node = createHtmlNodeFromText(items[0], colorMap);
    expect(node.tag).toBe("h2");
    expect(node.text).toBe("Hero Title");
    expect(node.style).toContain("var(--color-1)");
    expect(node.children).toEqual([]);
  });
});

describe("/design figmaSvgNode.model", () => {
  it("extracts only valid SVG entries from sections or root object", () => {
    const fromSections = extractSvgsFromJson([
      {
        svgs: [
          { id: "s1", name: "icon", content: "<svg viewBox='0 0 10 10'></svg>" },
          { id: "s2", name: "broken", content: "not an svg" },
        ],
      },
    ]);

    expect(fromSections).toHaveLength(1);
    expect(fromSections[0].id).toBe("s1");

    const fromRoot = extractSvgsFromJson({
      svgs: [{ id: "s3", name: "logo", content: "<svg></svg>" }],
    });
    expect(fromRoot).toHaveLength(1);
    expect(fromRoot[0].name).toBe("logo");
  });
});

describe("/design figmaImageNode.model", () => {
  it("creates img-box wrapper node with rounded dimensions and alt text", () => {
    const node = createHtmlNodeFromImage({
      name: "hero-banner.png",
      activeBase64: "data:image/png;base64,AAA",
      width: 320.4,
      height: 180.6,
      figmaMeta: { x: 10, y: 20, width: 320.4, height: 180.6 },
    });

    expect(node.tag).toBe("div");
    expect(node.class).toBe("img-box");
    expect(node.style).toContain("width: 320px");
    expect(node.style).toContain("height: 181px");
    expect(Array.isArray(node.children)).toBe(true);
    const innerWrapper = (node.children as any[])[0];
    expect(innerWrapper.tag).toBe("div");
    expect(innerWrapper.class).toBe("is");
    const imgChild = innerWrapper.children[0];
    expect(imgChild.tag).toBe("img");
    expect(imgChild.attributes.alt).toBe("hero-banner");
    expect(imgChild.attributes.src).toBe("data:image/png;base64,AAA");
  });
});
