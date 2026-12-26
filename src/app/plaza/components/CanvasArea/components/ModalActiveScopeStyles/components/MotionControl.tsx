"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { findNodeInTree } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  readNodeMotionConfig,
  updateNodeMotionAttributes,
} from "@/app/plaza/components/CanvasArea/models/motionTreeHelpers";
import {
  AMBIENT_FX_OPTIONS,
  DEFAULT_SECTION_MOTION,
  HOVER_FX_OPTIONS,
  PARALLAX_SPEED_PRESETS,
  SCROLL_ANIM_OPTIONS,
  type ParallaxMode,
  type ScrollAnimType,
  type SectionMotionConfig,
} from "@/actions/ai/motionPresets";

type MotionTab = "reveal" | "parallax" | "hover" | "ambient";

interface MotionControlProps {
  onApplySnippet: (snippetCss: string) => void;
}

export function MotionControl({ onApplySnippet }: MotionControlProps) {
  const clickedKey = useCanvasStore((s) => s.clickedKey);
  const currentJson = useCanvasStore((s) => s.currentJson);

  const selectedNode = useMemo(() => {
    if (!clickedKey) return null;
    return findNodeInTree(currentJson, clickedKey);
  }, [clickedKey, currentJson]);

  const savedConfig = useMemo(
    () => readNodeMotionConfig(selectedNode),
    [selectedNode],
  );

  const [activeTab, setActiveTab] = useState<MotionTab>("reveal");
  const [config, setConfig] = useState<SectionMotionConfig>(savedConfig);

  useEffect(() => {
    setConfig(savedConfig);
  }, [savedConfig]);

  if (!clickedKey || !selectedNode) return null;

  const commitConfig = (next: SectionMotionConfig) => {
    setConfig(next);
    void updateNodeMotionAttributes(clickedKey, next);
  };

  const hasReveal =
    config.scrollAnim !== "none" && config.scrollAnim !== "auto";
  const hasParallax = Math.abs(config.parallaxSpeed) > 0.001;
  const hasAnyMotion =
    hasReveal || hasParallax || config.staggerChildren || config.countUp;

  const handleResetAll = () => {
    commitConfig({ ...DEFAULT_SECTION_MOTION, scrollAnim: "none" });
  };

  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner select-none">
      {/* Header */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[12px] font-mono text-indigo-300 font-semibold tracking-wider">
            Motion:
          </span>
          {hasReveal && (
            <span className="px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-500/50 text-indigo-200 text-[9px] font-mono truncate">
              {config.scrollAnim}
            </span>
          )}
          {hasParallax && (
            <span className="px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/50 text-cyan-200 text-[9px] font-mono">
              p:{config.parallaxSpeed}
            </span>
          )}
          {config.staggerChildren && (
            <span className="px-1 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-[9px] font-mono">
              stagger
            </span>
          )}
        </div>

        {hasAnyMotion && (
          <button
            type="button"
            onClick={handleResetAll}
            title="Clear all motion & parallax attributes on this node"
            className="w-5 h-5 rounded bg-zinc-800 hover:bg-red-600 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold flex items-center justify-center transition cursor-pointer shrink-0"
          >
            ✕
          </button>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-zinc-900 p-0.5 rounded border border-zinc-800">
        {(
          [
            { id: "reveal", label: "Reveal" },
            { id: "parallax", label: "Parallax" },
            { id: "hover", label: "Hover" },
            { id: "ambient", label: "Ambient" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer ${
              activeTab === tab.id
                ? "bg-indigo-600 text-white shadow"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Scroll Reveal + Stagger + CountUp */}
      {activeTab === "reveal" && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-1">
            {SCROLL_ANIM_OPTIONS.map((opt) => {
              const isActive =
                (config.scrollAnim === "auto" ? "none" : config.scrollAnim) ===
                opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.desc}
                  onClick={() =>
                    commitConfig({
                      ...config,
                      scrollAnim: opt.id as ScrollAnimType,
                    })
                  }
                  className={`py-1 px-1.5 rounded text-[9.5px] font-mono border transition cursor-pointer truncate ${
                    isActive
                      ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                      : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {hasReveal && (
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-900">
              <div>
                <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                  <span>Duration:</span>
                  <span className="text-indigo-300">{config.durationMs}ms</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={1400}
                  step={50}
                  value={config.durationMs}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      durationMs: Number(e.target.value),
                    }))
                  }
                  onPointerUp={() => commitConfig(config)}
                  className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                  <span>Delay:</span>
                  <span className="text-indigo-300">{config.delayMs}ms</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={600}
                  step={50}
                  value={config.delayMs}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      delayMs: Number(e.target.value),
                    }))
                  }
                  onPointerUp={() => commitConfig(config)}
                  className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-indigo-500"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-zinc-900 text-[10px] font-mono text-zinc-300">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.staggerChildren}
                onChange={(e) =>
                  commitConfig({ ...config, staggerChildren: e.target.checked })
                }
                className="accent-indigo-500 cursor-pointer"
              />
              <span>Cascade child items</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.countUp}
                onChange={(e) =>
                  commitConfig({ ...config, countUp: e.target.checked })
                }
                className="accent-emerald-500 cursor-pointer"
              />
              <span>Animate stat number</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.once}
                onChange={(e) =>
                  commitConfig({ ...config, once: e.target.checked })
                }
                className="accent-indigo-500 cursor-pointer"
              />
              <span>Animate once</span>
            </label>
          </div>
        </div>
      )}

      {/* Tab 2: Parallax */}
      {activeTab === "parallax" && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            {PARALLAX_SPEED_PRESETS.map((preset) => {
              const isSelected =
                Math.abs(config.parallaxSpeed - preset.value) < 0.01;
              return (
                <button
                  key={preset.label}
                  type="button"
                  title={preset.desc}
                  onClick={() =>
                    commitConfig({ ...config, parallaxSpeed: preset.value })
                  }
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border transition cursor-pointer ${
                    isSelected
                      ? "bg-cyan-600 border-cyan-400 text-white font-bold"
                      : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[9.5px] font-mono text-zinc-400 shrink-0">
              Speed:
            </span>
            <input
              type="range"
              min={-0.5}
              max={0.5}
              step={0.05}
              value={config.parallaxSpeed}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  parallaxSpeed: Number(e.target.value),
                }))
              }
              onPointerUp={() => commitConfig(config)}
              className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <span className="text-[10px] font-mono font-bold text-cyan-300 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 min-w-[42px] text-center">
              {config.parallaxSpeed}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-900">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: "move", label: "Vertical Y" },
                  { id: "horizontal", label: "Horiz X" },
                  { id: "zoom", label: "Zoom" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    commitConfig({
                      ...config,
                      parallaxMode: m.id as ParallaxMode,
                    })
                  }
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border transition cursor-pointer ${
                    config.parallaxMode === m.id
                      ? "bg-cyan-600 border-cyan-400 text-white font-bold"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1 text-[9.5px] font-mono text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={!config.parallaxMobile}
                onChange={(e) =>
                  commitConfig({
                    ...config,
                    parallaxMobile: !e.target.checked,
                  })
                }
                className="accent-cyan-500 cursor-pointer"
              />
              <span>Desktop only</span>
            </label>
          </div>
        </div>
      )}

      {/* Tab 3: CSS Hover & Press */}
      {activeTab === "hover" && (
        <div className="flex flex-wrap gap-1">
          {HOVER_FX_OPTIONS.map((fx) => (
            <button
              key={fx.id}
              type="button"
              title={fx.desc}
              onClick={() => onApplySnippet(fx.cssSnippet)}
              className="px-2 py-1 rounded bg-zinc-900 hover:bg-indigo-600 hover:text-white border border-zinc-800 text-zinc-200 text-[10px] font-mono transition cursor-pointer flex-1 min-w-[82px]"
            >
              ✨ {fx.label}
            </button>
          ))}
        </div>
      )}

      {/* Tab 4: CSS Ambient (Continuous Animations) */}
      {activeTab === "ambient" && (
        <div className="flex flex-wrap gap-1">
          {AMBIENT_FX_OPTIONS.map((fx) => (
            <button
              key={fx.id}
              type="button"
              title={fx.desc}
              onClick={() => onApplySnippet(fx.cssSnippet)}
              className="px-2 py-1 rounded bg-zinc-900 hover:bg-cyan-600 hover:text-white border border-zinc-800 text-zinc-200 text-[10px] font-mono transition cursor-pointer flex-1 min-w-[82px]"
            >
              🌊 {fx.label}
            </button>
          ))}
          <button
            type="button"
            title="Отключить постоянную анимацию (animation: none;)"
            onClick={() => onApplySnippet("animation: none;")}
            className="px-2 py-1 rounded bg-zinc-900 hover:bg-red-600 hover:text-white border border-zinc-800 text-zinc-400 text-[10px] font-mono transition cursor-pointer"
          >
            ✕ Off
          </button>
        </div>
      )}
    </div>
  );
}
