import type {
  SectionDisplayMode,
  SectionLayoutVariant,
} from "@/actions/generateAiSiteAction";
import {
  DEFAULT_HEADER_OPTIONS,
  type HeaderBuilderOptions,
} from "@/actions/ai/builders/header/headerTemplateBuilder";
import {
  DEFAULT_FOOTER_OPTIONS,
  type FooterBuilderOptions,
} from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type {
  CorporateBlockType,
  CorporateDisplayMode,
  CorporateWorkspaceBlockType,
} from "@/actions/ai/builders/corporate/corporateTypes";
import type {
  ContentBlockType,
  ContentDisplayMode,
} from "@/actions/ai/builders/content/contentTypes";
import type {
  EcommerceBlockType,
  EcommerceDisplayMode,
} from "@/actions/ai/builders/ecommerce/ecommerceTypes";
import {
  LANDING_BLOCK_CATALOG,
  type TopicPresetChip,
} from "../aiSiteBuilderPresets";
import { CONTENT_BLOCK_CATALOG } from "../content/contentPresets";
import { ECOMMERCE_BLOCK_CATALOG } from "../ecommerce/ecommercePresets";
import {
  isLibraryNodeType,
  type LibraryNodeType,
} from "../library/libraryNodeCatalog";
import type { SkeletonZoneRole } from "../skeletons/pageSkeletonPresets";

export type WorkspaceBlockType =
  | CorporateWorkspaceBlockType
  | ContentBlockType
  | EcommerceBlockType
  | LibraryNodeType
  | "library-node";

export type CorporateBlockCategory =
  | "chrome"
  | "company"
  | "portfolio"
  | "people";

export interface CorporateCategoryMeta {
  id: CorporateBlockCategory;
  label: string;
}

export const CORPORATE_CATEGORIES: CorporateCategoryMeta[] = [
  { id: "chrome", label: "Header, Hero & Footer" },
  { id: "company", label: "Company, Capabilities & Clients" },
  { id: "portfolio", label: "Portfolio & Case Studies" },
  { id: "people", label: "Leadership, Awards, Careers & Offices" },
];

export interface CorporateDisplayModeOption {
  id: CorporateDisplayMode;
  label: string;
  desc: string;
  templateHint: string;
  hideLayoutPicker?: boolean;
}

export const CORPORATE_DISPLAY_MODES: Partial<
  Record<CorporateBlockType, CorporateDisplayModeOption[]>
