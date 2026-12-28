"use client";

import { useState, useEffect, useCallback, useRef } from "react";

interface UsePreviewHeightOptions {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  isEmpty: boolean;
  overlayImage?: string | null;
  hasImage?: boolean;
  isOverlayActive?: boolean;
  overlayHeight?: number;
  offsetY?: number;
}

export function usePreviewHeight({
  isEmpty,
  overlayImage,
  hasImage,
  isOverlayActive = true,
  overlayHeight,
  offsetY = 0,
}: UsePreviewHeightOptions) {
  const [iframeHeight, setIframeHeight] = useState(140);
  const [iframeScrollY, setIframeScrollY] = useState(0);
  const [naturalImgHeight, setNaturalImgHeight] = useState<number>(0);
  const cleanupRef = useRef<(() => void) | null>(null);

  // Measure prototype reference natural height
  useEffect(() => {
    if (!overlayImage) {
      setNaturalImgHeight(0);
      return;
    }
    const img = new Image();
    img.onload = () => {
      setNaturalImgHeight(img.naturalHeight);
    };
    img.src = overlayImage;
  }, [overlayImage]);

  const activeImageHeight = overlayHeight || naturalImgHeight;

  // Calculate prototype target height with buffer (used in full-page / trace modes)
  const isOverlayOn = hasImage && isOverlayActive;
  const prototypeHeight =
    isOverlayOn && activeImageHeight > 0
      ? activeImageHeight + Math.max(0, offsetY) + 80
      : null;

  const contentHeight = isEmpty ? 140 : iframeHeight;
  const effectiveHeight = prototypeHeight
    ? Math.max(contentHeight, prototypeHeight)
    : contentHeight;

  // Reset when workspace is emptied
  useEffect(() => {
    if (isEmpty) {
      setIframeHeight(140);
      setIframeScrollY(0);
    }
  }, [isEmpty]);

  // Height & scroll measurement observer runner
  const initHeightMeasurement = useCallback((doc: Document) => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }

    const update = () => {
      if (!doc.body || !doc.documentElement) return;
      const win = doc.defaultView;
      if (!win) return;

      const children = Array.from(doc.body.children).filter(
        (el) =>
          !["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName),
      );

      if (children.length === 0) {
        setIframeHeight(140);
        return;
      }

      let maxBottom = 0;
      const scrollY = win.scrollY || doc.documentElement.scrollTop || 0;

      children.forEach((child) => {
        if (
          child.id === "ulon-global-site-bg" ||
          child.hasAttribute("data-scroll-progress")
        ) {
          return;
        }
        const style = win.getComputedStyle(child);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          style.position === "fixed"
        ) {
          return;
        }

        const rect = child.getBoundingClientRect();
        const marginBottom = parseFloat(style.marginBottom) || 0;
        const bottom = rect.bottom + scrollY + marginBottom;

        if (bottom > maxBottom) {
          maxBottom = bottom;
        }
      });

      const bodyPaddingBottom =
        parseFloat(win.getComputedStyle(doc.body).paddingBottom) || 0;

      const finalHeight = Math.max(
        140,
        Math.ceil(maxBottom + bodyPaddingBottom + 40),
      );

      setIframeHeight((prev) => (prev !== finalHeight ? finalHeight : prev));
    };

    const updateScroll = () => {
      const win = doc.defaultView;
      if (!win) return;
      const nextScrollY = Math.round(
        win.scrollY || doc.documentElement.scrollTop || 0,
      );
      setIframeScrollY((prev) => (prev !== nextScrollY ? nextScrollY : prev));
    };

    update();
    updateScroll();

    const win = doc.defaultView;
    win?.addEventListener("scroll", updateScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(update);
    });
    resizeObserver.observe(doc.body);

    const isMotionOnlyMutation = (mutation: MutationRecord): boolean => {
      if (mutation.type !== "attributes") return false;
      const target = mutation.target;
      if (target.nodeType !== 1) return false;
      const el = target as Element;
      const attr = mutation.attributeName;
      if (
        attr === "data-anim-state" ||
        attr === "data-scrolled" ||
        attr === "data-countup-done" ||
        attr === "data-ulon-motion"
      ) {
        return true;
      }
      if (
        attr === "style" &&
        (el.hasAttribute("data-parallax") ||
          el.hasAttribute("data-scroll-progress") ||
          el.closest("#ulon-global-site-bg") !== null)
      ) {
        return true;
      }
      return false;
    };

    const mutationObserver = new MutationObserver((mutations) => {
      if (mutations.every(isMotionOnlyMutation)) return;
      requestAnimationFrame(update);
    });
    mutationObserver.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
    });

    const images = doc.querySelectorAll("img");
    images.forEach((img) => {
      if (!img.complete) {
        img.addEventListener("load", update, { once: true });
        img.addEventListener("error", update, { once: true });
      }
    });

    if (doc.fonts) {
      doc.fonts.ready.then(update).catch(() => {});
    }

    const handleLiveStyle = () => requestAnimationFrame(update);
    window.addEventListener("plaza-styles-updated", handleLiveStyle);
    window.addEventListener("plaza-live-style", handleLiveStyle);

    cleanupRef.current = () => {
      win?.removeEventListener("scroll", updateScroll);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("plaza-styles-updated", handleLiveStyle);
      window.removeEventListener("plaza-live-style", handleLiveStyle);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
      }
    };
  }, []);

  return {
    effectiveHeight,
    contentHeight,
    iframeScrollY,
    initHeightMeasurement,
    setNaturalImgHeight,
  };
}