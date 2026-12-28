import {
  extractEnglishBrandName,
  extractEnglishTopic,
} from "../ai/themeTokens";
import type { SiteLanguage } from "../generatePageArchitectureAction";
import type {
  EcommerceAiPlan,
  EcommerceContentBlockType,
  EcommerceFilterGroup,
  EcommerceProductPlan,
} from "../ai/builders/ecommerce/ecommerceTypes";

function buildDefaultProducts(isRu: boolean, currency: string): EcommerceProductPlan[] {
  if (isRu) {
    return [
      {
        id: "prod-1",
        sku: "VG-ANC-01",
        brand: "VoltGear",
        category: "Аудио",
        title: "Беспроводные наушники Studio ANC Pro",
        description: "Активное шумоподавление -45 дБ, до 60 часов автономной работы и USB-C DAC.",
        price: `24 900 ${currency}`,
        oldPrice: `29 900 ${currency}`,
        discountBadge: "-17%",
        rating: 4.9,
        reviewCount: 184,
        inStock: true,
        stockLabel: "В наличии · 14 шт.",
        badge: "Хит продаж",
        variants: ["Standard", "Studio"],
        colors: ["#1e293b", "#6366f1", "#e2e8f0"],
        specs: [
          { label: "Драйверы", value: "40 мм бериллий" },
          { label: "Автономность", value: "До 60 часов" },
          { label: "Интерфейс", value: "Bluetooth 5.4 / USB-C" },
        ],
        ctaLabel: "В корзину",
        ctaHref: "#cart",
        imageIndex: 0,
      },
      {
        id: "prod-2",
        sku: "VG-KB-75",
        brand: "KeyCraft",
        category: "Клавиатуры",
        title: "Механическая клавиатура Alu75 Gasket",
        description: "Алюминиевый корпус CNC, hot-swap сокеты, бесшумные линейные свитчи.",
        price: `17 900 ${currency}`,
        oldPrice: `21 000 ${currency}`,
        discountBadge: "-15%",
        rating: 4.8,
        reviewCount: 92,
        inStock: true,
        stockLabel: "В наличии · 9 шт.",
        badge: "Выбор редакции",
        variants: ["Linear", "Tactile"],
        colors: ["#0f172a", "#10b981", "#f59e0b"],
        specs: [
          { label: "Форм-фактор", value: "75% (82 клавиши)" },
          { label: "Подключение", value: "2.4 ГГц / BT / Кабель" },
          { label: "Корпус", value: "Анодированный алюминий" },
        ],
        ctaLabel: "В корзину",
        ctaHref: "#cart",
        imageIndex: 1,
      },
      {
        id: "prod-3",
        sku: "VG-HUB-11",
        brand: "VoltGear",
        category: "Аксессуары",
        title: "Док-станция Thunderbolt 4 Pro 11-в-1",
        description: "Два монитора 4K 60Hz, сквозная зарядка 100W PD и слот SD UHS-II.",
        price: `13 900 ${currency}`,
        discountBadge: "Новинка",
        rating: 4.7,
        reviewCount: 61,
        inStock: true,
        stockLabel: "В наличии · 22 шт.",
        variants: ["Space Gray", "Silver"],
        colors: ["#334155", "#94a3b8"],
        specs: [
          { label: "Питание", value: "Power Delivery 100 Вт" },
          { label: "Видеовыход", value: "2× 4K 60 Гц" },
          { label: "Скорость", value: "40 Гбит/с" },
        ],
        ctaLabel: "В корзину",
        ctaHref: "#cart",
        imageIndex: 2,
      },
      {
        id: "prod-4",
        sku: "VG-LAMP-04",
        brand: "LumenDesk",
        category: "Освещение",
        title: "Асимметричная лампа для монитора Bar Pro",
        description: "Без бликов на экране, индекс CRI 97+, беспроводная шайба регулировки.",
        price: `8 900 ${currency}`,
        oldPrice: `11 500 ${currency}`,
        discountBadge: "-23%",
        rating: 4.9,
        reviewCount: 140,
        inStock: true,
        stockLabel: "Осталось 3 шт.",
        variants: ["45 см", "55 см"],
        colors: ["#18181b", "#6366f1"],
        specs: [
          { label: "CRI", value: "Ra > 97" },
          { label: "Температура", value: "2700K – 6500K" },
          { label: "Управление", value: "Беспроводной диммер" },
        ],
        ctaLabel: "В корзину",
        ctaHref: "#cart",
        imageIndex: 3,
      },
      {
        id: "prod-5",
        sku: "VG-MIC-02",
        brand: "VoltGear",
        category: "Аудио",
        title: "Динамический микрофон PodCast USB/XLR",
        description: "Студийная передача голоса, встроенный поп-фильтр и мониторинг без задержки.",
        price: `14 500 ${currency}`,
        rating: 4.8,
        reviewCount: 73,
        inStock: true,
        stockLabel: "В наличии",
        variants: ["Black"],
        colors: ["#0f172a"],
        ctaLabel: "В корзину",
        ctaHref: "#cart",
        imageIndex: 0,
      },
      {
        id: "prod-6",
        sku: "VG-MAT-09",
        brand: "KeyCraft",
        category: "Аксессуары",
        title: "Войлочный настольный коврик Merino Desk Pad",
        description: "Натуральная шерсть мериноса и противоскользящая пробка, 900×400 мм.",
        price: `4 200 ${currency}`,
        oldPrice: `5 400 ${currency}`,
        discountBadge: "-22%",
        rating: 4.9,
        reviewCount: 215,
        inStock: false,
        stockLabel: "Предзаказ · 3 дня",
        variants: ["900×400", "1200×600"],
        colors: ["#334155", "#64748b"],
        ctaLabel: "Предзаказ",
        ctaHref: "#cart",
        imageIndex: 1,
      },
    ];
  }

  return [
    {
      id: "prod-1",
      sku: "VG-ANC-01",
      brand: "VoltGear",
      category: "Audio",
      title: "Studio ANC Wireless Headphones",
      description: "Hybrid -45dB noise cancellation, 60-hour battery life, and lossless USB-C DAC.",
      price: `${currency}249`,
      oldPrice: `${currency}299`,
      discountBadge: "-17%",
      rating: 4.9,
      reviewCount: 184,
      inStock: true,
      stockLabel: "In Stock · 14 left",
      badge: "Bestseller",
      variants: ["Standard", "Studio Edition"],
      colors: ["#1e293b", "#6366f1", "#e2e8f0"],
      specs: [
        { label: "Drivers", value: "40mm Custom Beryllium" },
        { label: "Battery", value: "Up to 60 Hours" },
        { label: "Connectivity", value: "Bluetooth 5.4 / USB-C" },
      ],
      ctaLabel: "Add to Cart",
      ctaHref: "#cart",
      imageIndex: 0,
    },
    {
      id: "prod-2",
      sku: "VG-KB-75",
      brand: "KeyCraft",
      category: "Keyboards",
      title: "Alu75 Gasket Mechanical Keyboard",
      description: "CNC aluminum chassis, hot-swap PCB, tri-mode wireless, and factory-lubed switches.",
      price: `${currency}179`,
      oldPrice: `${currency}210`,
      discountBadge: "-15%",
      rating: 4.8,
      reviewCount: 92,
      inStock: true,
      stockLabel: "In Stock · 9 left",
      badge: "Editor Pick",
      variants: ["Linear", "Tactile"],
      colors: ["#0f172a", "#10b981", "#f59e0b"],
      specs: [
        { label: "Layout", value: "75% (82 Keys)" },
        { label: "Wireless", value: "2.4GHz / BT 5.3 / Wired" },
        { label: "Case", value: "6063 Anodized Aluminum" },
      ],
      ctaLabel: "Add to Cart",
      ctaHref: "#cart",
      imageIndex: 1,
    },
    {
      id: "prod-3",
      sku: "VG-HUB-11",
      brand: "VoltGear",
      category: "Accessories",
      title: "Thunderbolt 4 Pro Dock 11-in-1",
      description: "Dual 4K 60Hz display output, 100W host charging, and UHS-II SD card reader.",
      price: `${currency}139`,
      discountBadge: "NEW",
      rating: 4.7,
      reviewCount: 61,
      inStock: true,
      stockLabel: "In Stock · 22 left",
      variants: ["Space Gray", "Silver"],
      colors: ["#334155", "#94a3b8"],
      specs: [
        { label: "Power", value: "100W Power Delivery" },
        { label: "Display", value: "Dual 4K 60Hz" },
        { label: "Bandwidth", value: "40 Gbps" },
      ],
      ctaLabel: "Add to Cart",
      ctaHref: "#cart",
      imageIndex: 2,
    },
    {
      id: "prod-4",
      sku: "VG-LAMP-04",
      brand: "LumenDesk",
      category: "Lighting",
      title: "Asymmetric Monitor Light Bar",
      description: "Zero screen glare, CRI 97+ optical fidelity, and wireless rotary puck controller.",
      price: `${currency}89`,
      oldPrice: `${currency}115`,
      discountBadge: "-23%",
      rating: 4.9,
      reviewCount: 140,
      inStock: true,
      stockLabel: "Low Stock · 3 left",
      variants: ["45 cm", "55 cm"],
      colors: ["#18181b", "#6366f1"],
      specs: [
        { label: "CRI Rating", value: "Ra > 97" },
        { label: "Color Temp", value: "2700K – 6500K" },
        { label: "Control", value: "Wireless Rotary Puck" },
      ],
      ctaLabel: "Add to Cart",
      ctaHref: "#cart",
      imageIndex: 3,
    },
    {
      id: "prod-5",
      sku: "VG-MIC-02",
      brand: "VoltGear",
      category: "Audio",
      title: "Broadcast Dynamic USB/XLR Mic",
      description: "Studio vocal clarity with built-in pop filter and zero-latency headphone monitor.",
      price: `${currency}145`,
      rating: 4.8,
      reviewCount: 73,
      inStock: true,
      stockLabel: "In Stock",
      variants: ["Matte Black"],
      colors: ["#0f172a"],
      ctaLabel: "Add to Cart",
      ctaHref: "#cart",
      imageIndex: 0,
    },
    {
      id: "prod-6",
      sku: "VG-MAT-09",
      brand: "KeyCraft",
      category: "Accessories",
      title: "Merino Wool & Cork Desk Mat",
      description: "Soft natural merino felt surface with anti-slip cork base, 900×400 mm.",
      price: `${currency}49`,
      oldPrice: `${currency}62`,
      discountBadge: "-21%",
      rating: 4.9,
      reviewCount: 215,
      inStock: false,
      stockLabel: "Backorder · Ships in 3d",
      variants: ["900×400", "1200×600"],
      colors: ["#334155", "#64748b"],
      ctaLabel: "Pre-Order",
      ctaHref: "#cart",
      imageIndex: 1,
    },
  ];
}