> = {
  "corp-hero": [
    {
      id: "editorial-split",
      label: "Architectural Split",
      desc: "Верхняя линейка + вертикальный разделитель 1px + досье кейса",
      templateHint: "swiss split",
    },
    {
      id: "agency-statement",
      label: "Agency Monolith",
      desc: "Крупный манифест по центру + 1px полоса метрик и кейс",
      templateHint: "statement",
      hideLayoutPicker: true,
    },
  ],
  "about-mission": [
    {
      id: "narrative-values",
      label: "Manifesto & Ledger",
      desc: "Редакционный манифест + hairline-сетка принципов (01–04)",
      templateHint: "hairline grid",
    },
    {
      id: "company-timeline",
      label: "Company Heritage",
      desc: "Хронология развития компании по годам с разделителями",
      templateHint: "year ledger",
      hideLayoutPicker: true,
    },
  ],
  "portfolio-showcase": [
    {
      id: "case-grid",
      label: "Case Index Rows",
      desc: "Строки-развороты с индексом 01..05, тегами и модалкой Case Dossier",
      templateHint: "index + modal",
    },
    {
      id: "featured-spotlight",
      label: "Flagship Spread",
      desc: "Крупный верхний разворот 60/40 + нижняя hairline-сетка кейсов",
      templateHint: "spread + grid",
      hideLayoutPicker: true,
    },
    {
      id: "filter-gallery",
      label: "Filterable Gallery",
      desc: "Галерея с фильтрацией по индустриям",
      templateHint: "gallery.json",
      hideLayoutPicker: true,
    },
  ],
  "client-impact": [
    {
      id: "impact-cards",
      label: "Hairline KPI Grid",
      desc: "1px-сетка клиентов с логотипами и подтверждённым KPI",
      templateHint: "hairline KPI",
      hideLayoutPicker: true,
    },
    {
      id: "logo-wall",
      label: "Client Roster Wall",
      desc: "Компактная hairline-матрица логотипов без лишнего текста",
      templateHint: "roster grid",
      hideLayoutPicker: true,
    },
  ],
  "practice-areas": [
    {
      id: "pillars-grid",
      label: "Hairline Matrix",
      desc: "1px-сетка практик со списком работ (—) и модалкой запроса",
      templateHint: "matrix + modal",
    },
    {
      id: "engagement-rows",
      label: "Practice Ledger",
      desc: "Горизонтальные индекс-строки практик с 1px разделителями",
      templateHint: "ledger rows",
      hideLayoutPicker: true,
    },
  ],
  leadership: [
    {
      id: "executive-cards",
      label: "Editorial Portraits",
      desc: "1px-сетка портретов партнёров, регалии и контакты",
      templateHint: "hairline portraits",
      hideLayoutPicker: true,
    },
    {
      id: "partner-rows",
      label: "Partner Directory",
      desc: "Горизонтальный каталог партнёров с биографиями",
      templateHint: "directory rows",
      hideLayoutPicker: true,
    },
  ],
  "awards-press": [
    {
      id: "awards-grid",
      label: "Awards & ISO Grid",
      desc: "1px-сетка премий, сертификатов и года получения",
      templateHint: "hairline awards",
      hideLayoutPicker: true,
    },
    {
      id: "press-quotes",
      label: "Press Mentions",
      desc: "Колонки с акцентной верхней чертой и цитатами прессы",
      templateHint: "editorial quotes",
      hideLayoutPicker: true,
    },
  ],
  "careers-culture": [
    {
      id: "roles-list",
      label: "Dept Filter + Roles",
      desc: "Интерактивный фильтр отделов + строки вакансий с модалкой",
      templateHint: "js filter + modal",
      hideLayoutPicker: true,
    },
    {
      id: "culture-cards",
      label: "Culture Matrix",
      desc: "1px-сетка принципов работы и преимуществ команды",
      templateHint: "culture grid",
      hideLayoutPicker: true,
    },
  ],
  "offices-contact": [
    {
      id: "offices-form",
      label: "City Tabs + Form",
      desc: "Переключатель городов (JS-табы офисов) + форма запроса",
      templateHint: "js tabs + form",
      hideLayoutPicker: true,
    },
    {
      id: "rfp-split",
      label: "RFP Desk Split",
      desc: "Чеклист тендера 01–03, прямые контакты партнёров и форма",
      templateHint: "rfp + form",
      hideLayoutPicker: true,
    },
  ],
};

export interface CorporateBlockCatalogItem {
  type: CorporateBlockType;
  label: string;
  shortDesc: string;
  category: CorporateBlockCategory;
  repeatable: boolean;
  defaultLayout: SectionLayoutVariant;
  defaultDisplayMode?: CorporateDisplayMode;
}

