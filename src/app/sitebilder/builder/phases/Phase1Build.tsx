"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { listPresetFoldersAction } from "@/actions/presets.actions";
import {
  ELEMENT_FOLDERS,
  ROOT_TAGS,
  type ElementFolder,
} from "@/app/plaza/components/CanvasArea/lib/elementsManifest";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  ARCHETYPE_OPTIONS,
  BLOCK_DISPLAY_MODES,
  HERO_LAYOUT_OPTIONS,
  LANDING_BLOCK_CATALOG,
  SECTION_LAYOUT_OPTIONS,
  type ArchetypeId,
} from "../../aiSiteBuilderPresets";
import {
  CONTENT_BLOCK_CATALOG,
  CONTENT_DISPLAY_MODES,
} from "../../content/contentPresets";
import {
  CORPORATE_BLOCK_CATALOG,
  CORPORATE_DISPLAY_MODES,
  type CorporateBlueprintItem,
  type WorkspaceBlockType,
} from "../../corporate/corporatePresets";
import {
  ECOMMERCE_BLOCK_CATALOG,
  ECOMMERCE_DISPLAY_MODES,
} from "../../ecommerce/ecommercePresets";
import { SectionThumbnail } from "../SectionThumbnail";
import { getSemanticInfo } from "../blockSemantic";
import type { BuilderPanel } from "../panelModel";
import { useSkeletonLayoutStore } from "../useSkeletonLayoutStore";
import type { VariantPick } from "../useBuilderWizard";
import {
  ZONE_LAYOUT_VARIANTS,
  getZoneLayoutLabel,
  type ZoneLayoutVariantId,
} from "../zoneLayoutVariants";
import { zoneIsMulti } from "../zoneModel";
import {
  buildZoneTree,
  collectLeafIds,
  findZoneNode,
  getAreaDepth,
  getAreaFullLabel,
  getNodeBreadcrumb,
  resolveBlockSlot,
  type ZoneAreaNode,
} from "../zoneTree";

type MonolithGroupId =
  | "service-single"
  | "multi-grid"
  | "tables"
  | "forms"
  | "sliders"
  | "galleries"
  | "tabs-accordions"
  | "exotic";

const MONOLITH_GROUPS: Array<{ id: MonolithGroupId; title: string }> = [
  { id: "service-single", title: "Base" },
  { id: "multi-grid", title: "Grids & Cards" },
  { id: "tables", title: "Tables" },
  { id: "forms", title: "Forms" },
  { id: "sliders", title: "Sliders" },
  { id: "galleries", title: "Galleries" },
  { id: "tabs-accordions", title: "Tabs / Accordions" },
  { id: "exotic", title: "Tools & Checkout" },
];

const MONOLITH_GROUP_BY_TYPE: Record<string, MonolithGroupId> = {
  header: "service-single",
  "ecom-header": "service-single",
  "ecom-announcement-bar": "service-single",
  footer: "service-single",
  hero: "service-single",
  "corp-hero": "service-single",
  "docs-hero": "service-single",
  "about-mission": "service-single",
  "featured-editorial": "service-single",
  video: "service-single",
  countdown: "service-single",
  "ecom-flash-deals": "service-single",
  cta: "service-single",
  "ecom-promo-banner": "service-single",
  stats: "service-single",
  ratings: "service-single",
  "ecom-trust-badges": "service-single",
  "awards-press": "service-single",
  "client-impact": "service-single",

  features: "multi-grid",
  services: "multi-grid",
  "practice-areas": "multi-grid",
  integrations: "multi-grid",
  steps: "multi-grid",
  roadmap: "multi-grid",
  "changelog-releases": "multi-grid",
  team: "multi-grid",
  leadership: "multi-grid",
  "author-dispatch": "multi-grid",
  testimonials: "multi-grid",
  "ecom-product-reviews": "multi-grid",
  pricing: "multi-grid",
  comparison: "multi-grid",
  blog: "multi-grid",
  "careers-culture": "multi-grid",
  "knowledge-categories": "multi-grid",
  "article-reader": "multi-grid",
  "ecom-product-grid": "multi-grid",
  "ecom-product-list": "multi-grid",
  "ecom-category-grid": "multi-grid",

  "ecom-compare-table": "tables",
  "ecom-product-specs-inline": "tables",
  "table-kpi-dashboard": "tables",
  "table-data-grid": "tables",
  "table-finance-ledger": "tables",
  "table-pricing-matrix": "tables",
  "table-schedule-sla": "tables",

  contact: "forms",
  "offices-contact": "forms",
  "lead-magnet": "forms",
  "ecom-newsletter": "forms",
  "newsletter-archive": "forms",
  "ecom-checkout-form": "forms",

  "ecom-product-carousel": "sliders",
  "ecom-hero": "sliders",

  cases: "galleries",
  "portfolio-showcase": "galleries",
  "ecom-bento-showcase": "galleries",
  "ecom-lookbook-media": "galleries",
  "ecom-product-gallery": "galleries",
  logos: "galleries",

  tabs: "tabs-accordions",
  "ecom-product-tabs": "tabs-accordions",
  "ecom-product-specs-tabs": "tabs-accordions",
  faq: "tabs-accordions",
  "course-curriculum": "tabs-accordions",
  "docs-sidebar-guide": "tabs-accordions",
  "api-reference": "tabs-accordions",
  story: "tabs-accordions",
  "ecom-filter-sidebar": "tabs-accordions",
  "ecom-category-sidebar": "tabs-accordions",

  calculator: "exotic",
  "ecom-catalog-toolbar": "exotic",
  "ecom-top-filter-bar": "exotic",
  "ecom-filter-drawer-bar": "exotic",
  "ecom-product-detail": "exotic",
  "ecom-product-buybox": "exotic",
  "ecom-bundle-offer": "exotic",
  "ecom-mini-cart-rail": "exotic",
  "ecom-cart-items": "exotic",
  "ecom-order-summary": "exotic",
  "ecom-order-tracking": "exotic",
  "ecom-store-locator": "exotic",
};

const CONSTRUCT_ENTITY_LABEL: Record<string, string> = {
  header: "Header Nav",
  "ecom-header": "Store Header",
  "ecom-announcement-bar": "Top Bar",
  footer: "Footer",
  hero: "Hero Banner",
  "corp-hero": "Split Hero",
  "docs-hero": "Search Hero",
  "about-mission": "Text + Values",
  countdown: "Countdown Timer",
  "ecom-flash-deals": "Deals + Timer",
  cta: "CTA Banner",
  "ecom-promo-banner": "Promo Banner",
  "lead-magnet": "Lead Form",
  contact: "Contact Form",
  "offices-contact": "Offices + Form",
  "ecom-newsletter": "Subscribe Form",
  stats: "KPI Strip",
  ratings: "Rating Badges",
  "ecom-trust-badges": "Trust Badges",
  "awards-press": "Awards Grid",
  "client-impact": "Impact Metrics",

  features: "Cards Grid",
  "practice-areas": "Cards Grid",
  integrations: "Logos + Cards",
  steps: "Steps Grid",
  roadmap: "Timeline Grid",
  team: "Team Grid",
  leadership: "Executive Grid",
  "author-dispatch": "Authors Grid",
  "ecom-product-reviews": "Reviews + Bars",
  pricing: "Pricing Cards",
  comparison: "2-Col Compare",
  blog: "Articles Grid",
  "careers-culture": "Jobs + Cards",
  "knowledge-categories": "Directory Grid",
  "newsletter-archive": "Subscription Form",
  "article-reader": "Article + TOC",
  "ecom-product-grid": "Product Grid",
  "ecom-product-list": "B2B Row List",
  "ecom-category-grid": "Category Grid",

  "ecom-compare-table": "Compare Table",
  "ecom-product-specs-inline": "Specs Table",
  "table-kpi-dashboard": "Grouped Table",
  "table-data-grid": "Action Table",
  "table-finance-ledger": "Sub-rows Table",
  "table-pricing-matrix": "Sticky Matrix",
  "table-schedule-sla": "Rowspan Table",

  "ecom-product-carousel": "Swiper Carousel",
  "ecom-hero": "Banner Slider",
  testimonials: "Reviews Grid",
  services: "Services Grid",
  video: "Video Showcase",
  "featured-editorial": "Editorial Spread",
  "changelog-releases": "Release Timeline",

  cases: "Filter Gallery",
  "portfolio-showcase": "Case Gallery",
  "ecom-bento-showcase": "Bento Gallery",
  "ecom-lookbook-media": "Hotspot Gallery",
  "ecom-product-gallery": "Double Slider",
  logos: "Logo Wall",

  tabs: "Interactive Tabs",
  "ecom-product-tabs": "Collection Tabs",
  "ecom-product-specs-tabs": "Specs Tabs",
  faq: "Accordion / Tabs",
  "course-curriculum": "Accordion Syllabus",
  "docs-sidebar-guide": "Sidebar Tabs",
  "api-reference": "Code Tabs",
  story: "Expandable Text",
  "ecom-filter-sidebar": "Filter Accordion",
  "ecom-category-sidebar": "Tree Accordion",

  calculator: "ROI Calculator",
  "ecom-catalog-toolbar": "Sort Toolbar",
  "ecom-top-filter-bar": "Filter Dropdowns",
  "ecom-filter-drawer-bar": "Drawer Trigger",
  "ecom-product-detail": "Quick-View Card",
  "ecom-product-buybox": "Product Buybox",
  "ecom-bundle-offer": "Bundle Builder",
  "ecom-mini-cart-rail": "Mini-Cart Rail",
  "ecom-cart-items": "Cart List",
  "ecom-order-summary": "Order Summary",
  "ecom-checkout-form": "Checkout Form",
  "ecom-order-tracking": "Order Timeline",
  "ecom-store-locator": "Store Locator",
};

