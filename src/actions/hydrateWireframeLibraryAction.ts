"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { HtmlNode } from "@/types/HtmlNode";
import { applySectionScopeModifiers, makeShortUid } from "./ai/themeTokens";
import {
  cloneNodes,
  findNodeByClass,
  findNodeByTag,
  makeUid,
  mergeInlineStyleWithNested,
} from "./ai/nodeHelpers";
import type { AiSlotBinding } from "./generateWireframeLayoutAction";

export interface FigmaDonorSnapshot {
  id: string;
  tag: string;
  role: "image" | "svg" | "action" | "text";
  text?: string;
  className?: string;
  style?: string;
  boxStyle?: string;
  boxClassName?: string;
  src?: string;
  alt?: string;
  href?: string;
  svgNode?: HtmlNode;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

export interface HydrateWireframeLibraryParams {
  templateId: string;
  slotBindings: AiSlotBinding[];
  donorsById: Record<string, FigmaDonorSnapshot>;
  gridColumns?: number;
  activeDonorId?: string;
  containerBoxStyle?: string;
}

export interface HydrateWireframeLibraryResult {
  success: boolean;
  templateId?: string;
  nodes?: HtmlNode[];
  error?: string;
}

const LEAF_TEXT_TAGS = new Set([
  "a",
  "p",
  "span",
  "button",
  "label",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
]);

const TYPOGRAPHY_PROPS = new Set([
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
  "color",
]);

function getSlotDonors(
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  ...slotNames: string[]
): FigmaDonorSnapshot[] {
  const result: FigmaDonorSnapshot[] = [];
  const seen = new Set<string>();
  for (const name of slotNames) {
    const binding = slotBindings.find(
      (b) => b.slot.toLowerCase() === name.toLowerCase(),
    );
    if (!binding) continue;
    for (const id of binding.donorIds) {
      if (seen.has(id)) continue;
      const donor = donorsById[id];
      if (donor) {
        seen.add(id);
        result.push(donor);
      }
    }
  }
  return result;
}

function allOrderedDonors(
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
): FigmaDonorSnapshot[] {
  const seen = new Set<string>();
  const out: FigmaDonorSnapshot[] = [];
  for (const b of slotBindings) {
    for (const id of b.donorIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      if (donorsById[id]) out.push(donorsById[id]);
    }
  }
  for (const donor of Object.values(donorsById)) {
    if (!seen.has(donor.id)) out.push(donor);
  }
  return out;
}

const TYPOGRAPHY_NO_COLOR_PROPS = new Set([
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
]);

function pickVisualOnlyStyle(rawStyle?: string, includeColor = true): string {
  if (!rawStyle) return "";
  return rawStyle
    .split(";")
    .map((s) => s.trim())
    .filter((s) => {
      const idx = s.indexOf(":");
      if (idx === -1) return false;
      const prop = s.slice(0, idx).trim().toLowerCase();
      return includeColor
        ? TYPOGRAPHY_PROPS.has(prop)
        : TYPOGRAPHY_NO_COLOR_PROPS.has(prop);
    })
    .join("; ");
}

function extractCssDeclValue(rawStyle: string | undefined, propName: string): string {
  if (!rawStyle) return "";
  const target = propName.toLowerCase();
  const parts = rawStyle.split(";");
  let result = "";
  for (const part of parts) {
    const idx = part.indexOf(":");
    if (idx === -1) continue;
    const prop = part.slice(0, idx).trim().toLowerCase();
    if (prop === target) {
      result = part.slice(idx + 1).trim();
    }
  }
  return result;
}

function graftTextDonorToNode(
  node: HtmlNode | null | undefined,
  donor?: FigmaDonorSnapshot,
  includeBox = false,
): void {
  if (!node || !donor) return;
  const typoStyle = pickVisualOnlyStyle(donor.style);
  const patch = [typoStyle, includeBox ? donor.boxStyle || "" : ""]
    .filter(Boolean)
    .join("; ");

  if (patch) {
    node.style = mergeInlineStyleWithNested(node.style, patch);
  }
  if (donor.className) {
    const existing = new Set((node.class || "").split(/\s+/).filter(Boolean));
    for (const cls of donor.className.split(/\s+/).filter(Boolean)) {
      if (!existing.has(cls)) existing.add(cls);
    }
    node.class = Array.from(existing).join(" ");
  }
}

function graftBoxStyleToNode(
  node: HtmlNode | null | undefined,
  boxStyle?: string,
): void {
  if (!node || !boxStyle) return;
  node.style = mergeInlineStyleWithNested(node.style, boxStyle);
}

function setHeaderTextPreservingIcon(
  node: HtmlNode,
  donor: FigmaDonorSnapshot,
): void {
  const text = donor.text || "";
  const children = Array.isArray(node.children) ? node.children : [];
  const textChild = children.find((ch) => {
    const tag = (ch.tag || "").toLowerCase();
    return (
      (tag === "span" || tag === "p" || /^h[1-6]$/.test(tag)) &&
      !(ch.class || "").split(/\s+/).includes("svg-wrapper")
    );
  });

  if (textChild) {
    textChild.text = text;
    graftTextDonorToNode(textChild, donor);
  } else {
    node.text = text;
  }
  graftTextDonorToNode(node, donor);
}

function hydrateAccordion(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  const titles = getSlotDonors(
    slotBindings,
    donorsById,
    "item_titles",
    "titles",
    "title",
  );
  const bodies = getSlotDonors(
    slotBindings,
    donorsById,
    "item_bodies",
    "bodies",
    "description",
    "descriptions",
  );
  const tplItem = visualRoot.children?.[0];
  if (!tplItem || titles.length === 0) return;

  graftBoxStyleToNode(visualRoot, containerBoxStyle);

  visualRoot.children = titles.map((tDonor, idx) => {
    const item = cloneNodes([tplItem])[0];
    item.class = idx === 0 ? "accordion _is-active" : "accordion";
    graftBoxStyleToNode(item, tDonor.boxStyle);

    const header = findNodeByClass(item.children, "accordion-header");
    if (header) {
      setHeaderTextPreservingIcon(header, tDonor);
    }
    const bodyText = findNodeByClass(item.children, "accordion-text");
    if (bodyText) {
      if (bodies[idx]?.text) {
        bodyText.text = bodies[idx].text!;
        graftTextDonorToNode(bodyText, bodies[idx]);
      } else {
        bodyText.text = "";
      }
    }
    return item;
  });
}

function hydrateTabs(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  activeDonorId?: string,
  containerBoxStyle?: string,
) {
  const labels = getSlotDonors(
    slotBindings,
    donorsById,
    "tab_labels",
    "labels",
    "title",
  );
  const contents = getSlotDonors(
    slotBindings,
    donorsById,
    "tab_contents",
    "tab_pane_nodes",
    "contents",
    "description",
    "descriptions",
  );

  const nav =
    findNodeByClass([visualRoot], "tabs__nav") ||
    findNodeByClass([visualRoot], "tabsG__nav");
  const contentWrap =
    findNodeByClass([visualRoot], "tabs__content") ||
    findNodeByClass([visualRoot], "tabsG__content");

  if (!nav || !contentWrap || labels.length === 0) return;

  graftBoxStyleToNode(visualRoot, containerBoxStyle);

  const isHorizontalG = nav.class.includes("tabsG__nav");
  const btnBase = isHorizontalG ? "tabsG__btn" : "tabs__btn";
  const paneBase = isHorizontalG ? "tabsG__pane" : "tabs__pane";

  const tplBtn = nav.children?.[0];
  const tplPane = contentWrap.children?.[0];

  const activeIdx = Math.max(
    0,
    activeDonorId ? labels.findIndex((l) => l.id === activeDonorId) : 0,
  );

  const activeLabel = labels[activeIdx];
  const inactiveIdx = labels.findIndex((_, i) => i !== activeIdx);
  const inactiveLabel = inactiveIdx >= 0 ? labels[inactiveIdx] : undefined;

  const activeBoxDonor = getSlotDonors(
    slotBindings,
    donorsById,
    `tab_${activeIdx}_box`,
  )[0];
  const inactiveBoxDonor =
    inactiveIdx >= 0
      ? getSlotDonors(slotBindings, donorsById, `tab_${inactiveIdx}_box`)[0]
      : undefined;

  const activeBoxStyle = activeBoxDonor?.style || activeLabel.boxStyle || "";
  const inactiveBoxStyle =
    inactiveBoxDonor?.style || inactiveLabel?.boxStyle || "";

  const activeTextColor = extractCssDeclValue(activeLabel.style, "color");
  const inactiveTextColor = extractCssDeclValue(inactiveLabel?.style, "color");

  const activeBgRaw =
    extractCssDeclValue(activeBoxStyle, "background-color") ||
    extractCssDeclValue(activeBoxStyle, "background");
  const inactiveBgRaw =
    extractCssDeclValue(inactiveBoxStyle, "background-color") ||
    extractCssDeclValue(inactiveBoxStyle, "background");

  const hasDistinctActiveBg =
    Boolean(activeBgRaw) &&
    activeBgRaw !== "transparent" &&
    (activeBgRaw !== inactiveBgRaw || Boolean(activeBoxDonor));
  const hasDistinctInactiveBg =
    Boolean(inactiveBgRaw) &&
    inactiveBgRaw !== "transparent" &&
    (activeBgRaw !== inactiveBgRaw || Boolean(inactiveBoxDonor));

  const activeBorderBottom = extractCssDeclValue(activeBoxStyle, "border-bottom");
  const activeBorder = extractCssDeclValue(activeBoxStyle, "border");
  const activeRadius =
    extractCssDeclValue(activeBoxStyle, "border-radius") ||
    extractCssDeclValue(inactiveBoxStyle, "border-radius");

  const rootVars: string[] = [];
  if (containerBoxStyle) {
    const rootBg = extractCssDeclValue(containerBoxStyle, "background-color");
    const rootBorder = extractCssDeclValue(containerBoxStyle, "border");
    if (rootBg) rootVars.push(`--tabs-bg: ${rootBg}`);
    if (rootBorder) {
      const borderParts = rootBorder.split(/\s+/);
      const borderColor = borderParts[borderParts.length - 1];
      if (borderColor) rootVars.push(`--tabs-border: ${borderColor}`);
    }
  }
  if (activeTextColor) rootVars.push(`--tabs-on-accent: ${activeTextColor}`);
  if (inactiveTextColor) rootVars.push(`--tabs-muted: ${inactiveTextColor}`);
  if (hasDistinctActiveBg) {
    rootVars.push(`--tabs-accent: ${activeBgRaw}`);
  } else if (activeTextColor || activeBorderBottom) {
    rootVars.push(`--tabs-accent: transparent`);
  }
  if (rootVars.length > 0) {
    visualRoot.style = mergeInlineStyleWithNested(
      visualRoot.style,
      `${rootVars.join("; ")};`,
    );
  }

  const iconDonorsByIdx = labels.map(
    (_, idx) => getSlotDonors(slotBindings, donorsById, `tab_${idx}_icon`)[0],
  );
  const hasAnyIcon = iconDonorsByIdx.some(Boolean);

  const activeWeight = extractCssDeclValue(activeLabel.style, "font-weight");
  const inactiveWeight = extractCssDeclValue(
    inactiveLabel?.style,
    "font-weight",
  );
  const btnTypo = pickVisualOnlyStyle(
    inactiveLabel?.style || activeLabel.style,
    false,
  );
  const btnPatchParts: string[] = [];
  if (btnTypo) btnPatchParts.push(btnTypo);
  if (activeRadius) btnPatchParts.push(`border-radius: ${activeRadius}`);
  if (hasDistinctInactiveBg) {
    btnPatchParts.push(`background-color: ${inactiveBgRaw}`);
  }
  if (!hasDistinctActiveBg && (activeTextColor || activeBorderBottom)) {
    btnPatchParts.push(
      `&._is-active { color: var(--tabs-on-accent); background-color: transparent; border-color: transparent; ${
        activeBorderBottom ? `border-bottom: ${activeBorderBottom};` : ""
      } }`,
    );
  } else if (activeBorder) {
    btnPatchParts.push(`&._is-active { border: ${activeBorder}; }`);
  }
  if (activeWeight && activeWeight !== inactiveWeight) {
    btnPatchParts.push(`&._is-active { font-weight: ${activeWeight}; }`);
  }
  if (hasAnyIcon) {
    btnPatchParts.push(
      `&._is-active { .tabs__icon { transform: none; } .tabsG__icon { transform: none; } }`,
    );
  }
  const btnStylePatch = btnPatchParts.join("; ");

  nav.children = labels.map((lbl, idx) => {
    const btn = tplBtn
      ? cloneNodes([tplBtn])[0]
      : {
          tag: "button",
          text: "",
          class: btnBase,
          style: "",
          attributes: { type: "button" },
          children: [],
        };
    btn.text = lbl.text || `Tab ${idx + 1}`;
    btn.class = idx === activeIdx ? `${btnBase} _is-active` : btnBase;

    if (btnStylePatch) {
      btn.style = mergeInlineStyleWithNested(btn.style, btnStylePatch);
    }

    const iconDonor = iconDonorsByIdx[idx];
    if (iconDonor) {
      const iconWrap =
        findNodeByClass(btn.children, "tabs__icon") ||
        findNodeByClass(btn.children, "tabsG__icon") ||
        findNodeByTag(btn.children, "i");
      if (iconWrap) {
        const iconSizePatch: string[] = [];
        if (iconDonor.w && iconDonor.h) {
          const w = Math.max(12, Math.min(36, Math.round(iconDonor.w)));
          const h = Math.max(12, Math.min(36, Math.round(iconDonor.h)));
          iconSizePatch.push(`width: ${w}px; height: ${h}px;`);
        }
        if (
          typeof iconDonor.x === "number" &&
          typeof lbl.x === "number" &&
          iconDonor.x < lbl.x
        ) {
          iconSizePatch.push("order: -1;");
        }
        if (iconSizePatch.length > 0) {
          iconWrap.style = mergeInlineStyleWithNested(
            iconWrap.style,
            iconSizePatch.join(" "),
          );
        }
        if (iconDonor.svgNode) {
          iconWrap.children = [cloneNodes([iconDonor.svgNode])[0]];
        } else if (iconDonor.src) {
          iconWrap.children = [
            {
              tag: "img",
              text: "",
              class: "",
              style:
                "width: 100%; height: 100%; object-fit: contain; display: block;",
              attributes: {
                src: iconDonor.src,
                alt: iconDonor.alt || "",
              },
              children: [],
            },
          ];
        }
      }
    } else {
      btn.children = [];
    }

    return btn;
  });

  contentWrap.children = labels.map((lbl, idx) => {
    const pane = tplPane
      ? cloneNodes([tplPane])[0]
      : {
          tag: "div",
          text: "",
          class: paneBase,
          style: "",
          attributes: {},
          children: [],
        };
    pane.class = idx === activeIdx ? `${paneBase} _is-active` : paneBase;
    const inner =
      findNodeByClass([pane], "tabs__pane-inner") ||
      findNodeByClass([pane], "tabsG__pane-inner");

    if (idx === activeIdx) {
      const firstTextDonor = contents.find((c) => Boolean(c.text?.trim()));
      if (inner && firstTextDonor?.text) {
        inner.text = firstTextDonor.text;
        graftTextDonorToNode(inner, firstTextDonor);
      } else if (firstTextDonor?.text) {
        pane.text = firstTextDonor.text;
        graftTextDonorToNode(pane, firstTextDonor);
      }
    } else if (inner) {
      inner.text = `Содержимое вкладки «${lbl.text || `Tab ${idx + 1}`}»`;
      inner.children = [];
    }

    return pane;
  });
}

function hydrateMenuList(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  activeDonorId?: string,
) {
  const donors = getSlotDonors(
    slotBindings,
    donorsById,
    "menu_items",
    "items",
    "labels",
  );
  const effective =
    donors.length > 0
      ? donors
      : allOrderedDonors(slotBindings, donorsById).filter(
          (d) => d.role === "text" || d.role === "action",
        );

  if (effective.length === 0) return;

  const ulNode =
    (visualRoot.tag || "").toLowerCase() === "ul"
      ? visualRoot
      : findNodeByTag([visualRoot], "ul");
  if (!ulNode) return;

  const tplLi = ulNode.children?.[0];
  if (!tplLi) return;

  ulNode.children = effective.map((donor, idx) => {
    const li = cloneNodes([tplLi])[0];
    const link = findNodeByTag([li], "a") || findNodeByTag([li], "button");
    if (link) {
      link.text = donor.text || `Item ${idx + 1}`;
      graftTextDonorToNode(link, donor);
      if (activeDonorId && donor.id === activeDonorId) {
        link.class = `${link.class || ""} _is-active`.trim();
      }
    } else {
      li.text = donor.text || `Item ${idx + 1}`;
      graftTextDonorToNode(li, donor);
    }
    return li;
  });
}

function hydrateSoc(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  const iconDonors = getSlotDonors(
    slotBindings,
    donorsById,
    "icons",
    "icon",
    "items",
  );
  const effective =
    iconDonors.length > 0
      ? iconDonors
      : allOrderedDonors(slotBindings, donorsById).filter(
          (d) => d.role === "svg" || Boolean(d.svgNode),
        );

  if (effective.length === 0) return;

  const ulNode =
    (visualRoot.tag || "").toLowerCase() === "ul"
      ? visualRoot
      : findNodeByTag([visualRoot], "ul");
  if (!ulNode) return;

  const tplLi = ulNode.children?.[0];
  if (!tplLi) return;

  if (containerBoxStyle) {
    ulNode.style = mergeInlineStyleWithNested(ulNode.style, containerBoxStyle);
  }

  ulNode.children = effective.map((donor) => {
    const li = cloneNodes([tplLi])[0];
    const link = findNodeByTag([li], "a") || findNodeByTag([li], "button");
    const wrapper =
      findNodeByClass([li], "svg-node-wrapper") ||
      findNodeByClass([li], "svg-wrapper") ||
      findNodeByTag([li], "i");

    if (link) {
      if (donor.href) {
        link.attributes = { ...(link.attributes || {}), href: donor.href };
      }
      if (donor.boxStyle) {
        link.style = mergeInlineStyleWithNested(link.style, donor.boxStyle);
      }
      if (donor.w && donor.h) {
        const boxW = Math.max(20, Math.round(donor.w + 12));
        const boxH = Math.max(20, Math.round(donor.h + 12));
        if (!donor.boxStyle?.includes("width")) {
          link.style = mergeInlineStyleWithNested(
            link.style,
            `width: ${boxW}px; height: ${boxH}px;`,
          );
        }
      }
    }

    if (wrapper) {
      if (donor.w && donor.h) {
        wrapper.style = mergeInlineStyleWithNested(
          wrapper.style,
          `width: ${Math.max(12, Math.round(donor.w))}px; height: ${Math.max(12, Math.round(donor.h))}px;`,
        );
      }
      if (donor.svgNode) {
        wrapper.children = [cloneNodes([donor.svgNode])[0]];
      } else if (donor.src) {
        wrapper.children = [
          {
            tag: "img",
            text: "",
            class: "",
            style: "width: 100%; height: 100%; object-fit: contain; display: block;",
            attributes: { src: donor.src, alt: donor.alt || "social icon" },
            children: [],
          },
        ];
      }
    }

    return li;
  });
}

function hydrateUlLiUl(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  const structuredColumns: Array<{
    title: FigmaDonorSnapshot;
    links: FigmaDonorSnapshot[];
  }> = [];

  for (let colIdx = 0; colIdx < 16; colIdx++) {
    const colTitles = getSlotDonors(
      slotBindings,
      donorsById,
      `col_${colIdx}_title`,
    );
    const colLinks = getSlotDonors(
      slotBindings,
      donorsById,
      `col_${colIdx}_links`,
    );
    if (colTitles.length === 0 && colLinks.length === 0) {
      if (colIdx > 0) break;
      continue;
    }
    const titleDonor = colTitles[0] || colLinks[0];
    const linksForCol =
      colTitles.length > 0 ? colLinks : colLinks.slice(1);
    if (titleDonor) {
      structuredColumns.push({ title: titleDonor, links: linksForCol });
    }
  }

  let sortedTitles: FigmaDonorSnapshot[] = [];
  let linkBuckets: FigmaDonorSnapshot[][] = [];

  if (structuredColumns.length > 0) {
    sortedTitles = structuredColumns.map((c) => c.title);
    linkBuckets = structuredColumns.map((c) => c.links);
  } else {
    let titles = getSlotDonors(
      slotBindings,
      donorsById,
      "column_titles",
      "titles",
      "title",
    );
    let links = getSlotDonors(
      slotBindings,
      donorsById,
      "column_links",
      "menu_items",
      "items",
      "links",
    );

    if (titles.length === 0 || links.length === 0) {
      const allText = allOrderedDonors(slotBindings, donorsById).filter(
        (d) => (d.role === "text" || d.role === "action") && d.text?.trim(),
      );
      if (allText.length === 0) return;

      const cols: FigmaDonorSnapshot[][] = [];
      const sortedX = [...allText].sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
      for (const d of sortedX) {
        const dx = d.x ?? 0;
        const targetCol = cols.find((c) => {
          const cx = c[0].x ?? 0;
          return Math.abs(dx - cx) <= 90;
        });
        if (targetCol) targetCol.push(d);
        else cols.push([d]);
      }
      titles = [];
      links = [];
      for (const col of cols) {
        col.sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
        if (col.length > 0) titles.push(col[0]);
        if (col.length > 1) links.push(...col.slice(1));
      }
    }

    if (titles.length === 0) return;

    sortedTitles = [...titles].sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
    linkBuckets = sortedTitles.map(() => []);

    for (const lnk of links) {
      let bestIdx = 0;
      if (typeof lnk.x === "number") {
        let bestDist = Infinity;
        sortedTitles.forEach((t, idx) => {
          const tx = t.x ?? 0;
          const dist = Math.abs(lnk.x! - tx);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = idx;
          }
        });
      }
      linkBuckets[bestIdx].push(lnk);
    }

    for (const bucket of linkBuckets) {
      bucket.sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
    }
  }

