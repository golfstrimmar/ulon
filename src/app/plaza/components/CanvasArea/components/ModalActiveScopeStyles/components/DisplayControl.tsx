import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLiveStyle } from "../hooks/useLiveStyle";
import {
  type DisplayMode,
  type PaneId,
  DISPLAY_OPTIONS,
  DISPLAY_SUB_PROPS,
  FLEX_DIR,
  FLEX_WRAP,
  FLEX_JUSTIFY,
  FLEX_ALIGN,
  GRID_JUSTIFY,
  GRID_ALIGN,
  GRID_COLS,
  GRID_ROWS,
} from "../constants/displayOptions";
import { FlexBasisSlider } from "./FlexBasisSlider";

interface Props {
  currentClass: string;
  currentScssText?: string;
  onApplySnippet: (snippetCss: string) => void;
}

function OptionRow({
  label,
  prop,
  value,
  options,
  onApply,
  onReset,
}: {
  label: string;
  prop: string;
  value: string | null;
  options: readonly { id: string; label: string }[];
  onApply: (p: string, v: string) => void;
  onReset: (p: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-1">
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-[9px] font-mono text-zinc-400 w-14 truncate">
          {label}:
        </span>
        <button
          type="button"
          onClick={() => onReset(prop)}
          className={`w-3.5 h-3.5 flex items-center justify-center rounded text-[9px] border transition cursor-pointer ${
            value
              ? "border-zinc-700 text-zinc-400 hover:text-red-400"
              : "border-zinc-800 text-zinc-700 opacity-40 cursor-not-allowed"
          }`}
        >
          ✕
        </button>
      </div>
      <div className="flex gap-1 flex-wrap justify-end">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onApply(prop, opt.id)}
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition cursor-pointer ${
              value === opt.id
                ? "bg-cyan-600 border-cyan-400 text-white font-bold"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function clampFlexPercent(val: number): number {
  return Math.max(0.1, Math.min(100, Math.round(val * 10) / 10));
}

export function DisplayControl({
  currentClass,
  currentScssText = "",
  onApplySnippet,
}: Props) {
  const [activeDisplay, setActiveDisplay] = useState<DisplayMode | null>(null);
  const [openPane, setOpenPane] = useState<PaneId | null>(null);
  const [subProps, setSubProps] = useState<Record<string, string | null>>({});

  const [flexPercent, setFlexPercent] = useState<number | null>(null);
  const isDraggingFlexRef = useRef<boolean>(false);

  const { applyLiveStyle, removeLiveStyle } = useLiveStyle();

  const extractProp = useCallback(
    (prop: string, scss: string): string | null => {
      const m = scss.match(
        new RegExp(`(?:^|\\s|;)${prop}\\s*:\\s*([^;]+)`, "i"),
      );
      return m ? m[1].trim() : null;
    },
    [],
  );

  useEffect(() => {
    setActiveDisplay(
      extractProp("display", currentScssText) as DisplayMode | null,
    );

    const nextSubProps: Record<string, string | null> = {};
    for (const prop of DISPLAY_SUB_PROPS) {
      nextSubProps[prop] = extractProp(prop, currentScssText);
    }
    setSubProps(nextSubProps);

    if (!isDraggingFlexRef.current) {
      const flexMatch = currentScssText.match(
        /(?:^|\s|;)flex\s*:\s*(?:(?:0\s+0\s+)|(?:1\s+1\s+))?([0-9]+(?:\.[0-9]+)?)\s*%/i,
      );
      if (flexMatch) {
        setFlexPercent(parseFloat(flexMatch[1]));
        setOpenPane((prev) => prev ?? "flex");
      } else {
        setFlexPercent(null);
      }
    }
  }, [currentClass, currentScssText, extractProp]);

  const handleFlexPercentChange = (val: number) => {
    isDraggingFlexRef.current = true;
    const clamped = clampFlexPercent(val);
    setFlexPercent(clamped);
    applyLiveStyle(currentClass, "flex", `0 0 ${clamped.toFixed(1)}%` as any);
  };

  const handleFlexPercentCommit = (overrideVal?: number) => {
    isDraggingFlexRef.current = false;
    const target =
      overrideVal !== undefined ? clampFlexPercent(overrideVal) : flexPercent;
    if (target === null) return;
    const ruleVal = `0 0 ${target.toFixed(1)}%`;
    applyLiveStyle(currentClass, "flex", ruleVal as any);
    onApplySnippet(`flex: ${ruleVal};`);
  };

  const handleFlexPresetClick = (val: number) => {
    isDraggingFlexRef.current = false;
    setFlexPercent(val);
    const ruleVal = `0 0 ${val.toFixed(1)}%`;
    applyLiveStyle(currentClass, "flex", ruleVal as any);
    onApplySnippet(`flex: ${ruleVal};`);
  };

  const resetFlexPercent = () => {
    isDraggingFlexRef.current = false;
    setFlexPercent(null);
    removeLiveStyle();
    onApplySnippet("flex: initial;");
  };

  const applyProp = (prop: string, value: string) => {
    setSubProps((prev) => ({ ...prev, [prop]: value }));
    applyLiveStyle(currentClass, prop, value as any);
    onApplySnippet(`${prop}: ${value};`);
  };

  const resetProp = (prop: string) => {
    setSubProps((prev) => ({ ...prev, [prop]: null }));
    removeLiveStyle();
    onApplySnippet(`${prop}: initial;`);
  };

  const handleDisplayClick = (mode: DisplayMode) => {
    const isPaneMode = mode === "flex" || mode === "grid";

    if (isPaneMode) {
      if (activeDisplay === mode) {
        // Повторный клик по активной вкладке flex/grid только сворачивает/разворачивает подпанель
        setOpenPane(openPane === mode ? null : mode);
        return;
      }
      setOpenPane(mode);
      setActiveDisplay(mode);
      applyLiveStyle(currentClass, "display", mode);
      onApplySnippet(`display: ${mode};`);
      return;
    }

    setOpenPane(null);
    const isTogglingOff = activeDisplay === mode;
    if (isTogglingOff) {
      setActiveDisplay(null);
      removeLiveStyle();
      onApplySnippet("display: initial;");
    } else {
      setActiveDisplay(mode);
      applyLiveStyle(currentClass, "display", mode);
      onApplySnippet(`display: ${mode};`);
    }
  };

  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner select-none">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-mono text-indigo-300 font-semibold tracking-wider">
          Display:
        </span>
        {activeDisplay && (
          <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/60 px-1.5 rounded border border-cyan-800/60 font-semibold">
            {activeDisplay}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1">
        {DISPLAY_OPTIONS.map((opt) => {
          const hasPane = opt.id === "flex" || opt.id === "grid";
          const isPaneOpen = openPane === opt.id;
          const isActive = activeDisplay === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleDisplayClick(opt.id)}
              className={`py-0.5 px-2 rounded text-[10px] font-mono font-bold border transition cursor-pointer ${
                isActive
                  ? isPaneOpen
                    ? "bg-cyan-500 border-cyan-300 text-white"
                    : "bg-cyan-600 border-cyan-400 text-white"
                  : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              {opt.label}
              {hasPane && isActive && (
                <span className="ml-1 text-[8px] opacity-70">
                  {isPaneOpen ? "▲" : "▼"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {openPane === "flex" && (
        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-zinc-800">
          <OptionRow
            label="Direction"
            prop="flex-direction"
            value={subProps["flex-direction"] ?? null}
            options={FLEX_DIR}
            onApply={applyProp}
            onReset={resetProp}
          />
          <OptionRow
            label="Wrap"
            prop="flex-wrap"
            value={subProps["flex-wrap"] ?? null}
            options={FLEX_WRAP}
            onApply={applyProp}
            onReset={resetProp}
          />
          <OptionRow
            label="Justify"
            prop="justify-content"
            value={subProps["justify-content"] ?? null}
            options={FLEX_JUSTIFY}
            onApply={applyProp}
            onReset={resetProp}
          />
          <OptionRow
            label="Align"
            prop="align-items"
            value={subProps["align-items"] ?? null}
            options={FLEX_ALIGN}
            onApply={applyProp}
            onReset={resetProp}
          />
        </div>
      )}

      <FlexBasisSlider
        flexPercent={flexPercent}
        onChange={handleFlexPercentChange}
        onCommit={handleFlexPercentCommit}
        onPresetClick={handleFlexPresetClick}
        onReset={resetFlexPercent}
      />

      {openPane === "grid" && (
        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-zinc-800">
          <OptionRow
            label="Justify"
            prop="justify-content"
            value={subProps["justify-content"] ?? null}
            options={GRID_JUSTIFY}
            onApply={applyProp}
            onReset={resetProp}
          />
          <OptionRow
            label="Align"
            prop="align-items"
            value={subProps["align-items"] ?? null}
            options={GRID_ALIGN}
            onApply={applyProp}
            onReset={resetProp}
          />
          <OptionRow
            label="Cols"
            prop="grid-template-columns"
            value={subProps["grid-template-columns"] ?? null}
            options={GRID_COLS}
            onApply={applyProp}
            onReset={resetProp}
          />
          <OptionRow
            label="Rows"
            prop="grid-template-rows"
            value={subProps["grid-template-rows"] ?? null}
            options={GRID_ROWS}
            onApply={applyProp}
            onReset={resetProp}
          />
        </div>
      )}
    </div>
  );
}
