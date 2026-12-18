"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import {
  BREAKPOINT_LIBRARY,
  BREAKPOINT_CATEGORY_LABELS,
  PREVIEW_BREAKPOINT_OFFSET_PX,
  buildPreviewMaxWidthMediaQuery,
  normalizeMediaQuery,
  formatMediaQueryInput,
} from "../constants/breakpointLibrary";
import type { DropdownCoords } from "../hooks/usePortalDropdown";

interface MediaDropdownProps {
  isOpen: boolean;
  coords: DropdownCoords | null;
  contentRef: React.RefObject<HTMLDivElement | null>;
  isModalOpen: boolean;
  activeScope: string;
  presentMediaQueries: string[];
  workingPreviewWidth: number | null;
  onSelectScope: (scope: string) => void;
}

const CATEGORIES = [
  "corridors",
  "max_width",
  "min_width",
  "orientation",
] as const;

export function MediaDropdown({
  isOpen,
  coords,
  contentRef,
  isModalOpen,
  activeScope,
  presentMediaQueries,
  workingPreviewWidth,
  onSelectScope,
}: MediaDropdownProps) {
  const [customBpInput, setCustomBpInput] = useState("");

  if (!isOpen || !coords || typeof document === "undefined") return null;

  const previewBreakpoint =
    workingPreviewWidth !== null && workingPreviewWidth > 0
      ? buildPreviewMaxWidthMediaQuery(workingPreviewWidth)
      : null;
  const isPreviewBpPresent = previewBreakpoint
    ? presentMediaQueries.some(
        (q) =>
          normalizeMediaQuery(q) ===
          normalizeMediaQuery(previewBreakpoint.selector),
      )
    : false;
  const isPreviewBpActive = Boolean(
    previewBreakpoint &&
      isModalOpen &&
      normalizeMediaQuery(activeScope) ===
        normalizeMediaQuery(previewBreakpoint.selector),
  );

  const handleAddCustomBreakpoint = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = customBpInput.trim();
    if (!raw) return;

    const formatted = formatMediaQueryInput(raw);
    if (formatted) {
      onSelectScope(formatted);
      setCustomBpInput("");
    }
  };

  return createPortal(
    <div
      ref={contentRef}
      style={{
        left: coords.left,
        bottom: coords.bottom,
        maxHeight: coords.maxHeight,
      }}
      className="fixed z-[99999] w-72 bg-zinc-900/95 border border-zinc-700 rounded-lg shadow-2xl p-2 flex flex-col gap-1.5 backdrop-blur-md select-none animate-in fade-in zoom-in-95 duration-100"
    >
      <span className="text-[10px] font-mono text-zinc-400 font-bold px-1">
        Select a media query (breakpoint):
      </span>

      {previewBreakpoint && (
        <button
          type="button"
          onClick={() => onSelectScope(previewBreakpoint.selector)}
          title={`Create ${previewBreakpoint.selector} from current preview width (${workingPreviewWidth}px + ${PREVIEW_BREAKPOINT_OFFSET_PX}px)`}
          className={`px-2 py-1.5 rounded border text-left text-[10px] font-mono transition cursor-pointer flex items-center justify-between gap-1.5 shrink-0 ${
            isPreviewBpActive
              ? "bg-sky-600 border-sky-400 text-white font-bold shadow"
              : "bg-sky-950/60 border-sky-500/60 text-sky-200 hover:bg-sky-600/80 hover:border-sky-400 hover:text-white"
          }`}
        >
          <span className="flex items-center gap-1 font-bold truncate">
            <span>⚡</span>
            <span>max-width: {previewBreakpoint.maxWidth}px</span>
          </span>
          <span className="flex items-center gap-1 shrink-0 text-[9px] text-sky-300/90">
            <span>
              {workingPreviewWidth}px + {PREVIEW_BREAKPOINT_OFFSET_PX}px
            </span>
            {isPreviewBpPresent && (
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
            )}
          </span>
        </button>
      )}

      <div className="flex flex-col gap-2 overflow-y-auto custom-scrollbar pr-1 ">
        {CATEGORIES.map((cat) => {
          const items = BREAKPOINT_LIBRARY.filter((it) => it.category === cat);
          if (items.length === 0) return null;

          return (
            <div key={cat} className="flex flex-col gap-0.5">
              <span className="text-[9px] font-mono uppercase tracking-wider text-sky-400/80 font-bold px-1 pt-1 border-t border-zinc-800/80 first:border-0 first:pt-0">
                {BREAKPOINT_CATEGORY_LABELS[cat]}
              </span>

              {items.map((item) => {
                const isPresent = presentMediaQueries.some(
                  (q) =>
                    normalizeMediaQuery(q) ===
                    normalizeMediaQuery(item.selector),
                );
                const isCurrentActive =
                  isModalOpen &&
                  normalizeMediaQuery(activeScope) ===
                    normalizeMediaQuery(item.selector);

                return (
                  <button
                    key={item.selector}
                    type="button"
                    onClick={() => onSelectScope(item.selector)}
                    className={`px-2 py-1 rounded text-left text-[10px] font-mono transition cursor-pointer flex items-center justify-between ${
                      isCurrentActive
                        ? "bg-sky-600 text-white font-bold"
                        : "text-zinc-300 hover:text-white hover:bg-sky-600/80"
                    }`}
                    title={`${item.selector} — ${item.description}`}
                  >
                    <span className="font-bold text-sky-300 flex items-center gap-1 truncate">
                      {item.icon && <span>{item.icon}</span>}
                      <span>{item.label}</span>
                      <span className="text-[9px] font-normal text-sky-400/80">
                        ({item.segment})
                      </span>
                    </span>
                    <span className="text-[9px] text-zinc-400 truncate max-w-[110px] ml-1">
                      {item.description}
                    </span>
                    {isPresent && (
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0 ml-1" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      <form
        onSubmit={handleAddCustomBreakpoint}
        className="pt-1.5 border-t border-zinc-800 flex items-center gap-1 shrink-0"
      >
        <input
          type="text"
          value={customBpInput}
          onChange={(e) => setCustomBpInput(e.target.value)}
          placeholder="max-width: 900px..."
          className="flex-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-200 text-[10px] font-mono focus:outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          disabled={!customBpInput.trim()}
          className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white text-[10px] font-mono font-bold transition cursor-pointer"
        >
          OK
        </button>
      </form>
    </div>,
    document.body,
  );
}
