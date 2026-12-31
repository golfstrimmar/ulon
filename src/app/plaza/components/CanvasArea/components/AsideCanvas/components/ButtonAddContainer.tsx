// @file: src/app/plaza/components/ButtonAddContainer.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { getGlobalScss, saveGlobalScss } from "@/store/htmlStorage";
import {
  extractClassSnippet,
  updateClassInGlobalScss,
} from "@/lib/scssCompiler";

const WIDTH_PRESETS = [1140, 1200, 1300, 1440, 1600, 1790];

function parseContainerFromScss(scss: string) {
  const snippet = extractClassSnippet(scss, "container");
  if (!snippet) {
    return { maxWidth: 1790, vwOffset: 40, sidePadding: 10 };
  }

  let maxWidth = 1790;
  let vwOffset = 40;
  let sidePadding = 10;

  const maxWMatch = /max-width:\s*(\d+)px/i.exec(snippet);
  if (maxWMatch) {
    const parsed = parseInt(maxWMatch[1], 10);
    if (!isNaN(parsed)) {
      maxWidth = Math.max(320, Math.min(2560, parsed));
    }
  }

  const vwMatch = /calc\(\s*100vw\s*-\s*(\d+)px\s*\)/i.exec(snippet);
  if (vwMatch) {
    const parsed = parseInt(vwMatch[1], 10);
    if (!isNaN(parsed)) {
      vwOffset = Math.max(0, Math.min(200, parsed));
    }
  }

  const padMatch = /padding-(?:left|right):\s*(\d+)px/i.exec(snippet);
  if (padMatch) {
    const parsed = parseInt(padMatch[1], 10);
    if (!isNaN(parsed)) {
      sidePadding = Math.max(0, Math.min(100, parsed));
    }
  }

  return { maxWidth, vwOffset, sidePadding };
}