const TOPIC_MONOLITH_AFFINITY: Partial<Record<ArchetypeId, Set<string>>> = {
  landing: new Set([
    "header",
    "hero",
    "cta",
    "lead-magnet",
    "countdown",
    "contact",
    "stats",
    "ratings",
    "logos",
    "features",
    "services",
    "steps",
    "roadmap",
    "testimonials",
    "pricing",
    "comparison",
    "tabs",
    "faq",
    "cases",
    "video",
    "calculator",
    "story",
    "about-mission",
    "awards-press",
    "docs-hero",
    "docs-sidebar-guide",
    "footer",
  ]),
  corporate: new Set([
    "header",
    "corp-hero",
    "about-mission",
    "offices-contact",
    "awards-press",
    "client-impact",
    "logos",
    "practice-areas",
    "leadership",
    "careers-culture",
    "services",
    "team",
    "portfolio-showcase",
    "cases",
    "table-kpi-dashboard",
    "table-finance-ledger",
    "table-schedule-sla",
    "faq",
    "footer",
  ]),
  content: new Set([
    "header",
    "docs-hero",
    "featured-editorial",
    "story",
    "author-dispatch",
    "blog",
    "knowledge-categories",
    "changelog-releases",
    "newsletter-archive",
    "api-reference",
    "docs-sidebar-guide",
    "article-reader",
    "course-curriculum",
    "tabs",
    "faq",
    "table-data-grid",
    "table-pricing-matrix",
    "footer",
  ]),
  ecommerce: new Set([
    "ecom-announcement-bar",
    "ecom-header",
    "ecom-hero",
    "ecom-promo-banner",
    "ecom-flash-deals",
    "ecom-trust-badges",
    "ecom-newsletter",
    "ecom-product-grid",
    "ecom-product-list",
    "ecom-category-grid",
    "ecom-product-reviews",
    "ecom-compare-table",
    "ecom-product-specs-inline",
    "ecom-product-carousel",
    "ecom-product-tabs",
    "ecom-product-specs-tabs",
    "ecom-catalog-toolbar",
    "ecom-filter-sidebar",
    "ecom-category-sidebar",
    "ecom-top-filter-bar",
    "ecom-filter-drawer-bar",
    "ecom-product-detail",
    "ecom-bento-showcase",
    "ecom-lookbook-media",
    "ecom-product-gallery",
    "ecom-product-buybox",
    "ecom-bundle-offer",
    "ecom-mini-cart-rail",
    "ecom-cart-items",
    "ecom-order-summary",
    "ecom-checkout-form",
    "ecom-order-tracking",
    "ecom-store-locator",
    "footer",
  ]),
};

type CatalogVariant = {
  id: string;
  label: string;
  desc: string;
  hideLayoutPicker?: boolean;
};

type CatalogShape = {
  type: WorkspaceBlockType;
  label: string;
  shortDesc?: string;
  sourceBadge: string;
  displayModes: CatalogVariant[];
  defaultDisplayMode?: string;
  layoutOptions: CatalogVariant[];
  defaultLayout?: string;
};

function pickDisplayModes(type: string): CatalogVariant[] {
  const fromLanding = BLOCK_DISPLAY_MODES[type as keyof typeof BLOCK_DISPLAY_MODES];
  if (fromLanding && fromLanding.length > 0) return fromLanding;
  const fromCorp = CORPORATE_DISPLAY_MODES[type as keyof typeof CORPORATE_DISPLAY_MODES];
  if (fromCorp && fromCorp.length > 0) return fromCorp;
  const fromContent = CONTENT_DISPLAY_MODES[type as keyof typeof CONTENT_DISPLAY_MODES];
  if (fromContent && fromContent.length > 0) return fromContent;
  const fromEcom = ECOMMERCE_DISPLAY_MODES[type as keyof typeof ECOMMERCE_DISPLAY_MODES];
  if (fromEcom && fromEcom.length > 0) return fromEcom;
  return [];
}

function pickLayoutOptions(
  type: string,
  displayModes: CatalogVariant[],
): CatalogVariant[] {
  if (displayModes.some((m) => m.hideLayoutPicker)) return [];
  const base = type === "hero" ? HERO_LAYOUT_OPTIONS : SECTION_LAYOUT_OPTIONS;
  return base.map((o) => ({
    id: o.id,
    label: o.name ?? o.id,
    desc: o.desc ?? "",
  }));
}

function pickDefaultDisplayMode(type: string): string | undefined {
  const fromLanding = BLOCK_DISPLAY_MODES[type as keyof typeof BLOCK_DISPLAY_MODES];
  if (fromLanding && fromLanding.length > 0) return fromLanding[0].id;
  const fromCorp = CORPORATE_DISPLAY_MODES[type as keyof typeof CORPORATE_DISPLAY_MODES];
  if (fromCorp && fromCorp.length > 0) return fromCorp[0].id;
  const fromContent = CONTENT_DISPLAY_MODES[type as keyof typeof CONTENT_DISPLAY_MODES];
  if (fromContent && fromContent.length > 0) return fromContent[0].id;
  const fromEcom = ECOMMERCE_DISPLAY_MODES[type as keyof typeof ECOMMERCE_DISPLAY_MODES];
  if (fromEcom && fromEcom.length > 0) return fromEcom[0].id;
  const cat =
    LANDING_BLOCK_CATALOG.find((b) => b.type === type) ??
    CORPORATE_BLOCK_CATALOG.find((b) => b.type === type) ??
    CONTENT_BLOCK_CATALOG.find((b) => b.type === type) ??
    ECOMMERCE_BLOCK_CATALOG.find((b) => b.type === type);
  return (cat as { defaultDisplayMode?: string } | undefined)?.defaultDisplayMode;
}

const ALL_MONOLITH_BLOCKS: CatalogShape[] = (() => {
  const seen = new Set<string>();
  const result: CatalogShape[] = [];
  const sources: Array<{
    badge: string;
    items: Array<{ type: string; label: string; shortDesc?: string }>;
  }> = [
    { badge: "Landing", items: LANDING_BLOCK_CATALOG },
    { badge: "Corporate", items: CORPORATE_BLOCK_CATALOG },
    { badge: "Content", items: CONTENT_BLOCK_CATALOG },
    { badge: "E-com", items: ECOMMERCE_BLOCK_CATALOG },
  ];
  for (const src of sources) {
    for (const item of src.items) {
      if (seen.has(item.type)) continue;
      seen.add(item.type);
      const displayModes = pickDisplayModes(item.type);
      const layoutOptions = pickLayoutOptions(item.type, displayModes);
      result.push({
        type: item.type as WorkspaceBlockType,
        label: item.label,
        shortDesc: item.shortDesc,
        sourceBadge: src.badge,
        displayModes,
        defaultDisplayMode: pickDefaultDisplayMode(item.type),
        layoutOptions,
        defaultLayout:
          (item as { defaultLayout?: string }).defaultLayout ?? "auto",
      });
    }
  }
  return result;
})();

function getBlockLabel(block: CorporateBlueprintItem): string {
  if (block.type === "library-node") {
    return block.libraryNodeName ?? "Node";
  }
  return (
    ECOMMERCE_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    CORPORATE_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    CONTENT_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    LANDING_BLOCK_CATALOG.find((b) => b.type === block.type)?.label ??
    block.type
  );
}

interface SelectedVariant {
  displayMode?: string;
  layoutVariant?: string;
  headerArrangement?: string;
  headerLayoutMode?: string;
  footerLayoutMode?: string;
  heroAsSlider?: boolean;
}

interface Phase1BuildProps {
  panels: BuilderPanel[];
  topicId: ArchetypeId;
  topicSelected: boolean;
  blueprint: CorporateBlueprintItem[];
  selectedAreaId: string | null;
  deletedAreas: Set<string>;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  theme: ThemeMapping;
  density: VisualDensity;
  /** Выбранные варианты по типу блока в целевой area (для подсветки активного чипа). */
  selectedVariants: Map<string, SelectedVariant>;
  onSelectArea: (areaId: string | null) => void;
  onToggleAreaDeleted: (areaId: string) => void;
  onRestoreAllAreas: () => void;
  onSetAreaLayout: (areaId: string, variantId: ZoneLayoutVariantId) => void;
  onAddPanel: () => void;
  onDuplicatePanel: (panelId: string) => void;
  onMovePanel: (panelId: string, direction: "up" | "down") => void;
  onReset: () => void;
  onPickTopic: (id: ArchetypeId) => void;
  onResetTopic: () => void;
  onAddBlock: (type: WorkspaceBlockType, explicitAreaId?: string) => void;
  onAddLibraryNode: (
    node: {
      name: string;
      path: string;
      category: string;
    },
    explicitAreaId?: string,
  ) => void;
  onRemoveBlock: (uid: string) => void;
  onMoveBlockToArea: (
    uid: string,
    targetAreaId: string,
    beforeUid?: string,
  ) => void;
  onMoveBlockInArea: (uid: string, direction: "up" | "down") => void;
  /** Клик по превью карточки: отправляет блок с выбранным вариантом в area. */
  onPickVariant: (
    type: WorkspaceBlockType,
    variant: VariantPick,
    explicitAreaId?: string,
  ) => void;
}

