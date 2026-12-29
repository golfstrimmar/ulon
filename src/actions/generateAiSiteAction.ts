"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  type CanvasTokens,
  containsCyrillic,
  resolveThemeProxy,
} from "./ai/themeTokens";
import { callGeminiJson, loadServerThemeMapping } from "./ai/geminiClient";
import {
  buildSectionFromTemplates,
  type SectionAiPlan,
  type SectionDisplayMode,
  type TemplateSectionType,
} from "./ai/builders/sections/sectionTemplateBuilder";
import { detectSectionType } from "./ai/fallbacks/sectionTypeDetector";
import { buildFallbackSectionPlan } from "./ai/fallbacks/sectionFallbacks";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  SiteBriefInput,
  SiteLanguage,
  VisualDensity,
} from "./generatePageArchitectureAction";

export type {
  CanvasTextClass,
  CanvasTokens,
  CanvasTokenVar,
  ThemeConfig,
} from "./ai/themeTokens";

export type { SectionDisplayMode } from "./ai/builders/sections/sectionTemplateBuilder";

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
  | "logos"
  | "calculator"
  | "integrations"
  | "lead-magnet"
  | "roadmap"
  | "blog"
  | "story"
  | "countdown"
  | "table-kpi-dashboard"
  | "table-data-grid"
  | "table-finance-ledger"
  | "table-pricing-matrix"
  | "table-schedule-sla"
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
  brief?: SiteBriefInput;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
  countUpStats?: boolean;
  focusAngle?: string;
  brandName?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
}

export interface GenerateSiteParams extends GenerateSectionParams {}

export interface GenerateSiteResult {
  success: boolean;
  nodes?: HtmlNode[];
  summary?: string;
  error?: string;
}