  if (sortedTitles.length === 0) return;

  const outerUl =
    (visualRoot.tag || "").toLowerCase() === "ul"
      ? visualRoot
      : findNodeByTag([visualRoot], "ul");
  if (!outerUl) return;

  const tplOuterLi = outerUl.children?.[0];
  if (!tplOuterLi) return;

  outerUl.class = outerUl.class ? `${outerUl.class} ul-li-ul` : "ul-li-ul";
  outerUl.style = mergeInlineStyleWithNested(
    outerUl.style,
    `list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 28px; width: 100%; ${containerBoxStyle || ""}`,
  );

  outerUl.children = sortedTitles.map((titleDonor, idx) => {
    const colLi = cloneNodes([tplOuterLi])[0];
    colLi.class = colLi.class
      ? `${colLi.class} ul-li-ul__col`
      : "ul-li-ul__col";
    colLi.style = mergeInlineStyleWithNested(
      colLi.style,
      "display: flex; flex-direction: column; gap: 12px; min-width: 140px;",
    );

    const heading =
      findNodeByTag([colLi], "h2") ||
      findNodeByTag([colLi], "h3") ||
      findNodeByTag([colLi], "h4");
    if (heading) {
      heading.class = heading.class
        ? `${heading.class} ul-li-ul__title`
        : "ul-li-ul__title";
      heading.text = titleDonor.text || "";
      heading.style = mergeInlineStyleWithNested(heading.style, "margin: 0;");
      graftTextDonorToNode(heading, titleDonor);
    }

    const innerUl = findNodeByTag(colLi.children, "ul");
    const tplInnerLi = innerUl?.children?.[0];
    const colLinks = linkBuckets[idx] || [];

    if (innerUl && tplInnerLi) {
      innerUl.class = innerUl.class
        ? `${innerUl.class} ul-li-ul__list`
        : "ul-li-ul__list";
      innerUl.style = mergeInlineStyleWithNested(
        innerUl.style,
        "list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px;",
      );

      innerUl.children = colLinks.map((lnkDonor) => {
        const subLi = cloneNodes([tplInnerLi])[0];
        subLi.class = subLi.class
          ? `${subLi.class} ul-li-ul__item`
          : "ul-li-ul__item";
        const aNode = findNodeByTag([subLi], "a") || subLi;
        aNode.class = aNode.class
          ? `${aNode.class} ul-li-ul__link`
          : "ul-li-ul__link";
        aNode.text = lnkDonor.text || "";
        aNode.style = mergeInlineStyleWithNested(
          aNode.style,
          "text-decoration: none; display: inline-block;",
        );
        if (lnkDonor.href) {
          aNode.attributes = {
            ...(aNode.attributes || {}),
            href: lnkDonor.href,
          };
        } else if (aNode.tag === "a" && !aNode.attributes?.href) {
          aNode.attributes = { ...(aNode.attributes || {}), href: "#!" };
        }
        graftTextDonorToNode(aNode, lnkDonor);
        return subLi;
      });
    }

    return colLi;
  });
}

