"use client";

import React, { useState, useEffect } from "react";
import { useBreakpoint } from "@/app/plaza/components/PreviewArea/hooks/useBreakpoint";
import { DEVICE_PRESETS } from "@/app/plaza/components/PreviewArea/types/breakpoints";

export default function BreakpointControls() {
  const {
    activeId,
    activeBreakpoint,
    effectiveWidth,
    customHeight,
    resolvedViewportHeight,
    isRotated,
    selectBreakpoint,
    setCustomWidth,
    setCustomHeight,
    toggleRotate,
    breakpoints,
  } = useBreakpoint();

  const [inputVal, setInputVal] = useState<string>("");
  const [heightInputVal, setHeightInputVal] = useState<string>("");

  useEffect(() => {
    if (effectiveWidth === "100%") {
      setInputVal("");
    } else {
      setInputVal(String(effectiveWidth));
    }
  }, [effectiveWidth]);

  useEffect(() => {
    setHeightInputVal(customHeight !== null ? String(customHeight) : "");
  }, [customHeight]);

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(inputVal, 10);
    if (!isNaN(num) && num > 0) {
      setCustomWidth(num);
    }
  };

  const handleInputBlur = () => {
    const num = parseInt(inputVal, 10);
    if (!isNaN(num) && num > 0) {
      setCustomWidth(num);
    } else if (effectiveWidth !== "100%") {
      setInputVal(String(effectiveWidth));
    }
  };

  const applyHeightInput = () => {
    const trimmed = heightInputVal.trim();
    if (!trimmed) {
      setCustomHeight(null);
      return;
    }
    const num = parseInt(trimmed, 10);
    if (!isNaN(num) && num > 0) {
      setCustomHeight(num);
    } else {
      setHeightInputVal(customHeight !== null ? String(customHeight) : "");
    }
  };

  const handleHeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyHeightInput();
  };

  const canRotate = Boolean(activeBreakpoint.rotatedWidth);

  const activeDeviceId =
    typeof effectiveWidth === "number" && resolvedViewportHeight !== null
      ? (DEVICE_PRESETS.find(
          (d) =>
            d.width === effectiveWidth && d.height === resolvedViewportHeight,
        )?.id ?? "")
      : "";

  const handleDeviceSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const device = DEVICE_PRESETS.find((d) => d.id === e.target.value);
    if (!device) return;
    setCustomWidth(device.width);
    setCustomHeight(device.height);
  };

  return (
    <div className="flex items-center gap-1 bg-zinc-950/70 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
      {/* Кнопки с отрезками брейкпоинтов */}
      <div className="flex items-center gap-0.5">
        {breakpoints.map((b) => {
          const isActive = activeId === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => selectBreakpoint(b.id)}
              title={`${b.name}: ${b.segment} | @media ${b.mediaQuery}`}
              className={`px-1.5 py-0.5 rounded transition cursor-pointer flex items-center gap-1 select-none text-[10px] font-mono font-bold whitespace-nowrap ${
                isActive
                  ? "bg-indigo-600 text-white border border-indigo-400 shadow-sm"
                  : "text-zinc-300 hover:text-white hover:bg-zinc-800 border border-transparent"
              }`}
            >
              {b.id !== "full" && (
                <span
                  className={`text-[9px] font-normal ${
                    isActive ? "text-indigo-200" : "text-zinc-500"
                  }`}
                >
                  {b.name}
                </span>
              )}
              <span>{b.segment}</span>
            </button>
          );
        })}
      </div>

      {/* Разделитель */}
      <span className="w-px h-3.5 bg-zinc-800 mx-0.5" />

      {/* Выбор популярного устройства */}
      <select
        value={activeDeviceId}
        onChange={handleDeviceSelect}
        title="Popular device presets"
        aria-label="Popular device presets"
        className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer focus:outline-none focus:border-indigo-500 ${
          activeDeviceId
            ? "bg-indigo-600 text-white border-indigo-400 font-bold"
            : "bg-zinc-900 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
        }`}
      >
        <option value="" disabled className="bg-zinc-900 text-zinc-400">
          📱 Devices
        </option>
        {DEVICE_PRESETS.map((d) => (
          <option key={d.id} value={d.id} className="bg-zinc-900 text-zinc-100">
            {d.name}
          </option>
        ))}
      </select>

      {/* Разделитель */}
      <span className="w-px h-3.5 bg-zinc-800 mx-0.5" />

      {/* Поле произвольного ввода ширины и высоты */}
      <form onSubmit={handleInputSubmit} className="flex items-center gap-1">
        <input
          type="text"
          value={effectiveWidth === "100%" ? "100%" : inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onBlur={handleInputBlur}
          title="Custom width in px (press Enter)"
          className="w-12 px-1 py-0.5 text-center text-[10px] font-mono font-bold bg-zinc-900 border border-zinc-700 rounded text-zinc-100 focus:outline-none focus:border-indigo-500"
        />
      </form>
      <span className="text-[10px] text-zinc-500 select-none">×</span>
      <form onSubmit={handleHeightSubmit} className="flex items-center gap-1">
        <input
          type="text"
          value={heightInputVal}
          placeholder="auto"
          onChange={(e) => setHeightInputVal(e.target.value)}
          onBlur={applyHeightInput}
          title="Custom height in px (empty = auto)"
          className="w-12 px-1 py-0.5 text-center text-[10px] font-mono font-bold bg-zinc-900 border border-zinc-700 rounded text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
        />
        <span className="text-[10px] text-zinc-400 select-none">px</span>
      </form>
      {customHeight !== null && (
        <button
          type="button"
          onClick={() => setCustomHeight(null)}
          title="Reset height to auto"
          className="px-1 py-0.5 rounded text-[9px] font-mono bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 cursor-pointer"
        >
          auto
        </button>
      )}

      {/* Поворот ориентации */}
      {canRotate && (
        <button
          type="button"
          onClick={toggleRotate}
          title={`Rotate Orientation (${isRotated ? "Landscape" : "Portrait"})`}
          className={`px-1.5 py-0.5 rounded transition cursor-pointer flex items-center gap-1 border ${
            isRotated
              ? "bg-amber-950/80 border-amber-600/70 text-amber-300 font-bold"
              : "bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-400"
          }`}
        >
          <span className="text-xs">🔄</span>
        </button>
      )}
    </div>
  );
}
