Когда отправляешь мне изменённые файлы:
1. Выдавай полный код каждого файла целиком (без сокращений и "..."), по одному файлу за ответ.
2. В самой первой строке внутри блока кода обязательно ставь метку пути для моего скрипта:
   - для TS/TSX/JS: // @file: путь/от/корня/или/папки/файл.tsx
   - для CSS/SCSS: /* @file: путь/файл.scss */
   - для HTML/MD: <!-- @file: путь/файл.html -->


src/app/plaza/components/PreviewArea/PreviewArea.tsx (подключим isActive, onStartMoveBox и onStartResizeBox).


This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
<!--===============================================-->
import { motion, AnimatePresence } from "framer-motion";
<AnimatePresence></AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, y: 0 }}
                          animate={{ height: "auto", opacity: 1, y: 0 }}
                          exit={{ height: 0, opacity: 0, y: 0 }}
                          transition={{ duration: 0.2, ease: "easeInOut" }}
                          // className="absolute top-full bg-white border border-gray-200 rounded-b-md shadow-md z-10 w-fit min-w-[150px] max-w-full"

                          className="pl-3 py-0.5 space-y-1 border-l border-zinc-800/80"
                        >
                       </motion.div>
                      )}
</AnimatePresence>
<!--===============================================-->
window.dispatchEvent(
  new CustomEvent("plaza-tree-updated", { detail: next }),
);
window.dispatchEvent(
  new CustomEvent("plaza-styles-updated", { detail: nextScss }),
);
window.addEventListener("plaza-styles-updated", handleExternalStyles);
return () =>
  window.removeEventListener("plaza-styles-updated", handleExternalStyles);
  
  
---просто вызвали с хука функцию ---
import { usePreviewArea } from "@/app/plaza/components/PreviewArea/hooks/usePreviewArea";
const { openModalFonts } = usePreviewArea();
onClick={() => openModalFonts()}

---на хуке просто уходит в шину и все. ---   
const [isFontsPanelOpen, setIsFontsPanelOpen] = useState<boolean>(false);
const openModalFonts = () => {
    setIsFontsPanelOpen((prev) => {
      const next = !prev;
      window.dispatchEvent(
        new CustomEvent("preview-fontspanel", {
          detail: next,
        }),
      );
      return next;
    });
  };

return { openModalFonts };
}
---на приемнике событие з шины поменяет состояние --- 
const [isFontsPanelOpen, setIsFontsPanelOpen] = useState<boolean>(false);
 useEffect(() => {
    const handleFontsPanel = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>;
      setIsFontsPanelOpen(customEvent.detail);
    };

    window.addEventListener("preview-fontspanel", handleFontsPanel);

    return () => {
      window.removeEventListener("preview-fontspanel", handleFontsPanel);
    };
  }, []);

<!---------------------------------------->
plaza-tree-updated
plaza-styles-updated 
plaza-scripts-updated
plaza-fonts-updated
preview-fontspanel
plaza-style-history-changed
<!--==============hook======// Сохранение SCSS в IndexedDB=======// Сохранение JS в IndexedDB====================-->
  import { saveGlobalScss, saveGlobalJs } from "@/lib/htmlStorage";
  const updateAndPersistScss = async (nextScss: string) => {
    try {
      await saveGlobalScss(nextScss);
      window.dispatchEvent(
        new CustomEvent("plaza-styles-updated", { detail: nextScss }),
      );
    } catch (e) {
      console.error("[CanvasArea] Error saving SCSS to DB:", e);
    }
  };

  const updateAndPersistJs = async (nextJs: string) => {
    try {
      await saveGlobalJs(nextJs);
      window.dispatchEvent(
        new CustomEvent("plaza-scripts-updated", { detail: nextJs }),
      );
    } catch (e) {
      console.error("[CanvasArea] Error saving JS to DB:", e);
    }
  };
