"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  ThemeMapping,
  ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  type CanvasTokens,
  CANDIDATE_MODELS,
  containsCyrillic,
  extractEnglishTopic,
  resolveThemeProxy,
} from "./aiSectionTokenUtils";
import {
  buildSectionFromTemplates,
  type SectionAiPlan,
  type SectionDisplayMode,
  type TemplateSectionType,
} from "./sectionTemplateBuilder";

export type {
  CanvasTextClass,
  CanvasTokens,
  CanvasTokenVar,
  ThemeConfig,
} from "./aiSectionTokenUtils";

export type { SectionDisplayMode } from "./sectionTemplateBuilder";

export type SectionType =
  | "auto"
  | "hero"
  | "features"
  | "services"
  | "stats"
  | "ratings"
  | "steps"
  | "tabs"
  | "cases"
  | "video"
  | "pricing"
  | "comparison"
  | "testimonials"
  | "team"
  | "faq"
  | "contact"
  | "cta"
  | "header"
  | "footer";

export type SectionLayoutVariant =
  | "auto"
  | "centered"
  | "split-left"
  | "split-right"
  | "bento"
  | "sticky-sidebar"
  | "alternating"
  | "floating-card";

export interface GenerateSectionParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  sectionType?: SectionType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: SectionDisplayMode;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
}

export interface GenerateSiteParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  sectionType?: SectionType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: SectionDisplayMode;
  canvasTokens?: CanvasTokens;
  isolatePalette?: boolean;
}

export interface GenerateSiteResult {
  success: boolean;
  nodes?: HtmlNode[];
  summary?: string;
  error?: string;
}

const SECTION_PLAN_SYSTEM_PROMPT = `You are a Senior UI Designer & Content Strategist.
Your job is to output ONLY a clean JSON object describing the content for a website section, tailored to the user's topic, sectionType, and displayMode.

RULES:
1. Language: ALWAYS write ALL visible fields (summary, eyebrow, title, subtitle, primaryButtonLabel, secondaryButtonLabel, items, price, ctaLabel, bullets, author, role, metricValue, metricLabel, category, comparisonLeftTitle, comparisonRightTitle, form labels, contacts) strictly in English ONLY, regardless of the language of the user's prompt. If the prompt is in another language (e.g. Russian, German), translate and adapt every concept into natural, idiomatic English. Never output Cyrillic or any non-English words.
2. Items by sectionType:
   - "features": 4 to 6 items with title, description, badge ("01".."06"), and 1-2 clean 24x24 viewBox SVG path "d" strings in "svgPaths".
   - "services": 4 to 8 service items (provide 8 items if displayMode is "load-more") with title, description, price (e.g. "From $290"), badge ("01"..), 2-3 short bullets, ctaLabel ("Book Service").
   - "stats": 3 to 4 counter items with metricValue (e.g. "12+", "45K+", "99.9%"), metricLabel (short label like "Years on market"), description, and svgPaths.
   - "ratings": 3 to 4 trust rating items with badge (platform name like "Trustpilot", "G2 Crowd", "Google Reviews"), metricValue (numeric score like "4.9 / 5"), title, description (e.g. "Based on 1,240 verified reviews").
   - "steps": 3 to 4 sequential process steps with badge ("01", "02", ...), title, description.
   - "tabs": 3 to 4 interactive tabs with title (short 1-3 word tab button label), description (rich explanatory paragraph), and svgPaths.
   - "cases": 5 to 6 portfolio/case study items with title, category (e.g. "Web", "Branding", "SaaS", "Growth" — reuse 2-3 consistent categories for filter buttons), metricValue (e.g. "+140% Leads"), description.
   - "video": eyebrow, title, subtitle, primaryButtonLabel, items as [].
   - "pricing": 3 pricing tiers (Starter, Pro, Enterprise) with English price (e.g. "$29/mo"), description, 3-4 short bullets, ctaLabel, featured: true on middle tier.
   - "comparison": comparisonLeftTitle ("With Our Platform"), comparisonRightTitle ("Traditional Approach"), and 4 to 5 items where item.title = advantage on our side, item.description = drawback of traditional approach.
   - "testimonials": 4 to 6 realistic reviews (title = short highlight, description = quote without quotation marks, author = full name, role = position & company).
   - "team": 3 to 4 team members/experts with author (full name), title (same name), role (position), description (short bio).
   - "faq": 4 to 6 realistic Q&A items (title = question, description = clear concise answer).
   - "contact": eyebrow/title/subtitle plus formNameLabel, formEmailLabel, formPhoneLabel, formMessageLabel, formConsentText, formSubmitLabel, contactPhone, contactEmail, contactAddress, contactHours (items as []).
   - "cta": compelling eyebrow, title, subtitle, primaryButtonLabel, secondaryButtonLabel (items as []).
3. Do NOT write HTML, CSS, or JS. Output ONLY valid JSON matching the schema.`;