function hydrateCardsGrid(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
  gridColumns?: number,
) {
  graftBoxStyleToNode(visualRoot, containerBoxStyle);

  const ulNode =
    (visualRoot.tag || "").toLowerCase() === "ul"
      ? visualRoot
      : findNodeByTag([visualRoot], "ul");
  if (!ulNode) return;

  const tplLi = ulNode.children?.[0];
  if (!tplLi) return;

  const cardNodeLists: FigmaDonorSnapshot[][] = [];
  for (let i = 0; i < 40; i++) {
    const list = getSlotDonors(slotBindings, donorsById, `card_${i}_nodes`);
    if (list.length === 0) {
      if (i > 0) break;
      continue;
    }
    cardNodeLists.push(list);
  }

  if (cardNodeLists.length === 0) return;

  if (gridColumns && gridColumns >= 1 && gridColumns <= 6) {
    const colsCss =
      gridColumns === 1
        ? "grid-template-columns: minmax(0, 1fr);"
        : `grid-template-columns: repeat(${gridColumns}, minmax(0, 1fr)); @media (max-width: 768px) { grid-template-columns: minmax(0, 1fr); }`;
    ulNode.style = mergeInlineStyleWithNested(ulNode.style, colsCss);
  }

  ulNode.children = cardNodeLists.map((donors) => {
    const li = cloneNodes([tplLi])[0];
    const fallbackChildren: HtmlNode[] = [];

    for (const d of donors) {
      if (d.role === "image" && d.src) {
        fallbackChildren.push({
          tag: "img",
          text: "",
          class: "",
          style: "width: 100%; height: auto; object-fit: cover; display: block;",
          attributes: { src: d.src, alt: d.alt || "Card image" },
          children: [],
        });
      } else if (d.role === "svg" && d.svgNode) {
        fallbackChildren.push({
          tag: "i",
          text: "",
          class: "svg-node-wrapper",
          style: `display: inline-flex; width: ${Math.max(16, Math.round(d.w || 24))}px; height: ${Math.max(16, Math.round(d.h || 24))}px;`,
          attributes: {},
          children: [cloneNodes([d.svgNode])[0]],
        });
      } else if (d.text?.trim()) {
        const tag = LEAF_TEXT_TAGS.has((d.tag || "").toLowerCase())
          ? d.tag.toLowerCase()
          : "p";
        const node: HtmlNode = {
          tag,
          text: d.text,
          class: "",
          style: "margin: 0;",
          attributes: {},
          children: [],
        };
        graftTextDonorToNode(node, d);
        fallbackChildren.push(node);
      }
    }

    li.children = fallbackChildren;
    return li;
  });
}

