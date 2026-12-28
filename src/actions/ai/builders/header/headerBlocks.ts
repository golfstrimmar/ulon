import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeConfig } from "../../themeTokens";
import {
  asNodeChildren,
  cloneChevronIcon,
  cloneNodes,
  findNodeByClass,
  makeIconNode,
  makeUid,
  mergeInlineStyleWithNested,
} from "../../nodeHelpers";
import type {
  HeaderAiPlan,
  HeaderBuilderOptions,
  HeaderButtonPlan,
  HeaderMenuChildItem,
  HeaderMenuItemPlan,
  HeaderSearchMode,
} from "./headerTypes";

import {
  makeModalTriggerBlock,
  shouldUseActionModal,
} from "../sections/sectionHelpers";
import buttonJson from "../../../../../public/json/button.json";
import headerMenuJson from "../../../../../public/json/features/header-menu.json";
import searchSmallJson from "../../../../../public/json/inputs/search-small.json";
import searchFJson from "../../../../../public/json/inputs/search-f.json";
import tabUnoJson from "../../../../../public/json/sections/tab-uno.json";

function normalizeHeaderMenuVars(
  style: string | undefined,
  t: NonNullable<ThemeConfig["css"]>,
): string {
  if (!style) return "";
  return style
    .replace(/--menu-[a-z-]+\s*:\s*[^;]+;?\s*/gi, "")
    .replace(/var\(\s*--menu-text\s*\)/gi, t.title)
    .replace(/var\(\s*--menu-accent\s*\)/gi, t.primary)
    .replace(/var\(\s*--menu-accent-hover\s*\)/gi, t.primaryHover)
    .replace(/var\(\s*--menu-active\s*\)/gi, t.accent)
    .replace(/var\(\s*--menu-drawer-bg\s*\)/gi, "rgba(9, 13, 22, 0.94)")
    .replace(/var\(\s*--menu-drawer-text\s*\)/gi, "#ffffff")
    .replace(/var\(\s*--color-white\s*\)/gi, "#ffffff")
    .replace(/var\(\s*--slate-300,\s*#cbd5e1\s*\)/gi, t.primary)
    .replace(/\s{2,}/g, " ")
    .trim();
}

function buildSubmenuLeafItem(
  label: string,
  href: string,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  return {
    tag: "li",
    text: "",
    class: "menu-dropdown__item",
    style: "",
    attributes: {},
    children: [
      {
        tag: "a",
        text: label,
        class: "menu-dropdown__link",
        style: `display: block; padding: 8px 12px; border-radius: ${t.radiusBtn}; color: ${t.title}; font-family: ${t.fontBody}; text-decoration: none; font-size: ${t.sizeSm}; font-weight: 500; white-space: nowrap; transition: background 0.15s ease, color 0.15s ease; &:hover { background: ${t.accentSubtle}; color: ${t.primary}; } @media screen and (max-width: 1023px) { color: #f8fafc; text-align: center; }`,
        attributes: { href: href || "#!" },
        children: [],
      },
    ],
  };
}

function buildCascadeSubdropdown(
  child: HeaderMenuChildItem,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const nestedItems = (child.children || []).map((grand) =>
    buildSubmenuLeafItem(grand.label, grand.href, theme),
  );

  return {
    tag: "li",
    text: "",
    class: "menu-dropdown__item",
    style: "",
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "menu-subdropdown tabs tab-uno",
        style: "width: 100%; position: relative;",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "menu-subdropdown__nav tab-uno__nav",
            style: "display: block; width: 100%;",
            attributes: {},
            children: [
              {
                tag: "button",
                text: child.label,
                class: "menu-subdropdown__btn tab-uno__btn",
                style: `width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border: none; border-radius: ${t.radiusBtn}; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 500; cursor: pointer; text-align: left; transition: background 0.15s ease, color 0.15s ease; &:hover { background: ${t.accentSubtle}; color: ${t.primary}; } &._is-active { color: ${t.primary}; background: ${t.accentSubtle}; .svg-wrapper { transform: rotate(180deg); } } @media screen and (max-width: 1023px) { justify-content: center; color: #f8fafc; }`,
                attributes: { type: "button" },
                children: [
                  cloneChevronIcon(14, "menu-dropdown__arrow svg-wrapper"),
                ],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "menu-subdropdown__content tab-uno__content",
            style: "width: 100%;",
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "menu-subdropdown__pane tab-uno__pane",
                style:
                  "overflow: hidden; height: 0; transition: height 0.3s ease; &._is-active { height: auto; }",
                attributes: {},
                children: [
                  {
                    tag: "ul",
                    text: "",
                    class: "menu-subdropdown__list",
                    style: `list-style: none; margin: 4px 0 4px 10px; padding: 0 0 0 8px; border-left: ${t.borderWidth} solid ${t.border}; display: flex; flex-direction: column; gap: 2px;`,
                    attributes: {},
                    children: nestedItems,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

function buildDropdownMenuItem(
  item: HeaderMenuItemPlan,
  theme: ThemeConfig,
): HtmlNode {
  const t = theme.css!;
  const childrenNodes: HtmlNode[] = (item.children || []).map((ch) =>
    ch.children && ch.children.length > 0
      ? buildCascadeSubdropdown(ch, theme)
      : buildSubmenuLeafItem(ch.label, ch.href, theme),
  );

  return {
    tag: "li",
    text: "",
    class: "menu-item menu-item--dropdown",
    style: "position: relative;",
    attributes: {},
    children: [
      {
        tag: "div",
        text: "",
        class: "menu-dropdown tabs tab-uno",
        style:
          "position: relative; display: inline-block; @media screen and (max-width: 1023px) { display: block; width: 100%; }",
        attributes: {},
        children: [
          {
            tag: "div",
            text: "",
            class: "menu-dropdown__nav tab-uno__nav",
            style:
              "display: inline-flex; align-items: center; @media screen and (max-width: 1023px) { display: flex; justify-content: center; }",
            attributes: {},
            children: [
              {
                tag: "button",
                text: item.label,
                class: "menu-dropdown__btn tab-uno__btn",
                style: `display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border: none; border-radius: ${t.radiusBtn}; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeBody}; font-weight: 500; line-height: 1.3; cursor: pointer; white-space: nowrap; transition: color 0.2s ease, background-color 0.2s ease; &:hover { color: ${t.primaryHover}; background: ${t.accentSubtle}; } &._is-active { color: ${t.primary}; background: ${t.accentSubtle}; .svg-wrapper { transform: rotate(180deg); } } @media screen and (max-width: 1023px) { color: #ffffff; font-size: 17px; }`,
                attributes: { type: "button" },
                children: [
                  cloneChevronIcon(14, "menu-dropdown__arrow svg-wrapper"),
                ],
              },
            ],
          },
          {
            tag: "div",
            text: "",
            class: "menu-dropdown__content tab-uno__content",
            style:
              "position: absolute; top: calc(100% + 10px); left: 0; min-width: 220px; z-index: 120; pointer-events: none; @media screen and (max-width: 1023px) { position: static; min-width: 0; }",
            attributes: {},
            children: [
              {
                tag: "div",
                text: "",
                class: "menu-dropdown__pane tab-uno__pane",
                style: `overflow: hidden; height: 0; background: ${t.surface}; border-radius: ${t.radius}; ${t.backdropCss} border: 0 solid transparent; box-shadow: none; pointer-events: none; transition: height 0.3s ease, box-shadow 0.2s ease; &._is-active { height: auto; border: ${t.borderWidth} solid ${t.border}; box-shadow: ${t.shadow}; pointer-events: auto; } @media screen and (max-width: 1023px) { background: rgba(255, 255, 255, 0.06); &._is-active { margin-top: 8px; border-color: rgba(255, 255, 255, 0.14); box-shadow: none; } }`,
                attributes: {},
                children: [
                  {
                    tag: "ul",
                    text: "",
                    class: "menu-dropdown__list",
                    style:
                      "list-style: none; margin: 0; padding: 8px; display: flex; flex-direction: column; gap: 2px; box-sizing: border-box;",
                    attributes: {},
                    children: childrenNodes,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

function buildResponsiveDrawerSyncScript(): HtmlNode {
  return {
    tag: "script",
    text: `/* @component: header-responsive-drawer */
(function () {
  var DRAWER_BREAKPOINT = 1023;
  if (!window.__ulonHeaderDrawerStore) {
    window.__ulonHeaderDrawerStore = new WeakMap();
  }

  function setupHeader(header) {
    var store = window.__ulonHeaderDrawerStore;
    if (store.has(header)) return store.get(header);

    var menuRoot = header.querySelector('.header-menu');
    var drawer = header.querySelector('.header-menu__drawer');
    if (!menuRoot || !drawer) return null;

    var list = drawer.querySelector('.header-menu__list');
    var candidates = header.querySelectorAll('.site-header__contacts, .site-header__top-right, .site-header__actions');
    var items = [];

    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el || drawer.contains(el) || !el.parentNode) continue;
      if (el.children.length === 0 && !el.textContent.trim()) continue;
      var anchor = document.createComment('ulon-drawer-slot');
      el.parentNode.insertBefore(anchor, el);
      items.push({ el: el, anchor: anchor });
    }

    var record = { drawer: drawer, list: list, items: items };
    store.set(header, record);
    return record;
  }

  function syncAllHeaders() {
    var isMobile = window.innerWidth <= DRAWER_BREAKPOINT;
    var headers = document.querySelectorAll('.site-header');

    for (var i = 0; i < headers.length; i++) {
      var rec = setupHeader(headers[i]);
      if (!rec || !rec.drawer || !rec.drawer.isConnected) continue;

      if (isMobile) {
        if (rec.list && rec.list.parentNode === rec.drawer && rec.drawer.firstElementChild !== rec.list) {
          rec.drawer.insertBefore(rec.list, rec.drawer.firstElementChild);
        }
        for (var j = 0; j < rec.items.length; j++) {
          var item = rec.items[j];
          if (item.el) {
            rec.drawer.appendChild(item.el);
          }
        }
      } else {
        for (var k = 0; k < rec.items.length; k++) {
          var restoreItem = rec.items[k];
          if (restoreItem.el && restoreItem.anchor && restoreItem.anchor.parentNode) {
            restoreItem.anchor.parentNode.insertBefore(restoreItem.el, restoreItem.anchor);
          }
        }
      }
    }
  }

  window.__ulonHeaderDrawerSync = syncAllHeaders;

  if (!window.__ulonHeaderDrawerBound) {
    window.__ulonHeaderDrawerBound = true;
    window.addEventListener('resize', syncAllHeaders, { passive: true });
    if (window.matchMedia) {
      var mq = window.matchMedia('(max-width: ' + DRAWER_BREAKPOINT + 'px)');
      if (mq.addEventListener) {
        mq.addEventListener('change', syncAllHeaders);
      } else if (mq.addListener) {
        mq.addListener(syncAllHeaders);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncAllHeaders);
  } else {
    syncAllHeaders();
  }
  setTimeout(syncAllHeaders, 50);
})();
/* @end: header-responsive-drawer */`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };
}

export function buildHeaderMenuBlock(
  plan: HeaderAiPlan,
  options: HeaderBuilderOptions,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const menuNodes = cloneNodes(headerMenuJson);
  const rootMenu = menuNodes.find((n) => n.tag !== "script")!;
  const menuScripts = menuNodes.filter((n) => n.tag === "script");

  if (rootMenu.style) {
    rootMenu.style = normalizeHeaderMenuVars(rootMenu.style, t);
  }

  rootMenu.style = mergeInlineStyleWithNested(
    rootMenu.style,
    "@media screen and (max-width: 1023px) { margin-left: auto; order: 99; display: flex; align-items: center; }",
  );

  const isAlwaysDrawer = options.arrangement === "minimal-drawer";
  const desktopHideBurger = isAlwaysDrawer
    ? ""
    : "@media screen and (min-width: 1024px) { display: none; } ";

  const burgerNode =
    findNodeByClass(rootMenu.children, "header-menu__burger") ||
    findNodeByClass(rootMenu.children, "burger");

  if (burgerNode) {
    if (burgerNode.style) {
      let burgerStyle = normalizeHeaderMenuVars(burgerNode.style, t);
      if (isAlwaysDrawer) {
        burgerStyle = burgerStyle
          .replace(
            /@media\s+screen\s+and\s+\(min-width:\s*(?:992|1024)px\)\s*\{\s*display:\s*none;\s*\}\s*/i,
            "",
          )
          .trim();
      } else {
        burgerStyle = burgerStyle.replace(
          /min-width:\s*992px/gi,
          "min-width: 1024px",
        );
      }
      burgerNode.style = burgerStyle;
    } else {
      burgerNode.style = `${desktopHideBurger}height: 20px; width: 25px; position: relative; cursor: pointer; z-index: 5001; &._active { position: fixed; top: 16px; right: 20px; .header-menu__burger-span { opacity: 0; } .header-menu__burger-span--top { opacity: 1; background: #ffffff; transform: rotate(45deg) translate(4px, 4px); } .header-menu__burger-span--bottom { opacity: 1; background: #ffffff; transform: rotate(-45deg) translate(6px, -6px); } } &:hover { .header-menu__burger-span, .header-menu__burger-span--top, .header-menu__burger-span--bottom { background: ${t.primary}; } }`;
    }

    for (const span of asNodeChildren(burgerNode.children)) {
      if (span.style && /background\s*:/i.test(span.style)) {
        span.style = normalizeHeaderMenuVars(span.style, t).replace(
          /background\s*:\s*[^;]+/i,
          `background: ${t.title}`,
        );
      } else if (span.class.includes("top")) {
        span.style = `height: 3px; width: 100%; background: ${t.title}; position: absolute; left: 0; top: 3px; transform: translate(0%, -50%); transition: all 0.2s ease-in-out;`;
      } else if (span.class.includes("bottom")) {
        span.style = `height: 3px; width: 100%; background: ${t.title}; position: absolute; left: 0; top: auto; bottom: 0px; transform: translate(0%, -50%); transition: all 0.2s ease-in-out;`;
      } else {
        span.style = `height: 3px; width: 100%; background: ${t.title}; position: absolute; left: 0; top: 50%; transform: translate(0%, -50%); transition: all 0.2s ease-in-out;`;
      }
    }
  }

  const drawerRelocatedChildrenCss = `> * { flex-shrink: 0; } .site-header__contacts, .site-header__top-right, .site-header__actions { display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important; gap: 14px !important; width: 100%; margin-left: 0 !important; } .header__contact-item, .header__contact-link { color: rgba(248, 250, 252, 0.92); } .header-soc__link { background: rgba(255, 255, 255, 0.12); color: #ffffff; &:hover { background: ${t.primary}; color: ${t.onPrimary}; } } .header-search__trigger { color: #ffffff; } .search-dropdown { left: 50%; right: auto; margin-left: -135px; } [class*="header__btn--outline"], [class*="header__btn--ghost"] { color: #ffffff; border-color: rgba(255, 255, 255, 0.3); }`;

  const drawerNode = findNodeByClass(rootMenu.children, "header-menu__drawer");
  if (drawerNode) {
    drawerNode.style = isAlwaysDrawer
      ? `display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 18px; padding: 72px 24px 32px; position: fixed; top: 0; right: 0; height: 100vh; width: min(420px, 100vw); background: rgba(9, 13, 22, 0.96); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); color: #ffffff; z-index: 5000; transform: translateX(100%); transition: transform 0.22s ease-in-out; overflow-y: auto; box-sizing: border-box; &._active { transform: translateX(0); } ${drawerRelocatedChildrenCss}`
      : `display: flex; align-items: center; @media screen and (max-width: 1023px) { flex-direction: column; align-items: center; justify-content: flex-start; gap: 18px; padding: 72px 24px 32px; position: fixed; top: 0; right: 0; height: 100vh; width: 100vw; background: rgba(9, 13, 22, 0.94); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); color: #ffffff; z-index: 5000; transform: translateX(100%); transition: transform 0.22s ease-in-out; overflow-y: auto; box-sizing: border-box; &._active { transform: translateX(0); } ${drawerRelocatedChildrenCss} }`;
  }

  const listNode = findNodeByClass(rootMenu.children, "header-menu__list");
  const gapPx = Math.round(
    Math.max(4, Math.min(28, (plan.styleTweaks?.menuGapPx ?? 24) - 12)),
  );

  let hasDropdowns = false;
  if (listNode) {
    listNode.style = isAlwaysDrawer
      ? "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; align-items: center; gap: 14px; width: 100%;"
      : `list-style: none; margin: 0; padding: 0; display: flex; flex-direction: row; align-items: center; gap: ${gapPx}px; @media screen and (max-width: 1023px) { flex-direction: column; align-items: center; gap: 14px; width: 100%; }`;

    const tplItem = cloneNodes(asNodeChildren(listNode.children))[0];
    const tplLink = asNodeChildren(tplItem?.children)[0];
    const linkBaseStyle = `display: inline-flex; align-items: center; position: relative; padding: 6px 12px; border-radius: ${t.radiusBtn}; color: ${t.title}; font-family: ${t.fontBody}; text-decoration: none; font-size: ${t.sizeBody}; font-weight: 500; line-height: 1.3; white-space: nowrap; transition: color 0.2s ease, background-color 0.2s ease; &:hover { color: ${t.primaryHover}; background: ${t.accentSubtle}; } &._is-active { color: ${t.primary}; background: ${t.accentSubtle}; } @media screen and (max-width: 1023px) { color: #ffffff; font-size: 17px; }`;

    listNode.children = (plan.menuItems || []).map((item) => {
      if (
        options.cascadingMenu &&
        Array.isArray(item.children) &&
        item.children.length > 0
      ) {
        hasDropdowns = true;
        return buildDropdownMenuItem(item, theme);
      }

      return {
        tag: "li",
        text: "",
        class: tplItem?.class || "menu-item",
        style: "",
        attributes: {},
        children: [
          {
            tag: "a",
            text: item.label,
            class: item.isActive
              ? "header-menu__link _is-active"
              : "header-menu__link",
            style: linkBaseStyle,
            attributes: {
              ...(tplLink?.attributes || {}),
              href: item.href || "#!",
            },
            children: [],
          },
        ],
      };
    });
  }

  const scripts = [...menuScripts, buildResponsiveDrawerSyncScript()];
  if (hasDropdowns) {
    const tabScripts = cloneNodes(tabUnoJson).filter((n) => n.tag === "script");
    scripts.push(...tabScripts);
  }

  return { node: rootMenu, scripts };
}

export function buildButtonsNodes(
  buttons: HeaderButtonPlan[],
  theme: ThemeConfig,
): { nodes: HtmlNode[]; scripts: HtmlNode[] } {
  const t = theme.css!;
  const tplButton = cloneNodes(buttonJson)[0];
  const scripts: HtmlNode[] = [];
  const addedSigs = new Set<string>();

  const nodes = buttons.map((btn, idx) => {
    const isPrimary = btn.variant === "primary";
    const isOutline = btn.variant === "outline";
    const modifier = isPrimary
      ? `header__btn--primary-${idx + 1}`
      : isOutline
        ? `header__btn--outline-${idx + 1}`
        : `header__btn--ghost-${idx + 1}`;

    let style = "";
    if (isPrimary) {
      style = `display: inline-flex; align-items: center; justify-content: center; padding: 9px 18px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: ${t.primary}; color: ${t.onPrimary}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.2; text-decoration: none; cursor: pointer; white-space: nowrap; box-shadow: ${t.shadow}; transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; &:hover { background: ${t.primaryHover}; border-color: ${t.primaryHover}; }`;
    } else if (isOutline) {
      style = `display: inline-flex; align-items: center; justify-content: center; padding: 9px 18px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.2; text-decoration: none; cursor: pointer; white-space: nowrap; transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease; &:hover { border-color: ${t.primary}; background: ${t.surfaceAlt}; color: ${t.primary}; }`;
    } else {
      style = `display: inline-flex; align-items: center; justify-content: center; padding: 9px 14px; border-radius: ${t.radiusBtn}; border: none; background: transparent; color: ${t.title}; font-family: ${t.fontBody}; font-size: ${t.sizeSm}; font-weight: 600; line-height: 1.2; text-decoration: none; cursor: pointer; white-space: nowrap; transition: background 0.2s ease, color 0.2s ease; &:hover { background: ${t.accentSubtle}; color: ${t.primary}; }`;
    }

    if (shouldUseActionModal(btn.label, btn.href)) {
      const modalRes = makeModalTriggerBlock({
        label: btn.label,
        modalTitle: btn.label,
        modalText:
          "Fill in the form below and we will get back to you shortly.",
        submitLabel: btn.label,
        className: `${modifier} ${tplButton.class || "btn"}`.trim(),
        variant: isPrimary ? "primary" : "secondary",
        buttonStyle: style,
        theme,
      });
      for (const scr of modalRes.scripts) {
        const sig = (scr.text || "").slice(0, 80);
        if (sig && !addedSigs.has(sig)) {
          addedSigs.add(sig);
          scripts.push(scr);
        }
      }
      return modalRes.node;
    }

    if (btn.href) {
      return {
        ...tplButton,
        tag: "a",
        text: btn.label,
        class: `${modifier} ${tplButton.class || "btn"}`.trim(),
        style,
        attributes: {
          href: btn.href,
        },
        children: [],
      };
    }

    return {
      ...tplButton,
      tag: "button",
      text: btn.label,
      class: `${modifier} ${tplButton.class || "btn"}`.trim(),
      style,
      attributes: {
        type: "button",
      },
      children: [],
    };
  });

  return { nodes, scripts };
}

export function buildSearchBlock(
  mode: Exclude<HeaderSearchMode, "none">,
  placeholder: string,
  theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  const t = theme.css!;
  const raw = mode === "small" ? searchSmallJson : searchFJson;
  const nodes = cloneNodes(raw);
  const root = nodes.find((n) => n.tag !== "script")!;
  const scripts = nodes.filter((n) => n.tag === "script");

  const uniqueInputId = makeUid("header-search");
  const placeholderText = placeholder || "Search";

  if (mode === "small") {
    root.class = "header-search search-slot search-small";
    root.style =
      "position: relative; display: inline-block; flex-shrink: 0; &:hover .search-dropdown { opacity: 1; visibility: visible; transform: translateY(0); pointer-events: auto; }";

    const trigger = findNodeByClass(root.children, "search-trigger");
    if (trigger) {
      trigger.class = "header-search__trigger search-trigger";
      trigger.style = `position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; border-radius: ${t.radiusBtn}; cursor: pointer; color: ${t.title}; transition: color 200ms ease, background 200ms ease; &:hover { color: ${t.primary}; background: ${t.accentSubtle}; }`;
    }

    const dropdown = findNodeByClass(root.children, "search-dropdown");
    if (dropdown) {
      dropdown.class = "header-search__dropdown search-dropdown";
      dropdown.style =
        "position: absolute; top: 100%; right: 0; width: 270px; padding-top: 8px; z-index: 120; opacity: 0; visibility: hidden; transform: translateY(8px); pointer-events: none; transition: all 220ms cubic-bezier(0.4, 0, 0.2, 1);";
    }
  } else {
    root.class = "header-search search-slot";
    root.style =
      "position: relative; width: 220px; max-width: 100%; box-sizing: border-box; flex-shrink: 1;";
  }

  const fieldset = findNodeByClass(root.children, "field-t");
  if (fieldset) {
    fieldset.class = "header-search__field field-t js-container-input";
    fieldset.style = `position: relative; width: 100%; text-align: left; display: block; padding: 0 34px 0 10px; border-radius: ${t.radiusBtn}; border: ${t.borderWidth} solid ${t.border}; outline: none; transition: border-color 200ms ease; height: 38px; background: ${t.surface}; ${t.backdropCss} font-family: ${t.fontBody}; box-sizing: border-box; &:hover { border-color: ${t.primary}; } &:has(input:focus), &:has(input:not(:placeholder-shown)) { border-color: ${t.primary}; } &:has(input:focus)>legend, &:has(input:not(:placeholder-shown))>legend { visibility: visible; max-width: 100%; } &:has(input:focus)>label, &:has(input:not(:placeholder-shown))>label { top: 0; padding: 0 6px; left: 8px; font-size: 11px; color: ${t.primary}; transform: translateY(-50%); background: ${t.surface}; }`;

    const legendEl = findNodeByClass(fieldset.children, "field-t-legend");
    if (legendEl) {
      legendEl.style =
        "display: block; width: auto; float: none; padding: 0; font-size: 11px; visibility: hidden; max-width: 0%; height: 0; transition: max-width 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit; white-space: nowrap;";
    }

    const legendSpan = findNodeByClass(fieldset.children, "field-t-span");
    if (legendSpan) {
      legendSpan.text = placeholderText;
      legendSpan.style =
        "padding: 0 5px; display: inline-block; max-height: 11px; line-height: 1; opacity: 0; transition: all 200ms cubic-bezier(0.0, 0, 0.2, 1); font-family: inherit;";
    }

    const input = findNodeByClass(fieldset.children, "field-t-input");
    if (input) {
      input.class = "header-search__input field-t-input";
      input.attributes = {
        id: uniqueInputId,
        name: "search",
        type: "search",
        placeholder: placeholderText,
      };
      input.style = `display: block; width: 100%; height: 100%; padding: 0 32px 0 10px; font-family: ${t.fontBody}; font-size: 13px; border: 0; appearance: none; outline: none; background-color: transparent; position: absolute; top: 50%; transform: translateY(-50%); left: 0; z-index: 1; min-height: 36px; color: ${t.title}; line-height: 1; box-sizing: border-box; &::placeholder { opacity: 0; }`;
    }

    const label = findNodeByClass(fieldset.children, "field-t-label");
    if (label) {
      label.class = "header-search__label field-t-label";
      label.text = placeholderText;
      label.attributes = { for: uniqueInputId };
      label.style = `display: inline-block; position: absolute; line-height: 1; top: 50%; transform: translateY(-50%); left: 10px; z-index: 20; color: ${t.text}; font-family: ${t.fontBody}; font-size: 13px; padding: 0; transition: all 200ms ease; pointer-events: none; background: ${t.surface};`;
    }
  }

  const submitWrap = findNodeByClass(root.children, "search-f__submit");
  if (submitWrap) {
    submitWrap.class = "header-search__submit search-f__submit";
    submitWrap.style = `position: absolute; height: 28px; width: 28px; top: 50%; right: 4px; transform: translate(0%, -50%); z-index: 5; color: ${t.text}; &:hover { color: ${t.primary}; }`;
  }

  return { node: root, scripts };
}

export function buildHeaderContactsNodes(
  plan: HeaderAiPlan,
  options: HeaderBuilderOptions,
  theme: ThemeConfig,
): HtmlNode[] {
  const t = theme.css!;
  const items: HtmlNode[] = [];
  const itemStyle = `display: inline-flex; align-items: center; gap: 6px; font-family: ${t.fontBody}; font-size: 13px; font-weight: 500; color: ${t.text}; text-decoration: none; white-space: nowrap; transition: color 0.2s ease; &:hover { color: ${t.primary}; }`;

  if (options.includeAddress && plan.address) {
    items.push({
      tag: "span",
      text: "",
      class: "header__contact-item",
      style: itemStyle,
      attributes: {},
      children: [
        makeIconNode(
          [
            "M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
            "M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z",
          ],
          15,
          "header__icon svg-wrapper",
        ),
        {
          tag: "span",
          text: plan.address,
          class: "header__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  if (options.includePhone && plan.phone) {
    const telHref = `tel:${plan.phone.replace(/[^\d+]/g, "")}`;
    items.push({
      tag: "a",
      text: "",
      class: "header__contact-link",
      style: itemStyle,
      attributes: { href: telHref },
      children: [
        makeIconNode(
          [
            "M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z",
          ],
          15,
          "header__icon svg-wrapper",
        ),
        {
          tag: "span",
          text: plan.phone,
          class: "header__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  if (options.includeEmail && plan.email) {
    items.push({
      tag: "a",
      text: "",
      class: "header__contact-link",
      style: itemStyle,
      attributes: { href: `mailto:${plan.email}` },
      children: [
        makeIconNode(
          [
            "M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75",
          ],
          15,
          "header__icon svg-wrapper",
        ),
        {
          tag: "span",
          text: plan.email,
          class: "header__contact-text",
          style: "",
          attributes: {},
          children: [],
        },
      ],
    });
  }

  return items;
}