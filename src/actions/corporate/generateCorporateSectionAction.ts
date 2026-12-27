"use server";

import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  generateAiSectionAction,
  type GenerateSiteResult,
  type SectionLayoutVariant,
  type SectionType,
} from "../generateAiSiteAction";
import {
  type CanvasTokens,
  containsCyrillic,
  resolveThemeProxy,
} from "../ai/themeTokens";
import { callGeminiJson, loadServerThemeMapping } from "../ai/geminiClient";
import {
  DEFAULT_HEADER_OPTIONS,
  type HeaderBuilderOptions,
} from "../ai/builders/header/headerTemplateBuilder";
import {
  DEFAULT_FOOTER_OPTIONS,
  type FooterBuilderOptions,
} from "../ai/builders/footer/footerTemplateBuilder";
import { buildCorporateSectionFromTemplates } from "../ai/builders/corporate/corporateSectionsPart2";
import type { SectionDisplayMode } from "../ai/builders/sections/sectionHelpers";
import type {
  CorporateAiPlan,
  CorporateContentBlockType,
  CorporateDisplayMode,
  CorporateWorkspaceBlockType,
} from "../ai/builders/corporate/corporateTypes";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  SiteBriefInput,
  SiteLanguage,
  VisualDensity,
} from "../generatePageArchitectureAction";
import { buildFallbackCorporatePlan } from "./corporateFallbacks";

export interface GenerateCorporateSectionParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  sectionType: CorporateWorkspaceBlockType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: CorporateDisplayMode | SectionDisplayMode;
  heroAsSlider?: boolean;
  sectionIndex?: number;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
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
  navLinks?: Array<{ label: string; href: string }>;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
}

const NATIVE_CORPORATE_TYPES = new Set<string>([
  "header",
  "corp-hero",
  "about-mission",
  "portfolio-showcase",
  "client-impact",
  "practice-areas",
  "leadership",
  "awards-press",
  "careers-culture",
  "offices-contact",
  "footer",
]);

function buildCorporateSystemPrompt(language: SiteLanguage): string {
  const langRule =
    language === "ru"
      ? `1. Language: Write ALL visible text fields strictly in authoritative, clear executive Russian (company/product names may stay Latin).`
      : `1. Language: ALWAYS write ALL visible text fields strictly in English ONLY, regardless of the prompt language. Never output Cyrillic.`;

  return `You are a Principal Brand Strategist & Corporate Copywriter specializing in corporate websites, agencies, consultancies, and studios.
Output ONLY a valid JSON object matching the schema for the requested CORPORATE SECTION TYPE.

RULES:
${langRule}
2. Authority & Specificity: Avoid startup hype or generic clichés. Write grounded, credible B2B/agency copy with concrete years, client names, deliverables, and measurable outcomes.
3. Items by sectionType:
   - "corp-hero": eyebrow, foundedYear (e.g. "2016"), headquarters (e.g. "Berlin · Zurich"), title, subtitle, primaryButtonLabel, secondaryButtonLabel, 3 highlights ({ value, label }), and 1 featured case study in items (title, client, tag, metricValue, description).
   - "about-mission": narrative (2-3 crisp sentences about the company philosophy), foundedYear, headquarters, and 4 items (badge "01".."04", year if timeline, title, description).
   - "portfolio-showcase": 4 to 6 case studies with title, client, category (reuse 2-3 consistent industries), year, metricValue (e.g. "+64% Activation"), description, and 3 deliverables.
   - "client-impact": 4 to 6 enterprise client engagements with client, title, metricValue (e.g. "4.9★ CSAT"), tag, description.
   - "practice-areas": 3 to 4 consulting/service practices with badge ("01 · Strategy"), title, description, 3 deliverables, ctaLabel.
   - "leadership": 3 to 4 partners/executives with author, title (same name), role, credentials (e.g. "14 yrs Strategy"), description.
   - "awards-press": 4 recognitions or press mentions with client (issuer/publication e.g. "Awwwards", "Clutch"), year ("2025" or "Certified"), title, description.
   - "careers-culture": 3 to 4 open roles or culture pillars with title, department, location, employmentType, description, badge, ctaLabel.
   - "offices-contact": 2 to 3 global office locations in items (title, location, badge e.g. "HQ", description = street address + phone), plus contactEmail, contactPhone, rfpNote, primaryButtonLabel.
4. Do NOT output HTML, CSS, or external URLs. Output ONLY valid JSON.`;
}

