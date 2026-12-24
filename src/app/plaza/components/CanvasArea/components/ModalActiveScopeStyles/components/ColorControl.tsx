import React, { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useColorControl, areColorsEqual } from "../hooks/useColorControl";

interface Props {
  currentClass: string;
  currentScssText?: string;
  onApplySnippet: (snippetCss: string) => void;
}

const SCALE_PRESETS = [1.05, 1.1, 1.15, 1.2] as const;

export function ColorControl({
  currentClass,
  currentScssText = "",
  onApplySnippet,
}: Props) {
  const {
    target,
    setTarget,
    handleClose,
    dbTokens,
    githubTokens,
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
  } = useColorControl({ currentClass, currentScssText, onApplySnippet });

  const colorTargets = useMemo(
    () => [
      {
        id: "color" as const,
        label: "color",
        activeClass: "bg-sky-500/50 text-white shadow-rose-500/30",
      },
      {
        id: "background" as const,
        label: "Bg",
        activeClass: "bg-indigo-500/50 text-white shadow-purple-500/30",
      },
      {
        id: "border" as const,
        label: "border",
        activeClass: "bg-amber-500/50 text-white shadow-amber-500/30",
      },
    ],
    [],
  );

  const currentActiveToken = target ? activeColors[target] : null;
  const activePreviewHex = getColorPreviewValue(currentActiveToken);
  const sliderAccentColor =
    activePreviewHex && activePreviewHex !== "transparent"
      ? activePreviewHex
      : "#6366f1";

  const renderPalette = () => {
    const isTransSelected = areColorsEqual(currentActiveToken, "transparent");

    return (
      <div className="max-h-[200px] overflow-y-scroll overflow-x-hidden custom-scrollbar flex flex-wrap gap-1 p-0.5 bg-zinc-900/60 rounded border border-zinc-850">
        {/* 1. Transparent */}
        <button
          type="button"
          onClick={handleSelectTransparent}
          title="transparent"
          className={`w-4.5 h-4.5 rounded transition-all cursor-pointer relative shrink-0 border ${
            isTransSelected
              ? "scale-115 border-white shadow-[0_0_8px_rgba(255,255,255,0.7)] z-10"
              : "border-zinc-700 hover:scale-110 hover:border-white/80"
          }`}
          style={{
            background:
              "repeating-conic-gradient(#555 0% 25%, #222 0% 50%) 50% / 8px 8px",
          }}
        >
          {isTransSelected && (
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black drop-shadow text-white select-none">
              ✓
            </span>
          )}
        </button>

        {/* 2. Цвета из IndexedDB (Figma) */}
        {dbTokens.map((token) => {
          const isSelected =
            Boolean(currentActiveToken) &&
            (areColorsEqual(currentActiveToken, token.name) ||
              areColorsEqual(currentActiveToken, token.varName) ||
              areColorsEqual(currentActiveToken, token.value));

          return (
            <button
              key={`db-${token.varName}`}
              type="button"
              onClick={() => handleSelectColor(token)}
              title={`[DB] ${token.varName}\n${token.value}`}
              className={`w-4.5 h-4.5 rounded transition-all cursor-pointer relative shrink-0 border ring-1 ring-blue-500/40 ${
                isSelected
                  ? "scale-115 border-white shadow-[0_0_8px_rgba(255,255,255,0.8)] z-10 ring-2 ring-white/60"
                  : "border-black/50 hover:scale-110 hover:border-white/80"
              }`}
              style={{ backgroundColor: token.value }}
            >
              {isSelected && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black drop-shadow text-white select-none">
                  ✓
                </span>
              )}
            </button>
          );
        })}

        {/* Разделитель между базой и GitHub */}
        {dbTokens.length > 0 && githubTokens.length > 0 && (
          <div className="w-full h-0.5 my-0.5  bg-zinc-700/80 mx-0.5 shrink-0 self-center" />
        )}

        {/* 3. Цвета из GitHub */}
        {githubTokens.map((token) => {
          const isSelected =
            Boolean(currentActiveToken) &&
            (areColorsEqual(currentActiveToken, token.name) ||
              areColorsEqual(currentActiveToken, token.varName) ||
              areColorsEqual(currentActiveToken, token.value));

          return (
            <button
              key={token.varName}
              type="button"
              onClick={() => handleSelectColor(token)}
              title={`${token.varName}\n${token.value}`}
              className={`w-4.5 h-4.5 rounded transition-all cursor-pointer relative shrink-0 border ${
                isSelected
                  ? "scale-115 border-white shadow-[0_0_8px_rgba(255,255,255,0.8)] z-10 ring-2 ring-white/40"
                  : "border-black/40 hover:scale-110 hover:border-white/80"
              }`}
              style={{ backgroundColor: token.value }}
            >
              {isSelected && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black drop-shadow text-white select-none">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner">
      {/* Шапка: Выбор режима */}
      <div className="flex items-center">
        <span className="text-[12px] font-mono  text-indigo-300 font-semibold tracking-wider">
          Colors:
        </span>

        <div className="flex items-center ml-3 gap-1 bg-zinc-900 p-0.5 rounded border border-zinc-800">
          {colorTargets.map((t) => {
            const hasColorOnNode = Boolean(activeColors[t.id]);
            const previewColor = getColorPreviewValue(activeColors[t.id]);
            const isTargetActive = target === t.id;

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTarget(t.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  isTargetActive
                    ? `${t.activeClass} shadow`
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                }`}
                title={
                  hasColorOnNode
                    ? `${t.label}: ${activeColors[t.id]}`
                    : `${t.label} (not set)`
                }
              >
                {hasColorOnNode && (
                  <span
                    className="w-2 h-2 rounded-full border border-white/60 shadow-sm shrink-0"
                    style={{
                      backgroundColor:
                        previewColor === "transparent" ? "#555" : previewColor,
                    }}
                  />
                )}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {target && (
          <div className="ml-auto flex items-center gap-1.5">
            {dbTokens.length > 0 && (
              <button
                type="button"
                onClick={handleClearDbColors}
                title="Clear local database colors from old projects"
                className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-rose-900/60 border border-zinc-700 hover:border-rose-700 text-zinc-400 hover:text-rose-200 text-[8px] font-mono transition-all cursor-pointer flex items-center gap-1"
              >
                <span>🗑️</span>
                <span>Clear DB ({dbTokens.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              title="Collapse palette"
              className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-white text-[11px] font-bold flex items-center justify-center transition-all cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Палитра + ползунок прозрачности цвета */}
      {loading && allTokens.length === 0 ? (
        <div className="py-4 text-center text-[10px] font-mono text-zinc-500 animate-pulse">
          Loading colors...
        </div>
      ) : error && allTokens.length === 0 ? (
        <div className="py-3 text-center text-[10px] font-mono text-rose-400 bg-rose-950/20 rounded border border-rose-900/40">
          Failed to load palette
        </div>
      ) : (
        <AnimatePresence>
          {target && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="py-0.5 space-y-2"
            >
              {renderPalette()}

              {/* Прозрачность активного цвета */}
              <div className="flex items-center gap-2 pt-1.5 border-t border-zinc-800/80">
                <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                  Alpha:
                </span>
                <div
                  className="flex-1 flex items-center rounded px-1 py-0.5 border border-zinc-800"
                  style={{
                    background: `linear-gradient(to right, transparent, ${sliderAccentColor}), repeating-conic-gradient(#333 0% 25%, #1a1a1a 0% 50%) 50% / 8px 8px`,
                  }}
                >
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={colorAlpha}
                    onChange={(e) =>
                      handleAlphaInput(
                        Number((e.target as HTMLInputElement).value),
                      )
                    }
                    onPointerUp={() => handleAlphaCommit()}
                    onPointerCancel={() => handleAlphaCommit()}
                    onBlur={() => handleAlphaCommit()}
                    onKeyUp={(e) => {
                      if (e.key.startsWith("Arrow")) handleAlphaCommit();
                    }}
                    className="w-full h-1.5 bg-transparent rounded-lg appearance-none cursor-pointer accent-white"
                  />
                </div>
                <span className="text-[10px] font-mono font-bold text-indigo-300 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 min-w-[38px] text-center shrink-0">
                  {colorAlpha}%
                </span>
                {colorAlpha < 100 && (
                  <button
                    type="button"
                    onClick={() => handleAlphaCommit(100)}
                    title="Reset opacity to 100%"
                    className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer shrink-0"
                  >
                    ✕
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Ползунок backdrop-filter / filter: blur(...px) + Scale */}
      <div className="flex flex-col gap-1.5 pt-1.5 border-t border-zinc-900">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[10px] font-mono text-indigo-300 font-semibold">
              Blur:
            </span>
            <div className="flex items-center bg-zinc-900 rounded border border-zinc-800 p-0.5">
              <button
                type="button"
                onClick={() => handleBlurModeChange("backdrop")}
                title="backdrop-filter: blur(...) — размытие фона под блоком"
                className={`px-1 py-0.2 rounded text-[9px] font-mono cursor-pointer transition ${
                  blurMode === "backdrop"
                    ? "bg-cyan-600 text-white font-bold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Bg
              </button>
              <button
                type="button"
                onClick={() => handleBlurModeChange("element")}
                title="filter: blur(...) — размытие картинки/элемента"
                className={`px-1 py-0.2 rounded text-[9px] font-mono cursor-pointer transition ${
                  blurMode === "element"
                    ? "bg-cyan-600 text-white font-bold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                El
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={40}
            step={0.5}
            value={blurPx}
            onChange={(e) =>
              handleBlurInput(Number((e.target as HTMLInputElement).value))
            }
            onPointerUp={() => handleBlurCommit()}
            onPointerCancel={() => handleBlurCommit()}
            onBlur={() => handleBlurCommit()}
            onKeyUp={(e) => {
              if (e.key.startsWith("Arrow")) handleBlurCommit();
            }}
            className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />

          {blurMode === "element" && (
            <button
              type="button"
              onClick={handleApplyImageBlurPreset}
              title="Размытие картинки без белых краёв: filter: blur(8px); scale: 1.1;"
              className="px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-cyan-600 border border-zinc-700 hover:border-cyan-400 text-[9px] font-mono text-cyan-300 hover:text-white transition cursor-pointer shrink-0"
            >
              🖼️ 8px+1.1×
            </button>
          )}

          <span className="text-[10px] font-mono font-bold text-cyan-300 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 min-w-[44px] text-center shrink-0">
            {blurPx > 0 ? `${blurPx}px` : "none"}
          </span>

          {blurPx > 0 && (
            <button
              type="button"
              onClick={() => handleBlurCommit(0)}
              title="Remove blur (none)"
              className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer shrink-0"
            >
              ✕
            </button>
          )}
        </div>

        {/* Scale для скрытия полупрозрачных краёв при filter: blur(...) */}
        {(blurMode === "element" || scaleVal !== 1) && (
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-zinc-400 shrink-0">
              Scale:
            </span>
            <input
              type="range"
              min={0.8}
              max={1.6}
              step={0.05}
              value={scaleVal}
              onChange={(e) =>
                handleScaleInput(Number((e.target as HTMLInputElement).value))
              }
              onPointerUp={() => handleScaleCommit()}
              onPointerCancel={() => handleScaleCommit()}
              onBlur={() => handleScaleCommit()}
              onKeyUp={(e) => {
                if (e.key.startsWith("Arrow")) handleScaleCommit();
              }}
              className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <div className="flex items-center gap-0.5 shrink-0">
              {SCALE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleScaleCommit(preset)}
                  className={`px-1 py-0.2 rounded text-[9px] font-mono border cursor-pointer transition ${
                    Math.abs(scaleVal - preset) < 0.01
                      ? "bg-emerald-600 border-emerald-400 text-white font-bold"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <span className="text-[10px] font-mono font-bold text-emerald-300 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 min-w-[38px] text-center shrink-0">
              {scaleVal !== 1 ? `${scaleVal}×` : "1×"}
            </span>
            {scaleVal !== 1 && (
              <button
                type="button"
                onClick={() => handleScaleCommit(1)}
                title="Reset scale (none)"
                className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer shrink-0"
              >
                ✕
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
