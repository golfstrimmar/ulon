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
import {
  getColorVariables,
  extractColorVariablesFromScss,
} from "@/store/figmaColorStorage";
import {
  DB_KEY,
  SITE_FX_STYLE_ID,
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
import {
  THEME_MAPPING_STYLE_ID,
  THEME_MAPPING_UPDATED_EVENT,
  themeMappingToCss,
  type ThemeMapping,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping/store/useThemeMappingStore";
import {
  DEFAULT_GLOBAL_SITE_BG,
  buildUlonMotionScript,
  ULON_MOTION_COMPONENT_NAME,
  type GlobalSiteBackgroundConfig,
} from "@/actions/ai/motionPresets";
import {
  buildGlobalSiteFxRenderArtifacts,
  getGlobalSiteFx,
  SITE_FX_UPDATED_EVENT,
} from "@/store/siteFxStorage";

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

function getScriptsSignature(scripts: Record<string, string>): string {
  const keys = Object.keys(scripts).sort();
  if (keys.length === 0) return "";
  return keys.map((k) => `${k}:${scripts[k] || ""}`).join("\n");
}

function mergeColorVariablesWithScss(
  baseColors: string[],
  rawScss: string,
): string[] {
  const inlineVars = extractColorVariablesFromScss(rawScss || "");
  if (inlineVars.length === 0) return baseColors;
  const seen = new Set(baseColors.map((v) => v.split(":")[0].trim()));
  const extra = inlineVars.filter((v) => !seen.has(v.split(":")[0].trim()));
  return extra.length > 0 ? [...baseColors, ...extra] : baseColors;
}

function resolveScriptsWithAutoMotion(
  scripts: Record<string, string>,
  bodyHtml: string,
  needsMotionFromSiteFx: boolean,
): Record<string, string> {
  const combined = Object.values(scripts).join("\n");
  const hasMotion =
    combined.includes(ULON_MOTION_COMPONENT_NAME) ||
    combined.includes("__ulonMotionReinit");

  const needsMotion =
    needsMotionFromSiteFx ||
    /\bdata-(?:anim|anim-stagger|parallax|countup|scroll-progress)\b/i.test(
      bodyHtml,
    );

  if (!needsMotion || hasMotion) return scripts;
  return {
    ...scripts,
    __ulon_auto_motion: buildUlonMotionScript(),
  };
}

function reinitMotionInIframe(doc: Document): void {
  const win = doc.defaultView as
    (Window & { __ulonMotionReinit?: () => void }) | null;
  if (win && typeof win.__ulonMotionReinit === "function") {
    win.__ulonMotionReinit();
  }
}

function patchSiteFxNodesInIframe(
  doc: Document,
  siteFx: GlobalSiteBackgroundConfig,
): boolean {
  const artifacts = buildGlobalSiteFxRenderArtifacts(siteFx);

  if (doc.head) {
    injectStyleTag(doc, SITE_FX_STYLE_ID, artifacts.cssText);
  }

  if (doc.body) {
    doc.getElementById("ulon-global-site-bg")?.remove();
    doc.querySelectorAll(".ulon-reading-progress").forEach((el) => el.remove());

    if (artifacts.htmlPrefix) {
      doc.body.insertAdjacentHTML("afterbegin", artifacts.htmlPrefix);
    }
  }

  return artifacts.needsMotionScript;
}

export function usePreviewAreaProviderState() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const currentBodyHtmlRef = useRef<string>("");
  const latestFullNodesRef = useRef<HtmlNode[]>([]);
  const isInitializedRef = useRef<boolean>(false);

  const docIdCounterRef = useRef<number>(0);
  const activeDocIdRef = useRef<string>("");
  const isIframeDocReadyRef = useRef<boolean>(false);
  const renderedBodyHtmlInDocRef = useRef<string>("");
  const renderedCssInDocRef = useRef<string>("");
  const renderedScriptsSigInDocRef = useRef<string>("");

  const pendingCompileRef = useRef<Promise<unknown> | null>(null);
  const pendingTreeApplyCountRef = useRef<number>(0);
  const previewRenderSeqRef = useRef<number>(0);

  const currentJson = useCanvasStore((s) => s.currentJson);
  const collapsedKeys = useCanvasStore((s) => s.collapsedKeys);
  const activeSectionKey = useCanvasStore((s) => s.activeSectionKey);

  const [srcDoc, setSrcDoc] = useState<string>("");
  const [isEmpty, setIsEmpty] = useState<boolean>(true);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const isCollapsedRef = useRef<boolean>(false);
  isCollapsedRef.current = isCollapsed;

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
  const themeMappingCssRef = useRef<string>("");
  const siteFxRef = useRef<GlobalSiteBackgroundConfig>({
    ...DEFAULT_GLOBAL_SITE_BG,
  });

  const rebuildEntireIframe = useCallback(
    (
      bodyHtml: string,
      fonts = fontEntriesRef.current,
      defFont = defaultFontRef.current,
      css = compiledCssRef.current,
      scripts = scriptsJsRef.current,
      colors = colorVariablesRef.current,
      themeCss = themeMappingCssRef.current,
      siteFx = siteFxRef.current,
    ) => {
      currentBodyHtmlRef.current = bodyHtml;
      setCurrentBodyHtml(bodyHtml);

      const empty = !bodyHtml.trim();
      setIsEmpty(empty);
      isIframeDocReadyRef.current = false;

      if (empty) {
        activeDocIdRef.current = "";
        renderedBodyHtmlInDocRef.current = "";
        renderedCssInDocRef.current = "";
        renderedScriptsSigInDocRef.current = "";
        setSrcDoc("");
        return;
      }

      const nextDocId = String(++docIdCounterRef.current);
      activeDocIdRef.current = nextDocId;
      renderedBodyHtmlInDocRef.current = bodyHtml;
      renderedCssInDocRef.current = css;
      renderedScriptsSigInDocRef.current = getScriptsSignature(scripts);

      const rawDoc = buildDocument({
        bodyHtml,
        fontEntries: fonts,
        defaultFont: defFont,
        globalCss: css,
        scriptsJs: scripts,
        colorVariables: colors,
        themeMappingCss: themeCss,
        siteFx,
      });

      const docWithId = rawDoc.replace(
        "<head>",
        `<head>\n   <meta name="plaza-doc-id" content="${nextDocId}" />`,
      );
      setSrcDoc(docWithId);
    },
    [],
  );

  const canPatchIframeDom = useCallback((): Document | null => {
    if (isCollapsedRef.current || !isIframeDocReadyRef.current) return null;
    if (!currentBodyHtmlRef.current.trim()) return null;

    const doc = iframeRef.current?.contentDocument;
    if (!doc || !doc.head || !doc.body) return null;

    const loadedDocId = doc.head
      .querySelector('meta[name="plaza-doc-id"]')
      ?.getAttribute("content");

    if (!loadedDocId || loadedDocId !== activeDocIdRef.current) {
      return null;
    }

    return doc;
  }, []);

  const confirmIframeLoaded = useCallback((doc: Document): boolean => {
    const loadedDocId = doc.head
      ?.querySelector('meta[name="plaza-doc-id"]')
      ?.getAttribute("content");

    if (!loadedDocId || loadedDocId !== activeDocIdRef.current) {
      return false;
    }

    isIframeDocReadyRef.current = true;
    const siteFxArtifacts = buildGlobalSiteFxRenderArtifacts(siteFxRef.current);

    if (doc.head) {
      const latestColorsCss = buildRootColorTokensText(
        colorVariablesRef.current,
      );
      const existingColorsCss =
        doc.getElementById("figma-color-tokens")?.textContent || "";
      if (latestColorsCss !== existingColorsCss) {
        injectStyleTag(doc, "figma-color-tokens", latestColorsCss);
      }

      const existingThemeCss =
        doc.getElementById(THEME_MAPPING_STYLE_ID)?.textContent || "";
      if (themeMappingCssRef.current !== existingThemeCss) {
        injectStyleTag(doc, THEME_MAPPING_STYLE_ID, themeMappingCssRef.current);
      }

      const existingSiteFxCss =
        doc.getElementById(SITE_FX_STYLE_ID)?.textContent || "";
      if (siteFxArtifacts.cssText !== existingSiteFxCss) {
        injectStyleTag(doc, SITE_FX_STYLE_ID, siteFxArtifacts.cssText);
      }

      const existingStylesCss =
        doc.getElementById("compiled-classes-styles")?.textContent || "";
      if (compiledCssRef.current !== existingStylesCss) {
        injectStyleTag(doc, "compiled-classes-styles", compiledCssRef.current);
      }
      renderedCssInDocRef.current = compiledCssRef.current;
    }

    let bodyChanged = false;
    if (doc.body && currentBodyHtmlRef.current.trim()) {
      if (renderedBodyHtmlInDocRef.current !== currentBodyHtmlRef.current) {
        doc.body.innerHTML = siteFxArtifacts.htmlPrefix
          ? `${siteFxArtifacts.htmlPrefix}\n${currentBodyHtmlRef.current}`
          : currentBodyHtmlRef.current;
        renderedBodyHtmlInDocRef.current = currentBodyHtmlRef.current;
        bodyChanged = true;

        const clickedKey = useCanvasStore.getState().clickedKey;
        if (clickedKey) {
          try {
            doc
              .querySelector(`[data-node-key="${CSS.escape(clickedKey)}"]`)
              ?.classList.add("plaza-node-selected");
          } catch {}
        }
      }

      const effectiveScripts = resolveScriptsWithAutoMotion(
        scriptsJsRef.current,
        currentBodyHtmlRef.current,
        siteFxArtifacts.needsMotionScript,
      );
      const currentScriptsSig = getScriptsSignature(effectiveScripts);
      if (
        bodyChanged ||
        renderedScriptsSigInDocRef.current !== currentScriptsSig
      ) {
        injectBundleScripts(doc, effectiveScripts);
        renderedScriptsSigInDocRef.current = currentScriptsSig;
        reinitMotionInIframe(doc);
      }
    }

    return true;
  }, []);

  const runStyleCompilation = useCallback(
    async (
      rawScss: string,
      colors: string[],
    ): Promise<{ css: string; isLatest: boolean }> => {
      const revision = ++compiledCssRevisionRef.current;
      const mergedColors = mergeColorVariablesWithScss(colors, rawScss);

      const compilePromise = (async () => {
        try {
          const css = await compileScssWithColors(rawScss, mergedColors);
          if (revision !== compiledCssRevisionRef.current) {
            return { css: compiledCssRef.current, isLatest: false };
          }
          setCompiledCss(css);
          compiledCssRef.current = css;
          return { css, isLatest: true };
        } catch (err) {
          console.error("[usePreviewArea] SCSS compile error:", err);
          return {
            css: compiledCssRef.current,
            isLatest: revision === compiledCssRevisionRef.current,
          };
        } finally {
          if (pendingCompileRef.current === compilePromise) {
            pendingCompileRef.current = null;
          }
        }
      })();

      pendingCompileRef.current = compilePromise;
      return compilePromise;
    },
    [],
  );

  const applyNodesToPreview = useCallback(
    async (
      fullNodes: HtmlNode[],
      collapsed: Set<string>,
      activeSection: string | null = useCanvasStore.getState().activeSectionKey,
    ) => {
      const renderSeq = ++previewRenderSeqRef.current;
      pendingTreeApplyCountRef.current += 1;

      try {
        while (pendingCompileRef.current) {
          await pendingCompileRef.current;
          if (renderSeq !== previewRenderSeqRef.current) return;
        }

        const storeState = useCanvasStore.getState();
        const resolvedSourceNodes =
          latestFullNodesRef.current.length > 0 ||
          storeState.currentJson.length === 0
            ? latestFullNodesRef.current
            : storeState.currentJson;
        const nodesToRender =
          resolvedSourceNodes.length > 0 || fullNodes.length === 0
            ? resolvedSourceNodes
            : fullNodes;

        const visibleNodes = resolvePreviewNodes(
          nodesToRender,
          storeState.collapsedKeys ?? collapsed,
          storeState.activeSectionKey ?? activeSection,
        );
        const nextHtml =
          visibleNodes.length > 0 ? renderTree(visibleNodes) : "";

        if (isCollapsedRef.current) {
          currentBodyHtmlRef.current = nextHtml;
          setCurrentBodyHtml(nextHtml);
          setIsEmpty(!nextHtml.trim());
          return;
        }

        if (nextHtml === currentBodyHtmlRef.current) {
          const alreadyRendered =
            isIframeDocReadyRef.current &&
            renderedBodyHtmlInDocRef.current === nextHtml &&
            renderedCssInDocRef.current === compiledCssRef.current;
          const alreadyLoading =
            !isIframeDocReadyRef.current &&
            (Boolean(activeDocIdRef.current) || !nextHtml.trim()) &&
            renderedBodyHtmlInDocRef.current === nextHtml &&
            renderedCssInDocRef.current === compiledCssRef.current;

          if (alreadyRendered || alreadyLoading) {
            return;
          }
        }

        const iframeDoc = canPatchIframeDom();
        if (iframeDoc && nextHtml.trim()) {
          const siteFxArtifacts = buildGlobalSiteFxRenderArtifacts(
            siteFxRef.current,
          );
          currentBodyHtmlRef.current = nextHtml;
          setCurrentBodyHtml(nextHtml);
          setIsEmpty(false);

          if (renderedCssInDocRef.current !== compiledCssRef.current) {
            injectStyleTag(
              iframeDoc,
              "compiled-classes-styles",
              compiledCssRef.current,
            );
            renderedCssInDocRef.current = compiledCssRef.current;
          }

          iframeDoc.body.innerHTML = siteFxArtifacts.htmlPrefix
            ? `${siteFxArtifacts.htmlPrefix}\n${nextHtml}`
            : nextHtml;
          renderedBodyHtmlInDocRef.current = nextHtml;

          const clickedKey = useCanvasStore.getState().clickedKey;
          if (clickedKey) {
            try {
              iframeDoc
                .querySelector(`[data-node-key="${CSS.escape(clickedKey)}"]`)
                ?.classList.add("plaza-node-selected");
            } catch {}
          }

          const effectiveScripts = resolveScriptsWithAutoMotion(
            scriptsJsRef.current,
            nextHtml,
            siteFxArtifacts.needsMotionScript,
          );
          injectBundleScripts(iframeDoc, effectiveScripts);
          renderedScriptsSigInDocRef.current =
            getScriptsSignature(effectiveScripts);
          reinitMotionInIframe(iframeDoc);
          return;
        }

        rebuildEntireIframe(nextHtml);
      } finally {
        pendingTreeApplyCountRef.current = Math.max(
          0,
          pendingTreeApplyCountRef.current - 1,
        );
      }
    },
    [canPatchIframeDom, rebuildEntireIframe],
  );

  const prevCollapsedRef = useRef(isCollapsed);
  useEffect(() => {
    const wasCollapsed = prevCollapsedRef.current;
    prevCollapsedRef.current = isCollapsed;

    if (isCollapsed) {
      isIframeDocReadyRef.current = false;
    } else if (
      wasCollapsed &&
      isInitializedRef.current &&
      currentBodyHtmlRef.current.trim()
    ) {
      rebuildEntireIframe(currentBodyHtmlRef.current);
    }
  }, [isCollapsed, rebuildEntireIframe]);

  useEffect(() => {
    let cancelled = false;

    async function initPreview() {
      let resolveInitGate!: () => void;
      const initGate = new Promise<void>((res) => {
        resolveInitGate = res;
      });
      pendingCompileRef.current = initGate;

      try {
        const [
          rawTree,
          dbScss,
          dbScripts,
          dbFonts,
          dbColors,
          activeMapping,
          loadedSiteFx,
        ] = await Promise.all([
          getHtmlJson(DB_KEY).catch(() => null),
          getGlobalScss().catch(() => ""),
          getScriptsJs().catch(() => ({})),
          getFontsSettings().catch(() => ({ fonts: [], defaultFont: "" })),
          getColorVariables().catch(() => []),
          useThemeMappingStore.getState().init(),
          getGlobalSiteFx().catch(() => ({ ...DEFAULT_GLOBAL_SITE_BG })),
        ]);

        if (cancelled) return;

        siteFxRef.current = loadedSiteFx;
        const loadedThemeCss = themeMappingToCss(activeMapping);
        themeMappingCssRef.current = loadedThemeCss;

        const loadedScripts = dbScripts || {};
        const initialFonts = dbFonts?.fonts || [];
        const loadedDefaultFont = dbFonts?.defaultFont || "";
        const loadedColors = normalizeColorVars(dbColors);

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
          const mergedColors = mergeColorVariablesWithScss(
            colorVariablesRef.current,
            scss,
          );
          css = await compileScssWithColors(scss, mergedColors);
          if (revision === compiledCssRevisionRef.current) break;
        }
        if (cancelled) return;

        setCompiledCss(css);
        compiledCssRef.current = css;

        let initialHtml = "";
        const storeNodes = useCanvasStore.getState().currentJson;
        const targetData =
          storeNodes && storeNodes.length > 0
            ? storeNodes
            : latestFullNodesRef.current.length > 0
              ? latestFullNodesRef.current
              : rawTree;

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

        isInitializedRef.current = true;
        rebuildEntireIframe(
          initialHtml,
          syncedFonts,
          loadedDefaultFont,
          css,
          loadedScripts,
          loadedColors,
          loadedThemeCss,
          loadedSiteFx,
        );
      } catch (err) {
        console.error("[usePreviewArea] IndexedDB init preview error:", err);
      } finally {
        if (pendingCompileRef.current === initGate) {
          pendingCompileRef.current = null;
        }
        resolveInitGate();
      }
    }

    void initPreview();

    return () => {
      cancelled = true;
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
      void applyNodesToPreview(nodes, useCanvasStore.getState().collapsedKeys);
    };

    window.addEventListener("plaza-tree-updated", handleTreeUpdate);

    return () => {
      window.removeEventListener("plaza-tree-updated", handleTreeUpdate);
    };
  }, [applyNodesToPreview]);

  useEffect(() => {
    if (!isInitializedRef.current) return;
    if (currentJson.length > 0) {
      latestFullNodesRef.current = currentJson;
    }
    const fullNodes =
      currentJson.length > 0 ? currentJson : latestFullNodesRef.current;
    void applyNodesToPreview(fullNodes, collapsedKeys, activeSectionKey);
  }, [currentJson, collapsedKeys, activeSectionKey, applyNodesToPreview]);

  useEffect(() => {
    const handleStylesUpdate = async (e: Event) => {
      const detail = (e as CustomEvent<string | Record<string, string>>).detail;
      const rawScss =
        typeof detail === "string"
          ? detail
          : detail && typeof detail === "object"
            ? Object.values(detail).join("\n\n")
            : (await getGlobalScss().catch(() => "")) || "";

      const { css, isLatest } = await runStyleCompilation(
        rawScss,
        colorVariablesRef.current,
      );
      if (!isLatest) return;

      const iframeDoc = canPatchIframeDom();
      if (iframeDoc) {
        injectStyleTag(iframeDoc, "compiled-classes-styles", css);
        renderedCssInDocRef.current = css;
        iframeDoc.getElementById("__plaza_live_quick_style__")?.remove();
        document.getElementById("__plaza_live_quick_style__")?.remove();
        return;
      }

      if (
        !isCollapsedRef.current &&
        currentBodyHtmlRef.current.trim() &&
        pendingTreeApplyCountRef.current === 0
      ) {
        rebuildEntireIframe(
          currentBodyHtmlRef.current,
          undefined,
          undefined,
          css,
        );
      }
    };

    const handleColorsUpdate = async (e: Event) => {
      const detail = (e as CustomEvent<any>).detail;
      const rawColors =
        detail !== undefined
          ? detail
          : await getColorVariables().catch(() => []);
      const normalizedColors = normalizeColorVars(rawColors);
      colorVariablesRef.current = normalizedColors;

      const rawScss = (await getGlobalScss().catch(() => "")) || "";
      const { css, isLatest } = await runStyleCompilation(
        rawScss,
        normalizedColors,
      );
      if (!isLatest) return;

      const iframeDoc = canPatchIframeDom();
      if (iframeDoc) {
        injectStyleTag(
          iframeDoc,
          "figma-color-tokens",
          buildRootColorTokensText(normalizedColors),
        );
        injectStyleTag(iframeDoc, "compiled-classes-styles", css);
        renderedCssInDocRef.current = css;
        return;
      }

      if (
        !isCollapsedRef.current &&
        currentBodyHtmlRef.current.trim() &&
        pendingTreeApplyCountRef.current === 0
      ) {
        rebuildEntireIframe(
          currentBodyHtmlRef.current,
          undefined,
          undefined,
          css,
          undefined,
          normalizedColors,
        );
      }
    };

    const handleThemeMappingUpdate = (e: Event) => {
      const mapping = (e as CustomEvent<ThemeMapping>).detail;
      if (!mapping) return;
      const nextThemeCss = themeMappingToCss(mapping);
      themeMappingCssRef.current = nextThemeCss;

      const iframeDoc = canPatchIframeDom();
      if (iframeDoc) {
        injectStyleTag(iframeDoc, THEME_MAPPING_STYLE_ID, nextThemeCss);
        return;
      }

      if (
        !isCollapsedRef.current &&
        currentBodyHtmlRef.current.trim() &&
        pendingTreeApplyCountRef.current === 0
      ) {
        rebuildEntireIframe(
          currentBodyHtmlRef.current,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          nextThemeCss,
        );
      }
    };

    const handleSiteFxUpdate = (e: Event) => {
      const nextSiteFx = (e as CustomEvent<GlobalSiteBackgroundConfig>).detail;
      if (!nextSiteFx) return;
      siteFxRef.current = nextSiteFx;

      const iframeDoc = canPatchIframeDom();
      if (iframeDoc) {
        const needsScript = patchSiteFxNodesInIframe(iframeDoc, nextSiteFx);
        if (needsScript) {
          const effectiveScripts = resolveScriptsWithAutoMotion(
            scriptsJsRef.current,
            currentBodyHtmlRef.current,
            true,
          );
          const sig = getScriptsSignature(effectiveScripts);
          if (sig !== renderedScriptsSigInDocRef.current) {
            injectBundleScripts(iframeDoc, effectiveScripts);
            renderedScriptsSigInDocRef.current = sig;
          }
          reinitMotionInIframe(iframeDoc);
        }
        return;
      }

      if (
        !isCollapsedRef.current &&
        currentBodyHtmlRef.current.trim() &&
        pendingTreeApplyCountRef.current === 0
      ) {
        rebuildEntireIframe(
          currentBodyHtmlRef.current,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          nextSiteFx,
        );
      }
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

      const iframeDoc = canPatchIframeDom();
      if (iframeDoc) {
        const effectiveScripts = resolveScriptsWithAutoMotion(
          nextScripts,
          currentBodyHtmlRef.current,
          Boolean(
            siteFxRef.current.imageSrc && siteFxRef.current.parallaxSpeed !== 0,
          ) || siteFxRef.current.readingProgress,
        );
        injectBundleScripts(iframeDoc, effectiveScripts);
        renderedScriptsSigInDocRef.current =
          getScriptsSignature(effectiveScripts);
        reinitMotionInIframe(iframeDoc);
        return;
      }

      if (
        !isCollapsedRef.current &&
        currentBodyHtmlRef.current.trim() &&
        pendingTreeApplyCountRef.current === 0
      ) {
        rebuildEntireIframe(
          currentBodyHtmlRef.current,
          undefined,
          undefined,
          undefined,
          nextScripts,
        );
      }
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

      if (!isCollapsedRef.current && currentBodyHtmlRef.current.trim()) {
        rebuildEntireIframe(currentBodyHtmlRef.current, fonts, nextDef);
      }
    };

    window.addEventListener("plaza-styles-updated", handleStylesUpdate);
    window.addEventListener("figma_colors:saved", handleColorsUpdate);
    window.addEventListener(
      THEME_MAPPING_UPDATED_EVENT,
      handleThemeMappingUpdate,
    );
    window.addEventListener(SITE_FX_UPDATED_EVENT, handleSiteFxUpdate);
    window.addEventListener("plaza-scripts-updated", handleScriptsUpdate);
    window.addEventListener("plaza-fonts-updated", handleFontsSync);

    return () => {
      window.removeEventListener("plaza-styles-updated", handleStylesUpdate);
      window.removeEventListener("figma_colors:saved", handleColorsUpdate);
      window.removeEventListener(
        THEME_MAPPING_UPDATED_EVENT,
        handleThemeMappingUpdate,
      );
      window.removeEventListener(SITE_FX_UPDATED_EVENT, handleSiteFxUpdate);
      window.removeEventListener("plaza-scripts-updated", handleScriptsUpdate);
      window.removeEventListener("plaza-fonts-updated", handleFontsSync);
    };
  }, [canPatchIframeDom, rebuildEntireIframe, runStyleCompilation]);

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
      themeMappingCss: themeMappingCssRef.current,
      siteFx: siteFxRef.current,
    });
  }, []);

  return {
    iframeRef,
    srcDoc,
    confirmIframeLoaded,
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
