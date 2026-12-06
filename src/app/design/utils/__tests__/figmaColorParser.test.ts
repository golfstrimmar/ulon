import { describe, it, expect } from "vitest";
import { parseFigmaColors, generateScss } from "../figmaColorParser";

describe("figmaColorParser", () => {
  it("returns empty tokens for empty input", () => {
    expect(parseFigmaColors("")).toEqual({ tokens: [], error: null });
    expect(parseFigmaColors("   ")).toEqual({ tokens: [], error: null });
  });

  it("returns an error for invalid JSON or non-array root", () => {
    const invalidJson = parseFigmaColors("{bad json");
    expect(invalidJson.tokens).toEqual([]);
    expect(invalidJson.error).toBeTruthy();

    expect(parseFigmaColors({ colors: [] })).toEqual({
      tokens: [],
      error: "Root element must be an array: [...]",
    });
  });

  it("extracts color tokens and generates :root SCSS variables", () => {
    const input = JSON.stringify([
      { name: "meta" },
      {
        colors: [
          { hex: "#ffffff", original: "rgb(255, 255, 255)" },
          { hex: "#111827", original: "rgba(17, 24, 39, 1)" },
        ],
      },
    ]);

    const result = parseFigmaColors(input);
    expect(result.error).toBeNull();
    expect(result.tokens).toEqual([
      {
        varName: "--color-1",
        hex: "#ffffff",
        original: "rgb(255, 255, 255)",
      },
      {
        varName: "--color-2",
        hex: "#111827",
        original: "rgba(17, 24, 39, 1)",
      },
    ]);

    expect(generateScss(result.tokens)).toBe(
      `:root {\n  --color-1: #ffffff; /* rgb(255, 255, 255) */\n  --color-2: #111827; /* rgba(17, 24, 39, 1) */\n}`,
    );
    expect(generateScss([])).toBe("");
  });
});