export function Phase1Build({
  panels,
  topicId,
  topicSelected,
  blueprint,
  selectedAreaId,
  deletedAreas,
  zoneLayouts,
  theme,
  density,
  selectedVariants,
  onSelectArea,
  onToggleAreaDeleted,
  onRestoreAllAreas,
  onSetAreaLayout,
  onAddPanel,
  onDuplicatePanel,
  onMovePanel,
  onReset,
  onPickTopic,
  onResetTopic,
  onAddBlock,
  onAddLibraryNode,
  onRemoveBlock,
  onMoveBlockToArea,
  onMoveBlockInArea,
  onPickVariant,
}: Phase1BuildProps) {
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);
  const [layoutOpen, setLayoutOpen] = useState(true);
  const [preferredFillLeaf, setPreferredFillLeaf] = useState<string | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [diskFolders, setDiskFolders] = useState<ElementFolder[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set(),
  );
  const [activeMonolithTab, setActiveMonolithTab] =
    useState<MonolithGroupId | null>(null);

  const [draggedBlockUid, setDraggedBlockUid] = useState<string | null>(null);
  const [dragOverAreaId, setDragOverAreaId] = useState<string | null>(null);
  const [dragOverBlockUid, setDragOverBlockUid] = useState<string | null>(null);

  const areaWidths = useSkeletonLayoutStore((s) => s.areaWidths);
  const areaHeights = useSkeletonLayoutStore((s) => s.areaHeights);
  const resizePair = useSkeletonLayoutStore((s) => s.resizePair);
  const setAreaHeight = useSkeletonLayoutStore((s) => s.setAreaHeight);

  useEffect(() => {
    let active = true;
    const loadDiskPresets = async () => {
      try {
        const res = await listPresetFoldersAction();
        if (active && res.success && Array.isArray(res.folders)) {
          setDiskFolders(
            res.folders.map((folder) => ({
              name: folder.name,
              items: folder.files.map((file) => ({
                name: file.replace(/\.json$/i, ""),
                path: `/json/${folder.name}/${file}`,
              })),
            })),
          );
        }
      } catch {
        // ignore
      }
    };
    void loadDiskPresets();
    return () => {
      active = false;
    };
  }, []);

  const clearDragState = () => {
    setDraggedBlockUid(null);
    setDragOverAreaId(null);
    setDragOverBlockUid(null);
  };

  const panelTrees = useMemo(() => {
    return panels
      .map((panel) => {
        const tree = buildZoneTree(
          panel.id,
          panel.role,
          panel.label,
          zoneLayouts,
          deletedAreas,
        );
        if (!tree) return null;
        return { panel, tree };
      })
      .filter(
        (item): item is { panel: BuilderPanel; tree: ZoneAreaNode } =>
          item !== null,
      );
  }, [panels, zoneLayouts, deletedAreas]);

  const { selectedNode, breadcrumb } = useMemo(() => {
    if (!selectedAreaId) {
      return { selectedNode: null, breadcrumb: [] };
    }
    const rootId = selectedAreaId.split("/")[0];
    const rootEntry = panelTrees.find((entry) => entry.panel.id === rootId);
    const rootTree = rootEntry?.tree ?? null;
    const node = findZoneNode(rootTree, selectedAreaId);
    const crumb = getNodeBreadcrumb(rootTree, selectedAreaId);
    return { selectedNode: node, breadcrumb: crumb };
  }, [selectedAreaId, panelTrees]);

  const leafIdsInSelected = useMemo(
    () => (selectedNode ? collectLeafIds(selectedNode) : []),
    [selectedNode],
  );

  const effectiveFillAreaId = useMemo(() => {
    if (!selectedNode) return null;
    if (selectedNode.children.length === 0) return selectedNode.id;
    if (preferredFillLeaf && leafIdsInSelected.includes(preferredFillLeaf)) {
      return preferredFillLeaf;
    }
    return leafIdsInSelected[0] ?? null;
  }, [selectedNode, preferredFillLeaf, leafIdsInSelected]);

  const activeLayout: ZoneLayoutVariantId = selectedNode
    ? (zoneLayouts.get(selectedNode.id) ?? "auto")
    : "auto";
  const isMaxDepth = selectedNode ? getAreaDepth(selectedNode.id) >= 2 : false;

  const libraryGroups = useMemo<ElementFolder[]>(() => {
    const map = new Map<string, Map<string, string>>();

    const rootMap = new Map<string, string>();
    for (const item of ROOT_TAGS) {
      rootMap.set(item.path, item.name);
    }
    map.set("Root Nodes", rootMap);

    for (const folder of ELEMENT_FOLDERS) {
      const itemsMap = map.get(folder.name) ?? new Map<string, string>();
      for (const item of folder.items) {
        itemsMap.set(item.path, item.name);
      }
      map.set(folder.name, itemsMap);
    }

    for (const folder of diskFolders) {
      const itemsMap = map.get(folder.name) ?? new Map<string, string>();
      for (const item of folder.items) {
        if (!itemsMap.has(item.path)) {
          itemsMap.set(item.path, item.name);
        }
      }
      map.set(folder.name, itemsMap);
    }

    return Array.from(map.entries()).map(([name, itemsMap]) => ({
      name,
      items: Array.from(itemsMap.entries()).map(([path, itemName]) => ({
        name: itemName,
        path,
      })),
    }));
  }, [diskFolders]);

  const blocksBySlot = useMemo(() => {
    const map = new Map<string, CorporateBlueprintItem[]>();
    for (const item of blueprint) {
      const slot = resolveBlockSlot(item, zoneLayouts, deletedAreas, panels);
      if (!slot) continue;
      const arr = map.get(slot);
      if (arr) arr.push(item);
      else map.set(slot, [item]);
    }
    return map;
  }, [blueprint, zoneLayouts, deletedAreas, panels]);

  const inAreaTypes = useMemo(() => {
    const map = new Map<string, number>();
    if (!effectiveFillAreaId) return map;
    for (const b of blocksBySlot.get(effectiveFillAreaId) ?? []) {
      const key =
        b.type === "library-node" && b.libraryNodePath
          ? `node:${b.libraryNodePath}`
          : b.type;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [blocksBySlot, effectiveFillAreaId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredLibraryGroups = useMemo(() => {
    if (!normalizedQuery) return libraryGroups;
    return libraryGroups
      .map((g) => ({
        name: g.name,
        items: g.items.filter(
          (item) =>
            item.name.toLowerCase().includes(normalizedQuery) ||
            g.name.toLowerCase().includes(normalizedQuery),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [libraryGroups, normalizedQuery]);

  const activeAffinity = useMemo(
    () => (topicSelected ? (TOPIC_MONOLITH_AFFINITY[topicId] ?? null) : null),
    [topicSelected, topicId],
  );

  const availableTopics = useMemo(
    () => ARCHETYPE_OPTIONS.filter((t) => t.available),
    [],
  );

  const filteredMonoliths = useMemo(() => {
    const base = !normalizedQuery
      ? ALL_MONOLITH_BLOCKS
      : ALL_MONOLITH_BLOCKS.filter(
          (b) =>
            b.label.toLowerCase().includes(normalizedQuery) ||
            b.type.toLowerCase().includes(normalizedQuery) ||
            (b.shortDesc?.toLowerCase().includes(normalizedQuery) ?? false),
        );
    if (!activeAffinity) return base;
    const matched: CatalogShape[] = [];
    const rest: CatalogShape[] = [];
    for (const item of base) {
      if (activeAffinity.has(item.type)) matched.push(item);
      else rest.push(item);
    }
    return [...matched, ...rest];
  }, [normalizedQuery, activeAffinity]);

  const groupedMonoliths = useMemo(() => {
    const byGroup = new Map<MonolithGroupId, CatalogShape[]>();
    for (const g of MONOLITH_GROUPS) {
      byGroup.set(g.id, []);
    }
    for (const b of filteredMonoliths) {
      const groupId = MONOLITH_GROUP_BY_TYPE[b.type] ?? "exotic";
      byGroup.get(groupId)?.push(b);
    }
    return MONOLITH_GROUPS.map((g) => {
      const items = byGroup.get(g.id) ?? [];
      const highlightedCount = activeAffinity
        ? items.filter((it) => activeAffinity.has(it.type)).length
        : 0;
      return {
        ...g,
        items,
        highlightedCount,
      };
    }).filter((g) => g.items.length > 0);
  }, [filteredMonoliths, activeAffinity]);

  const totalLibraryNodesCount = useMemo(
    () => libraryGroups.reduce((acc, g) => acc + g.items.length, 0),
    [libraryGroups],
  );

  const fillAreaTitle = effectiveFillAreaId
    ? getAreaFullLabel(effectiveFillAreaId, zoneLayouts, panels)
    : null;

  const toggleGroup = (name: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Global Skeleton Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Setup & Fill Areas
          </h2>
          <p className="text-[12px] text-slate-400">
            Configure panels, split areas into columns, drag borders to resize,
            and fill each area with sections or library nodes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddPanel}
            className="cursor-pointer rounded-lg border border-indigo-400/50 bg-indigo-500/15 px-3 py-1.5 text-[11px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
          >
            + Add Panel
          </button>

          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-1.5 text-[11px] font-medium text-rose-200 transition-colors hover:border-rose-400/60 hover:bg-rose-500/20"
            title="Reset all settings, blocks, and panels across all phases"
          >
            Reset All
          </button>

          {deletedAreas.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/20 bg-white/[0.03] px-3 py-1.5">
              <span className="text-[11px] text-slate-400">
                Deleted areas: {deletedAreas.size}
              </span>
              <button
                type="button"
                onClick={onRestoreAllAreas}
                className="cursor-pointer rounded border border-indigo-400/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-200 hover:bg-indigo-500/25"
              >
                Restore All
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Site Topic */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-white/20 bg-white/[0.02] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-white">
              Site Topic
            </span>
            <span className="text-[10px] text-slate-400">
              {topicSelected
                ? "Relevant sections are pinned to the top and highlighted in each tab"
                : "Select a topic to highlight matching sections"}
            </span>
          </div>
          {topicSelected && (
            <button
              type="button"
              onClick={onResetTopic}
              className="cursor-pointer rounded border border-white/20 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-slate-300 transition-colors hover:border-white/35 hover:text-white"
            >
              Reset topic
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {availableTopics.map((topic) => {
            const isActive = topicSelected && topicId === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() =>
                  isActive ? onResetTopic() : onPickTopic(topic.id)
                }
                className={[
                  "flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 text-left transition-all",
                  isActive
                    ? "border-indigo-400 bg-indigo-500/15 ring-1 ring-indigo-400/40"
                    : "border-white/20 bg-white/[0.02] hover:border-white/35 hover:bg-white/[0.05]",
                ].join(" ")}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/20 bg-white/[0.04] text-sm">
                  {topic.icon}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[11px] font-semibold text-white">
                    {topic.label}
                  </span>
                  <span className="line-clamp-1 text-[10px] text-slate-400">
                    {topic.desc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Unified Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Interactive Skeleton + Block Canvas */}
        <div className="lg:col-span-5">
          <div
            onMouseLeave={() => setHoveredAreaId(null)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDragOverAreaId(null);
                setDragOverBlockUid(null);
              }
            }}
            className="flex min-h-[580px] flex-col gap-2 rounded-xl border border-white/20 bg-[#090d16] p-3"
          >
            {panelTrees.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-xs text-slate-400">
                <span>All panels deleted</span>
                <button
                  type="button"
                  onClick={onAddPanel}
                  className="cursor-pointer rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-3 py-1.5 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25"
                >
                  + Add Panel
                </button>
              </div>
            ) : (
              panelTrees.map(({ panel, tree }, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === panelTrees.length - 1;
                const customHeight = areaHeights[panel.id];
                const defaultFlex = panel.role === "main" ? 1 : 0;

                return (
                  <PanelWrapper
                    key={panel.id}
                    panel={panel}
                    customHeight={customHeight}
                    defaultFlex={defaultFlex}
                    onResizeHeight={(h) => setAreaHeight(panel.id, h)}
                  >
                    <UnifiedAreaNodeBox
                      node={tree}
                      areaWidths={areaWidths}
                      blocksBySlot={blocksBySlot}
                      selectedId={selectedNode?.id ?? null}
                      hoveredId={hoveredAreaId}
                      draggedBlockUid={draggedBlockUid}
                      dragOverAreaId={dragOverAreaId}
                      dragOverBlockUid={dragOverBlockUid}
                      canMoveUp={!isFirst}
                      canMoveDown={!isLast}
                      onHover={setHoveredAreaId}
                      onSelect={(id) => {
                        setPreferredFillLeaf(null);
                        onSelectArea(selectedAreaId === id ? null : id);
                      }}
                      onDeleteArea={onToggleAreaDeleted}
                      onDuplicatePanel={() => onDuplicatePanel(panel.id)}
                      onMovePanelUp={() => onMovePanel(panel.id, "up")}
                      onMovePanelDown={() => onMovePanel(panel.id, "down")}
                      onResizePair={resizePair}
                      onDragStartBlock={setDraggedBlockUid}
                      onDragEndBlock={clearDragState}
                      onDragOverArea={setDragOverAreaId}
                      onDragOverBlock={setDragOverBlockUid}
                      onDropBlock={(targetAreaId, beforeUid) => {
                        if (draggedBlockUid) {
                          onMoveBlockToArea(
                            draggedBlockUid,
                            targetAreaId,
                            beforeUid,
                          );
                        }
                        clearDragState();
                      }}
                      onMoveBlockInArea={onMoveBlockInArea}
                      onRemoveBlock={onRemoveBlock}
                    />
                  </PanelWrapper>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Area Layout Setup + Catalog */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* Card 1: Selected Area Layout Controls */}
          {selectedNode ? (
            <div className="flex flex-col gap-3 rounded-xl border border-white/20 bg-white/[0.02] p-3.5">
              {breadcrumb.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 border-b border-white/15 pb-2 text-[10px]">
                  {breadcrumb.map((crumb, idx) => {
                    const isLast = idx === breadcrumb.length - 1;
                    return (
                      <React.Fragment key={crumb.id}>
                        {idx > 0 && <span className="text-slate-500">›</span>}
                        <button
                          type="button"
                          onClick={() => {
                            setPreferredFillLeaf(null);
                            onSelectArea(crumb.id);
                          }}
                          className={[
                            "cursor-pointer rounded px-1.5 py-0.5 transition-colors",
                            isLast
                              ? "bg-indigo-500/20 font-semibold text-indigo-200"
                              : "text-slate-400 hover:bg-white/5 hover:text-white",
                          ].join(" ")}
                        >
                          {crumb.label}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold text-white">
                    {selectedNode.label}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Layout: {getZoneLayoutLabel(activeLayout)}
                    {selectedNode.children.length > 0 &&
                      ` · Nested areas: ${selectedNode.children.length}`}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {selectedNode.depth > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const parts = selectedNode.id.split("/");
                        setPreferredFillLeaf(null);
                        onSelectArea(parts.slice(0, -1).join("/"));
                      }}
                      className="cursor-pointer rounded-md border border-white/20 bg-white/5 px-2 py-1 text-[10px] text-slate-300 hover:border-white/35 hover:text-white"
                    >
                      ↑ Parent zone
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setLayoutOpen((v) => !v)}
                    className="cursor-pointer rounded-md border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-1 text-[10px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
                  >
                    {layoutOpen ? "Hide layout ▲" : "Split / Layout ▼"}
                  </button>
                </div>
              </div>

              {selectedNode.children.length > 0 &&
                leafIdsInSelected.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
                    <span className="text-[10px] text-slate-400">
                      Fill target:
                    </span>
                    {leafIdsInSelected.map((leafId) => {
                      const isTarget = effectiveFillAreaId === leafId;
                      return (
                        <button
                          key={leafId}
                          type="button"
                          onClick={() => setPreferredFillLeaf(leafId)}
                          className={[
                            "cursor-pointer rounded border px-2 py-0.5 text-[10px] font-medium transition-colors",
                            isTarget
                              ? "border-cyan-400 bg-cyan-500/20 text-cyan-100"
                              : "border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30 hover:text-white",
                          ].join(" ")}
                        >
                          {getAreaFullLabel(leafId, zoneLayouts, panels)}
                        </button>
                      );
                    })}
                  </div>
                )}

              {layoutOpen &&
                (isMaxDepth ? (
                  <div className="rounded-lg border border-white/20 bg-white/[0.03] p-2.5 text-[11px] text-slate-400">
                    Maximum nesting depth reached (2 levels). Select a parent
                    area above to change splitting.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 xl:grid-cols-6">
                    {ZONE_LAYOUT_VARIANTS.map((v) => {
                      const isActive = v.id === activeLayout;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          title={v.shortDesc}
                          onClick={() => {
                            setPreferredFillLeaf(null);
                            onSetAreaLayout(selectedNode.id, v.id);
                          }}
                          className={[
                            "flex cursor-pointer flex-col gap-1 rounded-lg border p-1.5 text-left transition-all",
                            isActive
                              ? "border-indigo-400 bg-indigo-500/15 ring-1 ring-indigo-400/40"
                              : "border-white/20 bg-white/[0.02] hover:border-white/35 hover:bg-white/[0.05]",
                          ].join(" ")}
                        >
                          <div className="flex h-8 items-center justify-center rounded bg-white/[0.03] p-1">
                            <ZoneLayoutDiagram
                              variantId={v.id}
                              active={isActive}
                            />
                          </div>
                          <span className="truncate text-[10px] font-semibold text-white">
                            {v.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/20 bg-white/[0.02] p-3.5 text-center text-[11px] text-slate-300">
              Click any panel or area on the left to split its layout, resize
              borders, or add sections and library nodes.
            </div>
          )}

          {/* Card 2: Monoliths & Library Nodes */}
          <div className="flex flex-1 flex-col gap-3 rounded-xl border border-white/20 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 pb-3">
              <div>
                <div className="text-[13px] font-semibold text-white">
                  {fillAreaTitle
                    ? `Add to: ${fillAreaTitle}`
                    : "Select an area on the left"}
                </div>
                <div className="text-[10px] text-slate-400">
                  {effectiveFillAreaId
                    ? "Click any node or section to add it to the target area"
                    : "Click any area on the left to start adding blocks"}
                </div>
              </div>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search nodes and sections..."
                className="w-full rounded-lg border border-white/20 bg-[#090d16] px-3 py-1.5 text-[12px] text-white placeholder:text-slate-500 focus:border-indigo-400/70 focus:outline-none sm:w-64"
              />
            </div>

            <div className="flex flex-1 flex-col gap-4">
              {/* Section 1: Section Monoliths */}
              <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-white/20 bg-[#090d16]/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-indigo-200">
                      Section Monoliths
                    </span>
                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] text-indigo-200">
                      {ALL_MONOLITH_BLOCKS.length}
                    </span>
                  </div>

                  {activeMonolithTab && !normalizedQuery && (
                    <button
                      type="button"
                      onClick={() => setActiveMonolithTab(null)}
                      className="cursor-pointer rounded border border-white/20 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300 transition-colors hover:border-white/35 hover:text-white"
                    >
                      Collapse ×
                    </button>
                  )}
                </div>

                {!normalizedQuery && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {groupedMonoliths.map((group) => {
                      const isActive = activeMonolithTab === group.id;
                      return (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() =>
                            setActiveMonolithTab((prev) =>
                              prev === group.id ? null : group.id,
                            )
                          }
                          className={[
                            "flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                            isActive
                              ? "border-indigo-400 bg-indigo-500/20 text-white"
                              : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.06] hover:text-white",
                          ].join(" ")}
                        >
                          <span>{group.title}</span>
                          <span
                            className={[
                              "rounded px-1 py-0.2 font-mono text-[9px]",
                              isActive
                                ? "bg-indigo-400/30 text-indigo-100"
                                : "bg-white/10 text-slate-400",
                            ].join(" ")}
                          >
                            {group.items.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {normalizedQuery ? (
                  filteredMonoliths.length === 0 ? (
                    <div className="py-6 text-center text-[11px] text-slate-500">
                      No matching sections found
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {filteredMonoliths.map((b) => (
                        <MonolithCard
                          key={b.type}
                          item={b}
                          count={inAreaTypes.get(b.type) ?? 0}
                          disabled={!effectiveFillAreaId}
                          highlighted={Boolean(activeAffinity?.has(b.type))}
                          theme={theme}
                          density={density}
                          selected={selectedVariants.get(b.type) ?? null}
                          onSelect={(variant) =>
                            onPickVariant(
                              b.type,
                              variant,
                              effectiveFillAreaId ?? undefined,
                            )
                          }
                        />
                      ))}
                    </div>
                  )
                ) : activeMonolithTab ? (
                  (() => {
                    const activeGroup = groupedMonoliths.find(
                      (g) => g.id === activeMonolithTab,
                    );
                    if (!activeGroup) return null;
                    return (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {activeGroup.items.map((b) => (
                          <MonolithCard
                            key={b.type}
                            item={b}
                            count={inAreaTypes.get(b.type) ?? 0}
                            disabled={!effectiveFillAreaId}
                            highlighted={Boolean(activeAffinity?.has(b.type))}
                            theme={theme}
                            density={density}
                            selected={selectedVariants.get(b.type) ?? null}
                            onSelect={(variant) =>
                              onPickVariant(
                                b.type,
                                variant,
                                effectiveFillAreaId ?? undefined,
                              )
                            }
                          />
                        ))}
                      </div>
                    );
                  })()
                ) : (
                  <div className="py-3 text-center text-[11px] text-slate-400">
                    Select a category above to browse monoliths
                  </div>
                )}
              </div>

              {/* Section 2: Library Nodes */}
              <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-white/20 bg-[#090d16]/60 p-3">
                <div className="flex items-center justify-between border-b border-white/20 pb-2">
                  <span className="text-[12px] font-semibold text-cyan-200">
                    Library Nodes
                  </span>
                  <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
                    {totalLibraryNodesCount}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {filteredLibraryGroups.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-500">
                      No matching nodes found
                    </div>
                  ) : (
                    filteredLibraryGroups.map((group) => {
                      const isCollapsed =
                        !normalizedQuery && collapsedGroups.has(group.name);
                      return (
                        <div key={group.name} className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleGroup(group.name)}
                            className="flex cursor-pointer items-center justify-between rounded bg-white/[0.03] px-2 py-1 text-left font-mono text-[10px] uppercase tracking-wider text-slate-300 hover:bg-white/[0.06]"
                          >
                            <span className="truncate">
                              {isCollapsed ? "▸ " : "▾ "}
                              {group.name}
                            </span>
                            <span className="text-slate-500">
                              {group.items.length}
                            </span>
                          </button>

                          {!isCollapsed && (
                            <div className="flex flex-wrap gap-1.5">
                              {group.items.map((item) => {
                                const count =
                                  inAreaTypes.get(`node:${item.path}`) ?? 0;
                                return (
                                  <button
                                    key={item.path}
                                    type="button"
                                    disabled={!effectiveFillAreaId}
                                    onClick={() =>
                                      onAddLibraryNode(
                                        {
                                          name: item.name,
                                          path: item.path,
                                          category: group.name,
                                        },
                                        effectiveFillAreaId ?? undefined,
                                      )
                                    }
                                    title={item.path}
                                    className={[
                                      "flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition-colors",
                                      effectiveFillAreaId
                                        ? "cursor-pointer border-white/10 bg-white/[0.03] text-slate-200 hover:border-cyan-400/60 hover:bg-cyan-500/10 hover:text-white"
                                        : "cursor-not-allowed border-white/5 bg-white/[0.015] text-slate-500 opacity-60",
                                    ].join(" ")}
                                  >
                                    <span className="truncate">
                                      {item.name}
                                    </span>
                                    {count > 0 && (
                                      <span className="rounded bg-cyan-500/20 px-1 py-0.2 text-[9px] font-semibold text-cyan-200">
                                        ×{count}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PanelWrapper({
  panel,
  customHeight,
  defaultFlex,
  onResizeHeight,
  children,
}: {
  panel: BuilderPanel;
  customHeight?: number;
  defaultFlex: number;
  onResizeHeight: (heightPx: number) => void;
  children: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = containerRef.current;
    if (!el) return;
    const startHeight = el.getBoundingClientRect().height;
    const startY = e.clientY;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      onResizeHeight(startHeight + dy);
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      ref={containerRef}
      data-panel-id={panel.id}
      style={
        customHeight !== undefined
          ? { minHeight: `${customHeight}px`, flex: "0 0 auto" }
          : defaultFlex > 0
            ? { flex: `${defaultFlex} 1 0%` }
            : undefined
      }
      className="relative flex flex-col"
    >
      <div className="flex min-h-0 flex-1">{children}</div>
      <div
        role="separator"
        aria-orientation="horizontal"
        title="Drag bottom border to resize panel height"
        onPointerDown={handlePointerDown}
        onClick={(e) => e.stopPropagation()}
        className="group flex h-2 w-full shrink-0 cursor-row-resize select-none touch-none items-center justify-center"
      >
        <div
          className={[
            "h-0.5 w-14 rounded-full transition-colors",
            dragging
              ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
              : "bg-white/20 group-hover:bg-cyan-400/80",
          ].join(" ")}
        />
      </div>
    </div>
  );
}

function ColumnResizeHandle({
  onDragDelta,
}: {
  onDragDelta: (deltaPct: number) => void;
}) {
  const handleRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const parent = handleRef.current?.parentElement;
    const containerWidth = parent?.getBoundingClientRect().width ?? 0;
    if (containerWidth <= 0) return;

    let lastX = e.clientX;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - lastX;
      lastX = ev.clientX;
      const deltaPct = (dx / containerWidth) * 100;
      if (Math.abs(deltaPct) > 0.05) {
        onDragDelta(deltaPct);
      }
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      ref={handleRef}
      role="separator"
      aria-orientation="vertical"
      title="Drag to resize column widths"
      onPointerDown={handlePointerDown}
      onClick={(e) => e.stopPropagation()}
      className="group relative flex w-2 shrink-0 cursor-col-resize select-none touch-none items-center justify-center"
    >
      <div
        className={[
          "h-10 w-0.5 rounded-full transition-colors",
          dragging
            ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
            : "bg-white/25 group-hover:bg-cyan-400/80",
        ].join(" ")}
      />
    </div>
  );
}

function UnifiedAreaNodeBox({
  node,
  widthPct,
  areaWidths,
  blocksBySlot,
  selectedId,
  hoveredId,
  draggedBlockUid,
  dragOverAreaId,
  dragOverBlockUid,
  canMoveUp,
  canMoveDown,
  onHover,
  onSelect,
  onDeleteArea,
  onDuplicatePanel,
  onMovePanelUp,
  onMovePanelDown,
  onResizePair,
  onDragStartBlock,
  onDragEndBlock,
  onDragOverArea,
  onDragOverBlock,
  onDropBlock,
  onMoveBlockInArea,
  onRemoveBlock,
}: {
  node: ZoneAreaNode;
  widthPct?: number;
  areaWidths: Record<string, number>;
  blocksBySlot: Map<string, CorporateBlueprintItem[]>;
  selectedId: string | null;
  hoveredId: string | null;
  draggedBlockUid: string | null;
  dragOverAreaId: string | null;
  dragOverBlockUid: string | null;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onDeleteArea: (id: string) => void;
  onDuplicatePanel?: () => void;
  onMovePanelUp?: () => void;
  onMovePanelDown?: () => void;
  onResizePair: (
    leftId: string,
    rightId: string,
    newLeftPct: number,
    newRightPct: number,
  ) => void;
  onDragStartBlock: (uid: string) => void;
  onDragEndBlock: () => void;
  onDragOverArea: (areaId: string | null) => void;
  onDragOverBlock: (uid: string | null) => void;
  onDropBlock: (targetAreaId: string, beforeUid?: string) => void;
  onMoveBlockInArea: (uid: string, direction: "up" | "down") => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const isSelected = selectedId === node.id;
  const isHovered = hoveredId === node.id;
  const isContainer = node.children.length > 0;
  const isRoot = node.depth === 0;
  const isLeaf = !isContainer;
  const isDragOver =
    isLeaf && draggedBlockUid !== null && dragOverAreaId === node.id;
  const multi = zoneIsMulti(node.role);
  const blocks = isLeaf ? (blocksBySlot.get(node.id) ?? []) : [];

  const boxStateClasses = isDragOver
    ? "border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50"
    : isSelected
      ? "border-indigo-400 bg-indigo-500/12 ring-1 ring-indigo-400/50"
      : isHovered
        ? "border-cyan-400/70 bg-cyan-500/[0.08]"
        : isContainer
          ? "border-white/25 bg-white/[0.02]"
          : "border-white/20 bg-white/[0.035]";

  const renderHorizontalChildren = (children: ZoneAreaNode[]) => {
    const totalWeight = children.reduce(
      (sum, c) => sum + (areaWidths[c.id] ?? c.weight),
      0,
    );

    return children.map((child, idx) => {
      const nextChild = children[idx + 1];
      const rawWeight = areaWidths[child.id] ?? child.weight;
      const pct =
        totalWeight > 0
          ? Math.round((rawWeight / totalWeight) * 100)
          : undefined;

      return (
        <React.Fragment key={child.id}>
          <div style={{ flex: `${rawWeight} 1 0%` }} className="flex min-w-0">
            <UnifiedAreaNodeBox
              node={child}
              widthPct={pct}
              areaWidths={areaWidths}
              blocksBySlot={blocksBySlot}
              selectedId={selectedId}
              hoveredId={hoveredId}
              draggedBlockUid={draggedBlockUid}
              dragOverAreaId={dragOverAreaId}
              dragOverBlockUid={dragOverBlockUid}
              onHover={onHover}
              onSelect={onSelect}
              onDeleteArea={onDeleteArea}
              onResizePair={onResizePair}
              onDragStartBlock={onDragStartBlock}
              onDragEndBlock={onDragEndBlock}
              onDragOverArea={onDragOverArea}
              onDragOverBlock={onDragOverBlock}
              onDropBlock={onDropBlock}
              onMoveBlockInArea={onMoveBlockInArea}
              onRemoveBlock={onRemoveBlock}
            />
          </div>
          {nextChild && (
            <ColumnResizeHandle
              onDragDelta={(deltaPct) => {
                const storeWidths = useSkeletonLayoutStore.getState().areaWidths;
                const curLeft = storeWidths[child.id] ?? child.weight;
                const curRight = storeWidths[nextChild.id] ?? nextChild.weight;
                const pairScale = totalWeight > 0 ? totalWeight / 100 : 1;
                const deltaWeight = deltaPct * pairScale;
                onResizePair(
                  child.id,
                  nextChild.id,
                  curLeft + deltaWeight,
                  curRight - deltaWeight,
                );
              }}
            />
          )}
        </React.Fragment>
      );
    });
  };

  const renderChildren = () => {
    if (node.containerKind === "grid-2") {
      return (
        <div className="grid min-h-[92px] flex-1 grid-cols-2 gap-1.5">
          {node.children.map((child) => (
            <div key={child.id} className="flex min-w-0">
              <UnifiedAreaNodeBox
                node={child}
                areaWidths={areaWidths}
                blocksBySlot={blocksBySlot}
                selectedId={selectedId}
                hoveredId={hoveredId}
                draggedBlockUid={draggedBlockUid}
                dragOverAreaId={dragOverAreaId}
                dragOverBlockUid={dragOverBlockUid}
                onHover={onHover}
                onSelect={onSelect}
                onDeleteArea={onDeleteArea}
                onResizePair={onResizePair}
                onDragStartBlock={onDragStartBlock}
                onDragEndBlock={onDragEndBlock}
                onDragOverArea={onDragOverArea}
                onDragOverBlock={onDragOverBlock}
                onDropBlock={onDropBlock}
                onMoveBlockInArea={onMoveBlockInArea}
                onRemoveBlock={onRemoveBlock}
              />
            </div>
          ))}
        </div>
      );
    }

    if (node.containerKind === "stack") {
      return (
        <div className="flex flex-1 flex-col gap-1.5">
          {node.children.map((child) => (
            <div
              key={child.id}
              className={
                child.isCompact ? "flex flex-none" : "flex min-h-[44px] flex-1"
              }
            >
              <UnifiedAreaNodeBox
                node={child}
                areaWidths={areaWidths}
                blocksBySlot={blocksBySlot}
                selectedId={selectedId}
                hoveredId={hoveredId}
                draggedBlockUid={draggedBlockUid}
                dragOverAreaId={dragOverAreaId}
                dragOverBlockUid={dragOverBlockUid}
                onHover={onHover}
                onSelect={onSelect}
                onDeleteArea={onDeleteArea}
                onResizePair={onResizePair}
                onDragStartBlock={onDragStartBlock}
                onDragEndBlock={onDragEndBlock}
                onDragOverArea={onDragOverArea}
                onDragOverBlock={onDragOverBlock}
                onDropBlock={onDropBlock}
                onMoveBlockInArea={onMoveBlockInArea}
                onRemoveBlock={onRemoveBlock}
              />
            </div>
          ))}
        </div>
      );
    }

    if (node.containerKind === "carousel") {
      return (
        <div className="flex min-h-[72px] flex-1 items-stretch gap-1">
          <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
            ‹
          </div>
          <div className="flex min-w-0 flex-1">
            {renderHorizontalChildren(node.children)}
          </div>
          <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
            ›
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-[72px] flex-1">
        {renderHorizontalChildren(node.children)}
      </div>
    );
  };

  const smallBtnClass =
    "flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[10px] leading-none text-slate-400 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25";

  return (
    <div
      onMouseOver={(e) => {
        e.stopPropagation();
        if (hoveredId !== node.id) onHover(node.id);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onDragOver={
        isLeaf
          ? (e) => {
              if (!draggedBlockUid) return;
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = "move";
              if (dragOverAreaId !== node.id) onDragOverArea(node.id);
              if (dragOverBlockUid !== null) onDragOverBlock(null);
            }
          : undefined
      }
      onDrop={
        isLeaf
          ? (e) => {
              if (!draggedBlockUid) return;
              e.preventDefault();
              e.stopPropagation();
              onDropBlock(node.id);
            }
          : undefined
      }
      className={[
        "relative flex min-w-0 flex-1 cursor-pointer flex-col rounded-lg border p-2 transition-colors",
        boxStateClasses,
      ].join(" ")}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5">
        <span
          className={[
            "truncate font-mono uppercase tracking-wider",
            isRoot ? "text-[10px]" : "text-[9px]",
            isSelected
              ? "font-semibold text-indigo-200"
              : isHovered
                ? "text-cyan-200"
                : "text-slate-400",
          ].join(" ")}
        >
          {node.label}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          {isLeaf && multi && (
            <span
              title="Supports multiple sections"
              className="text-[10px] leading-none text-slate-400"
            >
              +
            </span>
          )}

          {widthPct !== undefined && (
            <span className="font-mono text-[9px] text-slate-500">
              {widthPct}%
            </span>
          )}

          {isRoot && onMovePanelUp && (
            <button
              type="button"
              disabled={!canMoveUp}
              onMouseOver={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onMovePanelUp();
              }}
              className={smallBtnClass}
              aria-label={`Move ${node.label} up`}
              title="Move panel up"
            >
              ↑
            </button>
          )}

          {isRoot && onMovePanelDown && (
            <button
              type="button"
              disabled={!canMoveDown}
              onMouseOver={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onMovePanelDown();
              }}
              className={smallBtnClass}
              aria-label={`Move ${node.label} down`}
              title="Move panel down"
            >
              ↓
            </button>
          )}

          {isRoot && onDuplicatePanel && (
            <button
              type="button"
              onMouseOver={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDuplicatePanel();
              }}
              className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[10px] leading-none text-slate-400 transition-colors hover:bg-indigo-500/20 hover:text-indigo-200"
              aria-label={`Duplicate ${node.label}`}
              title={`Duplicate "${node.label}"`}
            >
              ⧉
            </button>
          )}

          <button
            type="button"
            onMouseOver={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDeleteArea(node.id);
            }}
            className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[11px] leading-none text-slate-500 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
            aria-label={`Delete ${node.label}`}
            title={`Delete "${node.label}"`}
          >
            ×
          </button>
        </div>
      </div>

      {isContainer ? (
        renderChildren()
      ) : blocks.length > 0 ? (
        <div className="space-y-1">
          {blocks.map((b, idx) => (
            <BlockChip
              key={b.uid}
              block={b}
              canMoveUp={idx > 0}
              canMoveDown={idx < blocks.length - 1}
              isDragging={draggedBlockUid === b.uid}
              isDropTarget={
                draggedBlockUid !== null &&
                draggedBlockUid !== b.uid &&
                dragOverBlockUid === b.uid
              }
              onDragStart={() => onDragStartBlock(b.uid)}
              onDragEnd={onDragEndBlock}
              onDragOver={() => {
                if (dragOverAreaId !== node.id) onDragOverArea(node.id);
                if (dragOverBlockUid !== b.uid) onDragOverBlock(b.uid);
              }}
              onDrop={() => onDropBlock(node.id, b.uid)}
              onMoveUp={() => onMoveBlockInArea(b.uid, "up")}
              onMoveDown={() => onMoveBlockInArea(b.uid, "down")}
              onRemove={onRemoveBlock}
            />
          ))}
        </div>
      ) : (
        <div
          className={[
            "flex flex-1 items-center justify-center rounded border border-dashed px-2 py-2 text-center text-[10px] italic transition-colors",
            isDragOver
              ? "border-emerald-400/70 bg-emerald-500/10 text-emerald-200"
              : isSelected
                ? "border-indigo-400/40 bg-indigo-500/[0.06] text-indigo-200/80"
                : isHovered
                  ? "border-cyan-400/40 bg-cyan-500/[0.05] text-cyan-200/80"
                  : "border-white/20 bg-white/[0.015] text-slate-400",
          ].join(" ")}
        >
          {isDragOver
            ? "Drop here"
            : isSelected
              ? "Select a block on the right"
              : "Empty"}
        </div>
      )}
    </div>
  );
}

function BlockChip({
  block,
  canMoveUp,
  canMoveDown,
  isDragging,
  isDropTarget,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  block: CorporateBlueprintItem;
  canMoveUp: boolean;
  canMoveDown: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragOver: () => void;
  onDrop: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: (uid: string) => void;
}) {
  const arrowBtnClass =
    "flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[10px] leading-none text-slate-400 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25";

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.stopPropagation();
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", block.uid);
        onDragStart();
      }}
      onDragEnd={(e) => {
        e.stopPropagation();
        onDragEnd();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
        onDragOver();
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDrop();
      }}
      onClick={(e) => e.stopPropagation()}
      title="Drag to reorder or move to another area"
      className={[
        "flex cursor-grab items-center justify-between gap-1 rounded border px-1.5 py-1 transition-all active:cursor-grabbing",
        isDragging
          ? "border-indigo-400/60 bg-indigo-500/20 opacity-50"
          : isDropTarget
            ? "border-t-2 border-t-emerald-400 border-white/20 bg-emerald-500/10"
            : "border-white/15 bg-white/[0.05] hover:border-white/30",
      ].join(" ")}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <span className="shrink-0 select-none text-[10px] text-slate-500">
          ⋮⋮
        </span>
        <span className="truncate text-[10px] font-medium text-slate-200">
          {getBlockLabel(block)}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          disabled={!canMoveUp}
          onMouseOver={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onMoveUp();
          }}
          className={arrowBtnClass}
          title="Move up"
          aria-label="Move block up"
        >
          ↑
        </button>
        <button
          type="button"
          disabled={!canMoveDown}
          onMouseOver={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onMoveDown();
          }}
          className={arrowBtnClass}
          title="Move down"
          aria-label="Move block down"
        >
          ↓
        </button>
        <button
          type="button"
          onMouseOver={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(block.uid);
          }}
          className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[12px] leading-none text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
          aria-label="Remove block from area"
          title="Remove block"
        >
          ×
        </button>
      </div>
    </div>
  );
}

function MonolithCard({
  item,
  count,
  disabled,
  highlighted = false,
  theme,
  density,
  selected,
  onSelect,
}: {
  item: CatalogShape;
  count: number;
  disabled: boolean;
  highlighted?: boolean;
  theme: ThemeMapping;
  density: VisualDensity;
  selected: SelectedVariant | null;
  onSelect: (variant: VariantPick) => void;
}) {
  const semantic = getSemanticInfo(item.type);
  const constructLabel = CONSTRUCT_ENTITY_LABEL[item.type] ?? semantic.label;

  const defaultDisplayMode =
    selected?.displayMode ?? item.defaultDisplayMode ?? "default";
  const defaultLayout =
    selected?.layoutVariant ?? item.defaultLayout ?? "auto";

  const [draftDisplayMode, setDraftDisplayMode] =
    useState<string>(defaultDisplayMode);
  const [draftLayout, setDraftLayout] = useState<string>(defaultLayout);

  useEffect(() => {
    setDraftDisplayMode(defaultDisplayMode);
  }, [defaultDisplayMode]);

  useEffect(() => {
    setDraftLayout(defaultLayout);
  }, [defaultLayout]);

  const hasDisplayModes = item.displayModes.length > 1;
  const hasLayoutOptions = item.layoutOptions.length > 1;

  const isHeader = item.type === "header";
  const isFooter = item.type === "footer";
  const isHero = item.type === "hero";

  const HEADER_ARRANGEMENTS: CatalogVariant[] = [
    { id: "menu-left", label: "Menu Left", desc: "Лого + меню в одной строке" },
    { id: "centered-logo", label: "Centered Logo", desc: "Лого по центру" },
    { id: "floating-pill", label: "Floating Pill", desc: "Плавающая пилюля" },
    { id: "minimal-drawer", label: "Minimal Drawer", desc: "Минимализм с бургером" },
  ];

  const HEADER_LAYOUT_MODES: CatalogVariant[] = [
    { id: "one-row", label: "1 Row", desc: "Одна строка" },
    { id: "two-row", label: "2 Rows", desc: "Верхняя полоса + основная" },
  ];

  const FOOTER_LAYOUT_MODES: CatalogVariant[] = [
    { id: "columns", label: "Columns", desc: "Многоколоночная сетка" },
    { id: "compact", label: "Compact", desc: "Компактная строка" },
    { id: "centered-editorial", label: "Centered", desc: "Центрированная редакционная" },
    { id: "bento-cards", label: "Bento", desc: "Карточки-плитки" },
    { id: "split-asymmetric", label: "Split", desc: "Асимметричный сплит" },
    { id: "cta-top", label: "CTA Top", desc: "CTA-баннер сверху" },
  ];

  const [draftHeaderArrangement, setDraftHeaderArrangement] =
    useState<string>("menu-left");
  const [draftHeaderLayoutMode, setDraftHeaderLayoutMode] =
    useState<string>("one-row");
  const [draftFooterLayoutMode, setDraftFooterLayoutMode] =
    useState<string>("columns");
  const [draftHeroAsSlider, setDraftHeroAsSlider] = useState<boolean>(false);

  useEffect(() => {
    if (isHeader) {
      setDraftHeaderArrangement(selected?.headerArrangement ?? "menu-left");
      setDraftHeaderLayoutMode(selected?.headerLayoutMode ?? "one-row");
    }
    if (isFooter) {
      setDraftFooterLayoutMode(selected?.footerLayoutMode ?? "columns");
    }
    if (isHero) {
      setDraftHeroAsSlider(Boolean(selected?.heroAsSlider));
    }
  }, [isHeader, isFooter, isHero, selected]);

  const handleSend = () => {
    if (isHeader) {
      onSelect({
        headerArrangement: draftHeaderArrangement,
        headerLayoutMode: draftHeaderLayoutMode,
      });
      return;
    }
    if (isFooter) {
      onSelect({ footerLayoutMode: draftFooterLayoutMode });
      return;
    }
    if (isHero) {
      onSelect({
        layoutVariant: hasLayoutOptions ? draftLayout : undefined,
        heroAsSlider: draftHeroAsSlider,
      });
      return;
    }
    onSelect({
      displayMode: hasDisplayModes ? draftDisplayMode : undefined,
      layoutVariant: hasLayoutOptions ? draftLayout : undefined,
    });
  };

  return (
    <div
      className={[
        "group flex w-full flex-col gap-1.5 rounded-lg border p-1.5 text-left transition-all",
        disabled
          ? highlighted
            ? "border-indigo-400/35 bg-indigo-500/[0.06] opacity-70"
            : "border-white/10 bg-white/[0.015] opacity-60"
          : highlighted
            ? "border-indigo-400/55 bg-indigo-500/[0.1] ring-1 ring-indigo-400/25 hover:border-indigo-300 hover:bg-indigo-500/[0.16]"
            : "border-white/20 bg-white/[0.02] hover:border-indigo-400/50 hover:bg-white/[0.05]",
      ].join(" ")}
    >
      {/* Превью — клик отправляет блок с выбранным вариантом */}
      <button
        type="button"
        disabled={disabled}
        onClick={handleSend}
        className={[
          "relative w-full overflow-hidden rounded-md border border-white/10 bg-[#090d16] h-[170px] text-left",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        ].join(" ")}
      >
        <SectionThumbnail
          type={item.type}
          displayMode={hasDisplayModes ? draftDisplayMode : "default"}
          layoutVariant={hasLayoutOptions ? draftLayout : "auto"}
          headerOptions={
            isHeader
              ? {
                  arrangement: draftHeaderArrangement,
                  layoutMode: draftHeaderLayoutMode,
                }
              : undefined
          }
          footerOptions={
            isFooter ? { layoutMode: draftFooterLayoutMode } : undefined
          }
          heroAsSlider={isHero ? draftHeroAsSlider : undefined}
          theme={theme}
          density={density}
          scale={0.42}
          placeholderHeight={170}
        />
        {highlighted && (
          <span
            className="absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-400 ring-2 ring-indigo-950"
            title="Recommended for selected site topic"
          />
        )}
        {count > 0 && (
          <span className="absolute right-1.5 top-1.5 rounded bg-indigo-500/85 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white shadow">
            ×{count}
          </span>
        )}
      </button>

      {/* Подпись */}
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5 pb-0.5">
        <span className="truncate text-[11px] font-semibold text-white">
          {item.label}
        </span>
        <div className="flex items-center gap-1 overflow-hidden font-mono text-[9px] uppercase tracking-wider">
          <span className="truncate rounded bg-indigo-500/15 px-1.5 py-0.5 text-indigo-200">
            {constructLabel}
          </span>
          <span className="shrink-0 text-slate-400">{item.sourceBadge}</span>
        </div>
      </div>

      {/* Чипы displayMode */}
      {hasDisplayModes && (
        <div className="flex flex-col gap-0.5 pt-1 border-t border-white/10">
          <span className="px-0.5 font-mono text-[8.5px] uppercase tracking-wider text-slate-500">
            Variant
          </span>
          <div className="flex flex-wrap gap-1">
            {item.displayModes.map((m) => {
              const isActive = draftDisplayMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={disabled}
                  title={m.desc}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDraftDisplayMode(m.id);
                  }}
                  className={[
                    "rounded border px-1.5 py-0.5 text-[9px] font-mono transition-colors",
                    disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer",
                    isActive
                      ? "border-indigo-400 bg-indigo-500/25 text-white font-bold"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-indigo-400/60 hover:bg-indigo-500/10 hover:text-white",
                  ].join(" ")}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Чипы layoutVariant */}
      {hasLayoutOptions && (
        <div className="flex flex-col gap-0.5 pt-1 border-t border-white/10">
          <span className="px-0.5 font-mono text-[8.5px] uppercase tracking-wider text-slate-500">
            Layout
          </span>
          <div className="flex flex-wrap gap-1">
            {item.layoutOptions.map((o) => {
              const isActive = draftLayout === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  disabled={disabled}
                  title={o.desc}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDraftLayout(o.id);
                  }}
                  className={[
                    "rounded border px-1.5 py-0.5 text-[9px] font-mono transition-colors",
                    disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer",
                    isActive
                      ? "border-cyan-400 bg-cyan-500/25 text-white font-bold"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-cyan-400/60 hover:bg-cyan-500/10 hover:text-white",
                  ].join(" ")}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Чип Slider для hero */}
      {isHero && (
        <div className="flex flex-col gap-0.5 pt-1 border-t border-white/10">
          <span className="px-0.5 font-mono text-[8.5px] uppercase tracking-wider text-slate-500">
            Hero Mode
          </span>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              disabled={disabled}
              title="Обычный hero-баннер"
              onClick={(e) => {
                e.stopPropagation();
                setDraftHeroAsSlider(false);
              }}
              className={[
                "rounded border px-1.5 py-0.5 text-[9px] font-mono transition-colors",
                disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                !draftHeroAsSlider
                  ? "border-indigo-400 bg-indigo-500/25 text-white font-bold"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-indigo-400/60 hover:bg-indigo-500/10 hover:text-white",
              ].join(" ")}
            >
              Banner
            </button>
            <button
              type="button"
              disabled={disabled}
              title="3-слайдовый hero-слайдер"
              onClick={(e) => {
                e.stopPropagation();
                setDraftHeroAsSlider(true);
              }}
              className={[
                "rounded border px-1.5 py-0.5 text-[9px] font-mono transition-colors",
                disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                draftHeroAsSlider
                  ? "border-fuchsia-400 bg-fuchsia-500/25 text-white font-bold"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-fuchsia-400/60 hover:bg-fuchsia-500/10 hover:text-white",
              ].join(" ")}
            >
              Slider
            </button>
          </div>
        </div>
      )}

      {/* Чипы header: arrangement + layoutMode */}
      {isHeader && (
        <>
          <div className="flex flex-col gap-0.5 pt-1 border-t border-white/10">
            <span className="px-0.5 font-mono text-[8.5px] uppercase tracking-wider text-slate-500">
              Arrangement
            </span>
            <div className="flex flex-wrap gap-1">
              {HEADER_ARRANGEMENTS.map((m) => {
                const isActive = draftHeaderArrangement === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={disabled}
                    title={m.desc}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDraftHeaderArrangement(m.id);
                    }}
                    className={[
                      "rounded border px-1.5 py-0.5 text-[9px] font-mono transition-colors",
                      disabled
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer",
                      isActive
                        ? "border-indigo-400 bg-indigo-500/25 text-white font-bold"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-indigo-400/60 hover:bg-indigo-500/10 hover:text-white",
                    ].join(" ")}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-0.5 pt-1 border-t border-white/10">
            <span className="px-0.5 font-mono text-[8.5px] uppercase tracking-wider text-slate-500">
              Rows
            </span>
            <div className="flex flex-wrap gap-1">
              {HEADER_LAYOUT_MODES.map((m) => {
                const isActive = draftHeaderLayoutMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={disabled}
                    title={m.desc}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDraftHeaderLayoutMode(m.id);
                    }}
                    className={[
                      "rounded border px-1.5 py-0.5 text-[9px] font-mono transition-colors",
                      disabled
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer",
                      isActive
                        ? "border-cyan-400 bg-cyan-500/25 text-white font-bold"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-cyan-400/60 hover:bg-cyan-500/10 hover:text-white",
                    ].join(" ")}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Чипы footer: layoutMode */}
      {isFooter && (
        <div className="flex flex-col gap-0.5 pt-1 border-t border-white/10">
          <span className="px-0.5 font-mono text-[8.5px] uppercase tracking-wider text-slate-500">
            Footer Layout
          </span>
          <div className="flex flex-wrap gap-1">
            {FOOTER_LAYOUT_MODES.map((m) => {
              const isActive = draftFooterLayoutMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={disabled}
                  title={m.desc}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDraftFooterLayoutMode(m.id);
                  }}
                  className={[
                    "rounded border px-1.5 py-0.5 text-[9px] font-mono transition-colors",
                    disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer",
                    isActive
                      ? "border-indigo-400 bg-indigo-500/25 text-white font-bold"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-indigo-400/60 hover:bg-indigo-500/10 hover:text-white",
                  ].join(" ")}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ZoneLayoutDiagram({
  variantId,
  active,
}: {
  variantId: ZoneLayoutVariantId;
  active: boolean;
}) {
  const accent = active ? "bg-indigo-400/60" : "bg-white/40";
  const soft = active ? "bg-indigo-400/40" : "bg-white/25";
  const dim = active ? "bg-indigo-400/30" : "bg-white/15";

  switch (variantId) {
    case "full-width":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          <div className={`h-1.5 w-full rounded-sm ${accent}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
        </div>
      );
    case "grid-2":
      return (
        <div className="grid h-full w-full grid-cols-2 gap-0.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`min-h-0 rounded-sm ${soft}`} />
          ))}
        </div>
      );
    case "grid-3":
      return (
        <div className="grid h-full w-full grid-cols-3 gap-0.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`min-h-0 rounded-sm ${soft}`} />
          ))}
        </div>
      );
    case "grid-4":
      return (
        <div className="grid h-full w-full grid-cols-4 gap-0.5">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className={`min-h-0 rounded-sm ${soft}`} />
          ))}
        </div>
      );
    case "tiles":
      return (
        <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-0.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`min-h-0 rounded-sm ${i === 0 ? accent : soft}`}
            />
          ))}
        </div>
      );
    case "split-image-left":
      return (
        <div className="flex h-full w-full gap-1">
          <div className={`w-2/5 rounded-sm ${accent}`} />
          <div className="flex flex-1 flex-col justify-center gap-0.5">
            <div className={`h-1 rounded-sm ${soft}`} />
            <div className={`h-1 rounded-sm ${dim}`} />
          </div>
        </div>
      );
    case "split-image-right":
      return (
        <div className="flex h-full w-full gap-1">
          <div className="flex flex-1 flex-col justify-center gap-0.5">
            <div className={`h-1 rounded-sm ${soft}`} />
            <div className={`h-1 rounded-sm ${dim}`} />
          </div>
          <div className={`w-2/5 rounded-sm ${accent}`} />
        </div>
      );
    case "heading-stack":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1">
          <div className={`h-2 w-2/3 rounded-sm ${accent}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
        </div>
      );
    case "accordion":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-1">
              <div className={`h-1.5 flex-1 rounded-sm ${soft}`} />
              <div className={`h-1.5 w-1.5 shrink-0 rounded-sm ${accent}`} />
            </div>
          ))}
        </div>
      );
    case "carousel":
      return (
        <div className="flex h-full w-full items-center gap-1">
          <div className="h-4 w-1 shrink-0 rounded-full bg-white/30" />
          <div className="flex min-w-0 flex-1 gap-0.5">
            <div className={`h-full flex-1 rounded-sm ${accent}`} />
            <div className={`h-full flex-1 rounded-sm ${soft}`} />
            <div className={`h-full flex-1 rounded-sm ${soft}`} />
          </div>
          <div className="h-4 w-1 shrink-0 rounded-full bg-white/30" />
        </div>
      );
    case "auto":
    default:
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          <div className={`h-1.5 w-1/2 rounded-sm ${accent}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
          <div className={`h-1 w-2/3 rounded-sm ${dim}`} />
        </div>
      );
  }
}