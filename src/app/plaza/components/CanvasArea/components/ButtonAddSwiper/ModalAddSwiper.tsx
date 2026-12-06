"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  XMarkIcon,
  PlusIcon,
  TrashIcon,
  AdjustmentsHorizontalIcon,
} from "@heroicons/react/24/outline";
import { useSwiperBuilder } from "./useSwiperBuilder";

interface ModalAddSwiperProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ModalAddSwiper({ isOpen, onClose }: ModalAddSwiperProps) {
  const {
    mounted,
    sliderClass,
    setSliderClass,
    slidesCount,
    setSlidesCount,
    slidesPerView,
    setSlidesPerView,
    spaceBetween,
    setSpaceBetween,
    loop,
    setLoop,
    speed,
    setSpeed,
    autoplayEnabled,
    setAutoplayEnabled,
    autoplayDelay,
    setAutoplayDelay,
    showNavigation,
    setShowNavigation,
    showPagination,
    setShowPagination,
    useBreakpoints,
    setUseBreakpoints,
    breakpoints,
    maxPerView,
    loopNeedsMoreSlides,
    addBreakpoint,
    updateBreakpoint,
    removeBreakpoint,
    handleSubmit,
  } = useSwiperBuilder(isOpen, onClose);

  if (!isOpen || !mounted) return null;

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
            <AdjustmentsHorizontalIcon className="size-4 text-cyan-400" />
            <span className="font-bold text-sm text-white">Swiper Builder</span>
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
          {/* Класс и число слайдов в DOM */}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">
                Slider Class
              </span>
              <input
                type="text"
                value={sliderClass}
                onChange={(e) => setSliderClass(e.target.value)}
                placeholder="custom-swiper"
                className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-cyan-500 outline-none text-cyan-300"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">
                Slides in DOM
              </span>
              <input
                type="number"
                min={1}
                max={50}
                value={slidesCount}
                onChange={(e) =>
                  setSlidesCount(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-cyan-500 outline-none"
              />
            </label>
          </div>

          {/* Базовые параметры */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase">
                  {useBreakpoints ? "Per View (<bp)" : "Per View"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSlidesPerView((v) => (v === "auto" ? 1 : "auto"))
                  }
                  className={`px-1 rounded text-[9px] border cursor-pointer ${
                    slidesPerView === "auto"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-zinc-900 border-zinc-700 text-zinc-400"
                  }`}
                >
                  auto
                </button>
              </div>
              <input
                type="number"
                step="0.1"
                min={1}
                disabled={slidesPerView === "auto"}
                value={slidesPerView === "auto" ? "" : slidesPerView}
                placeholder="auto"
                onChange={(e) =>
                  setSlidesPerView(Math.max(0.5, Number(e.target.value) || 1))
                }
                className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-cyan-500 outline-none disabled:opacity-40"
              />
            </div>

            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">
                {useBreakpoints ? "Gap px (<bp)" : "Gap (px)"}
              </span>
              <input
                type="number"
                min={0}
                value={spaceBetween}
                onChange={(e) =>
                  setSpaceBetween(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-cyan-500 outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-zinc-400 uppercase">
                Speed (ms)
              </span>
              <input
                type="number"
                step={50}
                min={0}
                value={speed}
                onChange={(e) =>
                  setSpeed(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-700 focus:border-cyan-500 outline-none"
              />
            </label>
          </div>

          {loopNeedsMoreSlides && (
            <div className="px-2.5 py-1.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-200 text-[10px]">
              For <strong>Loop</strong> it is recommended that{" "}
              <strong>Slides in DOM &gt; Per View</strong> (currently{" "}
              {slidesCount} ≤ {maxPerView}).
            </div>
          )}

          {/* Loop, Autoplay, Nav, Pagination */}
          <div className="p-3 rounded-lg bg-zinc-900/70 border border-zinc-800 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={loop}
                  onChange={(e) => setLoop(e.target.checked)}
                  className="accent-cyan-500 cursor-pointer"
                />
                <span>Loop (infinite)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoplayEnabled}
                  onChange={(e) => setAutoplayEnabled(e.target.checked)}
                  className="accent-cyan-500 cursor-pointer"
                />
                <span>Autoplay</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showNavigation}
                  onChange={(e) => setShowNavigation(e.target.checked)}
                  className="accent-cyan-500 cursor-pointer"
                />
                <span>Arrows (prev/next)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPagination}
                  onChange={(e) => setShowPagination(e.target.checked)}
                  className="accent-cyan-500 cursor-pointer"
                />
                <span>Pagination (dots)</span>
              </label>
            </div>

            {autoplayEnabled && (
              <label className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-800">
                <span className="text-zinc-400">Autoplay Delay (ms)</span>
                <input
                  type="number"
                  step={100}
                  min={100}
                  value={autoplayDelay}
                  onChange={(e) =>
                    setAutoplayDelay(
                      Math.max(100, Number(e.target.value) || 3000),
                    )
                  }
                  className="w-28 px-2 py-1 rounded bg-zinc-950 border border-zinc-700 focus:border-cyan-500 outline-none text-right"
                />
              </label>
            )}
          </div>

          {/* Breakpoints */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useBreakpoints}
                  onChange={(e) => setUseBreakpoints(e.target.checked)}
                  className="accent-cyan-500 cursor-pointer"
                />
                <span className="text-[10px] text-zinc-300 uppercase font-bold">
                  Breakpoints (override Per View / Gap by width)
                </span>
              </label>

              {useBreakpoints && (
                <button
                  type="button"
                  onClick={addBreakpoint}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-cyan-300 cursor-pointer"
                >
                  <PlusIcon className="size-3" />
                  <span>Add</span>
                </button>
              )}
            </div>

            {useBreakpoints && (
              <div className="space-y-1.5">
                {breakpoints.map((bp) => (
                  <div
                    key={bp.id}
                    className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center bg-zinc-900/60 p-1.5 rounded border border-zinc-800"
                  >
                    <label className="flex items-center gap-1">
                      <span className="text-[10px] text-zinc-500">≥</span>
                      <input
                        type="number"
                        min={1}
                        value={bp.width}
                        onChange={(e) =>
                          updateBreakpoint(bp.id, {
                            width: Math.max(1, Number(e.target.value) || 320),
                          })
                        }
                        className="w-full px-1.5 py-1 rounded bg-zinc-950 border border-zinc-700 focus:border-cyan-500 outline-none"
                        title="Min screen width (px)"
                      />
                    </label>

                    <label className="flex items-center gap-1">
                      <span className="text-[10px] text-zinc-500">slides</span>
                      <input
                        type="number"
                        step="0.1"
                        min={1}
                        value={
                          bp.slidesPerView === "auto" ? 1 : bp.slidesPerView
                        }
                        onChange={(e) =>
                          updateBreakpoint(bp.id, {
                            slidesPerView: Math.max(
                              0.5,
                              Number(e.target.value) || 1,
                            ),
                          })
                        }
                        className="w-full px-1.5 py-1 rounded bg-zinc-950 border border-zinc-700 focus:border-cyan-500 outline-none"
                        title="slidesPerView"
                      />
                    </label>

                    <label className="flex items-center gap-1">
                      <span className="text-[10px] text-zinc-500">gap</span>
                      <input
                        type="number"
                        min={0}
                        value={bp.spaceBetween}
                        onChange={(e) =>
                          updateBreakpoint(bp.id, {
                            spaceBetween: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          })
                        }
                        className="w-full px-1.5 py-1 rounded bg-zinc-950 border border-zinc-700 focus:border-cyan-500 outline-none"
                        title="spaceBetween (px)"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => removeBreakpoint(bp.id)}
                      className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                      title="Remove breakpoint"
                    >
                      <TrashIcon className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
            className="px-4 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer shadow-lg shadow-cyan-950/50"
          >
            Add Slider
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
