"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { usePreviewResize } from "@/app/plaza/components/PreviewArea/hooks/usePreviewResize";
import { DEVICE_PRESETS } from "@/app/plaza/components/PreviewArea/types/breakpoints";

interface ExportPreviewProps {
  previewDoc: string;
}

const BREAKPOINTS = [
  { label: "Full", width: "100%", icon: "🖥" },
  { label: "1280", width: "1280px", icon: "💻" },
  { label: "1024", width: "1024px", icon: "🖥" },
  { label: "768",  width: "768px",  icon: "📱" },
  { label: "375",  width: "375px",  icon: "📲" },
] as const;

type BpLabel = (typeof BREAKPOINTS)[number]["label"] | "Custom";

export default function ExportPreview({ previewDoc }: ExportPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const viewportFrameRef = useRef<HTMLDivElement>(null);
  const screenContainerRef = useRef<HTMLDivElement>(null);

  const [activeWidth, setActiveWidth] = useState<BpLabel>("Full");
  const [customWidth, setCustomWidthState] = useState<number | null>(null);
  const [customHeight, setCustomHeightState] = useState<number | null>(null);
  const [iframeHeight, setIframeHeight] = useState(600);

  const setCustomWidth = useCallback((w: number) => {
    setActiveWidth("Custom");
    setCustomWidthState(Math.max(240, Math.round(w)));
  }, []);

  const setCustomHeight = useCallback((h: number | null) => {
    setCustomHeightState(h === null ? null : Math.max(200, Math.round(h)));
  }, []);

  const { isResizing, startResize } = usePreviewResize({
    viewportFrameRef: screenContainerRef,
    screenContainerRef,
    setCustomWidth,
    setCustomHeight,
  });

  // При изменении previewDoc обновляем srcDoc без перемонтирования
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      const doc = iframe.contentDocument;
      if (doc?.body) {
        const h = doc.body.scrollHeight;
        if (h > 0) setIframeHeight(Math.max(400, h));
      }
    };

    iframe.addEventListener("load", handleLoad);
    return () => iframe.removeEventListener("load", handleLoad);
  }, []);

  const bp = BREAKPOINTS.find((b) => b.label === activeWidth);
  const isFullWidth = activeWidth === "Full";
  const effectiveWidthStyle =
    activeWidth === "Custom" && customWidth !== null
      ? `${customWidth}px`
      : bp?.width ?? "100%";
  const effectiveWidthLabel =
    activeWidth === "Custom" && customWidth !== null
      ? `${customWidth}px`
      : bp?.width ?? "100%";
  const displayHeight = customHeight ?? iframeHeight;

  const activeDeviceId =
    activeWidth === "Custom" && customWidth !== null && customHeight !== null
      ? (DEVICE_PRESETS.find(
          (d) => d.width === customWidth && d.height === customHeight,
        )?.id ?? "")
      : "";

  const handleDeviceSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const device = DEVICE_PRESETS.find((d) => d.id === e.target.value);
    if (!device) return;
    setCustomWidth(device.width);
    setCustomHeight(device.height);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Мини-тулбар */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 bg-zinc-900/60 shrink-0">
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-300">
          <span className="text-green-400 font-bold">●</span>
          <span className="text-zinc-500">Live preview of production build</span>
        </div>

        {/* Breakpoint switcher */}
        <div className="flex items-center gap-1">
          {BREAKPOINTS.map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={() => {
                setActiveWidth(b.label);
                setCustomWidthState(null);
                setCustomHeightState(null);
              }}
              className={`text-[10px] font-mono px-2 py-1 rounded border transition cursor-pointer ${
                activeWidth === b.label
                  ? "bg-indigo-600/30 border-indigo-500/60 text-indigo-300"
                  : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {b.icon} {b.label}
            </button>
          ))}
          <select
            value={activeDeviceId}
            onChange={handleDeviceSelect}
            title="Popular device presets"
            aria-label="Popular device presets"
            className={`text-[10px] font-mono px-2 py-1 rounded border transition cursor-pointer focus:outline-none focus:border-indigo-500 ${
              activeDeviceId
                ? "bg-indigo-600/30 border-indigo-500/60 text-indigo-300"
                : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <option value="" disabled className="bg-zinc-900 text-zinc-400">
              📱 Devices
            </option>
            {DEVICE_PRESETS.map((d) => (
              <option key={d.id} value={d.id} className="bg-zinc-900 text-zinc-100">
                {d.name}
              </option>
            ))}
          </select>
          {activeWidth === "Custom" && customWidth !== null && !activeDeviceId && (
            <span className="text-[10px] font-mono px-2 py-1 rounded border bg-indigo-600/30 border-indigo-500/60 text-indigo-300">
              ⚙ {customWidth}px
            </span>
          )}
        </div>
      </div>

      {/* Iframe container */}
      <div className="flex-1 overflow-auto bg-zinc-950/90 p-3 flex flex-col items-center">
        <div
          ref={viewportFrameRef}
          className={`relative bg-white pb-2.5 pr-2.5 shadow-2xl rounded-lg border border-zinc-700/70 ring-1 ring-zinc-800 shrink-0 box-content ${
            isResizing ? "" : "transition-[width] duration-200 ease-out"
          }`}
          style={{
            width: isFullWidth ? "calc(100% - 12px)" : effectiveWidthStyle,
            maxWidth: isFullWidth ? "none" : effectiveWidthStyle,
          }}
        >
          <div
            ref={screenContainerRef}
            className={`relative w-full bg-white overflow-hidden ${
              isResizing ? "" : "transition-[height] duration-200 ease-out"
            }`}
            style={{
              height: `${displayHeight}px`,
              minHeight: `${displayHeight}px`,
            }}
          >
            <iframe
              ref={iframeRef}
              srcDoc={previewDoc}
              title="Production Preview"
              sandbox="allow-scripts allow-same-origin"
              className={`w-full border-0 block bg-white ${
                isResizing ? "pointer-events-none" : ""
              }`}
              style={{
                height: `${displayHeight}px`,
                minHeight: `${displayHeight}px`,
                transition: isResizing ? "none" : "height 0.2s ease-out",
              }}
            />
          </div>

          {/* Right resize handle (width) */}
          <div
            onPointerDown={(e) => startResize("x", e)}
            title="Drag to resize width"
            className="absolute top-0 right-0 bottom-2.5 w-2.5 cursor-ew-resize z-30 flex items-center justify-center bg-zinc-900/70 hover:bg-indigo-600/80 transition-colors group select-none touch-none"
          >
            <span className="w-0.5 h-8 rounded-full bg-zinc-500 group-hover:bg-white" />
          </div>

          {/* Bottom resize handle (height, double-click resets to auto) */}
          <div
            onPointerDown={(e) => startResize("y", e)}
            onDoubleClick={() => setCustomHeight(null)}
            title="Drag to resize height (double-click for auto)"
            className="absolute left-0 right-2.5 bottom-0 h-2.5 cursor-ns-resize z-30 flex items-center justify-center bg-zinc-900/70 hover:bg-indigo-600/80 transition-colors group select-none touch-none"
          >
            <span className="h-0.5 w-8 rounded-full bg-zinc-500 group-hover:bg-white" />
          </div>

          {/* Bottom-right corner resize handle (width & height) */}
          <div
            onPointerDown={(e) => startResize("xy", e)}
            onDoubleClick={() => setCustomHeight(null)}
            title="Drag to resize width & height"
            className="absolute right-0 bottom-0 w-2.5 h-2.5 cursor-nwse-resize z-30 bg-zinc-800 hover:bg-indigo-500 border-t border-l border-zinc-600 transition-colors select-none touch-none"
          />

          {/* Live size badge while resizing */}
          {isResizing && (
            <div className="absolute right-4 bottom-4 z-40 px-2 py-0.5 rounded bg-zinc-950/90 border border-indigo-500/70 text-indigo-200 font-mono text-[11px] font-bold shadow-lg pointer-events-none">
              {effectiveWidthLabel} × {displayHeight}px
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
