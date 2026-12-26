"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { findNodeInTree } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  compressImageFileToDataUrl,
  DEFAULT_NODE_BACKGROUND,
  readNodeBackgroundConfig,
  removeNodeBackgroundLayer,
  upsertNodeBackgroundLayer,
  type NodeBackgroundConfig,
} from "@/app/plaza/components/CanvasArea/models/motionTreeHelpers";
import type { ParallaxMode } from "@/actions/ai/motionPresets";

const NON_HOST_TAGS = new Set([
  "img",
  "svg",
  "path",
  "input",
  "textarea",
  "select",
  "br",
  "hr",
  "script",
  "style",
]);

const DEMO_BG_CHOICES = [
  { label: "Poster 1", src: "/demo/poster-1.webp" },
  { label: "Poster 2", src: "/demo/poster-2.webp" },
  { label: "Poster 3", src: "/demo/poster-3.webp" },
  { label: "Poster 4", src: "/demo/poster-4.webp" },
  { label: "UI Shot", src: "/demo/demo.webp" },
] as const;

export function BackgroundMediaControl() {
  const clickedKey = useCanvasStore((s) => s.clickedKey);
  const currentJson = useCanvasStore((s) => s.currentJson);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedNode = useMemo(() => {
    if (!clickedKey) return null;
    return findNodeInTree(currentJson, clickedKey);
  }, [clickedKey, currentJson]);

  const savedBg = useMemo(
    () => readNodeBackgroundConfig(selectedNode),
    [selectedNode],
  );

  const [isExpanded, setIsExpanded] = useState(false);
  const [draft, setDraft] = useState<NodeBackgroundConfig>(
    savedBg ?? { ...DEFAULT_NODE_BACKGROUND },
  );
  const [urlInput, setUrlInput] = useState<string>(savedBg?.imageSrc || "");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (savedBg) {
      setDraft(savedBg);
      setUrlInput(savedBg.imageSrc);
    } else {
      setDraft({ ...DEFAULT_NODE_BACKGROUND });
      setUrlInput("");
    }
  }, [savedBg, clickedKey]);

  if (!clickedKey || !selectedNode) return null;
  const tag = (selectedNode.tag || "div").toLowerCase();
  if (NON_HOST_TAGS.has(tag)) return null;

  const hasBg = Boolean(savedBg?.imageSrc);
  const isWindowMode = draft.parallaxMode === "window";
  const isParallaxOff = !isWindowMode && Math.abs(draft.parallaxSpeed) <= 0.001;

  const commitBg = async (next: NodeBackgroundConfig) => {
    if (!next.imageSrc.trim()) return;
    setDraft(next);
    setUrlInput(next.imageSrc);
    await upsertNodeBackgroundLayer(clickedKey, next);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1920, 0.84);
      setIsExpanded(true);
      await commitBg({ ...draft, imageSrc: dataUrl });
    } catch (err) {
      console.error("[BackgroundMediaControl] Upload failed:", err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleApplyUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    await commitBg({ ...draft, imageSrc: trimmed });
  };

  const handleRemoveBg = async () => {
    await removeNodeBackgroundLayer(clickedKey);
    setDraft({ ...DEFAULT_NODE_BACKGROUND });
    setUrlInput("");
  };

  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner select-none shrink-0">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      {/* Header */}
      <div
        onClick={() => setIsExpanded((v) => !v)}
        className="flex items-center justify-between gap-1.5 cursor-pointer"
      >
        <span className="flex items-center gap-1.5 text-[12px] font-mono text-indigo-300 font-semibold tracking-wider hover:text-indigo-200">
          <span>Bg Image</span>
          <span className="text-[10px] text-zinc-500">
            {isExpanded ? "▾" : "▸"}
          </span>
          {hasBg && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-[9px]">
              .is active
            </span>
          )}
        </span>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1"
        >
          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-indigo-600 border border-zinc-700 text-[10px] font-mono text-zinc-200 hover:text-white transition cursor-pointer disabled:opacity-50"
          >
            {isBusy ? "..." : "+ Upload"}
          </button>

          {hasBg && (
            <button
              type="button"
              onClick={() => void handleRemoveBg()}
              title="Remove background image layer"
              className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="flex flex-col gap-2 pt-1.5 border-t border-zinc-900">
          {/* Quick Demo Picks */}
          <div className="flex flex-wrap gap-1">
            {DEMO_BG_CHOICES.map((item) => {
              const isSelected = draft.imageSrc === item.src;
              return (
                <button
                  key={item.src}
                  type="button"
                  onClick={() =>
                    void commitBg({ ...draft, imageSrc: item.src })
                  }
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border transition cursor-pointer ${
                    isSelected
                      ? "bg-emerald-600 border-emerald-400 text-white font-bold"
                      : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* URL Input */}
          <form onSubmit={(e) => void handleApplyUrl(e)} className="flex gap-1">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="/demo/poster-1.webp or https://..."
              className="flex-1 min-w-0 px-2 py-1 rounded bg-zinc-900 border border-zinc-700 focus:border-indigo-500 outline-none text-[10px] font-mono text-zinc-200"
            />
            <button
              type="submit"
              disabled={!urlInput.trim()}
              className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-[10px] font-mono font-bold cursor-pointer"
            >
              Set
            </button>
          </form>

          {hasBg && (
            <>
              {/* Overlay Tint + Opacity */}
              <div className="flex items-center gap-2 pt-1 border-t border-zinc-900">
                <input
                  type="color"
                  value={
                    /^#[0-9a-f]{6}$/i.test(draft.overlayColor)
                      ? draft.overlayColor
                      : "#090d16"
                  }
                  onChange={(e) =>
                    void commitBg({ ...draft, overlayColor: e.target.value })
                  }
                  className="w-6 h-6 rounded border border-zinc-700 bg-zinc-900 cursor-pointer shrink-0"
                  title="Overlay tint color"
                />
                <span className="text-[9.5px] font-mono text-zinc-400 shrink-0">
                  Overlay:
                </span>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={draft.overlayOpacity}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      overlayOpacity: Number(e.target.value),
                    }))
                  }
                  onPointerUp={() => void commitBg(draft)}
                  className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <span className="text-[10px] font-mono text-indigo-300 w-8 text-right">
                  {draft.overlayOpacity}%
                </span>
              </div>

              {/* Blur + Position */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[9.5px] font-mono text-zinc-400 shrink-0">
                    Blur:
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={draft.blurPx}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        blurPx: Number(e.target.value),
                      }))
                    }
                    onPointerUp={() => void commitBg(draft)}
                    className="flex-1 h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-cyan-500"
                  />
                  <span className="text-[9.5px] font-mono text-cyan-300 w-7 text-right">
                    {draft.blurPx}px
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1">
                  {(["top", "center", "bottom"] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        void commitBg({ ...draft, objectPosition: pos })
                      }
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition cursor-pointer ${
                        draft.objectPosition === pos
                          ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              {/* Parallax on Background Layer */}
              <div className="flex flex-col gap-1.5 pt-1 border-t border-zinc-900">
                <div className="flex items-center gap-2">
                  <span className="text-[9.5px] font-mono text-cyan-300 font-semibold shrink-0">
                    Parallax:
                  </span>
                  <input
                    type="range"
                    min={-0.5}
                    max={0.5}
                    step={0.05}
                    disabled={isWindowMode}
                    value={isWindowMode ? 0 : draft.parallaxSpeed}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        parallaxSpeed: Number(e.target.value),
                      }))
                    }
                    onPointerUp={() => void commitBg(draft)}
                    className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 disabled:opacity-35 disabled:cursor-not-allowed"
                  />
                  <span className="text-[10px] font-mono font-bold text-cyan-300 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 min-w-[44px] text-center">
                    {isWindowMode ? "Fixed" : draft.parallaxSpeed}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        {
                          id: "move",
                          label: "Move Y",
                          title: "Классический сдвиг фона по вертикали",
                        },
                        {
                          id: "zoom",
                          label: "Zoom",
                          title: "Плавное приближение при скролле",
                        },
                        {
                          id: "window",
                          label: "Window",
                          title:
                            "Эффект окна: фон стоит на месте, секция проезжает мимо",
                        },
                      ] as const
                    ).map((m) => {
                      const isActive =
                        !isParallaxOff && draft.parallaxMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          title={m.title}
                          onClick={() =>
                            void commitBg({
                              ...draft,
                              parallaxMode: m.id as ParallaxMode,
                              parallaxSpeed:
                                Math.abs(draft.parallaxSpeed) <= 0.001
                                  ? 0.25
                                  : Math.max(
                                      -0.5,
                                      Math.min(0.5, draft.parallaxSpeed),
                                    ),
                            })
                          }
                          className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition cursor-pointer ${
                            isActive
                              ? "bg-cyan-600 border-cyan-400 text-white font-bold"
                              : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void commitBg({
                        ...draft,
                        parallaxSpeed: 0,
                        parallaxMode: "move",
                      })
                    }
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition cursor-pointer ${
                      isParallaxOff
                        ? "bg-zinc-700 border-zinc-500 text-white font-bold"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    Off
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
