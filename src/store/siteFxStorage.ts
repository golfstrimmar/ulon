import {
  DEFAULT_GLOBAL_SITE_BG,
  GLOBAL_BG_PATTERNS,
  type GlobalSiteBackgroundConfig,
} from "@/actions/ai/motionPresets";

export const SITE_FX_UPDATED_EVENT = "ulon-site-fx-updated";

const IDB_NAME = "ulon_site_fx_db";
const IDB_STORE = "settings";
const IDB_KEY = "global_site_fx";
const LS_FALLBACK_KEY = "ulon_global_site_fx_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function normalizeGlobalSiteFx(
  input?: Partial<GlobalSiteBackgroundConfig> | null,
): GlobalSiteBackgroundConfig {
  if (!input || typeof input !== "object") {
    return { ...DEFAULT_GLOBAL_SITE_BG };
  }

  return {
    imageSrc: typeof input.imageSrc === "string" ? input.imageSrc.trim() : "",
    patternId: input.patternId || DEFAULT_GLOBAL_SITE_BG.patternId,
    overlayColor:
      typeof input.overlayColor === "string" && input.overlayColor.trim()
        ? input.overlayColor.trim()
        : DEFAULT_GLOBAL_SITE_BG.overlayColor,
    overlayOpacity:
      typeof input.overlayOpacity === "number" &&
      Number.isFinite(input.overlayOpacity)
        ? Math.max(0, Math.min(100, Math.round(input.overlayOpacity)))
        : DEFAULT_GLOBAL_SITE_BG.overlayOpacity,
    blurPx:
      typeof input.blurPx === "number" && Number.isFinite(input.blurPx)
        ? Math.max(0, Math.min(40, Math.round(input.blurPx * 10) / 10))
        : DEFAULT_GLOBAL_SITE_BG.blurPx,
    scale:
      typeof input.scale === "number" && Number.isFinite(input.scale)
        ? Math.max(1, Math.min(1.6, Math.round(input.scale * 100) / 100))
        : DEFAULT_GLOBAL_SITE_BG.scale,
    objectPosition:
      input.objectPosition === "top" || input.objectPosition === "bottom"
        ? input.objectPosition
        : "center",
    parallaxSpeed:
      typeof input.parallaxSpeed === "number" &&
      Number.isFinite(input.parallaxSpeed)
        ? Math.max(
            -0.6,
            Math.min(0.6, Math.round(input.parallaxSpeed * 100) / 100),
          )
        : DEFAULT_GLOBAL_SITE_BG.parallaxSpeed,
    parallaxMode:
      input.parallaxMode === "zoom" || input.parallaxMode === "horizontal"
        ? input.parallaxMode
        : "move",
    motionLevel:
      input.motionLevel === "subtle" || input.motionLevel === "dynamic"
        ? input.motionLevel
        : "none",
    readingProgress: Boolean(input.readingProgress),
  };
}

function openSiteFxDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isBrowser() || typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Failed to open siteFx DB"));
  });
}

function readLocalFallback(): GlobalSiteBackgroundConfig | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    return normalizeGlobalSiteFx(
      JSON.parse(raw) as Partial<GlobalSiteBackgroundConfig>,
    );
  } catch {
    return null;
  }
}

function writeLocalFallback(cfg: GlobalSiteBackgroundConfig): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(cfg));
  } catch {
    // ignore quota errors
  }
}

export async function getGlobalSiteFx(): Promise<GlobalSiteBackgroundConfig> {
  if (!isBrowser()) return { ...DEFAULT_GLOBAL_SITE_BG };

  try {
    const db = await openSiteFxDb();
    const result = await new Promise<GlobalSiteBackgroundConfig | null>(
      (resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(IDB_KEY);
        req.onsuccess = () => {
          resolve(
            req.result
              ? normalizeGlobalSiteFx(
                  req.result as Partial<GlobalSiteBackgroundConfig>,
                )
              : null,
          );
        };
        req.onerror = () => reject(req.error);
      },
    );
    db.close();
    if (result) return result;
  } catch {
    // fallback to localStorage
  }

  return readLocalFallback() ?? { ...DEFAULT_GLOBAL_SITE_BG };
}

