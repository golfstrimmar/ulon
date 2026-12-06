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
});
