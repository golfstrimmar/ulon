"use client";

import React, { useState } from "react";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import type {
  EcommerceContentBlockType,
  EcommerceDisplayMode,
} from "@/actions/ai/builders/ecommerce/ecommerceTypes";
import { Btn, Card } from "../preview/previewPrimitives";

export interface EcommercePreviewBlockLike {
  uid: string;
  type: string;
  layoutVariant?: string;
  displayMode?: string;
}

const SAMPLE_PRODUCTS = [
  {
    sku: "VG-ANC-01",
    brand: "VoltGear",
    cat: "Audio",
    title: "Studio ANC Wireless Headphones",
    price: 249,
    oldPrice: 299,
    discount: "-17%",
    rating: "4.9",
    reviews: 184,
    stock: "In Stock · 14 left",
    colors: ["#1e293b", "#6366f1", "#e2e8f0"],
    specs: ["40mm Drivers", "60h Battery", "USB-C DAC"],
    img: "/demo/demo-1.webp",
  },
  {
    sku: "VG-KB-75",
    brand: "KeyCraft",
    cat: "Keyboards",
    title: "Alu75 Gasket Mechanical Keyboard",
    price: 179,
    oldPrice: 210,
    discount: "-15%",
    rating: "4.8",
    reviews: 92,
    stock: "In Stock · 9 left",
    colors: ["#0f172a", "#10b981", "#f59e0b"],
    specs: ["75% CNC Alu", "Hot-Swap", "Tri-Mode"],
    img: "/demo/demo-2.webp",
  },
  {
    sku: "VG-HUB-11",
    brand: "VoltGear",
    cat: "Accessories",
    title: "Thunderbolt 4 Pro Dock 11-in-1",
    price: 139,
    oldPrice: undefined,
    discount: "NEW",
    rating: "4.7",
    reviews: 61,
    stock: "In Stock · 22 left",
    colors: ["#334155", "#94a3b8"],
    specs: ["100W PD", "Dual 4K 60Hz", "40 Gbps"],
    img: "/demo/demo-3.webp",
  },
  {
    sku: "VG-LAMP-04",
    brand: "LumenDesk",
    cat: "Lighting",
    title: "Asymmetric Monitor Light Bar",
    price: 89,
    oldPrice: 115,
    discount: "-23%",
    rating: "4.9",
    reviews: 140,
    stock: "Low Stock · 3 left",
    colors: ["#18181b", "#6366f1"],
    specs: ["CRI 97+", "2700K-6500K", "Wireless Puck"],
    img: "/demo/demo-4.webp",
  },
  {
    sku: "VG-MIC-02",
    brand: "VoltGear",
    cat: "Audio",
    title: "Broadcast Dynamic USB/XLR Mic",
    price: 145,
    oldPrice: undefined,
    discount: "PRO",
    rating: "4.8",
    reviews: 73,
    stock: "In Stock · 11 left",
    colors: ["#0f172a"],
    specs: ["USB-C / XLR", "Zero-Latency", "Pop Filter"],
    img: "/demo/demo-1.webp",
  },
  {
    sku: "VG-MAT-09",
    brand: "KeyCraft",
    cat: "Accessories",
    title: "Merino Wool & Cork Desk Mat",
    price: 49,
    oldPrice: 62,
    discount: "-21%",
    rating: "4.9",
    reviews: 215,
    stock: "In Stock · 30 left",
    colors: ["#334155", "#64748b"],
    specs: ["900x400 mm", "Merino Felt", "Cork Base"],
    img: "/demo/demo-2.webp",
  },
];