export async function saveGlobalSiteFx(
  partial: Partial<GlobalSiteBackgroundConfig>,
): Promise<GlobalSiteBackgroundConfig> {
  const current = await getGlobalSiteFx().catch(() => ({
    ...DEFAULT_GLOBAL_SITE_BG,
  }));
  const merged = normalizeGlobalSiteFx({ ...current, ...partial });

  writeLocalFallback(merged);

  if (isBrowser()) {
    try {
      const db = await openSiteFxDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        const store = tx.objectStore(IDB_STORE);
        const req = store.put(merged, IDB_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      db.close();
    } catch {
      // localStorage already updated
    }

    window.dispatchEvent(
      new CustomEvent(SITE_FX_UPDATED_EVENT, { detail: merged }),
    );
  }

  return merged;
}

export async function resetGlobalSiteFx(): Promise<GlobalSiteBackgroundConfig> {
  return saveGlobalSiteFx({ ...DEFAULT_GLOBAL_SITE_BG });
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildGlobalSiteFxRenderArtifacts(
  config: GlobalSiteBackgroundConfig,
): {
  htmlPrefix: string;
  cssText: string;
  needsMotionScript: boolean;
} {
  const hasImage = Boolean(config.imageSrc.trim());
  const pattern = GLOBAL_BG_PATTERNS.find((p) => p.id === config.patternId);
  const hasPattern = Boolean(pattern && pattern.id !== "none");
  const hasAnyBg = hasImage || hasPattern;
  const hasParallax = hasImage && Math.abs(config.parallaxSpeed) > 0.001;

  const htmlParts: string[] = [];

  if (config.readingProgress) {
    htmlParts.push(
      '<div class="ulon-reading-progress" data-scroll-progress="true" aria-hidden="true"></div>',
    );
  }

  if (hasAnyBg) {
    const innerParts: string[] = [];

    if (hasImage) {
      const parallaxAttrs = hasParallax
        ? ` data-parallax="${config.parallaxSpeed}"${
            config.parallaxMode !== "move"
              ? ` data-parallax-mode="${config.parallaxMode}"`
              : ""
          }`
        : "";

      innerParts.push(
        `<img class="ulon-global-bg__img" src="${escapeHtmlAttr(config.imageSrc)}" alt=""${parallaxAttrs} />`,
      );
    }

    if (hasPattern) {
      innerParts.push('<div class="ulon-global-bg__pattern"></div>');
    }

    if (hasImage && config.overlayOpacity > 0) {
      innerParts.push('<div class="ulon-global-bg__overlay"></div>');
    }

    htmlParts.push(
      `<div id="ulon-global-site-bg" class="ulon-global-bg" aria-hidden="true">\n  ${innerParts.join("\n  ")}\n</div>`,
    );
  }

  const cssRules: string[] = [];

  if (hasAnyBg) {
    cssRules.push(`.ulon-global-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}
body > *:not(#ulon-global-site-bg):not(.ulon-reading-progress):not(script):not(style) {
  position: relative;
  z-index: 1;
}`);

    if (hasImage) {
      const effectiveScale = hasParallax
        ? Math.max(1.14, config.scale)
        : config.scale;
      const imgTop =
        hasParallax && config.parallaxMode === "move" ? "-12%" : "0";
      const imgHeight =
        hasParallax && config.parallaxMode === "move" ? "124%" : "100%";
      const filterLine =
        config.blurPx > 0 ? `\n  filter: blur(${config.blurPx}px);` : "";
      const scaleLine =
        effectiveScale !== 1 ? `\n  scale: ${effectiveScale};` : "";

      cssRules.push(`.ulon-global-bg__img {
  position: absolute;
  left: 0;
  top: ${imgTop};
  width: 100%;
  height: ${imgHeight};
  object-fit: cover;
  object-position: ${config.objectPosition};
  display: block;${hasParallax ? "\n  will-change: translate, scale;" : ""}${filterLine}${scaleLine}
}`);
    }

    if (hasPattern && pattern) {
      const sizeLine = pattern.cssBackgroundSize
        ? `\n  background-size: ${pattern.cssBackgroundSize};`
        : "";
      cssRules.push(`.ulon-global-bg__pattern {
  position: absolute;
  inset: 0;
  background-image: ${pattern.cssBackground};${sizeLine}
  pointer-events: none;
}`);
    }

    if (hasImage && config.overlayOpacity > 0) {
      cssRules.push(`.ulon-global-bg__overlay {
  position: absolute;
  inset: 0;
  background-color: ${config.overlayColor};
  opacity: ${(config.overlayOpacity / 100).toFixed(2)};
  pointer-events: none;
}`);
    }
  }

  return {
    htmlPrefix: htmlParts.join("\n"),
    cssText: cssRules.join("\n\n"),
    needsMotionScript:
      hasParallax || config.readingProgress || config.motionLevel !== "none",
  };
}