export const CORPORATE_BLOCK_CATALOG: CorporateBlockCatalogItem[] = [
  {
    type: "header",
    label: "Header",
    shortDesc: "Brand mark, nav, language & CTA",
    category: "chrome",
    repeatable: false,
    defaultLayout: "auto",
  },
  {
    type: "corp-hero",
    label: "Corporate Hero",
    shortDesc: "Architectural split, HQ & case dossier",
    category: "chrome",
    repeatable: true,
    defaultLayout: "split-left",
    defaultDisplayMode: "editorial-split",
  },
  {
    type: "footer",
    label: "Footer",
    shortDesc: "Columns, offices, newsletter, legal",
    category: "chrome",
    repeatable: false,
    defaultLayout: "auto",
  },
  {
    type: "about-mission",
    label: "About & Mission",
    shortDesc: "Editorial manifesto, ledger or timeline",
    category: "company",
    repeatable: true,
    defaultLayout: "sticky-sidebar",
    defaultDisplayMode: "narrative-values",
  },
  {
    type: "practice-areas",
    label: "Practice Areas",
    shortDesc: "Hairline matrix or ledger rows",
    category: "company",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "pillars-grid",
  },
  {
    type: "client-impact",
    label: "Client Impact",
    shortDesc: "1px hairline roster & KPI outcomes",
    category: "company",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "impact-cards",
  },
  {
    type: "portfolio-showcase",
    label: "Portfolio / Cases",
    shortDesc: "Index rows, spread + dossier modal",
    category: "portfolio",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "case-grid",
  },
  {
    type: "leadership",
    label: "Leadership",
    shortDesc: "Editorial portraits & partner directory",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "executive-cards",
  },
  {
    type: "awards-press",
    label: "Awards & Press",
    shortDesc: "Hairline badges, ISO & press quotes",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "awards-grid",
  },
  {
    type: "careers-culture",
    label: "Careers & Culture",
    shortDesc: "JS dept filter + Apply modal or culture",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "roles-list",
  },
  {
    type: "offices-contact",
    label: "Offices & RFP",
    shortDesc: "JS city switcher & RFP inquiry form",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "offices-form",
  },
];

export const IMPORTABLE_LANDING_BLOCKS = LANDING_BLOCK_CATALOG.filter(
  (item) => item.type !== "header" && item.type !== "footer",
);

export function isNativeCorporateBlockType(
  type: WorkspaceBlockType,
): type is CorporateBlockType {
  return CORPORATE_BLOCK_CATALOG.some((item) => item.type === type);
}

export interface CorporateBlueprintItem {
  uid: string;
  type: WorkspaceBlockType;
  sourceSection: "corporate" | "landing" | "content" | "ecommerce" | "library";
  zoneRole?: SkeletonZoneRole;
  zoneSlot?: string;
  libraryNodePath?: string;
  libraryNodeName?: string;
  libraryNodeCategory?: string;
  layoutVariant: SectionLayoutVariant;
  displayMode:
    | CorporateDisplayMode
    | ContentDisplayMode
    | EcommerceDisplayMode
    | SectionDisplayMode;
  heroAsSlider?: boolean;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  customNote?: string;
}

let corpUidCounter = 0;

function inferDefaultZoneRole(type: WorkspaceBlockType): SkeletonZoneRole {
  if (
    type === "header" ||
    type === "ecom-header" ||
    type === "lib:sections/header"
  ) {
    return "header";
  }
  if (type === "footer" || type === "lib:sections/footer") {
    return "footer";
  }
  if (
    type === "hero" ||
    type === "corp-hero" ||
    type === "docs-hero" ||
    type === "ecom-hero" ||
    type === "lib:sections/hero" ||
    type === "lib:sliders/bunner-slider"
  ) {
    return "hero";
  }
  if (
    type === "lib:features/menu-vertical" ||
    type === "lib:features/menu-vertical-active-point"
  ) {
    return "sidebar-left";
  }
  const ecomMeta = ECOMMERCE_BLOCK_CATALOG.find((b) => b.type === type);
  if (ecomMeta) return ecomMeta.defaultZoneRole;
  return "main";
}

