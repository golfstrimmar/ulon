export interface ColorToken {
  name: string;
  varName: string;
  value: string;
  isDb?: boolean;
}

export type ColorTarget = "color" | "background" | "border";
export type BlurTarget = "backdrop" | "element";

const PROP_PATTERN: Record<ColorTarget, string> = {
  border: "border(?:-color)?",
  background: "background(?:-color)?",
  color: "(?<!-)color",
};

export function colorToRgba(color: string | null | undefined): string {
  if (!color) return "";
  const c = color.trim().toLowerCase();
  if (c === "transparent") return "transparent";

  if (/^#[0-9a-f]{3}$/i.test(c)) {
    const r = parseInt(c[1] + c[1], 16);
    const g = parseInt(c[2] + c[2], 16);
    const b = parseInt(c[3] + c[3], 16);
    return `rgba(${r},${g},${b},1)`;
  }

  if (/^#[0-9a-f]{6}$/i.test(c)) {
    const r = parseInt(c.slice(1, 3), 16);
    const g = parseInt(c.slice(3, 5), 16);
    const b = parseInt(c.slice(5, 7), 16);
    return `rgba(${r},${g},${b},1)`;
  }

  if (/^#[0-9a-f]{8}$/i.test(c)) {
    const r = parseInt(c.slice(1, 3), 16);
    const g = parseInt(c.slice(3, 5), 16);
    const b = parseInt(c.slice(5, 7), 16);
    const a = +(parseInt(c.slice(7, 9), 16) / 255).toFixed(3);
    return `rgba(${r},${g},${b},${a})`;
  }

  const rgbMatch = c.match(
    /^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/,
  );
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10);
    const g = parseInt(rgbMatch[2], 10);
    const b = parseInt(rgbMatch[3], 10);
    const a = rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1;
    return `rgba(${r},${g},${b},${a})`;
  }

  return c;
}

export function areColorsEqual(
  color1: string | null | undefined,
  color2: string | null | undefined,
): boolean {
  if (!color1 || !color2) return false;
  const c1 = color1
    .trim()
    .toLowerCase()
    .replace(/^(\$|--)/, "");
  const c2 = color2
    .trim()
    .toLowerCase()
    .replace(/^(\$|--)/, "");

  if (c1 === c2) return true;

  const rgba1 = colorToRgba(c1);
  const rgba2 = colorToRgba(c2);
  return Boolean(rgba1 && rgba2 && rgba1 === rgba2);
}

export function getComputedColorFromDom(
  className: string,
  targetProp: ColorTarget,
): string | null {
  if (typeof window === "undefined" || !className) return null;
  try {
    const clean = className.trim().replace(/^\./, "");
    const candidates: Element[] = [];

    document.querySelectorAll("iframe").forEach((iframe) => {
      try {
        const doc = iframe.contentDocument;
        if (doc) {
          const found = doc.querySelector(`.${clean}`);
          if (found) candidates.push(found);
        }
      } catch {}
    });

    if (candidates.length === 0) {
      const found = document.querySelector(`.${clean}`);
      if (found) candidates.push(found);
    }

    if (candidates.length === 0) return null;

    const el = candidates[0];
    const win = el.ownerDocument.defaultView || window;
    const computed = win.getComputedStyle(el);

    if (targetProp === "color") {
      const val = computed.color;
      return val && val !== "rgba(0, 0, 0, 0)" ? val : null;
    }
    if (targetProp === "background") {
      const val = computed.backgroundColor;
      return val && val !== "rgba(0, 0, 0, 0)" && val !== "transparent"
        ? val
        : null;
    }
    if (targetProp === "border") {
      const width = parseFloat(computed.borderWidth) || 0;
      if (width > 0 && computed.borderStyle !== "none") {
        const val = computed.borderColor;
        return val && val !== "rgba(0, 0, 0, 0)" && val !== "transparent"
          ? val
          : null;
      }
    }
  } catch (e) {
    console.error(e);
  }
  return null;
}

export function parseDbVariablesToTokens(variables: string[]): ColorToken[] {
  const regex = /(\$[\w-]+|--[\w-]+)\s*:\s*([^;]+)/;
  return variables
    .map((str) => {
      const match = str.match(regex);
      if (!match) return null;

      const rawName = match[1].trim();
      const value = match[2].trim();
      const isScssVar = rawName.startsWith("$");
      const cleanName = rawName.replace(/^(\$|--)/, "");

      return {
        name: cleanName,
        varName: isScssVar ? `$${cleanName}` : `--${cleanName}`,
        value,
        isDb: true,
      };
    })
    .filter(Boolean) as ColorToken[];
}

