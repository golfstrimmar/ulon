"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  createContext,
  useContext,
} from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  getHtmlJson,
  getGlobalScss,
  getScriptsJs,
  getFontsSettings,
} from "@/store/htmlStorage";
import { getColorVariables } from "@/store/figmaColorStorage";
import {
  DB_KEY,
  renderTree,
  extractFontFamilies,
  buildDocument,
  addFont,
  removeFont,
  toggleDefaultFont,
} from "@/app/plaza/components/PreviewArea/models/previewModel";
import {
  resolvePreviewNodes,
  normalizeColorVars,
  compileScssWithColors,
  buildRootColorTokensText,
  injectStyleTag,
  injectBundleScripts,
} from "@/app/plaza/components/PreviewArea/models/previewAreaUtils";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";

export function usePreviewAreaProviderState() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const currentBodyHtmlRef = useRef<string>("");
  const latestFullNodesRef = useRef<HtmlNode[]>([]);
  const isInitializedRef = useRef<boolean>(false);

  const currentJson = useCanvasStore((s) => s.currentJson);
  const collapsedKeys = useCanvasStore((s) => s.collapsedKeys);
  const activeSectionKey = useCanvasStore((s) => s.activeSectionKey);

  const [srcDoc, setSrcDoc] = useState<string>("");
  const [isEmpty, setIsEmpty] = useState<boolean>(true);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isFontsPanelOpen, setIsFontsPanelOpen] = useState<boolean>(false);
  const [newFontInput, setNewFontInput] = useState<string>("");

  const fontEntriesRef = useRef<string[]>([]);
  const [fontEntries, setFontEntries] = useState<string[]>([]);

  const defaultFontRef = useRef<string>("");
  const [defaultFont, setDefaultFont] = useState<string>("");

  const compiledCssRef = useRef<string>("");
  const [compiledCss, setCompiledCss] = useState<string>("");

  const scriptsJsRef = useRef<Record<string, string>>({});
  const [scriptsJs, setScriptsJs] = useState<Record<string, string>>({});

  const [currentBodyHtml, setCurrentBodyHtml] = useState<string>("");
  const colorVariablesRef = useRef<string[]>([]);

  const rebuildEntireIframe = useCallback(
    (
      bodyHtml: string,
      fonts = fontEntriesRef.current,
      defFont = defaultFontRef.current,
      css = compiledCssRef.current,
      scripts = scriptsJsRef.current,
      colors = colorVariablesRef.current,
    ) => {
      currentBodyHtmlRef.current = bodyHtml;
      setCurrentBodyHtml(bodyHtml);
      setIsEmpty(!bodyHtml.trim());
      setSrcDoc(
        buildDocument({
          bodyHtml,
          fontEntries: fonts,
          defaultFont: defFont,
          globalCss: css,
          scriptsJs: scripts,
          colorVariables: colors,
        }),
      );
    },
    [],
  );

  const applyNodesToPreview = useCallback(
    (
      fullNodes: HtmlNode[],
      collapsed: Set<string>,
      activeSection: string | null = useCanvasStore.getState().activeSectionKey,
    ) => {
      const visibleNodes = resolvePreviewNodes(
        fullNodes,
        collapsed,
        activeSection,
      );
      const nextHtml = visibleNodes.length > 0 ? renderTree(visibleNodes) : "";

      if (nextHtml === currentBodyHtmlRef.current) return;

      currentBodyHtmlRef.current = nextHtml;
      setCurrentBodyHtml(nextHtml);
      setIsEmpty(!nextHtml.trim());

      const iframeDoc = iframeRef.current?.contentDocument;
      if (iframeDoc && iframeDoc.body && nextHtml.trim()) {
        iframeDoc.body.innerHTML = nextHtml;
        const clickedKey = useCanvasStore.getState().clickedKey;
        if (clickedKey) {
          iframeDoc
            .querySelector(`[data-node-key="${CSS.escape(clickedKey)}"]`)
            ?.classList.add("plaza-node-selected");
        }
        injectBundleScripts(iframeDoc, scriptsJsRef.current);
        return;
      }

      rebuildEntireIframe(nextHtml);
    },
    [rebuildEntireIframe],
  );

  useEffect(() => {
    async function initPreview() {
      try {
        const [rawTree, dbScss, dbScripts, dbFonts, dbColors] =
          await Promise.all([
            getHtmlJson(DB_KEY).catch(() => null),
            getGlobalScss().catch(() => ""),
            getScriptsJs().catch(() => ({})),
            getFontsSettings().catch(() => ({ fonts: [], defaultFont: "" })),
            getColorVariables().catch(() => []),
          ]);

        const loadedScripts = dbScripts || {};
        const loadedFonts = dbFonts?.fonts || [];
        const loadedDefaultFont = dbFonts?.defaultFont || "";
        const loadedColors = normalizeColorVars(dbColors);

        colorVariablesRef.current = loadedColors;
        setFontEntries(loadedFonts);
        fontEntriesRef.current = loadedFonts;
        setDefaultFont(loadedDefaultFont);
        defaultFontRef.current = loadedDefaultFont;
        setScriptsJs(loadedScripts);
        scriptsJsRef.current = loadedScripts;

        const css = await compileScssWithColors(dbScss || "", loadedColors);
        setCompiledCss(css);
        compiledCssRef.current = css;

        let initialHtml = "";
        const storeNodes = useCanvasStore.getState().currentJson;
        const targetData =
          storeNodes && storeNodes.length > 0 ? storeNodes : rawTree;
        if (targetData) {
          const nodes: HtmlNode[] = Array.isArray(targetData)
            ? targetData
            : [targetData];
          latestFullNodesRef.current = nodes;
          const visibleNodes = resolvePreviewNodes(
            nodes,
            useCanvasStore.getState().collapsedKeys,
            useCanvasStore.getState().activeSectionKey,
          );
          if (visibleNodes.length > 0) {
            initialHtml = renderTree(visibleNodes);
          }
        } else {
          latestFullNodesRef.current = [];
        }

        rebuildEntireIframe(
          initialHtml,
          loadedFonts,
          loadedDefaultFont,
          css,
          loadedScripts,
          loadedColors,
        );
        isInitializedRef.current = true;
      } catch (err) {
        console.error("[usePreviewArea] IndexedDB init preview error:", err);
      }
    }

    void initPreview();
  }, [rebuildEntireIframe]);

  useEffect(() => {
    const handleTreeUpdate = (e: Event) => {
      const detail = (e as CustomEvent<any>).detail;
      const nodes: HtmlNode[] = Array.isArray(detail)
        ? detail
        : Array.isArray(detail?.nodes)
          ? detail.nodes
          : [];
      latestFullNodesRef.current = nodes;
      applyNodesToPreview(nodes, useCanvasStore.getState().collapsedKeys);
    };

    const handleCollapsedUpdate = (e: Event) => {
      const nextCollapsed =
        (e as CustomEvent<{ collapsedKeys?: Set<string> }>).detail
          ?.collapsedKeys ?? useCanvasStore.getState().collapsedKeys;
      const storeNodes = useCanvasStore.getState().currentJson;
      const fullNodes =
        storeNodes.length > 0 ? storeNodes : latestFullNodesRef.current;
      latestFullNodesRef.current = fullNodes;
      applyNodesToPreview(fullNodes, nextCollapsed);
    };

    const handleActiveSectionUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ activeSectionKey?: string | null }>)
        .detail;
      const nextActiveSectionKey =
        detail?.activeSectionKey !== undefined
          ? detail.activeSectionKey
          : useCanvasStore.getState().activeSectionKey;
      const storeNodes = useCanvasStore.getState().currentJson;
      const fullNodes =
        storeNodes.length > 0 ? storeNodes : latestFullNodesRef.current;
      latestFullNodesRef.current = fullNodes;
      applyNodesToPreview(
        fullNodes,
        useCanvasStore.getState().collapsedKeys,
        nextActiveSectionKey,
      );
    };

    window.addEventListener("plaza-tree-updated", handleTreeUpdate);
    window.addEventListener("plaza-collapsed-updated", handleCollapsedUpdate);
    window.addEventListener(
      "plaza-active-section-updated",
      handleActiveSectionUpdate,
    );

    return () => {
      window.removeEventListener("plaza-tree-updated", handleTreeUpdate);
      window.removeEventListener(
        "plaza-collapsed-updated",
        handleCollapsedUpdate,
      );
      window.removeEventListener(
        "plaza-active-section-updated",
        handleActiveSectionUpdate,
      );
    };
  }, [applyNodesToPreview]);

  useEffect(() => {
    if (!isInitializedRef.current) return;
    const fullNodes =
      currentJson.length > 0 ? currentJson : latestFullNodesRef.current;
    applyNodesToPreview(fullNodes, collapsedKeys, activeSectionKey);
  }, [currentJson, collapsedKeys, activeSectionKey, applyNodesToPreview]);

  useEffect(() => {
    const handleStylesUpdate = async (e: Event) => {
      const detail = (e as CustomEvent<string | Record<string, string>>).detail;
      const rawScss =
        typeof detail === "string"
          ? detail
          : detail && typeof detail === "object"
            ? Object.values(detail).join("\n\n")
            : "";

      const css = await compileScssWithColors(
        rawScss,
        colorVariablesRef.current,
      );
      setCompiledCss(css);
      compiledCssRef.current = css;

      const iframeDoc = iframeRef.current?.contentDocument;
      if (iframeDoc && iframeDoc.head) {
        injectStyleTag(iframeDoc, "compiled-classes-styles", css);
        iframeDoc.getElementById("__plaza_live_quick_style__")?.remove();
        document.getElementById("__plaza_live_quick_style__")?.remove();
        return;
      }

      rebuildEntireIframe(
        currentBodyHtmlRef.current,
        undefined,
        undefined,
        css,
      );
    };

    const handleColorsUpdate = async (e: Event) => {
      const detail = (e as CustomEvent<any>).detail;
      const rawColors =
        detail !== undefined
          ? detail
          : await getColorVariables().catch(() => []);
      const normalizedColors = normalizeColorVars(rawColors);
      colorVariablesRef.current = normalizedColors;

      const rawScss = await getGlobalScss().catch(() => "");
      const css = await compileScssWithColors(rawScss || "", normalizedColors);
      setCompiledCss(css);
      compiledCssRef.current = css;

      const iframeDoc = iframeRef.current?.contentDocument;
      if (iframeDoc && iframeDoc.head) {
        injectStyleTag(
          iframeDoc,
          "figma-color-tokens",
          buildRootColorTokensText(normalizedColors),
        );
        injectStyleTag(iframeDoc, "compiled-classes-styles", css);
        return;
      }

      rebuildEntireIframe(
        currentBodyHtmlRef.current,
        undefined,
        undefined,
        css,
        undefined,
        normalizedColors,
      );
    };

    const handleScriptsUpdate = (e: Event) => {
      const detail = (e as CustomEvent<string | Record<string, string>>).detail;
      const nextScripts: Record<string, string> =
        typeof detail === "string"
          ? detail
            ? { __bundle__: detail }
            : {}
          : detail && typeof detail === "object"
            ? detail
            : {};

      setScriptsJs(nextScripts);
      scriptsJsRef.current = nextScripts;

      const iframeDoc = iframeRef.current?.contentDocument;
      if (iframeDoc && iframeDoc.body) {
        injectBundleScripts(iframeDoc, nextScripts);
        return;
      }

      rebuildEntireIframe(
        currentBodyHtmlRef.current,
        undefined,
        undefined,
        undefined,
        nextScripts,
      );
    };

    const handleFontsSync = (e: Event) => {
      const detail = (
        e as CustomEvent<{ fonts: string[]; defaultFont: string }>
      ).detail;
      if (!detail) return;
      const { fonts, defaultFont: nextDef } = detail;

      setFontEntries(fonts);
      fontEntriesRef.current = fonts;
      setDefaultFont(nextDef);
      defaultFontRef.current = nextDef;

      rebuildEntireIframe(currentBodyHtmlRef.current, fonts, nextDef);
    };

    window.addEventListener("plaza-styles-updated", handleStylesUpdate);
    window.addEventListener("figma_colors:saved", handleColorsUpdate);
    window.addEventListener("plaza-scripts-updated", handleScriptsUpdate);
    window.addEventListener("plaza-fonts-updated", handleFontsSync);

    return () => {
      window.removeEventListener("plaza-styles-updated", handleStylesUpdate);
      window.removeEventListener("figma_colors:saved", handleColorsUpdate);
      window.removeEventListener("plaza-scripts-updated", handleScriptsUpdate);
      window.removeEventListener("plaza-fonts-updated", handleFontsSync);
    };
  }, [rebuildEntireIframe]);

  const syncFontsState = (fonts: string[], defFont: string) => {
    setFontEntries(fonts);
    fontEntriesRef.current = fonts;
    setDefaultFont(defFont);
    defaultFontRef.current = defFont;
    window.dispatchEvent(
      new CustomEvent("plaza-fonts-updated", {
        detail: { fonts, defaultFont: defFont },
      }),
    );
  };

  const openModalFonts = () => {
    setIsFontsPanelOpen((prev) => {
      const next = !prev;
      window.dispatchEvent(
        new CustomEvent("preview-fontspanel", { detail: next }),
      );
      return next;
    });
  };

  const handleAddFont = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newFontInput.trim()) return;
    const result = await addFont(fontEntries, newFontInput, defaultFont);
    setNewFontInput("");
    syncFontsState(result.fonts, result.defaultFont);
  };

  const handleRemoveFont = async (fontToRemove: string) => {
    const result = await removeFont(fontEntries, fontToRemove, defaultFont);
    syncFontsState(result.fonts, result.defaultFont);
  };

  const handleSetDefaultFont = async (fontName: string) => {
    const nextDefault = await toggleDefaultFont(
      fontEntries,
      defaultFont,
      fontName,
    );
    syncFontsState(fontEntries, nextDefault);
  };

  const detectedFamilies = extractFontFamilies(fontEntries);
  const cssCount = compiledCss.trim() ? 1 : 0;
  const scriptsCount = Object.keys(scriptsJs).filter((k) =>
    scriptsJs[k]?.trim(),
  ).length;

  const getFullDocumentHtml = useCallback(() => {
    return buildDocument({
      bodyHtml: currentBodyHtmlRef.current,
      fontEntries: fontEntriesRef.current,
      defaultFont: defaultFontRef.current,
      globalCss: compiledCssRef.current,
      scriptsJs: scriptsJsRef.current,
      colorVariables: colorVariablesRef.current,
    });
  }, []);

  return {
    iframeRef,
    srcDoc,
    getFullDocumentHtml,
    isEmpty,
    isCollapsed,
    setIsCollapsed,
    isFontsPanelOpen,
    setIsFontsPanelOpen,
    openModalFonts,
    newFontInput,
    setNewFontInput,
    fontEntries,
    defaultFont,
    detectedFamilies,
    cssCount,
    scriptsCount,
    currentBodyHtml,
    handleAddFont,
    handleRemoveFont,
    handleSetDefaultFont,
  };
}

export type PreviewAreaContextValue = ReturnType<
  typeof usePreviewAreaProviderState
>;

export const PreviewAreaContext =
  createContext<PreviewAreaContextValue | null>(null);

export function usePreviewArea(): PreviewAreaContextValue {
  const ctx = useContext(PreviewAreaContext);
  if (!ctx) {
    throw new Error("usePreviewArea must be used inside PreviewAreaContext.Provider");
  }
  return ctx;
}