export async function generateCorporateSectionAction(
  params: GenerateCorporateSectionParams,
): Promise<GenerateSiteResult> {
  const {
    prompt,
    themeStyle,
    themeMapping,
    sectionType,
    layoutVariant = "auto",
    displayMode = "default",
    heroAsSlider,
    sectionIndex = 1,
    headerOptions,
    footerOptions,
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
    navLinks,
    primaryCtaLabel,
    primaryCtaHref,
    secondaryCtaLabel,
    secondaryCtaHref,
  } = params;

  const language: SiteLanguage = brief?.language === "ru" ? "ru" : "en";

  if (sectionType === "header") {
    const { generateAiHeaderAction } =
      await import("../generateAiHeaderAction");
    return generateAiHeaderAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      headerOptions: headerOptions ?? DEFAULT_HEADER_OPTIONS,
      language,
      tone: brief?.tone ?? "editorial",
      brandName,
      navLinks,
      primaryCtaLabel,
      primaryCtaHref,
      anchorId: anchorId || "top",
    });
  }

  if (sectionType === "footer") {
    const { generateAiFooterAction } =
      await import("../generateAiFooterAction");
    return generateAiFooterAction({
      prompt,
      themeStyle,
      themeMapping,
      canvasTokens,
      isolatePalette,
      footerOptions: footerOptions ?? DEFAULT_FOOTER_OPTIONS,
      language,
      tone: brief?.tone ?? "editorial",
      brandName,
      navLinks,
      anchorId: anchorId || "footer",
    });
  }

  // Делегация для секций, прихваченных из Landing Page
  if (!NATIVE_CORPORATE_TYPES.has(sectionType)) {
    if (sectionType === "hero") {
      const { generateAiHeroAction } = await import("../generateAiHeroAction");
      return generateAiHeroAction({
        prompt,
        themeStyle,
        themeMapping,
        layoutVariant,
        heroAsSlider,
        canvasTokens,
        isolatePalette,
        brief,
        anchorId: anchorId || "hero",
        surfaceTone,
        density,
        animPreset,
        parallaxSpeed,
        hasBgImage,
        bgOverlayOpacity,
        countUpStats,
        primaryCtaLabel,
        primaryCtaHref,
        secondaryCtaLabel,
        secondaryCtaHref,
      });
    }

    return generateAiSectionAction({
      prompt,
      themeStyle,
      themeMapping,
      sectionType: sectionType as SectionType,
      layoutVariant,
      displayMode: displayMode as SectionDisplayMode,
      canvasTokens,
      isolatePalette,
      brief,
      anchorId,
      surfaceTone,
      density,
      animPreset,
      parallaxSpeed,
      hasBgImage,
      bgOverlayOpacity,
      countUpStats,
      focusAngle,
      brandName,
      primaryCtaLabel,
      primaryCtaHref,
    });
  }

  const contentType = sectionType as CorporateContentBlockType;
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

  let plan: CorporateAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `CORPORATE SECTION TYPE: ${contentType}`,
      `DISPLAY MODE: ${displayMode}`,
      `LAYOUT VARIANT: ${layoutVariant}`,
      `OUTPUT LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
      `TONE: ${brief?.tone ?? "editorial"}`,
      brandName ? `COMPANY / STUDIO NAME: ${brandName}` : "",
      brief?.usp?.trim() ? `POSITIONING / USP: ${brief.usp.trim()}` : "",
      brief?.audience?.trim() ? `TARGET CLIENTS: ${brief.audience.trim()}` : "",
      focusAngle ? `SECTION FOCUS: ${focusAngle}` : "",
      `USER PROMPT: ${prompt}`,
    ]
      .filter(Boolean)
      .join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: {
        parts: [{ text: buildCorporateSystemPrompt(language) }],
      },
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
            narrative: { type: "STRING" },
            foundedYear: { type: "STRING" },
            headquarters: { type: "STRING" },
            primaryButtonLabel: { type: "STRING" },
            primaryButtonHref: { type: "STRING" },
            secondaryButtonLabel: { type: "STRING" },
            secondaryButtonHref: { type: "STRING" },
            contactEmail: { type: "STRING" },
            contactPhone: { type: "STRING" },
            rfpNote: { type: "STRING" },
            highlights: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  value: { type: "STRING" },
                  label: { type: "STRING" },
                },
                required: ["value", "label"],
              },
            },
            items: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                  badge: { type: "STRING" },
                  tag: { type: "STRING" },
                  category: { type: "STRING" },
                  metricValue: { type: "STRING" },
                  year: { type: "STRING" },
                  client: { type: "STRING" },
                  location: { type: "STRING" },
                  department: { type: "STRING" },
                  employmentType: { type: "STRING" },
                  deliverables: { type: "ARRAY", items: { type: "STRING" } },
                  author: { type: "STRING" },
                  role: { type: "STRING" },
                  credentials: { type: "STRING" },
                  ctaLabel: { type: "STRING" },
                  ctaHref: { type: "STRING" },
                  svgPaths: { type: "ARRAY", items: { type: "STRING" } },
                },
                required: ["title", "description"],
              },
            },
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

    const { data } = await callGeminiJson<CorporateAiPlan>({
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
    plan = buildFallbackCorporatePlan(prompt, contentType, language, brandName);
  }

  if (contentType === "corp-hero") {
    if (primaryCtaLabel) plan.primaryButtonLabel = primaryCtaLabel;
    if (primaryCtaHref) plan.primaryButtonHref = primaryCtaHref;
    if (secondaryCtaLabel) plan.secondaryButtonLabel = secondaryCtaLabel;
    if (secondaryCtaHref) plan.secondaryButtonHref = secondaryCtaHref;
  }

  const resolvedAnimPreset: SectionAnimPreset =
    animPreset ??
    (brief?.motionLevel && brief.motionLevel !== "none" ? "fade-up" : "none");

  const resolvedCountUp =
    typeof countUpStats === "boolean"
      ? countUpStats
      : Boolean(
          contentType === "corp-hero" &&
          brief?.motionLevel &&
          brief.motionLevel !== "none",
        );

  const nodes: HtmlNode[] = buildCorporateSectionFromTemplates({
    plan,
    sectionType: contentType,
    layoutVariant,
    displayMode,
    sectionIndex,
    theme: renderTheme,
    rootCssVars: "",
    anchorId: anchorId || contentType,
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
    summary: plan.summary || "Corporate section generated",
  };
}
