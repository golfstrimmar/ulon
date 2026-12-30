"use client";

import { useEffect, type RefObject } from "react";

const SPACE_WHEEL_PIXEL_MULTIPLIER = 1.5;
const SPACE_WHEEL_LINE_PX = 24;
const SPACE_WHEEL_PAGE_RATIO = 0.85;
const MIN_PAGE_SCROLL_PX = 200;

export interface WheelDeltaInput {
  deltaX: number;
  deltaY: number;
  deltaMode: number;
  clientWidth: number;
}

export interface ElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  closest?: (selector: string) => unknown;
}

export function isSpaceKeyEvent(e: { code?: string; key?: string }): boolean {
  return e.code === "Space" || e.key === " ";
}

export function isEditableElementLike(el: ElementLike | null | undefined): boolean {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = (el.tagName || "").toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  if (typeof el.closest === "function") {
    return Boolean(el.closest(".monaco-editor, [contenteditable='true']"));
  }
  return false;
}

export function isInteractiveControlLike(
  el: ElementLike | null | undefined,
): boolean {
  if (!el) return false;
  const tag = (el.tagName || "").toUpperCase();
  if (tag === "BUTTON" || tag === "A" || tag === "SUMMARY") {
    return true;
  }
  if (typeof el.closest === "function") {
    return Boolean(el.closest("button, a, summary, [role='button']"));
  }
  return false;
}

export function isInsideDialogLike(el: ElementLike | null | undefined): boolean {
  if (!el || typeof el.closest !== "function") return false;
  return Boolean(el.closest("[role='dialog'], [data-modal]"));
}

/**
 * Converts a mouse-wheel / trackpad event into a horizontal pixel delta.
 * Prefers vertical wheel delta (standard mouse wheel) and falls back to horizontal delta.
 */
export function computeHorizontalWheelDelta({
  deltaX,
  deltaY,
  deltaMode,
  clientWidth,
}: WheelDeltaInput): number {
  const raw = Math.abs(deltaY) >= Math.abs(deltaX) ? deltaY : deltaX;
  if (!Number.isFinite(raw) || raw === 0) return 0;

  // 0: DOM_DELTA_PIXEL, 1: DOM_DELTA_LINE, 2: DOM_DELTA_PAGE
  if (deltaMode === 1) {
    return raw * SPACE_WHEEL_LINE_PX;
  }
  if (deltaMode === 2) {
    const pageStep = Math.max(
      MIN_PAGE_SCROLL_PX,
      clientWidth * SPACE_WHEEL_PAGE_RATIO,
    );
    return raw * pageStep;
  }
  return raw * SPACE_WHEEL_PIXEL_MULTIPLIER;
}

export function computeNextScrollLeft(
  currentScrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
  delta: number,
): number {
  const maxScrollLeft = Math.max(0, scrollWidth - clientWidth);
  if (maxScrollLeft <= 0) return 0;
  return Math.min(maxScrollLeft, Math.max(0, currentScrollLeft + delta));
}

// Shared ref-counted Space key state across all mounted TopScrollbarPane instances
let mountedPaneCount = 0;
let spacePressed = false;
let cleanupGlobalListeners: (() => void) | null = null;

function isHoveringSelector(selector: string): boolean {
  if (typeof document === "undefined") return false;
  try {
    return Boolean(document.querySelector(`${selector}:hover`));
  } catch {
    return false;
  }
}

function attachGlobalSpaceListeners() {
  if (cleanupGlobalListeners || typeof window === "undefined") return;

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isSpaceKeyEvent(e)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) {
      spacePressed = false;
      return;
    }

    const target = e.target as HTMLElement | null;
    const active = document.activeElement as HTMLElement | null;

    if (isEditableElementLike(target) || isEditableElementLike(active)) {
      spacePressed = false;
      return;
    }

    const hoveringPane =
      isHoveringSelector("[data-space-scroll-pane]") ||
      isHoveringSelector(".plaza-inner");
    const hoveringWorkspace =
      hoveringPane || isHoveringSelector(".plaza-workspace");

    if (
      (isInsideDialogLike(target) || isInsideDialogLike(active)) &&
      !hoveringWorkspace
    ) {
      return;
    }

    // Preserve Space-to-click on focused buttons/links unless pointer is actively over the tree pane
    if (
      (isInteractiveControlLike(target) || isInteractiveControlLike(active)) &&
      !hoveringPane
    ) {
      return;
    }

    spacePressed = true;
    if (hoveringWorkspace) {
      e.preventDefault();
    }
  };

  const handleKeyUp = (e: KeyboardEvent) => {
    if (!isSpaceKeyEvent(e)) return;
    const wasPressed = spacePressed;
    spacePressed = false;

    if (wasPressed && isHoveringSelector(".plaza-workspace")) {
      const target = e.target as HTMLElement | null;
      const active = document.activeElement as HTMLElement | null;
      if (!isEditableElementLike(target) && !isEditableElementLike(active)) {
        e.preventDefault();
      }
    }
  };

  const resetSpace = () => {
    spacePressed = false;
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState !== "visible") {
      spacePressed = false;
    }
  };

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", resetSpace);
  document.addEventListener("visibilitychange", handleVisibilityChange);

  cleanupGlobalListeners = () => {
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    window.removeEventListener("blur", resetSpace);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    spacePressed = false;
    cleanupGlobalListeners = null;
  };
}

/**
 * Enables horizontal scrolling with `Space + Mouse Wheel` on a scrollable pane.
 */
export function useSpaceWheelHorizontalScroll(
  paneRef: RefObject<HTMLDivElement | null>,
  contentRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    mountedPaneCount += 1;
    if (mountedPaneCount === 1) {
      attachGlobalSpaceListeners();
    }

    const paneEl = paneRef.current;
    if (!paneEl) {
      return () => {
        mountedPaneCount = Math.max(0, mountedPaneCount - 1);
        if (mountedPaneCount === 0) {
          cleanupGlobalListeners?.();
        }
      };
    }

    const handleWheel = (e: WheelEvent) => {
      if (!spacePressed) return;
      if (e.ctrlKey || e.metaKey) return;

      const target = e.target as HTMLElement | null;
      if (isEditableElementLike(target)) return;

      const contentEl = contentRef.current;
      if (!contentEl) return;

      const delta = computeHorizontalWheelDelta({
        deltaX: e.deltaX,
        deltaY: e.deltaY,
        deltaMode: e.deltaMode,
        clientWidth: contentEl.clientWidth,
      });

      if (delta === 0) return;

      e.preventDefault();

      const nextLeft = computeNextScrollLeft(
        contentEl.scrollLeft,
        contentEl.scrollWidth,
        contentEl.clientWidth,
        delta,
      );

      if (nextLeft !== contentEl.scrollLeft) {
        contentEl.scrollLeft = nextLeft;
      }
    };

    paneEl.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      paneEl.removeEventListener("wheel", handleWheel);
      mountedPaneCount = Math.max(0, mountedPaneCount - 1);
      if (mountedPaneCount === 0) {
        cleanupGlobalListeners?.();
      }
    };
  }, [paneRef, contentRef]);
}
