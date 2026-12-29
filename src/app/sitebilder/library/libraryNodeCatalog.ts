export type LibraryNodeCategoryId =
  | "buttons"
  | "cards"
  | "features"
  | "forms"
  | "galleryes"
  | "inputs"
  | "sections"
  | "sliders";

export type LibraryNodeType = `lib:${string}`;

export interface LibraryNodeCategoryMeta {
  id: LibraryNodeCategoryId;
  label: string;
}

export const LIBRARY_NODE_CATEGORIES: LibraryNodeCategoryMeta[] = [
  { id: "buttons", label: "Кнопки" },
  { id: "cards", label: "Карточки" },
  { id: "inputs", label: "Поля ввода" },
  { id: "forms", label: "Формы" },
  { id: "features", label: "Меню и утилиты" },
  { id: "sections", label: "Секции и UI" },
  { id: "sliders", label: "Слайдеры" },
  { id: "galleryes", label: "Галереи" },
];

export interface LibraryNodeCatalogItem {
  type: LibraryNodeType;
  jsonPath: string;
  category: LibraryNodeCategoryId;
  label: string;
  shortDesc: string;
  tagName: string;
}

export const LIBRARY_NODE_CATALOG: LibraryNodeCatalogItem[] = [
  // buttons
  {
    type: "lib:buttons/button",
    jsonPath: "buttons/button.json",
    category: "buttons",
    label: "Button (Base)",
    shortDesc: "Базовая прозрачная кнопка с hover-заливкой",
    tagName: "button",
  },
  {
    type: "lib:buttons/button-primary",
    jsonPath: "buttons/button-primary.json",
    category: "buttons",
    label: "Button Primary (Icon)",
    shortDesc: "Акцентная кнопка с выезжающей иконкой",
    tagName: "button",
  },
  {
    type: "lib:buttons/button-grey",
    jsonPath: "buttons/button-grey.json",
    category: "buttons",
    label: "Button Pill Grey",
    shortDesc: "Объёмная градиентная кнопка-пилюля",
    tagName: "button",
  },
  {
    type: "lib:buttons/button-teal",
    jsonPath: "buttons/button-teal.json",
    category: "buttons",
    label: "Button Accent Outline",
    shortDesc: "Контурная кнопка с акцентной рамкой",
    tagName: "button",
  },
  {
    type: "lib:buttons/button-anker",
    jsonPath: "buttons/button-anker.json",
    category: "buttons",
    label: "Anchor Scroll Button",
    shortDesc: "Якорная ссылка с плавным скроллом к секции",
    tagName: "a",
  },
  {
    type: "lib:buttons/button-svg-l",
    jsonPath: "buttons/button-svg-l.json",
    category: "buttons",
    label: "Icon Button Left",
    shortDesc: "Круглая кнопка со стрелкой влево",
    tagName: "button",
  },
  {
    type: "lib:buttons/button-svg-r",
    jsonPath: "buttons/button-svg-r.json",
    category: "buttons",
    label: "Icon Button Right",
    shortDesc: "Круглая кнопка со стрелкой вправо",
    tagName: "button",
  },

  // cards
  {
    type: "lib:cards/card",
    jsonPath: "cards/card.json",
    category: "cards",
    label: "Feature Card",
    shortDesc: "Карточка с обложкой, заголовком и текстом",
    tagName: "li",
  },
  {
    type: "lib:cards/cards-more",
    jsonPath: "cards/cards-more.json",
    category: "cards",
    label: "Cards Grid + Load More",
    shortDesc: "Сетка карточек с кнопкой «Показать ещё»",
    tagName: "section",
  },
  {
    type: "lib:cards/reviews",
    jsonPath: "cards/reviews.json",
    category: "cards",
    label: "Reviews Grid",
    shortDesc: "Сетка карточек отзывов со звёздами и аватарами",
    tagName: "section",
  },

  // inputs
  {
    type: "lib:inputs/input",
    jsonPath: "inputs/input.json",
    category: "inputs",
    label: "Input (Base)",
    shortDesc: "Стандартное текстовое поле ввода",
    tagName: "input",
  },
  {
    type: "lib:inputs/input-placeholder",
    jsonPath: "inputs/input-placeholder.json",
    category: "inputs",
    label: "Input (Focus Ring)",
    shortDesc: "Поле с мягкой подсветкой фокуса",
    tagName: "input",
  },
  {
    type: "lib:inputs/input-underline",
    jsonPath: "inputs/input-underline.json",
    category: "inputs",
    label: "Input (Underline)",
    shortDesc: "Минималистичное поле с нижней линией",
    tagName: "input",
  },
  {
    type: "lib:inputs/input-field",
    jsonPath: "inputs/input-field.json",
    category: "inputs",
    label: "Floating Label Input",
    shortDesc: "Поле fieldset с плавающим лейблом",
    tagName: "fieldset",
  },
  {
    type: "lib:inputs/textarea",
    jsonPath: "inputs/textarea.json",
    category: "inputs",
    label: "Textarea (Base)",
    shortDesc: "Многострочное текстовое поле",
    tagName: "textarea",
  },
  {
    type: "lib:inputs/textarea-field",
    jsonPath: "inputs/textarea-field.json",
    category: "inputs",
    label: "Floating Label Textarea",
    shortDesc: "Многострочное поле с плавающим лейблом",
    tagName: "fieldset",
  },
  {
    type: "lib:inputs/f-check",
    jsonPath: "inputs/f-check.json",
    category: "inputs",
    label: "Checkbox",
    shortDesc: "Стилизованный чекбокс с галочкой",
    tagName: "div",
  },
  {
    type: "lib:inputs/fieldset-radio",
    jsonPath: "inputs/fieldset-radio.json",
    category: "inputs",
    label: "Radio Group",
    shortDesc: "Группа радио-переключателей",
    tagName: "fieldset",
  },
  {
    type: "lib:inputs/f-number",
    jsonPath: "inputs/f-number.json",
    category: "inputs",
    label: "Number Stepper (+/-)",
    shortDesc: "Счётчик количества с кнопками − и +",
    tagName: "div",
  },
  {
    type: "lib:inputs/fildset-input-data",
    jsonPath: "inputs/fildset-input-data.json",
    category: "inputs",
    label: "Date Picker Field",
    shortDesc: "Поле выбора даты с плавающим лейблом",
    tagName: "fieldset",
  },
  {
    type: "lib:inputs/fildset-rating",
    jsonPath: "inputs/fildset-rating.json",
    category: "inputs",
    label: "Star Rating (1–5)",
    shortDesc: "Интерактивный выбор оценки звёздами",
    tagName: "fieldset",
  },
  {
    type: "lib:inputs/range-wrap-js",
    jsonPath: "inputs/range-wrap-js.json",
    category: "inputs",
    label: "Range Slider (JS)",
    shortDesc: "Ползунок выбора значения с индикатором",
    tagName: "div",
  },
  {
    type: "lib:inputs/search-f",
    jsonPath: "inputs/search-f.json",
    category: "inputs",
    label: "Search Field",
    shortDesc: "Поле поиска с кнопкой-лупой",
    tagName: "div",
  },
  {
    type: "lib:inputs/search-small",
    jsonPath: "inputs/search-small.json",
    category: "inputs",
    label: "Compact Search Dropdown",
    shortDesc: "Иконка поиска с выпадающим полем",
    tagName: "div",
  },
  {
    type: "lib:inputs/fieldset",
    jsonPath: "inputs/fieldset.json",
    category: "inputs",
    label: "Fieldset Wrapper",
    shortDesc: "Контейнер fieldset для группировки полей",
    tagName: "fieldset",
  },

  // forms
  {
    type: "lib:forms/contact-form",
    jsonPath: "forms/contact-form.json",
    category: "forms",
    label: "Contact Section Form",
    shortDesc: "Готовая секция с плавающей формой обратной связи",
    tagName: "section",
  },
  {
    type: "lib:forms/form-request",
    jsonPath: "forms/form-request.json",
    category: "forms",
    label: "Request Card Form",
    shortDesc: "Компактная карточка заявки с иконками",
    tagName: "form",
  },
  {
    type: "lib:forms/form-common",
    jsonPath: "forms/form-common.json",
    category: "forms",
    label: "Full Profile Form",
    shortDesc: "Расширенная форма с полями адреса, select и загрузкой фото",
    tagName: "form",
  },
  {
    type: "lib:forms/form-avatar",
    jsonPath: "forms/form-avatar.json",
    category: "forms",
    label: "Avatar & Dropzone Upload",
    shortDesc: "Загрузка аватара и обложки перетаскиванием",
    tagName: "div",
  },
  {
    type: "lib:forms/shild",
    jsonPath: "forms/shild.json",
    category: "forms",
    label: "Newsletter CTA Bar",
    shortDesc: "Полоса подписки на рассылку с email-полем",
    tagName: "div",
  },
  {
    type: "lib:forms/form",
    jsonPath: "forms/form.json",
    category: "forms",
    label: "Form Container",
    shortDesc: "Пустой тег form для сборки кастомных форм",
    tagName: "form",
  },
  {
    type: "lib:forms/fieldset",
    jsonPath: "forms/fieldset.json",
    category: "forms",
    label: "Fieldset Base",
    shortDesc: "Базовый контейнер fieldset",
    tagName: "fieldset",
  },

  // features
  {
    type: "lib:features/calculator",
    jsonPath: "features/calculator.json",
    category: "features",
    label: "Revenue Calculator",
    shortDesc: "Калькулятор выручки воронки с 3 слайдерами",
    tagName: "section",
  },
  {
    type: "lib:features/estimator",
    jsonPath: "features/estimator.json",
    category: "features",
    label: "Project Estimator",
    shortDesc: "Смета стоимости и сроков с чекбоксами опций",
    tagName: "section",
  },
  {
    type: "lib:features/adscalc",
    jsonPath: "features/adscalc.json",
    category: "features",
    label: "Ads ROAS Calculator",
    shortDesc: "Калькулятор окупаемости рекламы (ROAS)",
    tagName: "section",
  },
  {
    type: "lib:features/header-menu",
    jsonPath: "features/header-menu.json",
    category: "features",
    label: "Header Menu + Burger",
    shortDesc: "Адаптивное меню с мобильным дровером",
    tagName: "div",
  },
  {
    type: "lib:features/burger",
    jsonPath: "features/burger.json",
    category: "features",
    label: "Mobile Burger Drawer",
    shortDesc: "Кнопка бургера и выезжающее меню",
    tagName: "div",
  },
  {
    type: "lib:features/lang-select",
    jsonPath: "features/lang-select.json",
    category: "features",
    label: "Language Select",
    shortDesc: "Выпадающий переключатель языка (EN/ES/FR)",
    tagName: "div",
  },
  {
    type: "lib:features/menu-horisontal",
    jsonPath: "features/menu-horisontal.json",
    category: "features",
    label: "Horizontal Menu",
    shortDesc: "Горизонтальный список ссылок навигации",
    tagName: "ul",
  },
  {
    type: "lib:features/menu-horisontal-active-point",
    jsonPath: "features/menu-horisontal-active-point.json",
    category: "features",
    label: "Horizontal Menu (Active)",
    shortDesc: "Горизонтальное меню с подсветкой активного пункта",
    tagName: "ul",
  },
  {
    type: "lib:features/menu-vertical",
    jsonPath: "features/menu-vertical.json",
    category: "features",
    label: "Vertical Menu",
    shortDesc: "Вертикальное меню для сайдбара или футера",
    tagName: "ul",
  },
  {
    type: "lib:features/menu-vertical-active-point",
    jsonPath: "features/menu-vertical-active-point.json",
    category: "features",
    label: "Vertical Menu (Active)",
    shortDesc: "Вертикальное меню с переключением активного пункта",
    tagName: "ul",
  },
  {
    type: "lib:features/soc",
    jsonPath: "features/soc.json",
    category: "features",
    label: "Social Icons Bar",
    shortDesc: "Панель иконок соцсетей",
    tagName: "ul",
  },

  // sections
  {
    type: "lib:sections/header",
    jsonPath: "sections/header.json",
    category: "sections",
    label: "Header (Full Template)",
    shortDesc: "Шапка с лого, меню, контактами, поиском и CTA",
    tagName: "header",
  },
  {
    type: "lib:sections/hero",
    jsonPath: "sections/hero.json",
    category: "sections",
    label: "Hero (Full Template)",
    shortDesc: "Первый экран с фоновым фото и CTA",
    tagName: "section",
  },
  {
    type: "lib:sections/footer",
    jsonPath: "sections/footer.json",
    category: "sections",
    label: "Footer (Full Template)",
    shortDesc: "Подвал с колонками, контактами и соцсетями",
    tagName: "footer",
  },
  {
    type: "lib:sections/accordion",
    jsonPath: "sections/accordion.json",
    category: "sections",
    label: "Accordion",
    shortDesc: "Раскрывающийся список вопросов/пунктов",
    tagName: "div",
  },
  {
    type: "lib:sections/tabs",
    jsonPath: "sections/tabs.json",
    category: "sections",
    label: "Top Tabs (5 Panels)",
    shortDesc: "Горизонтальные вкладки с плавным раскрытием",
    tagName: "section",
  },
  {
    type: "lib:sections/tabs-horisontal",
    jsonPath: "sections/tabs-horisontal.json",
    category: "sections",
    label: "Side Tabs (Nested)",
    shortDesc: "Боковое меню табов с поддержкой вложенности",
    tagName: "div",
  },
  {
    type: "lib:sections/tab-uno",
    jsonPath: "sections/tab-uno.json",
    category: "sections",
    label: "Single Tab Uno",
    shortDesc: "Одиночная сворачиваемая вкладка с шевроном",
    tagName: "section",
  },
  {
    type: "lib:sections/tab-hover",
    jsonPath: "sections/tab-hover.json",
    category: "sections",
    label: "Hover Reveal Tab",
    shortDesc: "Вкладка, раскрывающаяся при наведении",
    tagName: "div",
  },
  {
    type: "lib:sections/tab-hover-absolute",
    jsonPath: "sections/tab-hover-absolute.json",
    category: "sections",
    label: "Hover Dropdown Tab",
    shortDesc: "Выпадающая при наведении панель-подсказка",
    tagName: "div",
  },
  {
    type: "lib:sections/tab-hover-horisontal",
    jsonPath: "sections/tab-hover-horisontal.json",
    category: "sections",
    label: "Hover Flyout Menu",
    shortDesc: "Каскадное меню с раскрытием вправо при наведении",
    tagName: "div",
  },
  {
    type: "lib:sections/custom-select",
    jsonPath: "sections/custom-select.json",
    category: "sections",
    label: "Custom Select",
    shortDesc: "Выпадающий список с кастомной анимацией",
    tagName: "div",
  },
  {
    type: "lib:sections/modal",
    jsonPath: "sections/modal.json",
    category: "sections",
    label: "Modal Trigger + Dialog",
    shortDesc: "Кнопка открытия нативного диалога <dialog>",
    tagName: "div",
  },
  {
    type: "lib:sections/more-text",
    jsonPath: "sections/more-text.json",
    category: "sections",
    label: "Read More Text",
    shortDesc: "Свёрнутый абзац с кнопкой «Read more»",
    tagName: "div",
  },
  {
    type: "lib:sections/pagination",
    jsonPath: "sections/pagination.json",
    category: "sections",
    label: "Breadcrumbs",
    shortDesc: "Навигационная цепочка (хлебные крошки)",
    tagName: "div",
  },
  {
    type: "lib:sections/video",
    jsonPath: "sections/video.json",
    category: "sections",
    label: "YouTube Video Frame",
    shortDesc: "Адаптивный плеер YouTube 16:9",
    tagName: "div",
  },
  {
    type: "lib:sections/look",
    jsonPath: "sections/look.json",
    category: "sections",
    label: "Plyr Video Card",
    shortDesc: "Стилизованный видеоплеер Plyr",
    tagName: "section",
  },

  // sliders
  {
    type: "lib:sliders/bunner-slider",
    jsonPath: "sliders/bunner-slider.json",
    category: "sliders",
    label: "Hero Banner Slider",
    shortDesc: "Полноэкранный баннер-слайдер с нумерованными табами",
    tagName: "section",
  },
  {
    type: "lib:sliders/carousel",
    jsonPath: "sliders/carousel.json",
    category: "sliders",
    label: "Split Carousel",
    shortDesc: "Заголовок и стрелки слева + лента карточек справа",
    tagName: "section",
  },
  {
    type: "lib:sliders/double-slider",
    jsonPath: "sliders/double-slider.json",
    category: "sliders",
    label: "Double Thumbs Slider",
    shortDesc: "Главный слайдер + синхронизированные миниатюры",
    tagName: "section",
  },
  {
    type: "lib:sliders/fade-slider",
    jsonPath: "sliders/fade-slider.json",
    category: "sliders",
    label: "Fade Hero Slider",
    shortDesc: "Слайдер с плавным перетеканием (fade)",
    tagName: "section",
  },
  {
    type: "lib:sliders/slider",
    jsonPath: "sliders/slider.json",
    category: "sliders",
    label: "3-Column Cards Slider",
    shortDesc: "Слайдер карточек со стрелками и точками",
    tagName: "section",
  },
  {
    type: "lib:sliders/swiper-center-scale",
    jsonPath: "sliders/swiper-center-scale.json",
    category: "sliders",
    label: "Center Scale Slider",
    shortDesc: "Слайдер с увеличенным центральным слайдом",
    tagName: "section",
  },
  {
    type: "lib:sliders/swiper-indicator-dinamic",
    jsonPath: "sliders/swiper-indicator-dinamic.json",
    category: "sliders",
    label: "Ellipsis Pager Slider",
    shortDesc: "Слайдер с динамической пагинацией с многоточием",
    tagName: "section",
  },
  {
    type: "lib:sliders/swiper-indicator-multy",
    jsonPath: "sliders/swiper-indicator-multy.json",
    category: "sliders",
    label: "Tab Bullets Slider",
    shortDesc: "Слайдер с текстовыми вкладками внизу",
    tagName: "section",
  },
  {
    type: "lib:sliders/swiper-indicator-numers",
    jsonPath: "sliders/swiper-indicator-numers.json",
    category: "sliders",
    label: "Numeric Pager Slider",
    shortDesc: "Слайдер с нумерованной пагинацией 1..4",
    tagName: "section",
  },
  {
    type: "lib:sliders/swiper-indicator-uno",
    jsonPath: "sliders/swiper-indicator-uno.json",
    category: "sliders",
    label: "Fraction Pager Slider",
    shortDesc: "Слайдер со счётчиком «1 / 4» и кнопками Prev/Next",
    tagName: "div",
  },

  // galleryes
  {
    type: "lib:galleryes/gallery",
    jsonPath: "galleryes/gallery.json",
    category: "galleryes",
    label: "Filterable Gallery",
    shortDesc: "Галерея с фильтрацией карточек по категориям",
    tagName: "section",
  },
  {
    type: "lib:galleryes/gallery-popup",
    jsonPath: "galleryes/gallery-popup.json",
    category: "galleryes",
    label: "Gallery + Lightbox",
    shortDesc: "Фильтруемая галерея с открытием фото в модалке",
    tagName: "section",
  },
  {
    type: "lib:galleryes/gallery-slider",
    jsonPath: "galleryes/gallery-slider.json",
    category: "galleryes",
    label: "Filterable Slider Gallery",
    shortDesc: "Swiper-галерея с фильтрацией слайдов",
    tagName: "section",
  },
  {
    type: "lib:galleryes/gallery-slider-popup",
    jsonPath: "galleryes/gallery-slider-popup.json",
    category: "galleryes",
    label: "Slider Gallery + Popup",
    shortDesc: "Сетка с фильтром и модалкой-слайдером внутри",
    tagName: "section",
  },
  {
    type: "lib:galleryes/video-gallery-slider",
    jsonPath: "galleryes/video-gallery-slider.json",
    category: "galleryes",
    label: "Video Gallery Slider",
    shortDesc: "Карусель видеороликов на базе Plyr",
    tagName: "section",
  },
];

const LIBRARY_NODE_MAP = new Map<string, LibraryNodeCatalogItem>(
  LIBRARY_NODE_CATALOG.map((item) => [item.type, item]),
);

export function isLibraryNodeType(type: string): type is LibraryNodeType {
  return type.startsWith("lib:") && LIBRARY_NODE_MAP.has(type);
}

export function getLibraryNodeMeta(
  type: string,
): LibraryNodeCatalogItem | undefined {
  return LIBRARY_NODE_MAP.get(type);
}