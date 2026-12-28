import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
import type {
  ContentBlockType,
  ContentContentBlockType,
  ContentDisplayMode,
} from "@/actions/ai/builders/content/contentTypes";
import type { TopicPresetChip } from "../aiSiteBuilderPresets";

export type ContentBlockCategory =
  | "chrome"
  | "editorial"
  | "docs"
  | "community";

export interface ContentCategoryMeta {
  id: ContentBlockCategory;
  label: string;
}

export const CONTENT_CATEGORIES: ContentCategoryMeta[] = [
  { id: "chrome", label: "Header, Portal Hero & Footer" },
  { id: "editorial", label: "Editorial, Articles & Authors" },
  { id: "docs", label: "Documentation, API & Changelog" },
  { id: "community", label: "Knowledge Hub, Courses & Dispatch" },
];

export interface ContentDisplayModeOption {
  id: ContentDisplayMode;
  label: string;
  desc: string;
  templateHint: string;
  hideLayoutPicker?: boolean;
}

export const CONTENT_DISPLAY_MODES: Partial<
  Record<ContentBlockType, ContentDisplayModeOption[]>
> = {
  "docs-hero": [
    {
      id: "docs-search-portal",
      label: "Knowledge Hub + Search",
      desc: "Строка поиска ⌘K, теги разделов и терминал Quickstart CLI",
      templateHint: "search + cli",
    },
    {
      id: "editorial-masthead",
      label: "Publication Masthead",
      desc: "Журнальная шапка выпуска с карточкой главной статьи",
      templateHint: "masthead",
    },
    {
      id: "editorial-banner-slider",
      label: "3-Issue Hero Slider",
      desc: "Полноширинный баннер-слайдер главных выпусков и гайдов",
      templateHint: "bunner-slider.json",
      hideLayoutPicker: true,
    },
  ],
  "featured-editorial": [
    {
      id: "magazine-lead",
      label: "Lead Story + Stack",
      desc: "Крупная заглавная статья слева + 4 заметки в колонке справа",
      templateHint: "magazine spread",
      hideLayoutPicker: true,
    },
    {
      id: "topic-filter-feed",
      label: "Category Feed",
      desc: "Интерактивный фильтр тем + сетка публикаций с авторами",
      templateHint: "js filter feed",
      hideLayoutPicker: true,
    },
    {
      id: "articles-load-more",
      label: "Load More Articles",
      desc: "Расширяемая сетка из 9 статей с кнопкой «Load More»",
      templateHint: "cards-more.json",
      hideLayoutPicker: true,
    },
    {
      id: "editorial-carousel",
      label: "Editorial Carousel",
      desc: "Вводная колонка слева + Swiper-лента статей справа",
      templateHint: "carousel.json",
      hideLayoutPicker: true,
    },
  ],
  "article-reader": [
    {
      id: "sticky-toc-article",
      label: "Article + Sticky TOC",
      desc: "Хлебные крошки, оглавление «On This Page», врезка и цитата",
      templateHint: "pagination + toc",
      hideLayoutPicker: true,
    },
    {
      id: "editorial-essay",
      label: "Longform Essay + Notes",
      desc: "Журнальная колонка (740px) с раскрываемым примечанием",
      templateHint: "more-text.json",
      hideLayoutPicker: true,
    },
    {
      id: "paged-chapters",
      label: "Paged Chapters Reader",
      desc: "Пошаговая книга/статья с нумерованной пагинацией глав 1..4",
      templateHint: "swiper-numers.json",
      hideLayoutPicker: true,
    },
  ],
  "docs-sidebar-guide": [
    {
      id: "sidebar-guide",
      label: "Interactive Sidebar Docs",
      desc: "Нативные боковые вкладки с крошками, callout и сниппетами",
      templateHint: "tabs-horisontal.json",
      hideLayoutPicker: true,
    },
    {
      id: "docs-accordion-steps",
      label: "Collapsible Step Guides",
      desc: "Сворачиваемые блоки гайдов (tab-uno) с кодом и шагами",
      templateHint: "tab-uno.json",
      hideLayoutPicker: true,
    },
    {
      id: "callout-reference",
      label: "Admonitions & Rules",
      desc: "Сетка типовых плашек Note / Tip / Warning",
      templateHint: "callouts",
      hideLayoutPicker: true,
    },
  ],
  "api-reference": [
    {
      id: "endpoint-split",
      label: "Endpoint + Code Tabs",
      desc: "Спецификация параметров слева + cURL/TS/Python и 200 OK справа",
      templateHint: "spec + terminal",
      hideLayoutPicker: true,
    },
    {
      id: "sdk-snippets",
      label: "SDK Snippets Terminal",
      desc: "Полноширинная консоль с вкладками языков и кнопкой Copy",
      templateHint: "code tabs",
      hideLayoutPicker: true,
    },
    {
      id: "api-endpoint-accordion",
      label: "Endpoints Accordion",
      desc: "Список REST-эндпоинтов с раскрытием параметров и cURL",
      templateHint: "accordion.json",
      hideLayoutPicker: true,
    },
  ],
  "changelog-releases": [
    {
      id: "version-timeline",
      label: "SemVer Timeline",
      desc: "Лента релизов с фильтром Feature / Improvement / Fix",
      templateHint: "js filter + spine",
      hideLayoutPicker: true,
    },
    {
      id: "release-cards",
      label: "Release Cards Grid",
      desc: "Компактные карточки версий с бейджами изменений",
      templateHint: "version grid",
      hideLayoutPicker: true,
    },
    {
      id: "release-spotlight-slider",
      label: "Version Pager Slider",
      desc: "Слайдер релизов с динамической нумерованной пагинацией",
      templateHint: "swiper-dinamic.json",
      hideLayoutPicker: true,
    },
  ],
  "course-curriculum": [
    {
      id: "module-syllabus",
      label: "Accordion Syllabus",
      desc: "Нативный аккордеон модулей курса с уроками и длительностью",
      templateHint: "accordion.json",
      hideLayoutPicker: true,
    },
    {
      id: "learning-tracks",
      label: "Learning Tracks Grid",
      desc: "Карточки треков обучения с чеклистом тем",
      templateHint: "tracks grid",
      hideLayoutPicker: true,
    },
    {
      id: "video-lessons-slider",
      label: "Video Lessons Carousel",
      desc: "Видео-слайдер уроков на базе Plyr-плеера",
      templateHint: "video-slider.json",
      hideLayoutPicker: true,
    },
  ],
  "knowledge-categories": [
    {
      id: "hub-directory",
      label: "Help Center Directory",
      desc: "Категории со счётчиком статей и прямыми ссылками на гайды",
      templateHint: "kb directory",
      hideLayoutPicker: true,
    },
    {
      id: "glossary-index",
      label: "A–Z Glossary Index",
      desc: "Алфавитный справочник терминов и определений",
      templateHint: "a-z ledger",
      hideLayoutPicker: true,
    },
    {
      id: "glossary-hover-cards",
      label: "Hover Reveal Glossary",
      desc: "Карточки терминов и правил, раскрывающиеся при наведении",
      templateHint: "tab-hover.json",
      hideLayoutPicker: true,
    },
  ],
  "author-dispatch": [
    {
      id: "writers-grid",
      label: "Editorial Contributors",
      desc: "Карточки авторов с рубрикой и количеством публикаций",
      templateHint: "writers grid",
      hideLayoutPicker: true,
    },
    {
      id: "author-spotlight",
      label: "Lead Author Strip",
      desc: "Горизонтальная карточка ведущего редактора с архивом",
      templateHint: "author bar",
      hideLayoutPicker: true,
    },
    {
      id: "reader-reviews",
      label: "Reader & Student Reviews",
      desc: "Сетка отзывов читателей и разработчиков со звёздами",
      templateHint: "reviews.json",
      hideLayoutPicker: true,
    },
  ],
  "newsletter-archive": [
    {
      id: "dispatch-archive",
      label: "Subscribe + Past Issues",
      desc: "Форма подписки с числом читателей + список прошлых выпусков",
      templateHint: "form + archive",
      hideLayoutPicker: true,
    },
    {
      id: "reader-banner",
      label: "Focused Dispatch Banner",
      desc: "Компактная полоса подписки с плавающим email-полем",
      templateHint: "shild.json",
      hideLayoutPicker: true,
    },
    {
      id: "issue-flex-gallery",
      label: "Expandable Issues Strip",
      desc: "Интерактивная лента выпусков с расширяющейся активной карточкой",
      templateHint: "slider-flexible.json",
      hideLayoutPicker: true,
    },
  ],
};

