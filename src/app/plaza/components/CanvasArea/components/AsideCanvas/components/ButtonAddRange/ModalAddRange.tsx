"use client";

import React from "react";
import { createPortal } from "react-dom";
import { XMarkIcon, AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { useRangeBuilder } from "./useRangeBuilder";
import {
  extractHexColor,
  formatRangeDisplayValue,
  sanitizeRangeClassName,
} from "./rangeModel";

interface ModalAddRangeProps {
  isOpen: boolean;
  onClose: () => void;
}

const UNIT_PRESETS = ["$", "€", "£", "m²", "%", "pcs", "kg"];

interface ColorFieldProps {
  label: string;
  value: string;
  fallbackHex: string;
  onChange: (next: string) => void;
}

function ColorField({ label, value, fallbackHex, onChange }: ColorFieldProps) {
  const pickerHex = extractHexColor(value) ?? fallbackHex;

  return (
    <label className="space-y-1">
      <span className="text-[10px] text-zinc-400 uppercase">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={pickerHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-7 h-7 p-0.5 rounded bg-zinc-900 border border-zinc-700 cursor-pointer shrink-0"
          title="Pick color"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none text-[11px]"
        />
      </div>
    </label>
  );
}

export function ModalAddRange({ isOpen, onClose }: ModalAddRangeProps) {
  const {
    mounted,
    rangeClass,
    setRangeClass,
    inputName,
    setInputName,
    min,
    setMin,
    max,
    setMax,
    safeMax,
    step,
    setStep,
    setValue,
    safeValue,
    unit,
    setUnit,
    unitPosition,
    setUnitPosition,
    unitSpace,
    setUnitSpace,
    formatThousands,
    setFormatThousands,
    accentColor,
    setAccentColor,
    trackColor,
    setTrackColor,
    textColor,
    setTextColor,
    trackHeight,
    setTrackHeight,
    trackRadius,
    setTrackRadius,
    thumbShape,
    setThumbShape,
    thumbSize,
    setThumbSize,
    thumbRingWidth,
    setThumbRingWidth,
    thumbInnerBg,
    setThumbInnerBg,
    valueFontSize,
    setValueFontSize,
    valueMarginBottom,
    setValueMarginBottom,
    handleSubmit,
  } = useRangeBuilder(isOpen, onClose);

  if (!isOpen || !mounted) return null;

  const previewAccent = extractHexColor(accentColor) ?? "#10b981";
  const previewTrack = extractHexColor(trackColor) ?? "#e5e7eb";
  const previewText = extractHexColor(textColor) ?? "#0f172a";
  const previewThumbBg = extractHexColor(thumbInnerBg) ?? "#ffffff";
  const pct =
    safeMax === min ? 0 : ((safeValue - min) / (safeMax - min)) * 100;
  const previewDisplay = formatRangeDisplayValue(
    safeValue,
    unit,
    unitPosition,
    unitSpace,
    formatThousands,
  );
  const sanitizedCls = sanitizeRangeClassName(rangeClass);
  const safeThumbSize = Math.max(6, thumbSize);
  const safeRingWidth = Math.max(
    1,
    Math.min(Math.floor(safeThumbSize / 2), thumbRingWidth || 3),
  );
  const previewThumbAppearance =
    thumbShape === "ring"
      ? `background-color: ${previewThumbBg}; border: ${safeRingWidth}px solid ${previewAccent}; box-sizing: border-box;`
      : `background-color: ${previewAccent}; border: none;`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 select-none"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden font-mono text-xs text-zinc-200"
      >
        {/* Header */}
        <div className="px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AdjustmentsHorizontalIcon className="size-4 text-emerald-400" />
            <span className="font-bold text-sm text-white">Range Builder</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 cursor-pointer"
          >
            <XMarkIcon className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 max-h-[78vh] overflow-y-auto custom-scrollbar">
          {/* Live Preview */}
          <div className="p-3.5 rounded-lg bg-white border border-zinc-800">
            <style>{`
              .ulon-range-preview-input::-webkit-slider-thumb {
                -webkit-appearance: none;
                appearance: none;
                height: ${safeThumbSize}px;
                width: ${safeThumbSize}px;
                border-radius: 50%;
                ${previewThumbAppearance}
                cursor: ew-resize;
              }
              .ulon-range-preview-input::-moz-range-thumb {
                height: ${safeThumbSize}px;
                width: ${safeThumbSize}px;
                border-radius: 50%;
                ${previewThumbAppearance}
                cursor: ew-resize;
              }
            `}</style>
            <div
              style={{
                textAlign: "center",
                fontSize: `${Math.max(8, valueFontSize)}px`,
                fontWeight: 600,
                color: previewText,
                marginBottom: `${Math.max(0, valueMarginBottom)}px`,
                fontFamily: "system-ui, sans-serif",
              }}
            >
              {previewDisplay}
            </div>
            <input
              type="range"
              min={min}
              max={safeMax}
              step={step > 0 ? step : 1}
              value={safeValue}
              onChange={(e) => setValue(Number(e.target.value))}
              className="ulon-range-preview-input"
              style={{
                WebkitAppearance: "none",
                appearance: "none",
                height: `${Math.max(1, trackHeight)}px`,
                padding: 0,
                display: "block",
                width: "100%",
                borderRadius: `${Math.max(0, trackRadius)}px`,
                border: "none",
                outline: "none",
                cursor: "pointer",
                margin: "12px 0",
                background: `linear-gradient(to right, ${previewAccent} ${pct}%, ${previewTrack} ${pct}%)`,
              }}
            />
          </div>

          {/* Class & Name */}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">
                Range Class
              </span>
              <input
                type="text"
                value={rangeClass}
                onChange={(e) => setRangeClass(e.target.value)}
                placeholder="js-range-wrap"
                className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none text-emerald-300"
              />
              <span className="block text-[10px] text-zinc-500 truncate">
                JS: .{sanitizedCls}
              </span>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">
                Input Name
              </span>
              <input
                type="text"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                placeholder="myRange"
                className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
              />
            </label>
          </div>

          {/* Min / Max / Step / Value */}
          <div className="grid grid-cols-4 gap-2.5">
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">Min</span>
              <input
                type="number"
                step="any"
                value={min}
                onChange={(e) => setMin(Number(e.target.value) || 0)}
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">Max</span>
              <input
                type="number"
                step="any"
                value={max}
                onChange={(e) => setMax(Number(e.target.value) || 0)}
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">Step</span>
              <input
                type="number"
                step="any"
                min={0.0001}
                value={step}
                onChange={(e) => setStep(Number(e.target.value) || 1)}
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">Value</span>
              <input
                type="number"
                step="any"
                min={min}
                max={safeMax}
                value={safeValue}
                onChange={(e) => setValue(Number(e.target.value) || 0)}
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
              />
            </label>
          </div>

          {/* Units */}
          <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-zinc-400 uppercase font-bold">
                Units
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {UNIT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setUnit(preset)}
                    className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                      unit === preset
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                        : "bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  Unit Text
                </span>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="$, m², %, pcs..."
                  className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
                />
              </label>

              <div className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  Position
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setUnitPosition("suffix")}
                    className={`py-1.5 rounded border text-[11px] cursor-pointer ${
                      unitPosition === "suffix"
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                        : "bg-zinc-900 border-zinc-700 text-zinc-400"
                    }`}
                  >
                    100 m²
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnitPosition("prefix")}
                    className={`py-1.5 rounded border text-[11px] cursor-pointer ${
                      unitPosition === "prefix"
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                        : "bg-zinc-900 border-zinc-700 text-zinc-400"
                    }`}
                  >
                    $100
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unitSpace}
                  onChange={(e) => setUnitSpace(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span className="text-zinc-300">Space before/after unit</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formatThousands}
                  onChange={(e) => setFormatThousands(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span className="text-zinc-300">Format 10 000</span>
              </label>
            </div>
          </div>

          {/* Colors */}
          <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800 space-y-2.5">
            <span className="block text-[10px] text-zinc-400 uppercase font-bold">
              Colors
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <ColorField
                label="Accent / Thumb"
                value={accentColor}
                fallbackHex="#10b981"
                onChange={setAccentColor}
              />
              <ColorField
                label="Track"
                value={trackColor}
                fallbackHex="#e5e7eb"
                onChange={setTrackColor}
              />
              <ColorField
                label="Value Text"
                value={textColor}
                fallbackHex="#0f172a"
                onChange={setTextColor}
              />
              {thumbShape === "ring" && (
                <ColorField
                  label="Ring Center"
                  value={thumbInnerBg}
                  fallbackHex="#ffffff"
                  onChange={setThumbInnerBg}
                />
              )}
            </div>
          </div>

          {/* Sizes & Thumb Shape */}
          <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-zinc-400 uppercase font-bold">
                Sizes & Thumb (px)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setThumbShape("solid")}
                  className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
                    thumbShape === "solid"
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                      : "bg-zinc-900 border-zinc-700 text-zinc-400"
                  }`}
                >
                  ● Solid
                </button>
                <button
                  type="button"
                  onClick={() => setThumbShape("ring")}
                  className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
                    thumbShape === "ring"
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                      : "bg-zinc-900 border-zinc-700 text-zinc-400"
                  }`}
                >
                  ○ Ring
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  Track H
                </span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={trackHeight}
                  onChange={(e) =>
                    setTrackHeight(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  Radius
                </span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={trackRadius}
                  onChange={(e) =>
                    setTrackRadius(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  {thumbShape === "ring" ? "Ring Size" : "Thumb"}
                </span>
                <input
                  type="number"
                  min={6}
                  max={64}
                  value={thumbSize}
                  onChange={(e) =>
                    setThumbSize(Math.max(6, Number(e.target.value) || 6))
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  Ring W
                </span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, Math.floor(safeThumbSize / 2))}
                  disabled={thumbShape !== "ring"}
                  value={thumbRingWidth}
                  onChange={(e) =>
                    setThumbRingWidth(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none disabled:opacity-40"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  Font
                </span>
                <input
                  type="number"
                  min={8}
                  max={64}
                  value={valueFontSize}
                  onChange={(e) =>
                    setValueFontSize(Math.max(8, Number(e.target.value) || 8))
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase">
                  Gap
                </span>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={valueMarginBottom}
                  onChange={(e) =>
                    setValueMarginBottom(
                      Math.max(0, Number(e.target.value) || 0),
                    )
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-emerald-500 outline-none"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-zinc-900 border-t border-zinc-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer shadow-lg shadow-emerald-950/50"
          >
            Add Range
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