<!--========================блокирует прокрутку боди на модалкаах=======================-->
useEffect(() => {
    if (openModalJson) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [openModalJson]);
<!--========================образец модалки и кнопки к нейц=======================-->
D:\WEB\ulon\src\app\plaza\components\PreviewArea\components\ButtonJson.tsx
D:\WEB\ulon\src\app\plaza\components\PreviewArea\components\ModalJsonHtml.tsx



------------------

Если говорить честно, без прикрас — рынок сильно разделился:
1. Что действительно почти ушло в ИИ и конструкторы
Дешёвые и типовые заказы — простые лендинги, однотипные промо-страницы, шаблонные MVP, внутренние админки — действительно массово забирают AI-генераторы и конструкторы. Конкурировать руками в сегменте «сделайте простенький сайт недорого» сейчас уже почти бессмысленно.
2. Где такие заказы всё ещё есть
Заказы уровня «дорогой кастомный макет из Figma» никуда не исчезли, просто они сместились в сегмент, где цена ошибки или кривой вёрстки высокая:
Проекты после сильных дизайн-студий: когда клиент заплатил за уникальный дизайн в Figma и требует 100% попадания в макет, нестандартную сетку, микроанимации и идеальный адаптив на всех экранах.
Вёрстка под интеграцию в живой бизнес (e-commerce, порталы, WordPress / Bitrix / Laravel / Next.js): там нельзя просто скопировать то, что нагенерировал AI-агент «с нуля» — нужен чистый, предсказуемый HTML/SCSS/JS с понятными классами и без мусорных обёрток, чтобы бэкенд-команда смогла это без боли натянуть.
Сложные интерфейсные секции (кастомные табы, конфигураторы, многоуровневые формы, нестандартные слайдеры), где ИИ по промпту начинает ломать соседние блоки при каждой мелкой правке.
3. В чём тут главный вывод для твоего проекта
Чисто руками верстать долго (падает маржа, заказчики ждут сроков быстрее из-за хайпа вокруг ИИ). А чисто ИИ — теряет точность и контроль.
Поэтому в выигрыше остаётся не тот, кто отказывается от ИИ, и не тот, кто слепо полагается на промпты, а профессионал со скоростным станком.

Тогда у тебя будет и скорость почти как у ИИ, и качество дорогой ручной вёрстки.
------------------
npx repomix --include "src/pages/**,package.json,src/App.tsx"
npx repomix --include "src/actions/**"
npx repomix --include "src/app/plaza/components/CanvasArea/components/AsideCanvas/**"
npx repomix --include "src/app/plaza/components/CanvasArea/**"

npx repomix --include "public/json/sections/**"
npx repomix --include "public/json/**"
npx repomix --include "src/app/plaza/**"
npx repomix --include "src/app/design/**"
npx repomix --include "src/actions/**"
npx repomix --include "src/actions/**"
npx repomix --include "public/json/footer.json,public/json/container.json,public/json/menu-vertical.json,public/json/menu-horisontal.json,public/json/forms/form.json,public/json/inputs/input-field.json,public/json/inputs/f-check.json,public/json/button.json,public/json/soc.json,public/json/i.json,public/json/sections/custom-select.json"
npx repomix --include "public/json/sliders/**"
npx repomix --include "src/store/**"


npx repomix --include "public/json/buttons/**"
npx repomix --include "public/json/cards/**"
npx repomix --include "public/json/features/**"
npx repomix --include "public/json/forms/**"
npx repomix --include "public/json/galleryes/**"
npx repomix --include "public/json/inputs/**"
npx repomix --include "public/json/sections/**"
npx repomix --include "public/json/sliders/**"
npx repomix --include "public/json/demo/**"

npx repomix --include "public/json/buttons/**,public/json/cards/**,public/json/features/**,public/json/forms/**,public/json/galleryes/**,public/json/inputs/**,public/json/sections/**,public/json/sliders/**,src/app/plaza/components/ThemeMapping/**"
npx repomix --include "src/app/plaza/components/ThemeMapping/**"
npx repomix --include "public/themes/**"
npx repomix --include "src/app/plaza/components/**"
npx repomix --include "src/store/**"
npx repomix --include "src/actions/**,public/json/buttons/**,public/json/cards/**,public/json/features/**,public/json/forms/**,public/json/galleryes/**,public/json/inputs/**,public/json/sections/**,public/json/sliders/**"
npx repomix --include "src/actions/**,src/app/plaza/components/**"
npx repomix --include "src/app/sitebilder/**"



Ниже — единая последовательность правил и задач по доводке всей системы перед началом правки кода.
Правило 1. Геометрическая типизация зон скелетона
Каждая зона выбранного скелетона классифицируется не только по имени роли, но и по реальной ширине колонки:
top-bar — верхняя тонкая полоса (100%).
header — шапка сайта (100%).
hero — первый экран (100%).
toolbar — панель фильтров / крошек / тегов над сеткой (100%).
rail — узкий сайдбар (sidebar-left / sidebar-right при ширине < 35%, ~240–300px).
half — средняя колонка (sidebar-left / sidebar-right / main при ширине 35%–50%, как в 50/50, 65/35, 40/35/25).
wide — широкая рабочая зона (main > 50% и below-fold — туда идут все широкие блоки).
footer — подвал (100%).
Правило 2. Матрица «Зона ↔ Допустимые блоки» (Этап 3)
При клике по зоне на скелетоне справа показываются только логически подходящие блоки текущей тематики, плюс кнопка-переключатель Показать все блоки темы на случай ручного исключения:
top-bar: ecom-announcement-bar («Промо-полоса объявления», доступна во всех темах, включая Landing / Corporate / Content) + компактный countdown (countdown-strip).
header: header (во всех темах) и ecom-header (в E-commerce).
hero: hero, corp-hero, docs-hero, ecom-hero, ecom-bento-showcase, ecom-promo-banner.
toolbar: ecom-catalog-toolbar, ecom-top-filter-bar, ecom-filter-drawer-bar, logos, stats (полоса), knowledge-categories (теги/рубрики).
rail (узкая колонка < 35%) — только компактные вертикальные блоки в 1 колонку:
E-commerce: ecom-filter-sidebar, ecom-category-sidebar, ecom-mini-cart-rail, ecom-order-summary, ecom-product-detail, ecom-store-locator.
Content: docs-sidebar-guide, knowledge-categories, author-dispatch, newsletter-archive.
Corporate: offices-contact, about-mission, client-impact, awards-press, careers-culture.
Landing: contact, lead-magnet, faq, ratings, countdown, stats, story.
(Запрещены в rail по умолчанию: широкие каталоги, галереи, карусели, слайдеры, pricing из 3 колонок, таблицы сравнения, Bento-мозаики, api-reference split).
half (колонка 35%–50%): всё из rail + визуальные/сплит-секции, рассчитанные на половину экрана (ecom-product-gallery, ecom-product-buybox, ecom-lookbook-media, ecom-product-specs-inline, ecom-checkout-form, video, calculator, steps, article-reader, api-reference).
wide (main > 50% и below-fold): все широкие контентные секции выбранной тематики (без header, footer, top-bar и чисто узких сайдбар-виджетов вроде ecom-filter-sidebar / ecom-mini-cart-rail).
footer: только footer.
Правило 3. Оптимизация поведения при наполнении и адаптивности узких колонок
При переключении на зону top-bar, header, hero, footer клик по карточке сразу подставляет выбранный блок в эту зону; при клике в rail / half / wide / toolbar — добавляет блок в активную зону.
В живом предпросмотре Этапа 4 (CorporateFullPagePreview): блоки внутри колонок с widthPct < 45 автоматически рендерятся в компактном 1-колоночном режиме (isMobile={device === "mobile" || col.widthPct < 45}), чтобы превью не сжимало 3-колоночную сетку в 260px.
В генераторе сетки (skeletonLayoutComposer.ts): колонки sidebar-left / sidebar-right получают container-type: inline-size и @container-правила для автоматического перестроения внутренних заголовков/форм в 1 колонку на узкой ширине.
Правило 4. Балансировка JSON-библиотеки (public/json/**) с превью и билдерами (src/actions/**)
Исправить сломанную гидрацию JSON-доноров:
gallery.json (gal-title, gal-filter-nav, gal-filter-btn, gal-grid, gal-item) в landingBuilders.ts и corporateSectionsPart1.ts.
cards-more.json (card-more__content) в landingBuilders.ts (services → load-more).
Единые слаги категорий в ecommerceFallbacks.ts и generateEcommerceSectionAction.ts, чтобы чекбоксы и дерево категорий на русском (RU) реально фильтровали товары на сайте.
Синхронизировать настройки Этапа 4 и превью с выходным кодом:
ecom-hero: поддержать layoutVariant (centered, split-left, split-right, floating-card) и в EcommerceLivePreview.tsx, и в ecommerceSectionsPart1.ts.
ecom-product-buybox: добавить цветовые свотчи (colors) в генерируемый HTML (ecommerceSectionsPart2.ts).
ecom-product-reviews: добавить гистограмму оценок 5★..1★ в ecommerceSectionsPart2.ts.
ecom-checkout-form: собрать 3 шага на базе tabs.json и выбор доставки/оплаты на базе fieldset-radio.json (ecommerceSectionsPart2.ts).
ecom-product-gallery: гидрировать double-slider.json заголовком и картинками товара.
course-curriculum (video-lessons-slider): добавить подписи модулей/длительности к видео-слайдам video-gallery-slider.json (contentSectionsPart2.ts).
Задействовать недостающие JSON-заготовки (опционально в рамках доводки):
input-underline.json (для редакционной формы offices-contact в Corporate),
fildset-input-data.json (выбор даты для консультации/записи в form-request),
fade-slider.json (плавный fade-режим в Hero / Lookbook),
swiper-indicator-uno.json (слайдер 1 / 4 для портфолио или глав статьи).
Последовательность реализации (пошагово по файлам)
Матрица совместимости зон и форматов
Создать модуль правил совместимости (например, src/app/sitebilder/skeletons/zoneCompatibility.ts): определение формата зоны (top-bar | header | hero | toolbar | rail | half | wide | footer), списки подходящих блоков для каждой из 4 тематик, хелпер фильтрации и разрешение cross-theme ecom-announcement-bar для top-bar.
Палитры блоков (Этап 3)
Обновить LandingBlockPalette.tsx, CorporateBuilderWorkspace.tsx, ContentBuilderWorkspace.tsx, EcommerceBuilderWorkspace.tsx:
принимать допустимый список/формат активной зоны (zoneAllowedSet, activeZoneFormat),
по умолчанию показывать только логичные для кликнутой зоны блоки,
добавить аккуратный тумблер Показать все блоки темы («а вдруг хочу»),
при активной зоне top-bar подмешивать универсальную карточку «Промо-полоса объявления».
Страница и хук конструктора (useModalAiSiteBuilder.ts, page.tsx)
Передавать в палитры активную зону и её ширину/формат (rail vs half vs wide) из activeSkeletonPreset + skeletonConfig.
Защитить от лишней путаницы при смене скелетона.
Адаптация узких колонок в превью и сборщике сетки
src/app/sitebilder/corporate/CorporateLivePreview.tsx (превью узких колонок в 1 колонку).
src/actions/ai/builders/skeletonLayoutComposer.ts (@container адаптация для узких сайдбаров).
Исправление JSON-гидрации и синхронизация билдеров
src/actions/ai/builders/sections/landingBuilders.ts (gallery.json + cards-more.json).
src/actions/ai/builders/corporate/corporateSectionsPart1.ts (gallery.json).
src/actions/ecommerce/ecommerceFallbacks.ts и src/actions/ecommerce/generateEcommerceSectionAction.ts (RU/EN фильтрация категорий).
src/actions/ai/builders/ecommerce/ecommerceSectionsPart1.ts, ecommerceSectionsPart2.ts и src/app/sitebilder/ecommerce/EcommerceLivePreview.tsx (ecom-hero layoutVariant, Buybox свотчи, Reviews гистограмма, Checkout 3-step, Gallery гидрация).
src/actions/ai/builders/content/contentSectionsPart2.ts (подписи к video-lessons-slider).