async function loadServerThemeMapping(
  themeStyle?: string,
  themeMapping?: ThemeMapping,
): Promise<ThemeMapping | ThemeMappingPresetInput | undefined> {
  if (themeMapping) return themeMapping;
  if (!themeStyle || !themeStyle.trim()) return undefined;

  const safeId = themeStyle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  if (!safeId) return undefined;

  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "themes",
      `${safeId}.json`,
    );
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as ThemeMappingPresetInput;
  } catch {
    return undefined;
  }
}

function extractGeminiJsonText(responseJson: unknown): string | null {
  const candidates = (
    responseJson as {
      candidates?: Array<{
        content?: { parts?: Array<{ thought?: boolean; text?: string }> };
      }>;
    }
  )?.candidates;
  const parts = candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;

  const textPart =
    parts.find((p) => !p?.thought && typeof p?.text === "string")?.text ??
    parts[0]?.text;
  if (typeof textPart !== "string") return null;

  return textPart
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function detectSectionType(
  prompt: string,
  explicit?: SectionType,
): Exclude<SectionType, "auto"> {
  if (explicit && explicit !== "auto") return explicit;
  const p = prompt.toLowerCase();
  if (
    p.includes("hero") ||
    p.includes("первый экран") ||
    p.includes("баннер") ||
    p.includes("главн")
  ) {
    return "hero";
  }
  if (
    p.includes("счетчик") ||
    p.includes("счётчик") ||
    p.includes("stat") ||
    p.includes("counter")
  ) {
    return "stats";
  }
  if (
    p.includes("рейтинг") ||
    p.includes("rating") ||
    p.includes("trustpilot")
  ) {
    return "ratings";
  }
  if (p.includes("услуг") || p.includes("service")) {
    return "services";
  }
  if (
    p.includes("шаг") ||
    p.includes("этап") ||
    p.includes("step") ||
    p.includes("process")
  ) {
    return "steps";
  }
  if (p.includes("таб") || p.includes("вкладк") || p.includes("tab")) {
    return "tabs";
  }
  if (
    p.includes("кейс") ||
    p.includes("портфол") ||
    p.includes("галере") ||
    p.includes("case") ||
    p.includes("portfolio")
  ) {
    return "cases";
  }
  if (p.includes("видео") || p.includes("video")) {
    return "video";
  }
  if (p.includes("сравн") || p.includes("compar")) {
    return "comparison";
  }
  if (p.includes("команд") || p.includes("эксперт") || p.includes("team")) {
    return "team";
  }
  if (
    p.includes("pric") ||
    p.includes("тариф") ||
    p.includes("цен") ||
    p.includes("план")
  ) {
    return "pricing";
  }
  if (
    p.includes("faq") ||
    p.includes("вопрос") ||
    p.includes("аккордеон") ||
    p.includes("accordion")
  ) {
    return "faq";
  }
  if (
    p.includes("отзыв") ||
    p.includes("testimonial") ||
    p.includes("review")
  ) {
    return "testimonials";
  }
  if (
    p.includes("форм") ||
    p.includes("заявк") ||
    p.includes("контакт") ||
    p.includes("contact") ||
    p.includes("booking")
  ) {
    return "contact";
  }
  if (p.includes("cta") || p.includes("призыв")) return "cta";
  if (
    p.includes("header") ||
    p.includes("шапк") ||
    p.includes("меню") ||
    p.includes("навигац")
  ) {
    return "header";
  }
  if (p.includes("footer") || p.includes("подвал") || p.includes("футер")) {
    return "footer";
  }
  return "features";
}

function buildFallbackSectionPlan(
  prompt: string,
  sectionType: TemplateSectionType,
): SectionAiPlan {
  const rawLen = prompt.trim().length;
  const shortTopic =
    rawLen > 4 && rawLen <= 64
      ? extractEnglishTopic(prompt, 64, "Modern solutions for your business")
      : "Modern solutions for your business";

  if (sectionType === "stats") {
    return {
      summary: "Counters & stats section",
      eyebrow: "By the numbers",
      title: "Proven impact at scale",
      subtitle: "Measurable results trusted by modern teams.",
      primaryButtonLabel: "Get Started",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "Active Teams",
          metricValue: "45K+",
          metricLabel: "Active Teams",
          description: "Companies running daily workflows on our platform.",
        },
        {
          title: "Uptime SLA",
          metricValue: "99.9%",
          metricLabel: "Uptime SLA",
          description: "Enterprise reliability backed by 24/7 monitoring.",
        },
        {
          title: "Faster Delivery",
          metricValue: "3.2x",
          metricLabel: "Faster Launch",
          description: "Average reduction in time from idea to production.",
        },
        {
          title: "Client Satisfaction",
          metricValue: "98%",
          metricLabel: "CSAT Score",
          description:
            "Verified customer satisfaction across support requests.",
        },
      ],
    };
  }

  if (sectionType === "ratings") {
    return {
      summary: "Ratings & trust badges section",
      eyebrow: "Verified Trust",
      title: "Top-rated by industry leaders",
      subtitle: "Independent reviews across major software platforms.",
      primaryButtonLabel: "Read Reviews",
      primaryButtonHref: "#reviews",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "G2 Crowd",
          badge: "G2 Crowd Leader",
          metricValue: "4.9 / 5",
          description: "Based on 1,420+ verified enterprise customer reviews.",
        },
        {
          title: "Trustpilot",
          badge: "Trustpilot",
          metricValue: "4.8 / 5",
          description: "Rated Excellent across 980 independent client ratings.",
        },
        {
          title: "Capterra",
          badge: "Capterra Top Pick",
          metricValue: "4.9 / 5",
          description: "Best Ease of Use & Customer Support award winner.",
        },
      ],
    };
  }

  if (sectionType === "services") {
    return {
      summary: "Services grid section",
      eyebrow: "Services",
      title: "Tailored services for every stage",
      subtitle: "Clear scope, fixed pricing, and dedicated specialists.",
      primaryButtonLabel: "Book Service",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          badge: "01",
          price: "From $490",
          title: "Strategy & Discovery",
          description:
            "Comprehensive audit, roadmap, and technical architecture.",
          bullets: [
            "Stakeholder workshop",
            "Scope blueprint",
            "Priority timeline",
          ],
          ctaLabel: "Book Discovery",
          ctaHref: "#contact",
        },
        {
          badge: "02",
          price: "From $1,200",
          title: "UI/UX Design System",
          description: "Figma components, tokens, and responsive screen flows.",
          bullets: [
            "Design tokens",
            "Interactive prototype",
            "Mobile & desktop",
          ],
          ctaLabel: "Request Design",
          ctaHref: "#contact",
        },
        {
          badge: "03",
          price: "From $1,900",
          title: "Full-Stack Implementation",
          description: "Clean production build with fast performance and SEO.",
          bullets: [
            "Clean semantic code",
            "CMS & API integration",
            "QA testing",
          ],
          ctaLabel: "Start Build",
          ctaHref: "#contact",
        },
        {
          badge: "04",
          price: "From $650",
          title: "Conversion Optimization",
          description:
            "A/B experiments and funnel improvements that lift leads.",
          bullets: ["Heatmap audit", "Copy refinement", "Speed tuning"],
          ctaLabel: "Boost Conversion",
          ctaHref: "#contact",
        },
        {
          badge: "05",
          price: "From $790",
          title: "Brand Identity Refresh",
          description:
            "Logo, typography hierarchy, and cohesive visual guidelines.",
          bullets: ["Brand book", "Color system", "Social assets"],
          ctaLabel: "Refresh Brand",
          ctaHref: "#contact",
        },
        {
          badge: "06",
          price: "From $390/mo",
          title: "Ongoing Support & Care",
          description:
            "Proactive monitoring, updates, and priority SLA support.",
          bullets: [
            "24/7 uptime checks",
            "Monthly updates",
            "Dedicated manager",
          ],
          ctaLabel: "Get Support",
          ctaHref: "#contact",
        },
        {
          badge: "07",
          price: "From $890",
          title: "Analytics & Tracking",
          description:
            "End-to-end event instrumentation and executive dashboards.",
          bullets: ["GA4 & events", "Attribution setup", "Weekly reports"],
          ctaLabel: "Setup Analytics",
          ctaHref: "#contact",
        },
        {
          badge: "08",
          price: "From $1,100",
          title: "Automation & AI Flows",
          description:
            "Custom workflows that eliminate repetitive manual tasks.",
          bullets: ["CRM sync", "AI lead triage", "Custom webhooks"],
          ctaLabel: "Automate Now",
          ctaHref: "#contact",
        },
      ],
    };
  }

  if (sectionType === "steps") {
    return {
      summary: "Process steps section",
      eyebrow: "How It Works",
      title: "From kickoff to launch in 4 steps",
      subtitle: "A transparent, predictable workflow with zero guesswork.",
      primaryButtonLabel: "Start Step 1",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          badge: "01",
          title: "Share Your Goals",
          description:
            "Tell us about your audience, objectives, and key timelines.",
        },
        {
          badge: "02",
          title: "Structure & Prototype",
          description:
            "We map out the optimal architecture and visual hierarchy.",
        },
        {
          badge: "03",
          title: "Build & Refine",
          description:
            "Interactive components, clean styling, and rapid feedback loops.",
        },
        {
          badge: "04",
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
      eyebrow: "Capabilities",
      title: "Built for every workflow",
      subtitle: "Switch between modules to explore how each part works.",
      primaryButtonLabel: "Explore Platform",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "Visual Builder",
          description:
            "Assemble complete layouts from modular sections with live theme mapping and instant responsive previews.",
        },
        {
          title: "Design Tokens",
          description:
            "Switch entire color palettes, typography scales, radii, and shadows in one click using standardized CSS variables.",
        },
        {
          title: "Clean Export",
          description:
            "Export clean semantic HTML, SCSS, and vanilla JS or modern React components ready for production.",
        },
        {
          title: "Team Handoff",
          description:
            "Keep designers and engineers aligned with structured presets, reusable blocks, and predictable classes.",
        },
      ],
    };
  }

  if (sectionType === "cases") {
    return {
      summary: "Portfolio & case studies section",
      eyebrow: "Case Studies",
      title: "Selected work & client results",
      subtitle: "Filter projects by category to explore outcomes.",
      primaryButtonLabel: "View All Cases",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "PulseGrid Analytics",
          category: "SaaS",
          metricValue: "+142% Leads",
          description:
            "Complete product website redesign and interactive pricing flow.",
        },
        {
          title: "VitaSmile Clinic",
          category: "Web",
          metricValue: "3.1x Bookings",
          description:
            "High-converting clinic landing page with instant consultation form.",
        },
        {
          title: "NorthCraft Identity",
          category: "Branding",
          metricValue: "28d Launch",
          description:
            "Visual system, typography scale, and modular landing blocks.",
        },
        {
          title: "LedgerFlow Fintech",
          category: "SaaS",
          metricValue: "+64% Trial Signups",
          description:
            "Enterprise treasury showcase with automated demo booking.",
        },
        {
          title: "ApexLab Studio",
          category: "Web",
          metricValue: "4.9★ Rating",
          description:
            "Responsive membership storefront and schedule overview.",
        },
        {
          title: "Aura Packaging",
          category: "Branding",
          metricValue: "+88% Conversion",
          description:
            "Editorial product storytelling and interactive review slider.",
        },
      ],
    };
  }

  if (sectionType === "video") {
    return {
      summary: "Video demo section",
      eyebrow: "Product Walkthrough",
      title: "See it in action in 90 seconds",
      subtitle: "Watch how teams design, customize, and launch faster.",
      primaryButtonLabel: "Book Live Demo",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [],
    };
  }

  if (sectionType === "comparison") {
    return {
      summary: "Comparison section",
      eyebrow: "Why Choose Us",
      title: "A smarter way to ship",
      subtitle: "Compare our modern workflow against legacy approaches.",
      primaryButtonLabel: "Switch Today",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      comparisonLeftTitle: "With Our Platform",
      comparisonRightTitle: "Traditional Approach",
      items: [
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
      eyebrow: "Our Experts",
      title: "Meet the specialists behind the craft",
      subtitle: "Senior practitioners dedicated to measurable results.",
      primaryButtonLabel: "Work With Us",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "Dr. Elena Vance",
          author: "Elena Vance",
          role: "Founder & Lead Architect",
          description:
            "12+ years building scalable web products and design systems.",
        },
        {
          title: "Marcus Chen",
          author: "Marcus Chen",
          role: "Head of Product Design",
          description:
            "Specializes in conversion-focused UX and editorial interfaces.",
        },
        {
          title: "Sofia Lindqvist",
          author: "Sofia Lindqvist",
          role: "Engineering Director",
          description:
            "Passionate about fast performance, accessibility, and clean code.",
        },
      ],
    };
  }

  if (sectionType === "pricing") {
    return {
      summary: "Pricing section",
      eyebrow: "Pricing",
      title: "Simple, transparent pricing",
      subtitle: "Pick a plan that fits your workflow.",
      primaryButtonLabel: "Get Started",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "Contact Sales",
      secondaryButtonHref: "#contact",
      items: [
        {
          title: "Starter",
          price: "$29/mo",
          description: "Essential tools to launch your project",
          bullets: ["Up to 3 projects", "Core analytics", "Email support"],
          ctaLabel: "Choose Starter",
          ctaHref: "#contact",
        },
        {
          title: "Pro",
          price: "$69/mo",
          description: "Everything growing teams need to scale",
          bullets: [
            "Unlimited projects",
            "Advanced analytics",
            "Team collaboration",
          ],
          ctaLabel: "Choose Pro",
          ctaHref: "#contact",
          featured: true,
        },
        {
          title: "Enterprise",
          price: "$149/mo",
          description: "Custom limits and dedicated support",
          bullets: ["Dedicated manager", "99.9% SLA", "Custom integrations"],
          ctaLabel: "Contact Sales",
          ctaHref: "#contact",
        },
      ],
    };
  }

  if (sectionType === "faq") {
    return {
      summary: "FAQ accordion section",
      eyebrow: "FAQ",
      title: "Frequently Asked Questions",
      subtitle: "Clear answers to the most common questions.",
      primaryButtonLabel: "Ask a Question",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "How fast can we get started?",
          description: "Right away — initial setup takes less than 15 minutes.",
        },
        {
          title: "Can I switch plans later?",
          description:
            "Yes, you can upgrade or downgrade at any time with zero data loss.",
        },
        {
          title: "Do you provide customer support?",
          description:
            "Yes, our team is available daily to help you with onboarding.",
        },
        {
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
      eyebrow: "Testimonials",
      title: "Loved by teams worldwide",
      subtitle: "Real feedback from customers building with our platform.",
      primaryButtonLabel: "Read More",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [
        {
          title: "Fast results",
          description:
            "We launched our redesigned landing page in three days and saw a 38% lift in qualified leads.",
          author: "Sarah Jenkins",
          role: "CEO, NovaTech",
        },
        {
          title: "Clean code",
          description:
            "Clean structure, crisp typography, and zero CSS bloat right out of the box.",
          author: "Marcus Chen",
          role: "Product Lead, CraftLab",
        },
        {
          title: "2x faster workflow",
          description:
            "Our design and dev workflow became twice as fast from day one.",
          author: "Elena Rostova",
          role: "Founder, Bloom Studio",
        },
        {
          title: "Seamless theme control",
          description:
            "Switching colors and typography across the whole page takes seconds.",
          author: "David Miller",
          role: "Creative Director, NorthCraft",
        },
      ],
    };
  }

  if (sectionType === "contact") {
    return {
      summary: "Contact form section",
      eyebrow: "Contact",
      title: "Get in touch",
      subtitle: "Send us a message and we will reply shortly.",
      primaryButtonLabel: "Send message",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "",
      secondaryButtonHref: "",
      items: [],
      formNameLabel: "Your name",
      formEmailLabel: "Email",
      formPhoneLabel: "Phone number",
      formMessageLabel: "Your message",
      formConsentText: "I agree to the Privacy Policy",
      formSubmitLabel: "Send message",
      contactPhone: "+1 (800) 555-0199",
      contactEmail: "hello@example.com",
      contactAddress: "120 Market St, Suite 400",
      contactHours: "Mon–Fri: 09:00 – 18:00",
    };
  }

  if (sectionType === "cta") {
    return {
      summary: "CTA banner section",
      eyebrow: "Ready to launch?",
      title: shortTopic,
      subtitle:
        "Start your free trial today and ship faster with zero setup friction.",
      primaryButtonLabel: "Start Free Trial",
      primaryButtonHref: "#contact",
      secondaryButtonLabel: "Book a Demo",
      secondaryButtonHref: "#contact",
      items: [],
    };
  }

  return {
    summary: "Features grid section",
    eyebrow: "Features",
    title: shortTopic,
    subtitle: "Key features and highlights",
    primaryButtonLabel: "Get Started",
    primaryButtonHref: "#contact",
    secondaryButtonLabel: "",
    secondaryButtonHref: "",
    items: [
      {
        badge: "01",
        title: "Fast Launch",
        description: "Ready-to-use layout with clean structure and zero bloat.",
        svgPaths: ["M13 10V3L4 14h7v7l9-11h-7Z"],
      },
      {
        badge: "02",
        title: "Clean Design",
        description: "Balanced typography, spacing, and responsive grid.",
        svgPaths: [
          "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
        ],
      },
      {
        badge: "03",
        title: "Flexible Editing",
        description: "Every block can be customized directly on the canvas.",
        svgPaths: [
          "M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75",
        ],
      },
      {
        badge: "04",
        title: "Production Export",
        description: "Clean semantic HTML, SCSS & JS ready for deployment.",
        svgPaths: [
          "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z",
        ],
      },
    ],
  };
}

