import fs from "node:fs/promises";
import path from "node:path";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  AiLayoutInputNode,
  TracingSectionContext,
} from "../../generateWireframeLayoutAction";

export type LibraryCategory =
  | "header"
  | "hero"
  | "section"
  | "slider"
  | "gallery"
  | "card"
  | "form"
  | "input"
  | "button"
  | "navigation"
  | "footer";

export interface LibraryPatternSignature {
  /** Путь относительно public/json без .json, например "sections/accordion" */
  id: string;
  category: LibraryCategory;
  contexts: TracingSectionContext[];
  visualCues: string;
  expectedParts: string[];
  slots: string[];
}

export const CORE_LIBRARY_PATTERN_IDS = [
  "features/ul-li-ul",
  "features/soc",
  "features/menu-horisontal",
  "cards/cards-grid",
] as const;

export const LIBRARY_PATTERN_SIGNATURES: LibraryPatternSignature[] = [
  {
    id: "cards/cards-grid",
    category: "card",
    contexts: ["auto", "gallery", "footer"],
    visualCues:
      "Row or 2D grid of 2+ repeating composite cards (each card has 2+ distinct parts such as image/icon + title + description, or title + description + button, with matching typography/sizes/boxes). Do NOT confuse with plain link columns (ul-li-ul), horizontal menus (menu-horisontal), icon-only strips (soc), or a single wide image-left + content-right split row (row-img-left).",
    expectedParts: [
      "2+ cards in a horizontal row or 2D grid",
      "each card has repeating title + description (optionally image/icon/button)",
    ],
    slots: ["images", "titles", "descriptions", "actions"],
  },
  {
    id: "features/header-menu",
    category: "header",
    contexts: ["header", "auto"],
    visualCues:
      "Horizontal row of top-level navigation text links in a header (optionally accompanied by a mobile burger icon). Do NOT use in footers.",
    expectedParts: ["3 to 8 short nav link items in one row"],
    slots: ["menu_items"],
  },
  {
    id: "features/menu-horisontal",
    category: "navigation",
    contexts: ["header", "footer", "auto"],
    visualCues:
      "Single-row horizontal list of short text links sitting on roughly the same Y line (e.g. legal links, top/bottom nav links) with NO content panel underneath. Do NOT use for multi-column vertical link directories (ul-li-ul).",
    expectedParts: ["2 to 8 text links arranged horizontally in one row"],
    slots: ["menu_items"],
  },
  {
    id: "features/menu-vertical",
    category: "navigation",
    contexts: ["footer", "auto"],
    visualCues:
      "Single vertical column of navigation links without a section heading inside the list.",
    expectedParts: ["3 to 8 short text links stacked vertically"],
    slots: ["menu_items"],
  },
  {
    id: "features/ul-li-ul",
    category: "footer",
    contexts: ["footer", "header", "auto"],
    visualCues:
      "Multi-column directory or footer sitemap: 2 to 6 columns arranged side-by-side in a row/grid, where EACH column has a bold heading/category title on top and a vertical list of links/items directly underneath (ul > li > h2 + ul > li > a). Do NOT confuse with a single horizontal row of links (menu-horisontal).",
    expectedParts: [
      "2 to 6 column headings arranged horizontally",
      "vertical list of links under each column heading",
    ],
    slots: ["column_titles", "column_links"],
  },
  {
    id: "features/soc",
    category: "navigation",
    contexts: ["header", "footer", "auto"],
    visualCues:
      "Compact horizontal row of 2 to 6 small square/round social media icon buttons (Telegram, VK, YouTube, X, Instagram, etc.).",
    expectedParts: ["2 to 6 small svg icons in a tight horizontal row"],
    slots: ["icons"],
  },
  {
    id: "features/row-img-left",
    category: "section",
    contexts: ["auto", "hero", "gallery", "footer"],
    visualCues:
      "Two-column horizontal split block (in a section, hero, footer, or feature row) with ONE image, illustration, or large graphic/logo on the LEFT and ANY right-hand content area on the RIGHT at the same horizontal level — whether single nodes in a column, multiple stacked blocks/sections, 2 columns, 3 columns, a 2D grid/tiles of cards, or link columns + icons. Do NOT use when the image is on the right or above the text, and do NOT use for a card grid that has NO standalone visual column on the left.",
    expectedParts: [
      "1 image, illustration, or large graphic on the left",
      "any content (single nodes, stacked blocks, 2-3 columns, tiles, or nested groups) to the right on the same horizontal level",
    ],
    slots: ["image", "title", "descriptions", "meta", "cta", "row_bg", "right_nodes"],
  },

  // ─── Buttons ───
  {
    id: "buttons/button",
    category: "button",
    contexts: ["auto", "hero", "form", "header", "footer"],
    visualCues:
      "ANY area bounded by a border (b:) OR a drop shadow (sh:) OR solid/gradient fill with a short text label (1-5 words) inside and padding around the text between the text and the outer border/shadow box. Use as the default button when it is NOT outline-teal, NOT soft-gray pill, NOT anchor-scroll, and NOT icon+badge primary.",
    expectedParts: [
      "bounding box with border, shadow, or fill + padding around text",
      "short button label",
      "optional single icon",
    ],
    slots: ["label", "icon", "box"],
  },
  {
    id: "buttons/button-primary",
    category: "button",
    contexts: ["auto", "hero", "form", "header"],
    visualCues:
      "Primary accent CTA button (fill, border, or shadow with padding around text) containing a short text label AND a distinct small icon badge (square/rounded icon container or colored SVG icon) inside the left side of the button.",
    expectedParts: ["short button label", "left icon or icon badge", "accent button box"],
    slots: ["label", "icon", "box"],
  },
  {
    id: "buttons/button-grey",
    category: "button",
    contexts: ["auto", "hero", "form", "gallery", "footer"],
    visualCues:
      "Soft light-gray or white pill/rounded secondary button bounded by subtle border, light fill, or drop shadow (sh:) with padding around a short dark text label (often border-radius >= 8px).",
    expectedParts: ["short secondary button label", "light/grey/shadowed rounded button box with padding"],
    slots: ["label", "icon", "box"],
  },
  {
    id: "buttons/button-teal",
    category: "button",
    contexts: ["auto", "hero", "form", "header", "footer"],
    visualCues:
      "Outline / ghost button with a transparent or light background, visible border (b:) or shadow (sh:), padding around a short text label, and matching accent/text color.",
    expectedParts: ["short outline button label", "bordered or shadowed box with padding"],
    slots: ["label", "icon", "box"],
  },
  {
    id: "buttons/button-anker",
    category: "button",
    contexts: ["auto", "hero", "header", "footer"],
    visualCues:
      "Anchor scroll button/link (e.g. 'К услугам', 'Вниз', 'Вверх', 'Scroll', 'Подробнее ↓', or button paired with a down/up anchor arrow) designed to jump smoothly to a page section.",
    expectedParts: ["short anchor label", "optional scroll arrow icon", "button box"],
    slots: ["label", "icon", "box"],
  },
  {
    id: "buttons/button-svg-l",
    category: "button",
    contexts: ["auto", "slider", "gallery", "header"],
    visualCues:
      "Compact icon-only square or circular button (<= 56px wide, NO text label inside) containing a single SVG icon — specifically a left arrow/chevron (prev) or standalone square/round icon button.",
    expectedParts: ["1 compact SVG icon (no text)", "small square/circle button box"],
    slots: ["icon", "box"],
  },
  {
    id: "buttons/button-svg-r",
    category: "button",
    contexts: ["auto", "slider", "gallery", "header"],
    visualCues:
      "Compact icon-only square or circular button (<= 56px wide, NO text label inside) containing a right-pointing arrow/chevron SVG icon (next / forward).",
    expectedParts: ["1 compact right-arrow SVG icon (no text)", "small square/circle button box"],
    slots: ["icon", "box"],
  },

  // ─── Inputs & Controls ───
  {
    id: "inputs/search-f",
    category: "input",
    contexts: ["header", "gallery", "auto"],
    visualCues:
      "Elongated rectangular search bar (width >= 100px with visible input box/border/background) containing placeholder text ('Search', 'Поиск') and a magnifying glass icon inside. Do NOT use for a bare standalone search icon without an input box (use search-small).",
    expectedParts: [
      "elongated input box/border",
      "placeholder text",
      "magnifying glass icon",
    ],
    slots: ["placeholder", "icon"],
  },
  {
    id: "inputs/search-small",
    category: "input",
    contexts: ["header", "auto"],
    visualCues:
      "Standalone compact magnifying glass trigger icon (<= 44px wide) with NO elongated input box or placeholder text around it.",
    expectedParts: ["1 compact magnifying glass svg icon"],
    slots: ["icon"],
  },
  {
    id: "inputs/input-field",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Form text input box with floating label on border or inside field.",
    expectedParts: ["rectangular input container", "label/placeholder text"],
    slots: ["label", "placeholder"],
  },
  {
    id: "inputs/input-underline",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Minimalist single-line text input with ONLY a bottom underline border (transparent background, NO top/left/right box borders) and placeholder or label text above the line. Do NOT confuse with a full-bordered input box (input-field) or a standalone divider.",
    expectedParts: ["bottom-only underline border", "placeholder or label text"],
    slots: ["placeholder", "label"],
  },
  {
    id: "inputs/textarea",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Multi-line bordered/filled rectangular textarea box (height >= 64px) with placeholder text inside and NO floating fieldset label on the border. Do NOT confuse with a single-line text input (input-field/input-underline) or floating-label textarea (textarea-field).",
    expectedParts: [
      "tall rectangular textarea container (>= 64px height)",
      "placeholder text inside",
    ],
    slots: ["placeholder"],
  },
  {
    id: "inputs/textarea-field",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Multi-line textarea container (height >= 64px) with a floating label on the top border or upper-left inside the bordered fieldset box. Do NOT confuse with a single-line floating-label input (input-field) or plain textarea without floating label (textarea).",
    expectedParts: [
      "tall rectangular fieldset container (>= 64px height)",
      "floating label / legend text",
    ],
    slots: ["label", "placeholder"],
  },
  {
    id: "inputs/range-wrap-js",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Range slider control that ALWAYS consists of a horizontal line / track (single bar or two overlapping track + active fill bars) with a draggable thumb / runner element sitting directly ON that line (of ANY shape: circle, square, rounded rectangle, pill, vertical tick, or custom SVG/shape), PLUS a nearby value indicator (number, currency, percentage, or unit) positioned above, below, or beside the line (optionally with a field label). Do NOT confuse with a bare divider line (no thumb on it), a progress bar without a thumb, or a search bar.",
    expectedParts: [
      "horizontal line / track (single or background+active fill)",
      "thumb / runner element sitting on the line (circle, square, pill, or any shape)",
      "nearby value indicator (above, below, or beside the line)",
    ],
    slots: ["value", "label", "track", "thumb"],
  },
  {
    id: "inputs/f-check",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Small square checkbox (checked or empty) paired horizontally with a short label or consent text.",
    expectedParts: ["small square box/svg", "text label next to it"],
    slots: ["label"],
  },
  {
    id: "inputs/fieldset-radio",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Group of 2+ circular radio options where one circle is filled/selected, each paired with a label.",
    expectedParts: ["2+ circular radio indicators", "option labels"],
    slots: ["options"],
  },
  {
    id: "inputs/f-number",
    category: "input",
    contexts: ["form", "auto"],
    visualCues:
      "Quantity stepper control with '-' button, numeric value in center, and '+' button.",
    expectedParts: ["minus trigger", "number text", "plus trigger"],
    slots: ["value"],
  },
  {
    id: "inputs/fildset-rating",
    category: "input",
    contexts: ["auto", "form"],
    visualCues:
      "Horizontal row of 5 star icons (filled/empty) representing a rating.",
    expectedParts: ["5 star icons in one horizontal row"],
    slots: ["stars"],
  },
  {
    id: "sections/custom-select",
    category: "input",
    contexts: ["header", "form", "gallery", "auto"],
    visualCues:
      "Dropdown select button with current value text on the left and a downward chevron arrow on the right (optionally showing an open dropdown list).",
    expectedParts: ["button/box", "selected text", "chevron icon"],
    slots: ["selected_label", "options"],
  },
  {
    id: "sections/pagination",
    category: "navigation",
    contexts: ["gallery", "auto"],
    visualCues:
      "Horizontal pagination or breadcrumb trail with page numbers/labels separated by chevrons or arrows.",
    expectedParts: ["3+ short links or numbers", "separator icons/arrows"],
    slots: ["items"],
  },

  // ─── Forms ───
  {
    id: "forms/contact-form",
    category: "form",
    contexts: ["form", "auto"],
    visualCues:
      "Contact form card containing 2-4 stacked input/textarea fields, optional consent checkbox, and a primary submit button.",
    expectedParts: ["input fields", "optional checkbox", "submit button"],
    slots: ["title", "subtitle", "fields", "consent", "submit"],
  },
  {
    id: "forms/form-request",
    category: "form",
    contexts: ["form", "auto"],
    visualCues:
      "Compact request/callback form card with header title, multiple inputs (name, phone, email, comment), and CTA button.",
    expectedParts: ["header title", "3+ input boxes", "submit button"],
    slots: ["title", "fields", "submit"],
  },
  {
    id: "forms/shild",
    category: "form",
    contexts: ["form", "footer", "auto"],
    visualCues:
      "Horizontal CTA / newsletter bar with heading + short text on the left and an inline email input + subscribe button on the right.",
    expectedParts: ["heading", "description", "email input", "submit button"],
    slots: ["title", "description", "placeholder", "submit"],
  },

  // ─── Interactive Sections (FAQ / Tabs / Modal / MoreText) ───
  {
    id: "sections/accordion",
    category: "section",
    contexts: ["faq", "auto"],
    visualCues:
      "Vertical stack of 2+ FAQ/collapsible rows aligned in one column, each row having a question/title on the left and a small chevron/plus icon on the right (and optionally an expanded answer paragraph underneath one row). Do NOT confuse with a button bar or menu.",
    expectedParts: [
      "2+ vertically stacked question rows with chevron/plus icons on the right",
      "optional expanded answer text below a row",
    ],
    slots: ["item_titles", "item_bodies"],
  },
  {
    id: "sections/tab-uno",
    category: "section",
    contexts: ["faq", "auto"],
    visualCues:
      "Single standalone collapsible toggle card/panel with a button header + chevron arrow and expandable content area.",
    expectedParts: ["toggle header with chevron", "content block"],
    slots: ["title", "body"],
  },
  {
    id: "sections/tab-hover",
    category: "section",
    contexts: ["faq", "auto"],
    visualCues:
      "Card with top header bar + chevron that expands on hover to reveal inner text.",
    expectedParts: ["top bar with chevron", "inner text"],
    slots: ["title", "body"],
  },
  {
    id: "sections/more-text",
    category: "section",
    contexts: ["auto"],
    visualCues:
      "Editorial text block followed by a 'Read more / Подробнее' toggle link/button.",
    expectedParts: ["paragraph text", "expand toggle label"],
    slots: ["text", "toggle_label"],
  },
  {
    id: "sections/video",
    category: "section",
    contexts: ["hero", "auto"],
    visualCues:
      "16:9 video player block or poster image with a centered play button icon.",
    expectedParts: ["poster/frame container", "play icon"],
    slots: ["poster", "title"],
  },

  // ─── Sliders & Galleries ───
  {
    id: "sliders/carousel",
    category: "slider",
    contexts: ["slider", "auto"],
    visualCues:
      "Section with heading/text and a horizontal row of 2-4 visible cards with prev/next circular arrow buttons and pagination dots.",
    expectedParts: [
      "optional section title",
      "2+ cards in a row",
      "prev/next arrows or dots",
    ],
    slots: ["title", "subtitle", "slide_titles", "slide_texts", "slide_images"],
  },
  {
    id: "sliders/bunner-slider",
    category: "slider",
    contexts: ["hero", "slider", "auto"],
    visualCues:
      "Full-width hero/banner slide over a large background photo with display headline, CTA button, and slider arrows/dots.",
    expectedParts: [
      "large background image",
      "display heading",
      "CTA button",
      "slider controls",
    ],
    slots: ["title", "subtitle", "cta", "images"],
  },
  {
    id: "sliders/double-slider",
    category: "slider",
    contexts: ["slider", "gallery", "auto"],
    visualCues:
      "Large main photo showcase with a horizontal strip of smaller thumbnail images directly underneath (e.g. product gallery).",
    expectedParts: ["1 large main image", "3+ small thumbnail images below"],
    slots: ["title", "images"],
  },
  {
    id: "sliders/swiper-center-scale",
    category: "slider",
    contexts: ["slider", "auto"],
    visualCues:
      "Slider where the center card is larger/scaled up and side cards on left/right are smaller/faded.",
    expectedParts: ["3+ cards where center card is larger", "prev/next arrows"],
    slots: ["slide_titles", "slide_texts", "images"],
  },
  {
    id: "galleryes/gallery",
    category: "gallery",
    contexts: ["gallery", "auto"],
    visualCues:
      "Filterable portfolio/gallery with a row of category filter buttons ('All', categories) above a multi-column grid of image cards.",
    expectedParts: [
      "section title",
      "filter buttons row",
      "grid of image+title cards",
    ],
    slots: ["title", "filters", "card_images", "card_titles"],
  },
  {
    id: "galleryes/gallery-popup",
    category: "gallery",
    contexts: ["gallery", "auto"],
    visualCues:
      "Filterable photo gallery grid with zoom/enlarge icons on cards indicating lightbox popup.",
    expectedParts: ["filter buttons row", "image cards grid"],
    slots: ["title", "filters", "card_images", "card_titles"],
  },
  {
    id: "galleryes/gallery-slider",
    category: "gallery",
    contexts: ["gallery", "slider", "auto"],
    visualCues:
      "Category filter buttons above a horizontal slider of media cards with prev/next arrows.",
    expectedParts: ["filter buttons", "slider cards", "prev/next arrows"],
    slots: ["title", "filters", "card_images", "card_titles"],
  },

  // ─── Cards & Lists ───
  {
    id: "cards/card",
    category: "card",
    contexts: ["auto", "gallery"],
    visualCues:
      "Single content card with image on top, heading, short description, and optional badge/button.",
    expectedParts: ["image", "heading", "description", "optional button"],
    slots: ["image", "title", "description", "cta"],
  },
  {
    id: "cards/cards-more",
    category: "card",
    contexts: ["gallery", "auto"],
    visualCues:
      "Grid of 3-9 cards with a centered 'Load More / Показать ещё' button underneath.",
    expectedParts: ["section title", "grid of cards", "load more button below"],
    slots: ["title", "card_images", "card_titles", "card_texts", "more_btn"],
  },
  {
    id: "cards/reviews",
    category: "section",
    contexts: ["auto"],
    visualCues:
      "Testimonials section with 2-4 review cards containing star icons or quote text, round user avatar, author name, and role/company.",
    expectedParts: [
      "section title",
      "review cards with quote + avatar + author name",
    ],
    slots: ["title", "subtitle", "quotes", "avatars", "authors", "roles"],
  },

  // ─── Calculators ───
  {
    id: "features/calculator",
    category: "section",
    contexts: ["form", "auto"],
    visualCues:
      "Interactive calculator split into slider controls on the left and a highlighted summary price/metric card on the right.",
    expectedParts: ["range sliders/labels", "summary result box + CTA"],
    slots: ["title", "subtitle", "labels", "result_label", "cta"],
  },
];

