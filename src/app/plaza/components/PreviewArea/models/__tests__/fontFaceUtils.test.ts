import { describe, it, expect } from "vitest";
import {
  buildFontFaceRule,
  extractFontFamiliesFromCss,
  getFontExtension,
  parseFontMetadataFromFileName,
  sanitizeFontFileName,
  upsertFontFaceInScss,
} from "../fontFaceUtils";

describe("fontFaceUtils", () => {
  it("validates allowed font extensions", () => {
    expect(getFontExtension("Inter-Bold.woff2")).toBe(".woff2");
    expect(getFontExtension("Roboto.TTF")).toBe(".ttf");
    expect(getFontExtension("script.js")).toBeNull();
  });

  it("sanitizes unsafe font filenames", () => {
    expect(sanitizeFontFileName("../my font@v2!.woff2")).toBe(
      "my-font-v2.woff2",
    );
  });

  it("parses family, weight, style, and format from filename", () => {
    expect(parseFontMetadataFromFileName("Inter-SemiBoldItalic.woff2")).toEqual({
      fontFamily: "Inter",
      fontWeight: "600",
      fontStyle: "italic",
      format: "woff2",
      extension: ".woff2",
    });

    expect(parseFontMetadataFromFileName("Open_Sans-Regular.ttf")).toEqual({
      fontFamily: "Open Sans",
      fontWeight: "400",
      fontStyle: "normal",
      format: "truetype",
      extension: ".ttf",
    });
  });

  it("builds @font-face rule and upserts it into global SCSS without duplicates", () => {
    const rule = buildFontFaceRule({
      fontFamily: "Inter",
      url: "/fonts/Inter-Bold.woff2",
      format: "woff2",
      fontWeight: "700",
      fontStyle: "normal",
    });

    const initial = ".btn { color: red; }";
    const once = upsertFontFaceInScss(initial, rule, "/fonts/Inter-Bold.woff2");
    expect(once).toContain("@font-face");
    expect(once).toContain("url('/fonts/Inter-Bold.woff2') format('woff2')");
    expect(once).toContain(".btn { color: red; }");

    const twice = upsertFontFaceInScss(once, rule, "/fonts/Inter-Bold.woff2");
    expect(twice.match(/@font-face/g)?.length).toBe(1);
  });

  it("extracts font-family names from @font-face CSS blocks", () => {
    const css = `
      @font-face {
        font-family: 'Inter';
        src: url('/fonts/Inter-Regular.woff2') format('woff2');
      }
      @font-face {
        font-family: "Playfair Display";
        src: url('/fonts/PlayfairDisplay-Bold.woff2') format('woff2');
      }
    `;
    expect(extractFontFamiliesFromCss(css)).toEqual([
      "Inter",
      "Playfair Display",
    ]);
  });
});
