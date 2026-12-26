import { describe, it, expect } from "vitest";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  moveNodesGroup,
  duplicateNodesGroup,
  createMarkerNode,
  findMarkerKeyInTree,
  replaceMarkerWithNodes,
  prepareAppendedNodes,
  isMarkerNode,
  resolveIsolatedNodes,
} from "../../canvasModel";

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

describe("Plaza tree movements (moveNodesGroup & duplicateNodesGroup)", () => {
  it("moves a node before, after, and inside another node", () => {
    const a = makeNode("a");
    const b = makeNode("b");
    const c = makeNode("c");
    const tree = [a, b, c];

    const movedBefore = moveNodesGroup(tree, ["c"], "a", "before");
    expect(movedBefore.map((n) => n._key)).toEqual(["c", "a", "b"]);

    const movedAfter = moveNodesGroup(tree, ["a"], "b", "after");
    expect(movedAfter.map((n) => n._key)).toEqual(["b", "a", "c"]);

    const movedInside = moveNodesGroup(tree, ["c"], "a", "inside");
    expect(movedInside.map((n) => n._key)).toEqual(["a", "b"]);
    expect((movedInside[0].children as HtmlNode[]).map((n) => n._key)).toEqual([
      "c",
    ]);
  });

  it("prevents moving a parent node into itself or its own descendant", () => {
    const child = makeNode("child");
    const parent = makeNode("parent", { children: [child] });
    const tree = [parent];

    expect(moveNodesGroup(tree, ["parent"], "parent", "before")).toBe(tree);
    expect(moveNodesGroup(tree, ["parent"], "child", "inside")).toBe(tree);
  });

  it("duplicates a node group with fresh unique keys", () => {
    const tree = [
      makeNode("card", {
        class: "card",
        children: [makeNode("title", { tag: "h2", text: "Hi" })],
      }),
    ];

    const duplicated = duplicateNodesGroup(tree, ["card"]);
    expect(duplicated).toHaveLength(2);
    expect(duplicated[0]._key).toBe("card");
    expect(duplicated[1]._key).toBeTruthy();
    expect(duplicated[1]._key).not.toBe("card");

    const clonedChildren = duplicated[1].children as HtmlNode[];
    expect(clonedChildren).toHaveLength(1);
    expect(clonedChildren[0]._key).not.toBe("title");
    expect(clonedChildren[0].text).toBe("Hi");
  });
});

describe("Plaza marker flow", () => {
  it("creates, finds, and replaces a marker node", () => {
    const marker = createMarkerNode();
    expect(isMarkerNode(marker)).toBe(true);

    const tree = [makeNode("sec-1", { children: [marker] })];
    const foundKey = findMarkerKeyInTree(tree);
    expect(foundKey).toBe(marker._key);

    const inserted = makeNode("new-1", { text: "Inserted" });
    const { nextTree, replaced } = replaceMarkerWithNodes(
      tree,
      foundKey!,
      [inserted],
      false,
    );

    expect(replaced).toBe(true);
    expect(findMarkerKeyInTree(nextTree)).toBeNull();
    expect((nextTree[0].children as HtmlNode[])[0]._key).toBe("new-1");
  });

  it("prepares appended nodes with marker replacement and split-pane right keys", () => {
    const marker = createMarkerNode();
    const currentTree = [makeNode("root", { children: [marker] })];
    const raw = makeNode("hero", {
      class: "hero",
      style: "padding: 20px;",
    });

    const result = prepareAppendedNodes(currentTree, raw, true, {
      markerKey: marker._key,
      keepMarker: true,
      markerInRightPane: true,
    });

    expect(result.replacedMarkerKey).toBe(marker._key);
    expect(result.extractedScss).toContain(".hero");
    expect(result.addedRightKeys).toHaveLength(1);
    expect(findMarkerKeyInTree(result.nextTree)).toBe(marker._key);
  });

  it("inserts appended nodes right after insertAfterKey when isolated", () => {
    const currentTree = [
      makeNode("sec-1"),
      makeNode("sec-2"),
      makeNode("sec-3"),
    ];
    const raw = makeNode("inserted-1", { text: "New" });

    const result = prepareAppendedNodes(currentTree, raw, true, {
      insertAfterKey: "sec-1",
      insertAfterInRightPane: false,
    });

    expect(result.insertedAfterKey).toBe("sec-1");
    expect(result.insertedNodeKeys).toEqual(["inserted-1"]);
    expect(result.addedRightKeys).toEqual([]);
    expect(result.nextTree.map((n) => n._key)).toEqual([
      "sec-1",
      "inserted-1",
      "sec-2",
      "sec-3",
    ]);
  });

  it("resolves isolated node with extra inserted nodes and avoids duplicates if moved inside", () => {
    const childMovedInside = makeNode("extra-1");
    const tree = [
      makeNode("sec-1", { children: [childMovedInside] }),
      makeNode("extra-2"),
      makeNode("sec-2"),
    ];

    const resolved = resolveIsolatedNodes(tree, "sec-1", [
      "extra-1",
      "extra-2",
      "missing-key",
    ]);

    expect(resolved?.map((n) => n._key)).toEqual(["sec-1", "extra-2"]);
  });
});