function buildSystemPrompt(language: SiteLanguage): string {
  const langRule =
    language === "ru"
      ? `1. Language: Write ALL visible fields (summary, eyebrow, title, subtitle, primaryButtonLabel, secondaryButtonLabel, items, tag, company, highlightStat, proofBullets, price, ctaLabel, bullets, author, role, metricValue, metricLabel, category, comparisonLeftTitle, comparisonRightTitle, form labels, contacts, countdownLabel, quoteAuthor, quoteRole, expandedText, calculatorResultLabel, leadMagnetFileLabel) in natural, sharp, high-converting Russian.`
      : `1. Language: ALWAYS write ALL visible fields strictly in English ONLY, regardless of the language of the user's prompt. Never output Cyrillic.`;

  return `You are a Senior UI Designer & Conversion Content Strategist.
Your job is to output ONLY a clean JSON object describing rich, domain-specific content for a website section.

RULES:
${langRule}
2. Richness & Specificity: Avoid vague filler copy. Use concrete numbers, realistic outcomes, micro-tags ("tag"), highlight stats ("highlightStat"), and proof bullets ("proofBullets") tailored to the brand, USP, and target audience.
3. Items by sectionType:
   - "features": 4 to 6 items with title, description, badge ("01".."06"), short tag (e.g. "Core", "AI"), highlightStat (e.g. "-40% time"), and 1-2 clean 24x24 viewBox SVG path "d" strings in "svgPaths".
   - "services": 4 to 8 items (8 if displayMode is "load-more") with title, description, price, badge, tag, 2-3 bullets, ctaLabel.
   - "stats": 3 to 4 counter items with metricValue, metricLabel, description, tag, and svgPaths.
   - "ratings": 3 to 4 trust rating items with badge (platform name), metricValue (e.g. "4.9 / 5"), title, description, tag.
   - "steps": 3 to 4 sequential steps with badge ("01".."04"), tag (e.g. "5 min"), title, description.
   - "tabs": 3 to 4 interactive tabs with title, tag, highlightStat, description, 2-3 bullets, and svgPaths.
   - "cases": 5 to 6 case studies with title, category (reuse 2-3 consistent categories), metricValue (e.g. "+140% Leads"), description.
   - "video": eyebrow, title, subtitle, primaryButtonLabel, proofBullets (3 short highlights), items as [].
   - "pricing": 3 pricing tiers (Starter, Pro, Enterprise) with price, tag, description, 4-5 concrete bullets, ctaLabel, featured: true on middle tier.
   - "comparison": comparisonLeftTitle, comparisonRightTitle, and 4 to 5 items where item.title = our advantage, item.description = legacy drawback.
   - "testimonials": 4 to 6 realistic reviews (title, description without quotes, author, role, company, tag e.g. "Verified Client").
   - "team": 3 to 4 team members (author, title, role, tag, description).
   - "faq": 4 to 6 realistic Q&A items (title = question, description = clear answer, tag = topic).
   - "contact": eyebrow/title/subtitle plus form labels, proofBullets (3 short assurances), contactPhone, contactEmail, contactAddress, contactHours, items as [].
   - "cta": compelling eyebrow, title, subtitle, primaryButtonLabel, secondaryButtonLabel, proofBullets (3 short guarantees like "14-day free trial"), items as [].
   - "logos": 5 to 6 partner/client brand names (title = realistic brand name, tag = short sector like "Fintech", description = "").
   - "calculator":
     * If DISPLAY MODE is "calculator-estimator": 2 numeric slider parameters representing project scope (e.g. Pages/Screens, Integrations/Features) with minVal, maxVal, stepVal, defaultVal, unit, multiplier (unit price), plus calculatorResultLabel, calculatorCurrency, proofBullets (3 items), primaryButtonLabel.
     * If DISPLAY MODE is "calculator-ads": 4 numeric slider parameters in order: 1) Monthly Ad Budget, 2) Cost Per Lead (CPL), 3) Lead-to-Deal Rate (%), 4) Average Deal Size — plus calculatorResultLabel ("Projected Monthly Revenue"), calculatorCurrency, primaryButtonLabel.
     * Otherwise (default): EXACTLY 3 numeric slider parameters in order for the net revenue formula (quantity × rate × (1 - dropoff%) × 12 months): 1) Quantity/Volume per month (e.g. Monthly Active Users, Leads, Orders), 2) Rate / Average Value per unit (e.g. Average Order Value, Monthly Rate), 3) Drop-off / Churn Rate in % (minVal: 0, maxVal: 90, stepVal: 1, defaultVal: 20, unit: "%") — do NOT set multiplier; plus calculatorResultLabel (e.g. "Forecasted Annual Net Revenue"), calculatorCurrency ("$" or "₽" or "€"), proofBullets (3 items), primaryButtonLabel.
   - "integrations": 6 to 8 ecosystem integrations (title = tool name like Slack/Stripe/HubSpot, status = "Native" | "API" | "Webhook", description).
   - "lead-magnet": 1 item (title = guide/checklist name, description = short summary), leadMagnetFileLabel (e.g. "PDF Playbook · 24 pages"), proofBullets (3 takeaways), formEmailLabel, formSubmitLabel.
   - "roadmap": 3 to 4 milestones (date = "Q1 2026" or "Week 1", status = "Shipped" | "In Progress" | "Next", title, description).
   - "blog": 3 articles (title, category, date, readTime e.g. "5 min read", description, ctaLabel).
   - "story": 1 item (title = short heading, description = 2-3 clear sentences of founder narrative, author = realistic full name, role = founder role), quoteAuthor, quoteRole, expandedText (2-3 concise sentences revealed on click, plain prose with normal spaces), primaryButtonLabel.
   - "countdown": deadlineDays (number 2..14), countdownLabel (respectful launch/event label like "Next Cohort Starts In"), 1 item (title = milestone headline, description = ""), primaryButtonLabel.
4. Do NOT write HTML, CSS, or JS. Output ONLY valid JSON matching the schema.`;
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
  brief,
  anchorId,
  surfaceTone = "base",
  density = "rich",
  animPreset,
  parallaxSpeed = 0,
  hasBgImage = false,
  bgOverlayOpacity,
  countUpStats,
  focusAngle,
  brandName,
  primaryCtaLabel,
  primaryCtaHref,
}: GenerateSectionParams): Promise<GenerateSiteResult> {
  const resolvedType = detectSectionType(prompt, sectionType);
  const language: SiteLanguage = brief?.language === "ru" ? "ru" : "en";

  if (resolvedType === "header") {
    const [{ generateAiHeaderAction }, { DEFAULT_HEADER_OPTIONS }] =
      await Promise.all([
        import("./generateAiHeaderAction"),
        import("./ai/builders/header/headerTemplateBuilder"),
      ]);
    return generateAiHeaderAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      headerOptions: DEFAULT_HEADER_OPTIONS,
      language,
      tone: brief?.tone,
      brandName,
      anchorId,
    });
  }

  if (resolvedType === "footer") {
    const [{ generateAiFooterAction }, { DEFAULT_FOOTER_OPTIONS }] =
      await Promise.all([
        import("./generateAiFooterAction"),
        import("./ai/builders/footer/footerTemplateBuilder"),
      ]);
    return generateAiFooterAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      footerOptions: DEFAULT_FOOTER_OPTIONS,
      language,
      tone: brief?.tone,
      brandName,
      anchorId,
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
      brief,
      anchorId,
      surfaceTone,
      density,
      animPreset,
      parallaxSpeed,
      hasBgImage,
      bgOverlayOpacity,
      countUpStats,
      primaryCtaLabel,
      primaryCtaHref,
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
      `OUTPUT LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
      `TONE: ${brief?.tone ?? "saas"}`,
      brandName ? `BRAND NAME: ${brandName}` : "",
      brief?.usp?.trim() ? `KEY OFFER / USP: ${brief.usp.trim()}` : "",
      brief?.audience?.trim()
        ? `TARGET AUDIENCE: ${brief.audience.trim()}`
        : "",
      focusAngle ? `SECTION FOCUS ANGLE: ${focusAngle}` : "",
      `USER PROMPT: ${prompt}`,
    ]
      .filter(Boolean)
      .join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: { parts: [{ text: buildSystemPrompt(language) }] },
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
            proofBullets: { type: "ARRAY", items: { type: "STRING" } },
            deadlineDays: { type: "NUMBER" },
            countdownLabel: { type: "STRING" },
            quoteAuthor: { type: "STRING" },
            quoteRole: { type: "STRING" },
            expandedText: { type: "STRING" },
            calculatorResultLabel: { type: "STRING" },
            calculatorCurrency: { type: "STRING" },
            calculatorBaseCost: { type: "NUMBER" },
            leadMagnetFileLabel: { type: "STRING" },
            items: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                  badge: { type: "STRING" },
                  tag: { type: "STRING" },
                  highlightStat: { type: "STRING" },
                  price: { type: "STRING" },
                  ctaLabel: { type: "STRING" },
                  ctaHref: { type: "STRING" },
                  author: { type: "STRING" },
                  role: { type: "STRING" },
                  company: { type: "STRING" },
                  metricValue: { type: "STRING" },
                  metricLabel: { type: "STRING" },
                  category: { type: "STRING" },
                  featured: { type: "BOOLEAN" },
                  svgPaths: { type: "ARRAY", items: { type: "STRING" } },
                  bullets: { type: "ARRAY", items: { type: "STRING" } },
                  date: { type: "STRING" },
                  readTime: { type: "STRING" },
                  status: { type: "STRING" },
                  minVal: { type: "NUMBER" },
                  maxVal: { type: "NUMBER" },
                  stepVal: { type: "NUMBER" },
                  defaultVal: { type: "NUMBER" },
                  unit: { type: "STRING" },
                  multiplier: { type: "NUMBER" },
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

    const { data } = await callGeminiJson<SectionAiPlan>({
      apiKey,
      body,
      timeoutMs: 20000,
      validate: (parsed) =>
        typeof parsed.title === "string" &&
        Array.isArray(parsed.items) &&
        (language === "ru" || !containsCyrillic(parsed)),
    });
    plan = data;
  }

  if (!plan) {
    plan = buildFallbackSectionPlan(
      prompt,
      templateType,
      language,
      displayMode,
    );
  }

  if (primaryCtaLabel && templateType === "cta") {
    plan.primaryButtonLabel = primaryCtaLabel;
  }
  if (primaryCtaHref && templateType === "cta") {
    plan.primaryButtonHref = primaryCtaHref;
  }

  const resolvedAnimPreset: SectionAnimPreset =
    animPreset ??
    (brief?.motionLevel && brief.motionLevel !== "none" ? "fade-up" : "none");

  const resolvedCountUp =
    typeof countUpStats === "boolean"
      ? countUpStats
      : Boolean(
          templateType === "stats" &&
          brief?.motionLevel &&
          brief.motionLevel !== "none",
        );

  const nodes: HtmlNode[] = buildSectionFromTemplates({
    plan,
    sectionType: templateType,
    layoutVariant,
    displayMode,
    theme: renderTheme,
    rootCssVars: "",
    anchorId: anchorId || templateType,
    surfaceTone,
    density,
    animPreset: resolvedAnimPreset,
    parallaxSpeed,
    hasBgImage,
    bgOverlayOpacity,
    countUpStats: resolvedCountUp,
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
