import type { HtmlNode } from "@/types/HtmlNode";
import { generateNodeKey } from "@/store/htmlTree";
import {
  getGlobalJs,
  saveGlobalJs,
  getGlobalScss,
  saveGlobalScss,
} from "@/store/htmlStorage";
import { scriptsHistory } from "@/lib/scriptsHistory";
import { styleHistory } from "@/lib/styleHistory";
import {
  extractClassSnippet,
  updateClassInGlobalScss,
} from "@/lib/scssCompiler";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  findNodeInTree,
  mutateNodeInTree,
  mergeScriptsWithoutDuplicates,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import {
  applyMotionAttributesToNode,
  buildSectionBackgroundLayerNode,
  buildUlonMotionScript,
  DEFAULT_SECTION_MOTION,
  ULON_MOTION_COMPONENT_NAME,
  type ParallaxMode,
  type ScrollAnimType,
  type SectionMotionConfig,
} from "@/actions/ai/motionPresets";

export interface NodeBackgroundConfig {
  imageSrc: string;
  overlayColor: string;
  overlayOpacity: number;
  blurPx: number;
  scale: number;
  objectPosition: "center" | "top" | "bottom";
  parallaxSpeed: number;
  parallaxMode: ParallaxMode;
  parallaxMobile: boolean;
}

export const DEFAULT_NODE_BACKGROUND: NodeBackgroundConfig = {
  imageSrc: "",
  overlayColor: "#090d16",
  overlayOpacity: 45,
  blurPx: 0,
  scale: 1,
  objectPosition: "center",
  parallaxSpeed: 0.25,
  parallaxMode: "move",
  parallaxMobile: false,
};

export async function ensureUlonMotionScriptInGlobalJs(): Promise<void> {
  try {
    const currentJs = (await getGlobalJs().catch(() => "")) || "";
    const motionScript = buildUlonMotionScript();
    const nextJs = mergeScriptsWithoutDuplicates(currentJs, [
      { name: ULON_MOTION_COMPONENT_NAME, code: motionScript },
    ]);

    if (nextJs !== currentJs) {
      scriptsHistory.record(nextJs);
      await saveGlobalJs(nextJs);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("plaza-scripts-updated", { detail: nextJs }),
        );
      }
    }
  } catch (err) {
    console.error("[motionTreeHelpers] Failed to ensure motion script:", err);
  }
}

export function readNodeMotionConfig(
  node: HtmlNode | null | undefined,
): SectionMotionConfig {
  if (!node) return { ...DEFAULT_SECTION_MOTION };
  const attrs = node.attributes || {};

  const rawAnim = (attrs["data-anim"] || "none").trim() as ScrollAnimType;
  const durationMs = parseInt(attrs["data-anim-duration"] || "650", 10);
  const delayMs = parseInt(attrs["data-anim-delay"] || "0", 10);
  const once = attrs["data-anim-once"] !== "false";
  const staggerChildren = Boolean(attrs["data-anim-stagger"]);
  const parallaxSpeed = parseFloat(attrs["data-parallax"] || "0");
  const rawMode = (attrs["data-parallax-mode"] || "move").trim();
  const parallaxMode: ParallaxMode =
    rawMode === "zoom" || rawMode === "horizontal" || rawMode === "window"
      ? rawMode
      : "move";
  const parallaxMobile = attrs["data-parallax-mobile"] !== "off";
  const countUp = attrs["data-countup"] === "true";

  return {
    scrollAnim: rawAnim || "none",
    staggerChildren,
    durationMs: Number.isFinite(durationMs) ? durationMs : 650,
    delayMs: Number.isFinite(delayMs) ? delayMs : 0,
    once,
    parallaxSpeed: Number.isFinite(parallaxSpeed) ? parallaxSpeed : 0,
    parallaxMode,
    parallaxMobile,
    countUp,
  };
}

export async function updateNodeMotionAttributes(
  nodeKey: string,
  nextConfig: SectionMotionConfig,
): Promise<void> {
  if (!nodeKey) return;
  const store = useCanvasStore.getState();
  const currentTree = store.currentJson;

  const updatedTree = mutateNodeInTree(currentTree, nodeKey, (node) =>
    applyMotionAttributesToNode(node, nextConfig),
  );

  const needsScript =
    (nextConfig.scrollAnim !== "none" && nextConfig.scrollAnim !== "auto") ||
    nextConfig.staggerChildren ||
    Math.abs(nextConfig.parallaxSpeed) > 0.001 ||
    nextConfig.parallaxMode === "window" ||
    nextConfig.countUp;

  if (needsScript) {
    await ensureUlonMotionScriptInGlobalJs();
  }

  await store.persist(updatedTree);
}

