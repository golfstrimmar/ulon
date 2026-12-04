import { useState, useEffect, useCallback, useMemo } from "react";
import { useLiveStyle } from "./useLiveStyle";
import {
  getColorVariables,
  saveColorVariables,
  clearColorVariables,
  extractColorVariablesFromScss,
  removeColorVariablesFromScss,
} from "@/store/figmaColorStorage";
import { getGlobalScss, saveGlobalScss } from "@/store/htmlStorage";
import { styleHistory } from "@/lib/styleHistory";
import {
  type ColorToken,
  type ColorTarget,
  colorToRgba,
  areColorsEqual,
  getComputedColorFromDom,
  parseDbVariablesToTokens,
  extractTokenFromScss,
} from "../models/colorControlModel";

export type { ColorToken, ColorTarget };
export { colorToRgba, areColorsEqual };

interface UseColorControlProps {
  currentClass: string;
  currentScssText?: string;
  onApplySnippet: (snippetCss: string) => void;
}

export function useColorControl({
  currentClass,
  currentScssText = "",
  onApplySnippet,
}: UseColorControlProps) {
  const [target, setTarget] = useState<ColorTarget | null>(null);
  const [githubTokens, setGithubTokens] = useState<ColorToken[]>([]);
  const [dbTokens, setDbTokens] = useState<ColorToken[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const [activeColors, setActiveColors] = useState<{
    color: string | null;
    background: string | null;
    border: string | null;
  }>({
    color: null,
    background: null,
    border: null,
  });

  const { applyLiveStyle } = useLiveStyle();

  useEffect(() => {
    const scssColor = extractTokenFromScss("color", currentScssText);
    const scssBg = extractTokenFromScss("background", currentScssText);
    const scssBorder = extractTokenFromScss("border", currentScssText);

    setActiveColors({
      color: scssColor || getComputedColorFromDom(currentClass, "color"),
      background: scssBg || getComputedColorFromDom(currentClass, "background"),
      border: scssBorder || getComputedColorFromDom(currentClass, "border"),
    });
  }, [currentClass, currentScssText]);

  const loadDbTokens = useCallback(async () => {
    try {
      let vars = await getColorVariables().catch(() => []);
      const currentGlobalScss = await getGlobalScss().catch(() => "");
      const scssColors = extractColorVariablesFromScss(currentGlobalScss);

      if (scssColors.length > 0) {
        const dbVarNames = new Set(vars.map((v) => v.split(":")[0].trim()));
        const hasMissingInDb = scssColors.some(
          (sc) => !dbVarNames.has(sc.split(":")[0].trim()),
        );

        if (vars.length === 0 || hasMissingInDb) {
          vars = scssColors;
          await saveColorVariables(vars);
        }
      }

      setDbTokens(parseDbVariablesToTokens(vars));
    } catch (err) {
      console.error("[useColorControl] DB load error:", err);
    }
  }, []);

  useEffect(() => {
    void loadDbTokens();

    const handleSaved = (e: CustomEvent<string[]>) => {
      if (Array.isArray(e.detail)) {
        setDbTokens(parseDbVariablesToTokens(e.detail));
      } else {
        void loadDbTokens();
      }
    };

    const handleStylesUpdated = (e: CustomEvent<string>) => {
      const scss = typeof e.detail === "string" ? e.detail : "";
      if (scss && scss.includes("$color-")) {
        void loadDbTokens();
      }
    };

    window.addEventListener("figma_colors:saved", handleSaved as EventListener);
    window.addEventListener(
      "plaza-styles-updated",
      handleStylesUpdated as EventListener,
    );

    return () => {
      window.removeEventListener(
        "figma_colors:saved",
        handleSaved as EventListener,
      );
      window.removeEventListener(
        "plaza-styles-updated",
        handleStylesUpdated as EventListener,
      );
    };
  }, [loadDbTokens]);

  const handleClearDbColors = useCallback(async () => {
    try {
      await clearColorVariables();
      setDbTokens([]);

      const currentScss = await getGlobalScss().catch(() => "");
      if (currentScss) {
        const cleanedScss = removeColorVariablesFromScss(currentScss);
        if (cleanedScss !== currentScss) {
          await saveGlobalScss(cleanedScss);
          styleHistory.record(cleanedScss);
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("plaza-styles-updated", { detail: cleanedScss }),
            );
          }
        }
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("figma_colors:saved", { detail: [] }),
        );
      }
    } catch (err) {
      console.error("[useColorControl] Failed to clear DB colors:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function fetchGithubColors() {
      try {
        setLoading(true);
        setError(false);
        const res = await fetch("/api/tokens/colors.css");
        if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);

        const cssText = await res.text();
        const parsed: ColorToken[] = [];
        const regex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
        let match;

        while ((match = regex.exec(cssText)) !== null) {
          const varName = match[1].trim();
          const rawValue = match[2].trim();

          if (
            rawValue.startsWith("#") ||
            rawValue.startsWith("rgb") ||
            rawValue.startsWith("hsl")
          ) {
            parsed.push({
              name: varName.replace(/^--/, ""),
              varName,
              value: rawValue,
              isDb: false,
            });
          }
        }

        if (isMounted) setGithubTokens(parsed);
      } catch (err) {
        console.error("[useColorControl] GitHub error:", err);
        if (isMounted) setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void fetchGithubColors();
    return () => {
      isMounted = false;
    };
  }, []);

  const allTokens = useMemo(
    () => [...dbTokens, ...githubTokens],
    [dbTokens, githubTokens],
  );

  const applyTargetValue = useCallback(
    (
      activeTarget: ColorTarget,
      displayName: string,
      liveValue: string,
      snippetValue: string,
    ) => {
      setActiveColors((prev) => ({
        ...prev,
        [activeTarget]: displayName,
      }));

      if (activeTarget === "border") {
        applyLiveStyle(currentClass, "border", `1px solid ${liveValue}` as any);
        onApplySnippet(`border: 1px solid ${snippetValue};`);
      } else {
        applyLiveStyle(
          currentClass,
          activeTarget === "background" ? "background-color" : "color",
          liveValue as any,
        );
        onApplySnippet(`${activeTarget}: ${snippetValue};`);
      }
    },
    [applyLiveStyle, currentClass, onApplySnippet],
  );

  const handleSelectColor = useCallback(
    (token: ColorToken) => {
      if (!target) return;
      const snippetValue = token.varName.startsWith("$")
        ? token.varName
        : `var(${token.varName})`;
      applyTargetValue(target, token.name, token.value, snippetValue);
    },
    [target, applyTargetValue],
  );

  const handleSelectTransparent = useCallback(() => {
    if (!target) return;
    applyTargetValue(target, "transparent", "transparent", "transparent");
  }, [target, applyTargetValue]);

  const getColorPreviewValue = useCallback(
    (tokenOrColor: string | null): string => {
      if (!tokenOrColor || tokenOrColor === "transparent") return "transparent";
      const clean = tokenOrColor.trim().replace(/^(\$|--)/, "");
      const found = allTokens.find(
        (t) => t.name === clean || t.varName === tokenOrColor,
      );
      return found ? found.value : tokenOrColor;
    },
    [allTokens],
  );

  return {
    target,
    setTarget,
    handleClose: () => setTarget(null),
    dbTokens,
    githubTokens,
    allTokens,
    activeColors,
    loading,
    error,
    handleSelectColor,
    handleSelectTransparent,
    getColorPreviewValue,
    handleClearDbColors,
  };
}
