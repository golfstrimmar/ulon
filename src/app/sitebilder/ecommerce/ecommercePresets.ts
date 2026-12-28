import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
import type {
  EcommerceBlockType,
  EcommerceContentBlockType,
  EcommerceDisplayMode,
} from "@/actions/ai/builders/ecommerce/ecommerceTypes";
import type { TopicPresetChip } from "../aiSiteBuilderPresets";
import type { SkeletonZoneRole } from "../skeletons/pageSkeletonPresets";

export type EcommerceBlockCategory =
  | "chrome"
  | "catalog"
  | "merch"
  | "pdp"
  | "checkout";

export interface EcommerceCategoryMeta {
  id: EcommerceBlockCategory;
  label: string;
}

export const ECOMMERCE_CATEGORIES: EcommerceCategoryMeta[] = [
  { id: "chrome", label: "Шапка, Промо-полоса, Hero & Футер" },
  { id: "catalog", label: "Каталог, Фильтры, Чекбоксы & Списки" },
  { id: "merch", label: "Витрина, Акции, Наборы & Доверие" },
  { id: "pdp", label: "Карточка товара (PDP) & Отзывы" },
  { id: "checkout", label: "Корзина, Чекаут, Сравнение & Заказы" },
];

export interface EcommerceDisplayModeOption {
  id: EcommerceDisplayMode;
  label: string;
  desc: string;
  templateHint: string;
  hideLayoutPicker?: boolean;
}

export const ECOMMERCE_DISPLAY_MODES: Partial<
  Record<EcommerceBlockType, EcommerceDisplayModeOption[]>