export function extractTokenFromScss(
  prop: ColorTarget,
  scss: string,
): string | null {
  if (!scss) return null;
  const pattern = PROP_PATTERN[prop];

  const varMatch = scss.match(
    new RegExp(
      `(?:^|\\s|;)${pattern}\\s*:[^;]*(?:var\\(\\s*--([a-zA-Z0-9_-]+)\\s*\\)|\\$([a-zA-Z0-9_-]+))`,
      "i",
    ),
  );
  if (varMatch) return (varMatch[1] || varMatch[2]).trim();

  if (
    new RegExp(
      `(?:^|\\s|;)${pattern}\\s*:\\s*transparent\\s*(?:;|}|$)`,
      "i",
    ).test(scss)
  ) {
    return "transparent";
  }

  const rawMatch = scss.match(
    new RegExp(
      `(?:^|\\s|;)${pattern}\\s*:[^;]*(#[0-9a-fA-F]{3,8}|\\brgba?\\([^)]+\\))`,
      "i",
    ),
  );
  if (rawMatch) return rawMatch[1].trim();

  return null;
}

export function extractColorAlphaFromScss(
  prop: ColorTarget,
  scss: string,
): number {
  if (!scss) return 100;
  const pattern = PROP_PATTERN[prop];
  const declMatch = scss.match(
    new RegExp(`(?:^|\\s|;)${pattern}\\s*:\\s*([^;]+)`, "i"),
  );
  if (!declMatch) return 100;
  const val = declMatch[1].trim();

  if (/^transparent$/i.test(val)) return 0;

  const mixMatch = val.match(
    /color-mix\s*\([^,]+,[^,]+?\s+(\d+(?:\.\d+)?)%\s*,\s*transparent\s*\)/i,
  );
  if (mixMatch) {
    return Math.max(0, Math.min(100, Math.round(parseFloat(mixMatch[1]))));
  }

  const rgbaMatch = val.match(
    /rgba\s*\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9]*\.?[0-9]+)\s*\)/i,
  );
  if (rgbaMatch) {
    return Math.max(
      0,
      Math.min(100, Math.round(parseFloat(rgbaMatch[1]) * 100)),
    );
  }

  const sassRgbaMatch = val.match(
    /rgba\s*\(\s*(?:\$[a-zA-Z0-9_-]+|#[0-9a-fA-F]{3,6})\s*,\s*([0-9]*\.?[0-9]+)\s*\)/i,
  );
  if (sassRgbaMatch) {
    return Math.max(
      0,
      Math.min(100, Math.round(parseFloat(sassRgbaMatch[1]) * 100)),
    );
  }

  const hex8Match = val.match(/#[0-9a-fA-F]{6}([0-9a-fA-F]{2})\b/);
  if (hex8Match) {
    return Math.max(
      0,
      Math.min(100, Math.round((parseInt(hex8Match[1], 16) / 255) * 100)),
    );
  }

  return 100;
}

export function buildColorWithAlpha(
  token: ColorToken | null,
  rawColor: string | null,
  alphaPercent: number,
): { liveValue: string; snippetValue: string } {
  const clamped = Math.max(0, Math.min(100, Math.round(alphaPercent)));
  const alphaDecimal = +(clamped / 100).toFixed(2);

  if (token) {
    const isScssVar = token.varName.startsWith("$");
    const baseSnippet = isScssVar ? token.varName : `var(${token.varName})`;

    if (clamped >= 100) {
      return { liveValue: token.value, snippetValue: baseSnippet };
    }

    const liveValue = `color-mix(in srgb, ${token.value} ${clamped}%, transparent)`;
    const snippetValue = isScssVar
      ? `rgba(${token.varName}, ${alphaDecimal})`
      : `color-mix(in srgb, ${baseSnippet} ${clamped}%, transparent)`;

    return { liveValue, snippetValue };
  }

  const fallback =
    !rawColor || rawColor === "transparent" ? "#000000" : rawColor.trim();
  const rgbaStr = colorToRgba(fallback);
  const rgbMatch = rgbaStr.match(/^rgba\((\d+),(\d+),(\d+),[\d.]+\)$/);

  if (rgbMatch) {
    const [, r, g, b] = rgbMatch;
    if (clamped >= 100) {
      const val = `rgb(${r}, ${g}, ${b})`;
      return { liveValue: val, snippetValue: val };
    }
    const val = `rgba(${r}, ${g}, ${b}, ${alphaDecimal})`;
    return { liveValue: val, snippetValue: val };
  }

  if (clamped >= 100) {
    return { liveValue: fallback, snippetValue: fallback };
  }

  const mixVal = `color-mix(in srgb, ${fallback} ${clamped}%, transparent)`;
  return { liveValue: mixVal, snippetValue: mixVal };
}

export function extractBlurFromScss(
  scss: string,
  mode: BlurTarget = "backdrop",
): number {
  if (!scss) return 0;
  const propPattern =
    mode === "backdrop" ? "(?:-webkit-)?backdrop-filter" : "(?<!-)filter";
  const declMatch = scss.match(
    new RegExp(`(?:^|\\s|;)${propPattern}\\s*:\\s*([^;]+)`, "i"),
  );
  if (!declMatch) return 0;
  const blurMatch = declMatch[1].match(/blur\(\s*(\d+(?:\.\d+)?)px\s*\)/i);
  if (!blurMatch) return 0;
  return Math.max(0, Math.round(parseFloat(blurMatch[1]) * 10) / 10);
}

export function extractScaleFromScss(scss: string): number {
  if (!scss) return 1;

  const scalePropMatch = scss.match(
    /(?:^|\s|;)scale\s*:\s*([0-9]+(?:\.[0-9]+)?)/i,
  );
  if (scalePropMatch) {
    const val = parseFloat(scalePropMatch[1]);
    if (!Number.isNaN(val) && val > 0) {
      return Math.round(val * 100) / 100;
    }
  }

  const transformScaleMatch = scss.match(
    /(?:^|\s|;)transform\s*:[^;]*\bscale\(\s*([0-9]+(?:\.[0-9]+)?)/i,
  );
  if (transformScaleMatch) {
    const val = parseFloat(transformScaleMatch[1]);
    if (!Number.isNaN(val) && val > 0) {
      return Math.round(val * 100) / 100;
    }
  }

  return 1;
}

function resolveCssVarExpression(
  rawValue: string,
  styleSources: CSSStyleDeclaration[],
  depth = 0,
  visited = new Set<string>(),
): string {
  const trimmed = rawValue.trim();
  if (!trimmed || depth > 8 || !trimmed.includes("var(")) {
    return trimmed;
  }

  return trimmed.replace(
    /var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/g,
    (fullMatch, refVar: string, fallback?: string) => {
      if (visited.has(refVar)) {
        return fallback
          ? resolveCssVarExpression(fallback, styleSources, depth + 1, visited)
          : fullMatch;
      }

      let foundVal = "";
      for (const styles of styleSources) {
        const val = styles.getPropertyValue(refVar).trim();
        if (val) {
          foundVal = val;
          break;
        }
      }

      if (foundVal) {
        const nextVisited = new Set(visited);
        nextVisited.add(refVar);
        return resolveCssVarExpression(
          foundVal,
          styleSources,
          depth + 1,
          nextVisited,
        );
      }

      if (fallback) {
        return resolveCssVarExpression(
          fallback,
          styleSources,
          depth + 1,
          visited,
        );
      }

      return fullMatch;
    },
  );
}

/**
 * Resolves token values against the live cascaded CSS custom properties
 * in the preview iframe(s) (with document fallback) so palette swatches
 * always match the actual rendered colors.
 */
export function resolveTokensWithLiveDom(tokens: ColorToken[]): ColorToken[] {
  if (typeof window === "undefined" || tokens.length === 0) return tokens;

  const styleSources: CSSStyleDeclaration[] = [];

  document.querySelectorAll("iframe").forEach((iframe) => {
    try {
      const doc = iframe.contentDocument;
      if (doc?.documentElement) {
        const win = doc.defaultView || window;
        styleSources.push(win.getComputedStyle(doc.documentElement));
      }
    } catch {}
  });

  if (document.documentElement) {
    styleSources.push(window.getComputedStyle(document.documentElement));
  }

  if (styleSources.length === 0) return tokens;

  return tokens.map((token) => {
    if (!token.varName.startsWith("--")) return token;

    let liveRaw = "";
    for (const styles of styleSources) {
      const val = styles.getPropertyValue(token.varName).trim();
      if (val) {
        liveRaw = val;
        break;
      }
    }

    const baseValue = liveRaw || token.value;
    const visited = new Set<string>([token.varName]);
    const resolved = resolveCssVarExpression(baseValue, styleSources, 0, visited);

    if (!resolved || resolved === token.value) return token;
    return {
      ...token,
      value: resolved,
    };
  });
}