function EcomSectionHeader({
  theme,
  eyebrow,
  title,
  subtitle,
}: {
  theme: ThemeMapping;
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div
      className="flex flex-wrap items-end justify-between gap-2 pb-3 mb-4 border-b"
      style={{ borderColor: theme.colors.border }}
    >
      <div className="space-y-1">
        <span
          className="inline-block px-2 py-0.5 text-[10px] font-mono font-bold rounded-full"
          style={{
            backgroundColor: `${theme.colors.primary}20`,
            color: theme.colors.primary,
          }}
        >
          {eyebrow}
        </span>
        <h3
          className="text-[20px] font-extrabold leading-tight tracking-tight"
          style={{ fontFamily: theme.typography.fontDisplay }}
        >
          {title}
        </h3>
        {subtitle && (
          <p className="text-[11px]" style={{ color: theme.colors.textMuted }}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export function EcommerceBlockMarkup({
  block,
  theme,
  density = "rich",
  isMobile,
}: {
  block: EcommercePreviewBlockLike;
  theme: ThemeMapping;
  density?: VisualDensity;
  isMobile: boolean;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const [activeCat, setActiveCat] = useState("All");
  const [checkedCats, setCheckedCats] = useState<string[]>([
    "Audio",
    "Keyboards",
  ]);
  const [checkedBrands, setCheckedBrands] = useState<string[]>(["VoltGear"]);
  const [inStockOnly, setInStockOnly] = useState(true);
  const [maxPrice, setMaxPrice] = useState(260);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showAllGrid, setShowAllGrid] = useState(false);
  const [addedSku, setAddedSku] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<string[]>(["VG-ANC-01"]);
  const [activeTab, setActiveTab] = useState(0);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedColor, setSelectedColor] = useState(0);
  const [pdpQty, setPdpQty] = useState(1);
  const [bundleSelected, setBundleSelected] = useState<number[]>([0, 1]);
  const [hotspotIdx, setHotspotIdx] = useState(0);
  const [cartQtys, setCartQtys] = useState<number[]>([1, 2]);
  const [promoApplied, setPromoApplied] = useState(false);
  const [compareDiffOnly, setCompareDiffOnly] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(0);

  const type = block.type as EcommerceContentBlockType;
  const mode = (block.displayMode ?? "default") as EcommerceDisplayMode;

  const pillBox: React.CSSProperties = {
    backgroundColor: theme.colors.surfaceAlt,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: theme.shape.radiusBtn,
  };

  if (type === "ecom-announcement-bar") {
    return (
      <div
        className="px-5 py-2.5 flex flex-wrap items-center justify-center gap-3 text-[11px]"
        style={{
          backgroundColor: theme.colors.primary,
          color: theme.colors.onPrimary,
        }}
      >
        <span className="font-semibold">
          {mode === "promo-countdown"
            ? "⚡ Flash Sale ends in 04h : 28m : 19s — Up to 35% OFF"
            : "🚚 Free express shipping on orders over $120 · Use code:"}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setCopiedCode(true);
            setTimeout(() => setCopiedCode(false), 1400);
          }}
          className="px-2 py-0.5 rounded font-mono font-bold text-[10px] cursor-pointer"
          style={{
            backgroundColor: "rgba(0,0,0,0.22)",
            color: theme.colors.onPrimary,
            border: "1px solid rgba(255,255,255,0.3)",
          }}
        >
          {copiedCode ? "COPIED ✓" : "VOLT15"}
        </button>
      </div>
    );
  }

  if (type === "ecom-header") {
    return (
      <div
        className="px-6 py-3 flex items-center justify-between gap-4"
        style={{
          backgroundColor: theme.colors.surface,
          borderBottom: `1px solid ${theme.colors.border}`,
        }}
      >
        <div className="flex items-center gap-3 shrink-0">
          <span
            className="h-7 w-7 rounded flex items-center justify-center text-[12px] font-extrabold"
            style={{
              backgroundColor: theme.colors.primary,
              color: theme.colors.onPrimary,
            }}
          >
            V
          </span>
          <span className="text-[14px] font-bold">VoltGear</span>
          {!isMobile && mode !== "ecom-header-minimal" && (
            <span
              className="px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: theme.colors.primary,
                color: theme.colors.onPrimary,
                borderRadius: theme.shape.radiusBtn,
              }}
            >
              ☰ Catalog
            </span>
          )}
        </div>

        {!isMobile && mode === "ecom-header-minimal" ? (
          <div className="flex items-center gap-5 text-[12px] font-semibold">
            <span>Catalog</span>
            <span>Deals</span>
            <span>Cart</span>
          </div>
        ) : (
          !isMobile && (
            <div
              className="flex-1 max-w-[360px] flex items-center justify-between px-3 py-1.5 text-[11px]"
              style={{
                backgroundColor: theme.colors.bg,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.shape.radiusBtn,
                color: theme.colors.textMuted,
              }}
            >
              <span>🔍 Search products, brands, SKU...</span>
              <span className="font-mono text-[9px]">⌘K</span>
            </div>
          )
        )}

        <div className="flex items-center gap-2 shrink-0 text-[11px]">
          <span className="px-2 py-1" style={pillBox}>
            ♡ {wishlist.length}
          </span>
          <span
            className="px-2.5 py-1 font-bold"
            style={{
              backgroundColor: `${theme.colors.primary}20`,
              color: theme.colors.primary,
              border: `1px solid ${theme.colors.primary}45`,
              borderRadius: theme.shape.radiusBtn,
            }}
          >
            🛒 3 · $428
          </span>
        </div>
      </div>
    );
  }

  if (type === "ecom-hero") {
    const slides = [
      {
        tag: "Autumn Drop · -20%",
        title: "Precision Audio & Desk Setup Essentials",
        desc: "Studio-grade wireless acoustics and CNC-milled mechanical keyboards.",
        cta: "Shop Collection",
      },
      {
        tag: "New Arrival",
        title: "Alu75 Gasket Mechanical Keyboard",
        desc: "Hot-swap switches, wireless 2.4GHz and 120h battery.",
        cta: "Explore Keyboards",
      },
      {
        tag: "Bundle Deal",
        title: "Save $60 on Complete Desk Bundles",
        desc: "Pair any headphones with our Thunderbolt dock.",
        cta: "View Bundles",
      },
    ];
    const cur = slides[heroSlide % slides.length];

    if (mode === "hero-slider-collection") {
      return (
        <div
          className="relative overflow-hidden px-7 py-8"
          style={{ backgroundColor: "#0c1220", color: "#ffffff" }}
        >
          <img
            src={`/demo/demo-${(heroSlide % 3) + 1}.webp`}
            alt={cur.title}
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="relative z-10 max-w-[560px] space-y-3">
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
              style={{
                backgroundColor: theme.colors.primary,
                color: theme.colors.onPrimary,
              }}
            >
              {cur.tag}
            </span>
            <h3
              className="text-[24px] font-extrabold leading-tight"
              style={{ fontFamily: theme.typography.fontDisplay }}
            >
              {cur.title}
            </h3>
            <p className="text-[12px] text-slate-300">{cur.desc}</p>
            <div className="flex items-center justify-between pt-2">
              <Btn theme={theme} label={`${cur.cta} →`} small />
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHeroSlide(i);
                    }}
                    className="h-2 rounded-full cursor-pointer"
                    style={{
                      width: heroSlide % 3 === i ? 20 : 8,
                      backgroundColor:
                        heroSlide % 3 === i
                          ? theme.colors.primary
                          : "rgba(255,255,255,0.35)",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (mode === "hero-full-editorial") {
      return (
        <div
          className="relative overflow-hidden px-7 py-10"
          style={{ backgroundColor: "#0c1220", color: "#ffffff" }}
        >
          <img
            src="/demo/poster-1.webp"
            alt="Lookbook Campaign"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10 max-w-[580px] space-y-3">
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
              style={{
                backgroundColor: theme.colors.primary,
                color: theme.colors.onPrimary,
              }}
            >
              Lookbook 2026
            </span>
            <h3
              className="text-[28px] font-extrabold leading-tight"
              style={{ fontFamily: theme.typography.fontDisplay }}
            >
              Precision Audio & Desk Setup Essentials
            </h3>
            <p className="text-[12px] text-slate-300">
              Same-day dispatch, 2-year warranty, and 30-day risk-free returns.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Btn theme={theme} label="Explore Collection →" small />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="px-7 py-7">
        <div
          className={`grid gap-6 items-center ${
            isMobile ? "grid-cols-1" : "grid-cols-12"
          }`}
        >
          <div className={`${isMobile ? "" : "col-span-7"} space-y-3.5`}>
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
              style={{
                backgroundColor: `${theme.colors.primary}20`,
                color: theme.colors.primary,
              }}
            >
              Seasonal Collection · Free Shipping $120+
            </span>
            <h3
              className="text-[26px] font-extrabold leading-tight"
              style={{ fontFamily: theme.typography.fontDisplay }}
            >
              Precision Audio & Desk Setup Essentials
            </h3>
            <p className="text-[12px]" style={{ color: theme.colors.textMuted }}>
              Same-day dispatch, 2-year warranty, and 30-day risk-free returns.
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn theme={theme} label="Shop Catalog →" small />
              <Btn theme={theme} label="Flash Deals" secondary small />
            </div>
          </div>

          <Card
            theme={theme}
            active
            className={`${isMobile ? "" : "col-span-5"} overflow-hidden`}
          >
            <div className="relative h-28 overflow-hidden">
              <img
                src="/demo/demo-1.webp"
                alt="Featured Product"
                className="w-full h-full object-cover"
              />
              <span
                className="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-mono font-bold"
                style={{
                  backgroundColor: theme.colors.primary,
                  color: theme.colors.onPrimary,
                }}
              >
                DEAL OF THE DAY · -17%
              </span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[12px] font-bold">
                  Studio ANC Headphones
                </div>
                <div className="flex items-center gap-1.5 text-[12px]">
                  <span
                    className="font-extrabold"
                    style={{ color: theme.colors.primary }}
                  >
                    $249
                  </span>
                  <span
                    className="line-through text-[10px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    $299
                  </span>
                </div>
              </div>
              <Btn theme={theme} label="Add" small />
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (type === "ecom-category-grid") {
    const cats = [
      ["Headphones", "42 items", "/demo/demo-1.webp"],
      ["Keyboards", "28 items", "/demo/demo-2.webp"],
      ["USB-C Docks", "19 items", "/demo/demo-3.webp"],
      ["Desk Lamps", "14 items", "/demo/demo-4.webp"],
    ];
    return (
      <div className="px-7 py-6">
        <EcomSectionHeader
          theme={theme}
          eyebrow="Departments"
          title="Shop by Category"
        />
        {mode === "category-pills" ? (
          <div className="flex flex-wrap gap-2">
            {cats.map(([name, cnt], idx) => (
              <span
                key={name}
                className="px-3 py-1.5 text-[11px] font-semibold flex items-center gap-1.5"
                style={{
                  backgroundColor:
                    idx === 0 ? theme.colors.primary : theme.colors.surface,
                  color: idx === 0 ? theme.colors.onPrimary : theme.colors.text,
                  border: `1px solid ${theme.colors.border}`,
                  borderRadius: theme.shape.radiusBtn,
                }}
              >
                <span>{name}</span>
                <span className="opacity-70 font-mono text-[10px]">{cnt}</span>
              </span>
            ))}
          </div>
        ) : mode === "category-bento" ? (
          <div
            className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {cats.map(([name, cnt, img], idx) => (
              <Card
                key={name}
                theme={theme}
                className={`overflow-hidden ${
                  !isMobile && idx === 0 ? "col-span-2" : ""
                }`}
              >
                <div className="h-24 overflow-hidden">
                  <img
                    src={img}
                    alt={name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2.5 flex items-center justify-between">
                  <span className="text-[12px] font-bold">{name}</span>
                  <span
                    className="text-[10px] font-mono"
                    style={{ color: theme.colors.primary }}
                  >
                    {cnt}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div
            className={`grid gap-3 ${isMobile ? "grid-cols-2" : "grid-cols-4"}`}
          >
            {cats.map(([name, cnt, img]) => (
              <Card key={name} theme={theme} className="overflow-hidden">
                <div className="h-20 overflow-hidden">
                  <img
                    src={img}
                    alt={name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2.5 flex items-center justify-between">
                  <span className="text-[12px] font-bold">{name}</span>
                  <span
                    className="text-[10px] font-mono"
                    style={{ color: theme.colors.primary }}
                  >
                    {cnt}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (type === "ecom-category-sidebar") {
    const tree = [
      ["All Products", 124],
      ["Wireless Audio", 42],
      ["Mechanical Keyboards", 28],
      ["Thunderbolt Docks", 19],
      ["Monitor Lighting", 14],
      ["Desk Mats & Stands", 21],
    ] as const;
    return (
      <div className="px-6 py-5">
        <Card theme={theme} className="p-3.5 space-y-1.5 max-w-[300px] mx-auto">
          <div
            className="text-[10px] font-mono font-bold uppercase pb-1.5 mb-1"
            style={{
              borderBottom: `1px solid ${theme.colors.border}`,
              color: theme.colors.primary,
            }}
          >
            Categories
          </div>
          {tree.map(([name, cnt]) => {
            const act =
              activeCat === name ||
              (activeCat === "All" && name === "All Products");
            return (
              <button
                key={name}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveCat(name);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[11px] cursor-pointer"
                style={{
                  backgroundColor: act
                    ? `${theme.colors.primary}20`
                    : "transparent",
                  color: act ? theme.colors.primary : theme.colors.text,
                  fontWeight: act ? 700 : 500,
                }}
              >
                <span>{name}</span>
                <span className="font-mono text-[10px] opacity-70">{cnt}</span>
              </button>
            );
          })}
        </Card>
      </div>
    );
  }

  if (type === "ecom-catalog-toolbar") {
    return (
      <div className="px-7 py-4 space-y-3">
        <div
          className="text-[10px] font-mono flex items-center gap-1.5"
          style={{ color: theme.colors.textMuted }}
        >
          <span>Home</span>
          <span>›</span>
          <span>Electronics</span>
          <span>›</span>
          <span style={{ color: theme.colors.primary, fontWeight: 700 }}>
            Audio & Keyboards
          </span>
        </div>

        {mode !== "toolbar-breadcrumbs-only" && (
          <Card
            theme={theme}
            className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold mr-1">
                Showing 48 items
              </span>
              {checkedCats.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCheckedCats((prev) => prev.filter((x) => x !== c));
                  }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-mono cursor-pointer"
                  style={{
                    backgroundColor: `${theme.colors.primary}20`,
                    color: theme.colors.primary,
                  }}
                >
                  {c} ✕
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="px-2 py-1" style={pillBox}>
                Sort: Popular ▾
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setViewMode((v) => (v === "grid" ? "list" : "grid"));
                }}
                className="px-2 py-1 font-mono cursor-pointer"
                style={pillBox}
              >
                {viewMode === "grid" ? "⊞ Grid" : "☰ List"}
              </button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  if (type === "ecom-filter-sidebar") {
    const catList = [
      ["Audio", 42],
      ["Keyboards", 28],
      ["Accessories", 19],
      ["Lighting", 14],
    ] as const;
    const brandList = [
      ["VoltGear", 34],
      ["KeyCraft", 21],
      ["LumenDesk", 12],
    ] as const;

    const toggleCat = (cat: string) =>
      setCheckedCats((prev) =>
        prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat],
      );
    const toggleBrand = (br: string) =>
      setCheckedBrands((prev) =>
        prev.includes(br) ? prev.filter((x) => x !== br) : [...prev, br],
      );

    return (
      <div className="px-6 py-5">
        <Card theme={theme} className="p-4 space-y-3.5 max-w-[300px] mx-auto">
          <div
            className="flex items-center justify-between pb-2 border-b"
            style={{ borderColor: theme.colors.border }}
          >
            <span className="text-[12px] font-bold">Filters</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCheckedCats([]);
                setCheckedBrands([]);
                setMaxPrice(300);
              }}
              className="text-[10px] font-mono cursor-pointer"
              style={{ color: theme.colors.primary }}
            >
              Reset all
            </button>
          </div>

          <div className="space-y-1.5">
            <div
              className="text-[10px] font-mono font-bold uppercase"
              style={{ color: theme.colors.textMuted }}
            >
              Categories
            </div>
            {catList.map(([name, cnt]) => {
              const checked = checkedCats.includes(name);
              return (
                <label
                  key={name}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-between text-[11px] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCat(name)}
                      className="accent-indigo-500"
                    />
                    <span className={checked ? "font-semibold" : ""}>
                      {name}
                    </span>
                  </span>
                  <span
                    className="font-mono text-[10px]"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {cnt}
                  </span>
                </label>
              );
            })}
          </div>

          <div
            className="space-y-1.5 pt-2 border-t"
            style={{ borderColor: theme.colors.border }}
          >
            <div className="flex justify-between text-[10px] font-mono font-bold">
              <span>MAX PRICE</span>
              <span style={{ color: theme.colors.primary }}>${maxPrice}</span>
            </div>
            <input
              type="range"
              min={50}
              max={350}
              step={10}
              value={maxPrice}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </div>

          <div
            className="space-y-1.5 pt-2 border-t"
            style={{ borderColor: theme.colors.border }}
          >
            <div
              className="text-[10px] font-mono font-bold uppercase"
              style={{ color: theme.colors.textMuted }}
            >
              Brands
            </div>
            {brandList.map(([br, cnt]) => (
              <label
                key={br}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center justify-between text-[11px] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checkedBrands.includes(br)}
                    onChange={() => toggleBrand(br)}
                    className="accent-indigo-500"
                  />
                  <span>{br}</span>
                </span>
                <span
                  className="font-mono text-[10px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {cnt}
                </span>
              </label>
            ))}
          </div>

          <label
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between pt-2 border-t text-[11px] font-semibold cursor-pointer"
            style={{ borderColor: theme.colors.border }}
          >
            <span>In Stock Only</span>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-indigo-500"
            />
          </label>
        </Card>
      </div>
    );
  }

  if (type === "ecom-top-filter-bar" || type === "ecom-filter-drawer-bar") {
    return (
      <div className="px-7 py-4">
        <Card
          theme={theme}
          className="p-3 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {type === "ecom-filter-drawer-bar" && (
              <span
                className="px-2.5 py-1 text-[11px] font-bold"
                style={{
                  backgroundColor: theme.colors.primary,
                  color: theme.colors.onPrimary,
                  borderRadius: theme.shape.radiusBtn,
                }}
              >
                ⚙ Filters ({checkedCats.length})
              </span>
            )}
            {["All", "Audio", "Keyboards", "Accessories"].map((cat) => {
              const act = activeCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveCat(cat);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: act
                      ? theme.colors.primary
                      : theme.colors.surfaceAlt,
                    color: act ? theme.colors.onPrimary : theme.colors.text,
                    borderRadius: theme.shape.radiusBtn,
                  }}
                >
                  {cat}
                </button>
              );
            })}
            <span className="px-2.5 py-1 text-[11px]" style={pillBox}>
              Price ≤ ${maxPrice} ▾
            </span>
          </div>
          <span className="px-2.5 py-1 text-[11px]" style={pillBox}>
            Sort: Best Match ▾
          </span>
        </Card>
      </div>
    );
  }

  if (
    type === "ecom-product-grid" ||
    type === "ecom-product-carousel" ||
    type === "ecom-product-tabs"
  ) {
    const isLoadMore = mode === "grid-load-more";
    const visibleCount = isLoadMore
      ? showAllGrid
        ? 6
        : 3
      : mode === "grid-2col-editorial"
        ? 2
        : mode === "grid-4col-compact"
          ? 4
          : 3;
    const colsClass = isMobile
      ? "grid-cols-1"
      : mode === "grid-4col-compact"
        ? "grid-cols-4"
        : mode === "grid-2col-editorial"
          ? "grid-cols-2"
          : "grid-cols-3";

    return (
      <div className="px-7 py-6">
        <EcomSectionHeader
          theme={theme}
          eyebrow={
            type === "ecom-product-carousel"
              ? mode === "carousel-recently-viewed"
                ? "History"
                : "Bestsellers Shelf"
              : type === "ecom-product-tabs"
                ? "Curated Collections"
                : "Catalog Grid"
          }
          title={
            type === "ecom-product-carousel"
              ? mode === "carousel-recently-viewed"
                ? "Recently Viewed Products"
                : "Trending Products This Week"
              : "Shop Featured Gear"
          }
        />
        {type === "ecom-product-tabs" && (
          <div className="flex gap-2 mb-4">
            {["Bestsellers", "New Arrivals", "On Sale"].map((tab, i) => (
              <button
                key={tab}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab(i);
                }}
                className="px-3 py-1 text-[11px] font-bold cursor-pointer"
                style={{
                  backgroundColor:
                    activeTab === i
                      ? theme.colors.primary
                      : theme.colors.surface,
                  color:
                    activeTab === i
                      ? theme.colors.onPrimary
                      : theme.colors.text,
                  border: `1px solid ${theme.colors.border}`,
                  borderRadius: theme.shape.radiusBtn,
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        )}
        <div className={`grid gap-3.5 ${colsClass}`}>
          {SAMPLE_PRODUCTS.slice(0, visibleCount).map((p) => {
            const isAdded = addedSku === p.sku;
            const isWished = wishlist.includes(p.sku);
            return (
              <Card
                key={p.sku}
                theme={theme}
                className="overflow-hidden flex flex-col"
              >
                <div className="relative h-24 overflow-hidden">
                  <img
                    src={p.img}
                    alt={p.title}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold"
                    style={{
                      backgroundColor: theme.colors.primary,
                      color: theme.colors.onPrimary,
                    }}
                  >
                    {p.discount}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setWishlist((prev) =>
                        prev.includes(p.sku)
                          ? prev.filter((x) => x !== p.sku)
                          : [...prev, p.sku],
                      );
                    }}
                    className="absolute top-2 right-2 h-6 w-6 rounded-full flex items-center justify-center text-[11px] cursor-pointer"
                    style={{
                      backgroundColor: "rgba(0,0,0,0.55)",
                      color: isWished ? "#f43f5e" : "#ffffff",
                    }}
                  >
                    {isWished ? "♥" : "♡"}
                  </button>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div
                      className="flex justify-between text-[9px] font-mono"
                      style={{ color: theme.colors.textMuted }}
                    >
                      <span>{p.brand}</span>
                      <span>
                        ★ {p.rating} ({p.reviews})
                      </span>
                    </div>
                    <div className="text-[12px] font-bold leading-snug">
                      {p.title}
                    </div>
                    {density !== "clean" && (
                      <div className="flex gap-1 pt-0.5">
                        {p.colors.map((c) => (
                          <span
                            key={c}
                            className="h-2.5 w-2.5 rounded-full border border-white/25"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <div
                    className="pt-2 flex items-center justify-between gap-2 border-t"
                    style={{ borderColor: theme.colors.border }}
                  >
                    <div className="flex items-baseline gap-1">
                      <span
                        className="text-[14px] font-extrabold"
                        style={{ color: theme.colors.primary }}
                      >
                        ${p.price}
                      </span>
                      {p.oldPrice && (
                        <span
                          className="text-[10px] line-through"
                          style={{ color: theme.colors.textMuted }}
                        >
                          ${p.oldPrice}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAddedSku(p.sku);
                        setTimeout(() => setAddedSku(null), 1200);
                      }}
                      className="px-2.5 py-1 text-[10px] font-bold cursor-pointer"
                      style={{
                        backgroundColor: isAdded
                          ? theme.colors.success
                          : theme.colors.primary,
                        color: theme.colors.onPrimary,
                        borderRadius: theme.shape.radiusBtn,
                      }}
                    >
                      {isAdded ? "Added ✓" : "+ Cart"}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
        {isLoadMore && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowAllGrid((v) => !v);
              }}
              className="px-4 py-1.5 text-[11px] font-mono font-bold cursor-pointer"
              style={{
                backgroundColor: theme.colors.primary,
                color: theme.colors.onPrimary,
                borderRadius: theme.shape.radiusBtn,
              }}
            >
              {showAllGrid ? "Show Less ↑" : "Load More Products (+3) ↓"}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (type === "ecom-product-list") {
    const isSpecCards = mode === "list-spec-cards";
    return (
      <div className="px-7 py-6 space-y-3">
        <EcomSectionHeader
          theme={theme}
          eyebrow={isSpecCards ? "Spec Cards View" : "B2B List View"}
          title={isSpecCards ? "Detailed Spec Catalog" : "Quick-Order SKU Catalog"}
        />
        {SAMPLE_PRODUCTS.slice(0, 3).map((p) => (
          <Card
            key={p.sku}
            theme={theme}
            className="p-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 flex-1 min-w-[200px]">
              <img
                src={p.img}
                alt={p.title}
                className="h-12 w-12 rounded object-cover shrink-0"
              />
              <div className="space-y-1">
                <div
                  className="text-[9px] font-mono"
                  style={{ color: theme.colors.primary }}
                >
                  SKU: {p.sku} · {p.stock}
                </div>
                <div className="text-[12px] font-bold">{p.title}</div>
                {isSpecCards && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {p.specs.map((sp) => (
                      <span
                        key={sp}
                        className="px-1.5 py-0.5 text-[9px] font-mono"
                        style={pillBox}
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-extrabold">${p.price}</span>
              <span className="px-2 py-1 text-[10px] font-mono" style={pillBox}>
                − 1 +
              </span>
              <Btn theme={theme} label="Add" small />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (type === "ecom-bento-showcase") {
    const isFive = mode === "bento-mosaic-5";
    return (
      <div className="px-7 py-6">
        <EcomSectionHeader
          theme={theme}
          eyebrow="Collections"
          title="Curated Storefront Bento"
        />
        <div
          className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <Card
            theme={theme}
            active
            className={`${isMobile ? "" : "col-span-7"} overflow-hidden`}
          >
            <div className="h-32 overflow-hidden">
              <img
                src="/demo/demo-1.webp"
                alt="Flagship"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex items-center justify-between">
              <div>
                <div
                  className="text-[10px] font-mono font-bold"
                  style={{ color: theme.colors.primary }}
                >
                  FLAGSHIP SERIES
                </div>
                <div className="text-[15px] font-bold">Studio Audio Lineup</div>
              </div>
              <Btn theme={theme} label="Shop →" small />
            </div>
          </Card>
          <div
            className={`${isMobile ? "" : "col-span-5"} flex flex-col gap-3`}
          >
            <Card
              theme={theme}
              className="p-4 flex-1 flex items-center justify-between"
            >
              <div>
                <div
                  className="text-[10px] font-mono"
                  style={{ color: theme.colors.primary }}
                >
                  UP TO -25%
                </div>
                <div className="text-[13px] font-bold">
                  Mechanical Keyboards
                </div>
              </div>
              <span className="text-[12px]">→</span>
            </Card>
            <Card
              theme={theme}
              className="p-4 flex-1 flex items-center justify-between"
            >
              <div>
                <div
                  className="text-[10px] font-mono"
                  style={{ color: theme.colors.primary }}
                >
                  NEW IN
                </div>
                <div className="text-[13px] font-bold">Thunderbolt Docks</div>
              </div>
              <span className="text-[12px]">→</span>
            </Card>
            {isFive && (
              <div className="grid grid-cols-2 gap-3">
                <Card theme={theme} className="p-3">
                  <div className="text-[11px] font-bold">Light Bars</div>
                </Card>
                <Card theme={theme} className="p-3">
                  <div className="text-[11px] font-bold">Desk Mats</div>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (type === "ecom-promo-banner") {
    return (
      <div className="px-7 py-5">
        <Card
          theme={theme}
          active
          className="p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <span
              className="text-[10px] font-mono font-bold"
              style={{ color: theme.colors.primary }}
            >
              MEMBER EXCLUSIVE · CODE: SAVE20
            </span>
            <div className="text-[16px] font-extrabold">
              Extra 20% off orders over $250
            </div>
          </div>
          <Btn
            theme={theme}
            label={
              mode === "banner-coupon-card"
                ? "Copy SAVE20 & Shop →"
                : "Apply & Shop →"
            }
            small
          />
        </Card>
      </div>
    );
  }

  if (type === "ecom-flash-deals") {
    return (
      <div className="px-7 py-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-mono font-bold text-rose-400">
              ⚡ FLASH DEALS
            </span>
            <h3 className="text-[18px] font-extrabold">
              Limited-Time Markdowns
            </h3>
          </div>
          <div className="flex gap-1.5 font-mono text-[11px]">
            {["04h", "28m", "19s"].map((t) => (
              <span key={t} className="px-2 py-1 font-bold" style={pillBox}>
                {t}
              </span>
            ))}
          </div>
        </div>
        <div
          className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {SAMPLE_PRODUCTS.slice(0, 3).map((p) => (
            <Card key={p.sku} theme={theme} className="p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-rose-400 font-bold">{p.discount}</span>
                <span style={{ color: theme.colors.textMuted }}>{p.stock}</span>
              </div>
              <div className="text-[12px] font-bold">{p.title}</div>
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: theme.colors.border }}
              >
                <div className="h-full w-3/4 rounded-full bg-rose-500" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span
                  className="text-[13px] font-extrabold"
                  style={{ color: theme.colors.primary }}
                >
                  ${p.price}
                </span>
                <Btn theme={theme} label="Grab Deal" small />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (type === "ecom-bundle-offer") {
    const bundleItems = SAMPLE_PRODUCTS.slice(0, 3);
    const totalRaw = bundleItems
      .filter((_, idx) => bundleSelected.includes(idx))
      .reduce((acc, p) => acc + p.price, 0);
    const discounted = Math.round(totalRaw * 0.85);
    const saved = totalRaw - discounted;

    return (
      <div className="px-7 py-6">
        <EcomSectionHeader
          theme={theme}
          eyebrow="Frequently Bought Together"
          title="Build Your Desk Bundle & Save 15%"
        />
        <div
          className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <div className={`${isMobile ? "" : "col-span-8"} space-y-2`}>
            {bundleItems.map((p, idx) => {
              const checked = bundleSelected.includes(idx);
              return (
                <label
                  key={p.sku}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer"
                  style={{
                    backgroundColor: theme.colors.surface,
                    borderColor: checked
                      ? theme.colors.primary
                      : theme.colors.border,
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setBundleSelected((prev) =>
                          prev.includes(idx)
                            ? prev.filter((x) => x !== idx)
                            : [...prev, idx],
                        )
                      }
                      className="accent-indigo-500"
                    />
                    <span className="text-[12px] font-bold">{p.title}</span>
                  </div>
                  <span className="text-[12px] font-mono font-bold">
                    ${p.price}
                  </span>
                </label>
              );
            })}
          </div>
          <Card
            theme={theme}
            active
            className={`${isMobile ? "" : "col-span-4"} p-4 flex flex-col justify-between gap-3`}
          >
            <div>
              <div
                className="text-[10px] font-mono"
                style={{ color: theme.colors.textMuted }}
              >
                BUNDLE TOTAL ({bundleSelected.length} items)
              </div>
              <div
                className="text-[24px] font-extrabold"
                style={{ color: theme.colors.primary }}
              >
                ${discounted}
              </div>
              <div className="text-[11px] font-semibold text-emerald-400">
                You save ${saved} (15%)
              </div>
            </div>
            <Btn theme={theme} label="Add Bundle to Cart" small />
          </Card>
        </div>
      </div>
    );
  }

  if (type === "ecom-lookbook-media") {
    const spots = [
      { top: "28%", left: "32%", item: SAMPLE_PRODUCTS[0] },
      { top: "58%", left: "64%", item: SAMPLE_PRODUCTS[1] },
    ];
    const activeItem = spots[hotspotIdx % spots.length].item;
    return (
      <div className="px-7 py-6 space-y-3">
        <div
          className="relative h-48 rounded-xl overflow-hidden border"
          style={{ borderColor: theme.colors.border }}
        >
          <img
            src="/demo/demo-1.webp"
            alt="Lookbook"
            className="w-full h-full object-cover"
          />
          {spots.map((sp, idx) => (
            <button
              key={sp.item.sku}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHotspotIdx(idx);
              }}
              className="absolute h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shadow-lg cursor-pointer"
              style={{
                top: sp.top,
                left: sp.left,
                backgroundColor:
                  hotspotIdx === idx ? theme.colors.primary : "#ffffff",
                color: hotspotIdx === idx ? theme.colors.onPrimary : "#0f172a",
              }}
            >
              +
            </button>
          ))}
        </div>
        <Card
          theme={theme}
          className="p-3 flex items-center justify-between gap-2"
        >
          <div>
            <div className="text-[12px] font-bold">{activeItem.title}</div>
            <div
              className="text-[11px]"
              style={{ color: theme.colors.primary }}
            >
              ${activeItem.price}
            </div>
          </div>
          <Btn theme={theme} label="Shop Item" small />
        </Card>
      </div>
    );
  }

  if (type === "ecom-trust-badges") {
    return (
      <div className="px-7 py-6">
        <div
          className={`grid gap-3 ${isMobile ? "grid-cols-2" : "grid-cols-4"}`}
        >
          {[
            ["🚚", "Same-Day Dispatch", "Free shipping over $120"],
            ["🛡️", "2-Year Warranty", "Full hardware replacement"],
            ["↩️", "30-Day Returns", "No-questions-asked pickup"],
            ["🔒", "Encrypted Checkout", "Apple Pay, Visa & Klarna"],
          ].map(([ic, t, d]) => (
            <Card key={t} theme={theme} className="p-3.5 space-y-1">
              <div className="text-[16px]">{ic}</div>
              <div className="text-[12px] font-bold">{t}</div>
              <div
                className="text-[10px]"
                style={{ color: theme.colors.textMuted }}
              >
                {d}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (type === "ecom-newsletter") {
    return (
      <div className="px-7 py-6">
        <Card
          theme={theme}
          active
          className="p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <div className="text-[15px] font-extrabold">
              Unlock 10% Off Your First Order
            </div>
            <div
              className="text-[11px]"
              style={{ color: theme.colors.textMuted }}
            >
              Early access to limited drops and restock alerts.
            </div>
          </div>
          <div className="flex gap-2 flex-1 max-w-[340px]">
            <span
              className="flex-1 px-3 py-2 text-[11px] rounded"
              style={{
                backgroundColor: theme.colors.bg,
                border: `1px solid ${theme.colors.border}`,
                color: theme.colors.textMuted,
              }}
            >
              you@domain.com
            </span>
            <Btn theme={theme} label="Get -10%" small />
          </div>
        </Card>
      </div>
    );
  }

  if (type === "ecom-product-gallery") {
    const imgs = [
      "/demo/demo-1.webp",
      "/demo/demo-2.webp",
      "/demo/demo-3.webp",
      "/demo/demo-4.webp",
    ];
    if (mode === "pdp-gallery-2x2") {
      return (
        <div className="px-6 py-5 grid grid-cols-2 gap-2.5">
          {imgs.map((src, i) => (
            <div
              key={src}
              className="h-28 rounded-lg overflow-hidden border"
              style={{ borderColor: theme.colors.border }}
            >
              <img
                src={src}
                alt={`View ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="px-6 py-5 space-y-2.5">
        <div
          className="h-44 rounded-xl overflow-hidden border"
          style={{ borderColor: theme.colors.border }}
        >
          <img
            src={imgs[activeGalleryIdx % imgs.length]}
            alt="Product main"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {imgs.map((src, idx) => (
            <button
              key={src}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveGalleryIdx(idx);
              }}
              className="h-12 rounded-lg overflow-hidden border-2 cursor-pointer"
              style={{
                borderColor:
                  activeGalleryIdx === idx
                    ? theme.colors.primary
                    : theme.colors.border,
              }}
            >
              <img
                src={src}
                alt={`Thumb ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (type === "ecom-product-buybox" || type === "ecom-product-detail") {
    const prod = SAMPLE_PRODUCTS[0];
    return (
      <div className="px-6 py-5">
        <Card
          theme={theme}
          active
          className="p-5 space-y-3.5 max-w-[440px] mx-auto"
        >
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span style={{ color: theme.colors.primary }}>
              {prod.brand} · SKU {prod.sku}
            </span>
            <span className="text-amber-400">
              ★ {prod.rating} ({prod.reviews})
            </span>
          </div>
          <div className="text-[18px] font-extrabold leading-tight">
            {prod.title}
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className="text-[24px] font-extrabold"
              style={{ color: theme.colors.primary }}
            >
              ${prod.price * pdpQty}
            </span>
            <span
              className="text-[12px] line-through"
              style={{ color: theme.colors.textMuted }}
            >
              ${(prod.oldPrice || 299) * pdpQty}
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
              {prod.stock}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="text-[11px]"
              style={{ color: theme.colors.textMuted }}
            >
              Color:
            </span>
            {prod.colors.map((c, idx) => (
              <button
                key={c}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedColor(idx);
                }}
                className="h-5 w-5 rounded-full border-2 cursor-pointer"
                style={{
                  backgroundColor: c,
                  borderColor:
                    selectedColor === idx
                      ? theme.colors.primary
                      : "transparent",
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className="text-[11px] mr-1"
              style={{ color: theme.colors.textMuted }}
            >
              Edition:
            </span>
            {["Standard", "Pro", "Studio"].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSize(sz);
                }}
                className="px-2.5 py-1 text-[10px] font-bold cursor-pointer"
                style={{
                  backgroundColor:
                    selectedSize === sz
                      ? theme.colors.primary
                      : theme.colors.surfaceAlt,
                  color:
                    selectedSize === sz
                      ? theme.colors.onPrimary
                      : theme.colors.text,
                  borderRadius: theme.shape.radiusBtn,
                }}
              >
                {sz}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <div
              className="flex items-center rounded border"
              style={{ borderColor: theme.colors.border }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPdpQty((q) => Math.max(1, q - 1));
                }}
                className="px-2.5 py-1.5 text-[12px] cursor-pointer"
              >
                −
              </button>
              <span className="px-2 text-[12px] font-mono font-bold">
                {pdpQty}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPdpQty((q) => q + 1);
                }}
                className="px-2.5 py-1.5 text-[12px] cursor-pointer"
              >
                +
              </button>
            </div>
            <div className="flex-1">
              <Btn theme={theme} label="Add to Cart" />
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (
    type === "ecom-product-specs-tabs" ||
    type === "ecom-product-specs-inline"
  ) {
    const specs = [
      ["Driver Unit", "40mm Custom Beryllium"],
      ["Active Noise Canceling", "Hybrid -45dB Adaptive"],
      ["Battery Life", "60 Hours (ANC Off) / 42h (ANC On)"],
      ["Connectivity", "Bluetooth 5.4, USB-C Lossless, 3.5mm"],
    ];
    return (
      <div className="px-7 py-6 space-y-3">
        {type === "ecom-product-specs-tabs" && (
          <div className="flex gap-2">
            {["Specifications", "In the Box", "Shipping & Returns"].map(
              (t, i) => (
                <button
                  key={t}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTab(i);
                  }}
                  className="px-3 py-1 text-[11px] font-bold cursor-pointer"
                  style={{
                    backgroundColor:
                      activeTab === i
                        ? theme.colors.primary
                        : theme.colors.surface,
                    color:
                      activeTab === i
                        ? theme.colors.onPrimary
                        : theme.colors.text,
                    border: `1px solid ${theme.colors.border}`,
                    borderRadius: theme.shape.radiusBtn,
                  }}
                >
                  {t}
                </button>
              ),
            )}
          </div>
        )}
        <Card theme={theme} className="overflow-hidden">
          {specs.map(([k, v], idx) => (
            <div
              key={k}
              className="grid grid-cols-12 gap-2 px-4 py-2.5 text-[11px]"
              style={{
                backgroundColor:
                  idx % 2 === 0
                    ? theme.colors.surfaceAlt
                    : theme.colors.surface,
                borderBottom: `1px solid ${theme.colors.border}`,
              }}
            >
              <span
                className="col-span-5 font-semibold"
                style={{ color: theme.colors.textMuted }}
              >
                {k}
              </span>
              <span className="col-span-7 font-bold">{v}</span>
            </div>
          ))}
        </Card>
      </div>
    );
  }

  if (type === "ecom-product-reviews") {
    return (
      <div className="px-7 py-6">
        <EcomSectionHeader
          theme={theme}
          eyebrow="Verified Buyers"
          title="Customer Reviews (4.9 ★)"
        />
        <div
          className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <Card
            theme={theme}
            className={`${isMobile ? "" : "col-span-4"} p-4 space-y-2`}
          >
            <div
              className="text-[28px] font-extrabold"
              style={{ color: theme.colors.primary }}
            >
              4.9 ★
            </div>
            <div
              className="text-[11px]"
              style={{ color: theme.colors.textMuted }}
            >
              Based on 184 verified orders
            </div>
            {[
              ["5 ★", "84%"],
              ["4 ★", "12%"],
              ["3 ★", "3%"],
            ].map(([stars, pct]) => (
              <div
                key={stars}
                className="flex items-center gap-2 text-[10px] font-mono"
              >
                <span>{stars}</span>
                <div
                  className="flex-1 h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: theme.colors.border }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: pct,
                      backgroundColor: theme.colors.primary,
                    }}
                  />
                </div>
                <span>{pct}</span>
              </div>
            ))}
          </Card>
          <div className={`${isMobile ? "" : "col-span-8"} space-y-2.5`}>
            {[
              [
                "Daniel K.",
                "Verified Buyer · Matte Black",
                "Best noise cancellation I have used on flights, and the USB-C DAC mode sounds crystal clear.",
              ],
              [
                "Miriam S.",
                "Verified Buyer · Indigo",
                "Battery easily lasts an entire work week without charging.",
              ],
            ].map(([author, meta, text]) => (
              <Card key={author} theme={theme} className="p-3.5 space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="font-bold">{author}</span>
                  <span className="text-amber-400">★★★★★</span>
                </div>
                <div
                  className="text-[9px] font-mono"
                  style={{ color: theme.colors.primary }}
                >
                  {meta}
                </div>
                <p
                  className="text-[11px]"
                  style={{ color: theme.colors.textMuted }}
                >
                  {text}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (type === "ecom-mini-cart-rail" || type === "ecom-cart-items") {
    const items = SAMPLE_PRODUCTS.slice(0, 2);
    const total = items.reduce(
      (sum, it, i) => sum + it.price * (cartQtys[i] ?? 1),
      0,
    );
    return (
      <div className="px-6 py-5 space-y-2.5">
        <div className="flex items-center justify-between text-[12px] font-bold">
          <span>Shopping Cart ({cartQtys.reduce((a, b) => a + b, 0)})</span>
          <span className="font-mono" style={{ color: theme.colors.primary }}>
            ${total}
          </span>
        </div>
        {items.map((p, idx) => (
          <Card
            key={p.sku}
            theme={theme}
            className="p-3 flex items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={p.img}
                alt={p.title}
                className="h-11 w-11 rounded object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold truncate">{p.title}</div>
                <div
                  className="text-[10px] font-mono"
                  style={{ color: theme.colors.primary }}
                >
                  ${p.price}
                </div>
              </div>
            </div>
            <div
              className="flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px]"
              style={{ borderColor: theme.colors.border }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCartQtys((q) =>
                    q.map((val, i) => (i === idx ? Math.max(1, val - 1) : val)),
                  );
                }}
                className="px-1 cursor-pointer"
              >
                −
              </button>
              <span className="font-mono font-bold">{cartQtys[idx]}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCartQtys((q) =>
                    q.map((val, i) => (i === idx ? val + 1 : val)),
                  );
                }}
                className="px-1 cursor-pointer"
              >
                +
              </button>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (type === "ecom-order-summary") {
    const subtotal = 607;
    const discount = promoApplied ? 61 : 0;
    const finalTotal = subtotal - discount;
    return (
      <div className="px-6 py-5">
        <Card
          theme={theme}
          active
          className="p-4 space-y-3 max-w-[360px] mx-auto"
        >
          <div className="text-[14px] font-bold">Order Summary</div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span style={{ color: theme.colors.textMuted }}>
                Subtotal (3 items)
              </span>
              <span>${subtotal}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: theme.colors.textMuted }}>Shipping</span>
              <span className="text-emerald-400 font-semibold">Free</span>
            </div>
            {promoApplied && (
              <div className="flex justify-between text-emerald-400 font-semibold">
                <span>Promo (WELCOME10)</span>
                <span>−${discount}</span>
              </div>
            )}
          </div>
          <div className="flex gap-1.5">
            <span
              className="flex-1 px-2.5 py-1.5 text-[10px] font-mono rounded"
              style={{
                backgroundColor: theme.colors.bg,
                border: `1px solid ${theme.colors.border}`,
              }}
            >
              WELCOME10
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPromoApplied((v) => !v);
              }}
              className="px-2.5 py-1 text-[10px] font-bold cursor-pointer"
              style={pillBox}
            >
              {promoApplied ? "Applied ✓" : "Apply"}
            </button>
          </div>
          <div
            className="pt-2.5 border-t flex items-center justify-between text-[15px] font-extrabold"
            style={{ borderColor: theme.colors.border }}
          >
            <span>Total</span>
            <span style={{ color: theme.colors.primary }}>${finalTotal}</span>
          </div>
          <Btn theme={theme} label="Proceed to Checkout →" small />
        </Card>
      </div>
    );
  }

  if (type === "ecom-checkout-form") {
    return (
      <div className="px-7 py-6">
        <Card theme={theme} className="p-5 space-y-3.5">
          <div
            className="flex gap-2 border-b pb-3"
            style={{ borderColor: theme.colors.border }}
          >
            {["1. Contact", "2. Delivery", "3. Payment"].map((st, idx) => (
              <button
                key={st}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCheckoutStep(idx);
                }}
                className="px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer"
                style={{
                  backgroundColor:
                    checkoutStep === idx
                      ? theme.colors.primary
                      : theme.colors.surfaceAlt,
                  color:
                    checkoutStep === idx
                      ? theme.colors.onPrimary
                      : theme.colors.text,
                }}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-[11px]">
            <div
              className="px-3 py-2 rounded border"
              style={{
                borderColor: theme.colors.border,
                color: theme.colors.textMuted,
              }}
            >
              Full Name
            </div>
            <div
              className="px-3 py-2 rounded border"
              style={{
                borderColor: theme.colors.border,
                color: theme.colors.textMuted,
              }}
            >
              Email for Receipt
            </div>
          </div>
          <div
            className="px-3 py-2 rounded border text-[11px]"
            style={{
              borderColor: theme.colors.border,
              color: theme.colors.textMuted,
            }}
          >
            Shipping Address / Pickup Point
          </div>
          <Btn theme={theme} label="Continue to Payment →" small />
        </Card>
      </div>
    );
  }

  if (type === "ecom-compare-table") {
    const rows = [
      ["Price", "$249", "$179", "$139", true],
      ["Warranty", "2 Years", "2 Years", "2 Years", false],
      ["Wireless", "BT 5.4", "2.4GHz + BT", "Wired", true],
      ["Rating", "4.9 ★", "4.8 ★", "4.7 ★", true],
    ] as const;
    const filtered = compareDiffOnly ? rows.filter((r) => r[4]) : rows;

    return (
      <div className="px-7 py-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[14px] font-extrabold">
            Compare Specifications
          </span>
          <label
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 text-[11px] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={compareDiffOnly}
              onChange={(e) => setCompareDiffOnly(e.target.checked)}
              className="accent-indigo-500"
            />
            <span>Differences only</span>
          </label>
        </div>
        <Card theme={theme} className="overflow-hidden">
          <div
            className="grid grid-cols-4 px-3 py-2 text-[11px] font-bold"
            style={{ backgroundColor: theme.colors.surfaceAlt }}
          >
            <div>Spec</div>
            <div>Studio ANC</div>
            <div>Alu75 KB</div>
            <div>Pro Dock</div>
          </div>
          {filtered.map(([k, a, b, c]) => (
            <div
              key={k}
              className="grid grid-cols-4 px-3 py-2 text-[11px] border-t"
              style={{ borderColor: theme.colors.border }}
            >
              <div style={{ color: theme.colors.textMuted }}>{k}</div>
              <div className="font-bold">{a}</div>
              <div>{b}</div>
              <div>{c}</div>
            </div>
          ))}
        </Card>
      </div>
    );
  }

  if (type === "ecom-order-tracking") {
    return (
      <div className="px-7 py-6">
        <Card theme={theme} className="p-5 space-y-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold">Order #VG-94821</span>
            <span
              className="font-mono font-bold"
              style={{ color: theme.colors.primary }}
            >
              In Transit · Arrives Tomorrow
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-[10px]">
            {[
              ["✓ Ordered", true],
              ["✓ Packed", true],
              ["● In Transit", true],
              ["Delivered", false],
            ].map(([lbl, activeStep]) => (
              <div
                key={String(lbl)}
                className="p-2 rounded text-center font-bold"
                style={{
                  backgroundColor: activeStep
                    ? `${theme.colors.primary}20`
                    : theme.colors.surfaceAlt,
                  color: activeStep
                    ? theme.colors.primary
                    : theme.colors.textMuted,
                }}
              >
                {lbl}
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // ecom-store-locator
  return (
    <div className="px-7 py-6">
      <div className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
        {[
          ["Berlin Flagship", "Torstraße 112 · Pickup in 2h", "In Stock"],
          ["Munich Showroom", "Maximilianstr. 24 · Pickup Today", "In Stock"],
        ].map(([name, addr, badge]) => (
          <Card key={name} theme={theme} className="p-4 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-[13px] font-bold">{name}</span>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-emerald-500/20 text-emerald-300">
                {badge}
              </span>
            </div>
            <div
              className="text-[11px]"
              style={{ color: theme.colors.textMuted }}
            >
              {addr}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}