function hydrateSlider(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  graftBoxStyleToNode(visualRoot, containerBoxStyle);

  const titleEl =
    findNodeByClass([visualRoot], "carousel__title") ||
    findNodeByClass([visualRoot], "double-slider__title");
  const subEl = findNodeByClass([visualRoot], "carousel__text");

  const sectionTitle = getSlotDonors(slotBindings, donorsById, "title")[0];
  const sectionSub = getSlotDonors(slotBindings, donorsById, "subtitle")[0];
  if (titleEl && sectionTitle?.text) {
    titleEl.text = sectionTitle.text;
    graftTextDonorToNode(titleEl, sectionTitle);
  }
  if (subEl && sectionSub?.text) {
    subEl.text = sectionSub.text;
    graftTextDonorToNode(subEl, sectionSub);
  }

  const imgs = getSlotDonors(
    slotBindings,
    donorsById,
    "images",
    "slide_images",
  );
  const slideTitles = getSlotDonors(
    slotBindings,
    donorsById,
    "slide_titles",
    "titles",
  );
  const slideTexts = getSlotDonors(
    slotBindings,
    donorsById,
    "slide_texts",
    "descriptions",
  );

  const wrapper = findNodeByClass([visualRoot], "swiper-wrapper");
  const tplSlide = wrapper?.children?.[0];
  const count = Math.max(imgs.length, slideTitles.length, slideTexts.length);

  if (wrapper && tplSlide && count > 0) {
    wrapper.children = Array.from({ length: count }).map((_, idx) => {
      const slide = cloneNodes([tplSlide])[0];
      const cardBoxStyle =
        slideTitles[idx]?.boxStyle || slideTexts[idx]?.boxStyle;
      const cardNode =
        findNodeByClass([slide], "carousel__card") ||
        findNodeByClass([slide], "custom-swiper__card") ||
        findNodeByClass([slide], "center-scale-slider__card");
      if (cardNode && cardBoxStyle) {
        graftBoxStyleToNode(cardNode, cardBoxStyle);
      }

      const imgNode = findNodeByTag([slide], "img");
      if (imgNode && imgs[idx]?.src) {
        imgNode.attributes = {
          ...(imgNode.attributes || {}),
          src: imgs[idx].src!,
          alt: imgs[idx].alt || slideTitles[idx]?.text || `Slide ${idx + 1}`,
        };
      }
      const hNode =
        findNodeByTag([slide], "h3") ||
        findNodeByTag([slide], "h2") ||
        findNodeByTag([slide], "h1");
      if (hNode && slideTitles[idx]?.text) {
        hNode.text = slideTitles[idx].text!;
        graftTextDonorToNode(hNode, slideTitles[idx]);
      }
      const pNode = findNodeByTag([slide], "p");
      if (pNode && slideTexts[idx]?.text) {
        pNode.text = slideTexts[idx].text!;
        graftTextDonorToNode(pNode, slideTexts[idx]);
      }
      return slide;
    });
  }
}

