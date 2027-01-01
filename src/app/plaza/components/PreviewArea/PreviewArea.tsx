"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { ButtonThemeMapping } from "@/app/plaza/components/ThemeMapping";
import {
  PreviewAreaContext,
  usePreviewAreaProviderState,
} from "@/app/plaza/components/PreviewArea/hooks/usePreviewArea";
import { usePixelPerfect } from "@/app/plaza/components/PreviewArea/hooks/usePixelPerfect";
import { useBreakpoint } from "@/app/plaza/components/PreviewArea/hooks/useBreakpoint";
import { usePreviewHeight } from "@/app/plaza/components/PreviewArea/hooks/usePreviewHeight";
import { usePreviewResize } from "@/app/plaza/components/PreviewArea/hooks/usePreviewResize";
import { usePreviewHighlight } from "@/app/plaza/components/PreviewArea/hooks/usePreviewHighlight";
import { useBoxModelHighlight } from "@/app/plaza/components/PreviewArea/hooks/useBoxModelHighlight";
import ButtonClear from "@/app/plaza/components/CanvasArea/components/AsideCanvas/components/ButtonClear";
import BoxModelOverlay from "./components/BoxModelOverlay";
import TracingWireframeOverlay from "./components/TracingWireframeOverlay";
import { TracingToolbar } from "./components/TracingWireframeOverlay/components/TracingToolbar";
import { useTracingWireframe } from "./components/TracingWireframeOverlay/useTracingWireframe";
import type { WireframeBox } from "./models/wireframeTreeCompiler";

import ButtonHtml from "@/app/plaza/components/PreviewArea/components/ButtonHtml";
import ButtonCss from "@/app/plaza/components/PreviewArea/components/ButtonCss";
import ButtonJS from "@/app/plaza/components/PreviewArea/components/ButtonJS";
import ButtonFonts from "@/app/plaza/components/PreviewArea/components/ButtonFonts";
import ButtonPixelPerfect from "@/app/plaza/components/PreviewArea/components/ButtonPixelPerfect";
import ButtonJson from "@/app/plaza/components/PreviewArea/components/ButtonJson";
import BreakpointControls from "@/app/plaza/components/PreviewArea/components/BreakpointControls";
import { PreviewOverlayQuickControls } from "@/app/plaza/components/PreviewArea/components/PreviewOverlayQuickControls";
import { PreviewBreakpointBanner } from "@/app/plaza/components/PreviewArea/components/PreviewBreakpointBanner";
import Link from "next/link";

const ModalFonts = dynamic(
  () => import("@/app/plaza/components/PreviewArea/components/ModalFonts"),
  { ssr: false },
);

const ModalPixelPerfect = dynamic(
  () =>
    import("@/app/plaza/components/PreviewArea/components/ModalPixelPerfect"),
  { ssr: false },
);