export default function ButtonAddContainer() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [savedMaxWidth, setSavedMaxWidth] = useState<number>(1790);
  const [maxWidth, setMaxWidth] = useState<number>(1790);
  const [vwOffset, setVwOffset] = useState<number>(40);
  const [sidePadding, setSidePadding] = useState<number>(10);
  const [isSaving, setIsSaving] = useState(false);

  const setLiveContainerDraft = useCanvasStore((s) => s.setLiveContainerDraft);

  useEffect(() => {
    setMounted(true);

    let active = true;
    const syncSavedFromScss = (scssRaw?: string) => {
      const target =
        typeof scssRaw === "string"
          ? Promise.resolve(scssRaw)
          : getGlobalScss().catch(() => "");
      target.then((scss) => {
        if (!active || !scss) return;
        const parsed = parseContainerFromScss(scss);
        setSavedMaxWidth(parsed.maxWidth);
      });
    };

    syncSavedFromScss();
    const handleStylesUpdated = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      syncSavedFromScss(typeof detail === "string" ? detail : undefined);
    };
    window.addEventListener("plaza-styles-updated", handleStylesUpdated);
    return () => {
      active = false;
      window.removeEventListener("plaza-styles-updated", handleStylesUpdated);
      useCanvasStore.getState().setLiveContainerDraft(null);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    getGlobalScss()
      .then((scss) => {
        if (!active) return;
        const parsed = scss
          ? parseContainerFromScss(scss)
          : { maxWidth: 1790, vwOffset: 40, sidePadding: 10 };
        setSavedMaxWidth(parsed.maxWidth);
        setMaxWidth(parsed.maxWidth);
        setVwOffset(parsed.vwOffset);
        setSidePadding(parsed.sidePadding);
        setLiveContainerDraft(parsed);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, setLiveContainerDraft]);

  const updateDraft = useCallback(
    (nextMaxWidth: number, nextVwOffset: number, nextSidePadding: number) => {
      setMaxWidth(nextMaxWidth);
      setVwOffset(nextVwOffset);
      setSidePadding(nextSidePadding);
      setLiveContainerDraft({
        maxWidth: nextMaxWidth,
        vwOffset: nextVwOffset,
        sidePadding: nextSidePadding,
      });
    },
    [setLiveContainerDraft],
  );

  const handleClose = useCallback(() => {
    if (isSaving) return;
    setLiveContainerDraft(null);
    setIsOpen(false);
  }, [isSaving, setLiveContainerDraft]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  const mediaBreakpoint = maxWidth + vwOffset;

  const fullSnippet = [
    ".container {",
    `  max-width: ${maxWidth}px;`,
    "  margin: 0 auto;",
    `  width: calc(100vw - ${vwOffset}px);`,
    "  box-sizing: border-box;",
    `  @media (max-width: ${mediaBreakpoint}px) {`,
    "    width: 100%;",
    `    padding-right: ${sidePadding}px;`,
    `    padding-left: ${sidePadding}px;`,
    "  }",
    "}",
  ].join("\n");

  const handleSaveContainer = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    try {
      const store = useCanvasStore.getState();
      const currentScss = (await getGlobalScss().catch(() => "")) || "";
      const nextScss = updateClassInGlobalScss(
        currentScss,
        "container",
        fullSnippet,
      );

      if (nextScss !== currentScss) {
        await saveGlobalScss(nextScss);
        window.dispatchEvent(
          new CustomEvent("plaza-styles-updated", { detail: nextScss }),
        );
      }

      setSavedMaxWidth(maxWidth);
      setLiveContainerDraft(null);
      store.showHud(`Container (${maxWidth}px) updated!`, "success");
      setIsOpen(false);
    } catch (err) {
      console.error("[ButtonAddContainer] Failed to update container:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="admin-btn !justify-between"
        title="Configure .container dimensions in global SCSS"
      >
        <span className="flex items-center gap-1.5 font-mono">
          <span>📦</span>
          <span>Container</span>
        </span>
        <span className="text-[10px] font-mono text-zinc-500">
          {savedMaxWidth}px
        </span>
      </button>

      {isOpen &&
        mounted &&
        createPortal(
          <div
            onClick={handleClose}
            className="fixed inset-0 z-[120] flex items-end justify-center bg-black/15 p-4 pb-6 select-none"
          >
            <form
              onSubmit={handleSaveContainer}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-zinc-900/90 backdrop-blur-md border border-zinc-700/80 rounded-2xl p-4 shadow-2xl flex flex-col gap-3.5 text-zinc-100"
            >
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold font-mono text-white">
                    .container — width
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
                    live
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="text-zinc-400 hover:text-white text-xs px-1.5 py-0.5 rounded hover:bg-zinc-800 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Ползунок ширины + точный ввод */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400">max-width:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={320}
                      max={2560}
                      step={10}
                      value={maxWidth}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v)) {
                          updateDraft(
                            Math.max(320, Math.min(2560, v)),
                            vwOffset,
                            sidePadding,
                          );
                        }
                      }}
                      className="w-20 bg-zinc-950/90 border border-zinc-700 focus:border-blue-500 rounded-lg px-2 py-1 text-right text-xs font-mono text-blue-400 font-bold outline-none"
                    />
                    <span className="text-zinc-500">px</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={320}
                  max={2560}
                  step={10}
                  value={maxWidth}
                  onChange={(e) =>
                    updateDraft(
                      parseInt(e.target.value, 10),
                      vwOffset,
                      sidePadding,
                    )
                  }
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />

                {/* Пресеты */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {WIDTH_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateDraft(preset, vwOffset, sidePadding)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer ${
                        maxWidth === preset
                          ? "bg-blue-600 border-blue-400 text-white font-bold"
                          : "bg-zinc-800/90 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Отступ calc(100vw - Xpx) */}
              <div className="flex flex-col gap-1.5 pt-1 border-t border-zinc-800/80">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400">calc(100vw - X):</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={200}
                      step={4}
                      value={vwOffset}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v)) {
                          updateDraft(
                            maxWidth,
                            Math.max(0, Math.min(200, v)),
                            sidePadding,
                          );
                        }
                      }}
                      className="w-16 bg-zinc-950/90 border border-zinc-700 focus:border-blue-500 rounded-lg px-2 py-0.5 text-right text-xs font-mono text-zinc-200 outline-none"
                    />
                    <span className="text-zinc-500">px</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={4}
                  value={vwOffset}
                  onChange={(e) =>
                    updateDraft(
                      maxWidth,
                      parseInt(e.target.value, 10),
                      sidePadding,
                    )
                  }
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              {/* Боковые отступы при <= maxWidth + vwOffset */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400">
                    padding &lt;= {mediaBreakpoint}px:
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={2}
                      value={sidePadding}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v)) {
                          updateDraft(
                            maxWidth,
                            vwOffset,
                            Math.max(0, Math.min(100, v)),
                          );
                        }
                      }}
                      className="w-16 bg-zinc-950/90 border border-zinc-700 focus:border-blue-500 rounded-lg px-2 py-0.5 text-right text-xs font-mono text-zinc-200 outline-none"
                    />
                    <span className="text-zinc-500">px</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={sidePadding}
                  onChange={(e) =>
                    updateDraft(
                      maxWidth,
                      vwOffset,
                      parseInt(e.target.value, 10),
                    )
                  }
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              {/* Превью SCSS */}
              <pre className="bg-zinc-950/85 border border-zinc-800 rounded-xl p-2.5 font-mono text-[11px] text-emerald-400 leading-relaxed overflow-x-auto m-0">
                {fullSnippet}
              </pre>

              <div className="flex items-center justify-end gap-2 pt-1 border-t border-zinc-800/80">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleClose}
                  className="px-3 py-1.5 rounded-lg text-xs border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Apply"}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}
