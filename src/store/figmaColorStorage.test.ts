import { describe, expect, it } from "vitest";
import { extractColorVariablesFromScss } from "./figmaColorStorage";

describe("extractColorVariablesFromScss", () => {
  it("extracts color variables from component selectors and var() color fallbacks", () => {
    const scss = `
:root {
  --accent: #0d9488;
}

.bunner-slider {
  --banner-bg: var(--slate-900, #0f172a);
  --banner-text: var(--color-white, #ffffff);
  --banner-accent: var(--accent, #2563eb);
  --layout-width: 100%;
  --layout-gap: var(--spacing, 12px);
  --color-reference-without-fallback: var(--existing-color);
}
`;

    expect(extractColorVariablesFromScss(scss)).toEqual([
      "--accent: #0d9488;",
      "--banner-bg: var(--slate-900, #0f172a);",
      "--banner-text: var(--color-white, #ffffff);",
      "--banner-accent: var(--accent, #2563eb);",
    ]);
  });

  it("keeps a root token value authoritative over a component-local declaration", () => {
    const scss = `
:root {
  --accent: #0d9488;
}

.component {
  --accent: #2563eb;
}
`;

    expect(extractColorVariablesFromScss(scss)).toEqual([
      "--accent: #0d9488;",
    ]);
  });
});
