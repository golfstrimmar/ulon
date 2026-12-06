import React, { useState, useEffect, useCallback } from "react";
import { useLiveStyle } from "../hooks/useLiveStyle";

type BorderSide = "all" | "top" | "right" | "bottom" | "left";
type BorderStyleType = "solid" | "dashed" | "dotted" | "double" | "none";

interface Props {
  currentClass: string;
  currentScssText?: string;
  onApplySnippet: (snippetCss: string) => void;
}

const SIDES: { id: BorderSide; label: string }[] = [
  { id: "all", label: "All" },
  { id: "top", label: "⇧" },
  { id: "right", label: "⇨" },
  { id: "bottom", label: "⇩" },
  { id: "left", label: "⇦" },
];

const STYLES: BorderStyleType[] = [
  "solid",
  "dashed",
  "dotted",
  "double",
  "none",
];

export function BorderControl({
  currentClass,
  currentScssText = "",
  onApplySnippet,
}: Props) {
  const [side, setSide] = useState<BorderSide>("all");
  const [width, setWidth] = useState<number>(1);
  const [styleType, setStyleType] = useState<BorderStyleType>("solid");
  const [color, setColor] = useState<string>("#3f3f46");

  const { applyLiveStyle } = useLiveStyle();

  const propName = side === "all" ? "border" : `border-${side}`;

  useEffect(() => {
    const regex = new RegExp(`(?:^|\\s|;)${propName}\\s*:\\s*([^;]+)`, "i");
    const match = currentScssText.match(regex);
    if (!match) return;

    const val = match[1].trim();
    if (val === "none" || val === "0") {
      setStyleType("none");
      setWidth(0);
      return;
    }

    const wMatch = val.match(/(\d+(?:\.\d+)?)px/i);
    if (wMatch) setWidth(Math.round(parseFloat(wMatch[1])));

    const sMatch = val.match(/\b(solid|dashed|dotted|double|none)\b/i);
    if (sMatch) setStyleType(sMatch[1].toLowerCase() as BorderStyleType);

    const cMatch = val.match(
      /(#[0-9a-f]{3,8}|rgba?\([^)]+\)|var\([^)]+\)|\$[a-zA-Z0-9_-]+)/i,
    );
    if (cMatch) setColor(cMatch[1]);
  }, [currentClass, currentScssText, propName]);

  const buildValue = useCallback(
    (w: number, st: BorderStyleType, col: string) => {
      if (st === "none" || w <= 0) return "none";
      return `${w}px ${st} ${col}`;
    },
    [],
  );

  const commit = (w: number, st: BorderStyleType, col: string) => {
    const val = buildValue(w, st, col);
    applyLiveStyle(currentClass, propName, val);
    onApplySnippet(`${propName}: ${val};`);
  };

  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner select-none">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-mono text-indigo-300 font-semibold tracking-wider">
          Border:
        </span>
        <div className="flex items-center gap-1.5">
          <code className="text-[10px] font-mono text-amber-300 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 max-w-[200px] truncate">
            {buildValue(width, styleType, color)}
          </code>
          <button
            type="button"
            onClick={() => {
              setWidth(0);
              setStyleType("none");
              commit(0, "none", color);
            }}
            title="Remove border (none)"
            className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Стороны */}
      <div className="grid grid-cols-5 gap-1">
        {SIDES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSide(s.id)}
            className={`py-0.5 rounded text-[10px] font-mono font-bold border transition cursor-pointer ${
              side === s.id
                ? "bg-amber-600 border-amber-400 text-white"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Стиль линии */}
      <div className="grid grid-cols-5 gap-1">
        {STYLES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              const nextW = st !== "none" && width === 0 ? 1 : width;
              setStyleType(st);
              setWidth(nextW);
              commit(nextW, st, color);
            }}
            className={`py-0.5 rounded text-[9.5px] font-mono border transition cursor-pointer ${
              styleType === st
                ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Толщина + Цвет */}
      <div className="flex items-center gap-2 pt-0.5">
        <span className="text-[10px] font-mono text-zinc-400 shrink-0">
          {width}px
        </span>
        <input
          type="range"
          min={0}
          max={20}
          step={1}
          value={width}
          onInput={(e) => {
            const w = Number((e.target as HTMLInputElement).value);
            const nextStyle =
              w > 0 && styleType === "none" ? "solid" : styleType;
            setWidth(w);
            setStyleType(nextStyle);
            applyLiveStyle(
              currentClass,
              propName,
              buildValue(w, nextStyle, color),
            );
          }}
          onPointerUp={() => commit(width, styleType, color)}
          className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
        />

        <input
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(color) ? color : "#3f3f46"}
          onChange={(e) => {
            const c = e.target.value;
            const nextStyle = styleType === "none" ? "solid" : styleType;
            const nextW = width === 0 ? 1 : width;
            setColor(c);
            setStyleType(nextStyle);
            setWidth(nextW);
            commit(nextW, nextStyle, c);
          }}
          className="w-6 h-6 rounded border border-zinc-700 bg-zinc-900 cursor-pointer shrink-0"
          title="Border color"
        />
      </div>
    </div>
  );
}
