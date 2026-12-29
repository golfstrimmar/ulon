import type { SkeletonZoneRole } from "../skeletons/pageSkeletonPresets";
import type { WorkspaceBlockType } from "../corporate/corporatePresets";
import { LANDING_BLOCK_CATALOG } from "../aiSiteBuilderPresets";
import { CORPORATE_BLOCK_CATALOG } from "../corporate/corporatePresets";
import { CONTENT_BLOCK_CATALOG } from "../content/contentPresets";
import { ECOMMERCE_BLOCK_CATALOG } from "../ecommerce/ecommercePresets";

const ALL_BLOCKS: WorkspaceBlockType[] = [
  ...LANDING_BLOCK_CATALOG.map((b) => b.type as WorkspaceBlockType),
  ...CORPORATE_BLOCK_CATALOG.map((b) => b.type as WorkspaceBlockType),
  ...CONTENT_BLOCK_CATALOG.map((b) => b.type as WorkspaceBlockType),
  ...ECOMMERCE_BLOCK_CATALOG.map((b) => b.type as WorkspaceBlockType),
];

const CHROME_TYPES = new Set<string>([
  "header",
  "footer",
  "ecom-header",
  "ecom-announcement-bar",
]);

const HEADER_TYPES: string[] = ["header", "ecom-header"];
const FOOTER_TYPES: string[] = ["footer"];
const TOPBAR_TYPES: string[] = ["ecom-announcement-bar", "countdown"];
const HERO_TYPES: string[] = [
  "hero",
  "corp-hero",
  "docs-hero",
  "ecom-hero",
  "ecom-bento-showcase",
  "ecom-flash-deals",
  "ecom-lookbook-media",
  "ecom-promo-banner",
];
const TOOLBAR_TYPES: string[] = [
  "ecom-catalog-toolbar",
  "ecom-top-filter-bar",
  "ecom-filter-drawer-bar",
  "tabs",
];
const SIDEBAR_LEFT_TYPES: string[] = [
  "ecom-category-sidebar",
  "ecom-filter-sidebar",
  "docs-sidebar-guide",
  "article-reader",
  "ecom-product-gallery",
  "ecom-lookbook-media",
];
const SIDEBAR_RIGHT_TYPES: string[] = [
  "ecom-mini-cart-rail",
  "ecom-order-summary",
  "changelog-releases",
  "ecom-product-buybox",
  "newsletter-archive",
  "author-dispatch",
];
const BELOW_FOLD_TYPES: string[] = [
  "testimonials",
  "logos",
  "ecom-trust-badges",
  "ecom-newsletter",
  "faq",
  "story",
  "cta",
  "countdown",
  "ecom-product-carousel",
  "ecom-bundle-offer",
  "ecom-product-specs-tabs",
  "ecom-product-reviews",
  "ecom-compare-table",
  "ecom-product-list",
];

function getDefaultForZone(zone: SkeletonZoneRole): string[] {
  switch (zone) {
    case "top-bar":
      return TOPBAR_TYPES;
    case "header":
      return HEADER_TYPES;
    case "hero":
      return HERO_TYPES;
    case "toolbar":
      return TOOLBAR_TYPES;
    case "sidebar-left":
      return SIDEBAR_LEFT_TYPES;
    case "sidebar-right":
      return SIDEBAR_RIGHT_TYPES;
    case "below-fold":
      return BELOW_FOLD_TYPES;
    case "footer":
      return FOOTER_TYPES;
    case "main":
      return [];
  }
}

export function getCompatibleBlockTypes(
  zone: SkeletonZoneRole,
  presetSuggested: string[],
): Set<WorkspaceBlockType> {
  const result = new Set<WorkspaceBlockType>();

  for (const t of presetSuggested) {
    if (ALL_BLOCKS.includes(t as WorkspaceBlockType)) {
      result.add(t as WorkspaceBlockType);
    }
  }

  for (const t of getDefaultForZone(zone)) {
    if (ALL_BLOCKS.includes(t as WorkspaceBlockType)) {
      result.add(t as WorkspaceBlockType);
    }
  }

  if (zone === "main") {
    for (const t of ALL_BLOCKS) {
      if (!CHROME_TYPES.has(t)) result.add(t);
    }
  }

  return result;
}