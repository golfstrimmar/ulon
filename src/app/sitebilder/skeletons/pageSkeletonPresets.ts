import type { ArchetypeId } from "../aiSiteBuilderPresets";

export type SkeletonCategoryId =
  | "storefront"
  | "catalog-filters"
  | "product-detail"
  | "cart-checkout"
  | "universal-editorial";

export interface SkeletonCategoryMeta {
  id: SkeletonCategoryId;
  label: string;
  desc: string;
}

export const SKELETON_CATEGORIES: SkeletonCategoryMeta[] = [
  {
    id: "storefront",
    label: "Витрины магазина",
    desc: "Главные страницы, промо-хабы, lookbook и витрины с боковым деревом категорий",
  },
  {
    id: "catalog-filters",
    label: "Каталоги и фильтры",
    desc: "Сетки и списки товаров с левым/правым/верхним сайдбаром фильтров и чекбоксов",
  },
  {
    id: "product-detail",
    label: "Карточка товара (PDP)",
    desc: "Галереи, липкие buybox-блоки, конфигураторы и 3-колоночные маркетплейс-карточки",
  },
  {
    id: "cart-checkout",
    label: "Корзина, чекаут и ЛК",
    desc: "Сплит-корзина с итогом заказа, пошаговый чекаут, сравнение и трекинг",
  },
  {
    id: "universal-editorial",
    label: "Универсальные и порталы",
    desc: "Классический поток, 3-колоночный Holy Grail (Docs) и журнальный сплит",
  },
];

export type SkeletonZoneRole =
  | "top-bar"
  | "header"
  | "hero"
  | "toolbar"
  | "sidebar-left"
  | "main"
  | "sidebar-right"
  | "below-fold"
  | "footer";

export type SkeletonColumnVisualKind =
  | "filters"
  | "category-tree"
  | "product-grid"
  | "product-list"
  | "gallery"
  | "buybox"
  | "cart-items"
  | "summary"
  | "checkout-form"
  | "mini-cart"
  | "hero-bento"
  | "preview-pane"
  | "toc"
  | "prose";

export interface SkeletonWireframeColumn {
  id: string;
  role: "sidebar-left" | "main" | "sidebar-right";
  widthPct: number;
  sticky?: boolean;
  visualKind: SkeletonColumnVisualKind;
  rows?: number;
}

export interface SkeletonWireframeSpec {
  hasAnnouncementBar?: boolean;
  hasHeader: boolean;
  hasHeroBand?: boolean;
  hasTopToolbar?: boolean;
  columns: SkeletonWireframeColumn[];
  hasBelowFold?: boolean;
  hasFooter: boolean;
}

export interface SkeletonZoneDefinition {
  id: string;
  role: SkeletonZoneRole;
  label: string;
  widthHint: string;
  sticky?: boolean;
  description: string;
  suggestedBlocks: string[];
}

export interface PageSkeletonPreset {
  id: string;
  category: SkeletonCategoryId;
  label: string;
  shortDesc: string;
  badge: string;
  columnsSummary: string;
  recommendedArchetypes: ArchetypeId[];
  defaultContainerMaxWidth: "1280px" | "1440px" | "1600px" | "100%";
  defaultSidebarWidthPx: number;
  defaultGapPx: number;
  supportsSidebarToggle: boolean;
  wireframe: SkeletonWireframeSpec;
  zones: SkeletonZoneDefinition[];
}

export interface ActiveSkeletonConfig {
  skeletonId: string;
  containerMaxWidth: "1280px" | "1440px" | "1600px" | "100%";
  sidebarWidthPx: number;
  gapPx: number;
  stickySidebar: boolean;
  includeAnnouncementBar: boolean;
  includeTopToolbar: boolean;
  includeBelowFold: boolean;
}

