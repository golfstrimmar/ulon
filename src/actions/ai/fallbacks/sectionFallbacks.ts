import { extractEnglishTopic } from "../themeTokens";
import type {
  SectionAiPlan,
  SectionDisplayMode,
  TemplateSectionType,
} from "../builders/sections/sectionTemplateBuilder";
import type { SiteLanguage } from "../../generatePageArchitectureAction";

export function buildFallbackSectionPlan(
  prompt: string,
  sectionType: TemplateSectionType,
  language: SiteLanguage,
  displayMode: SectionDisplayMode = "default",
): SectionAiPlan {
  const isRu = language === "ru";
  const shortTopic = isRu
    ? "Ключевые возможности платформы"
    : extractEnglishTopic(prompt, 64, "Modern solutions for your business");

  if (sectionType === "logos") {
    return {
      summary: "Trusted partner logos section",
      eyebrow: isRu ? "Нам доверяют" : "Trusted By",
      title: isRu
        ? "Компании, которые уже перешли на платформу"
        : "Trusted by fast-growing teams worldwide",
      subtitle: isRu
        ? "От стартапов ранней стадии до распределённых корпораций."
        : "Powering workflows across product, finance, and operations teams.",
      primaryButtonLabel: "",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        { title: "LinearScale", tag: "SaaS", description: "" },
        { title: "Northwind", tag: "Fintech", description: "" },
        { title: "VertexLab", tag: "AI", description: "" },
        { title: "CloudForge", tag: "DevTools", description: "" },
        { title: "NovaHealth", tag: "MedTech", description: "" },
        { title: "AuraRetail", tag: "E-com", description: "" },
      ],
    };
  }

  if (sectionType === "calculator") {
    if (displayMode === "calculator-estimator") {
      return {
        summary: "Interactive project cost & timeline estimator",
        eyebrow: isRu ? "Калькулятор сметы" : "Project Estimator",
        title: isRu
          ? "Рассчитайте стоимость и сроки проекта"
          : "Estimate Your Project Cost & Timeline",
        subtitle: isRu
          ? "Выберите объём работ и нужные опции для мгновенного расчёта."
          : "Configure the scope and features you need to get an instant transparent quote.",
        primaryButtonLabel: isRu ? "Обсудить проект" : "Book Discovery Call",
        primaryButtonHref: "#contact",
        secondaryButtonLabel: "",
        secondaryButtonHref: "",
        calculatorResultLabel: isRu
          ? "Ориентировочная стоимость"
          : "Estimated Project Cost",
        calculatorCurrency: isRu ? "₽" : "$",
        calculatorBaseCost: 0,
        proofBullets: isRu
          ? [
              "Фиксированная смета без скрытых доплат",
              "Адаптация под десктоп и мобильные устройства",
              "30 дней бесплатной поддержки после запуска",
            ]
          : [
              "Fixed-price contract with zero hidden fees",
              "Responsive desktop, tablet & mobile layouts",
              "30 days of free post-launch support",
            ],
        items: isRu
          ? [
              {
                title: "Страницы / экраны",
                description: "Количество уникальных экранов",
                minVal: 1,
                maxVal: 25,
                stepVal: 1,
                defaultVal: 5,
                unit: "стр.",
                multiplier: 12000,
              },
              {
                title: "Интеграции и API",
                description: "CRM, платёжные системы, аналитика",
                minVal: 0,
                maxVal: 10,
                stepVal: 1,
                defaultVal: 2,
                unit: "шт.",
                multiplier: 18000,
              },
            ]
          : [
              {
                title: "Pages / Screens",
                description: "Unique custom-designed layouts",
                minVal: 1,
                maxVal: 25,
                stepVal: 1,
                defaultVal: 5,
                unit: "pages",
                multiplier: 150,
              },
              {
                title: "API & Service Integrations",
                description: "CRM, payment gateways, analytics",
                minVal: 0,
                maxVal: 10,
                stepVal: 1,
                defaultVal: 2,
                unit: "items",
                multiplier: 250,
              },
            ],
      };
    }

    if (displayMode === "calculator-ads") {
      return {
        summary: "Interactive ad spend & ROAS forecaster",
        eyebrow: isRu ? "Калькулятор ROAS" : "ROAS Forecaster",
        title: isRu
          ? "Рассчитайте окупаемость рекламы"
          : "Calculate Your Ad Campaign Return",
        subtitle: isRu
          ? "Смоделируйте количество лидов, сделок и выручку при вашем рекламном бюджете."
          : "Model your monthly leads, closed deals, and projected ROAS based on your ad spend.",
        primaryButtonLabel: isRu ? "Запустить кампанию" : "Launch My Campaign",
        primaryButtonHref: "#contact",
        secondaryButtonLabel: "",
        secondaryButtonHref: "",
        calculatorResultLabel: isRu
          ? "Прогноз выручки в месяц"
          : "Projected Monthly Revenue",
        calculatorCurrency: isRu ? "₽" : "$",
        calculatorBaseCost: 0,
        items: isRu
          ? [
              { title: "Рекламный бюджет в месяц", description: "" },
              { title: "Стоимость лида (CPL)", description: "" },
              { title: "Конверсия в сделку (%)", description: "" },
              { title: "Средний чек", description: "" },
            ]
          : [
              { title: "Monthly Ad Budget", description: "" },
              { title: "Cost Per Lead (CPL)", description: "" },
              { title: "Lead-to-Deal Rate (%)", description: "" },
              { title: "Average Deal Size", description: "" },
            ],
      };
    }

    return {
      summary: "Interactive annual net revenue & drop-off calculator",
      eyebrow: isRu ? "Калькулятор выручки" : "Revenue Calculator",
      title: isRu
        ? "Спрогнозируйте чистую выручку за год"
        : "Forecast Your Net Funnel Revenue",
      subtitle: isRu
        ? "Настройте объём, среднюю ставку и процент оттока, чтобы увидеть влияние потерь на годовую выручку."
        : "Adjust volume, average rate, and drop-off percentage to see how retention impacts annual revenue.",
      primaryButtonLabel: isRu
        ? "Зафиксировать расчёт"
        : "Lock In This Estimate",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      calculatorResultLabel: isRu
        ? "Прогноз чистой выручки (12 мес.)"
        : "Forecasted Annual Net Revenue",
      calculatorCurrency: isRu ? "₽" : "$",
      calculatorBaseCost: 0,
      proofBullets: isRu
        ? [
            "Учёт ежемесячного объёма, ставки и процента оттока",
            "Мгновенный пересчёт годовой чистой выручки",
            "14 дней полного тестового доступа",
          ]
        : [
            "Models monthly volume, unit rate & churn drop-off",
            "Instant 12-month net revenue recalculation",
            "14-day full sandbox trial",
          ],
      items: isRu
        ? [
            {
              title: "Количество пользователей в месяц",
              description: "Ежемесячный поток активных клиентов или заявок",
              minVal: 100,
              maxVal: 10000,
              stepVal: 100,
              defaultVal: 1000,
              unit: "клиентов",
            },
            {
              title: "Средняя ставка / чек",
              description: "Доход с одного активного клиента в месяц",
              minVal: 500,
              maxVal: 50000,
              stepVal: 500,
              defaultVal: 5000,
              unit: "₽",
            },
            {
              title: "Процент оттока / потерь",
              description: "Доля клиентов, отваливающихся до оплаты",
              minVal: 0,
              maxVal: 90,
              stepVal: 1,
              defaultVal: 25,
              unit: "%",
            },
          ]
        : [
            {
              title: "Monthly Active Users",
              description: "Total unique users entering your funnel each month",
              minVal: 100,
              maxVal: 10000,
              stepVal: 100,
              defaultVal: 1000,
              unit: "users",
            },
            {
              title: "Average Order Value / Rate",
              description: "Average revenue per converted user or order",
              minVal: 10,
              maxVal: 1000,
              stepVal: 10,
              defaultVal: 120,
              unit: "$",
            },
            {
              title: "Funnel Drop-off Rate",
              description: "Percentage of users lost before conversion",
              minVal: 0,
              maxVal: 90,
              stepVal: 1,
              defaultVal: 25,
              unit: "%",
            },
          ],
    };
  }

  if (sectionType === "integrations") {
    return {
      summary: "Integrations ecosystem section",
      eyebrow: isRu ? "Экосистема" : "Integrations",
      title: isRu
        ? "Подключается к вашему стеку за пару минут"
        : "Connects seamlessly with your stack",
      subtitle: isRu
        ? "Готовые коннекторы, двусторонняя синхронизация и открытые Webhooks."
        : "Two-way sync, native connectors, and reliable webhooks out of the box.",
      primaryButtonLabel: isRu ? "Все интеграции" : "Explore API",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "Slack",
          status: "Native",
          description: isRu
            ? "Мгновенные уведомления о ключевых метриках и заявках."
            : "Instant channel alerts on key metrics and conversions.",
        },
        {
          title: "Stripe",
          status: "Native",
          description: isRu
            ? "Синхронизация платежей, подписок и возвратов."
            : "Automatic MRR, churn, and subscription event tracking.",
        },
        {
          title: "HubSpot CRM",
          status: "Sync",
          description: isRu
            ? "Передача лидов и истории касаний без ручного экспорта."
            : "Two-way contact enrichment and deal pipeline updates.",
        },
        {
          title: "Notion",
          status: "Native",
          description: isRu
            ? "Встраивайте живые отчёты прямо в базу знаний команды."
            : "Embed live KPI dashboards directly into team docs.",
        },
        {
          title: "PostgreSQL",
          status: "Warehouse",
          description: isRu
            ? "Прямое чтение витрин данных без дублирования."
            : "Direct read-only sync with zero ETL boilerplate.",
        },
        {
          title: "Webhooks API",
          status: "API",
          description: isRu
            ? "Гибкая интеграция с внутренними сервисами за 10 строк."
            : "Typed REST & signed webhook payloads for custom flows.",
        },
      ],
    };
  }

  if (sectionType === "lead-magnet") {
    return {
      summary: "Lead magnet download section",
      eyebrow: isRu ? "Бесплатный материал" : "Free Playbook",
      title: isRu
        ? "Получите пошаговый чек-лист запуска и роста конверсии"
        : "Download our 2026 Conversion Architecture Playbook",
      subtitle: isRu
        ? "28 страниц практических схем, аудитов и готовых шаблонов."
        : "28 pages of real teardowns, funnel benchmarks, and checklists.",
      primaryButtonLabel: isRu ? "Скачать PDF бесплатно" : "Send Me the Guide",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      leadMagnetFileLabel: isRu
        ? "PDF Гайд · 28 страниц · 2026"
        : "PDF Playbook · 28 pages",
      formEmailLabel: isRu ? "Ваш рабочий email" : "Work email",
      formSubmitLabel: isRu ? "Получить PDF" : "Download Free PDF",
      proofBullets: isRu
        ? [
            "12 разборов реальных страниц с цифрами до/после",
            "Готовый чек-лист запуска без ошибок вёрстки",
            "Мгновенная отправка на почту без спама",
          ]
        : [
            "12 real landing page teardowns with metrics",
            "Launch checklist for zero layout bugs",
            "Instant delivery to your inbox, zero spam",
          ],
      items: [
        {
          title: isRu
            ? "Чек-лист: от первого экрана до оплаты"
            : "The Modern Landing Page Blueprint",
          description: isRu
            ? "Оставьте email — сразу отправим PDF и шаблон структуры."
            : "Enter your work email and we will send the PDF immediately.",
        },
      ],
    };
  }

  if (sectionType === "roadmap") {
    return {
      summary: "Roadmap & timeline section",
      eyebrow: isRu ? "Дорожная карта" : "Roadmap",
      title: isRu
        ? "Прозрачный план развития и ближайшие релизы"
        : "Where we are headed next",
      subtitle: isRu
        ? "Ключевые этапы запуска и приоритеты команды по кварталам."
        : "Clear quarterly milestones shipped in collaboration with customers.",
      primaryButtonLabel: isRu ? "Предложить функцию" : "Request Feature",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              date: "Q1 2026",
              status: "Готово",
              title: "Архитектор страниц и дизайн-токены",
              description:
                "Единая система тем --site-* и сквозная навигация между секциями.",
            },
            {
              date: "Q2 2026",
              status: "В работе",
              title: "Интерактивные калькуляторы и аналитика",
              description:
                "Модули расчёта ROI, A/B-варианты и интеграции с CRM.",
            },
            {
              date: "Q3 2026",
              status: "Планируется",
              title: "Мультистраничные порталы и личный кабинет",
              description:
                "Готовые шаблоны блогов, каталогов и клиентских дашбордов.",
            },
          ]
        : [
            {
              date: "Q1 2026",
              status: "Shipped",
              title: "Page Architect & Unified Tokens",
              description:
                "Cohesive --site-* theme mapping and automatic section rhythm.",
            },
            {
              date: "Q2 2026",
              status: "In Progress",
              title: "Interactive Estimators & CRM Sync",
              description:
                "Real-time ROI calculators and one-click CRM webhook pipelines.",
            },
            {
              date: "Q3 2026",
              status: "Planned",
              title: "Multi-page Portals & Client Hubs",
              description:
                "Editorial blogs, filtered catalogs, and authenticated workspaces.",
            },
          ],
    };
  }

  if (sectionType === "blog") {
    return {
      summary: "Blog & resources section",
      eyebrow: isRu ? "Блог и разборы" : "Resources",
      title: isRu
        ? "Практические статьи и гайды команды"
        : "Latest guides from our team",
      subtitle: isRu
        ? "Делимся опытом по дизайну, росту конверсии и архитектуре продуктов."
        : "Practical playbooks on product design, conversion, and speed.",
      primaryButtonLabel: isRu ? "Все статьи" : "View All Posts",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              category: "Конверсия",
              date: "14 мар 2026",
              readTime: "6 мин",
              title: "Как ритм фонов и контраст секций увеличивают дочитывание",
              description:
                "Разбираем типовые ошибки визуального монотонa и способы удержать внимание.",
              ctaLabel: "Читать статью →",
              ctaHref: "#contact",
            },
            {
              category: "Дизайн-системы",
              date: "08 мар 2026",
              readTime: "5 мин",
              title:
                "Почему единые CSS-токены экономят до 60% времени на правках",
              description:
                "Практический гайд по настройке палитры, радиусов и типографики.",
              ctaLabel: "Читать статью →",
              ctaHref: "#contact",
            },
            {
              category: "Кейс",
              date: "02 мар 2026",
              readTime: "4 мин",
              title: "Интерактивный калькулятор вместо длинной формы заявки",
              description:
                "Как замена статичной таблицы цен на ползунки подняла лиды на 34%.",
              ctaLabel: "Читать статью →",
              ctaHref: "#contact",
            },
          ]
        : [
            {
              category: "Conversion",
              date: "Mar 14, 2026",
              readTime: "6 min read",
              title: "How alternating surface rhythm lifts page scroll depth",
              description:
                "Breaking visual monotony with structured contrast and clear hierarchy.",
              ctaLabel: "Read Article →",
              ctaHref: "#contact",
            },
            {
              category: "Design Systems",
              date: "Mar 08, 2026",
              readTime: "5 min read",
              title: "Why unified CSS tokens cut theme iteration time by 60%",
              description:
                "A clean architecture for colors, radii, and fluid typography.",
              ctaLabel: "Read Article →",
              ctaHref: "#contact",
            },
            {
              category: "Case Study",
              date: "Mar 02, 2026",
              readTime: "4 min read",
              title: "Interactive calculators vs static lead forms: real data",
              description:
                "How self-serve ROI sliders lifted qualified demos by 34%.",
              ctaLabel: "Read Article →",
              ctaHref: "#contact",
            },
          ],
    };
  }

  if (sectionType === "story") {
    return {
      summary: "Founder story & manifesto section",
      eyebrow: isRu ? "О нашем подходе" : "Our Story",
      title: isRu
        ? "Почему мы создали этот инструмент"
        : "Built to remove friction from launch day",
      subtitle: isRu
        ? "Короткое обращение основателя о философии продукта."
        : "A quick note from our founding team on craft and speed.",
      primaryButtonLabel: isRu ? "Читать полностью ↓" : "Read full story ↓",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      quoteAuthor: isRu ? "Алексей Мерсер" : "Alex Mercer",
      quoteRole: isRu ? "Основатель и архитектор" : "Founder & Lead Architect",
      expandedText: isRu
        ? "Вместо недель однотипной настройки сеток и борьбы с разрозненными стилями мы объединили строгую архитектуру компонентов и гибкую систему токенов. Результат — чистый код, который можно развивать годами."
        : "Instead of spending weeks wiring boilerplate layouts and fighting inconsistent styles, we combined modular architecture with unified design tokens so teams can ship clean, maintainable code in hours.",
      items: [
        {
          title: isRu ? "Подход без компромиссов" : "Craft without the wait",
          description: isRu
            ? "Мы верим, что качественный цифровой продукт должен выглядеть цельно с первого экрана до футера — без визуального мусора и шаблонных обещаний."
            : "We believe great digital products should feel cohesive from the very first headline down to the footer—with sharp copy, real proof, and zero bloat.",
        },
      ],
    };
  }

  if (sectionType === "countdown") {
    return {
      summary: "Launch / event countdown section",
      eyebrow: isRu ? "Ближайший запуск" : "Upcoming Release",
      title: isRu
        ? "Открыта ранняя запись на обновление и новый поток"
        : "Early-access cohort window is open",
      subtitle: isRu
        ? "Зафиксируйте условия запуска до закрытия текущего окна."
        : "Reserve your workspace spot before the current cohort window closes.",
      primaryButtonLabel: isRu ? "Забронировать место" : "Reserve Access",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      deadlineDays: 5,
      countdownLabel: isRu
        ? "До закрытия окна регистрации:"
        : "Registration closes in:",
      items: [
        {
          title: isRu
            ? "Ранний доступ с приоритетным онбордингом"
            : "Priority onboarding & locked launch rate",
          description: "",
        },
      ],
    };
  }

  if (sectionType === "stats") {
    return {
      summary: "Counters & stats section",
      eyebrow: isRu ? "В цифрах" : "By the numbers",
      title: isRu
        ? "Измеримый результат на каждом этапе"
        : "Proven impact at scale",
      subtitle: isRu
        ? "Реальные показатели эффективности команд, перешедших на нашу систему."
        : "Measurable results trusted by modern teams.",
      primaryButtonLabel: isRu ? "Начать" : "Get Started",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Активных команд",
              metricValue: "45K+",
              metricLabel: "Активных команд",
              tag: "Рост",
              description: "Компаний автоматизируют ежедневные процессы.",
            },
            {
              title: "Стабильность SLA",
              metricValue: "99.9%",
              metricLabel: "Аптайм SLA",
              tag: "Надёжность",
              description: "Гарантированная отказоустойчивость 24/7.",
            },
            {
              title: "Быстрее запуск",
              metricValue: "3.2x",
              metricLabel: "Быстрее релиз",
              tag: "Скорость",
              description: "Сокращение времени от идеи до результата.",
            },
            {
              title: "Оценка клиентов",
              metricValue: "98%",
              metricLabel: "Индекс CSAT",
              tag: "Качество",
              description: "Средняя удовлетворённость по опросам клиентов.",
            },
          ]
        : [
            {
              title: "Active Teams",
              metricValue: "45K+",
              metricLabel: "Active Teams",
              tag: "Scale",
              description: "Companies running daily workflows on our platform.",
            },
            {
              title: "Uptime SLA",
              metricValue: "99.9%",
              metricLabel: "Uptime SLA",
              tag: "SLA",
              description: "Enterprise reliability backed by 24/7 monitoring.",
            },
            {
              title: "Faster Delivery",
              metricValue: "3.2x",
              metricLabel: "Faster Launch",
              tag: "Speed",
              description: "Average reduction in time from idea to production.",
            },
            {
              title: "Client Satisfaction",
              metricValue: "98%",
              metricLabel: "CSAT Score",
              tag: "Trust",
              description:
                "Verified customer satisfaction across support requests.",
            },
          ],
    };
  }

  if (sectionType === "ratings") {
    return {
      summary: "Ratings & trust badges section",
      eyebrow: isRu ? "Независимые рейтинги" : "Verified Trust",
      title: isRu
        ? "Высокие оценки от лидеров рынка"
        : "Top-rated by industry leaders",
      subtitle: isRu
        ? "Подтверждённые отзывы клиентов на ведущих независимых площадках."
        : "Independent reviews across major software platforms.",
      primaryButtonLabel: isRu ? "Читать отзывы" : "Read Reviews",
      primaryButtonHref: "#reviews",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "G2 Crowd",
          badge: "G2 Crowd Leader",
          tag: "Top Rated",
          metricValue: "4.9 / 5",
          description: isRu
            ? "На основе 1 420+ подтверждённых корпоративных отзывов."
            : "Based on 1,420+ verified enterprise customer reviews.",
        },
        {
          title: "Trustpilot",
          badge: "Trustpilot",
          tag: "Excellent",
          metricValue: "4.8 / 5",
          description: isRu
            ? "Независимая оценка клиентов по всему миру."
            : "Rated Excellent across 980 independent client ratings.",
        },
        {
          title: "Capterra",
          badge: "Capterra Pick",
          tag: "Best Support",
          metricValue: "4.9 / 5",
          description: isRu
            ? "Лидер в номинации «Удобство внедрения и поддержка»."
            : "Best Ease of Use & Customer Support award winner.",
        },
      ],
    };
  }

  if (sectionType === "services") {
    return {
      summary: "Services grid section",
      eyebrow: isRu ? "Услуги и пакеты" : "Services",
      title: isRu
        ? "Комплексные решения под ваши задачи"
        : "Tailored services for every stage",
      subtitle: isRu
        ? "Прозрачный объём работ, фиксированные сроки и выделенная команда."
        : "Clear scope, fixed pricing, and dedicated specialists.",
      primaryButtonLabel: isRu ? "Выбрать услугу" : "Book Service",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          badge: "01",
          tag: isRu ? "Старт" : "Audit",
          price: isRu ? "от 45 000 ₽" : "From $490",
          title: isRu ? "Аудит и стратегия" : "Strategy & Discovery",
          description: isRu
            ? "Глубокий разбор воронки, поиск точек роста и план внедрения."
            : "Comprehensive audit, roadmap, and technical architecture.",
          bullets: isRu
            ? ["Воркшоп с командой", "Дорожная карта", "Оценка бюджета"]
            : ["Stakeholder workshop", "Scope blueprint", "Priority timeline"],
          ctaLabel: isRu ? "Заказать" : "Book Discovery",
          ctaHref: "#contact",
        },
        {
          badge: "02",
          tag: isRu ? "Дизайн" : "Design",
          price: isRu ? "от 95 000 ₽" : "From $1,200",
          title: isRu ? "Дизайн-система UI/UX" : "UI/UX Design System",
          description: isRu
            ? "Проектирование интерфейсов, прототипы и адаптивная система токенов."
            : "Figma components, tokens, and responsive screen flows.",
          bullets: isRu
            ? [
                "Токены дизайна",
                "Интерактивный макет",
                "Адаптив под все экраны",
              ]
            : ["Design tokens", "Interactive prototype", "Mobile & desktop"],
          ctaLabel: isRu ? "Обсудить" : "Request Design",
          ctaHref: "#contact",
        },
        {
          badge: "03",
          tag: isRu ? "Разработка" : "Build",
          price: isRu ? "от 150 000 ₽" : "From $1,900",
          title: isRu ? "Разработка под ключ" : "Full-Stack Build",
          description: isRu
            ? "Быстрая вёрстка, интеграции с CRM/API и техническое SEO."
            : "Clean production build with fast performance and SEO.",
          bullets: isRu
            ? ["Чистый код", "Интеграция CRM и оплат", "QA-тестирование"]
            : ["Clean semantic code", "CMS & API integration", "QA testing"],
          ctaLabel: isRu ? "Запустить" : "Start Build",
          ctaHref: "#contact",
        },
        {
          badge: "04",
          tag: isRu ? "Рост" : "CRO",
          price: isRu ? "от 55 000 ₽" : "From $650",
          title: isRu ? "Рост конверсии (CRO)" : "Conversion Optimization",
          description: isRu
            ? "A/B-тесты, доработка офферов и аналитика поведения пользователей."
            : "A/B experiments and funnel improvements that lift leads.",
          bullets: isRu
            ? ["Карта кликов", "Сильные офферы", "Ускорение загрузки"]
            : ["Heatmap audit", "Copy refinement", "Speed tuning"],
          ctaLabel: isRu ? "Ускорить рост" : "Boost Conversion",
          ctaHref: "#contact",
        },
        {
          badge: "05",
          tag: isRu ? "Бренд" : "Brand",
          price: isRu ? "от 65 000 ₽" : "From $790",
          title: isRu ? "Айдентика бренда" : "Brand Identity Refresh",
          description: isRu
            ? "Визуальный стиль, типографика и гайдлайны для всех каналов."
            : "Logo, typography hierarchy, and cohesive visual guidelines.",
          bullets: isRu
            ? ["Брендбук", "Палитра", "Гайд для соцсетей"]
            : ["Brand book", "Color system", "Social assets"],
          ctaLabel: isRu ? "Обновить" : "Refresh Brand",
          ctaHref: "#contact",
        },
        {
          badge: "06",
          tag: isRu ? "Поддержка" : "Care",
          price: isRu ? "от 35 000 ₽/мес" : "From $390/mo",
          title: isRu ? "Поддержка и развитие" : "Ongoing Support",
          description: isRu
            ? "Мониторинг 24/7, регулярные обновления и выделенный менеджер."
            : "Proactive monitoring, updates, and priority SLA support.",
          bullets: isRu
            ? ["Контроль аптайма", "Ежемесячные релизы", "SLA поддержка"]
            : ["24/7 uptime checks", "Monthly updates", "Dedicated manager"],
          ctaLabel: isRu ? "Подключить" : "Get Support",
          ctaHref: "#contact",
        },
      ],
    };
  }

  if (sectionType === "steps") {
    return {
      summary: "Process steps section",
      eyebrow: isRu ? "Как это работает" : "How It Works",
      title: isRu
        ? "От заявки до результата за 4 шага"
        : "From kickoff to launch in 4 steps",
      subtitle: isRu
        ? "Понятный процесс без долгой раскачки и лишних согласований."
        : "A transparent, predictable workflow with zero guesswork.",
      primaryButtonLabel: isRu ? "Начать шаг 1" : "Start Step 1",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              badge: "01",
              tag: "15 мин",
              title: "Постановка задачи",
              description:
                "Фиксируем цели, ключевые метрики и приоритеты запуска.",
            },
            {
              badge: "02",
              tag: "1–2 дня",
              title: "Архитектура и структура",
              description: "Собираем прототип, офферы и визуальную иерархию.",
            },
            {
              badge: "03",
              tag: "3–5 дней",
              title: "Сборка и настройка",
              description: "Реализуем дизайн, формы, анимации и интеграции.",
            },
            {
              badge: "04",
              tag: "Релиз",
              title: "Запуск и масштаб",
              description:
                "Публикуем проект, подключаем аналитику и усиливаем конверсию.",
            },
          ]
        : [
            {
              badge: "01",
              tag: "15 min",
              title: "Share Your Goals",
              description:
                "Tell us about your audience, objectives, and key timelines.",
            },
            {
              badge: "02",
              tag: "Day 1–2",
              title: "Structure & Prototype",
              description:
                "We map out the optimal architecture and visual hierarchy.",
            },
            {
              badge: "03",
              tag: "Day 3–5",
              title: "Build & Refine",
              description:
                "Interactive components, clean styling, and rapid feedback loops.",
            },
            {
              badge: "04",
              tag: "Launch",
              title: "Launch & Scale",
              description:
                "Go live with analytics tracking and ongoing optimization.",
            },
          ],
    };
  }

  if (sectionType === "tabs") {
    return {
      summary: "Interactive tabs showcase",
      eyebrow: isRu ? "Модули системы" : "Capabilities",
      title: isRu
        ? "Продуманные инструменты под каждый сценарий"
        : "Built for every workflow",
      subtitle: isRu
        ? "Переключайте вкладки, чтобы увидеть ключевые сценарии работы."
        : "Switch between modules to explore how each part works.",
      primaryButtonLabel: isRu ? "Попробовать" : "Explore Platform",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Визуальный конструктор",
              tag: "Core",
              highlightStat: "в 3× быстрее",
              description:
                "Собирайте цельные страницы из готовых блоков с живым предпросмотром и адаптацией под любые экраны.",
              bullets: [
                "Единая сетка и отступы",
                "Адаптив под мобильные",
                "Мгновенная публикация",
              ],
            },
            {
              title: "Токены и темы",
              tag: "Design System",
              highlightStat: "13 тем",
              description:
                "Переключайте палитру, типографику, скругления и тени всего сайта в один клик через системные токены.",
              bullets: [
                "CSS-переменные --site-*",
                "Контрастные секции",
                "Тёмные и светлые темы",
              ],
            },
            {
              title: "Чистый экспорт",
              tag: "Production",
              highlightStat: "99/100 Speed",
              description:
                "Выгружайте чистый HTML, SCSS, JS или готовый React-проект без лишнего мусора.",
              bullets: [
                "Очистка неиспользуемого CSS",
                "SVG-спрайт",
                "React + Tailwind",
              ],
            },
          ]
        : [
            {
              title: "Visual Builder",
              tag: "Core",
              highlightStat: "3x Faster",
              description:
                "Assemble complete layouts from modular sections with live theme mapping and instant responsive previews.",
              bullets: ["Responsive grid", "Live preview", "Zero boilerplate"],
            },
            {
              title: "Design Tokens",
              tag: "System",
              highlightStat: "13 Themes",
              description:
                "Switch entire color palettes, typography scales, radii, and shadows in one click using standardized CSS variables.",
              bullets: [
                "Unified --site-* tokens",
                "Automatic contrast",
                "Custom brand overrides",
              ],
            },
            {
              title: "Clean Export",
              tag: "Production",
              highlightStat: "99/100 Score",
              description:
                "Export clean semantic HTML, SCSS, and vanilla JS or modern React components ready for production.",
              bullets: [
                "Purged CSS",
                "SVG sprite bundle",
                "Vite + React export",
              ],
            },
          ],
    };
  }

  if (sectionType === "cases") {
    return {
      summary: "Portfolio & case studies section",
      eyebrow: isRu ? "Кейсы клиентов" : "Case Studies",
      title: isRu
        ? "Проекты и измеримые результаты"
        : "Selected work & client results",
      subtitle: isRu
        ? "Фильтруйте кейсы по направлениям."
        : "Filter projects by category to explore outcomes.",
      primaryButtonLabel: isRu ? "Обсудить проект" : "View All Cases",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "PulseGrid Analytics",
          category: "SaaS",
          metricValue: "+142% Leads",
          description: isRu
            ? "Редизайн продуктового сайта и рост конверсии."
            : "Complete product website redesign and interactive pricing flow.",
        },
        {
          title: "VitaSmile Clinic",
          category: "Web",
          metricValue: "3.1x Bookings",
          description: isRu
            ? "Лендинг клиники с онлайн-записью."
            : "High-converting clinic landing page with instant consultation form.",
        },
        {
          title: "NorthCraft Identity",
          category: "Branding",
          metricValue: "28d Launch",
          description: isRu
            ? "Визуальная система и модульная архитектура."
            : "Visual system, typography scale, and modular landing blocks.",
        },
        {
          title: "LedgerFlow Fintech",
          category: "SaaS",
          metricValue: "+64% Signups",
          description: isRu
            ? "Корпоративное казначейство и демо-воронка."
            : "Enterprise treasury showcase with automated demo booking.",
        },
        {
          title: "ApexLab Studio",
          category: "Web",
          metricValue: "4.9★ Rating",
          description: isRu
            ? "Витрина клубных программ и расписание."
            : "Responsive membership storefront and schedule overview.",
        },
        {
          title: "Aura Packaging",
          category: "Branding",
          metricValue: "+88% Conv.",
          description: isRu
            ? "Сторителлинг бренда и слайдер отзывов."
            : "Editorial product storytelling and interactive review slider.",
        },
      ],
    };
  }

  if (sectionType === "video") {
    return {
      summary: "Video demo section",
      eyebrow: isRu ? "Обзор продукта" : "Product Walkthrough",
      title: isRu
        ? "Посмотрите платформу в действии за 90 секунд"
        : "See it in action in 90 seconds",
      subtitle: isRu
        ? "Короткий разбор ключевых сценариев работы без воды."
        : "Watch how teams design, customize, and launch faster.",
      primaryButtonLabel: isRu ? "Записаться на демо" : "Book Live Demo",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      proofBullets: isRu
        ? [
            "Без установки софта",
            "Живой разбор вашей задачи",
            "Готовый чек-лист после звонка",
          ]
        : [
            "No setup required",
            "Tailored to your stack",
            "Takeaway architecture plan",
          ],
      items: [],
    };
  }

  if (sectionType === "comparison") {
    return {
      summary: "Comparison section",
      eyebrow: isRu ? "Сравнение подходов" : "Why Choose Us",
      title: isRu
        ? "Современный процесс вместо долгой рутины"
        : "A smarter way to ship",
      subtitle: isRu
        ? "Наглядное сравнение по скорости, стоимости и качеству результата."
        : "Compare our modern workflow against legacy approaches.",
      primaryButtonLabel: isRu ? "Перейти на новый формат" : "Switch Today",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      comparisonLeftTitle: isRu ? "С нашей платформой" : "With Our Platform",
      comparisonRightTitle: isRu
        ? "Классический подход"
        : "Traditional Approach",
      items: isRu
        ? [
            {
              title: "Запуск за часы из готовых модулей",
              description: "Недели разработки однотипного кода с нуля",
            },
            {
              title: "Единые дизайн-токены для всех секций",
              description: "Разрозненные цвета и ломающаяся вёрстка",
            },
            {
              title: "Чистый адаптивный HTML, CSS и React",
              description: "Тяжёлые шаблоны с привязкой к конструктору",
            },
            {
              title: "Предсказуемый бюджет без скрытых доплат",
              description: "Размытые сметы и сдвиг сроков",
            },
          ]
        : [
            {
              title: "Launch in hours with modular blocks",
              description: "Weeks spent building boilerplate from scratch",
            },
            {
              title: "Unified theme tokens across every section",
              description: "Hardcoded colors and broken spacing overrides",
            },
            {
              title: "Clean responsive HTML, CSS & React export",
              description: "Heavy vendor lock-in and bloated bundles",
            },
            {
              title: "Transparent pricing with zero hidden fees",
              description: "Unpredictable agency retainers and delays",
            },
          ],
    };
  }

  if (sectionType === "team") {
    return {
      summary: "Team & experts section",
      eyebrow: isRu ? "Команда экспертов" : "Our Experts",
      title: isRu
        ? "Специалисты, которые отвечают за результат"
        : "Meet the specialists behind the craft",
      subtitle: isRu
        ? "Практики с многолетним опытом запуска цифровых продуктов."
        : "Senior practitioners dedicated to measurable results.",
      primaryButtonLabel: isRu ? "Связаться с командой" : "Work With Us",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Елена Соколова",
              author: "Елена Соколова",
              role: "Основатель и архитектор",
              tag: "12+ лет опыта",
              description:
                "Проектирует масштабируемые веб-продукты и дизайн-системы.",
            },
            {
              title: "Максим Волков",
              author: "Максим Волков",
              role: "Руководитель дизайна",
              tag: "Product UX",
              description:
                "Специализируется на конверсионных интерфейсах и бренд-системах.",
            },
            {
              title: "Анна Морозова",
              author: "Анна Морозова",
              role: "Технический директор",
              tag: "Engineering",
              description:
                "Отвечает за производительность, чистоту кода и безопасность.",
            },
          ]
        : [
            {
              title: "Elena Vance",
              author: "Elena Vance",
              role: "Founder & Lead Architect",
              tag: "12+ yrs",
              description:
                "12+ years building scalable web products and design systems.",
            },
            {
              title: "Marcus Chen",
              author: "Marcus Chen",
              role: "Head of Product Design",
              tag: "Product UX",
              description:
                "Specializes in conversion-focused UX and editorial interfaces.",
            },
            {
              title: "Sofia Lindqvist",
              author: "Sofia Lindqvist",
              role: "Engineering Director",
              tag: "Engineering",
              description:
                "Passionate about fast performance, accessibility, and clean code.",
            },
          ],
    };
  }

  if (sectionType === "pricing") {
    return {
      summary: "Pricing section",
      eyebrow: isRu ? "Тарифы" : "Pricing",
      title: isRu
        ? "Прозрачные тарифы под любой масштаб"
        : "Simple, transparent pricing",
      subtitle: isRu
        ? "Начните бесплатно и масштабируйтесь по мере роста команды."
        : "Pick a plan that fits your workflow.",
      primaryButtonLabel: isRu ? "Начать" : "Get Started",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: isRu ? "Для корпораций" : "Contact Sales",
      secondaryButtonHref: "#contact",
      items: isRu
        ? [
            {
              title: "Старт",
              tag: "Для тестов",
              price: "2 900 ₽/мес",
              description: "Базовый набор для запуска первого проекта",
              bullets: [
                "До 3 проектов",
                "Базовая аналитика",
                "Экспорт HTML/CSS",
                "Поддержка в чате",
              ],
              ctaLabel: "Выбрать Старт",
              ctaHref: "#contact",
            },
            {
              title: "Про",
              tag: "Популярный",
              price: "6 900 ₽/мес",
              description: "Всё необходимое для растущих команд",
              bullets: [
                "Безлимит проектов",
                "Расширенная аналитика",
                "Экспорт в React",
                "Приоритетная поддержка",
              ],
              ctaLabel: "Выбрать Про",
              ctaHref: "#contact",
              featured: true,
            },
            {
              title: "Энтерпрайз",
              tag: "Индивидуально",
              price: "14 900 ₽/мес",
              description: "Выделенная инфраструктура и SLA",
              bullets: [
                "Выделенный менеджер",
                "Гарантия SLA 99.9%",
                "Кастомные интеграции",
                "Аудит безопасности",
              ],
              ctaLabel: "Связаться",
              ctaHref: "#contact",
            },
          ]
        : [
            {
              title: "Starter",
              tag: "For Solo",
              price: "$29/mo",
              description: "Essential tools to launch your project",
              bullets: [
                "Up to 3 projects",
                "Core analytics",
                "HTML/CSS export",
                "Email support",
              ],
              ctaLabel: "Choose Starter",
              ctaHref: "#contact",
            },
            {
              title: "Pro",
              tag: "Most Popular",
              price: "$69/mo",
              description: "Everything growing teams need to scale",
              bullets: [
                "Unlimited projects",
                "Advanced analytics",
                "React + Tailwind export",
                "Team collaboration",
              ],
              ctaLabel: "Choose Pro",
              ctaHref: "#contact",
              featured: true,
            },
            {
              title: "Enterprise",
              tag: "Custom SLA",
              price: "$149/mo",
              description: "Custom limits and dedicated support",
              bullets: [
                "Dedicated manager",
                "99.9% SLA",
                "Custom integrations",
                "Security review",
              ],
              ctaLabel: "Contact Sales",
              ctaHref: "#contact",
            },
          ],
    };
  }

  if (sectionType === "faq") {
    return {
      summary: "FAQ accordion section",
      eyebrow: isRu ? "Частые вопросы" : "FAQ",
      title: isRu ? "Ответы на важные вопросы" : "Frequently Asked Questions",
      subtitle: isRu
        ? "Коротко и по делу о запуске, тарифах и безопасности."
        : "Clear answers to the most common questions.",
      primaryButtonLabel: isRu ? "Задать вопрос" : "Ask a Question",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              tag: "Запуск",
              title: "Как быстро можно начать работу?",
              description:
                "Сразу после регистрации — базовая настройка занимает меньше 15 минут.",
            },
            {
              tag: "Тарифы",
              title: "Можно ли сменить тариф позже?",
              description:
                "Да, вы можете перейти на другой план в любой момент без потери данных.",
            },
            {
              tag: "Поддержка",
              title: "Есть ли сопровождение при внедрении?",
              description:
                "Да, наша команда помогает с настройкой и отвечает на вопросы ежедневно.",
            },
            {
              tag: "Экспорт",
              title: "Что входит в итоговую выгрузку проекта?",
              description:
                "Чистая вёрстка HTML, скомпилированный CSS и скрипты без лишних зависимостей.",
            },
          ]
        : [
            {
              tag: "Onboarding",
              title: "How fast can we get started?",
              description:
                "Right away — initial setup takes less than 15 minutes.",
            },
            {
              tag: "Billing",
              title: "Can I switch plans later?",
              description:
                "Yes, you can upgrade or downgrade at any time with zero data loss.",
            },
            {
              tag: "Support",
              title: "Do you provide customer support?",
              description:
                "Yes, our team is available daily to help you with onboarding.",
            },
            {
              tag: "Export",
              title: "What does the production export include?",
              description:
                "Clean, dependency-free markup and styles ready to ship anywhere.",
            },
          ],
    };
  }

  if (sectionType === "testimonials") {
    return {
      summary: "Testimonials section",
      eyebrow: isRu ? "Отзывы клиентов" : "Testimonials",
      title: isRu
        ? "Что говорят команды после запуска"
        : "Loved by teams worldwide",
      subtitle: isRu
        ? "Реальные впечатления руководителей и продакт-менеджеров."
        : "Real feedback from customers building with our platform.",
      primaryButtonLabel: isRu ? "Стать клиентом" : "Read More",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Быстрый рост заявок",
              tag: "Проверено",
              description:
                "Обновили посадочную страницу за три дня и сразу получили прирост целевых обращений на 38%.",
              author: "Светлана Орлова",
              role: "CEO",
              company: "NovaTech",
            },
            {
              title: "Чистый результат",
              tag: "Проверено",
              description:
                "Продуманная структура, аккуратная типографика и никакой перегруженности в коде.",
              author: "Максим Громов",
              role: "Product Lead",
              company: "CraftLab",
            },
            {
              title: "В 2 раза быстрее",
              tag: "Проверено",
              description:
                "Согласование макетов и запуск новых гипотез ускорились вдвое с первой недели.",
              author: "Елена Ростова",
              role: "Основатель",
              company: "Bloom Studio",
            },
            {
              title: "Гибкие темы",
              tag: "Проверено",
              description:
                "Переключение цветов, шрифтов и контраста на всём сайте занимает пару секунд.",
              author: "Дмитрий Соколов",
              role: "Арт-директор",
              company: "NorthCraft",
            },
          ]
        : [
            {
              title: "Fast results",
              tag: "Verified",
              description:
                "We launched our redesigned landing page in three days and saw a 38% lift in qualified leads.",
              author: "Sarah Jenkins",
              role: "CEO",
              company: "NovaTech",
            },
            {
              title: "Clean code",
              tag: "Verified",
              description:
                "Clean structure, crisp typography, and zero CSS bloat right out of the box.",
              author: "Marcus Chen",
              role: "Product Lead",
              company: "CraftLab",
            },
            {
              title: "2x faster workflow",
              tag: "Verified",
              description:
                "Our design and dev workflow became twice as fast from day one.",
              author: "Elena Rostova",
              role: "Founder",
              company: "Bloom Studio",
            },
            {
              title: "Seamless theme control",
              tag: "Verified",
              description:
                "Switching colors and typography across the whole page takes seconds.",
              author: "David Miller",
              role: "Creative Director",
              company: "NorthCraft",
            },
          ],
    };
  }

  if (sectionType === "contact") {
    return {
      summary: "Contact form section",
      eyebrow: isRu ? "Связаться с нами" : "Contact",
      title: isRu ? "Обсудим ваш проект и подберём решение" : "Get in touch",
      subtitle: isRu
        ? "Оставьте заявку — ответим в течение 2 рабочих часов с конкретным планом."
        : "Send us a message and we will reply shortly.",
      primaryButtonLabel: isRu ? "Отправить заявку" : "Send message",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      proofBullets: isRu
        ? [
            "Ответ в течение 2 часов",
            "Бесплатный аудит задачи",
            "Без навязчивых звонков",
          ]
        : [
            "Reply within 2 hours",
            "Free tailored walkthrough",
            "No spam, ever",
          ],
      items: [],
      formNameLabel: isRu ? "Ваше имя" : "Your name",
      formEmailLabel: "Email",
      formPhoneLabel: isRu ? "Телефон или мессенджер" : "Phone number",
      formMessageLabel: isRu ? "Коротко о задаче" : "Your message",
      formConsentText: isRu
        ? "Соглашаюсь с политикой конфиденциальности"
        : "I agree to the Privacy Policy",
      formSubmitLabel: isRu ? "Отправить заявку" : "Send message",
      contactPhone: "+1 (800) 555-0199",
      contactEmail: "hello@example.com",
      contactAddress: isRu
        ? "Москва, ул. Тверская 12"
        : "120 Market St, Suite 400",
      contactHours: isRu ? "Пн–Пт: 09:00 – 18:00" : "Mon–Fri: 09:00 – 18:00",
    };
  }

  if (sectionType === "cta") {
    return {
      summary: "CTA banner section",
      eyebrow: isRu ? "Готовы к запуску?" : "Ready to launch?",
      title: isRu ? "Запустите обновлённый проект уже сегодня" : shortTopic,
      subtitle: isRu
        ? "Получите доступ ко всем модулям без ограничений и оцените скорость работы на практике."
        : "Start your free trial today and ship faster with zero setup friction.",
      primaryButtonLabel: isRu ? "Начать бесплатно" : "Start Free Trial",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: isRu ? "Запросить демо" : "Book a Demo",
      secondaryButtonHref: "#contact",
      proofBullets: isRu
        ? ["14 дней бесплатно", "Без привязки карты", "Отмена в 1 клик"]
        : ["14-day free trial", "No credit card required", "Cancel anytime"],
      items: [],
    };
  }

  return {
    summary: "Features grid section",
    eyebrow: isRu ? "Преимущества" : "Features",
    title: shortTopic,
    subtitle: isRu
      ? "Ключевые возможности, которые экономят время команды и повышают конверсию."
      : "Key features and highlights",
    primaryButtonLabel: isRu ? "Попробовать" : "Get Started",
    primaryButtonHref: "#contact",
    secondaryButtonLabel: "",
    secondaryButtonHref: "",
    items: isRu
      ? [
          {
            badge: "01",
            tag: "Скорость",
            highlightStat: "< 15 мин",
            title: "Быстрый старт",
            description: "Готовые модули с чистой структурой без лишнего кода.",
            svgPaths: ["M13 10V3L4 14h7v7l9-11h-7Z"],
          },
          {
            badge: "02",
            tag: "Дизайн",
            highlightStat: "13 тем",
            title: "Выверенный стиль",
            description:
              "Сбалансированная типографика, отступы и адаптивная сетка.",
            svgPaths: [
              "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
            ],
          },
          {
            badge: "03",
            tag: "Гибкость",
            highlightStat: "100% контроль",
            title: "Удобное редактирование",
            description: "Любой блок и стиль настраивается прямо на холсте.",
            svgPaths: [
              "M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75",
            ],
          },
          {
            badge: "04",
            tag: "Продакшен",
            highlightStat: "99/100",
            title: "Чистый экспорт",
            description: "Семантичный HTML, SCSS и JS, готовый к деплою.",
            svgPaths: [
              "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z",
            ],
          },
        ]
      : [
          {
            badge: "01",
            tag: "Speed",
            highlightStat: "< 15m",
            title: "Fast Launch",
            description:
              "Ready-to-use layout with clean structure and zero bloat.",
            svgPaths: ["M13 10V3L4 14h7v7l9-11h-7Z"],
          },
          {
            badge: "02",
            tag: "Design",
            highlightStat: "13 Themes",
            title: "Clean Design",
            description: "Balanced typography, spacing, and responsive grid.",
            svgPaths: [
              "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
            ],
          },
          {
            badge: "03",
            tag: "Control",
            highlightStat: "Visual",
            title: "Flexible Editing",
            description:
              "Every block can be customized directly on the canvas.",
            svgPaths: [
              "M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75",
            ],
          },
          {
            badge: "04",
            tag: "Export",
            highlightStat: "99/100",
            title: "Production Export",
            description: "Clean semantic HTML, SCSS & JS ready for deployment.",
            svgPaths: [
              "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z",
            ],
          },
        ],
  };
}
