import { describe, it, expect } from "vitest";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  findNodeInTree,
  findRootAncestorKey,
  ensureUniqueKeys,
  getAllCollapsibleKeys,
  computeToggledCollapsedKeys,
  splitWorkspaceNodes,
  extractStylesAndScriptsFromNodes,
  extractDonorNodes,
  mergeDonorIntoTarget,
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
import { describe, it, expect } from "vitest";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  findNodeInTree,
  findRootAncestorKey,
  ensureUniqueKeys,
  getAllCollapsibleKeys,
  computeToggledCollapsedKeys,
  splitWorkspaceNodes,
  extractStylesAndScriptsFromNodes,
  extractDonorNodes,
  mergeDonorIntoTarget,
  deduplicateScssBlocks,
  pruneEmptyClassesFromNodes,
  extractClassesWithCssProperties,
  mergeScssWithoutDuplicates,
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

describe("canvasModel treeUtils", () => {
  it("finds nested nodes and root ancestor key", () => {
    const child = makeNode("child-1", { tag: "span", text: "Hello" });
    const root = makeNode("root-1", { children: [child] });
    const tree = [root, makeNode("root-2")];

    expect(findNodeInTree(tree, "child-1")).toBe(child);
    expect(findNodeInTree(tree, "missing")).toBeNull();
    expect(findRootAncestorKey(tree, "child-1")).toBe("root-1");
    expect(findRootAncestorKey(tree, "root-2")).toBe("root-2");
    expect(findRootAncestorKey(tree, "missing")).toBeNull();
  });

  it("assigns unique keys when missing or duplicated", () => {
    const tree = [
      makeNode("dup", {
        children: [makeNode("dup"), makeNode("", { _key: undefined })],
      }),
    ];

    const normalized = ensureUniqueKeys(tree);
    const rootKey = normalized[0]._key;
    const children = normalized[0].children as HtmlNode[];

    expect(rootKey).toBe("dup");
    expect(children[0]._key).toBeTruthy();
    expect(children[0]._key).not.toBe("dup");
    expect(children[1]._key).toBeTruthy();
    expect(children[1]._key).not.toBe(children[0]._key);
  });

  it("collects collapsible keys and toggles collapse-all state", () => {
    const tree = [
      makeNode("p1", {
        children: [makeNode("p2", { children: [makeNode("leaf")] })],
      }),
      makeNode("single"),
    ];

    expect(getAllCollapsibleKeys(tree)).toEqual(["p1", "p2"]);

    const collapsedAll = computeToggledCollapsedKeys(tree, new Set());
    expect(Array.from(collapsedAll)).toEqual(["p1", "p2"]);

    const expandedAll = computeToggledCollapsedKeys(tree, collapsedAll);
    expect(expandedAll.size).toBe(0);
  });

  it("splits workspace nodes between left and right panes only when split is active", () => {
    const n1 = makeNode("k1");
    const n2 = makeNode("k2");
    const n3 = makeNode("k3");
    const tree = [n1, n2, n3];
    const rightKeys = new Set(["k2"]);

    expect(splitWorkspaceNodes(tree, rightKeys, false)).toEqual({
      leftNodes: tree,
      rightNodes: [],
    });

    expect(splitWorkspaceNodes(tree, rightKeys, true)).toEqual({
      leftNodes: [n1, n3],
      rightNodes: [n2],
    });
  });
});

