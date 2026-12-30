import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  ThemeMapping,
  ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { CANDIDATE_MODELS } from "./themeTokens";

const TRANSIENT_STATUSES = new Set([429, 500, 502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
    parts.find((p) => !p.thought && typeof p.text === "string" && p.text.trim())
      ?.text ??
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
  retriesPerModel?: number;
  validate?: (parsed: T) => boolean;
}

export interface CallGeminiJsonResult<T> {
  data: T | null;
  lastError: string;
}

export async function callGeminiJson<T>({
  apiKey,
  body,
  timeoutMs = 20000,
  models = CANDIDATE_MODELS,
  retriesPerModel = 1,
  validate,
}: CallGeminiJsonOptions<T>): Promise<CallGeminiJsonResult<T>> {
  const envModel = process.env.GEMINI_MODEL?.replace(/^["']|["']$/g, "").trim();
  const effectiveModels =
    models === CANDIDATE_MODELS && envModel
      ? [envModel, ...models.filter((m) => m !== envModel)]
      : models;

  const errors: string[] = [];

  for (const model of effectiveModels) {
    const maxAttempts = Math.max(1, retriesPerModel + 1);

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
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
          errors.push(
            `[${model}] HTTP ${response.status}: ${errText.slice(0, 260)}`,
          );

          if (
            TRANSIENT_STATUSES.has(response.status) &&
            attempt < maxAttempts - 1
          ) {
            await sleep(800 * (attempt + 1));
            continue;
          }
          break;
        }

        const resJson = await response.json();
        const rawText = extractGeminiJsonText(resJson);
        if (!rawText) {
          errors.push(`[${model}] Empty response payload`);
          break;
        }

        const parsed = JSON.parse(rawText) as T;
        if (parsed && (!validate || validate(parsed))) {
          return { data: parsed, lastError: "" };
        }
        errors.push(`[${model}] Response failed validation`);
        break;
      } catch (err) {
        errors.push(
          `[${model}] ${err instanceof Error ? err.message : "Request failed"}`,
        );
        if (attempt < maxAttempts - 1) {
          await sleep(600 * (attempt + 1));
          continue;
        }
      } finally {
        clearTimeout(timeoutId);
      }
    }
  }

  return {
    data: null,
    lastError:
      errors.length > 0
        ? errors.join(" | ")
        : "Gemini did not return any content in response",
  };
}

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
