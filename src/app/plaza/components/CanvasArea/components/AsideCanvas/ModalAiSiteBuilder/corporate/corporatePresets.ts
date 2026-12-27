import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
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
} from "@/actions/ai/builders/corporate/corporateTypes";
import type { TopicPresetChip } from "../aiSiteBuilderPresets";

export type CorporateBlockCategory =
  "chrome" | "company" | "portfolio" | "people";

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
      label: "Editorial Split",
      desc: "Позиционирование слева + кейс-карточка справа",
      templateHint: "hero + card",
    },
    {
      id: "agency-statement",
      label: "Agency Statement",
      desc: "Манифест по центру + метрики и превью",
      templateHint: "statement",
      hideLayoutPicker: true,
    },
  ],
  "about-mission": [
    {
      id: "narrative-values",
      label: "Manifesto & Values",
      desc: "История компании + карточки ценностей",
      templateHint: "narrative + cards",
    },
    {
      id: "company-timeline",
      label: "Company Heritage",
      desc: "Хронология развития компании по годам",
      templateHint: "timeline",
      hideLayoutPicker: true,
    },
  ],
  "portfolio-showcase": [
    {
      id: "case-grid",
      label: "Case Studies Grid",
      desc: "Сетка кейсов с клиентом, метрикой и тегами",
      templateHint: "case cards",
    },
    {
      id: "featured-spotlight",
      label: "Flagship Spotlight",
      desc: "Крупный флагманский кейс + список работ",
      templateHint: "spotlight",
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
      label: "Impact Cards",
      desc: "Логотип клиента + подтверждённый результат",
      templateHint: "logo + KPI",
      hideLayoutPicker: true,
    },
    {
      id: "logo-wall",
      label: "Client Roster Wall",
      desc: "Компактная стена логотипов и отраслей",
      templateHint: "roster grid",
      hideLayoutPicker: true,
    },
  ],
  "practice-areas": [
    {
      id: "pillars-grid",
      label: "Practice Pillars",
      desc: "Карточки практик со списком результатов",
      templateHint: "cards + modal",
    },
    {
      id: "engagement-rows",
      label: "Engagement Rows",
      desc: "Широкие строки практик с кнопкой запроса",
      templateHint: "rows",
      hideLayoutPicker: true,
    },
  ],
  leadership: [
    {
      id: "executive-cards",
      label: "Executive Portraits",
      desc: "Портреты партнёров, регалии и соцсети",
      templateHint: "portraits + soc",
      hideLayoutPicker: true,
    },
    {
      id: "partner-rows",
      label: "Partner Cards",
      desc: "Компактные горизонтальные карточки партнёров",
      templateHint: "horizontal",
      hideLayoutPicker: true,
    },
  ],
  "awards-press": [
    {
      id: "awards-grid",
      label: "Awards & ISO Badges",
      desc: "Премии, сертификаты и год получения",
      templateHint: "awards grid",
      hideLayoutPicker: true,
    },
    {
      id: "press-quotes",
      label: "Press Mentions",
      desc: "Цитаты профильных изданий о компании",
      templateHint: "press quotes",
      hideLayoutPicker: true,
    },
  ],
  "careers-culture": [
    {
      id: "roles-list",
      label: "Open Positions",
      desc: "Список вакансий с кнопкой отклика (Modal)",
      templateHint: "roles + modal",
      hideLayoutPicker: true,
    },
    {
      id: "culture-cards",
      label: "Culture & Benefits",
      desc: "Принципы работы и преимущества команды",
      templateHint: "culture cards",
      hideLayoutPicker: true,
    },
  ],
  "offices-contact": [
    {
      id: "offices-form",
      label: "Offices + Form",
      desc: "Карточки глобальных офисов и форма связи",
      templateHint: "offices + form",
      hideLayoutPicker: true,
    },
    {
      id: "rfp-split",
      label: "RFP Desk Split",
      desc: "Бриф-инструкции для тендеров и форма",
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
    shortDesc: "Company statement, HQ & flagship work",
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
    shortDesc: "Company story, values or timeline",
    category: "company",
    repeatable: true,
    defaultLayout: "sticky-sidebar",
    defaultDisplayMode: "narrative-values",
  },
  {
    type: "practice-areas",
    label: "Practice Areas",
    shortDesc: "Consulting & engineering capabilities",
    category: "company",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "pillars-grid",
  },
  {
    type: "client-impact",
    label: "Client Impact",
    shortDesc: "Enterprise roster & verified outcomes",
    category: "company",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "impact-cards",
  },
  {
    type: "portfolio-showcase",
    label: "Portfolio / Cases",
    shortDesc: "Grid, spotlight or filterable gallery",
    category: "portfolio",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "case-grid",
  },
  {
    type: "leadership",
    label: "Leadership",
    shortDesc: "Managing partners & executive bios",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "executive-cards",
  },
  {
    type: "awards-press",
    label: "Awards & Press",
    shortDesc: "Industry awards, ISO & media quotes",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "awards-grid",
  },
  {
    type: "careers-culture",
    label: "Careers & Culture",
    shortDesc: "Open roles with Apply modal or culture",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "roles-list",
  },
  {
    type: "offices-contact",
    label: "Offices & RFP",
    shortDesc: "Global hubs & business inquiry form",
    category: "people",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "offices-form",
  },
];

export interface CorporateBlueprintItem {
  uid: string;
  type: CorporateBlockType;
  layoutVariant: SectionLayoutVariant;
  displayMode: CorporateDisplayMode;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  customNote?: string;
}

let corpUidCounter = 0;

export function createCorporateBlueprintBlock(
  type: CorporateBlockType,
  overrides: Partial<CorporateBlueprintItem> = {},
): CorporateBlueprintItem {
  corpUidCounter += 1;
  const meta = CORPORATE_BLOCK_CATALOG.find((b) => b.type === type);
  return {
    uid: `cbp-${type}-${Date.now().toString(36)}-${corpUidCounter}`,
    type,
    layoutVariant: overrides.layoutVariant ?? meta?.defaultLayout ?? "auto",
    displayMode: overrides.displayMode ?? meta?.defaultDisplayMode ?? "default",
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
