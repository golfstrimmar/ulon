import {
  extractEnglishBrandName,
  extractEnglishTopic,
} from "../ai/themeTokens";
import type { SiteLanguage } from "../generatePageArchitectureAction";
import type {
  ContentAiPlan,
  ContentContentBlockType,
} from "../ai/builders/content/contentTypes";

export function buildFallbackContentPlan(
  prompt: string,
  sectionType: ContentContentBlockType,
  language: SiteLanguage,
  brandName?: string,
): ContentAiPlan {
  const isRu = language === "ru";
  const brand =
    brandName?.trim() ||
    extractEnglishBrandName(prompt, isRu ? "PulseDocs" : "PulseDocs");
  const topic = isRu
    ? "документация, гайды и редакционные разборы"
    : extractEnglishTopic(
        prompt,
        68,
        "documentation, engineering articles & interactive guides",
      );

  if (sectionType === "docs-hero") {
    return {
      summary: "Knowledge base & editorial portal hero",
      eyebrow: isRu ? "v2.4 База знаний" : "v2.4 Knowledge Hub",
      date: isRu ? "Декабрь 2026" : "Dec 2026",
      readTime: isRu ? "Обновляется еженедельно" : "Updated weekly",
      title: isRu
        ? `${brand} — документация, руководства и журнал команды`
        : `${brand} Documentation, Guides & Engineering Journal`,
      subtitle: isRu
        ? "Быстрый старт, справочник API, практические статьи и пошаговые курсы в одном структурированном пространстве."
        : `Everything you need to build, learn, and ship faster — structured ${topic.toLowerCase()} with live examples.`,
      searchPlaceholder: isRu
        ? "Поиск по гайдам, API, статьям..."
        : "Search docs, API endpoints, guides...",
      quickTopics: isRu
        ? ["Быстрый старт", "REST API", "Вебхуки", "SDK", "FAQ"]
        : ["Quickstart", "REST API", "Webhooks", "SDKs", "Changelog"],
      codeSnippet:
        "npm install @pulsegrid/sdk\nnpx pulsegrid init --docs",
      primaryButtonLabel: isRu ? "Начать с основ" : "Read Quickstart",
      primaryButtonHref: "#docs-guide",
      secondaryButtonLabel: isRu ? "Справочник API" : "API Reference",
      secondaryButtonHref: "#api-reference",
      items: isRu
        ? [
            {
              title: "Архитектура надёжных дизайн-систем и документации",
              tag: "Выбор редакции",
              readTime: "8 мин чтения",
              description:
                "Как объединить стандарты кода, живые примеры и прозрачные релизы в единый портал.",
              ctaLabel: "Читать выпуск",
              ctaHref: "#featured-story",
            },
            {
              title: "Руководство по интеграции SDK и вебхуков за 5 минут",
              tag: "Быстрый старт",
              readTime: "5 мин чтения",
              description:
                "Пошаговая настройка авторизации, лимитов и проверки HMAC-подписей.",
              ctaLabel: "Открыть гайд",
              ctaHref: "#docs-guide",
            },
          ]
        : [
            {
              title: "Designing Resilient Design Systems & Technical Docs",
              tag: "Cover Story",
              readTime: "8 min read",
              description:
                "How leading product teams unify API specs, interactive guides, and editorial essays.",
              ctaLabel: "Read Story",
              ctaHref: "#featured-story",
            },
            {
              title: "SDK Quickstart & Signed Webhooks in 5 Minutes",
              tag: "Quickstart",
              readTime: "5 min read",
              description:
                "Step-by-step setup for Bearer auth, retries, and typed client telemetry.",
              ctaLabel: "Open Guide",
              ctaHref: "#docs-guide",
            },
          ],
    };
  }

  if (sectionType === "featured-editorial") {
    return {
      summary: "Curated magazine editorial feed",
      eyebrow: isRu ? "Редакция" : "Editorial Frontpage",
      title: isRu
        ? "Ключевые статьи и глубокие разборы"
        : "Featured stories & technical dispatches",
      subtitle: isRu
        ? "Проверенные практики от инженеров, дизайнеров и технических писателей."
        : "Longform essays, production postmortems, and practical tutorials.",
      primaryButtonLabel: isRu ? "Загрузить ещё статьи" : "Load More Articles",
      primaryButtonHref: "#article-reader",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              category: "Архитектура",
              date: "24 дек 2026",
              readTime: "9 мин",
              author: "Елена Соколова",
              title:
                "Как проектировать документацию, которую действительно читают",
              description:
                "Разбираем структуру Diátaxis: учебники, практические инструкции, справочники и объяснения.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Инженерия",
              date: "19 дек 2026",
              readTime: "6 мин",
              author: "Маркус Кляйн",
              title:
                "Ускоряем холодный старт API на 42% с edge-кэшированием",
              description:
                "Реальные графики задержек, инвалидация ключей и разбор ошибок.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Дизайн",
              date: "14 дек 2026",
              readTime: "5 мин",
              author: "Анна Морозова",
              title:
                "Типографика для длинных текстов: контраст, длина строки и ритм",
              description:
                "Почему оптимальная мера в 65–72 символа повышает дочитывание на 28%.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Продукт",
              date: "09 дек 2026",
              readTime: "7 мин",
              author: "Дмитрий Волков",
              title: "Чейнджлоги как канал удержания B2B-клиентов",
              description:
                "Как еженедельные заметки о релизах снижают нагрузку на поддержку.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Архитектура",
              date: "04 дек 2026",
              readTime: "8 мин",
              author: "Елена Соколова",
              title: "Единая система токенов для порталов документации",
              description:
                "Как поддерживать тёмную и светлую темы без дублирования стилей.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Инженерия",
              date: "29 ноя 2026",
              readTime: "6 мин",
              author: "Маркус Кляйн",
              title: "Тестирование примеров кода в документации через CI",
              description:
                "Автоматическая проверка всех сниппетов SDK перед каждым релизом.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Дизайн",
              date: "22 ноя 2026",
              readTime: "5 мин",
              author: "Анна Морозова",
              title: "Навигация в длинных технических обзорах: Sticky TOC",
              description:
                "Уменьшаем когнитивную нагрузку при чтении спецификаций.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Продукт",
              date: "15 ноя 2026",
              readTime: "4 мин",
              author: "Дмитрий Волков",
              title: "Как измерять пользу базы знаний без навязчивых опросов",
              description:
                "Метрики дочитывания, переходов к SDK и снижения тикетов.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
            {
              category: "Инженерия",
              date: "08 ноя 2026",
              readTime: "7 мин",
              author: "Маркус Кляйн",
              title: "Интерактивные песочницы прямо внутри документации",
              description:
                "Практика запуска живых запросов в браузере с cURL и TypeScript.",
              ctaLabel: "Читать →",
              ctaHref: "#article-reader",
            },
          ]
        : [
            {
              category: "Architecture",
              date: "Dec 24, 2026",
              readTime: "9 min read",
              author: "Elena Vance",
              title:
                "Structuring Documentation Developers Actually Love Reading",
              description:
                "Separating tutorials, how-to guides, conceptual essays, and API specs for zero friction.",
              ctaLabel: "Read Story →",
              ctaHref: "#article-reader",
            },
            {
              category: "Engineering",
              date: "Dec 19, 2026",
              readTime: "6 min read",
              author: "Marcus Klein",
              title:
                "Cutting API Cold-Start Latency by 42% with Edge Caching",
              description:
                "Real production traces, cache invalidation keys, and rollout lessons.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
            {
              category: "Design",
              date: "Dec 14, 2026",
              readTime: "5 min read",
              author: "Sofia Lindqvist",
              title:
                "Editorial Typography: Measure, Line Height, and Scannability",
              description:
                "Why a 68-character reading column lifts completion rates by 28%.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
            {
              category: "Product",
              date: "Dec 09, 2026",
              readTime: "7 min read",
              author: "David Park",
              title: "Changelogs as a Retention Engine for Developer Products",
              description:
                "Turning SemVer release notes into high-trust customer touchpoints.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
            {
              category: "Architecture",
              date: "Dec 04, 2026",
              readTime: "8 min read",
              author: "Elena Vance",
              title: "Token-Driven Themes for Multi-Product Knowledge Hubs",
              description:
                "Supporting dark and light reading surfaces with zero CSS overrides.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
            {
              category: "Engineering",
              date: "Nov 29, 2026",
              readTime: "6 min read",
              author: "Marcus Klein",
              title: "Validating Every Code Snippet in Docs via CI Pipelines",
              description:
                "Ensuring TypeScript and Python examples never drift from the SDK.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
            {
              category: "Design",
              date: "Nov 22, 2026",
              readTime: "5 min read",
              author: "Sofia Lindqvist",
              title: "Designing Sticky Table of Contents for Deep Dives",
              description:
                "Helping engineers jump to exact headings without losing context.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
            {
              category: "Product",
              date: "Nov 15, 2026",
              readTime: "4 min read",
              author: "David Park",
              title: "Measuring Help Center Effectiveness Without Popups",
              description:
                "Tracking time-to-first-call, search exits, and ticket deflection.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
            {
              category: "Engineering",
              date: "Nov 08, 2026",
              readTime: "7 min read",
              author: "Marcus Klein",
              title: "Embedding Live API Sandboxes Inside Reference Docs",
              description:
                "Why copyable cURL and typed SDK switchers lift developer adoption.",
              ctaLabel: "Read →",
              ctaHref: "#article-reader",
            },
          ],
    };
  }

  if (sectionType === "article-reader") {
    return {
      summary: "Longform article reader with sticky TOC",
      eyebrow: isRu ? "Разбор темы" : "Deep Dive",
      title: isRu
        ? "Принципы масштабируемой базы знаний"
        : "Principles of a Scalable Knowledge Architecture",
      subtitle: isRu
        ? "Практическое руководство по организации статей, навигации и примеров кода."
        : "A field-tested guide to organizing prose, navigation outlines, and living specs.",
      author: isRu ? "Елена Соколова" : "Elena Vance",
      role: isRu ? "Главный редактор" : "Principal Technical Editor",
      date: isRu ? "24 дек 2026" : "Dec 24, 2026",
      readTime: isRu ? "7 мин чтения" : "7 min read",
      calloutLabel: isRu ? "ГЛАВНЫЙ ВЫВОД" : "KEY TAKEAWAY",
      calloutText: isRu
        ? "Разделяйте сценарии обучения, пошаговые инструкции и справочник API — смешение форматов усложняет поиск."
        : "Keep conceptual overviews separate from step-by-step tutorials and raw API parameter tables.",
      pullQuote: isRu
        ? "«Хорошая документация экономит команде десятки часов поддержки каждую неделю.»"
        : "“Clarity in writing is clarity in product design—readers should never guess the next step.”",
      primaryButtonLabel: isRu ? "Читать далее" : "Continue Reading",
      primaryButtonHref: "#docs-guide",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Единая точка входа и предсказуемое оглавление",
              readTime: "3 мин",
              description:
                "Читатель должен видеть структуру материала с первых секунд. Закреплённое оглавление позволяет мгновенно оценить глубину статьи и перейти к нужному разделу.",
              bullets: [
                "Короткие информативные подзаголовки",
                "Время чтения и дата последнего обновления",
              ],
            },
            {
              title: "Контекстные врезки и выделение предупреждений",
              readTime: "2 мин",
              description:
                "Критичные ограничения, советы по безопасности и ключевые инсайты выделяются отдельными блоками-врезками, чтобы не теряться в основном потоке текста.",
            },
            {
              title: "Живые примеры рядом со спецификацией",
              readTime: "2 мин",
              description:
                "Теория закрепляется быстрее, когда сразу после объяснения идут готовый фрагмент кода и ожидаемый ответ системы.",
            },
          ]
        : [
            {
              title: "Predictable Hierarchy & Scannable Outlines",
              readTime: "3 min",
              description:
                "Readers evaluate depth within seconds. A sticky table of contents lets engineers and learners jump directly to the section matching their immediate task.",
              bullets: [
                "Keep headings verb- or noun-focused",
                "Display clear read-time and last-updated dates",
              ],
            },
            {
              title: "Contextual Callouts & Inline Admonitions",
              readTime: "2 min",
              description:
                "Breaking changes, edge-case warnings, and best-practice tips belong in distinct callout boxes so critical details are never buried in paragraphs.",
            },
            {
              title: "Pairing Concepts with Concrete Examples",
              readTime: "2 min",
              description:
                "Every architectural rule becomes immediately actionable when followed by copyable commands and realistic output.",
            },
          ],
    };
  }

  if (sectionType === "docs-sidebar-guide") {
    return {
      summary: "Interactive documentation sidebar & guide",
      eyebrow: isRu ? "Документация" : "Developer Docs",
      breadcrumb: isRu ? "Документация" : "Docs",
      title: isRu
        ? "Интерактивное руководство по подключению"
        : "Interactive Getting Started Guide",
      subtitle: isRu
        ? "Переключайте разделы слева, чтобы изучить установку, авторизацию и лимиты."
        : "Switch topics in the sidebar to inspect setup steps, auth rules, and callouts.",
      primaryButtonLabel: isRu ? "К API-справочнику" : "Open API Spec",
      primaryButtonHref: "#api-reference",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Быстрый старт",
              category: "Основы",
              calloutType: "tip",
              calloutText:
                "Используйте Node.js 20+ и храните API-ключ исключительно в переменных окружения.",
              description:
                "Установите SDK одной командой и инициализируйте клиент с вашим проектным ключом.",
              codeSnippet:
                "import { createClient } from '@pulsegrid/sdk';\nconst sdk = createClient({ apiKey: process.env.PULSE_KEY });",
              bullets: [
                "Установите пакет через npm или pnpm",
                "Добавьте ключ в .env.local",
                "Отправьте первое тестовое событие",
              ],
            },
            {
              title: "Авторизация и токены",
              category: "Безопасность",
              calloutType: "warning",
              calloutText:
                "Никогда не передавайте секретный серверный токен в браузерный клиентский бандл.",
              description:
                "Все запросы подписываются заголовком Authorization: Bearer <token>. Для фронтенда используйте публичные ключи.",
              codeSnippet: "Authorization: Bearer pg_live_948102a7f...",
              bullets: [
                "Создайте отдельный ключ для staging и production",
                "Настройте ротацию токенов каждые 90 дней",
              ],
            },
            {
              title: "Лимиты и вебхуки",
              category: "Интеграция",
              calloutType: "info",
              calloutText:
                "При превышении лимита API возвращает статус 429 с заголовком Retry-After.",
              description:
                "Подпишитесь на события в реальном времени и проверяйте HMAC-подпись каждого входящего запроса.",
              codeSnippet: "X-Pulse-Signature: sha256=7f9c2a...",
              bullets: [
                "Базовый лимит: 1 200 запросов в минуту",
                "Автоматические повторы до 5 раз с backoff",
              ],
            },
          ]
        : [
            {
              title: "Quickstart Setup",
              category: "Fundamentals",
              calloutType: "tip",
              calloutText:
                "Requires Node.js 20+ or any modern edge runtime. Store keys in environment variables only.",
              description:
                "Install the official SDK and initialize a typed client instance in under two minutes.",
              codeSnippet:
                "import { createClient } from '@pulsegrid/sdk';\nconst sdk = createClient({ apiKey: process.env.PULSE_KEY });",
              bullets: [
                "Install @pulsegrid/sdk via npm or pnpm",
                "Configure PULSE_KEY inside .env.local",
                "Verify your first event in the live inspector",
              ],
            },
            {
              title: "Authentication & Scopes",
              category: "Security",
              calloutType: "warning",
              calloutText:
                "Never expose secret server tokens inside client-side browser bundles.",
              description:
                "Authenticate requests using Bearer tokens with fine-grained read/write scopes.",
              codeSnippet: "Authorization: Bearer pg_live_948102a7f...",
              bullets: [
                "Separate keys for staging and production",
                "Rotate secret credentials every 90 days",
              ],
            },
            {
              title: "Webhooks & Rate Limits",
              category: "Integration",
              calloutType: "info",
              calloutText:
                "Rate-limited calls return HTTP 429 with an explicit Retry-After header.",
              description:
                "Verify incoming webhook payloads with HMAC SHA-256 signatures before processing.",
              codeSnippet: "X-Pulse-Signature: sha256=7f9c2a...",
              bullets: [
                "Default burst quota: 1,200 req/min",
                "Exponential retry backoff up to 5 attempts",
              ],
            },
          ],
    };
  }

  if (sectionType === "api-reference") {
    return {
      summary: "REST API endpoint reference & code playground",
      eyebrow: isRu ? "Справочник API" : "API Reference",
      title: isRu
        ? "Отправка и индексация событий"
        : "Track & Index Custom Events",
      subtitle: isRu
        ? "Спецификация параметров запроса и готовые сниппеты на cURL, TypeScript и Python."
        : "Typed request parameters paired with runnable cURL, TypeScript, and Python examples.",
      baseUrl: "https://api.pulsegrid.dev",
      endpointMethod: "POST",
      endpointPath: "/v2/events/track",
      responseStatus: "200 OK",
      responseJson:
        '{\n  "id": "evt_01J9XK72",\n  "status": "indexed",\n  "latency_ms": 14\n}',
      codeExamples: [
        {
          lang: "cURL",
          code: `curl -X POST https://api.pulsegrid.dev/v2/events/track \\\n  -H "Authorization: Bearer $PULSE_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"event":"doc_viewed","user_id":"usr_492"}'`,
        },
        {
          lang: "TypeScript",
          code: `import { PulseClient } from '@pulsegrid/sdk';\nconst client = new PulseClient(process.env.PULSE_KEY!);\nconst res = await client.events.track({\n  event: 'doc_viewed',\n  userId: 'usr_492',\n});`,
        },
        {
          lang: "Python",
          code: `from pulsegrid import PulseClient\nclient = PulseClient(api_key=os.environ["PULSE_KEY"])\nres = client.events.track(event="doc_viewed", user_id="usr_492")`,
        },
      ],
      primaryButtonLabel: isRu ? "Открыть SDK" : "Explore SDK",
      primaryButtonHref: "#docs-guide",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "event",
              badge: "string",
              tag: "required",
              endpointMethod: "POST",
              endpointPath: "/v2/events/track",
              description: "Уникальное имя события в формате snake_case.",
            },
            {
              title: "user_id",
              badge: "string",
              tag: "required",
              endpointMethod: "GET",
              endpointPath: "/v2/events/{id}",
              description: "Идентификатор пользователя или организации.",
            },
            {
              title: "properties",
              badge: "object",
              tag: "optional",
              endpointMethod: "PUT",
              endpointPath: "/v2/users/{id}/traits",
              description: "Произвольные метаданные и теги события.",
            },
            {
              title: "timestamp",
              badge: "ISO-8601",
              tag: "optional",
              endpointMethod: "DELETE",
              endpointPath: "/v2/webhooks/{id}",
              description: "Время события; по умолчанию — текущее время сервера.",
            },
          ]
        : [
            {
              title: "event",
              badge: "string",
              tag: "required",
              endpointMethod: "POST",
              endpointPath: "/v2/events/track",
              description: "Canonical event name in snake_case format.",
            },
            {
              title: "user_id",
              badge: "string",
              tag: "required",
              endpointMethod: "GET",
              endpointPath: "/v2/events/{id}",
              description: "Unique identifier of the user or workspace.",
            },
            {
              title: "properties",
              badge: "object",
              tag: "optional",
              endpointMethod: "PUT",
              endpointPath: "/v2/users/{id}/traits",
              description: "Key-value metadata dictionary attached to the event.",
            },
            {
              title: "timestamp",
              badge: "ISO-8601",
              tag: "optional",
              endpointMethod: "DELETE",
              endpointPath: "/v2/webhooks/{id}",
              description: "UTC timestamp; defaults to ingestion server time.",
            },
          ],
    };
  }

  if (sectionType === "changelog-releases") {
    return {
      summary: "Product release notes & SemVer changelog",
      eyebrow: isRu ? "История релизов" : "Changelog",
      title: isRu
        ? "Обновления платформы и заметки о версиях"
        : "Release Notes & Version History",
      subtitle: isRu
        ? "Отслеживайте новые функции, улучшения производительности и исправления."
        : "Track new capabilities, performance improvements, and breaking changes by SemVer release.",
      primaryButtonLabel: isRu ? "Подписаться на релизы" : "Subscribe to Updates",
      primaryButtonHref: "#newsletter",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              badge: "v2.8.0",
              category: "Feature",
              date: "22 дек 2026",
              title: "Интерактивный инспектор API и сниппеты SDK",
              description:
                "Добавлена поддержка вкладок cURL / TypeScript / Python с копированием в 1 клик.",
              bullets: [
                "Мгновенный предпросмотр JSON-ответов 200 OK",
                "Валидация обязательных параметров запроса",
              ],
            },
            {
              badge: "v2.7.4",
              category: "Improvement",
              date: "14 дек 2026",
              title: "Ускорен поиск по базе знаний в 3 раза",
              description:
                "Индексация заголовков и фрагментов кода теперь работает локально на edge-узлах.",
              bullets: [
                "Подсветка совпадений в результатах",
                "Поддержка горячих клавиш ⌘K / Ctrl+K",
              ],
            },
            {
              badge: "v2.7.1",
              category: "Fix",
              date: "05 дек 2026",
              title: "Исправлено поведение якорных ссылок в оглавлении",
              description:
                "Устранён сдвиг прокрутки при переходе к подразделам под закреплённой шапкой.",
            },
          ]
        : [
            {
              badge: "v2.8.0",
              category: "Feature",
              date: "Dec 22, 2026",
              title: "Interactive API Playground & Multi-Language SDK Tabs",
              description:
                "Launched live cURL, TypeScript, and Python code switchers with one-click clipboard copy.",
              bullets: [
                "Formatted 200 OK JSON payload previews",
                "Explicit required vs optional parameter badges",
              ],
            },
            {
              badge: "v2.7.4",
              category: "Improvement",
              date: "Dec 14, 2026",
              title: "3× Faster Edge Search Across All Documentation",
              description:
                "Full-text indexing for headings, callouts, and CLI snippets now resolves in under 18ms.",
              bullets: [
                "Keyboard-first ⌘K / Ctrl+K command bar",
                "Instant topic pill filtering",
              ],
            },
            {
              badge: "v2.7.1",
              category: "Fix",
              date: "Dec 05, 2026",
              title: "Fixed Sticky Header Offset on TOC Anchor Jumps",
              description:
                "Resolved scroll-margin alignment when jumping to nested H3 headings.",
            },
          ],
    };
  }

  if (sectionType === "course-curriculum") {
    return {
      summary: "Structured course syllabus & modules",
      eyebrow: isRu ? "Учебная программа" : "Course Syllabus",
      title: isRu
        ? "Пошаговый курс: от архитектуры до продакшена"
        : "Structured Curriculum & Hands-On Labs",
      subtitle: isRu
        ? "Раскройте любой модуль, чтобы посмотреть список уроков и практических заданий."
        : "Expand each module to review lessons, lab exercises, and estimated completion times.",
      totalDuration: isRu
        ? "4 модуля · 16 уроков · 6ч 20м"
        : "4 Modules · 16 Lessons · 6h 20m",
      level: isRu ? "Средний уровень" : "Intermediate · Lab Files Included",
      primaryButtonLabel: isRu ? "Начать обучение" : "Start Module 01",
      primaryButtonHref: "#newsletter",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              badge: "Модуль 01",
              tag: "4 урока · 55 мин",
              title: "Информационная архитектура и модель контента",
              description:
                "Как разделить справочник, гайды и редакционные статьи, чтобы пользователи находили ответ за 10 секунд.",
              bullets: [
                "01. Карта пользовательских сценариев (12 мин)",
                "02. Проектирование навигации и тегов (15 мин)",
                "03. Практика: структура базы знаний (28 мин)",
              ],
            },
            {
              badge: "Модуль 02",
              tag: "5 уроков · 1ч 40м",
              title: "Типографика, сетки чтения и callout-паттерны",
              description:
                "Настраиваем ритм заголовков, оглавление, блоки кода и предупреждения.",
              bullets: [
                "01. Оптимальная ширина строки для чтения (18 мин)",
                "02. Врезки Note / Warning / Tip (22 мин)",
                "03. Вёрстка длинных технических разборов (30 мин)",
              ],
            },
            {
              badge: "Модуль 03",
              tag: "4 урока · 1ч 50м",
              title: "API-справочники, SDK и живые песочницы",
              description:
                "Оформляем параметры эндпоинтов, примеры на нескольких языках и ответы JSON.",
              bullets: [
                "01. Документирование REST и Webhooks (25 мин)",
                "02. Переключатель языков и копирование (20 мин)",
              ],
            },
            {
              badge: "Модуль 04",
              tag: "3 урока · 1ч 15м",
              title: "Автоматизация деплоя и аналитика базы знаний",
              description:
                "Измеряем эффективность статей, сокращаем нагрузку на поддержку и публикуем релизы.",
              bullets: [
                "01. Телеметрия поиска и отказов (20 мин)",
                "02. CI/CD валидация ссылок и сниппетов (35 мин)",
              ],
            },
          ]
        : [
            {
              badge: "Module 01",
              tag: "4 lessons · 55 min",
              title: "Information Architecture & Content Modeling",
              description:
                "Separate conceptual essays, step-by-step tutorials, and reference specs so readers find answers fast.",
              bullets: [
                "01. Mapping reader intent & search paths (12 min)",
                "02. Designing clean category taxonomies (15 min)",
                "03. Lab: Auditing your knowledge tree (28 min)",
              ],
            },
            {
              badge: "Module 02",
              tag: "5 lessons · 1h 40m",
              title: "Reading Typography, Sticky TOC & Callouts",
              description:
                "Configure optimal prose measure, anchor outlines, and semantic admonition blocks.",
              bullets: [
                "01. Optimal 68ch reading column setup (18 min)",
                "02. Tip, Warning & Note callout patterns (22 min)",
                "03. Lab: Longform technical article layout (30 min)",
              ],
            },
            {
              badge: "Module 03",
              tag: "4 lessons · 1h 50m",
              title: "API Reference Specs & Code Playgrounds",
              description:
                "Structure HTTP method badges, parameter tables, and multi-runtime code tabs.",
              bullets: [
                "01. Documenting REST endpoints & schemas (25 min)",
                "02. Building cURL / TS / Python switchers (20 min)",
              ],
            },
            {
              badge: "Module 04",
              tag: "3 lessons · 1h 15m",
              title: "Docs CI Pipelines & Knowledge Telemetry",
              description:
                "Automate broken-link checks, snippet compilation, and search-exit diagnostics.",
              bullets: [
                "01. Measuring self-serve ticket deflection (25 min)",
                "02. Lab: Automated snippet validation in CI (30 min)",
              ],
            },
          ],
    };
  }

  if (sectionType === "knowledge-categories") {
    return {
      summary: "Help center directory & topic index",
      eyebrow: isRu ? "Разделы базы знаний" : "Help Center Directory",
      title: isRu
        ? "Навигация по темам и ключевым терминам"
        : "Browse by Topic & Core Guides",
      subtitle: isRu
        ? "Прямой переход к самым востребованным инструкциям по каждому разделу."
        : "Jump straight into the most-read articles across every category.",
      primaryButtonLabel: "",
      primaryButtonHref: "#docs-guide",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              badge: "14 статей",
              title: "Начало работы",
              description:
                "Первая настройка проекта, ключи доступа и чек-лист запуска.",
              bullets: [
                "Установка за 5 минут",
                "Переменные окружения",
                "Первый деплой",
              ],
            },
            {
              badge: "18 статей",
              title: "API и интеграции",
              description:
                "REST-эндпоинты, вебхуки, SDK и обработка ошибок.",
              bullets: [
                "Авторизация Bearer",
                "Подпись вебхуков HMAC",
                "Лимиты запросов",
              ],
            },
            {
              badge: "11 статей",
              title: "Безопасность и доступы",
              description: "Роли команды, SSO SAML, аудит-логи и шифрование.",
              bullets: [
                "Настройка SAML 2.0",
                "Ролевая модель RBAC",
                "Экспорт журнала аудита",
              ],
            },
            {
              badge: "9 статей",
              title: "Тарифы и биллинг",
              description:
                "Лимиты планов, закрывающие документы и управление подпиской.",
              bullets: [
                "Смена тарифа без даунтайма",
                "Инвойсы и НДС",
                "Квоты команды",
              ],
            },
          ]
        : [
            {
              badge: "14 articles",
              title: "Getting Started",
              description: "Workspace setup, API keys, and launch checklists.",
              bullets: [
                "5-minute quickstart",
                "Environment variables",
                "Verifying your first build",
              ],
            },
            {
              badge: "18 articles",
              title: "APIs & Webhooks",
              description:
                "Endpoints, typed SDKs, retries, and signature checks.",
              bullets: [
                "Bearer token auth",
                "HMAC webhook verification",
                "Pagination & rate limits",
              ],
            },
            {
              badge: "11 articles",
              title: "Security & Governance",
              description: "RBAC permissions, SAML SSO, and compliance logs.",
              bullets: [
                "Configuring SAML 2.0",
                "Team roles & scopes",
                "Audit trail exports",
              ],
            },
            {
              badge: "9 articles",
              title: "Billing & Workspaces",
              description: "Seats, usage quotas, invoices, and plan upgrades.",
              bullets: [
                "Upgrading seats cleanly",
                "Automated PDF invoices",
                "Usage alerts setup",
              ],
            },
          ],
    };
  }

  if (sectionType === "author-dispatch") {
    return {
      summary: "Editorial board & technical writers",
      eyebrow: isRu ? "Редколлегия" : "Editorial Board",
      title: isRu
        ? "Авторы и технические редакторы"
        : "Meet the Writers & Maintainers",
      subtitle: isRu
        ? "Практикующие инженеры, дизайнеры и инструкторы, создающие материалы портала."
        : "Practitioners behind our engineering dispatches, docs, and courses.",
      primaryButtonLabel: isRu ? "Все авторы" : "All Contributors",
      primaryButtonHref: "#featured-story",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Елена Соколова",
              author: "Елена Соколова",
              role: "Главный редактор",
              tag: "Архитектура и Доки",
              badge: "46 статей",
              description:
                "Курирует структуру базы знаний, стандарты технического письма и серию об архитектуре.",
              ctaLabel: "Все статьи автора →",
            },
            {
              title: "Маркус Кляйн",
              author: "Маркус Кляйн",
              role: "Staff Engineer",
              tag: "APIs & Performance",
              badge: "31 статья",
              description:
                "Пишет разборы производительности, кэширования на edge и протоколов реального времени.",
            },
            {
              title: "Анна Морозова",
              author: "Анна Морозова",
              role: "Дизайн-лид",
              tag: "Design Systems",
              badge: "28 статей",
              description:
                "Делится исследованиями по типографике для чтения, доступности и системам токенов.",
            },
          ]
        : [
            {
              title: "Elena Vance",
              author: "Elena Vance",
              role: "Editor-in-Chief",
              tag: "Architecture & Docs",
              badge: "46 articles",
              description:
                "Leads editorial direction, documentation standards, and systems architecture essays.",
              ctaLabel: "Browse Author Archive →",
            },
            {
              title: "Marcus Klein",
              author: "Marcus Klein",
              role: "Staff Systems Engineer",
              tag: "APIs & Latency",
              badge: "31 articles",
              description:
                "Writes deep technical postmortems on distributed caching, webhooks, and SDK design.",
            },
            {
              title: "Sofia Lindqvist",
              author: "Sofia Lindqvist",
              role: "Design Systems Lead",
              tag: "Typography & UX",
              badge: "28 articles",
              description:
                "Covers longform reading ergonomics, WCAG accessibility, and design token governance.",
            },
          ],
    };
  }

  // newsletter-archive
  return {
    summary: "Editorial newsletter dispatch & past issues archive",
    eyebrow: isRu ? "Еженедельный дайджест" : "Editorial Dispatch",
    title: isRu
      ? "Получайте новые разборы и заметки о релизах раз в неделю"
      : "Weekly Dispatches on Craft, Docs & Engineering",
    subtitle: isRu
      ? "Никакого спама — только одна концентрированная подборка новых статей, шаблонов и обновлений."
      : "Zero fluff—one curated issue every Thursday covering architecture guides and release highlights.",
    subscriberCount: isRu
      ? "18 400+ читателей уже подписаны"
      : "18,400+ engineers & editors subscribed",
    formEmailLabel: isRu ? "Ваш email для рассылки" : "reader@company.com",
    formSubmitLabel: isRu ? "Подписаться" : "Subscribe Free",
    primaryButtonLabel: isRu ? "Подписаться" : "Subscribe Free",
    primaryButtonHref: "#newsletter",
    secondaryButtonLabel: "",
    secondaryButtonHref: "",
    items: isRu
      ? [
          {
            badge: "Выпуск #48",
            date: "20 дек 2026",
            readTime: "5 мин",
            title:
              "Как сократить время онбординга разработчиков с 3 дней до 20 минут",
            description:
              "Чек-лист интерактивного быстрого старта и типовые ошибки первых экранов доков.",
          },
          {
            badge: "Выпуск #47",
            date: "13 дек 2026",
            readTime: "6 мин",
            title: "Анатомия идеального API-справочника",
            description:
              "Почему копируемые примеры с реальными ошибками важнее сухих схем OpenAPI.",
          },
          {
            badge: "Выпуск #46",
            date: "06 дек 2026",
            readTime: "4 мин",
            title: "Редизайн чейнджлога: как мы подняли вовлечённость на 52%",
            description:
              "Группировка по тегам Feature / Fix / Breaking и привязка к видео-демо.",
          },
          {
            badge: "Выпуск #45",
            date: "29 ноя 2026",
            readTime: "5 мин",
            title: "Почему оглавление на полях удваивает дочитывание",
            description:
              "Разбор тепловых карт чтения технических спецификаций и эссе.",
          },
        ]
      : [
          {
            badge: "Issue #48",
            date: "Dec 20, 2026",
            readTime: "5 min read",
            title:
              "Cutting Developer Time-to-First-Call from 3 Days to 20 Minutes",
            description:
              "Interactive quickstarts, realistic defaults, and why copyable CLI snippets matter.",
          },
          {
            badge: "Issue #47",
            date: "Dec 13, 2026",
            readTime: "6 min read",
            title: "Anatomy of a High-Trust API Reference Page",
            description:
              "Pairing parameter specs with multi-language code tabs and live 200 OK payloads.",
          },
          {
            badge: "Issue #46",
            date: "Dec 06, 2026",
            readTime: "4 min read",
            title:
              "How Structured Release Notes Lifted Feature Adoption by 52%",
            description:
              "Tagging SemVer entries by impact and linking directly to migration guides.",
          },
          {
            badge: "Issue #45",
            date: "Nov 29, 2026",
            readTime: "5 min read",
            title: "Why Sticky Margin Outlines Double Technical Read-Through",
            description:
              "Scroll depth heatmaps from 40+ developer documentation portals.",
          },
        ],
  };
}