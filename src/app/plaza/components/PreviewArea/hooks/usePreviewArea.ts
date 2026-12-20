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
  saveGlobalScss,
  getScriptsJs,
  getFontsSettings,
  saveFontsSettings,
} from "@/store/htmlStorage";
import { styleHistory } from "@/lib/styleHistory";
import {
  buildFontFaceRule,
  parseFontMetadataFromFileName,
  upsertFontFaceInScss,
} from "@/app/plaza/components/PreviewArea/models/fontFaceUtils";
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

function restoreMissingFontFacesInScss(
  scss: string,
  fontEntries: string[],
): string {
  let nextScss = scss || "";
  for (const entry of fontEntries) {
    const fontFaceMatch = /@font-face\s*\{[^}]*\}/i.exec(entry);
    const urlMatch = /url\(['"]?([^'")]+)['"]?\)/i.exec(entry);
    if (!fontFaceMatch || !urlMatch?.[1]) continue;

    const escapedUrl = urlMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existsInScss = new RegExp(
      `@font-face\\s*\\{[^}]*${escapedUrl}[^}]*\\}`,
      "i",
    ).test(nextScss);

    if (!existsInScss) {
      nextScss = upsertFontFaceInScss(nextScss, fontFaceMatch[0], urlMatch[1]);
    }
  }
  return nextScss;
}

