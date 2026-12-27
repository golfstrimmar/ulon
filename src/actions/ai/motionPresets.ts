import type { HtmlNode } from "@/types/HtmlNode";

export type ScrollAnimType =
  | "none"
  | "fade-up"
  | "fade-down"
  | "fade-left"
  | "fade-right"
  | "fade-in"
  | "zoom-in"
  | "blur-in"
  | "flip-up";

export type HoverFxType =
  "none" | "lift" | "glow" | "zoom-img" | "shine" | "press";
export type AmbientFxType =
  "none" | "float" | "flicker" | "shadow-pulse" | "breathe" | "ping-ring";
export type ParallaxMode = "move" | "horizontal" | "zoom" | "window";

export type SiteMotionLevel = "none" | "subtle" | "dynamic";

export type SiteParallaxScope = "off" | "accents" | "all";

export type GlobalBgPatternId =
  "none" | "dots" | "grid" | "diagonal" | "radial-glow";

export interface SectionMotionConfig {
  scrollAnim: ScrollAnimType | "auto";
  staggerChildren: boolean;
  durationMs: number;
  delayMs: number;
  once: boolean;
  parallaxSpeed: number; // -0.5 .. 0.5, 0 = off
  parallaxMode: ParallaxMode;
  parallaxMobile: boolean;
  countUp: boolean;
}

export interface GlobalSiteBackgroundConfig {
  imageSrc: string;
  patternId: GlobalBgPatternId;
  overlayColor: string;
  overlayOpacity: number; // 0 .. 100
  blurPx: number; // 0 .. 30
  scale: number; // 1 .. 1.4
  objectPosition: "center" | "top" | "bottom";
  parallaxSpeed: number; // 0 .. 0.5
  parallaxMode: ParallaxMode;
  motionLevel: SiteMotionLevel;
  readingProgress: boolean;
}

export const DEFAULT_SECTION_MOTION: SectionMotionConfig = {
  scrollAnim: "auto",
  staggerChildren: false,
  durationMs: 650,
  delayMs: 0,
  once: true,
  parallaxSpeed: 0,
  parallaxMode: "move",
  parallaxMobile: false,
  countUp: false,
};

export const DEFAULT_GLOBAL_SITE_BG: GlobalSiteBackgroundConfig = {
  imageSrc: "",
  patternId: "none",
  overlayColor: "#090d16",
  overlayOpacity: 45,
  blurPx: 0,
  scale: 1,
  objectPosition: "center",
  parallaxSpeed: 0.15,
  parallaxMode: "move",
  motionLevel: "none",
  readingProgress: false,
};

export const ULON_MOTION_COMPONENT_NAME = "ulon-motion";

export interface ScrollAnimOption {
  id: ScrollAnimType;
  label: string;
  desc: string;
}

export const SCROLL_ANIM_OPTIONS: ScrollAnimOption[] = [
  { id: "none", label: "None", desc: "Без анимации появления" },
  { id: "fade-up", label: "Fade Up", desc: "Плавный подъём снизу вверх" },
  { id: "fade-down", label: "Fade Down", desc: "Появление сверху вниз" },
  { id: "fade-left", label: "Slide Left", desc: "Выезд справа налево" },
  { id: "fade-right", label: "Slide Right", desc: "Выезд слева направо" },
  { id: "fade-in", label: "Fade In", desc: "Мягкое проявление прозрачности" },
  { id: "zoom-in", label: "Zoom In", desc: "Лёгкое приближение (0.94 → 1)" },
  { id: "blur-in", label: "Blur In", desc: "Проявление из расфокуса" },
  { id: "flip-up", label: "Flip Up", desc: "Объёмный 3D-разворот" },
];

export interface HoverFxOption {
  id: HoverFxType;
  label: string;
  desc: string;
  cssSnippet: string;
}

