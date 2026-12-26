"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  DEFAULT_THEME_MAPPING,
  THEME_MAPPING_PRESETS,
} from "../models/themeMappingModel";
import { useThemeMappingController } from "../controllers/useThemeMappingController";

export default function ButtonThemeMapping() {
  const { mapping, isLoading, error, applyPresetFromUrl, reset } =
    useThemeMappingController();

  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    maxHeight: number;
  }>({
    top: 0,
    left: 0,
    maxHeight: 420,
  });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateCoords = useCallback(() => {
    if (!buttonRef.current || typeof window === "undefined") return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 272;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - menuWidth - 8),
    );
    const top = Math.max(8, rect.bottom + 6);
    const maxHeight = Math.max(220, window.innerHeight - top - 12);
    setCoords({ top, left, maxHeight });
  }, []);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
    } else {
      updateCoords();
      setIsOpen(true);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", updateCoords);
    window.addEventListener("scroll", updateCoords, true);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", updateCoords);
      window.removeEventListener("scroll", updateCoords, true);
    };
  }, [isOpen, updateCoords]);

  const handleSelectPreset = async (url: string) => {
    await applyPresetFromUrl(url);
    // setIsOpen(false);
  };

  const handleReset = async () => {
    await reset();
    setIsOpen(false);
  };

  const activePreset = THEME_MAPPING_PRESETS.find((p) => p.id === mapping.id);
  const isCustomActive = mapping.id !== DEFAULT_THEME_MAPPING.id;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        title="Switch active site ThemeMapping (--site-* tokens)"
        className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono transition-all cursor-pointer border ${
          isCustomActive
            ? "bg-teal-950/60 text-teal-200 border-teal-500/60 hover:bg-teal-900/60"
            : "bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 border-zinc-700/60"
        }`}
      >
        <span>🎨</span>
        <span className="max-w-[140px] truncate">
          {isLoading
            ? "Loading..."
            : activePreset
              ? activePreset.name
              : mapping.name}
        </span>
        {activePreset && (
          <span className="inline-flex items-center gap-0.5">
            <span
              className="size-2 rounded-full border border-white/25"
              style={{ background: activePreset.swatch.bg }}
            />
            <span
              className="size-2 rounded-full border border-white/25"
              style={{ background: activePreset.swatch.primary }}
            />
          </span>
        )}
        <span className="text-[9px] text-zinc-400">▾</span>
      </button>

      {isOpen &&
        mounted &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              top: coords.top,
              left: coords.left,
              maxHeight: coords.maxHeight,
            }}
            className="fixed z-[99999] w-[272px] bg-zinc-900/95 border border-zinc-700 rounded-xl shadow-2xl p-2 flex flex-col gap-1.5 backdrop-blur-md select-none font-mono"
          >
            <div className="px-1.5 py-1 border-b border-zinc-800 flex items-center justify-between shrink-0">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                ThemeMapping (--site-*)
              </span>
              <span className="text-[10px] text-zinc-500">
                {THEME_MAPPING_PRESETS.length} styles
              </span>
            </div>

            {error && (
              <div className="px-2 py-1 rounded bg-red-950/60 border border-red-700/60 text-[10px] text-red-300 shrink-0">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-1 overflow-y-auto custom-scrollbar pr-0.5">
              {THEME_MAPPING_PRESETS.map((preset) => {
                const isSelected = mapping.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void handleSelectPreset(preset.url)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition cursor-pointer disabled:opacity-50 flex flex-col gap-1 shrink-0 ${
                      isSelected
                        ? "bg-teal-950/70 border-teal-400 text-white shadow"
                        : "bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:bg-zinc-800/80 hover:border-zinc-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">
                        {preset.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className="size-2.5 rounded-full border border-white/25"
                          style={{ background: preset.swatch.bg }}
                        />
                        <span
                          className="size-2.5 rounded-full border border-white/25"
                          style={{ background: preset.swatch.primary }}
                        />
                        <span
                          className="size-2.5 rounded-full border border-white/25"
                          style={{ background: preset.swatch.accent }}
                        />
                        {isSelected && (
                          <span className="text-teal-300 text-xs font-bold ml-0.5">
                            ✓
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-sans truncate">
                      {preset.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-1 border-t border-zinc-800 flex items-center justify-between gap-1 shrink-0">
              <button
                type="button"
                disabled={isLoading || !isCustomActive}
                onClick={() => void handleReset()}
                className="w-full px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed border border-zinc-700 text-[10px] text-zinc-300 hover:text-white transition cursor-pointer"
              >
                ↺ Reset to Base Design System
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
