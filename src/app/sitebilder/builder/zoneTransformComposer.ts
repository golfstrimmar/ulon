import type { HtmlNode } from "@/types/HtmlNode";
import type { BlueprintZoneNodesEntry } from "@/actions/ai/builders/skeletonLayoutComposer";
import type { CorporateBlueprintItem } from "../corporate/corporatePresets";
import type {
  SkeletonWireframeColumn,
  SkeletonZoneRole,
} from "../skeletons/pageSkeletonPresets";
import {
  getSlotContainerCss,
  unwrapSlotContainers,
} from "@/actions/ai/themeTokens";
import type { BuilderPanel } from "./panelModel";
import type { ZoneLayoutVariantId } from "./zoneLayoutVariants";
import { ZONE_LABELS } from "./zoneModel";
import { buildZoneTree, resolveBlockSlot, type ZoneAreaNode } from "./zoneTree";

const ZONE_COMPOSE_ORDER: SkeletonZoneRole[] = [
  "top-bar",
  "header",
  "hero",
  "toolbar",
  "sidebar-left",
  "main",
  "sidebar-right",
  "below-fold",
  "footer",
];

const ACCORDION_SCRIPT_NODE: HtmlNode = {
  tag: "script",
  text: "/* @component: accordion-container */\n(function () {\n  if (window.__accordionInit) return;\n  window.__accordionInit = true;\n  document.addEventListener('click', function (e) {\n    const header = e.target.closest('.accordion-header');\n    if (!header) return;\n    const item = header.parentElement;\n    if (!item || !item.classList.contains('accordion')) return;\n    const isActive = item.classList.contains('_is-active');\n    const parent = item.parentElement;\n    if (!parent) return;\n    function closeNested(el) {\n      if (!el) return;\n      el.querySelectorAll('.accordion._is-active').forEach(function (nested) {\n        nested.classList.remove('_is-active');\n        closeNested(nested.querySelector('.accordion-content'));\n      });\n    }\n    Array.from(parent.children).forEach(function (sibling) {\n      if (sibling !== item && sibling.classList.contains('accordion')) {\n        sibling.classList.remove('_is-active');\n        closeNested(sibling.querySelector('.accordion-content'));\n      }\n    });\n    if (isActive) {\n      item.classList.remove('_is-active');\n      closeNested(item.querySelector('.accordion-content'));\n    } else {\n      item.classList.add('_is-active');\n    }\n  });\n})();\n/* @end: accordion-container */",
  class: "",
  style: "",
  attributes: {},
  children: [],
};

const CAROUSEL_SCRIPT_NODE: HtmlNode = {
  tag: "script",
  text: "/* @component: .carousel-section */ (function () { function initCarousel() { document.querySelectorAll('.carouselSwiper').forEach(function (container) { if (container.swiper && container.swiper.initialized) { return; } const parentSection = container.closest('.carousel-section') || container.parentElement; const nextBtn = parentSection ? parentSection.querySelector('.carousel__btn--next') : null; const prevBtn = parentSection ? parentSection.querySelector('.carousel__btn--prev') : null; new Swiper(container, { slidesPerView: 1, spaceBetween: 12, loop: false, grabCursor: true, breakpointsBase: 'container', navigation: { nextEl: nextBtn, prevEl: prevBtn }, breakpoints: { 360: { slidesPerView: 1.25, spaceBetween: 14 }, 540: { slidesPerView: 2, spaceBetween: 16 }, 820: { slidesPerView: 3, spaceBetween: 20 }, 1120: { slidesPerView: 3.5, spaceBetween: 20 } }, observer: true, observeParents: true, resizeObserver: true }); }); } let cssLink = document.getElementById('swiper-css'); if (!cssLink) { cssLink = document.createElement('link'); cssLink.id = 'swiper-css'; cssLink.rel = 'stylesheet'; cssLink.href = '/vendor/swiper/swiper-bundle.min.css'; cssLink.addEventListener('load', function () { document.querySelectorAll('.carouselSwiper').forEach(function (c) { if (c.swiper) c.swiper.update(); }); }); document.head.appendChild(cssLink); } if (typeof Swiper !== 'undefined') { initCarousel(); } else { let script = document.getElementById('swiper-js'); if (!script) { script = document.createElement('script'); script.id = 'swiper-js'; script.src = '/vendor/swiper/swiper-bundle.min.js'; document.head.appendChild(script); } script.addEventListener('load', initCarousel); } })(); /* @end: .carousel-section */",
  class: "",
  style: "",
  attributes: {},
  children: [],
};

