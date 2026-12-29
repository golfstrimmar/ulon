import type { WorkspaceBlockType } from "../corporate/corporatePresets";

export type BlockSemantic =
  | "slider"
  | "gallery"
  | "form"
  | "table"
  | "accordion"
  | "cards"
  | "banner"
  | "timeline"
  | "feed"
  | "video"
  | "calculator"
  | "reviews"
  | "subscribe"
  | "section";

export interface SemanticInfo {
  semantic: BlockSemantic;
  label: string;
}

const TYPE_SEMANTIC: Record<string, SemanticInfo> = {
  // Chrome
  header: { semantic: "banner", label: "Header" },
  footer: { semantic: "banner", label: "Footer" },
  "ecom-header": { semantic: "banner", label: "Header" },
  "ecom-announcement-bar": { semantic: "banner", label: "Top Bar" },
  "top-bar": { semantic: "banner", label: "Top Bar" },

  // Hero / banners
  hero: { semantic: "banner", label: "Banner" },
  "corp-hero": { semantic: "banner", label: "Banner" },
  "docs-hero": { semantic: "banner", label: "Hub / Search" },
  "ecom-hero": { semantic: "slider", label: "Slider" },
  "ecom-promo-banner": { semantic: "banner", label: "Promo" },
  "ecom-flash-deals": { semantic: "banner", label: "Offer" },
  "ecom-bento-showcase": { semantic: "gallery", label: "Bento" },
  "ecom-lookbook-media": { semantic: "gallery", label: "Lookbook" },

  // Landing catalog
  logos: { semantic: "gallery", label: "Logos" },
  stats: { semantic: "table", label: "KPI" },
  ratings: { semantic: "reviews", label: "Ratings" },
  story: { semantic: "banner", label: "Mission" },
  team: { semantic: "cards", label: "Team" },
  features: { semantic: "cards", label: "Features" },
  services: { semantic: "cards", label: "Services" },
  integrations: { semantic: "cards", label: "Integrations" },
  steps: { semantic: "timeline", label: "Steps" },
  roadmap: { semantic: "timeline", label: "Roadmap" },
  tabs: { semantic: "accordion", label: "Tabs" },
  cases: { semantic: "gallery", label: "Cases" },
  video: { semantic: "video", label: "Video" },
  blog: { semantic: "feed", label: "Articles" },
  pricing: { semantic: "table", label: "Pricing" },
  calculator: { semantic: "calculator", label: "Calculator" },
  comparison: { semantic: "table", label: "Comparison" },
  "table-kpi-dashboard": { semantic: "table", label: "KPI Table" },
  "table-data-grid": { semantic: "table", label: "Data Grid" },
  "table-finance-ledger": { semantic: "table", label: "Ledger" },
  "table-pricing-matrix": { semantic: "table", label: "Matrix" },
  "table-schedule-sla": { semantic: "table", label: "SLA Table" },
  testimonials: { semantic: "reviews", label: "Reviews" },
  faq: { semantic: "accordion", label: "FAQ" },
  "lead-magnet": { semantic: "form", label: "Lead Form" },
  countdown: { semantic: "banner", label: "Timer" },
  cta: { semantic: "banner", label: "CTA" },
  contact: { semantic: "form", label: "Form" },

  // Corporate catalog
  "about-mission": { semantic: "banner", label: "About" },
  "practice-areas": { semantic: "cards", label: "Practices" },
  "client-impact": { semantic: "table", label: "Impact" },
  "portfolio-showcase": { semantic: "gallery", label: "Portfolio" },
  leadership: { semantic: "cards", label: "Leadership" },
  "awards-press": { semantic: "cards", label: "Awards" },
  "careers-culture": { semantic: "feed", label: "Careers" },
  "offices-contact": { semantic: "form", label: "Offices" },

  // Content / Docs catalog
  "featured-editorial": { semantic: "banner", label: "Editorial" },
  "article-reader": { semantic: "feed", label: "Article" },
  "author-dispatch": { semantic: "cards", label: "Authors" },
  "docs-sidebar-guide": { semantic: "accordion", label: "Docs" },
  "api-reference": { semantic: "table", label: "API Docs" },
  "changelog-releases": { semantic: "timeline", label: "Releases" },
  "knowledge-categories": { semantic: "cards", label: "Directory" },
  "course-curriculum": { semantic: "accordion", label: "Course" },
  "newsletter-archive": { semantic: "feed", label: "Archive" },

  // E-commerce catalog
  "ecom-catalog-toolbar": { semantic: "banner", label: "Toolbar" },
  "ecom-filter-sidebar": { semantic: "accordion", label: "Filters" },
  "ecom-category-sidebar": { semantic: "accordion", label: "Categories" },
  "ecom-top-filter-bar": { semantic: "banner", label: "Filter Bar" },
  "ecom-filter-drawer-bar": { semantic: "banner", label: "Drawer" },
  "ecom-product-grid": { semantic: "cards", label: "Products" },
  "ecom-product-list": { semantic: "feed", label: "List" },
  "ecom-category-grid": { semantic: "gallery", label: "Categories" },
  "ecom-product-carousel": { semantic: "slider", label: "Carousel" },
  "ecom-product-tabs": { semantic: "accordion", label: "Tabs" },
  "ecom-trust-badges": { semantic: "cards", label: "Badges" },
  "ecom-newsletter": { semantic: "subscribe", label: "Subscribe" },
  "ecom-product-gallery": { semantic: "gallery", label: "Gallery" },
  "ecom-product-buybox": { semantic: "form", label: "Buybox" },
  "ecom-product-specs-tabs": { semantic: "accordion", label: "Specs" },
  "ecom-product-specs-inline": { semantic: "table", label: "Specs Table" },
  "ecom-product-reviews": { semantic: "reviews", label: "Reviews" },
  "ecom-product-detail": { semantic: "cards", label: "Quick View" },
  "ecom-mini-cart-rail": { semantic: "feed", label: "Mini Cart" },
  "ecom-cart-items": { semantic: "feed", label: "Cart" },
  "ecom-order-summary": { semantic: "table", label: "Summary" },
  "ecom-checkout-form": { semantic: "form", label: "Checkout" },
  "ecom-bundle-offer": { semantic: "cards", label: "Bundles" },
  "ecom-compare-table": { semantic: "table", label: "Compare" },
  "ecom-order-tracking": { semantic: "timeline", label: "Tracking" },
  "ecom-store-locator": { semantic: "cards", label: "Stores" },
};

export function getSemanticInfo(type: WorkspaceBlockType): SemanticInfo {
  return TYPE_SEMANTIC[type] ?? { semantic: "section", label: "Section" };
}
