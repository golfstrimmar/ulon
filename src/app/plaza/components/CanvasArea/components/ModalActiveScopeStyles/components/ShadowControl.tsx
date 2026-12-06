import React, { useState, useEffect, useCallback } from "react";
import { useLiveStyle } from "../hooks/useLiveStyle";

interface Props {
  currentClass: string;
  currentScssText?: string;
  onApplySnippet: (snippetCss: string) => void;
}

const SHADOW_PRESETS = [
  {
    label: "Soft",
    x: 0,
    y: 4,
    blur: 20,
    spread: -2,
    hex: "#000000",
    alpha: 0.15,
    inset: false,
  },
  {
    label: "Card",
    x: 0,
    y: 10,
    blur: 30,
    spread: 0,
    hex: "#000000",
    alpha: 0.2,
    inset: false,
  },
  {
    label: "Glow",
    x: 0,
    y: 0,
    blur: 18,
    spread: 0,
    hex: "#6366f1",
    alpha: 0.45,
    inset: false,
  },
  {
    label: "Inset",
    x: 0,
    y: 2,
    blur: 8,
    spread: 0,
    hex: "#000000",
    alpha: 0.25,
    inset: true,
  },
] as const;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(0, 0, 0, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.round(alpha * 100) / 100})`;
}

export function ShadowControl({
  currentClass,
  currentScssText = "",
  onApplySnippet,
}: Props) {
  const [x, setX] = useState(0);
  const [y, setY] = useState(4);
  const [blur, setBlur] = useState(16);
  const [spread, setSpread] = useState(0);
  const [hex, setHex] = useState("#000000");
  const [alpha, setAlpha] = useState(0.2);
  const [customColor, setCustomColor] = useState<string | null>(null);
  const [inset, setInset] = useState(false);

  const { applyLiveStyle } = useLiveStyle();

  useEffect(() => {
    const match = currentScssText.match(/(?:^|\s|;)box-shadow\s*:\s*([^;]+)/i);
    if (!match) return;
    const raw = match[1].trim();
    if (raw === "none") return;

    setInset(/\binset\b/i.test(raw));
    const nums = raw
      .replace(/rgba?\([^)]+\)/gi, "")
      .match(/-?\d+(?:\.\d+)?px/gi);
    if (nums && nums.length >= 2) {
      setX(Math.round(parseFloat(nums[0])));
      setY(Math.round(parseFloat(nums[1])));
      if (nums[2]) setBlur(Math.max(0, Math.round(parseFloat(nums[2]))));
      if (nums[3]) setSpread(Math.round(parseFloat(nums[3])));
    }

    const rgbaMatch = raw.match(
      /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i,
    );
    if (rgbaMatch) {
      const toHex = (n: string) => Number(n).toString(16).padStart(2, "0");
      setHex(
        `#${toHex(rgbaMatch[1])}${toHex(rgbaMatch[2])}${toHex(rgbaMatch[3])}`,
      );
      if (rgbaMatch[4] !== undefined) setAlpha(parseFloat(rgbaMatch[4]));
      setCustomColor(null);
    } else {
      const customMatch = raw.match(/(var\([^)]+\)|\$[a-zA-Z0-9_-]+|#[0-9a-f]{3,8})/i);
      setCustomColor(customMatch ? customMatch[1] : null);
    }
  }, [currentClass, currentScssText]);

  const buildShadowValue = useCallback(
    (
      nx: number,
      ny: number,
      nBlur: number,
      nSpread: number,
      nHex: string,
      nAlpha: number,
      nInset: boolean,
      nCustomColor: string | null = customColor,
    ) => {
      const prefix = nInset ? "inset " : "";
      const colorPart = nCustomColor || hexToRgba(nHex, nAlpha);
      return `${prefix}${nx}px ${ny}px ${nBlur}px ${nSpread}px ${colorPart}`;
    },
    [customColor],
  );

  const commit = (
    nx = x,
    ny = y,
    nBlur = blur,
    nSpread = spread,
    nHex = hex,
    nAlpha = alpha,
    nInset = inset,
    nCustomColor: string | null = customColor,
  ) => {
    const val = buildShadowValue(
      nx,
      ny,
      nBlur,
      nSpread,
      nHex,
      nAlpha,
      nInset,
      nCustomColor,
    );
    applyLiveStyle(currentClass, "box-shadow", val);
    onApplySnippet(`box-shadow: ${val};`);
  };

  const liveUpdate = (
    nx: number,
    ny: number,
    nBlur: number,
    nSpread: number,
    nHex: string,
    nAlpha: number,
    nInset: boolean,
    nCustomColor: string | null = customColor,
  ) => {
    const val = buildShadowValue(
      nx,
      ny,
      nBlur,
      nSpread,
      nHex,
      nAlpha,
      nInset,
      nCustomColor,
    );
    applyLiveStyle(currentClass, "box-shadow", val);
  };

  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-mono text-indigo-300 font-semibold tracking-wider">
          Shadow:
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const nextInset = !inset;
              setInset(nextInset);
              commit(x, y, blur, spread, hex, alpha, nextInset);
            }}
            className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border transition cursor-pointer ${
              inset
                ? "bg-purple-600 border-purple-400 text-white font-bold"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            inset
          </button>
          <button
            type="button"
            onClick={() => {
              applyLiveStyle(currentClass, "box-shadow", "none");
              onApplySnippet("box-shadow: none;");
            }}
            title="Remove shadow (none)"
            className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Пресеты */}
      <div className="grid grid-cols-4 gap-1">
        {SHADOW_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setX(p.x);
              setY(p.y);
              setBlur(p.blur);
              setSpread(p.spread);
              setHex(p.hex);
              setAlpha(p.alpha);
              setInset(p.inset);
              setCustomColor(null);
              commit(p.x, p.y, p.blur, p.spread, p.hex, p.alpha, p.inset, null);
            }}
            className="py-0.5 rounded text-[9.5px] font-mono bg-zinc-900 hover:bg-indigo-600 border border-zinc-800 text-zinc-300 hover:text-white transition cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* X / Y / Blur / Spread */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        <div>
          <div className="flex justify-between text-[9px] font-mono text-zinc-400">
            <span>X:</span>
            <span className="text-indigo-300">{x}px</span>
          </div>
          <input
            type="range"
            min={-40}
            max={40}
            value={x}
            onInput={(e) => {
              const v = Number((e.target as HTMLInputElement).value);
              setX(v);
              liveUpdate(v, y, blur, spread, hex, alpha, inset);
            }}
            onPointerUp={() => commit()}
            className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-indigo-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[9px] font-mono text-zinc-400">
            <span>Y:</span>
            <span className="text-indigo-300">{y}px</span>
          </div>
          <input
            type="range"
            min={-40}
            max={40}
            value={y}
            onInput={(e) => {
              const v = Number((e.target as HTMLInputElement).value);
              setY(v);
              liveUpdate(x, v, blur, spread, hex, alpha, inset);
            }}
            onPointerUp={() => commit()}
            className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-indigo-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[9px] font-mono text-zinc-400">
            <span>Blur:</span>
            <span className="text-indigo-300">{blur}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            value={blur}
            onInput={(e) => {
              const v = Number((e.target as HTMLInputElement).value);
              setBlur(v);
              liveUpdate(x, y, v, spread, hex, alpha, inset);
            }}
            onPointerUp={() => commit()}
            className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-indigo-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[9px] font-mono text-zinc-400">
            <span>Spread:</span>
            <span className="text-indigo-300">{spread}px</span>
          </div>
          <input
            type="range"
            min={-30}
            max={40}
            value={spread}
            onInput={(e) => {
              const v = Number((e.target as HTMLInputElement).value);
              setSpread(v);
              liveUpdate(x, y, blur, v, hex, alpha, inset);
            }}
            onPointerUp={() => commit()}
            className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-indigo-500"
          />
        </div>
      </div>

      {/* Цвет и прозрачность */}
      <div className="flex items-center gap-2 pt-0.5">
        <input
          type="color"
          value={hex}
          onChange={(e) => {
            const c = e.target.value;
            setHex(c);
            setCustomColor(null);
            commit(x, y, blur, spread, c, alpha, inset, null);
          }}
          className="w-6 h-6 rounded border border-zinc-700 bg-zinc-900 cursor-pointer shrink-0"
          title="Shadow color"
        />
        <span className="text-[10px] font-mono text-zinc-400 shrink-0">
          Alpha: {Math.round(alpha * 100)}%
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={alpha}
          onInput={(e) => {
            const a = Number((e.target as HTMLInputElement).value);
            setAlpha(a);
            setCustomColor(null);
            liveUpdate(x, y, blur, spread, hex, a, inset, null);
          }}
          onPointerUp={() => commit(x, y, blur, spread, hex, alpha, inset, null)}
          className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
        />
      </div>
    </div>
  );
}
