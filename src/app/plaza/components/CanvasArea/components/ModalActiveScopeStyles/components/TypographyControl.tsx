"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useLiveStyle } from "../hooks/useLiveStyle";
import {
  getFontsSettings,
  getGlobalScss,
  saveFontsSettings,
  saveGlobalScss,
} from "@/store/htmlStorage";
import { extractFontFamilies } from "@/app/plaza/components/PreviewArea/models/previewModel";
import {
  buildFontFaceRule,
  extractFontFamiliesFromCss,
  upsertFontFaceInScss,
} from "@/app/plaza/components/PreviewArea/models/fontFaceUtils";
import {
  listPublicFontsAction,
  type PublicFontFile,
} from "@/actions/fonts.actions";
import { styleHistory } from "@/lib/styleHistory";

type TypoProp = "font-size" | "line-height" | "letter-spacing";

const LIMITS: Record<
  TypoProp,
  { min: number; max: number; step: number; defaultVal: number }
> = {
  "font-size": { min: 8, max: 96, step: 1, defaultVal: 16 },
  "line-height": { min: 8, max: 120, step: 1, defaultVal: 24 },
  "letter-spacing": { min: -2, max: 20, step: 0.5, defaultVal: 0 },
};

// 🔹 Все возможные варианты font-weight по спецификации CSS
const FONT_WEIGHTS = [
  { value: "100", label: "100 — Thin" },
  { value: "200", label: "200 — Extra Light" },
  { value: "300", label: "300 — Light" },
  { value: "400", label: "400 — Regular (Normal)" },
  { value: "500", label: "500 — Medium" },
  { value: "600", label: "600 — Semi Bold" },
  { value: "700", label: "700 — Bold" },
  { value: "800", label: "800 — Extra Bold" },
  { value: "900", label: "900 — Black" },
] as const;

interface FontOption {
  value: string;
  label: string;
  source: "db" | "scss" | "public";
  publicFiles?: PublicFontFile[];
}

