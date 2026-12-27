import {
  extractEnglishBrandName,
  extractEnglishTopic,
} from "../ai/themeTokens";
import type { SiteLanguage } from "../generatePageArchitectureAction";
import type {
  CorporateAiPlan,
  CorporateContentBlockType,
} from "../ai/builders/corporate/corporateTypes";

export function buildFallbackCorporatePlan(
  prompt: string,
  sectionType: CorporateContentBlockType,
  language: SiteLanguage,
  brandName?: string,
): CorporateAiPlan {
  const isRu = language === "ru";
  const brand =
    brandName?.trim() ||
    extractEnglishBrandName(prompt, isRu ? "NorthCraft" : "NorthCraft Studio");
  const topic = isRu
    ? "Стратегия, дизайн и инженерная разработка цифровых продуктов"
    : extractEnglishTopic(
        prompt,
        72,
        "Strategy, Product Design & Digital Engineering",
      );

  if (sectionType === "corp-hero") {
    return {
      summary: "Corporate & Portfolio hero section",
      eyebrow: isRu ? "Международная студия" : "Digital Consultancy",
      foundedYear: "2016",
      headquarters: isRu ? "Берлин · Цюрих" : "Berlin · Zurich",
      title: isRu
        ? `${brand} — создаём флагманские цифровые продукты и бренд-платформы`
        : `${brand} crafts flagship digital products & brand systems`,
      subtitle: isRu
        ? "Объединяем продуктовую стратегию, дизайн-системы и надёжную разработку для технологических компаний и лидеров рынка."
        : "We partner with ambitious enterprises and Series A–C leaders to design, engineer, and scale high-impact digital platforms.",
      primaryButtonLabel: isRu ? "Обсудить проект" : "Start a Project",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: isRu ? "Смотреть кейсы" : "Selected Work",
      secondaryButtonHref: "#portfolio",
      highlights: isRu
        ? [
            { value: "10+", label: "Лет на рынке" },
            { value: "160+", label: "Запущенных проектов" },
            { value: "94%", label: "Повторных клиентов" },
          ]
        : [
            { value: "10+", label: "Years in Practice" },
            { value: "160+", label: "Shipped Platforms" },
            { value: "94%", label: "Client Retention" },
          ],
      items: [
        {
          title: isRu
            ? "Платформа корпоративного казначейства"
            : "Global Treasury Platform Redesign",
          client: "LedgerFlow",
          tag: isRu ? "Флагманский кейс" : "Featured Case",
          metricValue: isRu ? "+68% конверсия" : "+68% Activation",
          description: isRu
            ? "Полная пересборка пользовательского пути и единая дизайн-система для 40+ стран."
            : "End-to-end UX architecture and multi-brand design system across 40 markets.",
        },
      ],
    };
  }

  if (sectionType === "about-mission") {
    return {
      summary: "Company mission, heritage, and core values",
      eyebrow: isRu ? "О компании" : "About & Mission",
      foundedYear: "2016",
      headquarters: isRu
        ? "Берлин · Цюрих · Удалённо"
        : "Berlin · Zurich · Remote",
      title: isRu
        ? "Инженерная точность и дизайн как конкурентное преимущество"
        : "Built for enduring clarity, speed, and craft",
      subtitle: isRu
        ? "Небольшие старшие команды без лишней бюрократии и субподрядчиков."
        : "Senior multidisciplinary teams embedded directly with your product leadership.",
      narrative: isRu
        ? `${brand} помогает компаниям превращать сложные продукты в понятные и быстрые цифровые сервисы. За каждым проектом стоит выделенный партнёр, прозрачная архитектура и измеримый бизнес-результат.`
        : `${brand} exists to bridge strategic clarity with production-grade execution. Every engagement is led directly by senior partners with transparent milestones and measurable outcomes.`,
      primaryButtonLabel: isRu ? "Наша команда" : "Meet Leadership",
      primaryButtonHref: "#leadership",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              badge: "01",
              year: "2016",
              title: "Фокус на сути",
              description:
                "Убираем визуальный шум и оставляем решения, которые напрямую влияют на выручку и доверие.",
            },
            {
              badge: "02",
              year: "2019",
              title: "Старшие специалисты",
              description:
                "В каждом проекте работают ведущие архитекторы и арт-директора с опытом 8+ лет.",
            },
            {
              badge: "03",
              year: "2022",
              title: "Системный подход",
              description:
                "Передаём масштабируемые дизайн-токены, документацию и чистый код без зависимости от подрядчика.",
            },
            {
              badge: "04",
              year: "2026",
              title: "Предсказуемые сроки",
              description:
                "Двухнедельные спринты с живыми демо и фиксированным планом релизов.",
            },
          ]
        : [
            {
              badge: "01",
              year: "2016",
              title: "Clarity Over Noise",
              description:
                "We strip away complexity so users and buyers grasp your value within seconds.",
            },
            {
              badge: "02",
              year: "2019",
              title: "Principal-Led Execution",
              description:
                "Every engagement is staffed with senior designers and architects—zero handoffs to juniors.",
            },
            {
              badge: "03",
              year: "2022",
              title: "Built to Scale",
              description:
                "We deliver documented design systems and clean production code your internal team owns.",
            },
            {
              badge: "04",
              year: "2026",
              title: "Predictable Cadence",
              description:
                "Two-week release sprints with live prototypes and clear KPI accountability.",
            },
          ],
    };
  }

  if (sectionType === "portfolio-showcase") {
    return {
      summary: "Portfolio and case studies showcase",
      eyebrow: isRu ? "Избранные работы" : "Selected Work",
      title: isRu
        ? "Проекты, которыми мы гордимся"
        : "Case studies & measurable outcomes",
      subtitle: isRu
        ? "Цифровые продукты, корпоративные платформы и дизайн-системы для лидеров индустрии."
        : "Digital products, enterprise platforms, and brand systems delivered for category leaders.",
      primaryButtonLabel: isRu ? "Запросить презентацию" : "Request Full Deck",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Единая платформа казначейства",
              client: "LedgerFlow",
              category: "Fintech",
              year: "2025",
              metricValue: "+68% активация",
              description:
                "Редизайн B2B-кабинета, мультивалютные платежи и новая дизайн-система.",
              deliverables: ["UX-аудит", "Дизайн-система", "Frontend"],
            },
            {
              title: "Портал телемедицины и клиник",
              client: "NovaHealth",
              category: "HealthTech",
              year: "2025",
              metricValue: "2.9× записей",
              description:
                "Личный кабинет пациента, расписание врачей и мгновенное онлайн-бронирование.",
              deliverables: ["Product UX", "Web App", "Accessibility"],
            },
            {
              title: "Корпоративный веб-флагман",
              client: "Vertex Robotics",
              category: "Enterprise",
              year: "2024",
              metricValue: "99/100 Speed",
              description:
                "Многоязычный корпоративный сайт с интерактивным каталогом решений и 3D-демо.",
              deliverables: ["Бренд-веб", "Motion", "Next.js"],
            },
            {
              title: "Аналитический терминал данных",
              client: "PulseGrid",
              category: "Fintech",
              year: "2024",
              metricValue: "-42% время отчёта",
              description:
                "Проектирование сложных таблиц, фильтров и конструктора дашбордов реального времени.",
              deliverables: ["Data Viz", "Design Tokens", "React"],
            },
          ]
        : [
            {
              title: "Global Treasury & Spend Platform",
              client: "LedgerFlow",
              category: "Fintech",
              year: "2025",
              metricValue: "+68% Activation",
              description:
                "Redesigned multi-currency workflows and unified component library across 40 markets.",
              deliverables: ["Product UX", "Design System", "React Build"],
            },
            {
              title: "Connected Care & Clinic Portal",
              client: "NovaHealth",
              category: "HealthTech",
              year: "2025",
              metricValue: "2.9× Bookings",
              description:
                "Patient onboarding, specialist scheduling, and WCAG AA compliant digital care hub.",
              deliverables: ["Research", "Web Platform", "WCAG AA"],
            },
            {
              title: "Enterprise Brand & Flagship Web",
              client: "Vertex Robotics",
              category: "Enterprise",
              year: "2024",
              metricValue: "99/100 Core Web",
              description:
                "Multilingual corporate presence with interactive capability explorer and RFP desk.",
              deliverables: ["Brand Identity", "Interactive Web", "Next.js"],
            },
            {
              title: "Real-Time Telemetry Workbench",
              client: "PulseGrid",
              category: "Enterprise",
              year: "2024",
              metricValue: "-42% Query Time",
              description:
                "High-density data visualization, custom chart primitives, and dark/light themes.",
              deliverables: ["Data Viz", "UI Kit", "TypeScript"],
            },
          ],
    };
  }

  if (sectionType === "client-impact") {
    return {
      summary: "Client roster and verified enterprise impact",
      eyebrow: isRu ? "Клиенты и результаты" : "Client Impact",
      title: isRu
        ? "Нам доверяют компании с высокими требованиями"
        : "Trusted by industry leaders worldwide",
      subtitle: isRu
        ? "Долгосрочные партнёрства с фокусом на бизнес-показатели."
        : "Long-term engagements measured by adoption, speed, and revenue impact.",
      primaryButtonLabel: isRu ? "Стать клиентом" : "Partner With Us",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "LedgerFlow",
          client: "LedgerFlow",
          metricValue: "$4.2B volume",
          description: isRu
            ? "Снизили время онбординга корпоративных клиентов с 6 дней до 40 минут."
            : "Cut enterprise onboarding duration from 6 days down to 40 minutes.",
        },
        {
          title: "Vertex Robotics",
          client: "Vertex Robotics",
          metricValue: "+115% RFP",
          description: isRu
            ? "Удвоили количество входящих корпоративных запросов после запуска нового сайта."
            : "Doubled qualified enterprise RFP volume within 90 days of launch.",
        },
        {
          title: "NovaHealth",
          client: "NovaHealth",
          metricValue: "4.9★ CSAT",
          description: isRu
            ? "Объединили 14 разрозненных сервисов клиники в единую дизайн-систему."
            : "Unified 14 regional clinic portals under one accessible design language.",
        },
        {
          title: "CloudForge",
          client: "CloudForge",
          metricValue: "-55% dev time",
          description: isRu
            ? "Сократили стоимость разработки новых экранов благодаря библиотеке токенов."
            : "Halved frontend delivery cycles with a shared token & component system.",
        },
      ],
    };
  }

  if (sectionType === "practice-areas") {
    return {
      summary: "Corporate capabilities and practice areas",
      eyebrow: isRu ? "Компетенции" : "Practice Areas",
      title: isRu
        ? "Ключевые практики и формат работы"
        : "End-to-end capabilities for modern organizations",
      subtitle: isRu
        ? "Закрываем полный цикл: от исследования и позиционирования до продакшен-кода."
        : "Structured practices designed to take initiatives from strategy to production.",
      primaryButtonLabel: isRu ? "Обсудить задачу" : "Discuss Engagement",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              badge: "01 · Strategy",
              title: "Продуктовая стратегия и аудит",
              description:
                "Исследуем рынок, позиционирование, архитектуру сервисов и формируем дорожную карту.",
              deliverables: [
                "UX/UI и технический аудит",
                "Архитектура бренда и воронок",
                "Roadmap на 2–4 квартала",
              ],
              ctaLabel: "Запросить аудит",
              ctaHref: "#contact",
            },
            {
              badge: "02 · Design",
              title: "Дизайн-системы и интерфейсы",
              description:
                "Создаём визуальный язык, библиотеку компонентов и интерактивные прототипы.",
              deliverables: [
                "Токены дизайна и UI-кит",
                "Корпоративный веб и порталы",
                "Брендбук и гайдлайны",
              ],
              ctaLabel: "Обсудить дизайн",
              ctaHref: "#contact",
            },
            {
              badge: "03 · Engineering",
              title: "Веб-платформы и интеграции",
              description:
                "Разрабатываем быстрые приложения на React/Next.js с интеграцией CRM и аналитики.",
              deliverables: [
                "Next.js, TypeScript, Tailwind",
                "Интеграции с ERP/CRM и API",
                "Оптимизация Core Web Vitals",
              ],
              ctaLabel: "Оценить разработку",
              ctaHref: "#contact",
            },
          ]
        : [
            {
              badge: "01 · Strategy",
              title: "Product Strategy & Discovery",
              description:
                "Align executive stakeholders, validate positioning, and blueprint scalable product architecture.",
              deliverables: [
                "UX & technical architecture audit",
                "Positioning & messaging blueprint",
                "Prioritized delivery roadmap",
              ],
              ctaLabel: "Book Discovery",
              ctaHref: "#contact",
            },
            {
              badge: "02 · Design",
              title: "Brand Systems & Product UX",
              description:
                "Craft distinctive corporate identities, token-driven UI systems, and flagship digital experiences.",
              deliverables: [
                "Multi-theme design systems",
                "Flagship corporate websites",
                "Interactive Figma prototypes",
              ],
              ctaLabel: "Explore Design",
              ctaHref: "#contact",
            },
            {
              badge: "03 · Engineering",
              title: "Frontend & Platform Engineering",
              description:
                "Ship clean, accessible, high-speed web platforms wired cleanly into your CRM and data stack.",
              deliverables: [
                "Next.js, React & TypeScript",
                "CRM, CMS & API integrations",
                "Performance & WCAG AA compliance",
              ],
              ctaLabel: "Scope Build",
              ctaHref: "#contact",
            },
          ],
    };
  }

  if (sectionType === "leadership") {
    return {
      summary: "Executive leadership and partners",
      eyebrow: isRu ? "Руководство" : "Leadership",
      title: isRu
        ? "Партнёры, ведущие каждый проект лично"
        : "Leadership & Managing Partners",
      subtitle: isRu
        ? "Опытные практики в стратегии, дизайне и разработке."
        : "Senior partners with deep domain backgrounds across enterprise software and design.",
      primaryButtonLabel: isRu ? "Связаться с партнёрами" : "Connect With Us",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Елена Соколова",
              author: "Елена Соколова",
              role: "Управляющий партнёр",
              credentials: "14 лет опыта",
              description:
                "Курирует стратегию и корпоративные трансформации для B2B и финтех-клиентов.",
            },
            {
              title: "Маркус Кляйн",
              author: "Маркус Кляйн",
              role: "Директор по дизайну",
              credentials: "Ex-Klarna",
              description:
                "Архитектор многобрендовых дизайн-систем и флагманских продуктовых интерфейсов.",
            },
            {
              title: "Анна Морозова",
              author: "Анна Морозова",
              role: "Технический директор",
              credentials: "12 лет в Engineering",
              description:
                "Отвечает за производительность, безопасность и качество фронтенд-платформ.",
            },
          ]
        : [
            {
              title: "Elena Vance",
              author: "Elena Vance",
              role: "Managing Partner",
              credentials: "14 yrs Strategy",
              description:
                "Leads executive advisory, product positioning, and multi-market transformation programs.",
            },
            {
              title: "Marcus Klein",
              author: "Marcus Klein",
              role: "Design Partner",
              credentials: "Ex-Klarna",
              description:
                "Architects multi-brand design systems, editorial typography, and flagship product UX.",
            },
            {
              title: "Sofia Lindqvist",
              author: "Sofia Lindqvist",
              role: "VP of Engineering",
              credentials: "12 yrs Systems",
              description:
                "Oversees frontend architecture, accessibility standards, and Core Web Vitals.",
            },
          ],
    };
  }

  if (sectionType === "awards-press") {
    return {
      summary: "Awards, certifications, and press recognition",
      eyebrow: isRu ? "Признание и пресса" : "Awards & Press",
      title: isRu
        ? "Награды индустрии и упоминания в медиа"
        : "Recognized for craft and measurable impact",
      subtitle: isRu
        ? "Независимые оценки экспертов и профильных изданий."
        : "Independent recognition from design, technology, and business publications.",
      primaryButtonLabel: isRu ? "Пресс-кит" : "Press Inquiries",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              client: "Awwwards",
              year: "2025",
              title: "Site of the Day · Vertex",
              description:
                "Высокая оценка за типографику, адаптивную сетку и плавность интеракций.",
            },
            {
              client: "Clutch Global",
              year: "2025",
              title: "Top B2B Design Partner",
              description:
                "Вошли в 1% лучших агентств по отзывам корпоративных директоров продукта.",
            },
            {
              client: "ISO / IEC 27001",
              year: "Certified",
              title: "Безопасность данных",
              description:
                "Подтверждённые процессы работы с закрытыми корпоративными данными и NDA.",
            },
            {
              client: "Forbes Tech",
              year: "2024",
              title: "Топ-10 студий новой волны",
              description:
                "Отмечены за подход к созданию масштабируемых дизайн-систем.",
            },
          ]
        : [
            {
              client: "Awwwards",
              year: "2025",
              title: "Site of the Day · Vertex",
              description:
                "Recognized for editorial hierarchy, fluid motion, and engineering polish.",
            },
            {
              client: "Clutch Global",
              year: "2025",
              title: "Top B2B Product Partner",
              description:
                "Ranked in the top 1% globally based on verified enterprise client interviews.",
            },
            {
              client: "ISO / IEC 27001",
              year: "Certified",
              title: "Enterprise Security Ready",
              description:
                "Audited NDA workflows and secure development environments for regulated industries.",
            },
            {
              client: "Fast Company",
              year: "2024",
              title: "Design Systems Honoree",
              description:
                "Highlighted for cutting enterprise product delivery time with unified tokens.",
            },
          ],
    };
  }

  if (sectionType === "careers-culture") {
    return {
      summary: "Careers and company culture",
      eyebrow: isRu ? "Карьера в компании" : "Careers & Culture",
      title: isRu
        ? "Присоединяйтесь к команде практиков"
        : "Build meaningful work with senior peers",
      subtitle: isRu
        ? "Гибкий график, сильные задачи и культура открытого диалога."
        : "Remote-friendly hubs, high autonomy, and direct impact on flagship products.",
      primaryButtonLabel: isRu ? "Откликнуться" : "Apply Now",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: isRu
        ? [
            {
              title: "Senior Product Designer",
              department: "Design",
              location: "Берлин / Удалённо",
              employmentType: "Full-time",
              description:
                "Проектирование сложных SaaS-кабинетов, дизайн-систем и интерактивных прототипов.",
              ctaLabel: "Откликнуться",
              ctaHref: "#contact",
            },
            {
              title: "Staff Frontend Engineer",
              department: "Engineering",
              location: "Цюрих / Удалённо",
              employmentType: "Full-time",
              description:
                "Архитектура на Next.js и TypeScript, производительность и компонентные библиотеки.",
              ctaLabel: "Откликнуться",
              ctaHref: "#contact",
            },
            {
              title: "Engagement Manager",
              department: "Strategy",
              location: "Берлин",
              employmentType: "Full-time",
              description:
                "Ведение корпоративных аккаунтов, планирование спринтов и коммуникация с C-level.",
              ctaLabel: "Откликнуться",
              ctaHref: "#contact",
            },
          ]
        : [
            {
              title: "Senior Product Designer",
              department: "Design",
              location: "Berlin / Remote EU",
              employmentType: "Full-time",
              description:
                "Lead end-to-end UX architecture and token-based design systems for enterprise clients.",
              ctaLabel: "Apply Now",
              ctaHref: "#contact",
            },
            {
              title: "Staff Frontend Engineer",
              department: "Engineering",
              location: "Zurich / Remote",
              employmentType: "Full-time",
              description:
                "Architect fast, accessible Next.js & TypeScript platforms with clean modular code.",
              ctaLabel: "Apply Now",
              ctaHref: "#contact",
            },
            {
              title: "Client Engagement Lead",
              department: "Advisory",
              location: "Berlin",
              employmentType: "Full-time",
              description:
                "Partner with founders and VPs of Product to scope roadmaps and steer delivery.",
              ctaLabel: "Apply Now",
              ctaHref: "#contact",
            },
          ],
    };
  }

  return {
    summary: "Global offices and business inquiry form",
    eyebrow: isRu ? "Офисы и контакты" : "Offices & Inquiries",
    title: isRu
      ? "Обсудим задачу с нашими партнёрами"
      : "Start a conversation with our team",
    subtitle: isRu
      ? "Отвечаем на запросы RFP и новые проекты в течение одного рабочего дня."
      : `Dedicated ${topic.toLowerCase()} inquiries answered within one business day.`,
    primaryButtonLabel: isRu ? "Отправить запрос" : "Submit Inquiry",
    primaryButtonHref: "#contact",
    secondaryButtonLabel: "",
    secondaryButtonHref: "",
    contactEmail: "partners@northcraft.studio",
    contactPhone: "+49 30 555 0148",
    rfpNote: isRu
      ? "Опишите сроки, масштаб и желаемый результат — мы подготовим предварительную оценку и предложим слот для знакомства."
      : "Share your timeline, objectives, or RFP brief and a managing partner will reply with next steps.",
    items: isRu
      ? [
          {
            title: "Берлин",
            location: "Berlin HQ",
            badge: "EMEA Hub",
            description: "Torstraße 112, 10119 Berlin · +49 30 555 0148",
          },
          {
            title: "Цюрих",
            location: "Zurich Studio",
            badge: "DACH",
            description: "Bahnhofstrasse 42, 8001 Zürich · +41 44 555 0190",
          },
          {
            title: "Нью-Йорк",
            location: "New York Desk",
            badge: "Americas",
            description: "228 Park Ave S, New York, NY 10003 · +1 212 555 0175",
          },
        ]
      : [
          {
            title: "Berlin HQ",
            location: "Berlin",
            badge: "HQ",
            description: "Torstraße 112, 10119 Berlin · +49 30 555 0148",
          },
          {
            title: "Zurich Studio",
            location: "Zurich",
            badge: "DACH",
            description: "Bahnhofstrasse 42, 8001 Zürich · +41 44 555 0190",
          },
          {
            title: "New York Desk",
            location: "New York",
            badge: "Americas",
            description: "228 Park Ave S, New York, NY 10003 · +1 212 555 0175",
          },
        ],
  };
}