export function PreviewArea() {
  const previewState = usePreviewAreaProviderState();
  const {
    iframeRef,
    srcDoc,
    confirmIframeLoaded,
    getFullDocumentHtml,
    isEmpty,
    isCollapsed,
    setIsCollapsed,
    isInspectMode,
    setIsInspectMode,
    isFullPageHeight,
    setIsFullPageHeight,
  } = previewState;

  const {
    image: overlayImage,
    hasImage,
    isOverlayActive,
    previewOpacity,
    overlayOpacity,
    offsetX,
    offsetY,
    align,
    imageWidth: overlayWidth,
    imageHeight: overlayHeight,
    setPreviewOpacity,
    setOffsetX,
    setAlign,
    centerImage,
  } = usePixelPerfect();

  const {
    effectiveWidthStyle,
    effectiveWidth,
    customHeight,
    defaultViewportHeight,
    setCustomWidth,
    setCustomHeight,
    isFullWidth,
    activeBreakpoint,
    isRotated,
    setPreviewMeasuredWidth,
  } = useBreakpoint();

  // Режим кальки поверх макета
  const [isTracingActive, setIsTracingActive] = useState(false);
  const [tracingBoxes, setTracingBoxes] = useState<WireframeBox[]>([]);
  const [naturalImgWidth, setNaturalImgWidth] = useState<number>(0);
  const [windowViewportHeight, setWindowViewportHeight] = useState<number>(720);

  // Реф экрана превью для точного позиционирования BoxModelOverlay
  const viewportFrameRef = useRef<HTMLDivElement>(null);
  const screenContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateViewportHeight = () => {
      const nextH = Math.max(420, Math.round(window.innerHeight * 0.78));
      setWindowViewportHeight((prev) => (prev !== nextH ? nextH : prev));
    };
    updateViewportHeight();
    window.addEventListener("resize", updateViewportHeight, { passive: true });
    return () => window.removeEventListener("resize", updateViewportHeight);
  }, []);

  useEffect(() => {
    if (isCollapsed) return;
    const el = screenContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setPreviewMeasuredWidth(w);
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      if (w > 0) setPreviewMeasuredWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [isCollapsed, setPreviewMeasuredWidth]);

  const { isResizing, startResize } = usePreviewResize({
    viewportFrameRef,
    screenContainerRef,
    setCustomWidth: (w) => setCustomWidth(w),
    setCustomHeight: (h) => {
      setIsFullPageHeight(false);
      setCustomHeight(h);
    },
  });

  // 🔹 Контроллер Box Model (Margin / Padding / Размеры при ховере на ноду в холсте)
  const { boxModelData } = useBoxModelHighlight({
    iframeRef,
    containerRef: screenContainerRef,
    isEmpty,
  });

  const {
    effectiveHeight,
    iframeScrollY,
    initHeightMeasurement,
    setNaturalImgHeight,
  } = usePreviewHeight({
    iframeRef,
    isEmpty,
    overlayImage,
    hasImage,
    isOverlayActive,
    overlayHeight,
    offsetY,
  });

  const expandedFullPage = isTracingActive || isFullPageHeight;
  const displayHeight = expandedFullPage
    ? effectiveHeight
    : customHeight !== null
      ? customHeight
      : defaultViewportHeight !== null
        ? defaultViewportHeight
        : isEmpty
          ? 280
          : windowViewportHeight;

  const syncedOverlayOffsetY = offsetY - (expandedFullPage ? 0 : iframeScrollY);
  const effectiveOverlayWidth = overlayWidth || naturalImgWidth;

  const tracing = useTracingWireframe({
    containerRef: screenContainerRef,
    viewportWidth: isFullWidth ? "100%" : effectiveWidthStyle,
    boxes: tracingBoxes,
    setBoxes: setTracingBoxes,
    isActive: isTracingActive,
    overlayMetrics: {
      hasActiveOverlay: Boolean(hasImage && isOverlayActive),
      imgWidth: naturalImgWidth,
      align,
      offsetX,
      offsetY,
      overlayImage: hasImage ? overlayImage : undefined,
    },
    onClose: () => setIsTracingActive(false),
  });

  const { initHighlighting } = usePreviewHighlight({
    iframeRef,
    srcDoc,
    isInspectMode,
  });

  const highlightCleanupRef = useRef<(() => void) | null>(null);

  const handleLoad = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    if (!confirmIframeLoaded(doc)) return;

    highlightCleanupRef.current?.();
    highlightCleanupRef.current = initHighlighting(doc) ?? null;
    initHeightMeasurement(doc);
  }, [iframeRef, confirmIframeLoaded, initHighlighting, initHeightMeasurement]);

  // Гарантируем пересчёт высоты и подсветки при загрузке документа или смене srcDoc
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const onLoad = () => {
      handleLoad();
    };

    iframe.addEventListener("load", onLoad);
    if (
      iframe.contentDocument &&
      iframe.contentDocument.readyState === "complete" &&
      iframe.contentDocument.body
    ) {
      handleLoad();
    }

    return () => {
      iframe.removeEventListener("load", onLoad);
      highlightCleanupRef.current?.();
      highlightCleanupRef.current = null;
    };
  }, [srcDoc, handleLoad, iframeRef]);

  const stepOffset = useCallback(
    (delta: number) => {
      if (align !== "center") setAlign("center");
      setOffsetX(offsetX + delta);
    },
    [align, offsetX, setAlign, setOffsetX],
  );

  const handleWheelOffset = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1 : -1;
      stepOffset(delta);
    },
    [stepOffset],
  );

  const handleOpenInNewTab = useCallback(() => {
    const html = getFullDocumentHtml();
    if (!html.trim()) return;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }, [getFullDocumentHtml]);

  return (
    <PreviewAreaContext.Provider value={previewState}>
      <div className="w-full flex flex-col border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900 shadow-xl">
        {/* Top Controls Bar */}
        <div className="flex items-center justify-between px-2 py-1 border-b border-zinc-800 bg-zinc-900/80 shrink-0 gap-2 flex-wrap">
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="ml-1 text-[11px] font-mono text-zinc-400 tracking-widest hidden sm:inline">
                  Preview
                </span>
              </div>
              <ButtonClear />
              <ButtonThemeMapping />

              {/* Переключатель режима: живой интерактив vs инспектор кликов */}
              <button
                type="button"
                onClick={() => setIsInspectMode((v) => !v)}
                title={
                  isInspectMode
                    ? "Inspect Mode: click selects node, double-click deletes. Click to switch to Live Interact"
                    : "Interact Mode: links, anchors & scroll-to-top work natively (Alt+Click to select node). Click to switch to Inspect"
                }
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-bold transition cursor-pointer border ${
                  isInspectMode
                    ? "bg-rose-500/20 text-rose-300 border-rose-400/70"
                    : "bg-emerald-500/15 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/25"
                }`}
              >
                <span>{isInspectMode ? "🎯" : "👆"}</span>
                <span>{isInspectMode ? "Inspect" : "Interact"}</span>
              </button>

              {/* Кнопка кальки (Tracing Mode) */}
              <button
                type="button"
                onClick={() => setIsTracingActive((v) => !v)}
                title={
                  isTracingActive
                    ? "Exit Tracing Mode"
                    : "Trace Layout: Draw wireframe boxes directly over prototype mockup"
                }
                className={`flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold transition cursor-pointer border ${
                  isTracingActive
                    ? "bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.35)]"
                    : "bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 border-zinc-700/60"
                }`}
              >
                <PencilSquareIcon className="size-3.5 text-cyan-400" />
                <span>Trace</span>
              </button>

              {isTracingActive && (
                <TracingToolbar
                  figmaNodesCount={tracing.figmaNodesCount}
                  isAiTracing={tracing.isAiTracing}
                  sectionContext={tracing.sectionContext}
                  onChangeSectionContext={tracing.setSectionContext}
                  onAutoTraceFigma={tracing.handleAutoTraceFigma}
                  onAiTraceFigma={() => void tracing.handleAiTraceFigma()}
                  hasBoxes={tracingBoxes.length > 0}
                  onOpenCommitModal={tracing.handleOpenCommitModal}
                />
              )}

              {hasImage && isOverlayActive && (
                <PreviewOverlayQuickControls
                  previewOpacity={previewOpacity}
                  onChangeOpacity={setPreviewOpacity}
                  align={align}
                  offsetX={offsetX}
                  onCenterImage={centerImage}
                  onStepOffset={stepOffset}
                  onSetOffsetX={setOffsetX}
                  onSetAlignCenter={() => setAlign("center")}
                  onWheelOffset={handleWheelOffset}
                />
              )}

              <ButtonPixelPerfect />
              <ButtonFonts />
              <ButtonJson />
              <button
                type="button"
                onClick={handleOpenInNewTab}
                disabled={isEmpty}
                title="Open clean rendered page in a new browser tab"
                className="text-[10px] font-mono px-2 py-0.5 rounded border transition duration-200 cursor-pointer flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed border-zinc-700 text-zinc-200"
              >
                <span>↗</span>
                <span className="hidden sm:inline">Tab</span>
              </button>

              <span className="inline-block h-[18px] border-e border-slate-300" />

              <ButtonHtml />
              <ButtonCss />
              <ButtonJS />
              <span className="inline-block h-[18px] border-e border-slate-300" />
              <Link
                href="/export"
                target="_blank"
                title="Production Build — 3 clean files (HTML, CSS, JS)"
                className="text-[10px] font-mono px-2 py-0.5 rounded border transition duration-200 cursor-pointer flex items-center gap-1.5 bg-indigo-950/70 border-indigo-500/60 text-indigo-300 hover:bg-indigo-900/70 mx-4"
              >
                🚀 Export
              </Link>
              <span className="inline-block h-[18px] border-e border-slate-300" />
              <BreakpointControls />
            </div>

            <button
              type="button"
              onClick={() => setIsCollapsed((c) => !c)}
              title={isCollapsed ? "Expand" : "Collapse"}
              className="text-zinc-500 hover:text-zinc-200 px-2 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 transition cursor-pointer"
            >
              <img
                src="/chevron-down.svg"
                alt=""
                className={`w-5 h-5 transition-transform duration-200 ease-out ${
                  isCollapsed ? "rotate-0" : "rotate-180"
                }`}
              />
            </button>
          </div>
        </div>

        <ModalFonts />
        <ModalPixelPerfect />

        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0, y: 0 }}
              animate={{ height: "auto", opacity: 1, y: 0 }}
              exit={{ height: 0, opacity: 0, y: 0 }}
              transition={{ duration: 0.15, ease: "easeInOut" }}
              className={`relative w-full overflow-x-auto custom-scrollbar transition-colors ${
                isFullWidth
                  ? "bg-white"
                  : "bg-zinc-950/90 p-2 sm:p-4 flex flex-col items-center"
              }`}
            >
              <div
                ref={viewportFrameRef}
                className={`relative bg-white pb-2.5 pr-2.5 ${
                  isResizing ? "" : "transition-[width] duration-200 ease-out"
                } ${
                  isFullWidth
                    ? "w-full"
                    : "shadow-2xl rounded-lg border border-zinc-700/70 ring-1 ring-zinc-800 shrink-0 box-content"
                }`}
                style={{
                  width: isFullWidth ? "100%" : effectiveWidthStyle,
                  minWidth:
                    isFullWidth &&
                    expandedFullPage &&
                    hasImage &&
                    isOverlayActive &&
                    effectiveOverlayWidth > 0
                      ? `${effectiveOverlayWidth + 10}px`
                      : undefined,
                  maxWidth: isFullWidth ? "none" : effectiveWidthStyle,
                }}
              >
                {!isFullWidth && (
                  <PreviewBreakpointBanner
                    activeBreakpoint={activeBreakpoint}
                    effectiveWidth={effectiveWidth}
                    customHeight={customHeight}
                    effectiveHeight={effectiveHeight}
                    displayHeight={displayHeight}
                    isFullPageHeight={expandedFullPage}
                    isRotated={isRotated}
                  />
                )}

                {/* Viewport Screen with live Tracing Overlay & DevTools Box Model Overlay */}
                <div
                  ref={screenContainerRef}
                  className={`relative w-full bg-white overflow-hidden ${
                    isResizing
                      ? ""
                      : "transition-[height] duration-200 ease-out"
                  }`}
                  style={{
                    height: displayHeight,
                    minHeight: displayHeight,
                  }}
                >
                  <TracingWireframeOverlay
                    isActive={isTracingActive}
                    viewportWidth={isFullWidth ? "100%" : effectiveWidthStyle}
                    viewportHeight={displayHeight}
                    boxes={tracingBoxes}
                    donorNodeByKey={tracing.donorNodeByKey}
                    selectedBoxId={tracing.selectedBoxId}
                    setSelectedBoxId={tracing.setSelectedBoxId}
                    currentBox={tracing.currentBox}
                    handlePointerDown={tracing.handlePointerDown}
                    handlePointerMove={tracing.handlePointerMove}
                    finishDrawing={tracing.finishDrawing}
                    handlePointerCancel={tracing.handlePointerCancel}
                    onStartMoveBox={tracing.startMoveBox}
                    onStartResizeBox={tracing.startResizeBox}
                    onUpdateTag={tracing.updateBoxTag}
                    onUpdateListPreset={tracing.updateBoxListPreset}
                    onUpdateListDirection={tracing.updateBoxListDirection}
                    onToggleFlex={tracing.toggleBoxFlex}
                    onDeleteBox={tracing.deleteBox}
                    mounted={tracing.mounted}
                    isClassModalOpen={tracing.isClassModalOpen}
                    setIsClassModalOpen={tracing.setIsClassModalOpen}
                    sectionClassInput={tracing.sectionClassInput}
                    setSectionClassInput={tracing.setSectionClassInput}
                    isCommitting={tracing.isCommitting}
                    onCommit={(cls) => void tracing.executeCommit(cls)}
                  />

                  {hasImage && isOverlayActive && (
                    <div
                      className="absolute top-0 pointer-events-none select-none z-0"
                      style={{
                        left: align === "center" ? "50%" : 0,
                        transform:
                          align === "center"
                            ? `translateX(calc(-50% + ${offsetX}px)) translateY(${syncedOverlayOffsetY}px)`
                            : `translate(${offsetX}px, ${syncedOverlayOffsetY}px)`,
                      }}
                    >
                      <img
                        src={overlayImage}
                        alt="Pixel Perfect Reference"
                        className="max-w-none block pointer-events-none select-none"
                        draggable={false}
                        style={{ opacity: overlayOpacity / 100 }}
                        onLoad={(e) => {
                          if (e.currentTarget.naturalWidth) {
                            setNaturalImgWidth(e.currentTarget.naturalWidth);
                          }
                          if (e.currentTarget.naturalHeight) {
                            setNaturalImgHeight(e.currentTarget.naturalHeight);
                          }
                        }}
                      />
                    </div>
                  )}

                  {isEmpty ? (
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-center text-zinc-300 gap-2 bg-white z-10"
                      style={{
                        opacity:
                          hasImage && isOverlayActive
                            ? previewOpacity / 100
                            : 1,
                        transition: "opacity 0.05s ease-out",
                      }}
                    >
                      <span className="text-2xl">🖼️</span>
                      <p className="text-sm font-medium text-zinc-400">
                        There are no elements to display
                      </p>
                      <p className="text-xs text-zinc-500">
                        Add blocks to the canvas — they will appear here
                      </p>
                    </div>
                  ) : (
                    <iframe
                      ref={iframeRef}
                      srcDoc={srcDoc}
                      title="iframe Prev"
                      sandbox="allow-scripts allow-same-origin allow-modals allow-forms"
                      className={`w-full border-0 bg-white block relative z-10 ${
                        isResizing ? "pointer-events-none" : ""
                      }`}
                      style={{
                        height: displayHeight,
                        minHeight: displayHeight,
                        opacity:
                          hasImage && isOverlayActive
                            ? previewOpacity / 100
                            : 1,
                        transition: isResizing
                          ? "opacity 0.05s ease-out"
                          : "height 0.2s ease-out, opacity 0.05s ease-out",
                      }}
                    />
                  )}
                  <BoxModelOverlay data={boxModelData} />
                </div>

                {/* Right resize handle (width) */}
                <div
                  onPointerDown={(e) => startResize("x", e)}
                  title="Drag to resize width"
                  className="absolute top-0 right-0 bottom-2.5 w-2.5 cursor-ew-resize z-30 flex items-center justify-center bg-zinc-900/70 hover:bg-indigo-600/80 transition-colors group select-none touch-none"
                >
                  <span className="w-0.5 h-8 rounded-full bg-zinc-500 group-hover:bg-white" />
                </div>

                {/* Bottom resize handle (height, double-click resets to viewport default) */}
                <div
                  onPointerDown={(e) => startResize("y", e)}
                  onDoubleClick={() => {
                    setIsFullPageHeight(false);
                    setCustomHeight(null);
                  }}
                  title="Drag to resize height (double-click to reset)"
                  className="absolute left-0 right-2.5 bottom-0 h-2.5 cursor-ns-resize z-30 flex items-center justify-center bg-zinc-900/70 hover:bg-indigo-600/80 transition-colors group select-none touch-none"
                >
                  <span className="h-0.5 w-8 rounded-full bg-zinc-500 group-hover:bg-white" />
                </div>

                {/* Bottom-right corner resize handle (width & height) */}
                <div
                  onPointerDown={(e) => startResize("xy", e)}
                  onDoubleClick={() => {
                    setIsFullPageHeight(false);
                    setCustomHeight(null);
                  }}
                  title="Drag to resize width & height"
                  className="absolute right-0 bottom-0 w-2.5 h-2.5 cursor-nwse-resize z-30 bg-zinc-800 hover:bg-indigo-500 border-t border-l border-zinc-600 transition-colors select-none touch-none"
                />

                {/* Live size badge while resizing */}
                {isResizing && (
                  <div className="absolute right-4 bottom-4 z-40 px-2 py-0.5 rounded bg-zinc-950/90 border border-indigo-500/70 text-indigo-200 font-mono text-[11px] font-bold shadow-lg pointer-events-none">
                    {effectiveWidth === "100%" ? "100%" : `${effectiveWidth}px`}{" "}
                    × {displayHeight}px
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PreviewAreaContext.Provider>
  );
}

export default PreviewArea;