export interface ContentBlockCatalogItem {
  type: ContentBlockType;
  label: string;
  shortDesc: string;
  category: ContentBlockCategory;
  repeatable: boolean;
  defaultLayout: SectionLayoutVariant;
  defaultDisplayMode?: ContentDisplayMode;
}

export const CONTENT_BLOCK_CATALOG: ContentBlockCatalogItem[] = [
  {
    type: "header",
    label: "Header",
    shortDesc: "Logo, nav, search, CTA",
    category: "chrome",
    repeatable: false,
    defaultLayout: "auto",
  },
  {
    type: "docs-hero",
    label: "Docs / Blog Hero",
    shortDesc: "⌘K search, CLI, masthead or slider",
    category: "chrome",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "docs-search-portal",
  },
  {
    type: "footer",
    label: "Footer",
    shortDesc: "Columns, newsletter, legal",
    category: "chrome",
    repeatable: false,
    defaultLayout: "auto",
  },
  {
    type: "featured-editorial",
    label: "Featured Editorial",
    shortDesc: "Lead spread, filter, Load More or carousel",
    category: "editorial",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "magazine-lead",
  },
  {
    type: "article-reader",
    label: "Article + Sticky TOC",
    shortDesc: "TOC prose, essay notes or paged chapters",
    category: "editorial",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "sticky-toc-article",
  },
  {
    type: "author-dispatch",
    label: "Authors & Readers",
    shortDesc: "Writers board, spotlight or reader reviews",
    category: "editorial",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "writers-grid",
  },
  {
    type: "docs-sidebar-guide",
    label: "Docs Sidebar Guide",
    shortDesc: "Horizontal tabs, collapsible steps or callouts",
    category: "docs",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "sidebar-guide",
  },
  {
    type: "api-reference",
    label: "API Reference",
    shortDesc: "Spec + code tabs or endpoints accordion",
    category: "docs",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "endpoint-split",
  },
  {
    type: "changelog-releases",
    label: "Changelog & Releases",
    shortDesc: "SemVer timeline, cards or version slider",
    category: "docs",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "version-timeline",
  },
  {
    type: "knowledge-categories",
    label: "Knowledge Directory",
    shortDesc: "Topic hub, A–Z glossary or hover cards",
    category: "community",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "hub-directory",
  },
  {
    type: "course-curriculum",
    label: "Course Curriculum",
    shortDesc: "Accordion syllabus, tracks or video lessons",
    category: "community",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "module-syllabus",
  },
  {
    type: "newsletter-archive",
    label: "Dispatch & Archive",
    shortDesc: "Subscription form, banner or flex strip",
    category: "community",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "dispatch-archive",
  },
];