describe("canvasModel stylesAndScriptsUtils", () => {
  it("extracts inline styles into SCSS rules and separates script tags", () => {
    const tree: HtmlNode[] = [
      makeNode("card-1", {
        class: "hero-card",
        style: "color: red; padding: 12px;",
        children: [
          makeNode("scr-1", {
            tag: "script",
            text: "/* @component: .hero-card */\nconsole.log('hi');",
          }),
        ],
      }),
    ];

    const { cleanNodes, extractedScss, extractedScripts } =
      extractStylesAndScriptsFromNodes(tree);

    expect(cleanNodes).toHaveLength(1);
    expect(cleanNodes[0].style).toBeUndefined();
    expect(cleanNodes[0].children).toEqual([]);
    expect(extractedScss).toContain(".hero-card {");
    expect(extractedScss).toContain("color: red; padding: 12px;");
    expect(extractedScripts).toEqual([
      {
        name: "hero-card",
        code: "/* @component: .hero-card */\nconsole.log('hi');",
      },
    ]);
  });

  it("removes duplicate SCSS blocks with matching class and properties and drops empty blocks", () => {
    const rawScss = `
.slide-content {
  height: 100%; padding: 24px;
}
.ai-reviews__stars {
  color: gold; font-size: 14px;
}
.slide-content {
padding: 24px; height: 100%;
}
.ai-reviews__stars {
  color: gold; font-size: 14px;
}
.empty-parasite {}
.empty-nested { &:hover {} }
.ai-reviews-slider__arrow-icon {
  display: inline-flex; width: 20px;
}
.ai-reviews-slider__arrow-icon {
  display: inline-flex; width: 20px;
}
`;
    const cleaned = deduplicateScssBlocks(rawScss);
    expect(cleaned.match(/\.slide-content\s*\{/g)).toHaveLength(1);
    expect(cleaned.match(/\.ai-reviews__stars\s*\{/g)).toHaveLength(1);
    expect(cleaned.match(/\.ai-reviews-slider__arrow-icon\s*\{/g)).toHaveLength(
      1,
    );
    expect(cleaned).not.toContain(".empty-parasite");
    expect(cleaned).not.toContain(".empty-nested");

    const merged = mergeScssWithoutDuplicates(rawScss, "");
    expect(merged.match(/\.slide-content\s*\{/g)).toHaveLength(1);
  });

  it("prunes parasitic empty classes while preserving CSS-backed, JS-referenced, and utility classes", () => {
    const scss = `
.ai-reviews { padding: 72px 20px; }
.empty-only {}
.bg-test { background: url(/img/dot.png); .dot-item { width: 8px; } }
`;
    const js = `
document.querySelectorAll('.tabs__btn').forEach(el => {
  el.classList.add('is-open', 'active-tab');
  el.classList.replace('old-hook', 'new-hook');
});
new Swiper('.custom-swiper', { bulletClass: 'custom-bullet', bulletActiveClass: 'is-active' });
`;

    const cssClasses = extractClassesWithCssProperties(scss);
    expect(cssClasses.has("ai-reviews")).toBe(true);
    expect(cssClasses.has("dot-item")).toBe(true);
    expect(cssClasses.has("png")).toBe(false);
    expect(cssClasses.has("empty-only")).toBe(false);

    const nodes: HtmlNode[] = [
      makeNode("n1", {
        class:
          "ai-reviews empty-only node-1770000000000 el-abc123 card tabs__btn is-open active-tab new-hook custom-bullet swiper-slide flex",
      }),
    ];

    const pruned = pruneEmptyClassesFromNodes(nodes, scss, js);
    expect(pruned[0].class).toBe(
      "ai-reviews tabs__btn is-open active-tab new-hook custom-bullet swiper-slide flex",
    );
  });
});

describe("canvasModel donorAndTemplateUtils", () => {
  it("extracts donor items with text, img src, or svg", () => {
    const tree: HtmlNode[] = [
      makeNode("box", {
        children: [
          makeNode("t1", { tag: "p", text: "Title" }),
          makeNode("img1", {
            tag: "img",
            attributes: { src: "/pic.png" },
          }),
          makeNode("svg1", {
            tag: "svg",
            children: [makeNode("path1", { tag: "path", text: "ignored" })],
          }),
        ],
      }),
    ];

    const donors = extractDonorNodes(tree);
    expect(donors.map((d) => d.key)).toEqual(["t1", "img1", "svg1"]);
    expect(donors[1].imgSrc).toBe("/pic.png");
    expect(donors[2].isSvg).toBe(true);
  });

  it("merges donor text and classes into target and removes donor", () => {
    const tree: HtmlNode[] = [
      makeNode("target", { tag: "p", class: "title", text: "Old" }),
      makeNode("donor", { tag: "p", class: "accent", text: "New" }),
    ];

    const next = mergeDonorIntoTarget(tree, ["donor"], "target");
    expect(next).toHaveLength(1);
    expect(next[0].text).toBe("New");
    expect(next[0].class).toBe("title accent");
  });
});
describe("canvasModel treeUtils", () => {
  it("finds nested nodes and root ancestor key", () => {
    const child = makeNode("child-1", { tag: "span", text: "Hello" });
    const root = makeNode("root-1", { children: [child] });
    const tree = [root, makeNode("root-2")];

    expect(findNodeInTree(tree, "child-1")).toBe(child);
    expect(findNodeInTree(tree, "missing")).toBeNull();
    expect(findRootAncestorKey(tree, "child-1")).toBe("root-1");
    expect(findRootAncestorKey(tree, "root-2")).toBe("root-2");
    expect(findRootAncestorKey(tree, "missing")).toBeNull();
  });

  it("assigns unique keys when missing or duplicated", () => {
    const tree = [
      makeNode("dup", {
        children: [makeNode("dup"), makeNode("", { _key: undefined })],
      }),
    ];

    const normalized = ensureUniqueKeys(tree);
    const rootKey = normalized[0]._key;
    const children = normalized[0].children as HtmlNode[];

    expect(rootKey).toBe("dup");
    expect(children[0]._key).toBeTruthy();
    expect(children[0]._key).not.toBe("dup");
    expect(children[1]._key).toBeTruthy();
    expect(children[1]._key).not.toBe(children[0]._key);
  });

  it("collects collapsible keys and toggles collapse-all state", () => {
    const tree = [
      makeNode("p1", {
        children: [makeNode("p2", { children: [makeNode("leaf")] })],
      }),
      makeNode("single"),
    ];

    expect(getAllCollapsibleKeys(tree)).toEqual(["p1", "p2"]);

    const collapsedAll = computeToggledCollapsedKeys(tree, new Set());
    expect(Array.from(collapsedAll)).toEqual(["p1", "p2"]);

    const expandedAll = computeToggledCollapsedKeys(tree, collapsedAll);
    expect(expandedAll.size).toBe(0);
  });

  it("splits workspace nodes between left and right panes only when split is active", () => {
    const n1 = makeNode("k1");
    const n2 = makeNode("k2");
    const n3 = makeNode("k3");
    const tree = [n1, n2, n3];
    const rightKeys = new Set(["k2"]);

    expect(splitWorkspaceNodes(tree, rightKeys, false)).toEqual({
      leftNodes: tree,
      rightNodes: [],
    });

    expect(splitWorkspaceNodes(tree, rightKeys, true)).toEqual({
      leftNodes: [n1, n3],
      rightNodes: [n2],
    });
  });
});

describe("canvasModel stylesAndScriptsUtils", () => {
  it("extracts inline styles into SCSS rules and separates script tags", () => {
    const tree: HtmlNode[] = [
      makeNode("card-1", {
        class: "hero-card",
        style: "color: red; padding: 12px;",
        children: [
          makeNode("scr-1", {
            tag: "script",
            text: "/* @component: .hero-card */\nconsole.log('hi');",
          }),
        ],
      }),
    ];

    const { cleanNodes, extractedScss, extractedScripts } =
      extractStylesAndScriptsFromNodes(tree);

    expect(cleanNodes).toHaveLength(1);
    expect(cleanNodes[0].style).toBeUndefined();
    expect(cleanNodes[0].children).toEqual([]);
    expect(extractedScss).toContain(".hero-card {");
    expect(extractedScss).toContain("color: red; padding: 12px;");
    expect(extractedScripts).toEqual([
      {
        name: "hero-card",
        code: "/* @component: .hero-card */\nconsole.log('hi');",
      },
    ]);
  });
});

describe("canvasModel donorAndTemplateUtils", () => {
  it("extracts donor items with text, img src, or svg", () => {
    const tree: HtmlNode[] = [
      makeNode("box", {
        children: [
          makeNode("t1", { tag: "p", text: "Title" }),
          makeNode("img1", {
            tag: "img",
            attributes: { src: "/pic.png" },
          }),
          makeNode("svg1", {
            tag: "svg",
            children: [makeNode("path1", { tag: "path", text: "ignored" })],
          }),
        ],
      }),
    ];

    const donors = extractDonorNodes(tree);
    expect(donors.map((d) => d.key)).toEqual(["t1", "img1", "svg1"]);
    expect(donors[1].imgSrc).toBe("/pic.png");
    expect(donors[2].isSvg).toBe(true);
  });

  it("merges donor text and classes into target and removes donor", () => {
    const tree: HtmlNode[] = [
      makeNode("target", { tag: "p", class: "title", text: "Old" }),
      makeNode("donor", { tag: "p", class: "accent", text: "New" }),
    ];

    const next = mergeDonorIntoTarget(tree, ["donor"], "target");
    expect(next).toHaveLength(1);
    expect(next[0].text).toBe("New");
    expect(next[0].class).toBe("title accent");
  });
});
