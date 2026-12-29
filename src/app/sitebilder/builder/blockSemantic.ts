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
  header: { semantic: "banner", label: "Шапка" },
  footer: { semantic: "banner", label: "Подвал" },
  "ecom-header": { semantic: "banner", label: "Шапка" },
  "ecom-announcement-bar": { semantic: "banner", label: "Полоса" },
  "top-bar": { semantic: "banner", label: "Полоса" },

  // Hero / banners
  hero: { semantic: "banner", label: "Баннер" },
  "corp-hero": { semantic: "banner", label: "Баннер" },
  "docs-hero": { semantic: "banner", label: "Хаб / поиск" },
  "ecom-hero": { semantic: "slider", label: "Слайдер" },
  "ecom-promo-banner": { semantic: "banner", label: "Промо" },
  "ecom-flash-deals": { semantic: "banner", label: "Оффер" },
  "ecom-bento-showcase": { semantic: "gallery", label: "Bento" },
  "ecom-lookbook-media": { semantic: "gallery", label: "Лукбук" },

  // Landing catalog
  logos: { semantic: "gallery", label: "Логотипы" },
  stats: { semantic: "table", label: "KPI" },
  ratings: { semantic: "reviews", label: "Рейтинги" },
  story: { semantic: "banner", label: "Миссия" },
  team: { semantic: "cards", label: "Команда" },
  features: { semantic: "cards", label: "Фичи" },
  services: { semantic: "cards", label: "Услуги" },
  integrations: { semantic: "cards", label: "Интеграции" },
  steps: { semantic: "timeline", label: "Шаги" },
  roadmap: { semantic: "timeline", label: "Дорожная карта" },
  tabs: { semantic: "accordion", label: "Табы" },
  cases: { semantic: "gallery", label: "Кейсы" },
  video: { semantic: "video", label: "Видео" },
  blog: { semantic: "feed", label: "Статьи" },
  pricing: { semantic: "table", label: "Тарифы" },
  calculator: { semantic: "calculator", label: "Калькулятор" },
  comparison: { semantic: "table", label: "Сравнение" },
  testimonials: { semantic: "reviews", label: "Отзывы" },
  faq: { semantic: "accordion", label: "FAQ" },
  "lead-magnet": { semantic: "form", label: "Подписка" },
  countdown: { semantic: "banner", label: "Таймер" },
  cta: { semantic: "banner", label: "CTA" },
  contact: { semantic: "form", label: "Форма" },

  // Corporate catalog
  "about-mission": { semantic: "banner", label: "О компании" },
  "practice-areas": { semantic: "cards", label: "Практики" },
  "client-impact": { semantic: "table", label: "Клиенты" },
  "portfolio-showcase": { semantic: "gallery", label: "Портфолио" },
  leadership: { semantic: "cards", label: "Команда" },
  "awards-press": { semantic: "cards", label: "Награды" },
  "careers-culture": { semantic: "feed", label: "Вакансии" },
  "offices-contact": { semantic: "form", label: "Офисы" },

  // Content catalog
  "featured-editorial": { semantic: "feed", label: "Лента" },
  "article-reader": { semantic: "feed", label: "Статья" },
  "author-dispatch": { semantic: "cards", label: "Авторы" },
  "docs-sidebar-guide": { semantic: "accordion", label: "Доки" },
  "api-reference": { semantic: "table", label: "API" },
  "changelog-releases": { semantic: "timeline", label: "Релизы" },
  "knowledge-categories": { semantic: "cards", label: "Категории" },
  "course-curriculum": { semantic: "accordion", label: "Курс" },
  "newsletter-archive": { semantic: "form", label: "Рассылка" },

  // Ecommerce catalog
  "ecom-category-grid": { semantic: "cards", label: "Категории" },
  "ecom-product-grid": { semantic: "gallery", label: "Сетка" },
  "ecom-product-tabs": { semantic: "accordion", label: "Табы" },
  "ecom-product-carousel": { semantic: "slider", label: "Карусель" },
  "ecom-product-list": { semantic: "feed", label: "Список" },
  "ecom-product-gallery": { semantic: "gallery", label: "Галерея" },
  "ecom-product-buybox": { semantic: "form", label: "Покупка" },
  "ecom-product-detail": { semantic: "banner", label: "Детали" },
  "ecom-product-specs-tabs": { semantic: "accordion", label: "Характ." },
  "ecom-product-specs-inline": { semantic: "table", label: "ТТХ" },
  "ecom-product-reviews": { semantic: "reviews", label: "Отзывы" },
  "ecom-compare-table": { semantic: "table", label: "Сравнение" },
  "ecom-trust-badges": { semantic: "cards", label: "Доверие" },
  "ecom-newsletter": { semantic: "form", label: "Подписка" },
  "ecom-bundle-offer": { semantic: "cards", label: "Наборы" },
  "ecom-category-sidebar": { semantic: "accordion", label: "Категории" },
  "ecom-filter-sidebar": { semantic: "accordion", label: "Фильтры" },
  "ecom-filter-drawer-bar": { semantic: "form", label: "Фильтр" },
  "ecom-top-filter-bar": { semantic: "form", label: "Фильтр" },
  "ecom-catalog-toolbar": { semantic: "banner", label: "Панель" },
  "ecom-mini-cart-rail": { semantic: "table", label: "Корзина" },
  "ecom-cart-items": { semantic: "feed", label: "Корзина" },
  "ecom-order-summary": { semantic: "table", label: "Итог" },
  "ecom-checkout-form": { semantic: "form", label: "Чекаут" },
  "ecom-order-tracking": { semantic: "timeline", label: "Трекинг" },
  "ecom-store-locator": { semantic: "banner", label: "Адреса" },

  // Library node
  "library-node": { semantic: "section", label: "Нода" },
};

export function getSemanticInfo(type: WorkspaceBlockType): SemanticInfo {
  return TYPE_SEMANTIC[type as string] ?? { semantic: "section", label: "Секция" };
}