// @file: src/app/plaza/components/ButtonAddContainer.tsx
"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { getGlobalScss, saveGlobalScss } from "@/store/htmlStorage";
import {
  extractClassSnippet,
  updateClassInGlobalScss,
} from "@/lib/scssCompiler";

const WIDTH_PRESETS = [1140, 1200, 1300, 1440, 1600, 1790];

export default function ButtonAddContainer() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [maxWidth, setMaxWidth] = useState<number>(1790);
  const [vwOffset, setVwOffset] = useState<number>(40);
  const [sidePadding, setSidePadding] = useState<number>(10);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    getGlobalScss()
      .then((scss) => {
        if (!active || !scss) return;
        const snippet = extractClassSnippet(scss, "container");
        if (!snippet) return;

        const maxWMatch = /max-width:\s*(\d+)px/i.exec(snippet);
        if (maxWMatch) {
          const parsed = parseInt(maxWMatch[1], 10);
          if (!isNaN(parsed)) {
            setMaxWidth(Math.max(320, Math.min(2560, parsed)));
          }
        }

        const vwMatch = /calc\(\s*100vw\s*-\s*(\d+)px\s*\)/i.exec(snippet);
        if (vwMatch) {
          const parsed = parseInt(vwMatch[1], 10);
          if (!isNaN(parsed)) {
            setVwOffset(Math.max(0, Math.min(200, parsed)));
          }
        }

        const padMatch = /padding-(?:left|right):\s*(\d+)px/i.exec(snippet);
        if (padMatch) {
          const parsed = parseInt(padMatch[1], 10);
          if (!isNaN(parsed)) {
            setSidePadding(Math.max(0, Math.min(100, parsed)));
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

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
          {maxWidth}px
        </span>
      </button>

      {isOpen &&
        mounted &&
        createPortal(
          <div
            onClick={() => !isSaving && setIsOpen(false)}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 select-none"
          >
            <form
              onSubmit={handleSaveContainer}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-zinc-900 border border-zinc-700 rounded-2xl p-4 shadow-2xl flex flex-col gap-3.5 text-zinc-100"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <span className="text-sm font-bold font-mono text-white">
                  .container — width
                </span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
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
                          setMaxWidth(Math.max(320, Math.min(2560, v)));
                        }
                      }}
                      className="w-20 bg-zinc-950 border border-zinc-700 focus:border-blue-500 rounded-lg px-2 py-1 text-right text-xs font-mono text-blue-400 font-bold outline-none"
                    />
                    <span className="text-zinc-500">px</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={480}
                  max={1920}
                  step={10}
                  value={Math.min(1920, Math.max(480, maxWidth))}
                  onChange={(e) => setMaxWidth(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />

                {/* Пресеты */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {WIDTH_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMaxWidth(preset)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer ${
                        maxWidth === preset
                          ? "bg-blue-600 border-blue-400 text-white font-bold"
                          : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Отступ calc(100vw - Xpx) */}
              <div className="flex items-center justify-between text-xs font-mono pt-1 border-t border-zinc-800/80">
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
                        setVwOffset(Math.max(0, Math.min(200, v)));
                      }
                    }}
                    className="w-16 bg-zinc-950 border border-zinc-700 focus:border-blue-500 rounded-lg px-2 py-0.5 text-right text-xs font-mono text-zinc-200 outline-none"
                  />
                  <span className="text-zinc-500">px</span>
                </div>
              </div>

              {/* Боковые отступы при <= maxWidth + vwOffset */}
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
                        setSidePadding(Math.max(0, Math.min(100, v)));
                      }
                    }}
                    className="w-16 bg-zinc-950 border border-zinc-700 focus:border-blue-500 rounded-lg px-2 py-0.5 text-right text-xs font-mono text-zinc-200 outline-none"
                  />
                  <span className="text-zinc-500">px</span>
                </div>
              </div>

              {/* Превью SCSS */}
              <pre className="bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 font-mono text-[11px] text-emerald-400 leading-relaxed overflow-x-auto m-0">
                {fullSnippet}
              </pre>

              <div className="flex items-center justify-end gap-2 pt-1 border-t border-zinc-800">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsOpen(false)}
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
