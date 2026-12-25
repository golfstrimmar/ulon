import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  ThemeMapping,
  ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { CANDIDATE_MODELS } from "./themeTokens";

/**
 * Extracts the JSON text payload from a Gemini generateContent response,
 * ignoring thinking parts when present.
 */
export function extractGeminiJsonText(responseJson: unknown): string | null {
  const candidates = (
    responseJson as {
      candidates?: Array<{
        content?: { parts?: Array<{ thought?: boolean; text?: string }> };
      }>;
    }
  )?.candidates;
  const parts = candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;

  const textPart =
    parts.find(
      (p) => !p.thought && typeof p.text === "string" && p.text.trim(),
    )?.text ??
    parts.find((p) => typeof p.text === "string" && p.text.trim())?.text;
  if (typeof textPart !== "string") return null;

  return textPart
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

export interface CallGeminiJsonOptions<T> {
  apiKey: string;
  body: unknown;
  timeoutMs?: number;
  models?: readonly string[];
  validate?: (parsed: T) => boolean;
}

export interface CallGeminiJsonResult<T> {
  data: T | null;
  lastError: string;
}

/**
 * Calls Gemini generateContent across candidate models in order until one
 * returns valid JSON passing the optional `validate` predicate.
 */
export async function callGeminiJson<T>({
  apiKey,
  body,
  timeoutMs = 20000,
  models = CANDIDATE_MODELS,
  validate,
}: CallGeminiJsonOptions<T>): Promise<CallGeminiJsonResult<T>> {
  let lastError = "Gemini did not return any content in response";

  for (const model of models) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        lastError = `Gemini API error (${response.status}): ${errText.slice(0, 300)}`;
        continue;
      }

      const resJson = await response.json();
      const rawText = extractGeminiJsonText(resJson);
      if (!rawText) {
        lastError = "Gemini returned an empty response payload";
        continue;
      }

      const parsed = JSON.parse(rawText) as T;
      if (parsed && (!validate || validate(parsed))) {
        return { data: parsed, lastError: "" };
      }
      lastError = "Gemini response failed validation";
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : "Gemini request failed";
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return { data: null, lastError };
}

/**
 * Resolves a ThemeMapping either from the passed object or by loading
 * `public/themes/<themeStyle>.json` on the server.
 */
export async function loadServerThemeMapping(
  themeStyle?: string,
  themeMapping?: ThemeMapping,
): Promise<ThemeMapping | ThemeMappingPresetInput | undefined> {
  if (themeMapping) return themeMapping;
  if (!themeStyle || !themeStyle.trim()) return undefined;

  const safeId = themeStyle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  if (!safeId) return undefined;

  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "themes",
      `${safeId}.json`,
    );
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as ThemeMappingPresetInput;
  } catch {
    return undefined;
  }
}