function buildDefaultFilterGroups(isRu: boolean, currency: string): EcommerceFilterGroup[] {
  return [
    {
      id: "category",
      title: isRu ? "Категории" : "Categories",
      kind: "checkbox",
      options: isRu
        ? [
            { label: "Аудио", value: "audio", count: 42, checked: true },
            { label: "Клавиатуры", value: "keyboards", count: 28, checked: true },
            { label: "Аксессуары", value: "accessories", count: 19, checked: false },
            { label: "Освещение", value: "lighting", count: 14, checked: false },
          ]
        : [
            { label: "Audio", value: "audio", count: 42, checked: true },
            { label: "Keyboards", value: "keyboards", count: 28, checked: true },
            { label: "Accessories", value: "accessories", count: 19, checked: false },
            { label: "Lighting", value: "lighting", count: 14, checked: false },
          ],
    },
    {
      id: "price",
      title: isRu ? "Цена до" : "Max Price",
      kind: "range",
      min: isRu ? 2000 : 30,
      max: isRu ? 35000 : 350,
      step: isRu ? 500 : 10,
      unit: currency,
      options: [],
    },
    {
      id: "brand",
      title: isRu ? "Бренды" : "Brands",
      kind: "checkbox",
      options: [
        { label: "VoltGear", value: "voltgear", count: 34, checked: true },
        { label: "KeyCraft", value: "keycraft", count: 21, checked: false },
        { label: "LumenDesk", value: "lumendesk", count: 12, checked: false },
      ],
    },
    {
      id: "color",
      title: isRu ? "Цвет" : "Color",
      kind: "swatch",
      options: [
        { label: isRu ? "Графит" : "Graphite", value: "graphite", swatchColor: "#1e293b", checked: true },
        { label: isRu ? "Индиго" : "Indigo", value: "indigo", swatchColor: "#6366f1", checked: false },
        { label: isRu ? "Изумруд" : "Emerald", value: "emerald", swatchColor: "#10b981", checked: false },
        { label: isRu ? "Серебро" : "Silver", value: "silver", swatchColor: "#cbd5e1", checked: false },
      ],
    },
    {
      id: "stock",
      title: isRu ? "Наличие и доставка" : "Availability",
      kind: "checkbox",
      options: isRu
        ? [
            { label: "Только в наличии", value: "in-stock", count: 89, checked: true },
            { label: "Со скидкой", value: "on-sale", count: 31, checked: false },
            { label: "Доставка сегодня", value: "same-day", count: 54, checked: false },
          ]
        : [
            { label: "In Stock Only", value: "in-stock", count: 89, checked: true },
            { label: "On Sale", value: "on-sale", count: 31, checked: false },
            { label: "Same-Day Dispatch", value: "same-day", count: 54, checked: false },
          ],
    },
  ];
}