function isBackgroundLayerNode(node: HtmlNode): boolean {
  if (node.attributes?.["data-bg-layer"] === "true") return true;
  const classes = (node.class || "").trim().split(/\s+/);
  return (
    classes.includes("section-bg") ||
    (classes.includes("is") &&
      Array.isArray(node.children) &&
      node.children.some((ch) => (ch.tag || "").toLowerCase() === "img"))
  );
}

function findImgInNode(node: HtmlNode): HtmlNode | null {
  if ((node.tag || "").toLowerCase() === "img") return node;
  if (!Array.isArray(node.children)) return null;
  for (const ch of node.children) {
    const found = findImgInNode(ch);
    if (found) return found;
  }
  return null;
}

function findOverlayInNode(node: HtmlNode): HtmlNode | null {
  const cls = (node.class || "").trim().split(/\s+/);
  if (cls.includes("section-bg__overlay")) return node;
  if (!Array.isArray(node.children)) return null;
  for (const ch of node.children) {
    const found = findOverlayInNode(ch);
    if (found) return found;
  }
  return null;
}

export function readNodeBackgroundConfig(
  hostNode: HtmlNode | null | undefined,
): NodeBackgroundConfig | null {
  if (!hostNode || !Array.isArray(hostNode.children)) return null;
  const bgLayer = hostNode.children.find(isBackgroundLayerNode);
  if (!bgLayer) return null;

  const img = findImgInNode(bgLayer);
  if (!img) return null;

  const imgStyle = img.style || "";
  const imgAttrs = img.attributes || {};

  const blurMatch = /blur\(\s*(\d+(?:\.\d+)?)px\s*\)/i.exec(imgStyle);
  const scaleMatch = /(?:^|;|\s)scale\s*:\s*([0-9.]+)/i.exec(imgStyle);
  const posMatch = /object-position\s*:\s*(center|top|bottom)/i.exec(imgStyle);

  const rawSpeed = parseFloat(imgAttrs["data-parallax"] || "0");
  const rawMode = (imgAttrs["data-parallax-mode"] || "move").trim();
  const parallaxMode: ParallaxMode =
    rawMode === "zoom" || rawMode === "horizontal" || rawMode === "window"
      ? rawMode
      : "move";
  const parallaxMobile = imgAttrs["data-parallax-mobile"] !== "off";

  const overlay = findOverlayInNode(bgLayer);
  let overlayColor = DEFAULT_NODE_BACKGROUND.overlayColor;
  let overlayOpacity = 0;

  if (overlay) {
    const ovStyle = overlay.style || "";
    const colorMatch = /background-color\s*:\s*([^;]+)/i.exec(ovStyle);
    const opMatch = /(?:^|;|\s)opacity\s*:\s*([0-9.]+)/i.exec(ovStyle);
    if (colorMatch?.[1]) overlayColor = colorMatch[1].trim();
    if (opMatch?.[1]) {
      const parsedOp = parseFloat(opMatch[1]);
      if (!Number.isNaN(parsedOp)) {
        overlayOpacity = Math.round(parsedOp * 100);
      }
    }
  }

  return {
    imageSrc: imgAttrs.src || "",
    overlayColor,
    overlayOpacity,
    blurPx: blurMatch ? parseFloat(blurMatch[1]) : 0,
    scale: scaleMatch ? parseFloat(scaleMatch[1]) : 1,
    objectPosition:
      (posMatch?.[1]?.toLowerCase() as "center" | "top" | "bottom") || "center",
    parallaxSpeed: Number.isFinite(rawSpeed) ? rawSpeed : 0,
    parallaxMode,
    parallaxMobile,
  };
}