function isScriptHtmlNode(node: HtmlNode): boolean {
  return String(node?.tag ?? "").toLowerCase() === "script";
}

function splitVisualAndScripts(nodes: HtmlNode[]): {
  visual: HtmlNode[];
  scripts: HtmlNode[];
} {
  const visual: HtmlNode[] = [];
  const scripts: HtmlNode[] = [];
  for (const node of nodes) {
    if (isScriptHtmlNode(node)) {
      scripts.push(node);
    } else {
      visual.push(node);
    }
  }
  return { visual, scripts };
}

function makeDiv(
  className: string,
  style: string,
  children: HtmlNode[],
  attributes: Record<string, string> = {},
): HtmlNode {
  return {
    tag: "div",
    text: "",
    class: className,
    style,
    attributes,
    children,
  };
}

function buildTransformedAreaNode(
  node: ZoneAreaNode,
  slotNodesMap: Map<string, HtmlNode[]>,
  gapPx: number,
  extractedScripts: HtmlNode[],
  areaWidths?: Record<string, number>,
): HtmlNode {
  if (node.children.length === 0) {
    const contentNodes = unwrapSlotContainers(
      slotNodesMap.get(node.id) ?? [],
    );
    const slotGap = node.isCompact ? Math.min(10, gapPx) : gapPx;
    return makeDiv(
      node.isCompact ? "zone-slot zone-slot--compact" : "zone-slot",
      `${getSlotContainerCss()} display: flex; flex-direction: column; gap: ${slotGap}px;`,
      contentNodes,
      { "data-zone-slot": node.id },
    );
  }

  if (node.layoutId === "accordion") {
    extractedScripts.push(ACCORDION_SCRIPT_NODE);
    const items = node.children.map((child, idx) => {
      const childContent = buildTransformedAreaNode(
        child,
        slotNodesMap,
        gapPx,
        extractedScripts,
      );
      return makeDiv(
        idx === 0 ? "accordion _is-active" : "accordion",
        "position: relative; background-color: var(--accordion-bg); border: var(--site-border-width, 1px) solid var(--accordion-border); border-radius: var(--site-radius, 8px); box-shadow: var(--site-shadow, none); overflow: hidden; transition: border-color 0.2s ease, box-shadow 0.2s ease; box-sizing: border-box; &._is-active { border-color: var(--accordion-accent); & > .accordion-header { color: var(--accordion-accent); .svg-wrapper { transform: rotate(180deg); } } & > .accordion-content { grid-template-rows: 1fr !important; opacity: 1; } }",
        [
          {
            tag: "div",
            text: child.label,
            class: "accordion-header",
            style:
              "cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 18px; color: var(--accordion-header-color); font-family: var(--site-font-display, sans-serif); font-size: var(--site-size-body, 1rem); font-weight: 600; line-height: var(--site-line-height-heading, 1.25); text-align: left; user-select: none; box-sizing: border-box; transition: color 0.2s ease, background-color 0.2s ease; &:hover { color: var(--accordion-accent-hover); background-color: var(--accordion-hover-bg); }",
            attributes: {},
            children: [
              {
                tag: "i",
                text: "",
                class: "svg-wrapper",
                style:
                  "transition: transform 0.25s ease-in-out; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; line-height: 0; width: 20px; height: 20px; svg { width: 100%; height: 100%; display: block; }",
                attributes: { "aria-hidden": "true" },
                children: [
                  {
                    tag: "svg",
                    text: "",
                    class: "",
                    style: "",
                    attributes: {
                      xmlns: "http://www.w3.org/2000/svg",
                      fill: "none",
                      viewBox: "0 0 24 24",
                      "stroke-width": "1.5",
                      stroke: "currentColor",
                    },
                    children: [
                      {
                        tag: "path",
                        text: "",
                        class: "",
                        style: "",
                        attributes: {
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round",
                          d: "m19.5 8.25-7.5 7.5-7.5-7.5",
                        },
                        children: [],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          makeDiv(
            "accordion-content",
            "overflow: hidden; display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 0.25s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease;",
            [
              makeDiv(
                "accordion-wrap",
                "min-height: 0; overflow: hidden;",
                [
                  makeDiv(
                    "accordion-body",
                    "padding: 0 18px 16px; box-sizing: border-box;",
                    [childContent],
                  ),
                ],
              ),
            ],
          ),
        ],
      );
    });

    return makeDiv(
      "accordion-container",
      `--accordion-bg: var(--site-surface, #ffffff); --accordion-hover-bg: var(--site-surface-alt, #f8fafc); --accordion-border: var(--site-border, #cbd5e1); --accordion-header-color: var(--site-text, #0f172a); --accordion-text: var(--site-text-muted, #475569); --accordion-accent: var(--site-primary, #2563eb); --accordion-accent-hover: var(--site-primary-hover, #1d4ed8); width: 100%; display: flex; flex-direction: column; gap: ${Math.min(16, gapPx)}px; position: relative; font-family: var(--site-font-body, sans-serif); box-sizing: border-box;`,
      items,
      { "data-zone-transform": node.id },
    );
  }

  if (node.containerKind === "carousel") {
    extractedScripts.push(CAROUSEL_SCRIPT_NODE);
    const slides = node.children.map((child) => {
      const childContent = buildTransformedAreaNode(
        child,
        slotNodesMap,
        gapPx,
        extractedScripts,
      );
      return makeDiv(
        "swiper-slide swiper-slide--carousel",
        "box-sizing: border-box; height: auto;",
        [childContent],
      );
    });

    return {
      tag: "section",
      text: "",
      class: "carousel-section",
      style:
        "--carousel-bg: transparent; --carousel-surface: var(--site-surface, #ffffff); --carousel-text: var(--site-text, #0f172a); --carousel-border: var(--site-border, #cbd5e1); --carousel-accent: var(--site-primary, #2563eb); --carousel-accent-hover: var(--site-primary-hover, #1d4ed8); --carousel-on-accent: var(--site-on-primary, #ffffff); --carousel-arrow-bg: var(--site-surface-alt, #f1f5f9); --carousel-arrow-hover: var(--site-primary, #2563eb); padding: 12px 0; overflow: hidden; width: 100%; box-sizing: border-box; position: relative;",
      attributes: { "data-zone-transform": node.id },
      children: [
        makeDiv(
          "carousel__nav",
          "display: flex; gap: 10px; margin: 0 0 14px 0; justify-content: flex-end;",
          [
            {
              tag: "button",
              text: "‹",
              class: "carousel__btn carousel__btn--prev",
              style:
                "width: 36px; height: 36px; cursor: pointer; border-radius: var(--site-radius-btn, 9999px); border: var(--site-border-width, 1px) solid var(--carousel-border); background: var(--carousel-arrow-bg); color: var(--carousel-text); font-size: 18px; display: inline-flex; align-items: center; justify-content: center; transition: all 0.2s ease; &:hover { background: var(--carousel-arrow-hover); border-color: var(--carousel-arrow-hover); color: var(--carousel-on-accent); }",
              attributes: { type: "button", "aria-label": "Previous slide" },
              children: [],
            },
            {
              tag: "button",
              text: "›",
              class: "carousel__btn carousel__btn--next",
              style:
                "width: 36px; height: 36px; cursor: pointer; border-radius: var(--site-radius-btn, 9999px); border: var(--site-border-width, 1px) solid var(--carousel-border); background: var(--carousel-arrow-bg); color: var(--carousel-text); font-size: 18px; display: inline-flex; align-items: center; justify-content: center; transition: all 0.2s ease; &:hover { background: var(--carousel-arrow-hover); border-color: var(--carousel-arrow-hover); color: var(--carousel-on-accent); }",
              attributes: { type: "button", "aria-label": "Next slide" },
              children: [],
            },
          ],
        ),
        makeDiv("swiper carouselSwiper", "width: 100%; overflow: hidden;", [
          makeDiv("swiper-wrapper", "", slides),
        ]),
      ],
    };
  }

  const childNodes = node.children.map((child) =>
    buildTransformedAreaNode(
      child,
      slotNodesMap,
      gapPx,
      extractedScripts,
      areaWidths,
    ),
  );

  if (node.containerKind === "grid-2") {
    return makeDiv(
      "zone-transform-tiles",
      `display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: ${gapPx}px; align-items: stretch; width: 100%; box-sizing: border-box; @media (max-width: 768px) { grid-template-columns: 1fr; }`,
      childNodes,
      { "data-zone-transform": node.id },
    );
  }

  if (node.containerKind === "stack") {
    return makeDiv(
      "zone-transform-stack",
      `display: flex; flex-direction: column; gap: ${gapPx}px; width: 100%; box-sizing: border-box;`,
      childNodes,
      { "data-zone-transform": node.id },
    );
  }

  const trackTemplate = node.children
    .map((c) => `minmax(0, ${areaWidths?.[c.id] ?? c.weight}fr)`)
    .join(" ");

  return makeDiv(
    "zone-transform-row",
    `display: grid; grid-template-columns: ${trackTemplate}; gap: ${gapPx}px; align-items: start; width: 100%; box-sizing: border-box; @media (max-width: 900px) { grid-template-columns: 1fr; }`,
    childNodes,
    { "data-zone-transform": node.id },
  );
}

export function composeTransformedZones(params: {
  blueprint: CorporateBlueprintItem[];
  resultsByIndex: unknown[][];
  zoneLayouts?: Map<string, ZoneLayoutVariantId>;
  deletedAreas?: Set<string>;
  panels?: BuilderPanel[];
  areaWidths?: Record<string, number>;
  gapPx: number;
  columns: SkeletonWireframeColumn[];
}): {
  zoneEntries: BlueprintZoneNodesEntry[];
  activeColumns: Array<{
    role: "sidebar-left" | "main" | "sidebar-right";
    widthPct: number;
    sticky?: boolean;
  }>;
  extractedScripts: HtmlNode[];
} {
  const {
    blueprint,
    resultsByIndex,
    zoneLayouts,
    deletedAreas,
    panels,
    areaWidths,
    gapPx,
    columns,
  } = params;

  const effectiveLayouts =
    zoneLayouts ?? new Map<string, ZoneLayoutVariantId>();
  const effectiveDeleted = deletedAreas ?? new Set<string>();
  const extractedScripts: HtmlNode[] = [];

  const activeColumns = columns
    .filter((c) => !effectiveDeleted.has(c.role))
    .map((c) => ({
      role: c.role,
      widthPct: c.widthPct,
      sticky: c.sticky,
    }));

  if (panels && panels.length > 0) {
    const entriesByPanel = new Map<
      string,
      Array<{ item: CorporateBlueprintItem; nodes: HtmlNode[] }>
    >();

    blueprint.forEach((item, idx) => {
      const slotRoot = item.zoneSlot?.split("/")[0];
      const matchedPanel =
        (slotRoot ? panels.find((p) => p.id === slotRoot) : undefined) ??
        panels.find((p) => p.role === (item.zoneRole ?? "main"));
      if (!matchedPanel || effectiveDeleted.has(matchedPanel.id)) return;
      const nodes = (resultsByIndex[idx] ?? []) as HtmlNode[];
      const list = entriesByPanel.get(matchedPanel.id);
      if (list) list.push({ item, nodes });
      else entriesByPanel.set(matchedPanel.id, [{ item, nodes }]);
    });

    const zoneEntries: BlueprintZoneNodesEntry[] = [];

    for (const panel of panels) {
      if (effectiveDeleted.has(panel.id)) continue;
      const entries = entriesByPanel.get(panel.id);
      if (!entries || entries.length === 0) continue;

      const tree = buildZoneTree(
        panel.id,
        panel.role,
        panel.label,
        effectiveLayouts,
        effectiveDeleted,
      );
      if (!tree) continue;

      if (tree.children.length === 0) {
        for (const entry of entries) {
          zoneEntries.push({
            zoneRole: panel.role,
            nodes: entry.nodes,
          });
        }
        continue;
      }

      const slotNodesMap = new Map<string, HtmlNode[]>();
      for (const entry of entries) {
        const targetSlot = resolveBlockSlot(
          entry.item,
          effectiveLayouts,
          effectiveDeleted,
          panels,
        );
        if (!targetSlot) continue;
        const { visual, scripts } = splitVisualAndScripts(entry.nodes);
        extractedScripts.push(...scripts);
        const bucket = slotNodesMap.get(targetSlot);
        if (bucket) bucket.push(...visual);
        else slotNodesMap.set(targetSlot, [...visual]);
      }

      const composedTreeNode = buildTransformedAreaNode(
        tree,
        slotNodesMap,
        gapPx,
        extractedScripts,
        areaWidths,
      );

      const maxW = tree.layoutId === "full-width" ? "100%" : "1440px";
      const wrappedSection: HtmlNode = {
        tag: "section",
        text: "",
        class: "page-skeleton-shell",
        style:
          "width: 100%; padding: 32px 0px; background: var(--site-bg, #ffffff); color: var(--site-text, #0f172a); font-family: var(--site-font-body, sans-serif); box-sizing: border-box;",
        attributes: {
          "data-panel-id": panel.id,
          "data-skeleton-zone": panel.role,
        },
        children: [
          makeDiv(
            "page-skeleton-container container",
            `width: 100%; max-width: ${maxW}; margin: 0 auto; padding: 0 20px; box-sizing: border-box;`,
            [composedTreeNode],
          ),
        ],
      };

      zoneEntries.push({
        zoneRole: panel.role,
        nodes: [wrappedSection],
      });
    }

    return { zoneEntries, activeColumns, extractedScripts };
  }

  if (effectiveLayouts.size === 0 && effectiveDeleted.size === 0) {
    const zoneEntries: BlueprintZoneNodesEntry[] = blueprint.map(
      (item, idx) => ({
        zoneRole: item.zoneRole,
        nodes: (resultsByIndex[idx] ?? []) as HtmlNode[],
      }),
    );
    return { zoneEntries, activeColumns, extractedScripts };
  }

  const entriesByRole = new Map<
    SkeletonZoneRole,
    Array<{ item: CorporateBlueprintItem; nodes: HtmlNode[] }>
  >();

  blueprint.forEach((item, idx) => {
    const role = item.zoneRole ?? "main";
    if (effectiveDeleted.has(role)) return;
    const nodes = (resultsByIndex[idx] ?? []) as HtmlNode[];
    const list = entriesByRole.get(role);
    if (list) list.push({ item, nodes });
    else entriesByRole.set(role, [{ item, nodes }]);
  });

  const zoneEntries: BlueprintZoneNodesEntry[] = [];

  for (const role of ZONE_COMPOSE_ORDER) {
    const entries = entriesByRole.get(role);
    if (!entries || entries.length === 0) continue;

    const tree = buildZoneTree(
      role,
      role,
      ZONE_LABELS[role],
      effectiveLayouts,
      effectiveDeleted,
    );
    if (!tree) continue;

    if (tree.children.length === 0) {
      for (const entry of entries) {
        zoneEntries.push({
          zoneRole: role,
          nodes: entry.nodes,
        });
      }
      continue;
    }

    const slotNodesMap = new Map<string, HtmlNode[]>();
    for (const entry of entries) {
      const targetSlot = resolveBlockSlot(
        entry.item,
        effectiveLayouts,
        effectiveDeleted,
      );
      if (!targetSlot) continue;
      const { visual, scripts } = splitVisualAndScripts(entry.nodes);
      extractedScripts.push(...scripts);
      const bucket = slotNodesMap.get(targetSlot);
      if (bucket) bucket.push(...visual);
      else slotNodesMap.set(targetSlot, [...visual]);
    }

    const composedTreeNode = buildTransformedAreaNode(
      tree,
      slotNodesMap,
      gapPx,
      extractedScripts,
    );

    zoneEntries.push({
      zoneRole: role,
      nodes: [composedTreeNode],
    });
  }

  return { zoneEntries, activeColumns, extractedScripts };
}