// ─── Auto-discovery для пользовательских пресетов в public/json/** ───

const JSON_ROOT = path.resolve(process.cwd(), "public", "json");
const CACHE_TTL_MS = 10_000;
const EXCLUDED_AUTO_PATTERN_IDS = new Set([
  "sections/tabs",
  "sections/tabs-horisontal",
]);

let cachedDynamicPatterns: LibraryPatternSignature[] | null = null;
let cachedAt = 0;

function collectNodeStats(
  nodes: HtmlNode[],
  inListItem = false,
  stats = {
    imgs: 0,
    svgs: 0,
    inputs: 0,
    buttons: 0,
    headings: 0,
    links: 0,
    texts: 0,
    lists: 0,
    nestedLists: 0,
    listItems: 0,
    forms: 0,
    tables: 0,
  },
) {
  for (const n of nodes) {
    if (!n || typeof n === "string") continue;
    const tag = (n.tag || "").toLowerCase();
    const hasChildren = Array.isArray(n.children) && n.children.length > 0;

    if (tag === "img") stats.imgs += 1;
    else if (tag === "svg") stats.svgs += 1;
    else if (tag === "input" || tag === "textarea" || tag === "select")
      stats.inputs += 1;
    else if (tag === "button") stats.buttons += 1;
    else if (/^h[1-6]$/.test(tag)) stats.headings += 1;
    else if (tag === "a") stats.links += 1;
    else if (tag === "ul" || tag === "ol") {
      stats.lists += 1;
      if (inListItem) stats.nestedLists += 1;
    } else if (tag === "li") stats.listItems += 1;
    else if (tag === "form") stats.forms += 1;
    else if (tag === "table") stats.tables += 1;
    else if (
      (tag === "p" || tag === "span") &&
      (!hasChildren || (n.text || "").trim())
    )
      stats.texts += 1;

    if (hasChildren) {
      collectNodeStats(
        n.children as HtmlNode[],
        inListItem || tag === "li",
        stats,
      );
    }
  }
  return stats;
}