export const HOVER_FX_OPTIONS: HoverFxOption[] = [
  {
    id: "lift",
    label: "Lift",
    desc: "Подъём карточки вверх при наведении",
    cssSnippet:
      "transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, border-color 0.25s ease;\n&:hover {\n  transform: translateY(-5px);\n}",
  },
  {
    id: "glow",
    label: "Glow",
    desc: "Акцентная подсветка рамки и свечение при наведении",
    cssSnippet:
      "transition: border-color 0.25s ease, box-shadow 0.25s ease;\n&:hover {\n  border-color: var(--site-primary, #6366f1);\n  box-shadow: 0 10px 28px -6px color-mix(in srgb, var(--site-primary, #6366f1) 35%, transparent);\n}",
  },
  {
    id: "zoom-img",
    label: "Zoom Img",
    desc: "Плавный зум картинок внутри контейнера при наведении",
    cssSnippet:
      "overflow: hidden;\nimg {\n  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);\n}\n&:hover img {\n  transform: scale(1.07);\n}",
  },
  {
    id: "shine",
    label: "Shine",
    desc: "Световой блик, пробегающий по кнопке/карточке при наведении",
    cssSnippet:
      'position: relative;\noverflow: hidden;\n&::after {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: -120%;\n  width: 60%;\n  height: 100%;\n  background: linear-gradient(120deg, transparent, rgba(255, 255, 255, 0.28), transparent);\n  transform: skewX(-20deg);\n  transition: left 0.55s ease;\n  pointer-events: none;\n}\n&:hover::after {\n  left: 140%;\n}',
  },
  {
    id: "press",
    label: "Press",
    desc: "Тактильное сжатие при нажатии",
    cssSnippet:
      "transition: transform 0.15s ease;\n&:active {\n  transform: scale(0.96);\n}",
  },
];

export interface AmbientFxOption {
  id: AmbientFxType;
  label: string;
  desc: string;
  cssSnippet: string;
}

export const AMBIENT_FX_OPTIONS: AmbientFxOption[] = [
  {
    id: "float",
    label: "Float",
    desc: "Постоянное плавное парение вверх-вниз",
    cssSnippet:
      "animation: ulonFloat 4.5s ease-in-out infinite;\n@keyframes ulonFloat {\n  0%, 100% { transform: translateY(0px); }\n  50% { transform: translateY(-7px); }\n}",
  },
  {
    id: "flicker",
    label: "Flicker",
    desc: "Плавное мерцание прозрачности",
    cssSnippet:
      "animation: ulonFlicker 2.6s ease-in-out infinite;\n@keyframes ulonFlicker {\n  0%, 100% { opacity: 1; }\n  50% { opacity: 0.45; }\n}",
  },
  {
    id: "shadow-pulse",
    label: "Shadow",
    desc: "Тень плавно увеличивается и уменьшается",
    cssSnippet:
      "animation: ulonShadowPulse 3s ease-in-out infinite;\n@keyframes ulonShadowPulse {\n  0%, 100% { box-shadow: 0 4px 14px -2px color-mix(in srgb, var(--site-primary, #6366f1) 20%, transparent); }\n  50% { box-shadow: 0 14px 34px 2px color-mix(in srgb, var(--site-primary, #6366f1) 48%, transparent); }\n}",
  },
  {
    id: "breathe",
    label: "Breathe",
    desc: "Мягкое увеличение и сжатие масштаба",
    cssSnippet:
      "animation: ulonBreathe 3.6s ease-in-out infinite;\n@keyframes ulonBreathe {\n  0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.035); }\n}",
  },
  {
    id: "ping-ring",
    label: "Halo",
    desc: "Расходящийся от краёв световой ореол",
    cssSnippet:
      "animation: ulonHalo 2.6s ease-out infinite;\n@keyframes ulonHalo {\n  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--site-primary, #6366f1) 45%, transparent); }\n  75%, 100% { box-shadow: 0 0 0 12px transparent; }\n}",
  },
];

