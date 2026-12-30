"use client";

import React, { useEffect, useMemo, useState } from "react";
import { listPresetFoldersAction } from "@/actions/presets.actions";
import {
  ELEMENT_FOLDERS,
  ROOT_TAGS,
  type ElementFolder,
} from "@/app/plaza/components/CanvasArea/lib/elementsManifest";
import {
  ARCHETYPE_OPTIONS,
  LANDING_BLOCK_CATALOG,
  type ArchetypeId,
} from "../../aiSiteBuilderPresets";
import { CONTENT_BLOCK_CATALOG } from "../../content/contentPresets";
import { CORPORATE_BLOCK_CATALOG } from "../../corporate/corporatePresets";
import { ECOMMERCE_BLOCK_CATALOG } from "../../ecommerce/ecommercePresets";
import type {
  CorporateBlueprintItem,
  WorkspaceBlockType,
} from "../../corporate/corporatePresets";
import type { BuilderPanel } from "../panelModel";
import { zoneIsMulti } from "../zoneModel";
import { BlockMiniPreview } from "../BlockMiniPreview";
import { getSemanticInfo } from "../blockSemantic";
import type { ZoneLayoutVariantId } from "../zoneLayoutVariants";
import { useSkeletonLayoutStore } from "../useSkeletonLayoutStore";
import {
  buildZoneTree,
  getAreaFullLabel,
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
  // 1. Base (single blocks, chrome, banners, media)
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

  // 2. Grids & Cards (multi-item grids, lists, timelines)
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

  // 3. Tables
  "ecom-compare-table": "tables",
  "ecom-product-specs-inline": "tables",
  "table-kpi-dashboard": "tables",
  "table-data-grid": "tables",
  "table-finance-ledger": "tables",
  "table-pricing-matrix": "tables",
  "table-schedule-sla": "tables",

  // 4. Forms
  contact: "forms",
  "offices-contact": "forms",
  "lead-magnet": "forms",
  "ecom-newsletter": "forms",
  "newsletter-archive": "forms",
  "ecom-checkout-form": "forms",

  // 5. Sliders & Carousels (pure slider/carousel monoliths only)
  "ecom-product-carousel": "sliders",
  "ecom-hero": "sliders",

  // 5. Galleries (all visual/media galleries, mosaics, lookbooks)
  cases: "galleries",
  "portfolio-showcase": "galleries",
  "ecom-bento-showcase": "galleries",
  "ecom-lookbook-media": "galleries",
  "ecom-product-gallery": "galleries",
  logos: "galleries",

  // 6. Tabs / Accordions (all tabbed, collapsible & expandable blocks)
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

  // 7. Tools & Checkout (toolbars, filters, calculators, cart, orders)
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
  // Base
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

  // Grids & Cards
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

  // Tables
  "ecom-compare-table": "Compare Table",
  "ecom-product-specs-inline": "Specs Table",
  "table-kpi-dashboard": "Grouped Table",
  "table-data-grid": "Action Table",
  "table-finance-ledger": "Sub-rows Table",
  "table-pricing-matrix": "Sticky Matrix",
  "table-schedule-sla": "Rowspan Table",

  // Sliders
  "ecom-product-carousel": "Swiper Carousel",
  "ecom-hero": "Banner Slider",
  testimonials: "Reviews Grid",
  services: "Services Grid",
  video: "Video Showcase",
  "featured-editorial": "Editorial Spread",
  "changelog-releases": "Release Timeline",

  // Galleries
  cases: "Filter Gallery",
  "portfolio-showcase": "Case Gallery",
  "ecom-bento-showcase": "Bento Gallery",
  "ecom-lookbook-media": "Hotspot Gallery",
  "ecom-product-gallery": "Double Slider",
  logos: "Logo Wall",

  // Tabs / Accordions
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

  // Tools & Checkout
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

type CatalogShape = {
  type: WorkspaceBlockType;
  label: string;
  shortDesc?: string;
  sourceBadge: string;
};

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
      result.push({
        type: item.type as WorkspaceBlockType,
        label: item.label,
        shortDesc: item.shortDesc,
        sourceBadge: src.badge,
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

interface Phase4FillZonesProps {
  panels: BuilderPanel[];
  topicId: ArchetypeId;
  topicSelected: boolean;
  mixedTopics: ArchetypeId[];
  blueprint: CorporateBlueprintItem[];
  selectedAreaId: string | null;
  deletedAreas: Set<string>;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  onSelectArea: (areaId: string | null) => void;
  onPickTopic: (id: ArchetypeId) => void;
  onResetTopic: () => void;
  onAddBlock: (type: WorkspaceBlockType) => void;
  onAddLibraryNode: (node: {
    name: string;
    path: string;
    category: string;
  }) => void;
  onRemoveBlock: (uid: string) => void;
  onMoveBlockToArea: (uid: string, targetAreaId: string, beforeUid?: string) => void;
  onMoveBlockInArea: (uid: string, direction: "up" | "down") => void;
  onToggleMixedTopic: (id: ArchetypeId) => void;
}

export function Phase4FillZones({
  panels,
  topicId,
  topicSelected,
  blueprint,
  selectedAreaId,
  deletedAreas,
  zoneLayouts,
  onSelectArea,
  onPickTopic,
  onResetTopic,
  onAddBlock,
  onAddLibraryNode,
  onRemoveBlock,
  onMoveBlockToArea,
  onMoveBlockInArea,
}: Phase4FillZonesProps) {
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [diskFolders, setDiskFolders] = useState<ElementFolder[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set(),
  );
  const [activeMonolithTab, setActiveMonolithTab] =
    useState<MonolithGroupId | null>(null);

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
    if (!selectedAreaId) return map;
    for (const b of blocksBySlot.get(selectedAreaId) ?? []) {
      const key =
        b.type === "library-node" && b.libraryNodePath
          ? `node:${b.libraryNodePath}`
          : b.type;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [blocksBySlot, selectedAreaId]);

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
    () => (topicSelected ? TOPIC_MONOLITH_AFFINITY[topicId] ?? null : null),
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

  const selectedAreaTitle = selectedAreaId
    ? getAreaFullLabel(selectedAreaId, zoneLayouts, panels)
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
      <div>
        <h2 className="text-lg font-semibold text-white">
          Fill areas with nodes and sections
        </h2>
        <p className="text-[12px] text-slate-400">
          Click any area or column on the left — library nodes and section
          monoliths are available on the right.
        </p>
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

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <ZoneSkeletonCanvas
            panels={panels}
            blocksBySlot={blocksBySlot}
            selectedAreaId={selectedAreaId}
            hoveredAreaId={hoveredAreaId}
            deletedAreas={deletedAreas}
            zoneLayouts={zoneLayouts}
            onHoverArea={setHoveredAreaId}
            onSelectArea={onSelectArea}
            onRemoveBlock={onRemoveBlock}
            onMoveBlockToArea={onMoveBlockToArea}
            onMoveBlockInArea={onMoveBlockInArea}
          />
        </div>

        <div className="lg:col-span-8">
          <div className="flex h-full flex-col gap-3 rounded-xl border border-white/20 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 pb-3">
              <div>
                <div className="text-[13px] font-semibold text-white">
                  {selectedAreaTitle
                    ? `Area: ${selectedAreaTitle}`
                    : "Select an area on the left"}
                </div>
                <div className="text-[10px] text-slate-400">
                  {selectedAreaId
                    ? "Click any node or section to add it to the selected area"
                    : "All options shown; click an area on the left to start adding"}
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

                {/* Навигация табами в одну строку */}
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

                {/* Выпадающая сетка плашек в 3 колонки */}
                {normalizedQuery ? (
                  filteredMonoliths.length === 0 ? (
                    <div className="py-6 text-center text-[11px] text-slate-500">
                      No matching sections found
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                      {filteredMonoliths.map((b) => (
                        <MonolithCard
                          key={b.type}
                          item={b}
                          count={inAreaTypes.get(b.type) ?? 0}
                          disabled={!selectedAreaId}
                          highlighted={Boolean(activeAffinity?.has(b.type))}
                          onSelect={() => onAddBlock(b.type)}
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
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                        {activeGroup.items.map((b) => (
                          <MonolithCard
                            key={b.type}
                            item={b}
                            count={inAreaTypes.get(b.type) ?? 0}
                            disabled={!selectedAreaId}
                            highlighted={Boolean(activeAffinity?.has(b.type))}
                            onSelect={() => onAddBlock(b.type)}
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
                            className="flex cursor-pointer items-center justify-between rounded bg-white/[0.03] px-2 py-1 text-left text-[10px] font-mono uppercase tracking-wider text-slate-300 hover:bg-white/[0.06]"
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
                                    disabled={!selectedAreaId}
                                    onClick={() =>
                                      onAddLibraryNode({
                                        name: item.name,
                                        path: item.path,
                                        category: group.name,
                                      })
                                    }
                                    title={item.path}
                                    className={[
                                      "flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-mono transition-colors",
                                      selectedAreaId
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

function MonolithCard({
  item,
  count,
  disabled,
  highlighted = false,
  onSelect,
}: {
  item: CatalogShape;
  count: number;
  disabled: boolean;
  highlighted?: boolean;
  onSelect: () => void;
}) {
  const semantic = getSemanticInfo(item.type);
  const constructLabel = CONSTRUCT_ENTITY_LABEL[item.type] ?? semantic.label;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className={[
        "flex gap-2.5 rounded-lg border p-2 text-left transition-all",
        disabled
          ? highlighted
            ? "cursor-not-allowed border-indigo-400/35 bg-indigo-500/[0.06] opacity-70"
            : "cursor-not-allowed border-white/10 bg-white/[0.015] opacity-60"
          : highlighted
            ? "cursor-pointer border-indigo-400/55 bg-indigo-500/[0.1] ring-1 ring-indigo-400/25 hover:border-indigo-300 hover:bg-indigo-500/[0.16]"
            : "cursor-pointer border-white/20 bg-white/[0.02] hover:border-indigo-400/50 hover:bg-white/[0.05]",
      ].join(" ")}
    >
      <div className="w-16 shrink-0">
        <BlockMiniPreview type={item.type} active={highlighted} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="flex min-w-0 items-center gap-1.5">
            {highlighted && (
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400"
                title="Recommended for selected site topic"
              />
            )}
            <span className="truncate text-[11px] font-semibold text-white">
              {item.label}
            </span>
          </span>
          {count > 0 && (
            <span className="shrink-0 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-indigo-200">
              ×{count}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-wider">
          <span className="truncate rounded bg-indigo-500/15 px-1.5 py-0.5 text-indigo-200">
            {constructLabel}
          </span>
          <span className="shrink-0 text-slate-400">{item.sourceBadge}</span>
        </div>
        {item.shortDesc && (
          <span className="line-clamp-2 text-[10px] leading-snug text-slate-400">
            {item.shortDesc}
          </span>
        )}
      </div>
    </button>
  );
}

function ZoneSkeletonCanvas({
  panels,
  blocksBySlot,
  selectedAreaId,
  hoveredAreaId,
  deletedAreas,
  zoneLayouts,
  onHoverArea,
  onSelectArea,
  onRemoveBlock,
  onMoveBlockToArea,
  onMoveBlockInArea,
}: {
  panels: BuilderPanel[];
  blocksBySlot: Map<string, CorporateBlueprintItem[]>;
  selectedAreaId: string | null;
  hoveredAreaId: string | null;
  deletedAreas: Set<string>;
  zoneLayouts: Map<string, ZoneLayoutVariantId>;
  onHoverArea: (areaId: string | null) => void;
  onSelectArea: (areaId: string | null) => void;
  onRemoveBlock: (uid: string) => void;
  onMoveBlockToArea: (uid: string, targetAreaId: string, beforeUid?: string) => void;
  onMoveBlockInArea: (uid: string, direction: "up" | "down") => void;
}) {
  const areaWidths = useSkeletonLayoutStore((s) => s.areaWidths);
  const areaHeights = useSkeletonLayoutStore((s) => s.areaHeights);
  const [draggedBlockUid, setDraggedBlockUid] = useState<string | null>(null);
  const [dragOverAreaId, setDragOverAreaId] = useState<string | null>(null);
  const [dragOverBlockUid, setDragOverBlockUid] = useState<string | null>(null);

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
      .filter((item): item is { panel: BuilderPanel; tree: ZoneAreaNode } => item !== null);
  }, [panels, zoneLayouts, deletedAreas]);

  return (
    <div
      onMouseLeave={() => onHoverArea(null)}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragOverAreaId(null);
          setDragOverBlockUid(null);
        }
      }}
      className="flex min-h-[500px] flex-col gap-2 rounded-xl border border-white/20 bg-[#090d16] p-3"
    >
      {panelTrees.map(({ panel, tree }) => {
        const customHeight = areaHeights[panel.id];
        const defaultFlex = panel.role === "main" ? 1 : 0;
        return (
          <div
            key={panel.id}
            style={
              customHeight !== undefined
                ? { minHeight: `${customHeight}px`, flex: "0 0 auto" }
                : defaultFlex > 0
                  ? { flex: `${defaultFlex} 1 0%` }
                  : undefined
            }
            className="flex min-w-0"
          >
            <FillAreaNodeBox
              node={tree}
              areaWidths={areaWidths}
              blocksBySlot={blocksBySlot}
              selectedAreaId={selectedAreaId}
              hoveredAreaId={hoveredAreaId}
              draggedBlockUid={draggedBlockUid}
              dragOverAreaId={dragOverAreaId}
              dragOverBlockUid={dragOverBlockUid}
              onDragStartBlock={setDraggedBlockUid}
              onDragEndBlock={clearDragState}
              onDragOverArea={setDragOverAreaId}
              onDragOverBlock={setDragOverBlockUid}
              onDropBlock={(targetAreaId, beforeUid) => {
                if (draggedBlockUid) {
                  onMoveBlockToArea(draggedBlockUid, targetAreaId, beforeUid);
                }
                clearDragState();
              }}
              onMoveBlockInArea={onMoveBlockInArea}
              onHoverArea={onHoverArea}
              onSelectArea={onSelectArea}
              onRemoveBlock={onRemoveBlock}
            />
          </div>
        );
      })}
    </div>
  );
}

function FillAreaNodeBox({
  node,
  widthPct,
  areaWidths,
  blocksBySlot,
  selectedAreaId,
  hoveredAreaId,
  draggedBlockUid,
  dragOverAreaId,
  dragOverBlockUid,
  onDragStartBlock,
  onDragEndBlock,
  onDragOverArea,
  onDragOverBlock,
  onDropBlock,
  onMoveBlockInArea,
  onHoverArea,
  onSelectArea,
  onRemoveBlock,
}: {
  node: ZoneAreaNode;
  widthPct?: number;
  areaWidths: Record<string, number>;
  blocksBySlot: Map<string, CorporateBlueprintItem[]>;
  selectedAreaId: string | null;
  hoveredAreaId: string | null;
  draggedBlockUid: string | null;
  dragOverAreaId: string | null;
  dragOverBlockUid: string | null;
  onDragStartBlock: (uid: string) => void;
  onDragEndBlock: () => void;
  onDragOverArea: (areaId: string | null) => void;
  onDragOverBlock: (uid: string | null) => void;
  onDropBlock: (targetAreaId: string, beforeUid?: string) => void;
  onMoveBlockInArea: (uid: string, direction: "up" | "down") => void;
  onHoverArea: (areaId: string | null) => void;
  onSelectArea: (areaId: string | null) => void;
  onRemoveBlock: (uid: string) => void;
}) {
  const isContainer = node.children.length > 0;

  if (isContainer) {
    const renderHorizontalChildren = (children: ZoneAreaNode[]) => {
      const totalWeight = children.reduce(
        (sum, c) => sum + (areaWidths[c.id] ?? c.weight),
        0,
      );
      return children.map((child) => {
        const rawWeight = areaWidths[child.id] ?? child.weight;
        const pct =
          totalWeight > 0
            ? Math.round((rawWeight / totalWeight) * 100)
            : undefined;
        return (
          <div
            key={child.id}
            style={{ flex: `${rawWeight} 1 0%` }}
            className="flex min-w-0"
          >
            <FillAreaNodeBox
              node={child}
              widthPct={pct}
              areaWidths={areaWidths}
              blocksBySlot={blocksBySlot}
              selectedAreaId={selectedAreaId}
              hoveredAreaId={hoveredAreaId}
              draggedBlockUid={draggedBlockUid}
              dragOverAreaId={dragOverAreaId}
              dragOverBlockUid={dragOverBlockUid}
              onDragStartBlock={onDragStartBlock}
              onDragEndBlock={onDragEndBlock}
              onDragOverArea={onDragOverArea}
              onDragOverBlock={onDragOverBlock}
              onDropBlock={onDropBlock}
              onMoveBlockInArea={onMoveBlockInArea}
              onHoverArea={onHoverArea}
              onSelectArea={onSelectArea}
              onRemoveBlock={onRemoveBlock}
            />
          </div>
        );
      });
    };

    const renderChildren = () => {
      if (node.containerKind === "grid-2") {
        return (
          <div className="grid min-h-[84px] flex-1 grid-cols-2 gap-1.5">
            {node.children.map((child) => (
              <div key={child.id} className="flex min-w-0">
                <FillAreaNodeBox
                  node={child}
                  areaWidths={areaWidths}
                  blocksBySlot={blocksBySlot}
                  selectedAreaId={selectedAreaId}
                  hoveredAreaId={hoveredAreaId}
                  draggedBlockUid={draggedBlockUid}
                  dragOverAreaId={dragOverAreaId}
                  dragOverBlockUid={dragOverBlockUid}
                  onDragStartBlock={onDragStartBlock}
                  onDragEndBlock={onDragEndBlock}
                  onDragOverArea={onDragOverArea}
                  onDragOverBlock={onDragOverBlock}
                  onDropBlock={onDropBlock}
                  onMoveBlockInArea={onMoveBlockInArea}
                  onHoverArea={onHoverArea}
                  onSelectArea={onSelectArea}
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
                <FillAreaNodeBox
                  node={child}
                  areaWidths={areaWidths}
                  blocksBySlot={blocksBySlot}
                  selectedAreaId={selectedAreaId}
                  hoveredAreaId={hoveredAreaId}
                  draggedBlockUid={draggedBlockUid}
                  dragOverAreaId={dragOverAreaId}
                  dragOverBlockUid={dragOverBlockUid}
                  onDragStartBlock={onDragStartBlock}
                  onDragEndBlock={onDragEndBlock}
                  onDragOverArea={onDragOverArea}
                  onDragOverBlock={onDragOverBlock}
                  onDropBlock={onDropBlock}
                  onMoveBlockInArea={onMoveBlockInArea}
                  onHoverArea={onHoverArea}
                  onSelectArea={onSelectArea}
                  onRemoveBlock={onRemoveBlock}
                />
              </div>
            ))}
          </div>
        );
      }

      if (node.containerKind === "carousel") {
        return (
          <div className="flex min-h-[68px] flex-1 items-stretch gap-1">
            <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
              ‹
            </div>
            <div className="flex min-w-0 flex-1 gap-1.5">
              {renderHorizontalChildren(node.children)}
            </div>
            <div className="flex w-3 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.02] text-[10px] text-slate-500">
              ›
            </div>
          </div>
        );
      }

      return (
        <div className="flex min-h-[68px] flex-1 gap-1.5">
          {renderHorizontalChildren(node.children)}
        </div>
      );
    };

    return (
      <div className="flex min-w-0 flex-1 flex-col rounded-lg border border-white/20 bg-white/[0.015] p-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span
            className={[
              "truncate font-mono uppercase tracking-wider text-slate-500",
              node.depth === 0 ? "text-[10px]" : "text-[9px]",
            ].join(" ")}
          >
            {node.label}
          </span>
          {widthPct !== undefined && (
            <span className="font-mono text-[9px] text-slate-500">
              {widthPct}%
            </span>
          )}
        </div>
        {renderChildren()}
      </div>
    );
  }

  const isSelected = selectedAreaId === node.id;
  const isHovered = hoveredAreaId === node.id;
  const isDragOver = draggedBlockUid !== null && dragOverAreaId === node.id;
  const multi = zoneIsMulti(node.role);
  const blocks = blocksBySlot.get(node.id) ?? [];

  return (
    <div
      onMouseOver={(e) => {
        e.stopPropagation();
        if (hoveredAreaId !== node.id) onHoverArea(node.id);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelectArea(isSelected ? null : node.id);
      }}
      onDragOver={(e) => {
        if (!draggedBlockUid) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
        if (dragOverAreaId !== node.id) onDragOverArea(node.id);
        if (dragOverBlockUid !== null) onDragOverBlock(null);
      }}
      onDrop={(e) => {
        if (!draggedBlockUid) return;
        e.preventDefault();
        e.stopPropagation();
        onDropBlock(node.id);
      }}
      className={[
        "relative flex min-w-0 flex-1 cursor-pointer flex-col rounded-lg border p-2 transition-colors",
        isDragOver
          ? "border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50"
          : isSelected
            ? "border-indigo-400 bg-indigo-500/12 ring-1 ring-indigo-400/50"
            : isHovered
              ? "border-cyan-400/70 bg-cyan-500/[0.08]"
              : "border-white/20 bg-white/[0.03]",
      ].join(" ")}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5">
        <span
          className={[
            "truncate font-mono uppercase tracking-wider",
            node.depth === 0 ? "text-[10px]" : "text-[9px]",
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
          {multi && (
            <span
              title="Supports multiple sections"
              className="text-[10px] leading-none text-slate-400"
            >
              +
            </span>
          )}
          {widthPct !== undefined && (
            <span className="font-mono text-[9px] text-slate-400">
              {widthPct}%
            </span>
          )}
        </div>
      </div>

      {blocks.length > 0 ? (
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
        <div className="flex flex-1 items-center justify-center py-2 text-center text-[10px] italic text-slate-400">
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