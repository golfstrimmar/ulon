export interface ColorToken {
  name: string;
  varName: string;
  value: string;
  isDb?: boolean;
}

export type ColorTarget = "color" | "background" | "border";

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

  if (new RegExp(`(?:^|\\s|;)${pattern}\\s*:[^;]*\\btransparent\\b`, "i").test(scss)) {
    return "transparent";
  }

  const rawMatch = scss.match(
    new RegExp(
      `(?:^|\\s|;)${pattern}\\s*:[^;]*\\b(#[0-9a-fA-F]{3,8}|rgba?\\([^)]+\\))`,
      "i",
    ),
  );
  if (rawMatch) return rawMatch[1].trim();

  return null;
}