const NATIVE_CONTENT_BLOCK_SET = new Set<string>(
  CONTENT_BLOCK_CATALOG.filter(
    (item) => item.type !== "header" && item.type !== "footer",
  ).map((item) => item.type),
);

export function isNativeContentBlockType(
  type: string,
): type is ContentContentBlockType {
  return NATIVE_CONTENT_BLOCK_SET.has(type);
}

export const CONTENT_TOPIC_PRESETS: TopicPresetChip[] = [
  {
    label: "📘 Developer Docs Portal",
    prompt:
      "Developer documentation hub & API portal 'PulseDocs' for a real-time event analytics SDK — quickstart guides, REST endpoints, webhooks, and SemVer changelog.",
    usp: "Go from zero to first tracked event in under 5 minutes with typed SDKs",
    audience: "Backend, Frontend & Platform Engineers",
    tone: "saas",
  },
  {
    label: "📰 Engineering Publication",
    prompt:
      "Independent engineering & product craft journal 'SystemCraft Weekly' — longform architecture essays, production postmortems, and weekly reader dispatches.",
    usp: "Deep, ad-free technical essays written by staff engineers",
    audience: "Staff Engineers, Tech Leads & Engineering Managers",
    tone: "editorial",
  },
  {
    label: "🎓 Online Tech Academy",
    prompt:
      "Interactive design systems & frontend architecture academy 'CraftSchool' — structured video modules, hands-on labs, glossary, and instructor guides.",
    usp: "Master production design tokens and UI architecture with real code labs",
    audience: "Mid-to-Senior Product Designers & Frontend Developers",
    tone: "friendly",
  },
  {
    label: "🗂️ Help Center & Wiki",
    prompt:
      "Self-serve customer knowledge base & onboarding wiki 'HelpDesk Hub' — categorized troubleshooting articles, security guides, and release updates.",
    usp: "Resolve 80% of onboarding and billing questions without waiting on tickets",
    audience: "SaaS Admins, Operations & Customer Success Teams",
    tone: "saas",
  },
  {
    label: "🔬 Research & Whitepapers",
    prompt:
      "Applied AI benchmarks & systems research publication 'SignalLab Journal' — quarterly technical whitepapers, evaluation glossaries, peer essays, and subscriber briefings.",
    usp: "Reproducible methodology notes and open benchmarks from applied ML teams",
    audience: "ML Engineers, Technical Founders & Research Leads",
    tone: "editorial",
  },
];