function mergeStyleDeclarations(
  base: string,
  patch: Record<string, string>,
): string {
  const decls = new Map<string, string>();
  const nested: string[] = [];

  if (base && base.trim()) {
    const braceIdx = base.indexOf("{");
    const flatPart = braceIdx !== -1 ? base.slice(0, braceIdx) : base;
    if (braceIdx !== -1) nested.push(base.slice(braceIdx).trim());

    for (const raw of flatPart.split(";")) {
      const t = raw.trim();
      if (!t) continue;
      const idx = t.indexOf(":");
      if (idx === -1) continue;
      decls.set(t.slice(0, idx).trim().toLowerCase(), t.slice(idx + 1).trim());
    }
  }

  for (const [k, v] of Object.entries(patch)) {
    decls.set(k.toLowerCase(), v);
  }

  const flatStr = Array.from(decls.entries())
    .map(([k, v]) => `${k}: ${v};`)
    .join(" ");

  return [flatStr, ...nested].filter(Boolean).join(" ");
}

async function ensureHostStackingStyles(hostNode: HtmlNode): Promise<HtmlNode> {
  const firstClass = (hostNode.class || "")
    .trim()
    .split(/\s+/)
    .find((c) => c && !c.startsWith("theme-"));

  const patch = {
    position: "relative",
    overflow: "hidden",
    isolation: "isolate",
  };

  if (firstClass) {
    try {
      const currentScss = (await getGlobalScss().catch(() => "")) || "";
      const snippet = extractClassSnippet(currentScss, firstClass);
      const openIdx = snippet.indexOf("{");
      const closeIdx = snippet.lastIndexOf("}");
      const inner =
        openIdx !== -1 && closeIdx > openIdx
          ? snippet.slice(openIdx + 1, closeIdx).trim()
          : "";

      const needsPosition = !/\bposition\s*:/i.test(inner);
      const needsOverflow = !/\boverflow\s*:/i.test(inner);
      const needsIsolation = !/\bisolation\s*:/i.test(inner);

      if (needsPosition || needsOverflow || needsIsolation) {
        const additions = [
          needsPosition ? "  position: relative;" : "",
          needsOverflow ? "  overflow: hidden;" : "",
          needsIsolation ? "  isolation: isolate;" : "",
        ]
          .filter(Boolean)
          .join("\n");

        const updatedBody = inner ? `${inner}\n${additions}` : additions;
        const nextClassCode = `.${firstClass} {\n${updatedBody}\n}`;
        const nextScss = updateClassInGlobalScss(
          currentScss,
          firstClass,
          nextClassCode,
        );

        if (nextScss !== currentScss) {
          styleHistory.record(nextScss);
          await saveGlobalScss(nextScss);
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("plaza-styles-updated", { detail: nextScss }),
            );
          }
        }
      }
      return hostNode;
    } catch {
      // Fallback to inline style if SCSS update fails
    }
  }

  return {
    ...hostNode,
    style: mergeStyleDeclarations(hostNode.style || "", patch),
  };
}

export async function upsertNodeBackgroundLayer(
  hostKey: string,
  config: NodeBackgroundConfig,
): Promise<void> {
  if (!hostKey || !config.imageSrc.trim()) return;
  const store = useCanvasStore.getState();
  const hostNode = findNodeInTree(store.currentJson, hostKey);
  if (!hostNode) return;

  const styledHost = await ensureHostStackingStyles(hostNode);
  const existingChildren = Array.isArray(styledHost.children)
    ? styledHost.children
    : [];
  const existingBg = existingChildren.find(isBackgroundLayerNode);

  const builtLayer = buildSectionBackgroundLayerNode({
    imageSrc: config.imageSrc,
    overlayColor: config.overlayColor,
    overlayOpacity: config.overlayOpacity,
    blurPx: config.blurPx,
    scale: config.scale,
    objectPosition: config.objectPosition,
    parallaxSpeed: config.parallaxSpeed,
    parallaxMode: config.parallaxMode,
    parallaxMobile: config.parallaxMobile,
  });

  const nextLayer: HtmlNode = {
    ...builtLayer,
    _key: existingBg?._key || generateNodeKey(),
    style: mergeStyleDeclarations(builtLayer.style || "", {
      "z-index": "-1",
    }),
    children: (builtLayer.children || []).map((ch, idx) => ({
      ...ch,
      _key: existingBg?.children?.[idx]?._key || generateNodeKey(),
    })),
  };

  const withoutOldBg = existingChildren.filter(
    (ch) => !isBackgroundLayerNode(ch),
  );
  const nextChildren = [nextLayer, ...withoutOldBg];

  const updatedTree = mutateNodeInTree(store.currentJson, hostKey, () => ({
    ...styledHost,
    children: nextChildren,
  }));

  if (
    Math.abs(config.parallaxSpeed) > 0.001 ||
    config.parallaxMode === "window"
  ) {
    await ensureUlonMotionScriptInGlobalJs();
  }

  await store.persist(updatedTree);
}