function hydrateCardsOrGallery(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  graftBoxStyleToNode(visualRoot, containerBoxStyle);

  const titleDonor = getSlotDonors(slotBindings, donorsById, "title")[0];
  const titleEl =
    findNodeByClass([visualRoot], "cards-more__title") ||
    findNodeByClass([visualRoot], "gallery-title");
  if (titleEl && titleDonor?.text) {
    titleEl.text = titleDonor.text;
    graftTextDonorToNode(titleEl, titleDonor);
  }

  const filterDonors = getSlotDonors(slotBindings, donorsById, "filters");
  const filterNav =
    findNodeByClass([visualRoot], "filter-nav") ||
    findNodeByClass([visualRoot], "gp-filter-nav") ||
    findNodeByClass([visualRoot], "gs-filter-nav");
  if (filterNav && filterNav.children?.[0] && filterDonors.length > 0) {
    const tplBtn = filterNav.children[0];
    filterNav.children = filterDonors.map((fd, idx) => {
      const btn = cloneNodes([tplBtn])[0];
      btn.text = fd.text || `Filter ${idx + 1}`;
      btn.class = idx === 0 ? "filter-btn active" : "filter-btn";
      graftTextDonorToNode(btn, fd, true);
      return btn;
    });
  }

  const imgs = getSlotDonors(slotBindings, donorsById, "card_images", "images");
  const titles = getSlotDonors(
    slotBindings,
    donorsById,
    "card_titles",
    "titles",
  );
  const texts = getSlotDonors(
    slotBindings,
    donorsById,
    "card_texts",
    "descriptions",
  );

  const listParent =
    findNodeByClass([visualRoot], "cards-more__list") ||
    findNodeByClass([visualRoot], "gallery-source") ||
    findNodeByClass([visualRoot], "gallery-grid");
  const tplCard = listParent?.children?.[0];
  const count = Math.max(imgs.length, titles.length, texts.length);

  if (listParent && tplCard && count > 0) {
    listParent.children = Array.from({ length: count }).map((_, idx) => {
      const card = cloneNodes([tplCard])[0];
      graftBoxStyleToNode(card, titles[idx]?.boxStyle || texts[idx]?.boxStyle);

      const img = findNodeByTag([card], "img");
      if (img && imgs[idx]?.src) {
        img.attributes = {
          ...(img.attributes || {}),
          src: imgs[idx].src!,
          alt: imgs[idx].alt || titles[idx]?.text || "card",
        };
      }
      const hNode =
        findNodeByTag([card], "h3") ||
        findNodeByTag([card], "h4") ||
        findNodeByTag([card], "h2");
      if (hNode && titles[idx]?.text) {
        hNode.text = titles[idx].text!;
        graftTextDonorToNode(hNode, titles[idx]);
      }
      const pNode = findNodeByTag([card], "p");
      if (pNode && texts[idx]?.text) {
        pNode.text = texts[idx].text!;
        graftTextDonorToNode(pNode, texts[idx]);
      }
      return card;
    });
  }

  const moreBtnDonor = getSlotDonors(slotBindings, donorsById, "more_btn")[0];
  const moreBtn = findNodeByClass([visualRoot], "cards-more__btn");
  if (moreBtn && moreBtnDonor?.text) {
    moreBtn.text = moreBtnDonor.text;
    graftTextDonorToNode(moreBtn, moreBtnDonor, true);
  }
}