function inferCategoryFromPath(relId: string): LibraryCategory {
  if (relId.startsWith("buttons/")) return "button";
  if (relId.startsWith("sliders/")) return "slider";
  if (relId.startsWith("galleryes/")) return "gallery";
  if (relId.startsWith("cards/")) return "card";
  if (relId.startsWith("forms/")) return "form";
  if (relId.startsWith("inputs/")) return "input";
  if (
    relId.includes("header") ||
    relId.includes("menu") ||
    relId.includes("ul-li")
  )
    return "navigation";
  if (relId.includes("footer")) return "footer";
  return "section";
}

function inferContextsFromStats(
  relId: string,
  stats: ReturnType<typeof collectNodeStats>,
): TracingSectionContext[] {
  const ctx = new Set<TracingSectionContext>(["auto"]);
  if (relId.startsWith("sliders/")) ctx.add("slider");
  if (relId.startsWith("galleryes/")) ctx.add("gallery");
  if (relId.startsWith("forms/") || stats.forms > 0 || stats.inputs > 0)
    ctx.add("form");
  if (stats.nestedLists > 0 || (stats.headings >= 2 && stats.links >= 2)) {
    ctx.add("footer");
    ctx.add("header");
  }
  return Array.from(ctx);
}

async function scanPublicJsonDirectory(
  dir: string,
  basePrefix = "",
  acc: Array<{ id: string; absPath: string }> = [],
): Promise<Array<{ id: string; absPath: string }>> {
  const entries = await fs
    .readdir(dir, { withFileTypes: true })
    .catch(() => []);
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nextPrefix = basePrefix
        ? `${basePrefix}/${entry.name}`
        : entry.name;
      await scanPublicJsonDirectory(full, nextPrefix, acc);
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      const stem = entry.name.replace(/\.json$/i, "");
      const id = basePrefix ? `${basePrefix}/${stem}` : stem;
      acc.push({ id, absPath: full });
    }
  }
  return acc;
}