export async function generateAiSectionAction({
  prompt,
  themeStyle,
  themeMapping,
  sectionType = "auto",
  layoutVariant = "auto",
  displayMode = "default",
  canvasTokens,
  isolatePalette = false,
}: GenerateSectionParams): Promise<GenerateSiteResult> {
  const resolvedType = detectSectionType(prompt, sectionType);

  if (resolvedType === "header") {
    const [{ generateAiHeaderAction }, { DEFAULT_HEADER_OPTIONS }] =
      await Promise.all([
        import("./generateAiHeaderAction"),
        import("./headerTemplateBuilder"),
      ]);
    return generateAiHeaderAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      headerOptions: DEFAULT_HEADER_OPTIONS,
    });
  }

  if (resolvedType === "footer") {
    const [{ generateAiFooterAction }, { DEFAULT_FOOTER_OPTIONS }] =
      await Promise.all([
        import("./generateAiFooterAction"),
        import("./footerTemplateBuilder"),
      ]);
    return generateAiFooterAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      footerOptions: DEFAULT_FOOTER_OPTIONS,
    });
  }

  if (resolvedType === "hero") {
    const { generateAiHeroAction } = await import("./generateAiHeroAction");
    return generateAiHeroAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      layoutVariant,
    });
  }

  const templateType: TemplateSectionType = resolvedType;
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();
  const resolvedMapping = await loadServerThemeMapping(
    themeStyle,
    themeMapping,
  );
  const renderTheme = resolveThemeProxy({
    themeMapping: resolvedMapping,
    canvasTokens,
    isolatePalette,
  });

  let plan: SectionAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `SECTION TYPE: ${templateType}`,
      `DISPLAY MODE: ${displayMode}`,
      `LAYOUT VARIANT: ${layoutVariant}`,
      `OUTPUT LANGUAGE: English ONLY (translate non-English prompt concepts into natural English; never output Cyrillic or non-English text).`,
      `USER PROMPT: ${prompt}`,
    ].join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: SECTION_PLAN_SYSTEM_PROMPT }] },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.45,
        responseSchema: {
          type: "OBJECT",
          properties: {
            summary: { type: "STRING" },
            eyebrow: { type: "STRING" },
            title: { type: "STRING" },
            subtitle: { type: "STRING" },
            primaryButtonLabel: { type: "STRING" },
            primaryButtonHref: { type: "STRING" },
            secondaryButtonLabel: { type: "STRING" },
            secondaryButtonHref: { type: "STRING" },
            comparisonLeftTitle: { type: "STRING" },
            comparisonRightTitle: { type: "STRING" },
            items: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                  badge: { type: "STRING" },
                  price: { type: "STRING" },
                  ctaLabel: { type: "STRING" },
                  ctaHref: { type: "STRING" },
                  author: { type: "STRING" },
                  role: { type: "STRING" },
                  metricValue: { type: "STRING" },
                  metricLabel: { type: "STRING" },
                  category: { type: "STRING" },
                  featured: { type: "BOOLEAN" },
                  svgPaths: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                  },
                  bullets: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                  },
                },
                required: ["title", "description"],
              },
            },
            formNameLabel: { type: "STRING" },
            formEmailLabel: { type: "STRING" },
            formPhoneLabel: { type: "STRING" },
            formMessageLabel: { type: "STRING" },
            formConsentText: { type: "STRING" },
            formSubmitLabel: { type: "STRING" },
            contactPhone: { type: "STRING" },
            contactEmail: { type: "STRING" },
            contactAddress: { type: "STRING" },
            contactHours: { type: "STRING" },
          },
          required: [
            "summary",
            "eyebrow",
            "title",
            "subtitle",
            "primaryButtonLabel",
            "primaryButtonHref",
            "secondaryButtonLabel",
            "secondaryButtonHref",
            "items",
          ],
        },
      },
    };

    for (const model of CANDIDATE_MODELS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) continue;

        const resJson = await response.json();
        const rawText = extractGeminiJsonText(resJson);
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as SectionAiPlan;
        if (
          parsed &&
          typeof parsed.title === "string" &&
          Array.isArray(parsed.items) &&
          !containsCyrillic(parsed)
        ) {
          plan = parsed;
          break;
        }
      } catch {
        // try next model or fallback
      }
    }
  }

  if (!plan) {
    plan = buildFallbackSectionPlan(prompt, templateType);
  }

  const nodes: HtmlNode[] = buildSectionFromTemplates({
    plan,
    sectionType: templateType,
    layoutVariant,
    displayMode,
    theme: renderTheme,
    rootCssVars: "",
  });

  return {
    success: true,
    nodes,
    summary: plan.summary || "Section generated",
  };
}

export async function generateAiSiteAction(
  params: GenerateSiteParams,
): Promise<GenerateSiteResult> {
  return generateAiSectionAction(params);
}
