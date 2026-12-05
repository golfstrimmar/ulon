"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  parseFigmaColors,
  generateScss,
  type ColorToken,
} from "@/app/design/utils/figmaColorParser";
import {
  getColorVariables,
  saveColorVariables,
  clearColorVariables,
  appendColorVariables,
  embedColorVariablesIntoScss,
  removeColorVariablesFromScss,
} from "@/store/figmaColorStorage";
import { getGlobalScss, saveGlobalScss } from "@/store/htmlStorage";

export function useFigmaColorsController(
  initialRawJson: string = "",
  parsedJson?: unknown,
) {
  const [tokens, setTokens] = useState<ColorToken[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedVar, setCopiedVar] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const flashCopied = useCallback((id: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopiedVar(id);
    timerRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setCopiedVar(null);
      }
      timerRef.current = null;
    }, 1800);
  }, []);

  const processJson = useCallback((input: string | unknown) => {
    if (typeof input === "string" && !input.trim()) {
      setTokens([]);
      setError(null);
      return;
    }
    if (input === null || input === undefined) {
      setTokens([]);
      setError(null);
      return;
    }
    const result = parseFigmaColors(input);
    setTokens(result.tokens);
    setError(result.error);
  }, []);

  useEffect(() => {
    if (parsedJson !== undefined) {
      processJson(parsedJson);
    } else {
      processJson(initialRawJson);
    }
  }, [initialRawJson, parsedJson, processJson]);

  const handleCopySingle = useCallback(
    (text: string, id: string) => {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        const copyVal = text.startsWith("--") ? `var(${text})` : text;
        void navigator.clipboard
          .writeText(copyVal)
          .then(() => {
            if (isMountedRef.current) flashCopied(id);
          })
          .catch(() => {});
      }
    },
    [flashCopied],
  );

  const syncPaletteToScssAndNotify = useCallback(
    async (variables: string[], cleanExisting: boolean) => {
      const currentScss = await getGlobalScss().catch(() => "");
      const baseScss = cleanExisting
        ? removeColorVariablesFromScss(currentScss)
        : currentScss;
      const nextScss = embedColorVariablesIntoScss(baseScss, variables);

      if (nextScss !== currentScss) {
        await saveGlobalScss(nextScss);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("plaza-styles-updated", { detail: nextScss }),
          );
        }
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("figma_colors:saved", { detail: variables }),
        );
      }
    },
    [],
  );

  /**
   * По кнопке «+ Дополнить базу»:
   * генерирует `--color-N: #HEX;` без дублей, сохраняет в IndexedDB и обновляет `:root` в `globalScss`.
   */
  const handleSaveToDb = useCallback(async () => {
    if (tokens.length === 0) return;

    try {
      const before = await getColorVariables();
      const mergedVars = await appendColorVariables(tokens);
      const addedCount = mergedVars.length - before.length;

      await syncPaletteToScssAndNotify(mergedVars, false);

      if (isMountedRef.current) {
        flashCopied(addedCount > 0 ? "all-scss" : "all-scss-duplicate");
      }
    } catch (err) {
      console.error("Error saving color variables:", err);
    }
  }, [tokens, syncPaletteToScssAndNotify, flashCopied]);

  /**
   * По кнопке «Заменить палитру в базе»:
   * очищает старые цвета и сохраняет чистую палитру этого макета в `:root` и в базу.
   */
  const handleReplaceDbPalette = useCallback(async () => {
    if (tokens.length === 0) return;

    try {
      await clearColorVariables();
      const uniqueHexSet = new Set<string>();
      const cleanVars: string[] = [];
      let index = 1;

      for (const token of tokens) {
        if (!token.hex) continue;
        const hex = token.hex.trim().toLowerCase();
        if (uniqueHexSet.has(hex)) continue;
        uniqueHexSet.add(hex);
        cleanVars.push(`--color-${index}: ${token.hex};`);
        index++;
      }

      await saveColorVariables(cleanVars);
      await syncPaletteToScssAndNotify(cleanVars, true);

      if (isMountedRef.current) {
        flashCopied("replaced-db");
      }
    } catch (err) {
      console.error("Error replacing color variables:", err);
    }
  }, [tokens, syncPaletteToScssAndNotify, flashCopied]);

  const scssOutput = useMemo(() => generateScss(tokens), [tokens]);

  return {
    tokens,
    error,
    copiedVar,
    scssOutput,
    processJson,
    handleCopySingle,
    handleSaveToDb,
    handleReplaceDbPalette,
  };
}