export const PAGE_SKELETON_PRESETS: PageSkeletonPreset[] = [
  // =========================================================================
  // 0. ЧИСТЫЕ ГЕОМЕТРИЧЕСКИЕ СКЕЛЕТОНЫ
  // =========================================================================
  {
    id: "geo-top-2col-bottom",
    category: "universal-editorial",
    label: "Верх + 2 колонки + низ",
    shortDesc: "",
    badge: "2-Col",
    columnsSummary: "50% / 50%",
    recommendedArchetypes: ["landing", "corporate", "content", "ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 320,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 50,
          visualKind: "prose",
        },
        {
          id: "main",
          role: "main",
          widthPct: 50,
          visualKind: "prose",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Верхняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Колонка 1",
        widthHint: "50%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "main",
        role: "main",
        label: "Колонка 2",
        widthHint: "50%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "footer",
        role: "footer",
        label: "Нижняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
    ],
  },
  {
    id: "geo-top-1col-bottom",
    category: "universal-editorial",
    label: "Верх + область + низ",
    shortDesc: "",
    badge: "1-Col",
    columnsSummary: "100%",
    recommendedArchetypes: ["landing", "corporate", "content", "ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "prose",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Верхняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "main",
        role: "main",
        label: "Средняя область",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "footer",
        role: "footer",
        label: "Нижняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
    ],
  },
  {
    id: "geo-top-3col-bottom",
    category: "universal-editorial",
    label: "Верх + 3 колонки + низ",
    shortDesc: "",
    badge: "3-Col",
    columnsSummary: "25% / 50% / 25%",
    recommendedArchetypes: ["landing", "corporate", "content", "ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 260,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 25,
          visualKind: "prose",
        },
        {
          id: "main",
          role: "main",
          widthPct: 50,
          visualKind: "prose",
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 25,
          visualKind: "prose",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Верхняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Колонка 1",
        widthHint: "25%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "main",
        role: "main",
        label: "Колонка 2",
        widthHint: "50%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Колонка 3",
        widthHint: "25%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "footer",
        role: "footer",
        label: "Нижняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
    ],
  },
  {
    id: "geo-top-30-70-bottom",
    category: "universal-editorial",
    label: "Верх + 30/70 + низ",
    shortDesc: "",
    badge: "30/70",
    columnsSummary: "30% / 70%",
    recommendedArchetypes: ["landing", "corporate", "content", "ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 300,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 30,
          visualKind: "prose",
        },
        {
          id: "main",
          role: "main",
          widthPct: 70,
          visualKind: "prose",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Верхняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Колонка 1",
        widthHint: "30%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "main",
        role: "main",
        label: "Колонка 2",
        widthHint: "70%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "footer",
        role: "footer",
        label: "Нижняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
    ],
  },
  {
    id: "geo-top-70-30-bottom",
    category: "universal-editorial",
    label: "Верх + 70/30 + низ",
    shortDesc: "",
    badge: "70/30",
    columnsSummary: "70% / 30%",
    recommendedArchetypes: ["landing", "corporate", "content", "ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 300,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 70,
          visualKind: "prose",
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 30,
          visualKind: "prose",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Верхняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "main",
        role: "main",
        label: "Колонка 1",
        widthHint: "70%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Колонка 2",
        widthHint: "30%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "footer",
        role: "footer",
        label: "Нижняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
    ],
  },
  {
    id: "geo-top-band-2col-band-bottom",
    category: "universal-editorial",
    label: "Верх + полоса + 2 кол. + полоса + низ",
    shortDesc: "",
    badge: "Bands + 2-Col",
    columnsSummary: "50% / 50%",
    recommendedArchetypes: ["landing", "corporate", "content", "ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 320,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasHeroBand: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 50,
          visualKind: "prose",
        },
        {
          id: "main",
          role: "main",
          widthPct: 50,
          visualKind: "prose",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Верхняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "hero",
        role: "hero",
        label: "Верхняя полоса",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Колонка 1",
        widthHint: "50%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "main",
        role: "main",
        label: "Колонка 2",
        widthHint: "50%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Нижняя полоса",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
      {
        id: "footer",
        role: "footer",
        label: "Нижняя панель",
        widthHint: "100%",
        description: "",
        suggestedBlocks: [],
      },
    ],
  },
  // =========================================================================
  // 1. STOREFRONT (ВИТРИНЫ МАГАЗИНА)
  // =========================================================================
  {
    id: "store-classic-stack",
    category: "storefront",
    label: "Классическая витрина",
    shortDesc:
      "Промо-полоса + шапка + широкий Hero + категории + сетка хитов + доверие",
    badge: "1-Col Flow",
    columnsSummary: "100% Full-Width Stack",
    recommendedArchetypes: ["ecommerce", "landing"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 24,
    supportsSidebarToggle: false,
    wireframe: {
      hasAnnouncementBar: true,
      hasHeader: true,
      hasHeroBand: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "product-grid",
          rows: 2,
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "top-bar",
        role: "top-bar",
        label: "Промо-полоса",
        widthHint: "100%",
        description: "Бесплатная доставка, промокод или таймер акции",
        suggestedBlocks: ["ecom-announcement-bar", "countdown"],
      },
      {
        id: "header",
        role: "header",
        label: "Шапка магазина",
        widthHint: "100%",
        sticky: true,
        description: "Лого, каталог, поиск товаров, избранное и мини-корзина",
        suggestedBlocks: ["ecom-header", "header"],
      },
      {
        id: "hero",
        role: "hero",
        label: "Главный баннер / Коллекция",
        widthHint: "100%",
        description: "Hero-слайдер или сплит-баннер сезонной коллекции",
        suggestedBlocks: ["ecom-hero", "hero"],
      },
      {
        id: "main",
        role: "main",
        label: "Витрина категорий и хитов",
        widthHint: "100%",
        description: "Плитки категорий, карусель бестселлеров и промо-баннеры",
        suggestedBlocks: [
          "ecom-category-grid",
          "ecom-product-grid",
          "ecom-promo-banner",
        ],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Доверие, бренды и рассылка",
        widthHint: "100%",
        description: "Преимущества доставки, лого брендов, отзывы и подписка",
        suggestedBlocks: [
          "ecom-trust-badges",
          "logos",
          "testimonials",
          "ecom-newsletter",
        ],
      },
      {
        id: "footer",
        role: "footer",
        label: "Подвал магазина",
        widthHint: "100%",
        description: "Разделы каталога, оплата, возврат и контакты",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "store-sidebar-categories",
    category: "storefront",
    label: "Витрина с деревом категорий",
    shortDesc:
      "Левое меню категорий (260px) + справа Hero-слайдер и блоки хитов",
    badge: "Sidebar + Hero",
    columnsSummary: "260px | 1fr",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 260,
    defaultGapPx: 24,
    supportsSidebarToggle: true,
    wireframe: {
      hasAnnouncementBar: true,
      hasHeader: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 24,
          sticky: true,
          visualKind: "category-tree",
        },
        {
          id: "main",
          role: "main",
          widthPct: 76,
          visualKind: "hero-bento",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "top-bar",
        role: "top-bar",
        label: "Верхняя акция",
        widthHint: "100%",
        description: "Срочные скидки и условия доставки",
        suggestedBlocks: ["ecom-announcement-bar"],
      },
      {
        id: "header",
        role: "header",
        label: "Шапка маркетплейса",
        widthHint: "100%",
        sticky: true,
        description: "Поиск по артикулу, выбор города, корзина и профиль",
        suggestedBlocks: ["ecom-header", "header"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Дерево категорий (слева)",
        widthHint: "260px",
        sticky: true,
        description: "Вертикальный рубрикатор с иконками, бейджами и подкатегориями",
        suggestedBlocks: ["ecom-category-sidebar"],
      },
      {
        id: "main",
        role: "main",
        label: "Промо-сцена и подборки",
        widthHint: "1fr",
        description: "Слайдер акций + горячие предложения + сетка популярных товаров",
        suggestedBlocks: ["ecom-hero", "ecom-flash-deals", "ecom-product-grid"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Нижние полки и бренды",
        widthHint: "100%",
        description: "Новинки, бренды-партнёры, гарантии сервиса",
        suggestedBlocks: ["ecom-product-carousel", "logos", "ecom-trust-badges"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Ссылки покупателям и способы оплаты",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "store-mega-bento",
    category: "storefront",
    label: "Bento-витрина и коллекции",
    shortDesc:
      "Модульная сетка промо-плиток разного размера + карусель товаров",
    badge: "Bento Grid",
    columnsSummary: "Bento 12-Col Mosaic",
    recommendedArchetypes: ["ecommerce", "landing"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasHeroBand: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "hero-bento",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка витрины",
        widthHint: "100%",
        sticky: true,
        description: "Навигация, поиск и мини-корзина",
        suggestedBlocks: ["ecom-header", "header"],
      },
      {
        id: "hero",
        role: "hero",
        label: "Bento-мозаика коллекций",
        widthHint: "100%",
        description: "Крупная главная плитка + 2–3 боковых промо-баннера",
        suggestedBlocks: ["ecom-bento-showcase", "ecom-promo-banner"],
      },
      {
        id: "main",
        role: "main",
        label: "Товарные подборки",
        widthHint: "100%",
        description: "Табы «Хиты / Новинки / Скидки» + сетка товаров",
        suggestedBlocks: ["ecom-product-tabs", "ecom-product-grid"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Сообщество и рассылка",
        widthHint: "100%",
        description: "Отзывы покупателей и подписка на закрытые дропы",
        suggestedBlocks: ["testimonials", "ecom-newsletter"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Колонки ссылок, соцсети и оплата",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "store-editorial-lookbook",
    category: "storefront",
    label: "Editorial Lookbook / Fashion",
    shortDesc:
      "Полноэкранные фото-развороты + сплит Shop-the-Look 50/50",
    badge: "Lookbook 50/50",
    columnsSummary: "50% Photo | 50% Shoppable",
    recommendedArchetypes: ["ecommerce", "corporate"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 320,
    defaultGapPx: 32,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasHeroBand: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 50,
          visualKind: "gallery",
        },
        {
          id: "main",
          role: "main",
          widthPct: 50,
          visualKind: "product-grid",
          rows: 2,
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Минималистичная шапка",
        widthHint: "100%",
        sticky: true,
        description: "Центрированное лого, коллекции и корзина",
        suggestedBlocks: ["ecom-header", "header"],
      },
      {
        id: "hero",
        role: "hero",
        label: "Campaign Hero",
        widthHint: "100%",
        description: "Атмосферный баннер новой капсульной коллекции",
        suggestedBlocks: ["ecom-hero"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Фото образа (50%)",
        widthHint: "50%",
        sticky: true,
        description: "Крупный editorial-кадр с точками товаров",
        suggestedBlocks: ["ecom-lookbook-media"],
      },
      {
        id: "main",
        role: "main",
        label: "Товары из образа (50%)",
        widthHint: "50%",
        description: "Карточки позиций из образа с быстрым выбором размера",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "История бренда и подписка",
        widthHint: "100%",
        description: "Манифест качества и закрытый клуб",
        suggestedBlocks: ["story", "ecom-newsletter"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Клиентский сервис и бутики",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "store-flash-deals",
    category: "storefront",
    label: "Промо-хаб и распродажа",
    shortDesc:
      "Таймер акции + сплит-оффер + 4-колоночная сетка скидок + комплекты",
    badge: "Flash Sale",
    columnsSummary: "Timer + 4-Col Grid + Bundles",
    recommendedArchetypes: ["ecommerce", "landing"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasAnnouncementBar: true,
      hasHeader: true,
      hasHeroBand: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "product-grid",
          rows: 2,
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "top-bar",
        role: "top-bar",
        label: "Полоса обратного отсчёта",
        widthHint: "100%",
        description: "Живой таймер окончания акции",
        suggestedBlocks: ["ecom-announcement-bar", "countdown"],
      },
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Навигация и счётчик корзины",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "hero",
        role: "hero",
        label: "Товар дня / Супер-оффер",
        widthHint: "100%",
        description: "Карточка флагманского предложения со скидкой",
        suggestedBlocks: ["ecom-flash-deals", "ecom-hero"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Быстрый фильтр скидок",
        widthHint: "100%",
        description: "Табы: До -30% / До -50% / Последний размер",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "main",
        role: "main",
        label: "Сетка акционных товаров",
        widthHint: "100%",
        description: "Карточки со старой ценой, бейджем скидки и прогрессом остатков",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Выгодные наборы и FAQ",
        widthHint: "100%",
        description: "Комплекты «Вместе дешевле» и условия акции",
        suggestedBlocks: ["ecom-bundle-offer", "faq"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Юридические условия и контакты",
        suggestedBlocks: ["footer"],
      },
    ],
  },

  // =========================================================================
  // 2. CATALOG & FILTERS (КАТАЛОГИ С ФИЛЬТРАМИ И ЧЕКБОКСАМИ)
  // =========================================================================
  {
    id: "catalog-left-sidebar",
    category: "catalog-filters",
    label: "Каталог: Левые фильтры + Сетка",
    shortDesc:
      "Стандарт индустрии: липкий левый сайдбар с чекбоксами категорий, ценой и атрибутами + 3-4 колонки товаров",
    badge: "Classic Catalog",
    columnsSummary: "280px Filters | 1fr Grid",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 28,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 24,
          sticky: true,
          visualKind: "filters",
        },
        {
          id: "main",
          role: "main",
          widthPct: 76,
          visualKind: "product-grid",
          rows: 3,
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка магазина",
        widthHint: "100%",
        sticky: true,
        description: "Поиск по каталогу, переключение категорий и мини-корзина",
        suggestedBlocks: ["ecom-header", "header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Хлебные крошки, сортировка и чипсы",
        widthHint: "100%",
        description:
          "Заголовок категории, счётчик товаров, активные фильтры, сортировка и вид (Grid/List)",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Сайдбар фильтров (слева)",
        widthHint: "280px",
        sticky: true,
        description:
          "Аккордеон групп фильтров: чекбоксы категорий, брендов, слайдер цены, цвет, размер, наличие",
        suggestedBlocks: ["ecom-filter-sidebar"],
      },
      {
        id: "main",
        role: "main",
        label: "Сетка товаров",
        widthHint: "1fr",
        description:
          "Адаптивная сетка карточек товаров (3–4 колонки) с рейтингом, ценой, быстрым просмотром и «В корзину»",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Вы недавно смотрели + SEO",
        widthHint: "100%",
        description: "Карусель просмотренных товаров, гарантии и ответы на частые вопросы",
        suggestedBlocks: ["ecom-product-carousel", "faq"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Карта сайта, оплата и поддержка",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "catalog-right-sidebar",
    category: "catalog-filters",
    label: "Каталог: Сетка + Правые фильтры",
    shortDesc:
      "Товарная сетка в фокусе слева + липкая панель фильтров и чекбоксов справа (280px)",
    badge: "Right Filters",
    columnsSummary: "1fr Grid | 280px Filters",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 28,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 76,
          visualKind: "product-grid",
          rows: 3,
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 24,
          sticky: true,
          visualKind: "filters",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка магазина",
        widthHint: "100%",
        sticky: true,
        description: "Меню, поиск, корзина",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Панель категории и сортировки",
        widthHint: "100%",
        description: "Крошки, быстрые теги подкатегорий и сортировка",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "main",
        role: "main",
        label: "Основная сетка товаров",
        widthHint: "1fr",
        description: "Список товаров с пагинацией и кнопкой Load More",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Сайдбар фильтров (справа)",
        widthHint: "280px",
        sticky: true,
        description: "Чекбоксы категорий, ценовой диапазон, рейтинг и кнопка сброса",
        suggestedBlocks: ["ecom-filter-sidebar"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Колонки ссылок и контакты",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "catalog-top-filters",
    category: "catalog-filters",
    label: "Каталог: Верхняя панель фильтров",
    shortDesc:
      "Без боковых колонок: горизонтальные выпадающие фильтры-дропдауны, чипсы категорий и широкая 4-колоночная сетка",
    badge: "Top Filter Bar",
    columnsSummary: "Top Bar + 4-Col Full Grid",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 260,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "product-grid",
          rows: 3,
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Навигация и поиск",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Горизонтальная панель фильтров",
        widthHint: "100%",
        sticky: true,
        description:
          "Пиллы категорий + дропдауны (Цена, Бренд, Цвет, Наличие) + активные чипсы и сортировка",
        suggestedBlocks: ["ecom-top-filter-bar", "ecom-catalog-toolbar"],
      },
      {
        id: "main",
        role: "main",
        label: "Широкая сетка товаров (4-col)",
        widthHint: "100%",
        description: "Максимальная площадь под карточки товаров",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал магазина",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "catalog-dual-sidebars",
    category: "catalog-filters",
    label: "Маркетплейс: 3 колонки (Фильтры + Товары + Корзина)",
    shortDesc:
      "Слева фильтры и чекбоксы (240px), в центре каталог товаров (1fr), справа живая мини-корзина или быстрый заказ (280px)",
    badge: "3-Col Marketplace",
    columnsSummary: "240px | 1fr | 280px",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 250,
    defaultGapPx: 22,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 20,
          sticky: true,
          visualKind: "filters",
        },
        {
          id: "main",
          role: "main",
          widthPct: 56,
          visualKind: "product-grid",
          rows: 3,
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 24,
          sticky: true,
          visualKind: "mini-cart",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка маркетплейса",
        widthHint: "100%",
        sticky: true,
        description: "Строка поиска, выбор адреса доставки и аккаунт",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Сортировка и активные теги",
        widthHint: "100%",
        description: "Счётчик найденных позиций, сортировка и быстрые теги",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Категории и фильтры (240px)",
        widthHint: "240px",
        sticky: true,
        description: "Дерево категорий + чекбоксы фильтров",
        suggestedBlocks: ["ecom-filter-sidebar"],
      },
      {
        id: "main",
        role: "main",
        label: "Каталог товаров (центр)",
        widthHint: "1fr",
        description: "Плотная сетка товаров с кнопкой «+ В корзину» и +/- количеством",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Мини-корзина / Чек (280px)",
        widthHint: "280px",
        sticky: true,
        description: "Закреплённая правая колонка с выбранными товарами, подитогом и кнопкой оформления",
        suggestedBlocks: ["ecom-mini-cart-rail"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Контакты и помощь",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "catalog-sticky-promo-split",
    category: "catalog-filters",
    label: "Каталог с промо-баннером внутри сетки",
    shortDesc:
      "Левые фильтры + справа промо-баннер категории, товарная сетка и вставка бонусного предложения",
    badge: "Promo + Filters",
    columnsSummary: "280px Filters | 1fr [Banner + Grid]",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 26,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 24,
          sticky: true,
          visualKind: "filters",
        },
        {
          id: "main",
          role: "main",
          widthPct: 76,
          visualKind: "hero-bento",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Навигация и поиск",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Крошки и пиллы подкатегорий",
        widthHint: "100%",
        description: "Быстрое переключение подкатегорий",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Фильтры с чекбоксами",
        widthHint: "280px",
        sticky: true,
        description: "Группы чекбоксов, диапазон цены, бренды и рейтинг",
        suggestedBlocks: ["ecom-filter-sidebar"],
      },
      {
        id: "main",
        role: "main",
        label: "Промо-шапка категории + Сетка",
        widthHint: "1fr",
        description: "Компактный баннер коллекции над сеткой товаров",
        suggestedBlocks: ["ecom-promo-banner", "ecom-product-grid"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Доверие и подборки",
        widthHint: "100%",
        description: "Отзывы, доверие и подписка",
        suggestedBlocks: ["ecom-trust-badges", "ecom-newsletter"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "catalog-list-rows",
    category: "catalog-filters",
    label: "Строчный каталог / B2B & Опт",
    shortDesc:
      "Левые фильтры + горизонтальные строки товаров (фото, артикул, характеристики, остаток на складе, выбор количества)",
    badge: "List Rows / B2B",
    columnsSummary: "260px Filters | 1fr Rows",
    recommendedArchetypes: ["ecommerce", "corporate"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 260,
    defaultGapPx: 24,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 23,
          sticky: true,
          visualKind: "filters",
        },
        {
          id: "main",
          role: "main",
          widthPct: 77,
          visualKind: "product-list",
          rows: 4,
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "B2B Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Поиск по SKU, прайс-лист, корзина заказа",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Панель быстрого поиска и сортировки",
        widthHint: "100%",
        description: "Фильтр по наличию, сортировка по цене/остатку, экспорт сметы",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Технические фильтры (чекбоксы)",
        widthHint: "260px",
        sticky: true,
        description: "Категории, производитель, технические параметры и склад",
        suggestedBlocks: ["ecom-filter-sidebar"],
      },
      {
        id: "main",
        role: "main",
        label: "Строки товаров (List View)",
        widthHint: "1fr",
        description: "Горизонтальные карточки с характеристиками, счётчиком штук и кнопкой заказа",
        suggestedBlocks: ["ecom-product-list"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Реквизиты и поддержка B2B",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "catalog-drawer-minimal",
    category: "catalog-filters",
    label: "Минимализм: Выдвижной фильтр (Drawer)",
    shortDesc:
      "Чистая сетка во всю ширину; фильтры и чекбоксы открываются по кнопке «Фильтры» в боковой шторке",
    badge: "Filter Drawer",
    columnsSummary: "Full Grid + Slide Drawer",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 320,
    defaultGapPx: 24,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "product-grid",
          rows: 3,
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Воздушная навигация и корзина",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Триггер шторки фильтров + Сортировка",
        widthHint: "100%",
        sticky: true,
        description: "Кнопка «Все фильтры (3)» + активные чипсы + сортировка",
        suggestedBlocks: ["ecom-filter-drawer-bar"],
      },
      {
        id: "main",
        role: "main",
        label: "Чистая 4-колоночная сетка",
        widthHint: "100%",
        description: "Крупные карточки с акцентом на фото и быстрый выбор вариантов",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "catalog-split-preview",
    category: "catalog-filters",
    label: "Каталог 50/50: Список + Липкое превью",
    shortDesc:
      "Двухколоночный сплит: слева скроллируемый каталог с фильтрами, справа закреплённый Quick-View товара / подборки",
    badge: "50/50 Split View",
    columnsSummary: "50% Catalog | 50% Sticky Preview",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 300,
    defaultGapPx: 24,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 52,
          visualKind: "product-grid",
          rows: 3,
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 48,
          sticky: true,
          visualKind: "preview-pane",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Навигация и корзина",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Верхние фильтры и поиск",
        widthHint: "100%",
        description: "Категории, чекбоксы и сортировка",
        suggestedBlocks: ["ecom-top-filter-bar"],
      },
      {
        id: "main",
        role: "main",
        label: "Список позиций (50%)",
        widthHint: "52%",
        description: "2-колоночная сетка или список позиций",
        suggestedBlocks: ["ecom-product-grid"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Липкий Quick-View / Карта (50%)",
        widthHint: "48%",
        sticky: true,
        description: "Детальный предпросмотр выбранного товара без ухода со страницы",
        suggestedBlocks: ["ecom-product-detail", "ecom-store-locator"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },

  // =========================================================================
  // 3. PRODUCT DETAIL / PDP (КАРТОЧКА ТОВАРА)
  // =========================================================================
  {
    id: "pdp-classic-2col",
    category: "product-detail",
    label: "Карточка товара: Галерея + Buybox (50/50)",
    shortDesc:
      "Слева слайдер с миниатюрами, справа липкий блок цены, вариантов и «В корзину», ниже — табы и похожие товары",
    badge: "Classic PDP",
    columnsSummary: "52% Gallery | 48% Buybox",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 420,
    defaultGapPx: 36,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 52,
          visualKind: "gallery",
        },
        {
          id: "main",
          role: "main",
          widthPct: 48,
          sticky: true,
          visualKind: "buybox",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка магазина",
        widthHint: "100%",
        sticky: true,
        description: "Поиск и корзина",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Хлебные крошки товара",
        widthHint: "100%",
        description: "Главная › Категория › Подкатегория › Товар",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Галерея товара (52%)",
        widthHint: "52%",
        description: "Главное фото, миниатюры и зум",
        suggestedBlocks: ["ecom-product-gallery"],
      },
      {
        id: "main",
        role: "main",
        label: "Блок покупки / Buybox (48%)",
        widthHint: "48%",
        sticky: true,
        description: "Рейтинг, цена, выбор цвета/размера, кнопка «В корзину», доставка",
        suggestedBlocks: ["ecom-product-buybox"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Характеристики, отзывы и аналоги",
        widthHint: "100%",
        description: "Вкладки описания/характеристик, отзывы и карусель «С этим покупают»",
        suggestedBlocks: [
          "ecom-product-specs-tabs",
          "ecom-product-reviews",
          "ecom-product-carousel",
        ],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "pdp-3col-marketplace",
    category: "product-detail",
    label: "Маркетплейс PDP: 3 колонки",
    shortDesc:
      "Фото (42%) + Характеристики и варианты в центре (33%) + Отдельный правый блок цены, продавца и доставки (25%)",
    badge: "3-Col PDP",
    columnsSummary: "42% Photo | 33% Specs | 25% Buy",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 320,
    defaultGapPx: 24,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 42,
          visualKind: "gallery",
        },
        {
          id: "main",
          role: "main",
          widthPct: 33,
          visualKind: "prose",
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 25,
          sticky: true,
          visualKind: "summary",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка маркетплейса",
        widthHint: "100%",
        sticky: true,
        description: "Поиск, регион и корзина",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Крошки и артикул",
        widthHint: "100%",
        description: "Навигационная цепочка",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Галерея с превью (42%)",
        widthHint: "42%",
        description: "Вертикальная лента миниатюр и основное фото",
        suggestedBlocks: ["ecom-product-gallery"],
      },
      {
        id: "main",
        role: "main",
        label: "Варианты и краткие ТТХ (33%)",
        widthHint: "33%",
        description: "Название, рейтинг, выбор конфигурации и таблица характеристик",
        suggestedBlocks: ["ecom-product-specs-inline"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Карточка покупки и доставки (25%)",
        widthHint: "25%",
        sticky: true,
        description: "Цена, рассрочка, дата доставки, кнопка «В корзину» и продавец",
        suggestedBlocks: ["ecom-product-buybox"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Отзывы и рекомендации",
        widthHint: "100%",
        description: "Блок отзывов и похожие предложения",
        suggestedBlocks: ["ecom-product-reviews", "ecom-product-carousel"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "pdp-gallery-stack",
    category: "product-detail",
    label: "Fashion / Look PDP: Сетка фото + Липкий инфо-блок",
    shortDesc:
      "Слева скроллящаяся сетка 2×2 крупных фото товара (60%), справа закреплённая панель размеров и покупки (40%)",
    badge: "Stacked Photos",
    columnsSummary: "60% Photo Grid | 40% Sticky Info",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 440,
    defaultGapPx: 36,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 60,
          visualKind: "product-grid",
          rows: 2,
        },
        {
          id: "main",
          role: "main",
          widthPct: 40,
          sticky: true,
          visualKind: "buybox",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Навигация и корзина",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Сетка фото 2×2 (60%)",
        widthHint: "60%",
        description: "Крупные кадры с разных ракурсов",
        suggestedBlocks: ["ecom-product-gallery"],
      },
      {
        id: "main",
        role: "main",
        label: "Липкий блок выбора и покупки (40%)",
        widthHint: "40%",
        sticky: true,
        description: "Цена, свотчи цветов, сетка размеров, уход и состав",
        suggestedBlocks: ["ecom-product-buybox"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Дополните образ",
        widthHint: "100%",
        description: "Кросс-селл лента товаров",
        suggestedBlocks: ["ecom-product-carousel"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "pdp-configurator-wide",
    category: "product-detail",
    label: "Конфигуратор товара / Кастом-опции",
    shortDesc:
      "Визуал слева + пошаговый подбор комплектации, материалов, доп. услуг и живой пересчёт стоимости справа",
    badge: "Configurator",
    columnsSummary: "55% Visual | 45% Configurator",
    recommendedArchetypes: ["ecommerce", "landing"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 460,
    defaultGapPx: 32,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 55,
          sticky: true,
          visualKind: "gallery",
        },
        {
          id: "main",
          role: "main",
          widthPct: 45,
          visualKind: "checkout-form",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Навигация",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Верхняя панель модели",
        widthHint: "100%",
        description: "Название серии, рейтинг и базовая цена",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Липкий предпросмотр модели (55%)",
        widthHint: "55%",
        sticky: true,
        description: "Галерея выбранной комплектации",
        suggestedBlocks: ["ecom-product-gallery"],
      },
      {
        id: "main",
        role: "main",
        label: "Панель опций и расчёта (45%)",
        widthHint: "45%",
        description: "Переключатели опций, чекбоксы доп. сервиса и кнопка заказа",
        suggestedBlocks: ["ecom-product-buybox", "calculator"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Сравнение комплектаций и FAQ",
        widthHint: "100%",
        description: "Таблица отличий версий и ответы на вопросы",
        suggestedBlocks: ["ecom-compare-table", "faq"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },

  // =========================================================================
  // 4. CART, CHECKOUT & ACCOUNT (КОРЗИНА, ЧЕКАУТ, СРАВНЕНИЕ)
  // =========================================================================
  {
    id: "cart-split-summary",
    category: "cart-checkout",
    label: "Корзина: Список позиций + Итог заказа",
    shortDesc:
      "Слева (65%) таблица товаров с количеством и кросс-селлом; справа (35%) липкая карточка с промокодом и кнопкой оформления",
    badge: "Cart 65/35",
    columnsSummary: "65% Cart Items | 35% Summary",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1280px",
    defaultSidebarWidthPx: 380,
    defaultGapPx: 32,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 65,
          visualKind: "cart-items",
          rows: 3,
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 35,
          sticky: true,
          visualKind: "summary",
        },
      ],
      hasBelowFold: true,
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка магазина",
        widthHint: "100%",
        description: "Лого и ссылка «Вернуться в каталог»",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Прогресс бесплатной доставки",
        widthHint: "100%",
        description: "Полоса «Добавьте ещё на 500 ₽ до бесплатной доставки»",
        suggestedBlocks: ["ecom-announcement-bar"],
      },
      {
        id: "main",
        role: "main",
        label: "Список товаров в корзине (65%)",
        widthHint: "65%",
        description: "Карточки позиций в корзине с +/-, удалением и избранным",
        suggestedBlocks: ["ecom-cart-items"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Итог заказа (35%)",
        widthHint: "35%",
        sticky: true,
        description: "Подитог, поле промокода, доставка и «Перейти к оформлению»",
        suggestedBlocks: ["ecom-order-summary"],
      },
      {
        id: "below-fold",
        role: "below-fold",
        label: "Добавить к заказу (Cross-sell)",
        widthHint: "100%",
        description: "Аксессуары и импульсные товары в 1 клик",
        suggestedBlocks: ["ecom-product-carousel", "ecom-trust-badges"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Гарантии возврата и оплата",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "checkout-2col-express",
    category: "cart-checkout",
    label: "Оформление заказа (Checkout 60/40)",
    shortDesc:
      "Чистый чекаут без отвлечений: слева пошаговая форма контактов, доставки и оплаты; справа — состав заказа",
    badge: "Checkout Flow",
    columnsSummary: "60% Form Steps | 40% Order",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1280px",
    defaultSidebarWidthPx: 420,
    defaultGapPx: 36,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 60,
          visualKind: "checkout-form",
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 40,
          sticky: true,
          visualKind: "summary",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Упрощённая шапка чекаута",
        widthHint: "100%",
        description: "Лого, телефон поддержки и бейдж защищённой оплаты",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "main",
        role: "main",
        label: "Шаги оформления (60%)",
        widthHint: "60%",
        description: "1. Контакты → 2. Способ доставки → 3. Оплата",
        suggestedBlocks: ["ecom-checkout-form"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Состав заказа и итог (40%)",
        widthHint: "40%",
        sticky: true,
        description: "Мини-список товаров, промокод, налоги и итоговая сумма",
        suggestedBlocks: ["ecom-order-summary", "ecom-trust-badges"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Компактный футер",
        widthHint: "100%",
        description: "Политика конфиденциальности и оферта",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "wishlist-compare-grid",
    category: "cart-checkout",
    label: "Сравнение товаров и Избранное",
    shortDesc:
      "Табы «Сравнение / Избранное» + матрица характеристик с липкой левой колонкой параметров",
    badge: "Compare Matrix",
    columnsSummary: "Sticky Labels + Scroll Columns",
    recommendedArchetypes: ["ecommerce"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 240,
    defaultGapPx: 20,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "product-grid",
          rows: 2,
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Счётчики избранного и сравнения",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Переключатель отличий",
        widthHint: "100%",
        description: "Чекбокс «Показать только различия» и очистка списка",
        suggestedBlocks: ["ecom-catalog-toolbar"],
      },
      {
        id: "main",
        role: "main",
        label: "Матрица сравнения",
        widthHint: "100%",
        description: "Карточки товаров над таблицей сравнения характеристик",
        suggestedBlocks: ["ecom-compare-table"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "order-tracking-portal",
    category: "cart-checkout",
    label: "Кабинет покупателя и заказы",
    shortDesc:
      "Левое меню разделов (Заказы, Избранное, Адреса, Бонусы) + правая рабочая область со статусами доставки",
    badge: "Account Sidebar",
    columnsSummary: "240px Menu | 1fr Orders",
    recommendedArchetypes: ["ecommerce", "corporate"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 240,
    defaultGapPx: 28,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 22,
          sticky: true,
          visualKind: "category-tree",
        },
        {
          id: "main",
          role: "main",
          widthPct: 78,
          visualKind: "product-list",
          rows: 3,
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка аккаунта",
        widthHint: "100%",
        sticky: true,
        description: "Каталог, профиль и корзина",
        suggestedBlocks: ["ecom-header"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Навигация кабинета (240px)",
        widthHint: "240px",
        sticky: true,
        description: "Профиль, Мои заказы, Избранное, Возвраты, Настройки",
        suggestedBlocks: ["ecom-category-sidebar"],
      },
      {
        id: "main",
        role: "main",
        label: "История заказов и трекинг",
        widthHint: "1fr",
        description: "Таймлайн доставки заказа, повтор покупки и чеки",
        suggestedBlocks: ["ecom-order-tracking", "ecom-product-grid"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Поддержка клиентов",
        suggestedBlocks: ["footer"],
      },
    ],
  },

  // =========================================================================
  // 5. UNIVERSAL & EDITORIAL / PORTALS
  // =========================================================================
  {
    id: "landing-single-flow",
    category: "universal-editorial",
    label: "Классический поток (Landing / Corp)",
    shortDesc:
      "Последовательная одноколоночная лента полноширинных секций сверху вниз",
    badge: "Single Flow",
    columnsSummary: "Header + Stack + Footer",
    recommendedArchetypes: ["landing", "corporate", "content"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 280,
    defaultGapPx: 24,
    supportsSidebarToggle: false,
    wireframe: {
      hasHeader: true,
      hasHeroBand: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 100,
          visualKind: "prose",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка",
        widthHint: "100%",
        sticky: true,
        description: "Верхняя навигация",
        suggestedBlocks: ["header"],
      },
      {
        id: "hero",
        role: "hero",
        label: "Первый экран",
        widthHint: "100%",
        description: "Hero-секция с основным оффером",
        suggestedBlocks: ["hero", "corp-hero", "docs-hero"],
      },
      {
        id: "main",
        role: "main",
        label: "Основная лента секций",
        widthHint: "100%",
        description: "Любые секции лендинга, корпоративного или контент-сайта",
        suggestedBlocks: ["features", "pricing", "testimonials", "faq", "cta"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал сайта",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "docs-holy-grail",
    category: "universal-editorial",
    label: "Портал знаний: 3 колонки (Holy Grail)",
    shortDesc:
      "Липкое дерево разделов слева (250px) + статья/документация по центру + оглавление TOC справа (220px)",
    badge: "Holy Grail",
    columnsSummary: "250px Nav | 1fr Prose | 220px TOC",
    recommendedArchetypes: ["content", "corporate"],
    defaultContainerMaxWidth: "1600px",
    defaultSidebarWidthPx: 250,
    defaultGapPx: 28,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      hasTopToolbar: true,
      columns: [
        {
          id: "sidebar-left",
          role: "sidebar-left",
          widthPct: 22,
          sticky: true,
          visualKind: "category-tree",
        },
        {
          id: "main",
          role: "main",
          widthPct: 58,
          visualKind: "prose",
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 20,
          sticky: true,
          visualKind: "toc",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка портала",
        widthHint: "100%",
        sticky: true,
        description: "Поиск ⌘K, версия SDK, ссылки",
        suggestedBlocks: ["header"],
      },
      {
        id: "toolbar",
        role: "toolbar",
        label: "Поиск и версия",
        widthHint: "100%",
        description: "Быстрый фильтр разделов",
        suggestedBlocks: ["docs-hero"],
      },
      {
        id: "sidebar-left",
        role: "sidebar-left",
        label: "Дерево документации (250px)",
        widthHint: "250px",
        sticky: true,
        description: "Навигация по главам",
        suggestedBlocks: ["docs-sidebar-guide"],
      },
      {
        id: "main",
        role: "main",
        label: "Контент / Спецификация",
        widthHint: "1fr",
        description: "Статьи, API-справочник и примеры кода",
        suggestedBlocks: ["article-reader", "api-reference"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Оглавление On This Page (220px)",
        widthHint: "220px",
        sticky: true,
        description: "Якорные ссылки текущей страницы",
        suggestedBlocks: ["changelog-releases"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
  {
    id: "editorial-2col-feed",
    category: "universal-editorial",
    label: "Журнал / Блог: Лента + Правая колонка",
    shortDesc:
      "68% лента статей и обзоров слева + 32% закреплённая правая колонка (рассылка, авторы, теги)",
    badge: "Editorial 68/32",
    columnsSummary: "68% Feed | 32% Sticky Rail",
    recommendedArchetypes: ["content", "corporate"],
    defaultContainerMaxWidth: "1440px",
    defaultSidebarWidthPx: 340,
    defaultGapPx: 32,
    supportsSidebarToggle: true,
    wireframe: {
      hasHeader: true,
      hasHeroBand: true,
      columns: [
        {
          id: "main",
          role: "main",
          widthPct: 68,
          visualKind: "product-grid",
          rows: 2,
        },
        {
          id: "sidebar-right",
          role: "sidebar-right",
          widthPct: 32,
          sticky: true,
          visualKind: "summary",
        },
      ],
      hasFooter: true,
    },
    zones: [
      {
        id: "header",
        role: "header",
        label: "Шапка издания",
        widthHint: "100%",
        sticky: true,
        description: "Рубрики, поиск и подписка",
        suggestedBlocks: ["header"],
      },
      {
        id: "hero",
        role: "hero",
        label: "Главная статья номера",
        widthHint: "100%",
        description: "Masthead или слайдер выпусков",
        suggestedBlocks: ["docs-hero"],
      },
      {
        id: "main",
        role: "main",
        label: "Лента материалов (68%)",
        widthHint: "68%",
        description: "Статьи, руководства и релизы",
        suggestedBlocks: ["featured-editorial", "blog"],
      },
      {
        id: "sidebar-right",
        role: "sidebar-right",
        label: "Боковая колонка (32%)",
        widthHint: "32%",
        sticky: true,
        description: "Форма рассылки, топ авторов и популярные теги",
        suggestedBlocks: ["newsletter-archive", "author-dispatch"],
      },
      {
        id: "footer",
        role: "footer",
        label: "Футер",
        widthHint: "100%",
        description: "Подвал",
        suggestedBlocks: ["footer"],
      },
    ],
  },
];

export function getPageSkeletonById(id: string): PageSkeletonPreset {
  return (
    PAGE_SKELETON_PRESETS.find((preset) => preset.id === id) ??
    PAGE_SKELETON_PRESETS[0]
  );
}

export function createDefaultSkeletonConfig(
  skeletonId = "catalog-left-sidebar",
): ActiveSkeletonConfig {
  const preset = getPageSkeletonById(skeletonId);
  return {
    skeletonId: preset.id,
    containerMaxWidth: preset.defaultContainerMaxWidth,
    sidebarWidthPx: preset.defaultSidebarWidthPx,
    gapPx: preset.defaultGapPx,
    stickySidebar: preset.wireframe.columns.some((c) => Boolean(c.sticky)),
    includeAnnouncementBar: Boolean(preset.wireframe.hasAnnouncementBar),
    includeTopToolbar: Boolean(preset.wireframe.hasTopToolbar),
    includeBelowFold: Boolean(preset.wireframe.hasBelowFold),
  };
}