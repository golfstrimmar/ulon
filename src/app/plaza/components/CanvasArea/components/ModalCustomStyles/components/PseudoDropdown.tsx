"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { PSEUDO_LIBRARY } from "../constants/pseudoLibrary";
import type { DropdownCoords } from "../hooks/usePortalDropdown";

interface PseudoDropdownProps {
  isOpen: boolean;
  coords: DropdownCoords | null;
  contentRef: React.RefObject<HTMLDivElement | null>;
  isModalOpen: boolean;
  activeScope: string;
  presentPseudos: string[];
  onSelectScope: (scope: string) => void;
}

export function PseudoDropdown({
  isOpen,
  coords,
  contentRef,
  isModalOpen,
  activeScope,
  presentPseudos,
  onSelectScope,
}: PseudoDropdownProps) {
  const [customSelectorInput, setCustomSelectorInput] = useState("");

  if (!isOpen || !coords || typeof document === "undefined") return null;

  const handleAddCustomPseudo = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = customSelectorInput.trim();
    if (!raw) return;

    const formatted = raw.startsWith("&") ? raw : `&:${raw.replace(/^:+/, "")}`;
    onSelectScope(formatted);
    setCustomSelectorInput("");
  };

  return createPortal(
    <div
      ref={contentRef}
      style={{
        left: coords.left,
        bottom: coords.bottom,
        maxHeight: coords.maxHeight,
      }}
      className="fixed z-[99999] w-64 bg-zinc-900/95 border border-zinc-700 rounded-lg shadow-2xl p-2 flex flex-col gap-1.5 backdrop-blur-md select-none animate-in fade-in zoom-in-95 duration-100"
    >
      <div className="flex flex-col gap-0.5 overflow-y-auto custom-scrollbar pr-0.5">
        {PSEUDO_LIBRARY.map((item) => {
          const isPresent = presentPseudos.includes(item.selector);
          const isCurrentActive = isModalOpen && activeScope === item.selector;
          return (
            <button
              key={item.selector}
              type="button"
              onClick={() => onSelectScope(item.selector)}
              className={`px-2 py-1 rounded text-left text-[10px] font-mono transition cursor-pointer flex items-center justify-between ${
                isCurrentActive
                  ? "bg-amber-600 text-white font-bold"
                  : "text-zinc-300 hover:text-white hover:bg-amber-600/80"
              }`}
            >
              <span className="font-bold text-amber-300">{item.selector}</span>
              <span className="text-[9px] text-zinc-400 truncate max-w-[120px]">
                {item.label.replace(item.selector, "")}
              </span>
              {isPresent && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 ml-1" />
              )}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleAddCustomPseudo}
        className="pt-1.5 border-t border-zinc-800 flex items-center gap-1 shrink-0"
      >
        <input
          type="text"
          value={customSelectorInput}
          onChange={(e) => setCustomSelectorInput(e.target.value)}
          placeholder="&:nth-child(3)..."
          className="flex-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-200 text-[10px] font-mono focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          disabled={!customSelectorInput.trim()}
          className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white text-[10px] font-mono font-bold transition cursor-pointer"
        >
          OK
        </button>
      </form>
    </div>,
    document.body,
  );
}
