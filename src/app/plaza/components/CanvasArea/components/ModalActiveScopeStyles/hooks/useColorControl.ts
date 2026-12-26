import { useState, useEffect, useCallback, useMemo, useRef } from "react";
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
  type BlurTarget,
  colorToRgba,
  areColorsEqual,
  getComputedColorFromDom,
  parseDbVariablesToTokens,
  extractTokenFromScss,
  extractColorAlphaFromScss,
  buildColorWithAlpha,
  extractBlurFromScss,
  extractScaleFromScss,
  resolveTokensWithLiveDom,
} from "../models/colorControlModel";

export type { ColorToken, ColorTarget, BlurTarget };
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
  const [liveResolveTick, setLiveResolveTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const [colorAlpha, setColorAlpha] = useState<number>(100);
  const colorAlphaRef = useRef<number>(100);
  const isDraggingAlphaRef = useRef<boolean>(false);

  const [blurMode, setBlurMode] = useState<BlurTarget>("backdrop");
  const [blurPx, setBlurPx] = useState<number>(0);
  const blurPxRef = useRef<number>(0);
  const isDraggingBlurRef = useRef<boolean>(false);

  const [scaleVal, setScaleVal] = useState<number>(1);
  const scaleValRef = useRef<number>(1);
  const isDraggingScaleRef = useRef<boolean>(false);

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

  useEffect(() => {
    if (!target || isDraggingAlphaRef.current) return;
    const nextAlpha = extractColorAlphaFromScss(target, currentScssText);
    colorAlphaRef.current = nextAlpha;
    setColorAlpha(nextAlpha);
  }, [target, currentClass, currentScssText]);

  useEffect(() => {
    if (isDraggingBlurRef.current) return;
    const backdropVal = extractBlurFromScss(currentScssText, "backdrop");
    const elementVal = extractBlurFromScss(currentScssText, "element");

    if (backdropVal > 0) {
      setBlurMode("backdrop");
      blurPxRef.current = backdropVal;
      setBlurPx(backdropVal);
    } else if (elementVal > 0) {
      setBlurMode("element");
      blurPxRef.current = elementVal;
      setBlurPx(elementVal);
    } else {
      blurPxRef.current = 0;
      setBlurPx(0);
    }
  }, [currentClass, currentScssText]);

  useEffect(() => {
    if (isDraggingScaleRef.current) return;
    const nextScale = extractScaleFromScss(currentScssText);
    scaleValRef.current = nextScale;
    setScaleVal(nextScale);
  }, [currentClass, currentScssText]);

  const loadDbTokens = useCallback(async () => {
    try {
      let vars = await getColorVariables().catch(() => []);
      const currentGlobalScss = await getGlobalScss().catch(() => "");
      const scssColors = extractColorVariablesFromScss(currentGlobalScss);

      if (scssColors.length > 0) {
        const varMap = new Map<string, string>();
        const orderedNames: string[] = [];

        for (const entry of vars) {
          const m = entry
            .trim()
            .match(/^(\$|--)?([a-zA-Z0-9_-]+)\s*:\s*([^;]+)/);
          if (m) {
            const name = `--${m[2].trim()}`;
            if (!varMap.has(name)) orderedNames.push(name);
            varMap.set(name, m[3].trim());
          }
        }

        let changed = vars.length === 0;
        for (const sc of scssColors) {
          const m = sc.trim().match(/^(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+)/);
          if (!m) continue;
          const name = m[1].trim();
          const val = m[2].trim();
          if (!varMap.has(name)) {
            orderedNames.push(name);
            varMap.set(name, val);
            changed = true;
          } else if (varMap.get(name) !== val) {
            varMap.set(name, val);
            changed = true;
          }
        }

        if (changed) {
          vars = orderedNames.map((name) => `${name}: ${varMap.get(name)};`);
          await saveColorVariables(vars);
        }
      }

      setDbTokens(parseDbVariablesToTokens(vars));
      setLiveResolveTick((v) => v + 1);
    } catch (err) {
      console.error("[useColorControl] DB load error:", err);
    }
  }, []);

  useEffect(() => {
    void loadDbTokens();
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleLiveRefresh = () => {
      setLiveResolveTick((v) => v + 1);
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        setLiveResolveTick((v) => v + 1);
      }, 80);
    };

    const handleSaved = (e: CustomEvent<string[]>) => {
      if (Array.isArray(e.detail)) {
        setDbTokens(parseDbVariablesToTokens(e.detail));
        scheduleLiveRefresh();
      } else {
        void loadDbTokens();
      }
    };

    const handleStylesUpdated = () => {
      void loadDbTokens();
      scheduleLiveRefresh();
    };

    window.addEventListener("figma_colors:saved", handleSaved as EventListener);
    window.addEventListener(
      "plaza-styles-updated",
      handleStylesUpdated as EventListener,
    );

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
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

  useEffect(() => {
    if (!target) return;
    setLiveResolveTick((v) => v + 1);
  }, [target, currentScssText]);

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
        const seenVars = new Set<string>();
        const regex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
        let match;

        while ((match = regex.exec(cssText)) !== null) {
          const varName = match[1].trim();
          const rawValue = match[2].trim();

          if (
            !seenVars.has(varName) &&
            (rawValue.startsWith("#") ||
              rawValue.startsWith("rgb") ||
              rawValue.startsWith("hsl"))
          ) {
            seenVars.add(varName);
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

  const resolvedDbTokens = useMemo(() => {
    void liveResolveTick;
    return resolveTokensWithLiveDom(dbTokens);
  }, [dbTokens, liveResolveTick]);

  const resolvedGithubTokens = useMemo(() => {
    void liveResolveTick;
    return resolveTokensWithLiveDom(githubTokens);
  }, [githubTokens, liveResolveTick]);

  const allTokens = useMemo(
    () => [...resolvedDbTokens, ...resolvedGithubTokens],
    [resolvedDbTokens, resolvedGithubTokens],
  );

  const findTokenByIdentifier = useCallback(
    (tokenOrColor: string | null): ColorToken | null => {
      if (!tokenOrColor || tokenOrColor === "transparent") return null;
      const clean = tokenOrColor.trim().replace(/^(\$|--)/, "");
      return (
        allTokens.find(
          (t) =>
            t.name === clean ||
            t.varName === tokenOrColor ||
            areColorsEqual(t.value, tokenOrColor),
        ) || null
      );
    },
    [allTokens],
  );

  const applyTargetLiveOnly = useCallback(
    (activeTarget: ColorTarget, liveValue: string) => {
      if (activeTarget === "border") {
        applyLiveStyle(currentClass, "border", `1px solid ${liveValue}`);
      } else {
        applyLiveStyle(
          currentClass,
          activeTarget === "background" ? "background-color" : "color",
          liveValue,
        );
      }
    },
    [applyLiveStyle, currentClass],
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

      applyTargetLiveOnly(activeTarget, liveValue);

      if (activeTarget === "border") {
        onApplySnippet(`border: 1px solid ${snippetValue};`);
      } else if (activeTarget === "background") {
        onApplySnippet(`background-color: ${snippetValue};`);
      } else {
        onApplySnippet(`${activeTarget}: ${snippetValue};`);
      }
    },
    [applyTargetLiveOnly, onApplySnippet],
  );

  const handleSelectColor = useCallback(
    (token: ColorToken) => {
      if (!target) return;
      const nextAlpha =
        colorAlphaRef.current === 0 ? 100 : colorAlphaRef.current;
      colorAlphaRef.current = nextAlpha;
      setColorAlpha(nextAlpha);

      const { liveValue, snippetValue } = buildColorWithAlpha(
        token,
        token.value,
        nextAlpha,
      );
      applyTargetValue(target, token.name, liveValue, snippetValue);
    },
    [target, applyTargetValue],
  );

  const handleSelectTransparent = useCallback(() => {
    if (!target) return;
    colorAlphaRef.current = 0;
    setColorAlpha(0);
    applyTargetValue(target, "transparent", "transparent", "transparent");
  }, [target, applyTargetValue]);

  const handleAlphaInput = useCallback(
    (nextAlpha: number) => {
      if (!target) return;
      isDraggingAlphaRef.current = true;
      const clamped = Math.max(0, Math.min(100, Math.round(nextAlpha)));
      colorAlphaRef.current = clamped;
      setColorAlpha(clamped);

      const currentTokenOrColor = activeColors[target];
      const matchedToken = findTokenByIdentifier(currentTokenOrColor);
      const { liveValue } = buildColorWithAlpha(
        matchedToken,
        currentTokenOrColor,
        clamped,
      );
      applyTargetLiveOnly(target, liveValue);
    },
    [target, activeColors, findTokenByIdentifier, applyTargetLiveOnly],
  );

  const handleAlphaCommit = useCallback(
    (overrideAlpha?: number) => {
      isDraggingAlphaRef.current = false;
      if (!target) return;

      const alphaToCommit =
        overrideAlpha !== undefined
          ? Math.max(0, Math.min(100, Math.round(overrideAlpha)))
          : colorAlphaRef.current;

      colorAlphaRef.current = alphaToCommit;
      setColorAlpha(alphaToCommit);

      const currentTokenOrColor = activeColors[target];
      const matchedToken = findTokenByIdentifier(currentTokenOrColor);
      const { liveValue, snippetValue } = buildColorWithAlpha(
        matchedToken,
        currentTokenOrColor,
        alphaToCommit,
      );
      const displayName =
        matchedToken?.name ||
        (currentTokenOrColor && currentTokenOrColor !== "transparent"
          ? currentTokenOrColor
          : snippetValue);

      applyTargetValue(target, displayName, liveValue, snippetValue);
    },
    [target, activeColors, findTokenByIdentifier, applyTargetValue],
  );

  const handleBlurModeChange = useCallback(
    (nextMode: BlurTarget) => {
      setBlurMode(nextMode);
      const nextVal = extractBlurFromScss(currentScssText, nextMode);
      blurPxRef.current = nextVal;
      setBlurPx(nextVal);
    },
    [currentScssText],
  );

  const handleBlurInput = useCallback(
    (nextBlur: number) => {
      isDraggingBlurRef.current = true;
      const clamped = Math.max(0, Math.min(40, Math.round(nextBlur * 10) / 10));
      blurPxRef.current = clamped;
      setBlurPx(clamped);

      const cssProp = blurMode === "backdrop" ? "backdrop-filter" : "filter";
      const liveVal = clamped > 0 ? `blur(${clamped}px)` : "none";
      applyLiveStyle(currentClass, cssProp, liveVal);
    },
    [applyLiveStyle, currentClass, blurMode],
  );

  const handleBlurCommit = useCallback(
    (overrideBlur?: number) => {
      isDraggingBlurRef.current = false;
      const val =
        overrideBlur !== undefined
          ? Math.max(0, Math.min(40, Math.round(overrideBlur * 10) / 10))
          : blurPxRef.current;

      blurPxRef.current = val;
      setBlurPx(val);

      const cssProp = blurMode === "backdrop" ? "backdrop-filter" : "filter";
      const cssVal = val > 0 ? `blur(${val}px)` : "none";
      applyLiveStyle(currentClass, cssProp, cssVal);
      onApplySnippet(`${cssProp}: ${cssVal};`);
    },
    [applyLiveStyle, currentClass, blurMode, onApplySnippet],
  );

  const handleScaleInput = useCallback(
    (nextScale: number) => {
      isDraggingScaleRef.current = true;
      const clamped = Math.max(
        0.8,
        Math.min(1.6, Math.round(nextScale * 100) / 100),
      );
      scaleValRef.current = clamped;
      setScaleVal(clamped);

      applyLiveStyle(currentClass, "scale", clamped === 1 ? "none" : clamped);
    },
    [applyLiveStyle, currentClass],
  );

  const handleScaleCommit = useCallback(
    (overrideScale?: number) => {
      isDraggingScaleRef.current = false;
      const val =
        overrideScale !== undefined
          ? Math.max(0.8, Math.min(1.6, Math.round(overrideScale * 100) / 100))
          : scaleValRef.current;

      scaleValRef.current = val;
      setScaleVal(val);

      const cssVal = val === 1 ? "none" : String(val);
      applyLiveStyle(currentClass, "scale", cssVal);
      onApplySnippet(`scale: ${cssVal};`);
    },
    [applyLiveStyle, currentClass, onApplySnippet],
  );

  const handleApplyImageBlurPreset = useCallback(() => {
    setBlurMode("element");
    blurPxRef.current = 8;
    setBlurPx(8);
    scaleValRef.current = 1.1;
    setScaleVal(1.1);

    onApplySnippet("filter: blur(8px);\nscale: 1.1;");
  }, [onApplySnippet]);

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
    dbTokens: resolvedDbTokens,
    githubTokens: resolvedGithubTokens,
    allTokens,
    activeColors,
    colorAlpha,
    blurMode,
    blurPx,
    scaleVal,
    loading,
    error,
    handleSelectColor,
    handleSelectTransparent,
    handleAlphaInput,
    handleAlphaCommit,
    handleBlurModeChange,
    handleBlurInput,
    handleBlurCommit,
    handleScaleInput,
    handleScaleCommit,
    handleApplyImageBlurPreset,
    getColorPreviewValue,
    handleClearDbColors,
  };
}