function collectUploadedFontEntriesFromScss(
  scss: string,
  currentEntries: string[],
): string[] {
  if (!scss) return currentEntries;
  const nextEntries = [...currentEntries];
  const fontFaceRegex = /@font-face\s*\{[^}]*\}/gi;
  let match: RegExpExecArray | null;

  while ((match = fontFaceRegex.exec(scss)) !== null) {
    const rule = match[0];
    const urlMatch = /url\(['"]?([^'")]+)['"]?\)/i.exec(rule);
    if (!urlMatch?.[1]) continue;

    const url = urlMatch[1];
    const alreadySaved = nextEntries.some((entry) => entry.includes(url));
    if (!alreadySaved) {
      nextEntries.push(`<style data-font-url="${url}">\n${rule}\n</style>`);
    }
  }

  return nextEntries;
}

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
  const [isUploadingFont, setIsUploadingFont] = useState<boolean>(false);
  const [fontUploadError, setFontUploadError] = useState<string | null>(null);

  const fontEntriesRef = useRef<string[]>([]);
  const [fontEntries, setFontEntries] = useState<string[]>([]);

  const defaultFontRef = useRef<string>("");
  const [defaultFont, setDefaultFont] = useState<string>("");

  const compiledCssRef = useRef<string>("");
  const compiledCssRevisionRef = useRef(0);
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
    let cancelled = false;
    let verifyTimer: ReturnType<typeof setTimeout> | null = null;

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

        if (cancelled) return;

        const loadedScripts = dbScripts || {};
        const initialFonts = dbFonts?.fonts || [];
        const loadedDefaultFont = dbFonts?.defaultFont || "";
        const loadedColors = normalizeColorVars(dbColors);

        // 1) Синхронизируем уже существующие @font-face из SCSS в fontsSettings
        const syncedFonts = collectUploadedFontEntriesFromScss(
          dbScss || "",
          initialFonts,
        );
        if (syncedFonts.length !== initialFonts.length) {
          await saveFontsSettings({
            fonts: syncedFonts,
            defaultFont: loadedDefaultFont,
          });
        }

        // 2) Если globalScss был очищен, восстанавливаем @font-face из fontsSettings
        let resolvedScss = restoreMissingFontFacesInScss(
          dbScss || "",
          syncedFonts,
        );

        if (resolvedScss !== (dbScss || "")) {
          const latestScss = (await getGlobalScss().catch(() => "")) || "";
          resolvedScss = restoreMissingFontFacesInScss(latestScss, syncedFonts);
          if (resolvedScss !== latestScss) {
            await saveGlobalScss(resolvedScss);
            styleHistory.record(resolvedScss);
          }
        }

        // Страховочная проверка после параллельной инициализации CanvasArea
        if (syncedFonts.some((f) => /@font-face/i.test(f))) {
          verifyTimer = setTimeout(async () => {
            if (cancelled) return;
            const latestScss = (await getGlobalScss().catch(() => "")) || "";
            const rechecked = restoreMissingFontFacesInScss(
              latestScss,
              fontEntriesRef.current,
            );
            if (rechecked !== latestScss) {
              await saveGlobalScss(rechecked);
              styleHistory.record(rechecked);
              window.dispatchEvent(
                new CustomEvent("plaza-styles-updated", { detail: rechecked }),
              );
            }
          }, 180);
        }

        colorVariablesRef.current = loadedColors;
        setFontEntries(syncedFonts);
        fontEntriesRef.current = syncedFonts;
        setDefaultFont(loadedDefaultFont);
        defaultFontRef.current = loadedDefaultFont;
        setScriptsJs(loadedScripts);
        scriptsJsRef.current = loadedScripts;

        let css = "";
        while (!cancelled) {
          const revision = compiledCssRevisionRef.current;
          const scss =
            revision === 0
              ? resolvedScss
              : (await getGlobalScss().catch(() => "")) || "";
          css = await compileScssWithColors(
            scss,
            colorVariablesRef.current,
          );
          if (revision === compiledCssRevisionRef.current) break;
        }
        if (cancelled) return;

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
          syncedFonts,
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

    return () => {
      cancelled = true;
      if (verifyTimer) clearTimeout(verifyTimer);
    };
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

    window.addEventListener("plaza-tree-updated", handleTreeUpdate);

    return () => {
      window.removeEventListener("plaza-tree-updated", handleTreeUpdate);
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
      const revision = ++compiledCssRevisionRef.current;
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
      if (revision !== compiledCssRevisionRef.current) return;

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
      const revision = ++compiledCssRevisionRef.current;
      const detail = (e as CustomEvent<any>).detail;
      const rawColors =
        detail !== undefined
          ? detail
          : await getColorVariables().catch(() => []);
      const normalizedColors = normalizeColorVars(rawColors);
      colorVariablesRef.current = normalizedColors;

      const rawScss = await getGlobalScss().catch(() => "");
      const css = await compileScssWithColors(rawScss || "", normalizedColors);
      if (revision !== compiledCssRevisionRef.current) return;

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
    const urlMatch = /url\(['"]?([^'")]+)['"]?\)/i.exec(fontToRemove);
    if (urlMatch?.[1] && /@font-face/i.test(fontToRemove)) {
      const currentScss = (await getGlobalScss().catch(() => "")) || "";
      const escapedUrl = urlMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const blockRegex = new RegExp(
        `(?:\\r?\\n)*@font-face\\s*\\{[^}]*${escapedUrl}[^}]*\\}(?:\\r?\\n)*`,
        "gi",
      );
      const cleanedScss = currentScss.replace(blockRegex, "\n\n").trim();
      if (cleanedScss !== currentScss) {
        styleHistory.record(cleanedScss);
        await saveGlobalScss(cleanedScss);
        window.dispatchEvent(
          new CustomEvent("plaza-styles-updated", { detail: cleanedScss }),
        );
      }
    }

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

  const handleUploadFontFiles = async (
    files: FileList | File[],
    customFamily?: string,
  ) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    setIsUploadingFont(true);
    setFontUploadError(null);

    try {
      let nextScss = (await getGlobalScss().catch(() => "")) || "";
      let nextFonts = [...fontEntriesRef.current];
      let firstUploadedFamily = "";

      for (const file of fileArray) {
        const parsedMeta = parseFontMetadataFromFileName(
          file.name,
          customFamily,
        );

        const formData = new FormData();
        formData.append("file", file);
        formData.append("fontFamily", parsedMeta.fontFamily);

        const res = await fetch("/api/fonts", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();

        if (!res.ok || !data?.url) {
          throw new Error(data?.error || `Failed to upload ${file.name}`);
        }

        const resolvedFamily =
          customFamily?.trim() || parsedMeta.fontFamily || data.fontFamily;
        const resolvedRule = buildFontFaceRule({
          fontFamily: resolvedFamily,
          url: data.url,
          format: parsedMeta.format,
          fontWeight: parsedMeta.fontWeight,
          fontStyle: parsedMeta.fontStyle,
        });

        nextScss = upsertFontFaceInScss(nextScss, resolvedRule, data.url);

        const wrappedTag = `<style data-font-url="${data.url}">\n${resolvedRule}\n</style>`;
        const existingIdx = nextFonts.findIndex((f) => f.includes(data.url));
        if (existingIdx !== -1) {
          nextFonts[existingIdx] = wrappedTag;
        } else {
          nextFonts.push(wrappedTag);
        }

        if (!firstUploadedFamily && resolvedFamily) {
          firstUploadedFamily = resolvedFamily;
        }
      }

      styleHistory.record(nextScss);
      await saveGlobalScss(nextScss);

      let nextDefault = defaultFontRef.current;
      if (!nextDefault && firstUploadedFamily) {
        nextDefault = await toggleDefaultFont(
          nextFonts,
          defaultFontRef.current,
          firstUploadedFamily,
        );
      } else {
        await saveFontsSettings({
          fonts: nextFonts,
          defaultFont: nextDefault,
        });
      }

      syncFontsState(nextFonts, nextDefault);

      window.dispatchEvent(
        new CustomEvent("plaza-styles-updated", { detail: nextScss }),
      );
    } catch (err) {
      setFontUploadError(
        err instanceof Error ? err.message : "Failed to upload font file",
      );
    } finally {
      setIsUploadingFont(false);
    }
  };

  const detectedFamilies = extractFontFamilies(fontEntries, compiledCss);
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
    handleUploadFontFiles,
    isUploadingFont,
    fontUploadError,
  };
}

export type PreviewAreaContextValue = ReturnType<
  typeof usePreviewAreaProviderState
>;

export const PreviewAreaContext = createContext<PreviewAreaContextValue | null>(
  null,
);

export function usePreviewArea(): PreviewAreaContextValue {
  const ctx = useContext(PreviewAreaContext);
  if (!ctx) {
    throw new Error(
      "usePreviewArea must be used inside PreviewAreaContext.Provider",
    );
  }
  return ctx;
}