export const PARALLAX_SPEED_PRESETS: Array<{
  label: string;
  value: number;
  desc: string;
}> = [
  { label: "Off", value: 0, desc: "Параллакс выключен" },
  { label: "Subtle (0.15)", value: 0.15, desc: "Деликатная глубина" },
  { label: "Medium (0.3)", value: 0.3, desc: "Выраженный сдвиг фона" },
  { label: "Strong (0.45)", value: 0.45, desc: "Глубокий параллакс" },
  { label: "Counter (-0.2)", value: -0.2, desc: "Встречное движение" },
];

export const SITE_MOTION_LEVEL_OPTIONS: Array<{
  id: SiteMotionLevel;
  label: string;
  desc: string;
}> = [
  { id: "none", label: "Static", desc: "Без scroll-анимаций" },
  { id: "subtle", label: "Subtle", desc: "Мягкое появление + hover" },
  {
    id: "dynamic",
    label: "Dynamic",
    desc: "Каскады, счётчики + motion",
  },
];

export const SITE_PARALLAX_SCOPE_OPTIONS: Array<{
  id: SiteParallaxScope;
  label: string;
  desc: string;
}> = [
  { id: "off", label: "Off", desc: "Без параллакса" },
  {
    id: "accents",
    label: "Hero & CTA",
    desc: "Параллакс на ключевых фоновых секциях",
  },
  {
    id: "all",
    label: "Full Site",
    desc: "Параллакс на всех фоновых слоях и карточках",
  },
];

export const GLOBAL_BG_PATTERNS: Array<{
  id: GlobalBgPatternId;
  label: string;
  cssBackground: string;
  cssBackgroundSize?: string;
}> = [
  {
    id: "none",
    label: "None",
    cssBackground: "none",
  },
  {
    id: "dots",
    label: "Dots Matrix",
    cssBackground:
      "radial-gradient(color-mix(in srgb, var(--site-text-muted, #64748b) 24%, transparent) 1px, transparent 1px)",
    cssBackgroundSize: "24px 24px",
  },
  {
    id: "grid",
    label: "Architectural Grid",
    cssBackground:
      "linear-gradient(to right, color-mix(in srgb, var(--site-border, #cbd5e1) 35%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--site-border, #cbd5e1) 35%, transparent) 1px, transparent 1px)",
    cssBackgroundSize: "40px 40px",
  },
  {
    id: "diagonal",
    label: "Diagonal Lines",
    cssBackground:
      "repeating-linear-gradient(135deg, color-mix(in srgb, var(--site-border, #cbd5e1) 24%, transparent) 0px, color-mix(in srgb, var(--site-border, #cbd5e1) 24%, transparent) 1px, transparent 1px, transparent 18px)",
  },
  {
    id: "radial-glow",
    label: "Ambient Glow",
    cssBackground:
      "radial-gradient(700px circle at 85% 15%, color-mix(in srgb, var(--site-primary, #4f46e5) 14%, transparent), transparent 70%), radial-gradient(600px circle at 15% 80%, color-mix(in srgb, var(--site-accent, #06b6d4) 12%, transparent), transparent 70%)",
  },
];

export function buildMotionAttributes(
  config: Partial<SectionMotionConfig>,
): Record<string, string> {
  const attrs: Record<string, string> = {};

  if (
    config.scrollAnim &&
    config.scrollAnim !== "none" &&
    config.scrollAnim !== "auto"
  ) {
    attrs["data-anim"] = config.scrollAnim;
    if (typeof config.durationMs === "number" && config.durationMs !== 650) {
      attrs["data-anim-duration"] = String(Math.max(100, config.durationMs));
    }
    if (typeof config.delayMs === "number" && config.delayMs > 0) {
      attrs["data-anim-delay"] = String(config.delayMs);
    }
    if (config.once === false) {
      attrs["data-anim-once"] = "false";
    }
  }

  if (config.staggerChildren) {
    attrs["data-anim-stagger"] = "85";
  }

  const isWindow = config.parallaxMode === "window";
  if (
    isWindow ||
    (typeof config.parallaxSpeed === "number" && config.parallaxSpeed !== 0)
  ) {
    attrs["data-parallax"] = isWindow ? "1" : String(config.parallaxSpeed);
    if (config.parallaxMode && config.parallaxMode !== "move") {
      attrs["data-parallax-mode"] = config.parallaxMode;
    }
    if (config.parallaxMobile === false) {
      attrs["data-parallax-mobile"] = "off";
    }
  }

  if (config.countUp) {
    attrs["data-countup"] = "true";
  }

  return attrs;
}

