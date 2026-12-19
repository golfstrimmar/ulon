export const ALLOWED_FONT_EXTENSIONS = [
  ".woff2",
  ".woff",
  ".ttf",
  ".otf",
  ".eot",
] as const;

export type AllowedFontExtension = (typeof ALLOWED_FONT_EXTENSIONS)[number];

const FONT_FORMAT_MAP: Record<AllowedFontExtension, string> = {
  ".woff2": "woff2",
  ".woff": "woff",
  ".ttf": "truetype",
  ".otf": "opentype",
  ".eot": "embedded-opentype",
};

const WEIGHT_KEYWORDS: Array<{ pattern: RegExp; weight: string }> = [
  { pattern: /(?:extra[-_ ]?light|ultra[-_ ]?light)/i, weight: "200" },
  { pattern: /(?:semi[-_ ]?bold|demi[-_ ]?bold|demi|semi)/i, weight: "600" },
  { pattern: /(?:extra[-_ ]?bold|ultra[-_ ]?bold)/i, weight: "800" },
  { pattern: /(?:extra[-_ ]?black|ultra[-_ ]?black)/i, weight: "950" },
  { pattern: /(?:thin|hairline)/i, weight: "100" },
  { pattern: /light/i, weight: "300" },
  { pattern: /(?:regular|normal|book|roman)/i, weight: "400" },
  { pattern: /medium/i, weight: "500" },
  { pattern: /bold/i, weight: "700" },
  { pattern: /(?:black|heavy)/i, weight: "900" },
];

export interface ParsedFontMetadata {
  fontFamily: string;
  fontWeight: string;
  fontStyle: "normal" | "italic";
  format: string;
  extension: AllowedFontExtension;
}

export function getFontExtension(
  fileName: string,
): AllowedFontExtension | null {
  const dotIdx = fileName.lastIndexOf(".");
  if (dotIdx === -1) return null;
  const ext = fileName.slice(dotIdx).toLowerCase();
  return (ALLOWED_FONT_EXTENSIONS as readonly string[]).includes(ext)
    ? (ext as AllowedFontExtension)
    : null;
}

export function sanitizeFontFileName(rawName: string): string {
  const baseName = rawName.split(/[/\\]/).pop() || "font.woff2";
  const dotIdx = baseName.lastIndexOf(".");
  const stem = dotIdx > 0 ? baseName.slice(0, dotIdx) : baseName;
  const ext = dotIdx > 0 ? baseName.slice(dotIdx).toLowerCase() : "";

  const safeStem =
    stem
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "font";

  return `${safeStem}${ext}`;
}

export function parseFontMetadataFromFileName(
  fileName: string,
  customFamily?: string,
): ParsedFontMetadata {
  const ext = getFontExtension(fileName) ?? ".woff2";
  const format = FONT_FORMAT_MAP[ext];
  const stem = fileName.replace(/\.[^.]+$/, "");

  const isItalic = /(?:italic|oblique)/i.test(stem);
  const fontStyle: "normal" | "italic" = isItalic ? "italic" : "normal";

  let fontWeight = "400";
  const numericWeightMatch = /(?:^|[-_ ])([1-9]00)(?:[-_ ]|$)/i.exec(stem);
  if (numericWeightMatch) {
    fontWeight = numericWeightMatch[1];
  } else {
    for (const entry of WEIGHT_KEYWORDS) {
      if (entry.pattern.test(stem)) {
        fontWeight = entry.weight;
        break;
      }
    }
  }

  let fontFamily = customFamily?.trim() || "";
  if (!fontFamily) {
    const cleaned = stem
      .replace(/(?:extra[-_ ]?light|ultra[-_ ]?light)/gi, "")
      .replace(/(?:semi[-_ ]?bold|demi[-_ ]?bold|demi|semi)/gi, "")
      .replace(/(?:extra[-_ ]?bold|ultra[-_ ]?bold)/gi, "")
      .replace(/(?:extra[-_ ]?black|ultra[-_ ]?black)/gi, "")
      .replace(
        /(?:thin|hairline|light|regular|normal|book|roman|medium|bold|black|heavy|italic|oblique)/gi,
        "",
      )
      .replace(/(?:^|[-_ ])[1-9]00(?=[-_ ]|$)/g, "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    fontFamily = cleaned || stem.replace(/[-_]+/g, " ").trim() || "CustomFont";
  }

  return {
    fontFamily,
    fontWeight,
    fontStyle,
    format,
    extension: ext,
  };
}

export function buildFontFaceRule(params: {
  fontFamily: string;
  url: string;
  format: string;
  fontWeight?: string;
  fontStyle?: "normal" | "italic";
}): string {
  const {
    fontFamily,
    url,
    format,
    fontWeight = "400",
    fontStyle = "normal",
  } = params;

  const safeFamily = fontFamily.replace(/'/g, "\\'");
  return `@font-face {
  font-family: '${safeFamily}';
  src: url('${url}') format('${format}');
  font-weight: ${fontWeight};
  font-style: ${fontStyle};
  font-display: swap;
}`;
}

export function upsertFontFaceInScss(
  currentScss: string,
  fontFaceRule: string,
  fontUrl: string,
): string {
  const existing = currentScss || "";
  const escapedUrl = fontUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const existingBlockRegex = new RegExp(
    `@font-face\\s*\\{[^}]*${escapedUrl}[^}]*\\}`,
    "g",
  );

  if (existingBlockRegex.test(existing)) {
    return existing.replace(existingBlockRegex, fontFaceRule);
  }

  return existing.trim() ? `${fontFaceRule}\n\n${existing}` : fontFaceRule;
}

export function extractFontFaceBlocks(cssText: string): string {
  if (!cssText) return "";
  const blocks = cssText.match(/@font-face\s*\{[^}]*\}/gi);
  return blocks ? blocks.join("\n\n") : "";
}

export function extractFontFamiliesFromCss(cssText: string): string[] {
  if (!cssText) return [];
  const families = new Set<string>();
  const fontFaceRegex = /@font-face\s*\{([^}]*)\}/gi;
  const familyPropRegex = /font-family\s*:\s*(['"]?)([^;'"]+)\1/i;

  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = fontFaceRegex.exec(cssText)) !== null) {
    const body = blockMatch[1];
    const propMatch = familyPropRegex.exec(body);
    if (propMatch && propMatch[2]) {
      const name = propMatch[2].trim();
      if (name) families.add(name);
    }
  }

  return Array.from(families);
}
