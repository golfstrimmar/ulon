"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";

export const HIGHLIGHT_STYLE_ID = "plaza-highlight-style";
export const HIGHLIGHT_CSS = `
  .plaza-node-selected {
    outline: 3px solid rgba(239, 68, 68, 0.95) !important;
    outline-offset: -1px !important;
    box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.3) !important;
  }
  .plaza-node-hovered {
    outline: 2px dashed rgba(52, 211, 153, 0.95) !important;
    outline-offset: -1px !important;
    box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.35) !important;
  }
`;

const SVG_INNER_TAGS = new Set([
  "path",
  "circle",
  "rect",
  "line",
  "polyline",
  "polygon",
  "ellipse",
  "g",
  "use",
  "defs",
  "clippath",
  "mask",
  "lineargradient",
  "radialgradient",
  "stop",
]);

const SINGLE_CLICK_DELAY_MS = 240;

export interface SelectionPayload {
  key?: string | null;
  className?: string;
  tag?: string;
  text?: string;
}

interface UsePreviewHighlightOptions {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  srcDoc: string;
  isInspectMode?: boolean;
}

function queryByNodeKey(doc: Document, key: string): Element | null {
  try {
    return doc.querySelector(`[data-node-key="${CSS.escape(key)}"]`);
  } catch {
    try {
      return doc.querySelector(`[data-node-key="${key}"]`);
    } catch {
      return null;
    }
  }
}

function resolveTargetNodeElement(
  rawTarget: HTMLElement,
  forDelete: boolean,
): Element {
  let nodeEl: Element =
    rawTarget.closest("[data-node-key]") || (rawTarget as Element);

  const tag = nodeEl.tagName.toLowerCase();
  if (SVG_INNER_TAGS.has(tag)) {
    const svgOwner = nodeEl.closest("svg[data-node-key]");
    if (svgOwner) {
      nodeEl = svgOwner;
    }
  }

  if (forDelete && nodeEl.tagName.toLowerCase() === "svg") {
    const parent = nodeEl.parentElement;
    if (
      parent &&
      parent.tagName.toLowerCase() === "i" &&
      parent.hasAttribute("data-node-key") &&
      parent.children.length === 1
    ) {
      nodeEl = parent;
    }
  }

  return nodeEl;
}

function buildNodePayload(nodeEl: Element): SelectionPayload {
  const rawClass = nodeEl.getAttribute("class") || "";
  const cleanClass = rawClass
    .split(/\s+/)
    .filter(
      (c) =>
        Boolean(c) && c !== "plaza-node-selected" && c !== "plaza-node-hovered",
    )
    .join(" ");

  return {
    key: nodeEl.getAttribute("data-node-key") || null,
    tag: nodeEl.tagName.toLowerCase(),
    className: cleanClass,
    text: nodeEl.textContent?.trim() || "",
  };
}