export async function removeNodeBackgroundLayer(
  hostKey: string,
): Promise<void> {
  if (!hostKey) return;
  const store = useCanvasStore.getState();
  const updatedTree = mutateNodeInTree(store.currentJson, hostKey, (node) => {
    const children = Array.isArray(node.children) ? node.children : [];
    const filtered = children.filter((ch) => !isBackgroundLayerNode(ch));
    return { ...node, children: filtered };
  });

  await store.persist(updatedTree);
}

export async function applyMotionToAllCanvasSections(params: {
  scrollAnim: ScrollAnimType;
  staggerLists: boolean;
  parallaxBgSpeed: number;
  countUpStats: boolean;
}): Promise<number> {
  const { scrollAnim, staggerLists, parallaxBgSpeed, countUpStats } = params;
  const store = useCanvasStore.getState();
  const tree = store.currentJson;
  if (!tree || tree.length === 0) return 0;

  let touched = 0;

  function patchListContainer(node: HtmlNode): HtmlNode {
    const tag = (node.tag || "").toLowerCase();
    const cls = (node.class || "").toLowerCase();

    let nextNode = node;

    if (
      staggerLists &&
      (tag === "ul" || cls.includes("__grid") || cls.includes("__list")) &&
      Array.isArray(node.children) &&
      node.children.length >= 2
    ) {
      nextNode = {
        ...nextNode,
        attributes: {
          ...(nextNode.attributes || {}),
          "data-anim-stagger": "85",
        },
      };
      touched += 1;
    }

    if (
      countUpStats &&
      (cls.includes("metric-value") ||
        cls.includes("__value") ||
        cls.includes("stats")) &&
      nextNode.text &&
      /\d/.test(nextNode.text)
    ) {
      nextNode = {
        ...nextNode,
        attributes: {
          ...(nextNode.attributes || {}),
          "data-countup": "true",
        },
      };
      touched += 1;
    }

    if (
      Math.abs(parallaxBgSpeed) > 0.001 &&
      (cls.includes("section-bg__img") || cls.includes("hero__bg"))
    ) {
      nextNode = {
        ...nextNode,
        attributes: {
          ...(nextNode.attributes || {}),
          "data-parallax": String(parallaxBgSpeed),
          "data-parallax-mobile": "off",
        },
      };
      touched += 1;
    }

    if (Array.isArray(nextNode.children) && nextNode.children.length > 0) {
      nextNode = {
        ...nextNode,
        children: nextNode.children.map(patchListContainer),
      };
    }

    return nextNode;
  }

  const nextTree = tree.map((rootNode, idx) => {
    const tag = (rootNode.tag || "").toLowerCase();
    const cls = (rootNode.class || "").toLowerCase();
    const isHeader = tag === "header" || cls.includes("header");
    const isHero = idx === 0 || cls.includes("hero");

    let updated = patchListContainer(rootNode);

    if (!isHeader && scrollAnim !== "none") {
      updated = applyMotionAttributesToNode(updated, {
        ...DEFAULT_SECTION_MOTION,
        scrollAnim,
        delayMs: isHero ? 0 : 60,
        once: true,
      });
      touched += 1;
    }

    return updated;
  });

  if (touched > 0) {
    await ensureUlonMotionScriptInGlobalJs();
    await store.persist(nextTree);
  }

  return touched;
}

export function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1920,
  quality = 0.84,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Выберите изображение (PNG, JPG, WebP, SVG)"));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Не удалось прочитать файл"));
        return;
      }

      if (file.type === "image/svg+xml") {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const natW = Math.max(1, img.naturalWidth);
        const natH = Math.max(1, img.naturalHeight);
        const ratio = natW > maxWidth ? maxWidth / natW : 1;
        const targetW = Math.round(natW * ratio);
        const targetH = Math.round(natH * ratio);

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL("image/webp", quality));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => reject(new Error("Ошибка чтения файла"));
    reader.readAsDataURL(file);
  });
}