> = {
  "ecom-announcement-bar": [
    {
      id: "promo-shipping-bar",
      label: "Бесплатная доставка / Прогресс",
      desc: "Полоса порога бесплатной доставки + кнопка копирования промокода",
      templateHint: "promo bar",
      hideLayoutPicker: true,
    },
    {
      id: "promo-countdown",
      label: "Таймер акции",
      desc: "Обратный отсчёт до конца распродажи с кнопкой перехода",
      templateHint: "countdown bar",
      hideLayoutPicker: true,
    },
  ],
  "ecom-header": [
    {
      id: "ecom-header-marketplace",
      label: "Marketplace Header",
      desc: "Поиск по каталогу, кнопка «Каталог», избранное, счётчик корзины",
      templateHint: "ecom header",
      hideLayoutPicker: true,
    },
    {
      id: "ecom-header-minimal",
      label: "Boutique / Minimal",
      desc: "Центрированный логотип, лаконичные коллекции, иконки поиска и корзины",
      templateHint: "boutique header",
      hideLayoutPicker: true,
    },
  ],
  "ecom-hero": [
    {
      id: "hero-split-promo",
      label: "Split Promo + Товар дня",
      desc: "Оффер коллекции слева + карточка флагманского товара со скидкой справа",
      templateHint: "ecom split",
    },
    {
      id: "hero-slider-collection",
      label: "Слайдер коллекций (3 слайда)",
      desc: "Полноширинный баннер-слайдер сезонных дропов и акций",
      templateHint: "bunner-slider.json",
      hideLayoutPicker: true,
    },
    {
      id: "hero-full-editorial",
      label: "Lookbook Fullscreen",
      desc: "Крупный атмосферный баннер с CTA в коллекцию",
      templateHint: "lookbook hero",
      hideLayoutPicker: true,
    },
  ],
  "ecom-category-grid": [
    {
      id: "category-cards",
      label: "Карточки с фото и счётчиком",
      desc: "Сетка категорий с фото, названием и количеством товаров",
      templateHint: "category cards",
    },
    {
      id: "category-bento",
      label: "Bento-мозаика категорий",
      desc: "Крупные и компактные плитки ключевых разделов",
      templateHint: "bento tiles",
      hideLayoutPicker: true,
    },
    {
      id: "category-pills",
      label: "Компактные пиллы",
      desc: "Горизонтальная лента быстрых тегов категорий",
      templateHint: "category strip",
      hideLayoutPicker: true,
    },
  ],
  "ecom-category-sidebar": [
    {
      id: "sidebar-tree-counts",
      label: "Дерево категорий со счётчиками",
      desc: "Раскрывающиеся группы каталога и бейджи количества позиций",
      templateHint: "category tree",
      hideLayoutPicker: true,
    },
  ],
  "ecom-catalog-toolbar": [
    {
      id: "toolbar-sort-chips",
      label: "Крошки + Чипсы + Сортировка",
      desc: "Хлебные крошки, счётчик найденных товаров, активные фильтры, select и Grid/List",
      templateHint: "catalog toolbar",
      hideLayoutPicker: true,
    },
    {
      id: "toolbar-breadcrumbs-only",
      label: "Только крошки и заголовок",
      desc: "Лаконичная панель навигации для карточки товара (PDP)",
      templateHint: "breadcrumbs",
      hideLayoutPicker: true,
    },
  ],
  "ecom-filter-sidebar": [
    {
      id: "sidebar-checkbox-facets",
      label: "Чекбоксы + Цена + Свотчи",
      desc: "Полный набор фасетных фильтров: категории, бренды, слайдер цены, цвет, размер, наличие",
      templateHint: "facet sidebar",
      hideLayoutPicker: true,
    },
  ],
  "ecom-top-filter-bar": [
    {
      id: "top-filters-dropdown",
      label: "Дропдауны + Чекбоксы",
      desc: "Горизонтальная панель фильтров с выпадающими чекбоксами и сбросом",
      templateHint: "top dropdowns",
      hideLayoutPicker: true,
    },
    {
      id: "top-filters-pills",
      label: "Быстрые теги-фильтры",
      desc: "Строка переключателей категорий и ценовых диапазонов",
      templateHint: "filter pills",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-grid": [
    {
      id: "grid-3col-detailed",
      label: "3 колонки (Детальная карточка)",
      desc: "Фото, рейтинг, бренд, выбор цвета/размера, цена, старая цена и кнопка «В корзину»",
      templateHint: "3-col cards",
      hideLayoutPicker: true,
    },
    {
      id: "grid-4col-compact",
      label: "4 колонки (Плотная витрина)",
      desc: "Компактные карточки для широких каталогов без сайдбара",
      templateHint: "4-col grid",
      hideLayoutPicker: true,
    },
    {
      id: "grid-2col-editorial",
      label: "2 колонки (Крупный lookbook)",
      desc: "Крупные фото-карточки для fashion, мебели и 50/50 сплитов",
      templateHint: "2-col large",
      hideLayoutPicker: true,
    },
    {
      id: "grid-load-more",
      label: "Сетка + «Показать ещё»",
      desc: "Расширяемая сетка из 9+ товаров с кнопкой Load More",
      templateHint: "cards-more.json",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-list": [
    {
      id: "list-b2b-sku",
      label: "B2B / Опт-строки с SKU и Qty",
      desc: "Артикул, характеристики, статус склада, счётчик +/- и быстрый заказ",
      templateHint: "b2b rows",
      hideLayoutPicker: true,
    },
    {
      id: "list-spec-cards",
      label: "Широкие карточки с ТТХ",
      desc: "Фото слева + подробные параметры по центру + цена и покупка справа",
      templateHint: "spec rows",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-carousel": [
    {
      id: "carousel-bestsellers",
      label: "Карусель «Хиты продаж»",
      desc: "Горизонтальная лента товаров со стрелками прокрутки",
      templateHint: "carousel.json",
      hideLayoutPicker: true,
    },
    {
      id: "carousel-recently-viewed",
      label: "Полка «Вы недавно смотрели»",
      desc: "Компактные карточки просмотренных позиций",
      templateHint: "recent shelf",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-tabs": [
    {
      id: "tabs-collections",
      label: "Табы: Хиты / Новинки / Скидки",
      desc: "Переключаемые полки товаров с живой фильтрацией",
      templateHint: "tabs.json",
      hideLayoutPicker: true,
    },
  ],
  "ecom-bento-showcase": [
    {
      id: "bento-mosaic-3",
      label: "Мозаика 3 плитки",
      desc: "Крупная главная коллекция + 2 вертикальных промо-блока",
      templateHint: "bento-3",
      hideLayoutPicker: true,
    },
    {
      id: "bento-mosaic-5",
      label: "Мозаика 5 плиток",
      desc: "Разноразмерная витрина категорий и подборок",
      templateHint: "bento-5",
      hideLayoutPicker: true,
    },
  ],
  "ecom-promo-banner": [
    {
      id: "banner-split-cta",
      label: "Сплит-баннер коллекции",
      desc: "Заголовок акции, промокод и переход в раздел",
      templateHint: "promo split",
      hideLayoutPicker: true,
    },
    {
      id: "banner-coupon-card",
      label: "Карточка с купоном",
      desc: "Выделенная плашка с копируемым промокодом",
      templateHint: "coupon card",
      hideLayoutPicker: true,
    },
  ],
  "ecom-flash-deals": [
    {
      id: "deals-timer-grid",
      label: "Таймер + карточки остатков",
      desc: "Живой обратный отсчёт + товары со шкалой «Осталось 4 шт.»",
      templateHint: "flash deals",
      hideLayoutPicker: true,
    },
  ],
  "ecom-bundle-offer": [
    {
      id: "bundle-checkboxes",
      label: "Набор с чекбоксами «Вместе дешевле»",
      desc: "Выбор компонентов комплекта чекбоксами + пересчёт экономии",
      templateHint: "bundle calc",
      hideLayoutPicker: true,
    },
  ],
  "ecom-lookbook-media": [
    {
      id: "lookbook-hotspots",
      label: "Образ с интерактивными точками",
      desc: "Фотография с кликабельными хотспотами позиций",
      templateHint: "hotspots",
      hideLayoutPicker: true,
    },
  ],
  "ecom-trust-badges": [
    {
      id: "trust-4col-icons",
      label: "4 гарантии сервиса",
      desc: "Доставка, безопасная оплата, 30 дней возврата, 2 года гарантии",
      templateHint: "trust strip",
      hideLayoutPicker: true,
    },
  ],
  "ecom-newsletter": [
    {
      id: "newsletter-discount",
      label: "Скидка -10% за подписку",
      desc: "Форма email с выдачей приветственного промокода",
      templateHint: "shild.json",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-gallery": [
    {
      id: "pdp-gallery-thumbs",
      label: "Главное фото + Миниатюры",
      desc: "Классическая PDP-галерея с переключением ракурсов",
      templateHint: "double-slider.json",
      hideLayoutPicker: true,
    },
    {
      id: "pdp-gallery-2x2",
      label: "Сетка крупных фото 2×2",
      desc: "Editorial-раскладка фотографий для fashion-товаров",
      templateHint: "2x2 stack",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-buybox": [
    {
      id: "pdp-buybox-variants",
      label: "Варианты + Количество + Корзина",
      desc: "Свотчи цвета, размеры, рейтинг, +/- qty, «В корзину» и сроки доставки",
      templateHint: "buybox",
      hideLayoutPicker: true,
    },
    {
      id: "pdp-buybox-subscription",
      label: "Разовая покупка / Подписка",
      desc: "Радио-переключатель «Разово» vs «Регулярно со скидкой -15%»",
      templateHint: "subscribe box",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-specs-tabs": [
    {
      id: "pdp-specs-tabs",
      label: "Табы: Описание / ТТХ / Доставка",
      desc: "Переключаемые вкладки подробной информации о товаре",
      templateHint: "tabs.json",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-specs-inline": [
    {
      id: "pdp-specs-table",
      label: "Таблица характеристик",
      desc: "Компактные пары «Параметр — Значение» для центральной колонки PDP",
      templateHint: "specs table",
      hideLayoutPicker: true,
    },
  ],
  "ecom-product-reviews": [
    {
      id: "pdp-reviews-rating-bars",
      label: "Сводка оценок + Фильтр отзывов",
      desc: "Гистограмма звёзд (5★..1★), фильтр «С фото / Проверенные» и карточки отзывов",
      templateHint: "reviews hub",
      hideLayoutPicker: true,
    },
  ],
  "ecom-cart-items": [
    {
      id: "cart-rows-editable",
      label: "Редактируемые строки корзины",
      desc: "Изменение количества +/-, перенос в избранное, удаление и пересчёт суммы",
      templateHint: "cart rows",
      hideLayoutPicker: true,
    },
  ],
  "ecom-order-summary": [
    {
      id: "summary-promo-sticky",
      label: "Итог заказа + Промокод",
      desc: "Подитог, ввод промокода, расчёт доставки и кнопка оформления",
      templateHint: "order summary",
      hideLayoutPicker: true,
    },
  ],
  "ecom-checkout-form": [
    {
      id: "checkout-3step",
      label: "3-шаговая форма чекаута",
      desc: "Контакты, выбор доставки (Курьер / ПВЗ), оплата картой / при получении",
      templateHint: "checkout form",
      hideLayoutPicker: true,
    },
  ],
  "ecom-compare-table": [
    {
      id: "compare-diff-toggle",
      label: "Сравнение + «Только различия»",
      desc: "Таблица характеристик с чекбоксом скрытия совпадающих строк",
      templateHint: "compare matrix",
      hideLayoutPicker: true,
    },
  ],
  "ecom-order-tracking": [
    {
      id: "tracking-timeline",
      label: "Статус и таймлайн доставки",
      desc: "Этапы сборки и доставки заказа с номером отслеживания",
      templateHint: "order timeline",
      hideLayoutPicker: true,
    },
  ],
  "ecom-store-locator": [
    {
      id: "locator-split-list",
      label: "Пункты выдачи и бутики",
      desc: "Список адресов с графиком работы и фильтром наличия",
      templateHint: "store list",
      hideLayoutPicker: true,
    },
  ],
};

export interface EcommerceBlockCatalogItem {
  type: EcommerceBlockType;
  label: string;
  shortDesc: string;
  category: EcommerceBlockCategory;
  repeatable: boolean;
  defaultZoneRole: SkeletonZoneRole;
  defaultLayout: SectionLayoutVariant;
  defaultDisplayMode?: EcommerceDisplayMode;
}

export const ECOMMERCE_BLOCK_CATALOG: EcommerceBlockCatalogItem[] = [
  // CHROME
  {
    type: "ecom-announcement-bar",
    label: "Промо-полоса (Top Bar)",
    shortDesc: "Бесплатная доставка, купон или таймер",
    category: "chrome",
    repeatable: false,
    defaultZoneRole: "top-bar",
    defaultLayout: "centered",
    defaultDisplayMode: "promo-shipping-bar",
  },
  {
    type: "ecom-header",
    label: "Шапка магазина",
    shortDesc: "Поиск, каталог, избранное, корзина",
    category: "chrome",
    repeatable: false,
    defaultZoneRole: "header",
    defaultLayout: "auto",
    defaultDisplayMode: "ecom-header-marketplace",
  },
  {
    type: "header",
    label: "Стандартный Header",
    shortDesc: "Классическая шапка (если нужна без счётчика)",
    category: "chrome",
    repeatable: false,
    defaultZoneRole: "header",
    defaultLayout: "auto",
  },
  {
    type: "ecom-hero",
    label: "Storefront Hero",
    shortDesc: "Баннер коллекции, слайдер или товар дня",
    category: "chrome",
    repeatable: true,
    defaultZoneRole: "hero",
    defaultLayout: "split-left",
    defaultDisplayMode: "hero-split-promo",
  },
  {
    type: "footer",
    label: "Футер магазина",
    shortDesc: "Колонки каталога, оплата, возврат",
    category: "chrome",
    repeatable: false,
    defaultZoneRole: "footer",
    defaultLayout: "auto",
  },

  // CATALOG & FILTERS
  {
    type: "ecom-catalog-toolbar",
    label: "Панель сортировки и крошки",
    shortDesc: "Крошки, активные чипсы, сортировка, Grid/List",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "toolbar",
    defaultLayout: "centered",
    defaultDisplayMode: "toolbar-sort-chips",
  },
  {
    type: "ecom-filter-sidebar",
    label: "Сайдбар фильтров (Чекбоксы)",
    shortDesc: "Чекбоксы категорий/брендов, цена, цвета, размеры",
    category: "catalog",
    repeatable: false,
    defaultZoneRole: "sidebar-left",
    defaultLayout: "centered",
    defaultDisplayMode: "sidebar-checkbox-facets",
  },
  {
    type: "ecom-category-sidebar",
    label: "Дерево категорий (Sidebar)",
    shortDesc: "Вертикальный рубрикатор со счётчиками",
    category: "catalog",
    repeatable: false,
    defaultZoneRole: "sidebar-left",
    defaultLayout: "centered",
    defaultDisplayMode: "sidebar-tree-counts",
  },
  {
    type: "ecom-top-filter-bar",
    label: "Горизонтальные фильтры",
    shortDesc: "Выпадающие чекбоксы и пиллы над сеткой",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "toolbar",
    defaultLayout: "centered",
    defaultDisplayMode: "top-filters-dropdown",
  },
  {
    type: "ecom-filter-drawer-bar",
    label: "Триггер Drawer-фильтра",
    shortDesc: "Кнопка выдвижной панели фильтров + чипсы",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "toolbar",
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },
  {
    type: "ecom-product-grid",
    label: "Сетка товаров",
    shortDesc: "2–4 колонки карточек с фильтрацией и корзиной",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "grid-3col-detailed",
  },
  {
    type: "ecom-product-list",
    label: "Строчный список товаров (B2B)",
    shortDesc: "SKU, характеристики, остаток, +/- количество",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "list-b2b-sku",
  },
  {
    type: "ecom-category-grid",
    label: "Плитки категорий",
    shortDesc: "Карточки разделов каталога со счётчиками",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "category-cards",
  },
  {
    type: "ecom-product-carousel",
    label: "Карусель товаров",
    shortDesc: "Лента хитов продаж или просмотренных товаров",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "below-fold",
    defaultLayout: "centered",
    defaultDisplayMode: "carousel-bestsellers",
  },
  {
    type: "ecom-product-tabs",
    label: "Табы подборок товаров",
    shortDesc: "Переключатель «Хиты / Новинки / Скидки»",
    category: "catalog",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "tabs-collections",
  },

  // MERCHANDISING
  {
    type: "ecom-bento-showcase",
    label: "Bento-витрина коллекций",
    shortDesc: "Мозаика промо-плиток разного формата",
    category: "merch",
    repeatable: true,
    defaultZoneRole: "hero",
    defaultLayout: "bento",
    defaultDisplayMode: "bento-mosaic-3",
  },
  {
    type: "ecom-promo-banner",
    label: "Промо-баннер / Купон",
    shortDesc: "Инлайн-акция внутри каталога или купон",
    category: "merch",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "banner-split-cta",
  },
  {
    type: "ecom-flash-deals",
    label: "Распродажа с таймером",
    shortDesc: "Ограниченные предложения и шкала остатков",
    category: "merch",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "deals-timer-grid",
  },
  {
    type: "ecom-bundle-offer",
    label: "Комплекты «Вместе дешевле»",
    shortDesc: "Чекбоксы доп. товаров с расчётом выгоды",
    category: "merch",
    repeatable: true,
    defaultZoneRole: "below-fold",
    defaultLayout: "centered",
    defaultDisplayMode: "bundle-checkboxes",
  },
  {
    type: "ecom-lookbook-media",
    label: "Lookbook Shop-the-Look",
    shortDesc: "Фото образа с кликабельными точками товаров",
    category: "merch",
    repeatable: true,
    defaultZoneRole: "sidebar-left",
    defaultLayout: "centered",
    defaultDisplayMode: "lookbook-hotspots",
  },
  {
    type: "ecom-trust-badges",
    label: "Гарантии и доставка",
    shortDesc: "4 карточки доверия: доставка, возврат, оплата",
    category: "merch",
    repeatable: true,
    defaultZoneRole: "below-fold",
    defaultLayout: "centered",
    defaultDisplayMode: "trust-4col-icons",
  },
  {
    type: "ecom-newsletter",
    label: "Подписка на скидку -10%",
    shortDesc: "Email-захват с приветственным купоном",
    category: "merch",
    repeatable: true,
    defaultZoneRole: "below-fold",
    defaultLayout: "centered",
    defaultDisplayMode: "newsletter-discount",
  },

  // PDP
  {
    type: "ecom-product-gallery",
    label: "Галерея товара (PDP)",
    shortDesc: "Слайдер с миниатюрами или сетка фото 2×2",
    category: "pdp",
    repeatable: true,
    defaultZoneRole: "sidebar-left",
    defaultLayout: "centered",
    defaultDisplayMode: "pdp-gallery-thumbs",
  },
  {
    type: "ecom-product-buybox",
    label: "Блок покупки (Buybox)",
    shortDesc: "Цена, свотчи, размеры, +/-, «В корзину»",
    category: "pdp",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "pdp-buybox-variants",
  },
  {
    type: "ecom-product-specs-tabs",
    label: "Табы характеристик (PDP)",
    shortDesc: "Описание, спецификация, доставка и уход",
    category: "pdp",
    repeatable: true,
    defaultZoneRole: "below-fold",
    defaultLayout: "centered",
    defaultDisplayMode: "pdp-specs-tabs",
  },
  {
    type: "ecom-product-specs-inline",
    label: "Таблица ТТХ (Inline)",
    shortDesc: "Параметры товара для центральной колонки PDP",
    category: "pdp",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "pdp-specs-table",
  },
  {
    type: "ecom-product-reviews",
    label: "Отзывы и рейтинг товара",
    shortDesc: "Шкала оценок 5★..1★, фильтр и отзывы",
    category: "pdp",
    repeatable: true,
    defaultZoneRole: "below-fold",
    defaultLayout: "centered",
    defaultDisplayMode: "pdp-reviews-rating-bars",
  },
  {
    type: "ecom-product-detail",
    label: "Quick-View превью товара",
    shortDesc: "Компактная карточка для сплит-каталогов",
    category: "pdp",
    repeatable: true,
    defaultZoneRole: "sidebar-right",
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },

  // CART, CHECKOUT, COMPARE, ACCOUNT
  {
    type: "ecom-mini-cart-rail",
    label: "Боковая мини-корзина (Rail)",
    shortDesc: "Правая колонка заказа для 3-col маркетплейса",
    category: "checkout",
    repeatable: false,
    defaultZoneRole: "sidebar-right",
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },
  {
    type: "ecom-cart-items",
    label: "Список товаров корзины",
    shortDesc: "Позиции заказа с +/- , удалением и суммой",
    category: "checkout",
    repeatable: false,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "cart-rows-editable",
  },
  {
    type: "ecom-order-summary",
    label: "Итог заказа + Промокод",
    shortDesc: "Подитог, купон, доставка, кнопка чекаута",
    category: "checkout",
    repeatable: false,
    defaultZoneRole: "sidebar-right",
    defaultLayout: "centered",
    defaultDisplayMode: "summary-promo-sticky",
  },
  {
    type: "ecom-checkout-form",
    label: "Форма оформления (Checkout)",
    shortDesc: "Контакты, способ доставки и оплата",
    category: "checkout",
    repeatable: false,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "checkout-3step",
  },
  {
    type: "ecom-compare-table",
    label: "Таблица сравнения товаров",
    shortDesc: "Сравнение моделей + тумблер «Только отличия»",
    category: "checkout",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "compare-diff-toggle",
  },
  {
    type: "ecom-order-tracking",
    label: "Статус и трекинг заказа",
    shortDesc: "Таймлайн доставки и история покупок",
    category: "checkout",
    repeatable: true,
    defaultZoneRole: "main",
    defaultLayout: "centered",
    defaultDisplayMode: "tracking-timeline",
  },
  {
    type: "ecom-store-locator",
    label: "Пункты выдачи и магазины",
    shortDesc: "Список точек самовывоза с фильтром наличия",
    category: "checkout",
    repeatable: true,
    defaultZoneRole: "sidebar-right",
    defaultLayout: "centered",
    defaultDisplayMode: "locator-split-list",
  },
];

const NATIVE_ECOMMERCE_BLOCK_SET = new Set<string>(
  ECOMMERCE_BLOCK_CATALOG.filter(
    (item) => item.type !== "header" && item.type !== "footer",
  ).map((item) => item.type),
);

export function isNativeEcommerceBlockType(
  type: string,
): type is EcommerceContentBlockType {
  return NATIVE_ECOMMERCE_BLOCK_SET.has(type);
}

export const ECOMMERCE_TOPIC_PRESETS: TopicPresetChip[] = [
  {
    label: "🎧 Tech & Gadgets Store",
    prompt:
      "Modern consumer electronics & audio storefront 'VoltGear' — wireless headphones, mechanical keyboards, smart home gear with faceted brand/price filters and fast delivery.",
    usp: "Same-day dispatch, 2-year warranty & interactive spec comparison",
    audience: "Tech enthusiasts, remote professionals & gamers",
    tone: "saas",
  },
  {
    label: "🧥 Minimalist Fashion Boutique",
    prompt:
      "Contemporary Scandinavian apparel & footwear online store 'KRONO Studio' — organic wool coats, capsule wardrobe essentials, size/color filters and lookbooks.",
    usp: "Timeless Nordic tailoring crafted from certified organic textiles",
    audience: "Style-conscious urban professionals",
    tone: "editorial",
  },
  {
    label: "⚙️ B2B Hardware & Tools Supply",
    prompt:
      "Industrial tools, power equipment & fasteners B2B catalog 'ProBuild Supply' — SKU search, bulk tier pricing, stock levels and quick-order list rows.",
    usp: "Direct wholesale pricing with instant VAT invoicing and pallet shipping",
    audience: "Contractors, procurement officers & workshop managers",
    tone: "bold",
  },
  {
    label: "☕ Specialty Coffee & Ceramics",
    prompt:
      "Artisanal specialty coffee roastery & ceramic brew gear shop 'RoastCraft' — single-origin beans, grind selectors, recurring coffee subscriptions and brewing kits.",
    usp: "Roasted to order every Tuesday with 15% off recurring subscriptions",
    audience: "Home baristas & specialty coffee lovers",
    tone: "friendly",
  },
  {
    label: "✨ Clean Skincare & Beauty",
    prompt:
      "Botanical skincare & dermatological beauty storefront 'PureDew Lab' — serums, SPF, routine bundles with skin-type checkbox filters and verified reviews.",
    usp: "Clinically tested clean formulas with 30-day glow guarantee",
    audience: "Skincare shoppers seeking transparent active ingredients",
    tone: "luxury",
  },
];