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

describe("useCanvasStore", () => {
  beforeEach(() => {
    useCanvasStore.setState({
      currentJson: [],
      historyStack: [],
      futureStack: [],
      canUndo: false,
      canRedo: false,
      isSplit: false,
      rightKeys: new Set(),
      collapsedKeys: new Set(),
      selectedKeys: new Set(),
      activeSectionKey: null,
      isolatedExtraKeys: [],
      clickedKey: null,
    });
  });

  it("toggles split mode and moves root keys between left and right panes", () => {
    const n1 = makeNode("k1");
    const n2 = makeNode("k2", { children: [makeNode("k2-child")] });

    useCanvasStore.getState().setCurrentJson([n1, n2]);
    useCanvasStore.getState().toggleSplitMode();
    expect(useCanvasStore.getState().isSplit).toBe(true);

    useCanvasStore.getState().moveKeysToRightPane(["k2"]);
    expect(Array.from(useCanvasStore.getState().rightKeys)).toEqual([
      "k2",
      "k2-child",
    ]);

    useCanvasStore.getState().moveKeysToLeftPane(["k2"]);
    expect(useCanvasStore.getState().rightKeys.size).toBe(0);
  });

  it("toggles collapsed keys", () => {
    useCanvasStore.getState().toggleCollapseKey("k1");
    expect(useCanvasStore.getState().collapsedKeys.has("k1")).toBe(true);

    useCanvasStore.getState().toggleCollapseKey("k1");
    expect(useCanvasStore.getState().collapsedKeys.has("k1")).toBe(false);
  });

  it("supports persist with history, undo, and redo", async () => {
    const v1 = [makeNode("n1", { text: "v1" })];
    const v2 = [makeNode("n1", { text: "v2" })];

    useCanvasStore.getState().setCurrentJson(v1);
    await useCanvasStore.getState().persist(v2, true);

    expect(useCanvasStore.getState().currentJson[0].text).toBe("v2");
    expect(useCanvasStore.getState().canUndo).toBe(true);
    expect(useCanvasStore.getState().canRedo).toBe(false);

    await useCanvasStore.getState().undo();
    expect(useCanvasStore.getState().currentJson[0].text).toBe("v1");
    expect(useCanvasStore.getState().canUndo).toBe(false);
    expect(useCanvasStore.getState().canRedo).toBe(true);

    await useCanvasStore.getState().redo();
    expect(useCanvasStore.getState().currentJson[0].text).toBe("v2");
    expect(useCanvasStore.getState().canUndo).toBe(true);
    expect(useCanvasStore.getState().canRedo).toBe(false);
  });

  it("appends new nodes right after isolated activeSectionKey and tracks isolatedExtraKeys", async () => {
    const tree = [makeNode("s1"), makeNode("s2"), makeNode("s3")];
    useCanvasStore.getState().setCurrentJson(tree);
    useCanvasStore.getState().setActiveSectionKey("s1");

    await useCanvasStore.getState().appendRawNodes(makeNode("new-1"));
    await useCanvasStore.getState().appendRawNodes(makeNode("new-2"));

    const state = useCanvasStore.getState();
    expect(state.currentJson.map((n) => n._key)).toEqual([
      "s1",
      "new-1",
      "new-2",
      "s2",
      "s3",
    ]);
    expect(state.isolatedExtraKeys).toEqual(["new-1", "new-2"]);

    useCanvasStore.getState().setActiveSectionKey(null);
    expect(useCanvasStore.getState().isolatedExtraKeys).toEqual([]);
  });

  it("places and moves insertion marker right after target node via placeMarkerAtNode", async () => {
    const tree = [makeNode("n1"), makeNode("n2"), makeNode("n3")];
    useCanvasStore.getState().setCurrentJson(tree);

    await useCanvasStore.getState().placeMarkerAtNode("n1");
    let keys = useCanvasStore.getState().currentJson.map((n) => n._key);
    expect(keys).toHaveLength(4);
    expect(keys[0]).toBe("n1");
    expect(keys[2]).toBe("n2");
    const firstMarkerKey = keys[1];

    await useCanvasStore.getState().placeMarkerAtNode("n3");
    keys = useCanvasStore.getState().currentJson.map((n) => n._key);
    expect(keys).toHaveLength(4);
    expect(keys[0]).toBe("n1");
    expect(keys[1]).toBe("n2");
    expect(keys[2]).toBe("n3");
    expect(keys[3]).not.toBe(firstMarkerKey);

    await useCanvasStore.getState().removeMarkerNode();
    expect(useCanvasStore.getState().currentJson.map((n) => n._key)).toEqual([
      "n1",
      "n2",
      "n3",
    ]);
  });
});