function scrollToAnchorInIframe(doc: Document, rawHref: string): void {
  const rawId = rawHref.slice(1);
  let targetId = rawId;
  try {
    targetId = decodeURIComponent(rawId);
  } catch {}

  if (!targetId || targetId === "!") {
    return;
  }

  let anchorEl: Element | null = doc.getElementById(targetId);
  if (!anchorEl) {
    try {
      anchorEl = doc.querySelector(`[name="${CSS.escape(targetId)}"]`);
    } catch {
      anchorEl = null;
    }
  }

  if (anchorEl) {
    anchorEl.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  if (targetId === "top") {
    doc.defaultView?.scrollTo({ top: 0, behavior: "smooth" });
  }
}

export function usePreviewHighlight({
  iframeRef,
  srcDoc,
  isInspectMode = false,
}: UsePreviewHighlightOptions) {
  const [activeSelection, setActiveSelection] =
    useState<SelectionPayload | null>(null);
  const activeSelectionRef = useRef<SelectionPayload | null>(null);
  activeSelectionRef.current = activeSelection;

  const isInspectModeRef = useRef<boolean>(isInspectMode);
  isInspectModeRef.current = isInspectMode;

  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
        clickTimeoutRef.current = null;
      }
    };
  }, []);

  const ensureStylesInjected = useCallback((doc: Document) => {
    if (!doc.getElementById(HIGHLIGHT_STYLE_ID)) {
      const styleEl = doc.createElement("style");
      styleEl.id = HIGHLIGHT_STYLE_ID;
      styleEl.textContent = HIGHLIGHT_CSS;
      (doc.head || doc.body).appendChild(styleEl);
    }
  }, []);

  const applyHighlight = useCallback(
    (payload: SelectionPayload | null) => {
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (!doc || !doc.body) return;

      ensureStylesInjected(doc);

      doc.querySelectorAll(".plaza-node-selected").forEach((el) => {
        el.classList.remove("plaza-node-selected");
      });

      if (!payload) return;

      let targetEl: Element | null = null;
      if (payload.key) {
        targetEl = queryByNodeKey(doc, payload.key);
      }

      if (!targetEl && payload.className) {
        const classes = payload.className
          .trim()
          .split(/\s+/)
          .map((c) => c.replace(/^\./, "").trim())
          .filter(Boolean);

        if (classes.length > 0) {
          const selector = `${payload.tag || ""}.${classes[0]}`.trim();
          try {
            const candidates = Array.from(doc.querySelectorAll(selector));
            if (candidates.length === 1) {
              targetEl = candidates[0];
            } else if (candidates.length > 1) {
              targetEl =
                candidates.find((el) =>
                  payload.text
                    ? el.textContent?.trim().includes(payload.text.trim())
                    : false,
                ) || candidates[0];
            }
          } catch {}
        }
      }

      if (targetEl) {
        targetEl.classList.add("plaza-node-selected");
      }
    },
    [iframeRef, ensureStylesInjected],
  );

  // 🔹 Синхронизация зеленой пунктирной рамки ховера на ноде в iframe
  useEffect(() => {
    const handlePlazaNodeHovered = (event: Event) => {
      const customEvent = event as CustomEvent<string | null>;
      const key = customEvent.detail;
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      if (!doc || !doc.body) return;

      ensureStylesInjected(doc);

      doc.querySelectorAll(".plaza-node-hovered").forEach((el) => {
        el.classList.remove("plaza-node-hovered");
      });

      if (!key) return;

      const targetEl = queryByNodeKey(doc, key);
      if (targetEl) {
        targetEl.classList.add("plaza-node-hovered");
      }
    };

    window.addEventListener("plaza-node-hovered", handlePlazaNodeHovered);
    return () => {
      window.removeEventListener("plaza-node-hovered", handlePlazaNodeHovered);
    };
  }, [iframeRef, ensureStylesInjected]);

  // Selection sync from canvas/modal
  useEffect(() => {
    const handleNodeSelected = (e: CustomEvent<SelectionPayload>) => {
      setActiveSelection(e.detail || null);
      applyHighlight(e.detail || null);
    };

    const handleNodeDeselected = () => {
      setActiveSelection(null);
      applyHighlight(null);
    };

    window.addEventListener(
      "plaza-node-selected",
      handleNodeSelected as EventListener,
    );
    window.addEventListener("plaza-node-deselected", handleNodeDeselected);

    return () => {
      window.removeEventListener(
        "plaza-node-selected",
        handleNodeSelected as EventListener,
      );
      window.removeEventListener("plaza-node-deselected", handleNodeDeselected);
    };
  }, [applyHighlight]);

  useEffect(() => {
    applyHighlight(activeSelectionRef.current);
  }, [srcDoc, applyHighlight]);

  // Iframe click, submit & double-click interceptor
  const initHighlighting = useCallback(
    (doc: Document) => {
      applyHighlight(activeSelectionRef.current);

      const handleDocClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement | null;
        if (!target || target === doc.body || target === doc.documentElement) {
          return;
        }

        // В режиме Interact обычные клики работают нативно, но блокируем уход srcdoc-iframe на родительский URL (/plaza)
        if (!isInspectModeRef.current && !e.altKey) {
          const linkEl = target.closest("a[href]") as HTMLAnchorElement | null;
          if (linkEl) {
            const rawHref = (linkEl.getAttribute("href") || "").trim();
            if (/^(?:mailto:|tel:)/i.test(rawHref)) {
              return;
            }

            const alreadyPrevented = e.defaultPrevented;
            e.preventDefault();

            if (rawHref.startsWith("#")) {
              if (!alreadyPrevented) {
                scrollToAnchorInIframe(doc, rawHref);
              }
              return;
            }

            if (
              /^https?:\/\//i.test(rawHref) &&
              linkEl.getAttribute("target") === "_blank"
            ) {
              window.open(rawHref, "_blank", "noopener,noreferrer");
            }
          }
          return;
        }

        const isFormInteractive =
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "LABEL" ||
          Boolean(target.closest("label"));

        if (!isFormInteractive || e.altKey) {
          e.preventDefault();
        }
        e.stopPropagation();

        if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
          clickTimeoutRef.current = null;
        }

        if (e.detail >= 2 && isInspectModeRef.current) {
          return;
        }

        const nodeEl = resolveTargetNodeElement(target, false);
        const payload = buildNodePayload(nodeEl);

        const selectNow = () => {
          doc.querySelectorAll(".plaza-node-hovered").forEach((el) => {
            el.classList.remove("plaza-node-hovered");
          });

          setActiveSelection(payload);
          applyHighlight(payload);

          window.dispatchEvent(
            new CustomEvent("plaza-node-selected", { detail: payload }),
          );
        };

        if (e.altKey && !isInspectModeRef.current) {
          selectNow();
          return;
        }

        clickTimeoutRef.current = setTimeout(() => {
          clickTimeoutRef.current = null;
          selectNow();
        }, SINGLE_CLICK_DELAY_MS);
      };

      const handleDocSubmit = (e: Event) => {
        if (!isInspectModeRef.current) {
          e.preventDefault();
        }
      };

      const handleDocDblClick = (e: MouseEvent) => {
        if (!isInspectModeRef.current) {
          return;
        }

        if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
          clickTimeoutRef.current = null;
        }

        const target = e.target as HTMLElement | null;
        if (!target || target === doc.body || target === doc.documentElement) {
          return;
        }

        const isEditableControl =
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable;

        if (isEditableControl) {
          return;
        }

        const storeState = useCanvasStore.getState();
        if (storeState.isArmingMarker || storeState.isTemplateMode) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();

        try {
          doc.getSelection()?.removeAllRanges();
        } catch {}

        const nodeEl = resolveTargetNodeElement(target, true);
        if (nodeEl === doc.body || nodeEl === doc.documentElement) {
          return;
        }

        const payload = buildNodePayload(nodeEl);

        doc.querySelectorAll(".plaza-node-hovered").forEach((el) => {
          el.classList.remove("plaza-node-hovered");
        });

        window.dispatchEvent(
          new CustomEvent("plaza-node-deleted", { detail: payload }),
        );
      };

      doc.addEventListener("click", handleDocClick);
      doc.addEventListener("submit", handleDocSubmit);
      doc.addEventListener("dblclick", handleDocDblClick);
      return () => {
        if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
          clickTimeoutRef.current = null;
        }
        doc.removeEventListener("click", handleDocClick);
        doc.removeEventListener("submit", handleDocSubmit);
        doc.removeEventListener("dblclick", handleDocDblClick);
      };
    },
    [applyHighlight],
  );

  const clearSelection = useCallback(() => {
    setActiveSelection(null);
    applyHighlight(null);
  }, [applyHighlight]);

  return {
    initHighlighting,
    clearSelection,
    activeSelection,
  };
}