function hydrateCheckboxOrInput(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
) {
  const donors = allOrderedDonors(slotBindings, donorsById);
  const textDonor =
    getSlotDonors(
      slotBindings,
      donorsById,
      "label",
      "placeholder",
      "title",
    )[0] || donors.find((d) => d.role === "text" && d.text);

  const uid = makeUid("figma-field");
  const inputEl =
    findNodeByTag([visualRoot], "input") ||
    findNodeByTag([visualRoot], "textarea");
  const labelEl = findNodeByTag([visualRoot], "label");

  graftBoxStyleToNode(visualRoot, textDonor?.boxStyle);

  if (inputEl) {
    inputEl.attributes = {
      ...(inputEl.attributes || {}),
      id: uid,
      ...(textDonor?.text && inputEl.attributes?.type !== "checkbox"
        ? { placeholder: textDonor.text }
        : {}),
    };
    graftTextDonorToNode(inputEl, textDonor);
  }
  if (labelEl) {
    labelEl.attributes = { ...(labelEl.attributes || {}), for: uid };
    if (textDonor?.text) labelEl.text = textDonor.text;
    graftTextDonorToNode(labelEl, textDonor);
  }
  const legendSpan = findNodeByClass([visualRoot], "field-t-span");
  if (legendSpan && textDonor?.text) {
    legendSpan.text = textDonor.text;
  }
}

function hydrateReviews(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  graftBoxStyleToNode(visualRoot, containerBoxStyle);

  const titleEl = findNodeByClass([visualRoot], "ai-reviews__title");
  const subEl = findNodeByClass([visualRoot], "ai-reviews__subtitle");
  const titleDonor = getSlotDonors(slotBindings, donorsById, "title")[0];
  const subDonor = getSlotDonors(slotBindings, donorsById, "subtitle")[0];
  if (titleEl && titleDonor?.text) {
    titleEl.text = titleDonor.text;
    graftTextDonorToNode(titleEl, titleDonor);
  }
  if (subEl && subDonor?.text) {
    subEl.text = subDonor.text;
    graftTextDonorToNode(subEl, subDonor);
  }

  const quotes = getSlotDonors(
    slotBindings,
    donorsById,
    "quotes",
    "descriptions",
  );
  const authors = getSlotDonors(slotBindings, donorsById, "authors");
  const roles = getSlotDonors(slotBindings, donorsById, "roles");
  const avatars = getSlotDonors(slotBindings, donorsById, "avatars", "images");

  const gridEl = findNodeByClass([visualRoot], "ai-reviews__grid");
  const tplCard = gridEl?.children?.[0];
  const count = Math.max(quotes.length, authors.length);

  if (gridEl && tplCard && count > 0) {
    gridEl.children = Array.from({ length: count }).map((_, idx) => {
      const card = cloneNodes([tplCard])[0];
      graftBoxStyleToNode(
        card,
        quotes[idx]?.boxStyle || authors[idx]?.boxStyle,
      );

      const q = findNodeByClass([card], "ai-reviews__quote");
      const a = findNodeByClass([card], "ai-reviews__name");
      const r = findNodeByClass([card], "ai-reviews__role");
      const img = findNodeByClass([card], "ai-reviews__img-card");
      if (q && quotes[idx]?.text) {
        q.text = quotes[idx].text!;
        graftTextDonorToNode(q, quotes[idx]);
      }
      if (a && authors[idx]?.text) {
        a.text = authors[idx].text!;
        graftTextDonorToNode(a, authors[idx]);
      }
      if (r && roles[idx]?.text) {
        r.text = roles[idx].text!;
        graftTextDonorToNode(r, roles[idx]);
      }
      if (img && avatars[idx]?.src) {
        img.attributes = { ...(img.attributes || {}), src: avatars[idx].src! };
      }
      return card;
    });
  }
}