export function buildFallbackEcommercePlan(
  prompt: string,
  sectionType: EcommerceContentBlockType,
  language: SiteLanguage,
  brandName?: string,
): EcommerceAiPlan {
  const isRu = language === "ru";
  const currency = isRu ? "₽" : "$";
  const brand =
    brandName?.trim() ||
    extractEnglishBrandName(prompt, "VoltGear");
  const topic = isRu
    ? "электроника, периферия и аксессуары для рабочего места"
    : extractEnglishTopic(prompt, 64, "curated products & everyday essentials");

  const products = buildDefaultProducts(isRu, currency);
  const filterGroups = buildDefaultFilterGroups(isRu, currency);

  const base: EcommerceAiPlan = {
    summary: `E-commerce ${sectionType} section for ${brand}`,
    eyebrow: isRu ? "Каталог магазина" : "Storefront",
    title: isRu ? `${brand} — каталог и подборки` : `${brand} — Curated Gear`,
    subtitle: isRu
      ? "Оригинальные товары с гарантией 2 года, быстрой доставкой и проверкой перед оплатой."
      : `Discover ${topic.toLowerCase()} backed by fast dispatch and 30-day returns.`,
    currency,
    primaryButtonLabel: isRu ? "В каталог" : "Shop Now",
    primaryButtonHref: "#catalog",
    secondaryButtonLabel: isRu ? "Смотреть акции" : "Flash Deals",
    secondaryButtonHref: "#deals",
    promoCode: "VOLT15",
    freeShippingThreshold: isRu ? "5 000 ₽" : "$120",
    countdownDays: 2,
    totalItemsCount: 103,
    breadcrumbs: isRu
      ? ["Главная", "Каталог", "Электроника и стол"]
      : ["Home", "Catalog", "Audio & Desk Gear"],
    sortOptions: isRu
      ? ["Популярные", "Сначала дешевле", "Сначала дороже", "Высокий рейтинг", "Новинки"]
      : ["Featured", "Price: Low to High", "Price: High to Low", "Top Rated", "Newest"],
    filterGroups,
    products,
    reviews: isRu
      ? [
          {
            author: "Денис К.",
            date: "21 дек 2026",
            rating: 5,
            verified: true,
            variantBought: "Studio Edition · Графит",
            title: "Отличный звук и шумоподавление в перелётах",
            text: "Шумодав спокойно отсекает гул самолёта, а по USB-C звук заметно детальнее обычного Bluetooth.",
          },
          {
            author: "Марина С.",
            date: "14 дек 2026",
            rating: 5,
            verified: true,
            variantBought: "Standard · Индиго",
            title: "Заряда хватает на всю рабочую неделю",
            text: "Мягкие амбушюры не давят на уши даже после 6 часов созвонов. Доставили курьером в день заказа.",
          },
          {
            author: "Артём В.",
            date: "08 дек 2026",
            rating: 4,
            verified: true,
            variantBought: "Standard · Графит",
            title: "Качественная сборка и жёсткий чехол в комплекте",
            text: "Очень приятный алюминиевый шарнир. Единственное — кабель USB-C мог бы быть чуть длиннее.",
          },
        ]
      : [
          {
            author: "Daniel K.",
            date: "Dec 21, 2026",
            rating: 5,
            verified: true,
            variantBought: "Studio Edition · Graphite",
            title: "Outstanding ANC and wired USB-C DAC mode",
            text: "Blocks cabin rumble effortlessly on long flights and switches seamlessly between laptop and phone.",
          },
          {
            author: "Miriam S.",
            date: "Dec 14, 2026",
            rating: 5,
            verified: true,
            variantBought: "Standard · Indigo",
            title: "Lasts an entire work week on a single charge",
            text: "Memory foam earpads stay comfortable through back-to-back calls. Arrived next morning.",
          },
          {
            author: "Lucas R.",
            date: "Dec 08, 2026",
            rating: 4,
            verified: true,
            variantBought: "Standard · Graphite",
            title: "Solid CNC hinge and protective travel case",
            text: "Premium build quality throughout. Would love an extra braided cable in the box.",
          },
        ],
    trustItems: isRu
      ? [
          { badge: "01", title: "Доставка в день заказа", description: "Бесплатно при заказе от 5 000 ₽ по всей стране" },
          { badge: "02", title: "Гарантия 24 месяца", description: "Официальный сервис и быстрый обмен без экспертиз" },
          { badge: "03", title: "30 дней на возврат", description: "Вернём деньги без лишних вопросов, если не подойдёт" },
          { badge: "04", title: "Безопасная оплата", description: "Карты, СБП, рассрочка 0% и безнал для юрлиц" },
        ]
      : [
          { badge: "01", title: "Same-Day Dispatch", description: "Free express shipping on every order over $120" },
          { badge: "02", title: "2-Year Warranty", description: "Direct replacement coverage for all hardware" },
          { badge: "03", title: "30-Day Returns", description: "Prepaid courier pickup if it is not a fit" },
          { badge: "04", title: "Secure Checkout", description: "Apple Pay, major cards, Klarna & B2B invoicing" },
        ],
    cartSubtotal: isRu ? "56 700 ₽" : "$607",
    cartDiscount: isRu ? "-5 670 ₽" : "-$61",
    cartShipping: isRu ? "Бесплатно" : "Free",
    cartTotal: isRu ? "51 030 ₽" : "$546",
    trackingSteps: isRu
      ? [
          { title: "Заказ оформлен", date: "26 дек, 10:15", status: "done", description: "Заказ #VG-94821 подтверждён и оплачен" },
          { title: "Упакован на складе", date: "26 дек, 14:40", status: "done", description: "Проверен серийный номер, передан в курьерскую службу" },
          { title: "В пути к получателю", date: "27 дек, 09:20", status: "active", description: "Прибыл в сортировочный центр вашего города" },
          { title: "Вручение", date: "Ожидается завтра", status: "pending", description: "Курьер позвонит за 30 минут до доставки" },
        ]
      : [
          { title: "Order Placed", date: "Dec 26, 10:15", status: "done", description: "Order #VG-94821 confirmed & payment authorized" },
          { title: "Packed & Verified", date: "Dec 26, 14:40", status: "done", description: "Serial number scanned and handed to express carrier" },
          { title: "Out for Delivery", date: "Dec 27, 09:20", status: "active", description: "Arrived at your local distribution hub" },
          { title: "Delivered", date: "Est. Tomorrow", status: "pending", description: "Signature or contactless drop-off at your door" },
        ],
    stores: isRu
      ? [
          { name: "Флагман на Тверской", address: "Москва, ул. Тверская 18", hours: "Ежедневно 10:00–22:00", pickupBadge: "Забрать за 2 часа" },
          { name: "Шоурум на Невском", address: "Санкт-Петербург, Невский пр. 64", hours: "Ежедневно 10:00–21:00", pickupBadge: "В наличии" },
          { name: "ПВЗ Сити-Центр", address: "Екатеринбург, ул. Малышева 51", hours: "Пн–Вс 09:00–21:00", pickupBadge: "Доставка завтра" },
        ]
      : [
          { name: "Berlin Mitte Flagship", address: "Torstraße 112, 10119 Berlin", hours: "Mon–Sat 10:00–20:00", pickupBadge: "Pickup in 2h" },
          { name: "Munich Showroom", address: "Maximilianstraße 24, 80539 München", hours: "Mon–Sat 10:00–19:30", pickupBadge: "In Stock" },
          { name: "Hamburg Pickup Lounge", address: "Neuer Wall 48, 20354 Hamburg", hours: "Mon–Fri 09:00–19:00", pickupBadge: "Ships Tomorrow" },
        ],
  };

  if (sectionType === "ecom-filter-sidebar" || sectionType === "ecom-top-filter-bar" || sectionType === "ecom-filter-drawer-bar") {
    return {
      ...base,
      eyebrow: isRu ? "Фильтры каталога" : "Faceted Filters",
      title: isRu ? "Подбор по параметрам" : "Refine Your Search",
      subtitle: isRu
        ? "Выберите категории, бренды и диапазон цены — список товаров обновится мгновенно."
        : "Filter by categories, brands, price range, color swatches, and availability.",
    };
  }

  if (sectionType === "ecom-product-grid" || sectionType === "ecom-product-list") {
    return {
      ...base,
      eyebrow: isRu ? "Витрина каталога" : "Product Catalog",
      title: isRu ? "Каталог товаров" : "Browse All Products",
      subtitle: isRu
        ? "Отфильтруйте позиции по категориям и добавьте нужные товары в корзину."
        : "Compare specs, filter by category checkboxes, and add directly to your cart.",
    };
  }

  if (sectionType === "ecom-product-buybox" || sectionType === "ecom-product-gallery" || sectionType === "ecom-product-detail") {
    return {
      ...base,
      eyebrow: products[0].brand || brand,
      title: products[0].title,
      subtitle: products[0].description,
    };
  }

  if (sectionType === "ecom-cart-items" || sectionType === "ecom-order-summary" || sectionType === "ecom-mini-cart-rail") {
    return {
      ...base,
      eyebrow: isRu ? "Корзина" : "Shopping Cart",
      title: isRu ? "Ваш заказ" : "Your Shopping Bag",
      subtitle: isRu ? "Проверьте состав заказа и примените промокод перед оплатой." : "Review quantities, apply a promo code, and proceed to checkout.",
    };
  }

  if (sectionType === "ecom-checkout-form") {
    return {
      ...base,
      eyebrow: isRu ? "Оформление заказа" : "Express Checkout",
      title: isRu ? "Доставка и оплата" : "Shipping & Payment Details",
      subtitle: isRu ? "Заполните контакты и выберите удобный способ получения." : "Enter your contact info and select delivery or store pickup.",
    };
  }

  if (sectionType === "ecom-compare-table") {
    return {
      ...base,
      eyebrow: isRu ? "Сравнение моделей" : "Side-by-Side Compare",
      title: isRu ? "Сравните характеристики" : "Compare Product Specifications",
      subtitle: isRu ? "Включите «Только различия», чтобы быстро увидеть ключевые отличия." : "Toggle differences-only to spotlight what sets each model apart.",
    };
  }

  if (sectionType === "ecom-flash-deals") {
    return {
      ...base,
      eyebrow: isRu ? "Ограниченная акция" : "Flash Deals",
      title: isRu ? "Спецпредложения со скидкой до -25%" : "Limited-Time Flash Deals",
      subtitle: isRu ? "Количество акционных товаров на складе ограничено." : "Grab limited stock markdowns before the timer hits zero.",
    };
  }

  if (sectionType === "ecom-bundle-offer") {
    return {
      ...base,
      eyebrow: isRu ? "Выгодный комплект" : "Complete Setup Bundle",
      title: isRu ? "Вместе дешевле — сэкономьте 15%" : "Bundle & Save 15% Automatically",
      subtitle: isRu ? "Отметьте нужные позиции чекбоксами и добавьте весь набор одним кликом." : "Check the items you want to bundle and add everything in one click.",
    };
  }

  return base;
}