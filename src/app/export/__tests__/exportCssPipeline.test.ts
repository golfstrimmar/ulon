import { describe, it, expect, vi, beforeEach } from "vitest";
import { purgeUnusedCss } from "@/lib/cssPurger";
import { deduplicateCss } from "@/lib/cssDeduper";

const { mockCompileScssAction } = vi.hoisted(() => ({
  mockCompileScssAction: vi.fn(async (scss: string) => ({
    success: true,
    css: scss.replace(/\$accent/g, "#ff0000"),
  })),
}));

vi.mock("@/actions/scss.actions", () => ({
  compileScssAction: mockCompileScssAction,
}));

vi.mock("@/store/htmlStorage", () => ({
  getHtmlJson: vi.fn(async () => [
    {
      tag: "section",
      class: "hero active",
      style: "",
      _key: "sec-1",
      children: [],
    },
  ]),
  getGlobalScss: vi.fn(async () => ".hero { color: var(--color-1); border-color: $accent; }"),
  getGlobalJs: vi.fn(async () => ""),
  getFontsSettings: vi.fn(async () => ({ fonts: [], defaultFont: "" })),
}));

vi.mock("@/store/figmaColorStorage", () => ({
  getColorVariables: vi.fn(async () => [
    "--color-1: #112233;",
    "--banner-bg: var(--slate-900, #0f172a);",
    "$accent: #ff0000;",
  ]),
}));

import { buildProductionBundle } from "../models/productionBuilder";

describe("export CSS pipeline (cssPurger & cssDeduper)", () => {
  it("preserves commented reset and :root blocks during purge", () => {
    const html = `<div class="card active" data-open="1">Hello</div>`;
    const css = `
/* === Reset === */
*, *::before, *::after { box-sizing: border-box; }

/* === Figma Color Variables === */
:root { --color-1: #112233; }

.card, .box { padding: 12px; }
.card.active { color: red; }
.card[data-open="1"] { display: block; }
.unused-rule { display: none; }
`;

    const res = purgeUnusedCss(html, css);
    expect(res.css).toContain("box-sizing: border-box");
    expect(res.css).toContain("--color-1: #112233");
    expect(res.css).toContain(".card, .box");
    expect(res.css).toContain(".card.active");
    expect(res.css).toContain('.card[data-open="1"]');
    expect(res.css).not.toContain(".unused-rule");
  });

  it("does not split data:image SVG URLs containing semicolons in deduplicateCss", () => {
    const css = `
.icon {
  background-image: url("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=");
  color: red;
}
.icon {
  color: blue;
}
`;
    const out = deduplicateCss(css);
    expect(out).toContain(
      'background-image: url("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=");',
    );
    expect(out).toContain("color: blue;");
    expect(out).not.toContain("color: red;");
  });

  it("passes only $ SCSS variables to compileScssAction and keeps :root --vars in final CSS", async () => {
    const bundle = await buildProductionBundle({ purge: true, dedup: true });

    expect(mockCompileScssAction).toHaveBeenCalledTimes(1);
    const passedScss = mockCompileScssAction.mock.calls[0][0] as string;
    expect(passedScss).toContain("$accent: #ff0000;");
    expect(passedScss).not.toContain("--color-1: #112233;");

    expect(bundle.css).toContain("box-sizing: border-box");
    expect(bundle.css).toContain("--color-1: #112233;");
    expect(bundle.css).toContain(
      "--banner-bg: var(--slate-900, #0f172a);",
    );
    expect(bundle.css).toContain(".hero");
    expect(bundle.html).not.toContain("data-node-key");
  });
});