export async function getAllLibraryPatterns(): Promise<
  LibraryPatternSignature[]
> {
  const now = Date.now();
  if (cachedDynamicPatterns && now - cachedAt < CACHE_TTL_MS) {
    return cachedDynamicPatterns;
  }

  const knownIds = new Set(LIBRARY_PATTERN_SIGNATURES.map((p) => p.id));
  const files = await scanPublicJsonDirectory(JSON_ROOT);
  const discovered: LibraryPatternSignature[] = [];

  for (const file of files) {
    if (knownIds.has(file.id) || EXCLUDED_AUTO_PATTERN_IDS.has(file.id)) continue;
    if (!file.id.includes("/")) continue;

    try {
      const raw = await fs.readFile(file.absPath, "utf8");
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) continue;

      const stats = collectNodeStats(parsed as HtmlNode[]);
      const category = inferCategoryFromPath(file.id);
      const parts: string[] = [];
      const slots: string[] = [];

      if (stats.nestedLists > 0) {
        parts.push(
          `nested ul>li>ul hierarchy (${stats.lists} list(s), ${stats.listItems} item(s))`,
        );
        slots.push("column_titles", "column_links");
      } else if (stats.lists > 0) {
        parts.push(`${stats.lists} list(s) with ${stats.listItems} item(s)`);
        slots.push("items");
      }
      if (stats.headings > 0) {
        parts.push(`${stats.headings} heading(s)`);
        slots.push("title");
      }
      if (stats.links > 0) {
        parts.push(`${stats.links} link(s)`);
        slots.push("menu_items");
      }
      if (stats.imgs > 0) {
        parts.push(`${stats.imgs} image(s)`);
        slots.push("image");
      }
      if (stats.svgs > 0) {
        parts.push(`${stats.svgs} svg icon(s)`);
        slots.push("icon");
      }
      if (stats.inputs > 0) {
        parts.push(`${stats.inputs} form input(s)`);
        slots.push("fields");
      }
      if (stats.buttons > 0) {
        parts.push(`${stats.buttons} button(s)`);
        slots.push("cta");
      }
      if (stats.tables > 0) {
        parts.push(`${stats.tables} table(s)`);
        slots.push("rows");
      }
      if (stats.texts > 0) {
        parts.push(`${stats.texts} text block(s)`);
        slots.push("description");
      }

      if (parts.length === 0) continue;

      discovered.push({
        id: file.id,
        category,
        contexts: inferContextsFromStats(file.id, stats),
        visualCues: `Custom library preset "${file.id}" composed of ${parts.join(", ")}.`,
        expectedParts: parts,
        slots: Array.from(new Set(slots)),
      });
    } catch {
      // ignore malformed json
    }
  }

  cachedDynamicPatterns = [...LIBRARY_PATTERN_SIGNATURES, ...discovered];
  cachedAt = now;
  return cachedDynamicPatterns;
}

