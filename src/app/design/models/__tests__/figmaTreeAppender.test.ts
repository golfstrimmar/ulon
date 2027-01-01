import { describe, it, expect, vi, beforeEach } from "vitest";
import type { FigmaHtmlNode } from "../figmaTextNode.model";

const { mockSaveHtmlJson, mockSaveGlobalScss } = vi.hoisted(() => ({
  mockSaveHtmlJson: vi.fn(async () => {}),
  mockSaveGlobalScss: vi.fn(async () => {}),
}));

vi.mock("@/store/htmlStorage", () => ({
  getHtmlJson: vi.fn(async () => [
    {
      tag: "section",
      class: "existing",
      style: "",
      _key: "dup-key",
      children: [],
    },
  ]),
  getAllHtmlJson: vi.fn(async () => []),
  saveHtmlJson: mockSaveHtmlJson,
  getGlobalScss: vi.fn(async () => ""),
  saveGlobalScss: mockSaveGlobalScss,
}));

vi.mock("@/store/figmaColorStorage", () => ({
  getColorVariables: vi.fn(async () => []),
  embedColorVariablesIntoScss: vi.fn((scss: string) => scss),
}));

vi.mock("@/lib/styleHistory", () => ({
  styleHistory: {
    init: vi.fn(),
    push: vi.fn(),
  },
}));

import { appendNodesToTree } from "../figmaTreeAppender";

describe("figmaTreeAppender", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("extracts inline styles to SCSS, clears style to empty string, and deduplicates keys", async () => {
    const incoming: FigmaHtmlNode = {
      tag: "div",
      class: "figma-card",
      style: "background-color: #ffffff; border-radius: 12px;",
      _key: "dup-key",
      children: [],
    };

    const nextTree = await appendNodesToTree(incoming);

    expect(nextTree).toHaveLength(2);
    const added = nextTree[1];
    expect(added.style).toBe("");
    expect(added._key).toBeTruthy();
    expect(added._key).not.toBe("dup-key");

    expect(mockSaveHtmlJson).toHaveBeenCalledTimes(1);
    expect(mockSaveGlobalScss).toHaveBeenCalledTimes(1);
    const savedScss = (mockSaveGlobalScss.mock.calls[0] as unknown[])[0] as string;
    expect(savedScss).toContain(".figma-card");
    expect(savedScss).toContain("background-color: #ffffff");
  });

  it("splits background-color out of font-* typography classes into a separate element class", async () => {
    const incoming: FigmaHtmlNode = {
      tag: "p",
      text: "Hello",
      class: "font-roboto-500-15",
      style:
        "font-family: 'Roboto', sans-serif; font-size: 15px; font-weight: 500; text-align: left; color: var(--color-2); background-color: var(--color-9);",
      _figma: { name: "Badge Label" },
      children: [],
    };

    const nextTree = await appendNodesToTree(incoming);
    const added = nextTree[1];

    expect(added.class).toContain("font-roboto-500-15");
    expect(added.class).toContain("badge-label");

    const savedScss = (mockSaveGlobalScss.mock.calls[0] as unknown[])[0] as string;
    const fontBlockMatch = savedScss.match(/\.font-roboto-500-15\s*\{([^}]*)\}/);
    expect(fontBlockMatch).not.toBeNull();
    expect(fontBlockMatch![1]).toContain("text-align: left");
    expect(fontBlockMatch![1]).toContain("color: var(--color-2)");
    expect(fontBlockMatch![1]).not.toContain("background-color");

    const elemBlockMatch = savedScss.match(/\.badge-label\s*\{([^}]*)\}/);
    expect(elemBlockMatch).not.toBeNull();
    expect(elemBlockMatch![1]).toContain("background-color: var(--color-9)");
    expect(elemBlockMatch![1]).not.toContain("text-align");
    expect(elemBlockMatch![1]).not.toContain("color: var(--color-2)");
  });

  it("adds semantic BEM element classes (empty or with rare props like background-color) alongside font-* classes", async () => {
    const incoming: FigmaHtmlNode = {
      tag: "section",
      class: "",
      style: "background-color: var(--color-1);",
      _figma: { name: "Hero" },
      children: [
        {
          tag: "h2",
          text: "Title",
          class: "font-32-700",
          style: "font-size: 32px; font-weight: 700; color: var(--color-2);",
          children: [],
        },
        {
          tag: "p",
          text: "First text",
          class: "font-16-400",
          style: "font-size: 16px; font-weight: 400; color: var(--color-3);",
          children: [],
        },
        {
          tag: "p",
          text: "Second text with bg",
          class: "font-14-400",
          style:
            "font-size: 14px; font-weight: 400; color: var(--color-2); background-color: var(--color-9);",
          children: [],
        },
        {
          tag: "button",
          text: "Action",
          class: "font-15-600",
          style:
            "font-size: 15px; font-weight: 600; color: var(--color-1); background-color: var(--color-4);",
          children: [],
        },
        {
          tag: "a",
          text: "Read more",
          class: "font-14-500",
          style: "font-size: 14px; font-weight: 500; color: var(--color-4);",
          children: [],
        },
      ],
    };

    const nextTree = await appendNodesToTree(incoming);
    const hero = nextTree[1];
    const children = hero.children as FigmaHtmlNode[];

    expect(hero.class).toContain("hero");
    expect(children[0].class).toBe("font-32-700 hero__title");
    expect(children[1].class).toBe("font-16-400 hero__text");
    expect(children[2].class).toBe("font-14-400 hero__text-1");
    expect(children[3].class).toBe("font-15-600 hero__btn");
    expect(children[4].class).toBe("font-14-500 hero__link");

    const savedScss = (mockSaveGlobalScss.mock.calls[0] as unknown[])[0] as string;
    expect(savedScss).toMatch(/\.hero__title\s*\{\s*\}/);
    expect(savedScss).toMatch(/\.hero__text\s*\{\s*\}/);
    expect(savedScss).toMatch(
      /\.hero__text-1\s*\{[^}]*background-color:\s*var\(--color-9\)/,
    );
    expect(savedScss).toMatch(
      /\.hero__btn\s*\{[^}]*background-color:\s*var\(--color-4\)/,
    );
    expect(savedScss).toMatch(/\.hero__link\s*\{\s*\}/);
  });

  it("enforces <parent>__img class with position: relative and Figma width/height on any block containing .is + img", async () => {
    const incoming: FigmaHtmlNode = {
      tag: "div",
      class: "promo-card",
      style: "display: flex; flex-direction: column;",
      children: [
        {
          tag: "div",
          class: "",
          style: "",
          _figma: { width: 320, height: 210 },
          children: [
            {
              tag: "div",
              class: "is",
              style: "position: absolute !important; width: 100%; height: 100%;",
              children: [
                {
                  tag: "img",
                  class: "",
                  style: "",
                  attributes: { src: "/demo.webp", alt: "Promo" },
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    };

    const nextTree = await appendNodesToTree(incoming);
    const card = nextTree[1];
    const imgBlock = (card.children as FigmaHtmlNode[])[0];

    expect(imgBlock.class).toContain("promo-card__img");

    const savedScss = (mockSaveGlobalScss.mock.calls[0] as unknown[])[0] as string;
    const imgRuleMatch = savedScss.match(/\.promo-card__img\s*\{([^}]*)\}/);
    expect(imgRuleMatch).not.toBeNull();
    expect(imgRuleMatch![1]).toContain("position: relative");
    expect(imgRuleMatch![1]).toContain("width: 320px");
    expect(imgRuleMatch![1]).toContain("height: 210px");
  });
});