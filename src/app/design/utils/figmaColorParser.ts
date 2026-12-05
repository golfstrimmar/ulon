export interface ColorToken {
  varName: string;
  hex: string;
  original: string;
}

export interface ParseResult {
  tokens: ColorToken[];
  error: string | null;
}

interface RawColorEntry {
  hex?: string;
  original?: string;
}

/**
 * Парсит сырую строку JSON или уже распарсенный объект и извлекает массив токенов цветов.
 */
export function parseFigmaColors(input: string | unknown): ParseResult {
  let parsed: unknown;

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) {
      return { tokens: [], error: null };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (err: unknown) {
      return {
        tokens: [],
        error: err instanceof Error ? err.message : "Invalid JSON format",
      };
    }
  } else {
    if (!input) {
      return { tokens: [], error: null };
    }
    parsed = input;
  }

  if (!Array.isArray(parsed)) {
    return { tokens: [], error: "Root element must be an array: [...]" };
  }

  const colorSection = parsed.find(
    (item): item is { colors: RawColorEntry[] } =>
      Boolean(
        item &&
        typeof item === "object" &&
        Array.isArray((item as { colors?: unknown }).colors),
      ),
  );

  if (!colorSection || colorSection.colors.length === 0) {
    return {
      tokens: [],
      error: 'Section with "colors": [...] not found in the JSON',
    };
  }

  const tokens: ColorToken[] = colorSection.colors.map((c, index) => ({
    varName: `--color-${index + 1}`,
    hex: typeof c?.hex === "string" ? c.hex : "",
    original: typeof c?.original === "string" ? c.original : "",
  }));

  return { tokens, error: null };
}

/**
 * Генерирует готовую строку `:root` с CSS-переменными.
 */
export function generateScss(tokens: ColorToken[]): string {
  if (!tokens.length) return "";

  const lines = tokens.map(
    (t) => `  ${t.varName}: ${t.hex}; /* ${t.original} */`,
  );

  return `:root {\n${lines.join("\n")}\n}`;
}
