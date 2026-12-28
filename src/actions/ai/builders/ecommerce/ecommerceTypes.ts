import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import type { SectionDisplayMode } from "../sections/sectionHelpers";

export type EcommerceBlockType =
  | "header"
  | "ecom-announcement-bar"
  | "ecom-header"
  | "ecom-hero"
  | "ecom-category-grid"
  | "ecom-category-sidebar"
  | "ecom-catalog-toolbar"
  | "ecom-filter-sidebar"
  | "ecom-top-filter-bar"
  | "ecom-filter-drawer-bar"
  | "ecom-product-grid"
  | "ecom-product-list"
  | "ecom-product-carousel"
  | "ecom-product-tabs"
  | "ecom-bento-showcase"
  | "ecom-promo-banner"
  | "ecom-flash-deals"
  | "ecom-bundle-offer"
  | "ecom-lookbook-media"
  | "ecom-trust-badges"
  | "ecom-newsletter"
  | "ecom-product-gallery"
  | "ecom-product-buybox"
  | "ecom-product-specs-tabs"
  | "ecom-product-specs-inline"
  | "ecom-product-reviews"
  | "ecom-product-detail"
  | "ecom-mini-cart-rail"
  | "ecom-cart-items"
  | "ecom-order-summary"
  | "ecom-checkout-form"
  | "ecom-compare-table"
  | "ecom-order-tracking"
  | "ecom-store-locator"
  | "footer";

export type EcommerceContentBlockType = Exclude<
  EcommerceBlockType,
  "header" | "footer"
>;

export type EcommerceDisplayMode =
  | "default"
  | "promo-countdown"
  | "promo-shipping-bar"
  | "ecom-header-marketplace"
  | "ecom-header-minimal"
  | "hero-split-promo"
  | "hero-slider-collection"
  | "hero-full-editorial"
  | "category-cards"
  | "category-pills"
  | "category-bento"
  | "sidebar-tree-counts"
  | "sidebar-checkbox-facets"
  | "toolbar-sort-chips"
  | "toolbar-breadcrumbs-only"
  | "top-filters-dropdown"
  | "top-filters-pills"
  | "grid-4col-compact"
  | "grid-3col-detailed"
  | "grid-2col-editorial"
  | "grid-load-more"
  | "list-b2b-sku"
  | "list-spec-cards"
  | "carousel-bestsellers"
  | "carousel-recently-viewed"
  | "tabs-collections"
  | "bento-mosaic-3"
  | "bento-mosaic-5"
  | "banner-split-cta"
  | "banner-coupon-card"
  | "deals-timer-grid"
  | "bundle-checkboxes"
  | "lookbook-hotspots"
  | "trust-4col-icons"
  | "newsletter-discount"
  | "pdp-gallery-thumbs"
  | "pdp-gallery-2x2"
  | "pdp-buybox-variants"
  | "pdp-buybox-subscription"
  | "pdp-specs-tabs"
  | "pdp-specs-table"
  | "pdp-reviews-rating-bars"
  | "cart-rows-editable"
  | "summary-promo-sticky"
  | "checkout-3step"
  | "compare-diff-toggle"
  | "tracking-timeline"
  | "locator-split-list";

export interface EcommerceFilterGroupOption {
  label: string;
  value: string;
  count?: number;
  checked?: boolean;
  swatchColor?: string;
}

export interface EcommerceFilterGroup {
  id: string;
  title: string;
  kind: "checkbox" | "swatch" | "range" | "rating";
  options: EcommerceFilterGroupOption[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export interface EcommerceProductPlan {
  id?: string;
  sku?: string;
  title: string;
  brand?: string;
  category: string;
  description: string;
  price: string;
  oldPrice?: string;
  discountBadge?: string;
  rating?: number;
  reviewCount?: number;
  inStock?: boolean;
  stockLabel?: string;
  badge?: string;
  variants?: string[];
  colors?: string[];
  specs?: Array<{ label: string; value: string }>;
  ctaLabel?: string;
  ctaHref?: string;
  imageIndex?: number;
}

export interface EcommerceReviewPlan {
  author: string;
  date?: string;
  rating: number;
  verified?: boolean;
  variantBought?: string;
  title: string;
  text: string;
}

export interface EcommerceAiPlan {
  summary: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  currency?: string;
  primaryButtonLabel: string;
  primaryButtonHref: string;
  secondaryButtonLabel: string;
  secondaryButtonHref: string;
  promoCode?: string;
  freeShippingThreshold?: string;
  countdownDays?: number;
  totalItemsCount?: number;
  breadcrumbs?: string[];
  sortOptions?: string[];
  filterGroups?: EcommerceFilterGroup[];
  products: EcommerceProductPlan[];
  reviews?: EcommerceReviewPlan[];
  trustItems?: Array<{ title: string; description: string; badge?: string }>;
  cartSubtotal?: string;
  cartDiscount?: string;
  cartShipping?: string;
  cartTotal?: string;
  trackingSteps?: Array<{
    title: string;
    date: string;
    status: "done" | "active" | "pending";
    description: string;
  }>;
  stores?: Array<{
    name: string;
    address: string;
    hours: string;
    pickupBadge?: string;
  }>;
}

export interface EcommerceSectionBuildParams {
  plan: EcommerceAiPlan;
  sectionType: EcommerceContentBlockType;
  layoutVariant: SectionLayoutVariant;
  displayMode: EcommerceDisplayMode | SectionDisplayMode;
  zoneRole?: string;
  sectionIndex?: number;
  rootCssVars?: string;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
}