export function applyMotionAttributesToNode(
  node: HtmlNode,
  config: Partial<SectionMotionConfig>,
): HtmlNode {
  const motionAttrs = buildMotionAttributes(config);
  const nextAttrs: Record<string, string> = { ...(node.attributes || {}) };

  const managedKeys = [
    "data-anim",
    "data-anim-duration",
    "data-anim-delay",
    "data-anim-once",
    "data-anim-stagger",
    "data-parallax",
    "data-parallax-mode",
    "data-parallax-mobile",
    "data-countup",
  ];
  for (const k of managedKeys) {
    delete nextAttrs[k];
  }
  Object.assign(nextAttrs, motionAttrs);

  return {
    ...node,
    attributes: nextAttrs,
  };
}

export function buildSectionBackgroundLayerNode(params: {
  imageSrc: string;
  alt?: string;
  overlayColor?: string;
  overlayOpacity?: number;
  blurPx?: number;
  scale?: number;
  objectPosition?: "center" | "top" | "bottom";
  parallaxSpeed?: number;
  parallaxMode?: ParallaxMode;
  parallaxMobile?: boolean;
}): HtmlNode {
  const {
    imageSrc,
    alt = "Section background",
    overlayColor = "#090d16",
    overlayOpacity = 45,
    blurPx = 0,
    scale = 1,
    objectPosition = "center",
    parallaxSpeed = 0,
    parallaxMode = "move",
    parallaxMobile = false,
  } = params;

  const isWindow = parallaxMode === "window";
  const hasParallax = isWindow || Math.abs(parallaxSpeed) > 0.001;
  const effectiveScale =
    hasParallax && !isWindow ? Math.max(1.14, scale) : scale;
  const filterPart = blurPx > 0 ? `filter: blur(${blurPx}px); ` : "";
  const scalePart = effectiveScale !== 1 ? `scale: ${effectiveScale}; ` : "";
  const imgBleedCss =
    hasParallax && parallaxMode === "move"
      ? "position: absolute; left: 0; top: -12%; width: 100%; height: 124%;"
      : isWindow
        ? "position: absolute; left: 0; top: 0; width: 100%; height: 100%;"
        : "position: absolute; inset: 0; width: 100%; height: 100%;";

  const imgAttrs: Record<string, string> = {
    src: imageSrc,
    alt,
  };
  if (hasParallax) {
    imgAttrs["data-parallax"] = isWindow ? "1" : String(parallaxSpeed);
    if (parallaxMode !== "move") {
      imgAttrs["data-parallax-mode"] = parallaxMode;
    }
    if (!parallaxMobile) {
      imgAttrs["data-parallax-mobile"] = "off";
    }
  }

  const children: HtmlNode[] = [
    {
      tag: "img",
      text: "",
      class: "section-bg__img",
      style: `${imgBleedCss} object-fit: cover; object-position: ${objectPosition}; display: block; will-change: translate, scale; ${filterPart}${scalePart}`,
      attributes: imgAttrs,
      children: [],
    },
  ];

  const clampedOverlay = Math.max(0, Math.min(100, overlayOpacity));
  if (clampedOverlay > 0) {
    children.push({
      tag: "div",
      text: "",
      class: "section-bg__overlay",
      style: `position: absolute; inset: 0; background-color: ${overlayColor}; opacity: ${(clampedOverlay / 100).toFixed(2)}; pointer-events: none;`,
      attributes: { "aria-hidden": "true" },
      children: [],
    });
  }

  return {
    tag: "div",
    text: "",
    class: "section-bg is",
    style:
      "position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;",
    attributes: { "data-bg-layer": "true", "aria-hidden": "true" },
    children,
  };
}