function extractActiveFontFamily(scssText: string): string {
  if (!scssText) return "";
  const match = scssText.match(/(?:^|;|\s)font-family\s*:\s*([^;}\n]+)/i);
  if (!match) return "";
  const raw = match[1].trim();
  const lower = raw.toLowerCase();
  if (lower === "inherit" || lower === "initial" || lower === "unset") {
    return "";
  }
  if (raw.startsWith("var(")) {
    return raw;
  }
  return raw
    .split(",")[0]
    .trim()
    .replace(/^['"]|['"]$/g, "");
}

function isUrlPresentInScss(scss: string, url: string): boolean {
  if (!scss) return false;
  const decoded = decodeURIComponent(url);
  return scss.includes(url) || scss.includes(decoded);
}

interface Props {
  currentClass: string;
  currentScssText: string;
  onApplySnippet: (snippetCss: string) => void;
}

export function TypographyControl({
  currentClass,
  currentScssText,
  onApplySnippet,
}: Props) {
  const [prop, setProp] = useState<TypoProp>("font-size");
  const [val, setVal] = useState<number>(16);
  const [weight, setWeight] = useState<string>("400");
  const [fontFamily, setFontFamily] = useState<string>("");
  const [fontOptions, setFontOptions] = useState<FontOption[]>([]);
  const [defaultSiteFont, setDefaultSiteFont] = useState<string>("");

  const { extractNumericProp, applyLiveStyle, removeLiveStyle } =
    useLiveStyle();

  const loadAvailableFonts = useCallback(async () => {
    try {
      const [dbFonts, globalScss, publicFiles] = await Promise.all([
        getFontsSettings().catch(() => ({
          fonts: [] as string[],
          defaultFont: "",
        })),
        getGlobalScss().catch(() => ""),
        listPublicFontsAction().catch(() => [] as PublicFontFile[]),
      ]);

      setDefaultSiteFont(dbFonts.defaultFont || "");

      const optionsMap = new Map<string, FontOption>();

      // 1. Шрифты из локальной базы (IndexedDB fontsSettings)
      const dbFamilies = extractFontFamilies(dbFonts.fonts || []);
      for (const fam of dbFamilies) {
        if (!optionsMap.has(fam)) {
          optionsMap.set(fam, {
            value: fam,
            label: `${fam}${dbFonts.defaultFont === fam ? " (Default)" : " (DB)"}`,
            source: "db",
          });
        }
      }

      // 2. Шрифты из @font-face в globalScss
      const scssFamilies = extractFontFamiliesFromCss(globalScss || "");
      for (const fam of scssFamilies) {
        if (!optionsMap.has(fam)) {
          optionsMap.set(fam, {
            value: fam,
            label: `${fam} (SCSS)`,
            source: "scss",
          });
        }
      }

      // 3. Файловые шрифты из public/fonts (группируем по семейству)
      const publicByFamily = new Map<string, PublicFontFile[]>();
      for (const file of publicFiles) {
        // Если файл уже подключен в globalScss (например, под кастомным именем), не дублируем
        if (isUrlPresentInScss(globalScss || "", file.url)) {
          continue;
        }
        const list = publicByFamily.get(file.fontFamily) || [];
        list.push(file);
        publicByFamily.set(file.fontFamily, list);
      }

      for (const [fam, files] of publicByFamily.entries()) {
        const existing = optionsMap.get(fam);
        if (existing) {
          existing.publicFiles = files;
        } else {
          optionsMap.set(fam, {
            value: fam,
            label: `${fam} (/fonts · ${files.length})`,
            source: "public",
            publicFiles: files,
          });
        }
      }

      setFontOptions(Array.from(optionsMap.values()));
    } catch (err) {
      console.error("[TypographyControl] Failed to load fonts:", err);
    }
  }, []);

  useEffect(() => {
    void loadAvailableFonts();

    const handleRefresh = () => {
      void loadAvailableFonts();
    };

    window.addEventListener("plaza-fonts-updated", handleRefresh);
    window.addEventListener("plaza-styles-updated", handleRefresh);
    return () => {
      window.removeEventListener("plaza-fonts-updated", handleRefresh);
      window.removeEventListener("plaza-styles-updated", handleRefresh);
    };
  }, [loadAvailableFonts]);

  // Извлекаем числовые свойства (size, line-height, letter-spacing)
  useEffect(() => {
    const existing = extractNumericProp(prop, currentScssText);
    if (existing) {
      setVal(existing);
      return;
    }
    if (prop === "line-height") {
      const unitlessMatch = currentScssText.match(
        /line-height\s*:\s*([0-9]+(?:\.[0-9]+)?)\s*(?:;|}|$)/i,
      );
      if (unitlessMatch) {
        const fontSize = extractNumericProp("font-size", currentScssText) || 16;
        setVal(Math.round(parseFloat(unitlessMatch[1]) * fontSize));
        return;
      }
    }
    setVal(LIMITS[prop].defaultVal);
  }, [prop, currentScssText, extractNumericProp]);

  // 🔹 Извлекаем текущий font-weight из SCSS
  useEffect(() => {
    const match = currentScssText.match(/font-weight\s*:\s*([^;}\s]+)/i);
    if (match) {
      const raw = match[1].trim().toLowerCase();
      if (raw === "normal") setWeight("400");
      else if (raw === "bold") setWeight("700");
      else if (raw === "bolder") setWeight("800");
      else if (raw === "lighter") setWeight("300");
      else setWeight(raw);
    } else {
      setWeight("400");
    }
  }, [currentScssText]);

  // 🔹 Извлекаем текущий font-family из SCSS
  useEffect(() => {
    setFontFamily(extractActiveFontFamily(currentScssText));
  }, [currentScssText]);

  const handleWeightChange = (newWeight: string) => {
    setWeight(newWeight);
    applyLiveStyle(currentClass, "font-weight", Number(newWeight));
    onApplySnippet(`font-weight: ${newWeight};`);
  };

  const handleFontChange = async (newFamily: string) => {
    setFontFamily(newFamily);

    if (!newFamily) {
      applyLiveStyle(currentClass, "font-family", "inherit");
      onApplySnippet("font-family: inherit;");
      return;
    }

    const cssValue = newFamily.startsWith("var(")
      ? newFamily
      : `'${newFamily}', sans-serif`;

    // Если выбранный шрифт лежит в public/fonts и ещё не подключён в globalScss — подключаем его @font-face
    const selectedOpt = fontOptions.find((o) => o.value === newFamily);
    if (selectedOpt?.publicFiles && selectedOpt.publicFiles.length > 0) {
      try {
        const [currentScssRaw, dbFonts] = await Promise.all([
          getGlobalScss().catch(() => ""),
          getFontsSettings().catch(() => ({
            fonts: [] as string[],
            defaultFont: "",
          })),
        ]);

        let nextScss = currentScssRaw || "";
        const nextFonts = [...(dbFonts.fonts || [])];
        let addedAny = false;

        for (const file of selectedOpt.publicFiles) {
          if (!isUrlPresentInScss(nextScss, file.url)) {
            const rule = buildFontFaceRule({
              fontFamily: newFamily,
              url: file.url,
              format: file.format,
              fontWeight: file.fontWeight,
              fontStyle: file.fontStyle,
            });
            nextScss = upsertFontFaceInScss(nextScss, rule, file.url);
            if (!nextFonts.some((f) => f.includes(file.url))) {
              nextFonts.push(
                `<style data-font-url="${file.url}">\n${rule}\n</style>`,
              );
            }
            addedAny = true;
          }
        }

        if (addedAny) {
          styleHistory.record(nextScss);
          await Promise.all([
            saveGlobalScss(nextScss),
            saveFontsSettings({
              fonts: nextFonts,
              defaultFont: dbFonts.defaultFont || "",
            }),
          ]);
          window.dispatchEvent(
            new CustomEvent("plaza-styles-updated", { detail: nextScss }),
          );
          window.dispatchEvent(
            new CustomEvent("plaza-fonts-updated", {
              detail: {
                fonts: nextFonts,
                defaultFont: dbFonts.defaultFont || "",
              },
            }),
          );
          // Даём React-состоянию globalScss обновиться до записи сниппета класса
          await new Promise((r) => setTimeout(r, 40));
        }
      } catch (err) {
        console.error(
          "[TypographyControl] Failed to auto-register public font:",
          err,
        );
      }
    }

    applyLiveStyle(currentClass, "font-family", cssValue);
    onApplySnippet(`font-family: ${cssValue};`);
  };

  const hasUnknownCurrentFont = useMemo(() => {
    if (!fontFamily) return false;
    return !fontOptions.some((opt) => opt.value === fontFamily);
  }, [fontFamily, fontOptions]);

  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner">
      {/* Заголовок + индикатор значения слайдера */}
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-mono text-indigo-300 font-semibold tracking-wider">
          Typography:
        </span>
        <span className="text-[11px] font-mono text-purple-400 font-bold bg-zinc-800 px-1.5 py-0.2 rounded border border-zinc-700">
          {val}px
        </span>
      </div>

      {/* Вкладки: Size, Line H, Letter */}
      <div className="grid grid-cols-3 gap-1">
        {(["font-size", "line-height", "letter-spacing"] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              removeLiveStyle();
              setProp(p);
            }}
            className={`px-1 py-0.5 rounded text-[10px] font-mono font-bold border transition cursor-pointer text-center ${
              prop === p
                ? "bg-purple-600 border-purple-400 text-white shadow-sm"
                : "bg-zinc-850 border-zinc-750 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            {p === "font-size"
              ? "Size"
              : p === "line-height"
                ? "Line H"
                : "Letter"}
          </button>
        ))}
      </div>

      {/* Слайдер для активного свойства */}
      <input
        type="range"
        min={LIMITS[prop].min}
        max={LIMITS[prop].max}
        step={LIMITS[prop].step}
        value={val}
        onInput={(e) => {
          const n = Number((e.target as HTMLInputElement).value);
          setVal(n);
          applyLiveStyle(currentClass, prop, n);
        }}
        onPointerUp={(e) =>
          onApplySnippet(
            `${prop}: ${(e.currentTarget as HTMLInputElement).value}px;`,
          )
        }
        onBlur={(e) =>
          onApplySnippet(
            `${prop}: ${(e.currentTarget as HTMLInputElement).value}px;`,
          )
        }
        onKeyUp={(e) => {
          if (e.key.startsWith("Arrow")) {
            onApplySnippet(
              `${prop}: ${(e.currentTarget as HTMLInputElement).value}px;`,
            );
          }
        }}
        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
      />

      {/* 🔹 Выбор Font Family из базы и /public/fonts */}
      <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-zinc-800/80">
        <span className="text-[10px] font-mono text-zinc-400 font-semibold shrink-0 tracking-tight">
          Font:
        </span>

        <select
          value={fontFamily}
          onChange={(e) => void handleFontChange(e.target.value)}
          className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 hover:border-zinc-600 text-zinc-200 text-[10px] font-mono rounded px-1.5 py-0.5 outline-none focus:border-purple-500 cursor-pointer transition truncate"
        >
          <option value="" className="bg-zinc-900 text-zinc-400">
            {defaultSiteFont
              ? `Inherit (${defaultSiteFont})`
              : "Inherit (default)"}
          </option>

          {hasUnknownCurrentFont && (
            <option value={fontFamily} className="bg-zinc-900 text-amber-300">
              {fontFamily} (current CSS)
            </option>
          )}

          {fontOptions.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="bg-zinc-900 text-zinc-200 font-mono text-[11px]"
            >
              {opt.label}
            </option>
          ))}
        </select>

        {fontFamily && (
          <button
            type="button"
            onClick={() => void handleFontChange("")}
            title="Reset font-family (inherit)"
            className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer shrink-0"
          >
            ✕
          </button>
        )}
      </div>

      {/* 🔹 Блок выбора Font Weight (Все возможные варианты) */}
      <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-zinc-800/60">
        <span className="text-[10px] font-mono text-zinc-400 font-semibold shrink-0 tracking-tight">
          Weight:
        </span>

        <select
          value={weight}
          onChange={(e) => handleWeightChange(e.target.value)}
          className="flex-1 bg-zinc-900 border border-zinc-700 hover:border-zinc-600 text-zinc-200 text-[10px] font-mono rounded px-1.5 py-0.5 outline-none focus:border-purple-500 cursor-pointer transition truncate"
        >
          {FONT_WEIGHTS.map((fw) => (
            <option
              key={fw.value}
              value={fw.value}
              className="bg-zinc-900 text-zinc-200 font-mono text-[11px]"
            >
              {fw.label}
            </option>
          ))}
        </select>

        <span
          className="text-[10px] font-mono font-bold text-purple-400 bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 rounded shrink-0 min-w-[28px] text-center"
          title="Current Weight"
        >
          {weight}
        </span>
      </div>
    </div>
  );
}