function hydrateRowImgLeft(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  const rowBgDonor = getSlotDonors(slotBindings, donorsById, "row_bg")[0];
  const effectiveBox = rowBgDonor?.style || containerBoxStyle || "";
  const rootPatch: string[] = [];

  if (effectiveBox) {
    const bg =
      extractCssDeclValue(effectiveBox, "background-color") ||
      extractCssDeclValue(effectiveBox, "background");
    const radius = extractCssDeclValue(effectiveBox, "border-radius");
    const border = extractCssDeclValue(effectiveBox, "border");
    rootPatch.push(`--row-bg: ${bg && bg !== "transparent" ? bg : "transparent"}`);
    if (radius) rootPatch.push(`border-radius: ${radius}`);
    if (border && border !== "none") rootPatch.push(`border: ${border}`);
  } else {
    // Без собственной плашки строка должна быть прозрачной, чтобы не перебивать фон футера/секции
    rootPatch.push("--row-bg: transparent");
  }
  rootPatch.push("--row-media-bg: transparent");

  visualRoot.style = mergeInlineStyleWithNested(
    visualRoot.style,
    `${rootPatch.join("; ")};`,
  );

  const imgDonor = getSlotDonors(slotBindings, donorsById, "image")[0];
  const titleDonor = getSlotDonors(slotBindings, donorsById, "title")[0];
  const descDonors = getSlotDonors(
    slotBindings,
    donorsById,
    "descriptions",
    "description",
  );
  const metaDonor = getSlotDonors(slotBindings, donorsById, "meta")[0];
  const ctaDonors = getSlotDonors(slotBindings, donorsById, "cta", "action");
  const rightExtraDonors = getSlotDonors(
    slotBindings,
    donorsById,
    "right_nodes",
  );

  const imgCol = findNodeByClass([visualRoot], "row-img-left__img");
  const textCol = findNodeByClass([visualRoot], "row-img-left__col");

  const allRightTexts = [
    ...(titleDonor ? [titleDonor] : []),
    ...descDonors,
    ...(metaDonor ? [metaDonor] : []),
    ...ctaDonors,
    ...rightExtraDonors,
  ];

  if (imgCol && imgDonor) {
    if (imgDonor.svgNode) {
      const svgW = Math.max(24, Math.round(imgDonor.w || 64));
      const svgH = Math.max(24, Math.round(imgDonor.h || 64));
      imgCol.children = [
        {
          tag: "i",
          text: "",
          class: "row-img-left__svg svg-wrapper",
          style: `display: inline-flex; align-items: center; justify-content: center; width: ${svgW}px; height: ${svgH}px; svg { width: 100%; height: 100%; display: block; }`,
          attributes: {},
          children: [cloneNodes([imgDonor.svgNode])[0]],
        },
      ];
    } else {
      const imgEl = findNodeByTag([imgCol], "img");
      if (imgEl && imgDonor.src) {
        imgEl.attributes = {
          ...(imgEl.attributes || {}),
          src: imgDonor.src,
          alt: imgDonor.alt || titleDonor?.text || "image",
        };
      }
    }

    const rowStylePatch: string[] = [];
    if (imgDonor.w && allRightTexts.length > 0) {
      const minX = imgDonor.x ?? 0;
      const maxX = Math.max(
        imgDonor.x ? imgDonor.x + imgDonor.w : imgDonor.w,
        ...allRightTexts.map((d) => (d.x ?? 0) + (d.w ?? 0)),
      );
      const totalW = maxX - minX;
      if (totalW > imgDonor.w) {
        const pct = Math.max(
          8,
          Math.min(55, Math.round((imgDonor.w / totalW) * 100)),
        );
        rowStylePatch.push(`flex: 0 0 ${pct}%`);
      }
    } else if (imgDonor.w) {
      rowStylePatch.push(`flex: 0 0 ${Math.round(imgDonor.w)}px`);
    }

    if (imgDonor.w && imgDonor.w > 0) {
      rowStylePatch.push(
        `min-width: ${Math.max(24, Math.min(200, Math.round(imgDonor.w)))}px`,
      );
    }
    if (imgDonor.h && imgDonor.h > 0) {
      rowStylePatch.push(
        `min-height: ${Math.max(24, Math.min(480, Math.round(imgDonor.h)))}px`,
      );
    }
    const imgRadius = extractCssDeclValue(imgDonor.style, "border-radius");
    if (imgRadius) {
      rowStylePatch.push(`border-radius: ${imgRadius}`);
    }
    if (rowStylePatch.length > 0) {
      imgCol.style = mergeInlineStyleWithNested(
        imgCol.style,
        `${rowStylePatch.join("; ")};`,
      );
    }
  }

  if (textCol) {
    const tplH3 = findNodeByTag([textCol], "h3");
    const tplP = findNodeByTag([textCol], "p");
    const tplSpan = findNodeByTag([textCol], "span");
    const tplBtn = findNodeByTag([textCol], "button");

    interface RightBlockEntry {
      y: number;
      node: HtmlNode;
    }
    const builtRight: RightBlockEntry[] = [];

    if (titleDonor?.text) {
      const hNode: HtmlNode = tplH3
        ? cloneNodes([tplH3])[0]
        : {
            tag: "h3",
            text: "",
            class: "row-img-left__title",
            style: "",
            attributes: {},
            children: [],
          };
      hNode.text = titleDonor.text;
      graftTextDonorToNode(hNode, titleDonor);
      builtRight.push({ y: titleDonor.y ?? 0, node: hNode });
    }

    for (const d of descDonors) {
      if (!d.text?.trim()) continue;
      const pNode: HtmlNode = tplP
        ? cloneNodes([tplP])[0]
        : {
            tag: "p",
            text: "",
            class: "row-img-left__text",
            style: "",
            attributes: {},
            children: [],
          };
      pNode.text = d.text;
      graftTextDonorToNode(pNode, d);
      builtRight.push({ y: d.y ?? 0, node: pNode });
    }

    if (metaDonor?.text) {
      const sNode: HtmlNode = tplSpan
        ? cloneNodes([tplSpan])[0]
        : {
            tag: "span",
            text: "",
            class: "row-img-left__meta",
            style: "",
            attributes: {},
            children: [],
          };
      sNode.text = metaDonor.text;
      graftTextDonorToNode(sNode, metaDonor);
      builtRight.push({ y: metaDonor.y ?? 0, node: sNode });
    }

    const ctaTextDonor = ctaDonors.find((d) => Boolean(d.text?.trim()));
    if (ctaTextDonor) {
      const ctaShapeDonor = ctaDonors.find((d) => d.id !== ctaTextDonor.id);
      const btnNode: HtmlNode = tplBtn
        ? cloneNodes([tplBtn])[0]
        : {
            tag: "button",
            text: "",
            class: "row-img-left__btn",
            style: "",
            attributes: { type: "button" },
            children: [],
          };
      btnNode.text = ctaTextDonor.text!;
      graftTextDonorToNode(btnNode, ctaTextDonor);
      const btnBox = ctaShapeDonor?.style || ctaTextDonor.boxStyle || "";
      if (btnBox) {
        const btnBg =
          extractCssDeclValue(btnBox, "background-color") ||
          extractCssDeclValue(btnBox, "background");
        const btnRadius = extractCssDeclValue(btnBox, "border-radius");
        const btnPatch: string[] = [];
        if (btnBg && btnBg !== "transparent") {
          btnPatch.push(`background-color: ${btnBg}`);
        }
        if (btnRadius) btnPatch.push(`border-radius: ${btnRadius}`);
        if (btnPatch.length > 0) {
          btnNode.style = mergeInlineStyleWithNested(
            btnNode.style,
            `${btnPatch.join("; ")};`,
          );
        }
      }
      builtRight.push({ y: ctaTextDonor.y ?? 0, node: btnNode });
    }

    for (const extra of rightExtraDonors) {
      if (extra.role === "svg" && extra.svgNode) {
        builtRight.push({
          y: extra.y ?? 0,
          node: {
            tag: "i",
            text: "",
            class: "svg-wrapper",
            style: `display: inline-flex; width: ${Math.max(16, Math.round(extra.w || 24))}px; height: ${Math.max(16, Math.round(extra.h || 24))}px;`,
            attributes: {},
            children: [cloneNodes([extra.svgNode])[0]],
          },
        });
      } else if (extra.text?.trim()) {
        const pNode: HtmlNode = tplP
          ? cloneNodes([tplP])[0]
          : {
              tag: "p",
              text: "",
              class: "row-img-left__text",
              style: "",
              attributes: {},
              children: [],
            };
        pNode.text = extra.text;
        graftTextDonorToNode(pNode, extra);
        builtRight.push({ y: extra.y ?? 0, node: pNode });
      }
    }

    builtRight.sort((a, b) => a.y - b.y);
    textCol.children = builtRight.map((b) => b.node);
  }
}

