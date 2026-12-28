"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import type { PreviewDevice } from "./previewPrimitives";

/**
 * Scales a virtual 1040px (desktop) or 320px (mobile) stage proportionally
 * to fit the available container width using ResizeObserver.
 */
export function ScaledStageFrame({
  device,
  theme,
  initialOuterWidth = 360,
  initialInnerHeight = 240,
  minScale = 0.18,
  minHeight = 36,
  watchKey,
  children,
}: {
  device: PreviewDevice;
  theme: ThemeMapping;
  initialOuterWidth?: number;
  initialInnerHeight?: number;
  minScale?: number;
  minHeight?: number;
  watchKey: unknown;
  children: React.ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const virtualWidth = device === "mobile" ? 320 : 1040;
  const [outerWidth, setOuterWidth] = useState(initialOuterWidth);
  const [innerHeight, setInnerHeight] = useState(initialInnerHeight);

  useEffect(() => {
    const outerEl = outerRef.current;
    const innerEl = innerRef.current;
    if (!outerEl || !innerEl || typeof ResizeObserver === "undefined") return;
    const update = () => {
      if (outerEl.clientWidth > 0) setOuterWidth(outerEl.clientWidth);
      const ih = innerEl.scrollHeight || innerEl.offsetHeight;
      if (ih > 0) setInnerHeight(ih);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outerEl);
    ro.observe(innerEl);
    return () => ro.disconnect();
  }, [watchKey, device, theme]);

  const fillDesktopWidth = device === "desktop" && outerWidth >= virtualWidth;
  const scale = fillDesktopWidth
    ? 1
    : Math.min(1, Math.max(minScale, outerWidth / virtualWidth));
  const scaledHeight = Math.max(minHeight, Math.round(innerHeight * scale));

  return (
    <div
      ref={outerRef}
      className="relative w-full overflow-hidden"
      style={{ height: `${scaledHeight}px` }}
    >
      <div
        ref={innerRef}
        style={{
          width: fillDesktopWidth ? "100%" : `${virtualWidth}px`,
          transform: fillDesktopWidth ? "none" : `scale(${scale})`,
          transformOrigin: "top left",
          backgroundColor: theme.colors.bg,
          color: theme.colors.text,
          fontFamily: theme.typography.fontBody,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function DeviceToggle({
  device,
  onChange,
  compact = false,
}: {
  device: PreviewDevice;
  onChange: (device: PreviewDevice) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex rounded-lg border border-white/10 bg-black/40 p-0.5 ${
        compact ? "text-[10px]" : "text-xs"
      }`}
    >
      <button
        type="button"
        onClick={() => onChange("desktop")}
        title="Desktop (1040px)"
        className={`rounded cursor-pointer transition ${
          compact ? "px-1.5 py-0.5" : "px-2.5 py-1"
        } ${
          device === "desktop"
            ? "bg-indigo-500 text-white font-semibold"
            : "text-slate-400 hover:text-white"
        }`}
      >
        {compact ? "🖥" : "🖥 Desktop"}
      </button>
      <button
        type="button"
        onClick={() => onChange("mobile")}
        title="Mobile (320px)"
        className={`rounded cursor-pointer transition ${
          compact ? "px-1.5 py-0.5" : "px-2.5 py-1"
        } ${
          device === "mobile"
            ? "bg-indigo-500 text-white font-semibold"
            : "text-slate-400 hover:text-white"
        }`}
      >
        {compact ? "📱" : "📱 Mobile"}
      </button>
    </div>
  );
}

export function PreviewZoomModal({
  open,
  onClose,
  title,
  themeName,
  device,
  onDeviceChange,
  const fillDesktopWidth = device === "desktop" && outerWidth >= virtualWidth;
  const scale = fillDesktopWidth
    ? 1
    : Math.min(1, Math.max(minScale, outerWidth / virtualWidth));
  const scaledHeight = Math.max(minHeight, Math.round(innerHeight * scale));

  return (
    <div
      ref={outerRef}
      className="relative w-full overflow-hidden"
      style={{ height: `${scaledHeight}px` }}
    >
      <div
        ref={innerRef}
        style={{
          width: fillDesktopWidth ? maxWidthClass = "max-w-[96vw]",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  themeName: string;
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[10000] overflow-y-auto bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={onClose}
        className="flex min-h-full w-full items-start justify-center"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full ${maxWidthClass} flex flex-col rounded-2xl border border-white/15 bg-[#0d111a] shadow-2xl overflow-hidden`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-white">{title}</span>
              <span className="rounded border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[11px] text-indigo-200">
                Тема: {themeName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <DeviceToggle device={device} onChange={onDeviceChange} />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Закрыть (Esc)
              </button>
            </div>
          </div>
          <div className="p-6 bg-[#060910]">
            <div
              className={`mx-auto overflow-hidden rounded-xl border border-white/15 shadow-2xl ${
                const fillDesktopWidth = device === "desktop" && outerWidth >= virtualWidth;
  const scale = fillDesktopWidth
    ? 1
    : Math.min(1, Math.max(minScale, outerWidth / virtualWidth));
  const scaledHeight = Math.max(minHeight, Math.round(innerHeight * scale));

  return (
    <div
      ref={outerRef}
      className="relative w-full overflow-hidden"
      style={{ height: `${scaledHeight}px` }}
    >
      <div
        ref={innerRef}
        style={{
          width: fillDesktopWidth ? device === "mobile" ? "w-[360px] max-w-full" : "w-full"
              }`}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}