import { describe, it, expect, beforeEach, vi } from "vitest";
import type { HtmlNode } from "@/types/HtmlNode";

vi.mock("@/store/htmlStorage", () => ({
  getHtmlJson: vi.fn(async () => null),
  saveHtmlJson: vi.fn(async () => {}),
  deleteHtmlJson: vi.fn(async () => {}),
  getGlobalScss: vi.fn(async () => ""),
  saveGlobalScss: vi.fn(async () => {}),
  getGlobalJs: vi.fn(async () => ""),
  saveGlobalJs: vi.fn(async () => {}),
}));

vi.mock("@/lib/styleHistory", () => ({
  styleHistory: {
    getCurrent: vi.fn(() => ""),
    push: vi.fn(),
  },
}));

vi.mock("@/lib/scriptsHistory", () => ({
  scriptsHistory: {
    getCurrent: vi.fn(() => []),
    push: vi.fn(),
  },
}));

import { useCanvasStore } from "../useCanvasStore";

const makeNode = (
  key: string,
  overrides: Partial<HtmlNode> = {},
): HtmlNode => ({
  tag: "div",
  class: "",
  style: "",
  _key: key,
  children: [],
  ...overrides,
});

describe("useCanvasStore rapid-click & stress tests", () => {
  beforeEach(() => {
    useCanvasStore.setState({
      currentJson: [],
      historyStack: [],
      futureStack: [],
      canUndo: false,
      canRedo: false,
      isSplit: false,
      isDonorMode: false,
      isTemplateMode: false,
      rightKeys: new Set(),
      collapsedKeys: new Set(),
      selectedKeys: new Set(),
      activeSectionKey: null,
      clickedKey: null,
      templateSlotKeys: [],
      activeCloneSlotKeys: [],
    });
  });

  it("handles rapid repeated undo and redo clicks beyond stack bounds without corrupting state", async () => {
    useCanvasStore.getState().setCurrentJson([makeNode("n1", { text: "v0" })]);
    await useCanvasStore
      .getState()
      .persist([makeNode("n1", { text: "v1" })], true);
    await useCanvasStore
      .getState()
      .persist([makeNode("n1", { text: "v2" })], true);

    // 10 rapid undo clicks in a row (only 2 history entries exist)
    for (let i = 0; i < 10; i++) {
      await useCanvasStore.getState().undo();
    }

    expect(useCanvasStore.getState().currentJson[0].text).toBe("v0");
    expect(useCanvasStore.getState().canUndo).toBe(false);
    expect(useCanvasStore.getState().canRedo).toBe(true);
    expect(useCanvasStore.getState().historyStack).toHaveLength(0);
    expect(useCanvasStore.getState().futureStack).toHaveLength(2);

    // 10 rapid redo clicks in a row
    for (let i = 0; i < 10; i++) {
      await useCanvasStore.getState().redo();
    }

    expect(useCanvasStore.getState().currentJson[0].text).toBe("v2");
    expect(useCanvasStore.getState().canUndo).toBe(true);
    expect(useCanvasStore.getState().canRedo).toBe(false);
    expect(useCanvasStore.getState().historyStack).toHaveLength(2);
    expect(useCanvasStore.getState().futureStack).toHaveLength(0);
  });

  it("caps historyStack at 50 snapshots under 65 rapid persist calls", async () => {
    useCanvasStore.getState().setCurrentJson([makeNode("n1", { text: "0" })]);

    for (let i = 1; i <= 65; i++) {
      await useCanvasStore
        .getState()
        .persist([makeNode("n1", { text: String(i) })], true);
    }

    expect(useCanvasStore.getState().currentJson[0].text).toBe("65");
    expect(useCanvasStore.getState().historyStack.length).toBeLessThanOrEqual(
      50,
    );
    expect(useCanvasStore.getState().canUndo).toBe(true);
  });

  it("stays consistent on rapid toggling of split, collapse-all, and donor modes", () => {
    const tree = [makeNode("p1", { children: [makeNode("c1")] })];
    useCanvasStore.getState().setCurrentJson(tree);

    for (let i = 0; i < 11; i++) {
      useCanvasStore.getState().toggleSplitMode();
      useCanvasStore.getState().toggleDonorMode();
      useCanvasStore.getState().toggleCollapseAll();
    }

    // 11 (odd) toggles from false/empty -> true/collapsed
    expect(useCanvasStore.getState().isSplit).toBe(true);
    expect(useCanvasStore.getState().isDonorMode).toBe(true);
    expect(useCanvasStore.getState().collapsedKeys.has("p1")).toBe(true);

    // One more toggle (12th, even) -> back to initial
    useCanvasStore.getState().toggleSplitMode();
    useCanvasStore.getState().toggleDonorMode();
    useCanvasStore.getState().toggleCollapseAll();

    expect(useCanvasStore.getState().isSplit).toBe(false);
    expect(useCanvasStore.getState().isDonorMode).toBe(false);
    expect(useCanvasStore.getState().collapsedKeys.size).toBe(0);
  });

  it("handles rapid repeated deleteNode and clearCanvasTree calls idempotently", async () => {
    useCanvasStore
      .getState()
      .setCurrentJson([makeNode("a"), makeNode("b"), makeNode("c")]);

    // Rapidly delete the same node multiple times
    await Promise.all([
      useCanvasStore.getState().deleteNode("b"),
      useCanvasStore.getState().deleteNode("b"),
      useCanvasStore.getState().deleteNode("b"),
    ]);

    expect(useCanvasStore.getState().currentJson.map((n) => n._key)).toEqual([
      "a",
      "c",
    ]);

    // Rapidly clear canvas multiple times
    await Promise.all([
      useCanvasStore.getState().clearCanvasTree(),
      useCanvasStore.getState().clearCanvasTree(),
    ]);

    expect(useCanvasStore.getState().currentJson).toEqual([]);
    expect(useCanvasStore.getState().activeSectionKey).toBeNull();
    expect(useCanvasStore.getState().selectedKeys.size).toBe(0);
  });
});