export function createCorporateBlueprintBlock(
  type: WorkspaceBlockType,
  overrides: Partial<CorporateBlueprintItem> = {},
): CorporateBlueprintItem {
  corpUidCounter += 1;

  if (type === "library-node" || isLibraryNodeType(type)) {
    return {
      uid: `cbp-lib-${Date.now().toString(36)}-${corpUidCounter}`,
      type,
      sourceSection: "library",
      zoneRole: overrides.zoneRole ?? inferDefaultZoneRole(type),
      zoneSlot: overrides.zoneSlot,
      libraryNodePath: overrides.libraryNodePath,
      libraryNodeName: overrides.libraryNodeName,
      libraryNodeCategory: overrides.libraryNodeCategory,
      layoutVariant: overrides.layoutVariant ?? "auto",
      displayMode: overrides.displayMode ?? "default",
      customNote: overrides.customNote ?? "",
    };
  }

  const corpMeta = CORPORATE_BLOCK_CATALOG.find((b) => b.type === type);
  const contentMeta = corpMeta
    ? undefined
    : CONTENT_BLOCK_CATALOG.find((b) => b.type === type);
  const ecomMeta =
    corpMeta || contentMeta
      ? undefined
      : ECOMMERCE_BLOCK_CATALOG.find((b) => b.type === type);
  const landingMeta =
    corpMeta || contentMeta || ecomMeta
      ? undefined
      : LANDING_BLOCK_CATALOG.find((b) => b.type === type);

  return {
    uid: `cbp-${type}-${Date.now().toString(36)}-${corpUidCounter}`,
    type,
    sourceSection: corpMeta
      ? "corporate"
      : contentMeta
        ? "content"
        : ecomMeta
          ? "ecommerce"
          : "landing",
    zoneRole: overrides.zoneRole ?? inferDefaultZoneRole(type),
    zoneSlot: overrides.zoneSlot,
    layoutVariant:
      overrides.layoutVariant ??
      corpMeta?.defaultLayout ??
      contentMeta?.defaultLayout ??
      ecomMeta?.defaultLayout ??
      landingMeta?.defaultLayout ??
      "auto",
    displayMode:
      overrides.displayMode ??
      corpMeta?.defaultDisplayMode ??
      contentMeta?.defaultDisplayMode ??
      ecomMeta?.defaultDisplayMode ??
      landingMeta?.defaultDisplayMode ??
      "default",
    heroAsSlider: type === "hero" ? Boolean(overrides.heroAsSlider) : undefined,
    headerOptions:
      type === "header"
        ? { ...DEFAULT_HEADER_OPTIONS, ...(overrides.headerOptions || {}) }
        : undefined,
    footerOptions:
      type === "footer"
        ? { ...DEFAULT_FOOTER_OPTIONS, ...(overrides.footerOptions || {}) }
        : undefined,
    customNote: overrides.customNote ?? "",
  };
}

export const CORPORATE_TOPIC_PRESETS: TopicPresetChip[] = [
  {
    label: "🏛️ Digital Consultancy",
    prompt:
      "International product strategy & engineering consultancy 'NorthCraft' based in Berlin & Zurich — flagship web platforms, design systems, and enterprise UX.",
    usp: "Principal-led product teams delivering enterprise platforms in 2-week sprints",
    audience: "Enterprise Product VPs, CTOs & Series B+ Founders",
    tone: "editorial",
  },
  {
    label: "🏗️ Architecture Bureau",
    prompt:
      "Award-winning architecture & urban design studio 'Kessler & Partners' — sustainable commercial towers, cultural spaces, and residential landmarks.",
    usp: "Net-zero architectural engineering blending timber and glass across Europe",
    audience:
      "Real Estate Developers, Municipalities & Institutional Investors",
    tone: "luxury",
  },
  {
    label: "⚖️ Corporate Law & Advisory",
    prompt:
      "Boutique corporate law & M&A advisory firm 'Vanguard Legal' — cross-border transactions, venture financing, and IP protection.",
    usp: "Senior partner counsel for high-stakes tech M&A and cross-border deals",
    audience: "General Counsels, Boards & Venture Capital Funds",
    tone: "bold",
  },
  {
    label: "🎬 Creative Brand Agency",
    prompt:
      "Independent branding & motion studio 'Monolith' — visual identities, packaging, 3D direction, and interactive brand flagships.",
    usp: "Distinctive brand systems built to turn category challengers into icons",
    audience: "CMOs, Brand Directors & Consumer Tech Founders",
    tone: "editorial",
  },
];