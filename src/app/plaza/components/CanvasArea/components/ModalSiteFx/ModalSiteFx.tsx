"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  DEFAULT_GLOBAL_SITE_BG,
  GLOBAL_BG_PATTERNS,
  SCROLL_ANIM_OPTIONS,
  type GlobalBgPatternId,
  type GlobalSiteBackgroundConfig,
  type ParallaxMode,
  type ScrollAnimType,
} from "@/actions/ai/motionPresets";
import {
  getGlobalSiteFx,
  resetGlobalSiteFx,
  saveGlobalSiteFx,
} from "@/store/siteFxStorage";
import {
  applyMotionToAllCanvasSections,
  compressImageFileToDataUrl,
  ensureUlonMotionScriptInGlobalJs,
} from "@/app/plaza/components/CanvasArea/models/motionTreeHelpers";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";

interface ModalSiteFxProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEMO_GLOBAL_BACKGROUNDS = [
  { label: "Poster 1", src: "/demo/poster-1.jpg" },
  { label: "Poster 2", src: "/demo/poster-2.jpg" },
  { label: "Poster 3", src: "/demo/poster-3.jpg" },
  { label: "Poster 4", src: "/demo/poster-4.jpg" },
] as const;

export function ModalSiteFx({ isOpen, onClose }: ModalSiteFxProps) {
  const [mounted, setMounted] = useState(false);
  const [config, setConfig] = useState<GlobalSiteBackgroundConfig>({
    ...DEFAULT_GLOBAL_SITE_BG,
  });
  const [urlInput, setUrlInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const [batchAnim, setBatchAnim] = useState<ScrollAnimType>("fade-up");
  const [batchStagger, setBatchStagger] = useState(true);
  const [batchParallaxSpeed, setBatchParallaxSpeed] = useState(0.2);
  const [batchCountUp, setBatchCountUp] = useState(true);
  const [isApplyingBatch, setIsApplyingBatch] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasCanvasNodes = useCanvasStore((s) => s.currentJson.length > 0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void getGlobalSiteFx().then((loaded) => {
      if (!active) return;
      setConfig(loaded);
      setUrlInput(loaded.imageSrc || "");
    });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  const commitSiteFx = async (patch: Partial<GlobalSiteBackgroundConfig>) => {
    const optimistic = { ...config, ...patch };
    setConfig(optimistic);
    if (patch.imageSrc !== undefined) {
      setUrlInput(patch.imageSrc);
    }

    const saved = await saveGlobalSiteFx(patch);
    setConfig(saved);

    const needsScript =
      saved.readingProgress ||
      (Boolean(saved.imageSrc) && Math.abs(saved.parallaxSpeed) > 0.001) ||
      saved.motionLevel !== "none";

    if (needsScript) {
      await ensureUlonMotionScriptInGlobalJs();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsUploading(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1920, 0.84);
      await commitSiteFx({ imageSrc: dataUrl });
    } catch (err) {
      console.error("[ModalSiteFx] Upload error:", err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleApplyUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    await commitSiteFx({ imageSrc: urlInput.trim() });
  };

  const handleReset = async () => {
    const reset = await resetGlobalSiteFx();
    setConfig(reset);
    setUrlInput("");
    useCanvasStore.getState().showHud("Site FX reset", "info");
  };

  const handleApplyBatch = async () => {
    setIsApplyingBatch(true);
    try {
      const count = await applyMotionToAllCanvasSections({
        scrollAnim: batchAnim,
        staggerLists: batchStagger,
        parallaxBgSpeed: batchParallaxSpeed,
        countUpStats: batchCountUp,
      });
      await commitSiteFx({
        motionLevel: batchStagger ? "dynamic" : "subtle",
      });
      useCanvasStore
        .getState()
        .showHud(`Motion applied to ${count} node(s)!`, "success");
    } finally {
      setIsApplyingBatch(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[1000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] font-mono text-xs text-zinc-200"
      >
        {/* Header */}
        <div className="px-5 py-3 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base">🌊</span>
            <div>
              <h3 className="text-sm font-bold text-white">
                Site FX & Global Background
              </h3>
              <p className="text-[10px] text-zinc-400">
                Глобальный фон, параллакс сайта, прогресс чтения и анимация
                секций
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleReset()}
              className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] text-zinc-300 cursor-pointer"
            >
              ↺ Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-white font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileUpload(e)}
            className="hidden"
          />

          {/* 1. Global Background Image */}
          <section className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-300">
                1. Глобальная фоновая картинка сайта
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? "Uploading..." : "+ Upload Image"}
                </button>
                {config.imageSrc && (
                  <button
                    type="button"
                    onClick={() => void commitSiteFx({ imageSrc: "" })}
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DEMO_GLOBAL_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.src}
                  type="button"
                  onClick={() => void commitSiteFx({ imageSrc: bg.src })}
                  className={`px-2 py-1 rounded border text-[10px] cursor-pointer transition ${
                    config.imageSrc === bg.src
                      ? "bg-emerald-600 border-emerald-400 text-white font-bold"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => void handleApplyUrl(e)}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="/demo/poster-1.jpg или https://..."
                className="flex-1 px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 focus:border-indigo-500 outline-none text-[11px] text-zinc-100"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-bold cursor-pointer"
              >
                Apply
              </button>
            </form>

            {config.imageSrc && (
              <div className="space-y-2.5 pt-2 border-t border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    value={
                      /^#[0-9a-f]{6}$/i.test(config.overlayColor)
                        ? config.overlayColor
                        : "#090d16"
                    }
                    onChange={(e) =>
                      void commitSiteFx({ overlayColor: e.target.value })
                    }
                    className="w-6 h-6 rounded border border-zinc-700 bg-zinc-950 cursor-pointer"
                    title="Overlay color"
                  />
                  <span className="text-[10px] text-zinc-400">Overlay:</span>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    step={5}
                    value={config.overlayOpacity}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        overlayOpacity: Number(e.target.value),
                      }))
                    }
                    onPointerUp={() =>
                      void commitSiteFx({
                        overlayOpacity: config.overlayOpacity,
                      })
                    }
                    className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <span className="w-9 text-right text-indigo-300 font-bold">
                    {config.overlayOpacity}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-400">Blur:</span>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={1}
                      value={config.blurPx}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          blurPx: Number(e.target.value),
                        }))
                      }
                      onPointerUp={() =>
                        void commitSiteFx({ blurPx: config.blurPx })
                      }
                      className="flex-1 h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-cyan-500"
                    />
                    <span className="w-8 text-right text-cyan-300">
                      {config.blurPx}px
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    {(["top", "center", "bottom"] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() =>
                          void commitSiteFx({ objectPosition: pos })
                        }
                        className={`px-2 py-0.5 rounded text-[10px] border cursor-pointer ${
                          config.objectPosition === pos
                            ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                            : "bg-zinc-950 border-zinc-800 text-zinc-400"
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Global Parallax */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                  <span className="text-[10px] text-cyan-300 font-bold shrink-0">
                    Global Parallax:
                  </span>
                  <input
                    type="range"
                    min={-0.5}
                    max={0.5}
                    step={0.05}
                    value={config.parallaxSpeed}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        parallaxSpeed: Number(e.target.value),
                      }))
                    }
                    onPointerUp={() =>
                      void commitSiteFx({ parallaxSpeed: config.parallaxSpeed })
                    }
                    className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                  <span className="w-10 text-center text-cyan-300 font-bold">
                    {config.parallaxSpeed}
                  </span>
                  <div className="flex gap-1">
                    {(["move", "zoom"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          void commitSiteFx({ parallaxMode: m as ParallaxMode })
                        }
                        className={`px-1.5 py-0.5 rounded text-[9.5px] border cursor-pointer ${
                          config.parallaxMode === m
                            ? "bg-cyan-600 border-cyan-400 text-white font-bold"
                            : "bg-zinc-950 border-zinc-800 text-zinc-400"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 2. Global Pattern + Reading Progress */}
          <section className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-300">
                2. Фоновый паттерн и индикатор скролла
              </span>
              <label className="flex items-center gap-1.5 text-[11px] text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.readingProgress}
                  onChange={(e) =>
                    void commitSiteFx({ readingProgress: e.target.checked })
                  }
                  className="accent-indigo-500 cursor-pointer"
                />
                <span>Reading Progress Bar</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {GLOBAL_BG_PATTERNS.map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() =>
                    void commitSiteFx({
                      patternId: pat.id as GlobalBgPatternId,
                    })
                  }
                  className={`py-1.5 px-2 rounded border text-[10px] cursor-pointer transition ${
                    config.patternId === pat.id
                      ? "bg-emerald-600 border-emerald-400 text-white font-bold"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>
          </section>

          {/* 3. Batch Apply Motion to Existing Canvas */}
          <section className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300">
                3. Массовая анимация секций на канвасе
              </span>
              <span className="text-[10px] text-zinc-500">
                Для ручной сборки (с поддержкой Ctrl+Z)
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
              {SCROLL_ANIM_OPTIONS.filter((o) =>
                ["none", "fade-up", "fade-in", "zoom-in", "blur-in"].includes(
                  o.id,
                ),
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBatchAnim(opt.id)}
                  className={`py-1 px-2 rounded border text-[10px] cursor-pointer ${
                    batchAnim === opt.id
                      ? "bg-amber-600 border-amber-400 text-white font-bold"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchStagger}
                  onChange={(e) => setBatchStagger(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>Stagger для списков и сеток</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchCountUp}
                  onChange={(e) => setBatchCountUp(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>Count-Up на числах</span>
              </label>

              <div className="flex items-center gap-1.5">
                <span className="text-zinc-400">Bg Parallax:</span>
                <select
                  value={batchParallaxSpeed}
                  onChange={(e) =>
                    setBatchParallaxSpeed(Number(e.target.value))
                  }
                  className="bg-zinc-950 border border-zinc-700 rounded px-1.5 py-0.5 text-[10px] text-cyan-300"
                >
                  <option value={0}>Off</option>
                  <option value={0.15}>0.15 (Subtle)</option>
                  <option value={0.25}>0.25 (Medium)</option>
                  <option value={0.4}>0.40 (Strong)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={!hasCanvasNodes || isApplyingBatch}
              onClick={() => void handleApplyBatch()}
              className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-bold cursor-pointer transition"
            >
              {isApplyingBatch
                ? "Применение..."
                : "✨ Применить ко всем секциям на канвасе"}
            </button>
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}