/**
 * Generates the universal runtime script for scroll reveal, stagger, count-up,
 * parallax (works both in standalone HTML and inside Plaza's auto-sized PreviewArea iframe),
 * and reading progress bar.
 */
export function buildUlonMotionScript(): string {
  return `/* @component: ${ULON_MOTION_COMPONENT_NAME} */
(function () {
  var STYLE_ID = 'ulon-motion-styles';

  function ensureMotionStyles() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) return;
    var css = [
      'html[data-ulon-motion="ready"] [data-anim]:not([data-anim="none"]) {',
      '  opacity: 0;',
      '  transition-property: opacity, transform, filter;',
      '  transition-duration: var(--ulon-anim-dur, 650ms);',
      '  transition-delay: var(--ulon-anim-delay, 0ms);',
      '  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);',
      '  will-change: opacity, transform;',
      '}',
      'html[data-ulon-motion="ready"] [data-anim="fade-up"] { transform: translate3d(0, 28px, 0); }',
      'html[data-ulon-motion="ready"] [data-anim="fade-down"] { transform: translate3d(0, -28px, 0); }',
      'html[data-ulon-motion="ready"] [data-anim="fade-left"] { transform: translate3d(32px, 0, 0); }',
      'html[data-ulon-motion="ready"] [data-anim="fade-right"] { transform: translate3d(-32px, 0, 0); }',
      'html[data-ulon-motion="ready"] [data-anim="fade-in"] { transform: none; }',
      'html[data-ulon-motion="ready"] [data-anim="zoom-in"] { transform: scale(0.94); }',
      'html[data-ulon-motion="ready"] [data-anim="blur-in"] { filter: blur(10px); transform: translate3d(0, 14px, 0); }',
      'html[data-ulon-motion="ready"] [data-anim="flip-up"] { transform: perspective(900px) rotateX(12deg) translate3d(0, 20px, 0); }',
      'html[data-ulon-motion="ready"] [data-anim][data-anim-state="in"] {',
      '  opacity: 1;',
      '  transform: none;',
      '  filter: none;',
      '}',
      'html[data-ulon-motion="ready"] [data-anim-stagger] > * {',
      '  opacity: 0;',
      '  transform: translate3d(0, 22px, 0);',
      '  transition: opacity 550ms cubic-bezier(0.22, 1, 0.36, 1), transform 550ms cubic-bezier(0.22, 1, 0.36, 1);',
      '  transition-delay: var(--ulon-stagger-delay, 0ms);',
      '}',
      'html[data-ulon-motion="ready"] [data-anim-stagger][data-anim-state="in"] > * {',
      '  opacity: 1;',
      '  transform: none;',
      '}',
      '[data-scroll-progress] {',
      '  position: fixed;',
      '  top: 0;',
      '  left: 0;',
      '  width: 100%;',
      '  height: 3px;',
      '  transform-origin: left center;',
      '  transform: scaleX(0);',
      '  background: linear-gradient(90deg, var(--site-primary, #4f46e5), var(--site-accent, #06b6d4));',
      '  z-index: 9990;',
      '  pointer-events: none;',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  html[data-ulon-motion="ready"] [data-anim],',
      '  html[data-ulon-motion="ready"] [data-anim-stagger] > * {',
      '    opacity: 1 !important;',
      '    transform: none !important;',
      '    filter: none !important;',
      '    transition: none !important;',
      '  }',
      '}'
    ].join('\\n');

    var styleTag = document.createElement('style');
    styleTag.id = STYLE_ID;
    styleTag.textContent = css;
    if (document.head) {
      document.head.appendChild(styleTag);
    }
  }

  function getHostFrame() {
    try {
      if (window.parent && window.parent !== window && window.frameElement) {
        return { win: window.parent, frame: window.frameElement };
      }
    } catch (e) {}
    return null;
  }

  function isAutoSizedIframe() {
    var host = getHostFrame();
    if (!host) return false;
    return document.documentElement.scrollHeight <= window.innerHeight + 6;
  }

  function getViewportMetrics(elRect) {
    var host = getHostFrame();
    if (host && document.documentElement.scrollHeight <= window.innerHeight + 6) {
      var frameRect = host.frame.getBoundingClientRect();
      var parentH = host.win.innerHeight || window.innerHeight;
      var absTop = frameRect.top + elRect.top;
      var absBottom = frameRect.top + elRect.bottom;
      return {
        top: absTop,
        bottom: absBottom,
        height: elRect.height,
        vpHeight: parentH,
        scrollY: host.win.scrollY || 0,
        maxScroll: Math.max(1, host.win.document.documentElement.scrollHeight - parentH)
      };
    }
    var vpH = window.innerHeight || document.documentElement.clientHeight || 800;
    return {
      top: elRect.top,
      bottom: elRect.bottom,
      height: elRect.height,
      vpHeight: vpH,
      scrollY: window.scrollY || document.documentElement.scrollTop || 0,
      maxScroll: Math.max(1, document.documentElement.scrollHeight - vpH)
    };
  }

  function runCountUp(el) {
    if (el.dataset.countupDone === 'true') return;
    el.dataset.countupDone = 'true';

    var raw = el.dataset.countupOriginal || el.textContent || '';
    if (!el.dataset.countupOriginal) {
      el.dataset.countupOriginal = raw;
    }

    var match = raw.trim().match(/^([^\\d-]*)(-?\\d[\\d,\\s]*(?:\\.\\d+)?)(.*)$/);
    if (!match) return;

    var prefix = match[1] || '';
    var numRaw = match[2] || '0';
    var suffix = match[3] || '';
    var hasComma = numRaw.indexOf(',') !== -1;
    var hasSpace = numRaw.indexOf(' ') !== -1;
    var cleanNumStr = numRaw.replace(/[,\\s]/g, '');
    var target = parseFloat(cleanNumStr);
    if (!isFinite(target) || target === 0) return;

    var dotIdx = cleanNumStr.indexOf('.');
    var decimals = dotIdx !== -1 ? cleanNumStr.length - dotIdx - 1 : 0;
    var duration = parseInt(el.dataset.countupDuration || '1100', 10) || 1100;
    var startTime = performance.now();

    function formatNum(val) {
      var fixed = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
      if (!hasComma && !hasSpace) return fixed;
      var parts = fixed.split('.');
      var sep = hasComma ? ',' : ' ';
      parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, sep);
      return parts.join('.');
    }

    function step(now) {
      var p = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + formatNum(target * eased) + suffix;
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    }

    requestAnimationFrame(step);
  }

  function prepareStaggerDelays() {
    document.querySelectorAll('[data-anim-stagger]').forEach(function (parent) {
      var stepMs = parseInt(parent.getAttribute('data-anim-stagger') || '85', 10);
      if (isNaN(stepMs) || stepMs <= 0) stepMs = 85;
      var children = parent.children;
      for (var i = 0; i < children.length; i++) {
        children[i].style.setProperty('--ulon-stagger-delay', (i * stepMs) + 'ms');
      }
    });

    document.querySelectorAll('[data-anim]').forEach(function (el) {
      var dur = el.getAttribute('data-anim-duration');
      var delay = el.getAttribute('data-anim-delay');
      if (dur) el.style.setProperty('--ulon-anim-dur', dur + 'ms');
      if (delay) el.style.setProperty('--ulon-anim-delay', delay + 'ms');
    });
  }

  function revealElement(el) {
    if (el.getAttribute('data-anim-state') !== 'in') {
      el.setAttribute('data-anim-state', 'in');
    }
    if (el.getAttribute('data-countup') === 'true') {
      runCountUp(el);
    }
  }

  function checkVisibilityAndReveal() {
    var targets = document.querySelectorAll('[data-anim], [data-anim-stagger], [data-countup]');
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      var rect = el.getBoundingClientRect();
      var m = getViewportMetrics(rect);
      var inView = m.top <= m.vpHeight * 0.96 && m.bottom >= -40;
      if (inView) {
        revealElement(el);
      } else if (el.getAttribute('data-anim-once') === 'false') {
        el.removeAttribute('data-anim-state');
      }
    }
  }

  function updateParallaxAndProgress() {
    var parallaxEls = document.querySelectorAll('[data-parallax]');
    var progressBars = document.querySelectorAll('[data-scroll-progress]');
    var headers = document.querySelectorAll('.site-header');
    var isMobile = window.innerWidth < 768;

    var docM = (parallaxEls.length > 0 || progressBars.length > 0)
      ? getViewportMetrics(document.body.getBoundingClientRect())
      : null;

    var writes = [];

    for (var i = 0; i < parallaxEls.length; i++) {
      var el = parallaxEls[i];
      var mode = el.getAttribute('data-parallax-mode') || 'move';
      var speed = parseFloat(el.getAttribute('data-parallax') || '0');
      if (mode !== 'window' && (!speed || isNaN(speed))) continue;

      if (isMobile && el.getAttribute('data-parallax-mobile') === 'off') {
        writes.push({ el: el, translate: '', scale: '', height: '' });
        continue;
      }

      var hostEl = el.parentElement || el;
      var isFixedHost =
        hostEl.id === 'ulon-global-site-bg' ||
        window.getComputedStyle(hostEl).position === 'fixed';

      if (isFixedHost && docM) {
        var scrollRatio = docM.maxScroll > 1 ? Math.max(0, Math.min(1, docM.scrollY / docM.maxScroll)) : 0;
        if (mode === 'zoom') {
          var fixedZoom = (1 + scrollRatio * Math.min(0.24, Math.abs(speed) * 0.45)).toFixed(4);
          writes.push({ el: el, scale: fixedZoom });
        } else if (mode === 'horizontal') {
          var fixedX = Math.max(-90, Math.min(90, Math.round((0.5 - scrollRatio) * speed * 240)));
          writes.push({ el: el, translate: fixedX + 'px 0px' });
        } else if (mode === 'window') {
          writes.push({ el: el, translate: '0px 0px' });
        } else {
          var fixedY = Math.max(-90, Math.min(90, Math.round((0.5 - scrollRatio) * speed * 240)));
          writes.push({ el: el, translate: '0px ' + fixedY + 'px' });
        }
        continue;
      }

      var rect = hostEl.getBoundingClientRect();
      var m = getViewportMetrics(rect);

      if (m.bottom < -120 || m.top > m.vpHeight + 120) continue;

      if (mode === 'window') {
        writes.push({
          el: el,
          translate: '0px ' + (-Math.round(m.top)) + 'px',
          height: Math.round(m.vpHeight) + 'px'
        });
        continue;
      }

      var centerOffset = (m.top + m.height / 2) - (m.vpHeight / 2);
      var maxShift = Math.min(120, Math.max(24, Math.round(m.height * 0.11)));

      if (mode === 'zoom') {
        var norm = Math.max(0, Math.min(1, 1 - (m.top / Math.max(1, m.vpHeight))));
        var zoomVal = (1 + norm * Math.min(0.24, Math.abs(speed) * 0.45)).toFixed(4);
        writes.push({ el: el, scale: zoomVal });
      } else if (mode === 'horizontal') {
        var shiftX = Math.max(-maxShift, Math.min(maxShift, Math.round(-centerOffset * speed * 0.45)));
        writes.push({ el: el, translate: shiftX + 'px 0px' });
      } else {
        var shiftY = Math.max(-maxShift, Math.min(maxShift, Math.round(-centerOffset * speed * 0.45)));
        writes.push({ el: el, translate: '0px ' + shiftY + 'px' });
      }
    }

    var curY = 0;
    if (headers.length > 0) {
      curY = (getHostFrame() && isAutoSizedIframe())
        ? (getHostFrame().win.scrollY || 0)
        : (window.scrollY || document.documentElement.scrollTop || 0);
    }

    // Batch all DOM writes after reads to avoid layout thrashing
    for (var w = 0; w < writes.length; w++) {
      var item = writes[w];
      if (item.translate !== undefined) item.el.style.translate = item.translate;
      if (item.scale !== undefined) item.el.style.scale = item.scale;
      if (item.height !== undefined) item.el.style.height = item.height;
    }

    if (progressBars.length > 0 && docM) {
      var ratio = Math.max(0, Math.min(1, docM.scrollY / docM.maxScroll));
      for (var p = 0; p < progressBars.length; p++) {
        progressBars[p].style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }
    }

    if (headers.length > 0) {
      for (var h = 0; h < headers.length; h++) {
        if (curY > 24) {
          headers[h].setAttribute('data-scrolled', 'true');
        } else {
          headers[h].removeAttribute('data-scrolled');
        }
      }
    }
  }

  var rafPending = false;
  function onScrollOrResize() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      updateParallaxAndProgress();
      var autoSized = isAutoSizedIframe();
      if (!autoSized && 'IntersectionObserver' in window && !window.__ulonMotionIO) {
        setupObservers();
      } else if (autoSized && window.__ulonMotionIO) {
        try { window.__ulonMotionIO.disconnect(); } catch (e) {}
        window.__ulonMotionIO = null;
      }
      if (autoSized || !window.__ulonMotionIO || !('IntersectionObserver' in window) || getHostFrame()) {
        checkVisibilityAndReveal();
      }
    });
  }

  function setupObservers() {
    if (window.__ulonMotionIO) {
      try { window.__ulonMotionIO.disconnect(); } catch (e) {}
      window.__ulonMotionIO = null;
    }

    if (isAutoSizedIframe() || !('IntersectionObserver' in window)) {
      checkVisibilityAndReveal();
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (entry.isIntersecting) {
          revealElement(entry.target);
          if (entry.target.getAttribute('data-anim-once') !== 'false') {
            io.unobserve(entry.target);
          }
        } else if (entry.target.getAttribute('data-anim-once') === 'false') {
          entry.target.removeAttribute('data-anim-state');
        }
      }
    }, { threshold: 0.01, rootMargin: '0px 0px -2% 0px' });

    var targets = document.querySelectorAll('[data-anim], [data-anim-stagger], [data-countup]');
    for (var j = 0; j < targets.length; j++) {
      io.observe(targets[j]);
    }
    window.__ulonMotionIO = io;
    checkVisibilityAndReveal();
  }

  function initUlonMotion() {
    ensureMotionStyles();
    document.documentElement.setAttribute('data-ulon-motion', 'ready');
    prepareStaggerDelays();
    setupObservers();
    updateParallaxAndProgress();

    if (!window.__ulonMotionBound) {
      window.__ulonMotionBound = true;
      window.addEventListener('scroll', onScrollOrResize, { passive: true });
      window.addEventListener('resize', onScrollOrResize, { passive: true });

      var host = getHostFrame();
      if (host) {
        try {
          host.win.addEventListener('scroll', onScrollOrResize, { passive: true });
          host.win.document.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true });
          host.win.addEventListener('resize', onScrollOrResize, { passive: true });
        } catch (e) {}
      }
    }
  }

  window.__ulonMotionReinit = initUlonMotion;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUlonMotion);
  } else {
    initUlonMotion();
  }
  setTimeout(initUlonMotion, 120);
})();
/* @end: ${ULON_MOTION_COMPONENT_NAME} */`;
}