/**
 * Отбирает до maxCount наиболее релевантных шаблонов из библиотеки
 * под конкретный sectionContext и геометрию/роли входных нод Figma.
 */
export async function selectCandidateLibraryPatterns(
  nodes: AiLayoutInputNode[],
  sectionContext: TracingSectionContext,
  maxCount = 36,
  allowedPatternIds?: readonly string[],
  containerBoxes?: Array<{ x: number; y: number; w: number; h: number }>,
): Promise<LibraryPatternSignature[]> {
  const allRaw = await getAllLibraryPatterns();
  const all =
    allowedPatternIds && allowedPatternIds.length > 0
      ? allRaw.filter((p) => allowedPatternIds.includes(p.id))
      : allRaw;

  const imgCount = nodes.filter((n) => n.role === "image").length;
  const svgCount = nodes.filter((n) => n.role === "svg").length;
  const textCount = nodes.filter(
    (n) => n.role === "text" || n.role === "action",
  ).length;

  const hasSearchHint = nodes.some((n) => {
    const svgKind = (n as AiLayoutInputNode & { svgKind?: string }).svgKind;
    return (
      svgKind === "search" ||
      /search|поиск|lupa|magnif/i.test(`${n.hint || ""} ${n.text || ""}`)
    );
  });

  const hasElongatedSearchBox = Boolean(
    containerBoxes?.some((b) => b.w >= 110 && b.h >= 24 && b.h <= 68),
  );

  const hasArrowOrSliderHints = nodes.some((n) => {
    const svgKind = (n as AiLayoutInputNode & { svgKind?: string }).svgKind;
    return (
      svgKind === "chevron" ||
      svgKind === "arrow" ||
      /arrow|prev|next|chevron|dot|slide/i.test(
        `${n.hint || ""} ${n.text || ""}`,
      )
    );
  });

  const hasTallInputBox = Boolean(
    containerBoxes?.some((b) => b.w >= 140 && b.h >= 64),
  );

  const hasRangeHints = nodes.some((n) =>
    /range|slider|ползунок|диапазон|стоимост|бюджет|сумм/i.test(
      `${n.hint || ""} ${n.text || ""}`,
    ),
  );

  // Геометрический признак ползунка-рэнджа: горизонтальная линия/трек (w >= 50, h <= 16)
  // + бегунок любой формы (круг, квадрат, скруглённый прямоугольник, SVG) на этой линии
  const trackCandidates: Array<{ x: number; y: number; w: number; h: number; id?: string }> = [
    ...nodes
      .filter(
        (n) =>
          (n.role === "svg" || (n.role === "text" && !(n.text || "").trim())) &&
          n.w >= 50 &&
          n.h >= 1 &&
          n.h <= 16,
      )
      .map((n) => ({ x: n.x, y: n.y, w: n.w, h: n.h, id: n.id })),
    ...(containerBoxes || [])
      .filter((b) => b.w >= 50 && b.h >= 1 && b.h <= 16)
      .map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })),
  ];
  const thumbCandidates = nodes.filter(
    (n) =>
      (n.role === "svg" || (n.role === "text" && !(n.text || "").trim())) &&
      n.w >= 6 &&
      n.w <= 48 &&
      n.h >= 6 &&
      n.h <= 48,
  );
  const hasGeometricRangeSlider = trackCandidates.some((tr) => {
    const trCy = tr.y + tr.h / 2;
    return thumbCandidates.some((th) => {
      if (tr.id && th.id === tr.id) return false;
      if (th.w > tr.w * 0.6) return false;
      const thCx = th.x + th.w / 2;
      const thCy = th.y + th.h / 2;
      return (
        thCx >= tr.x - 16 &&
        thCx <= tr.x + tr.w + 16 &&
        Math.abs(thCy - trCy) <= Math.max(22, tr.h + 14)
      );
    });
  });

  const hasButtonNodes =
    nodes.some(
      (n) =>
        n.tag === "button" ||
        n.role === "action" ||
        /bg:|b:|sh:|r:/i.test(n.styleSummary || "") ||
        /btn|button|cta|кнопк/i.test(
          `${n.hint || ""} ${n.parentFrameName || ""}`,
        ),
    ) ||
    Boolean(
      containerBoxes?.some(
        (b) => b.w >= 32 && b.w <= 360 && b.h >= 24 && b.h <= 76,
      ),
    );

  const hasFormWords = nodes.some((n) =>
    /email|phone|name|submit|send|agree|message|почт|телефон|имя|отправ|соглас/i.test(
      n.text || "",
    ),
  );

  const shortTexts = nodes.filter(
    (n) =>
      (n.role === "text" || n.role === "action") &&
      (n.text || "").trim().length > 0 &&
      (n.text || "").trim().length <= 40,
  );
  const distinctXBands = new Set(shortTexts.map((n) => Math.round(n.x / 100)))
    .size;
  const looksLikeMultiColLinks = shortTexts.length >= 6 && distinctXBands >= 2;

  // Признак row-img-left: слева визуал (картинка >= 28px или SVG >= 36px),
  // справа на том же горизонтальном уровне (индивидуально или по общему Y-диапазону) контент
  const visualLeftNodes = nodes.filter(
    (n) =>
      (n.role === "image" && n.w >= 28 && n.h >= 28) ||
      (n.role === "svg" && n.w >= 36 && n.h >= 36),
  );
  const textOrActionNodes = nodes.filter(
    (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
  );
  const looksLikeRowImgLeft = visualLeftNodes.some((vis) => {
    const rightSideNodes = nodes.filter(
      (n) => n.id !== vis.id && n.x >= vis.x + vis.w * 0.55,
    );
    if (rightSideNodes.length === 0) return false;

    const hasDirectOverlap = rightSideNodes.some((n) => {
      const verticalOverlap =
        Math.min(vis.y + vis.h, n.y + n.h) - Math.max(vis.y, n.y);
      return verticalOverlap > -32;
    });
    if (hasDirectOverlap) return true;

    const rightMinY = Math.min(...rightSideNodes.map((n) => n.y));
    const rightMaxY = Math.max(...rightSideNodes.map((n) => n.y + n.h));
    const spanOverlap =
      Math.min(vis.y + vis.h + 32, rightMaxY) -
      Math.max(vis.y - 32, rightMinY);
    return spanOverlap > 0;
  });

  // Признак accordion: >= 2 текстов друг под другом с мелкими SVG справа
  const smallSvgs = nodes.filter(
    (n) => n.role === "svg" && n.w <= 36 && n.h <= 36,
  );
  const accordionRowHits = textOrActionNodes.filter((t) =>
    smallSvgs.some((s) => {
      const cyT = t.y + t.h / 2;
      const cyS = s.y + s.h / 2;
      return s.x > t.x + t.w * 0.5 && Math.abs(cyT - cyS) <= 18;
    }),
  ).length;
  const looksLikeAccordion = accordionRowHits >= 2;

  const scored = all.map((pattern) => {
    let score = 0;

    if (
      sectionContext !== "auto" &&
      pattern.contexts.includes(sectionContext)
    ) {
      score += 10;
    } else if (pattern.contexts.includes("auto")) {
      score += 3;
    }

    if (sectionContext === "header") {
      if (pattern.category === "header" || pattern.category === "navigation")
        score += 8;
      if (
        pattern.id === "inputs/search-f" ||
        pattern.id === "inputs/search-small"
      )
        score += 8;
      if (pattern.id === "sections/custom-select") score += 6;
    }

    if (sectionContext === "footer") {
      if (pattern.category === "footer" || pattern.category === "navigation")
        score += 9;
      if (pattern.id === "features/ul-li-ul") score += 12;
      if (pattern.id === "features/row-img-left" && looksLikeRowImgLeft)
        score += 10;
    }

    if (looksLikeMultiColLinks && pattern.id === "features/ul-li-ul") {
      score += 11;
    }

    if (hasSearchHint) {
      if (pattern.id === "inputs/search-f" && hasElongatedSearchBox) {
        score += 12;
      } else if (pattern.id === "inputs/search-small" && !hasElongatedSearchBox) {
        score += 12;
      } else if (
        pattern.id === "inputs/search-f" ||
        pattern.id === "inputs/search-small"
      ) {
        score += 7;
      }
    }

    if (hasButtonNodes && pattern.category === "button") {
      score += 8;
    }
    if (
      hasFormWords &&
      (pattern.category === "form" || pattern.category === "input")
    ) {
      score += 7;
    }
    if (
      hasTallInputBox &&
      (pattern.id === "inputs/textarea" ||
        pattern.id === "inputs/textarea-field")
    ) {
      score += 5;
    }
    if (
      (hasRangeHints || hasGeometricRangeSlider) &&
      pattern.id === "inputs/range-wrap-js"
    ) {
      score += hasGeometricRangeSlider ? 14 : 7;
    }
    if (
      imgCount >= 2 &&
      (pattern.category === "slider" ||
        pattern.category === "gallery" ||
        pattern.category === "card")
    ) {
      score += 5;
    }
    if (
      imgCount === 0 &&
      (pattern.category === "slider" || pattern.category === "gallery")
    ) {
      score -= 2;
    }
    if (
      svgCount >= 3 &&
      (pattern.id === "sections/accordion" ||
        pattern.id === "features/soc" ||
        pattern.id === "inputs/fildset-rating")
    ) {
      score += 4;
    }
    if (looksLikeAccordion && pattern.id === "sections/accordion") {
      score += 10;
    }
    if (
      hasArrowOrSliderHints &&
      (pattern.category === "slider" || pattern.id === "sections/accordion")
    ) {
      score += 5;
    }
    if (textCount >= 6 && pattern.id === "sections/accordion") {
      score += 3;
    }
    if (looksLikeRowImgLeft && pattern.id === "features/row-img-left") {
      score += 12;
    }

    return { pattern, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxCount).map((s) => s.pattern);
}

export function formatLibraryCandidatesForPrompt(
  candidates: LibraryPatternSignature[],
): string {
  return candidates
    .map(
      (c) =>
        `- "${c.id}" [${c.category}]: ${c.visualCues} Expected: ${c.expectedParts.join(", ")}. Slots: [${c.slots.join(", ")}]`,
    )
    .join("\n");
}