function hydrateGenericTemplate(
  visualRoot: HtmlNode,
  slotBindings: AiSlotBinding[],
  donorsById: Record<string, FigmaDonorSnapshot>,
  containerBoxStyle?: string,
) {
  graftBoxStyleToNode(visualRoot, containerBoxStyle);

  const donors = allOrderedDonors(slotBindings, donorsById);
  const textDonors = donors.filter((d) => d.role === "text" && d.text?.trim());
  const imgDonors = donors.filter((d) => d.role === "image" && d.src);

  let textIdx = 0;
  let imgIdx = 0;

  const walk = (node: HtmlNode) => {
    const tag = (node.tag || "").toLowerCase();
    if (tag === "script" || tag === "style" || tag === "svg") return;

    if (tag === "img" && imgIdx < imgDonors.length) {
      const d = imgDonors[imgIdx++];
      node.attributes = {
        ...(node.attributes || {}),
        src: d.src!,
        alt: d.alt || "image",
      };
      return;
    }

    const hasChildren =
      Array.isArray(node.children) && node.children.length > 0;
    const isTextLeaf =
      !hasChildren &&
      (LEAF_TEXT_TAGS.has(tag) ||
        (typeof node.text === "string" && node.text.trim().length > 0));

    if (isTextLeaf && textIdx < textDonors.length) {
      const donor = textDonors[textIdx++];
      node.text = donor.text ?? "";
      graftTextDonorToNode(node, donor);
      return;
    }

    if (Array.isArray(node.children)) {
      for (const ch of node.children) {
        if (ch && typeof ch !== "string") walk(ch);
      }
    }
  };

  walk(visualRoot);
}

/**
 * Внутренняя функция гидрации — вызывается как из Server Action,
 * так и напрямую из Этапа 3 (composeFigmaSectionAction).
 */
export async function hydrateLibraryTemplateInternal(
  params: HydrateWireframeLibraryParams,
): Promise<HydrateWireframeLibraryResult> {
  try {
    const rawSubPath = (params.templateId || "").replace(/^\/+/, "");
    if (!rawSubPath || rawSubPath.includes("..") || rawSubPath.includes("\\")) {
      return {
        success: false,
        error: `Invalid templateId: ${params.templateId}`,
      };
    }

    const relJsonPath = rawSubPath.endsWith(".json")
      ? rawSubPath
      : `${rawSubPath}.json`;

    const publicJsonDir = path.resolve(process.cwd(), "public", "json");
    const absPath = path.resolve(publicJsonDir, relJsonPath);
    if (!absPath.startsWith(publicJsonDir + path.sep)) {
      return {
        success: false,
        error: `Forbidden template path: ${params.templateId}`,
      };
    }

    const rawContent = await readFile(absPath, "utf8");
    const parsed = JSON.parse(rawContent) as unknown;
    if (!Array.isArray(parsed)) {
      return {
        success: false,
        error: `Template ${relJsonPath} must be an array`,
      };
    }

    const cloned = cloneNodes(parsed as HtmlNode[]);
    const visualRoot = cloned.find(
      (n) => (n.tag || "").toLowerCase() !== "script",
    );

    if (visualRoot) {
      const id = rawSubPath.replace(/\.json$/i, "");
      if (id === "sections/accordion") {
        hydrateAccordion(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      } else if (id === "sections/tabs" || id === "sections/tabs-horisontal") {
        hydrateTabs(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.activeDonorId,
          params.containerBoxStyle,
        );
      } else if (id === "features/ul-li-ul") {
        hydrateUlLiUl(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      } else if (id === "features/soc" || id === "soc") {
        hydrateSoc(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      } else if (
        id === "features/menu-vertical" ||
        id === "features/menu-horisontal" ||
        id === "features/header-menu"
      ) {
        hydrateMenuList(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.activeDonorId,
        );
      } else if (id.startsWith("sliders/")) {
        hydrateSlider(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      } else if (id === "cards/cards-grid") {
        hydrateCardsGrid(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
          params.gridColumns,
        );
      } else if (id.startsWith("galleryes/") || id === "cards/cards-more") {
        hydrateCardsOrGallery(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      } else if (
        id === "inputs/f-check" ||
        id === "inputs/input-field" ||
        id === "inputs/search-f"
      ) {
        hydrateCheckboxOrInput(
          visualRoot,
          params.slotBindings,
          params.donorsById,
        );
      } else if (id === "features/row-img-left") {
        hydrateRowImgLeft(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      } else if (id === "cards/reviews") {
        hydrateReviews(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      } else {
        hydrateGenericTemplate(
          visualRoot,
          params.slotBindings,
          params.donorsById,
          params.containerBoxStyle,
        );
      }
    }

    const scoped = applySectionScopeModifiers(cloned, makeShortUid());
    return {
      success: true,
      templateId: params.templateId,
      nodes: scoped,
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to hydrate library template",
    };
  }
}

export async function hydrateWireframeLibraryAction(
  params: HydrateWireframeLibraryParams,
): Promise<HydrateWireframeLibraryResult> {
  return hydrateLibraryTemplateInternal(params);
}