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
import { buildContentSectionFromTemplates } from "../ai/builders/content/contentSectionsPart2";
import type { SectionDisplayMode } from "../ai/builders/sections/sectionHelpers";
import type {
  ContentAiPlan,
  ContentBlockType,
  ContentContentBlockType,
  ContentDisplayMode,
} from "../ai/builders/content/contentTypes";
import type { CorporateWorkspaceBlockType } from "../ai/builders/corporate/corporateTypes";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  SiteBriefInput,
  SiteLanguage,
  VisualDensity,
} from "../generatePageArchitectureAction";
import { buildFallbackContentPlan } from "./contentFallbacks";

export type ContentWorkspaceBlockType =
  | ContentBlockType
  | CorporateWorkspaceBlockType;

export interface GenerateContentSectionParams {
  prompt: string;
  themeStyle?: string;
  themeMapping?: ThemeMapping;
  sectionType: ContentWorkspaceBlockType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: ContentDisplayMode | SectionDisplayMode | string;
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

const NATIVE_CONTENT_TYPES = new Set<string>([
  "docs-hero",
  "featured-editorial",
  "article-reader",
  "docs-sidebar-guide",
  "api-reference",
  "changelog-releases",
  "course-curriculum",
  "knowledge-categories",
  "author-dispatch",
  "newsletter-archive",
]);

const NATIVE_CORPORATE_TYPES = new Set<string>([
  "corp-hero",
  "about-mission",
  "portfolio-showcase",
  "client-impact",
  "practice-areas",
  "leadership",
  "awards-press",
  "careers-culture",
  "offices-contact",
]);

function buildContentSystemPrompt(language: SiteLanguage): string {
  const langRule =
    language === "ru"
      ? `1. Language: Write ALL visible prose fields strictly in clear, natural technical/editorial Russian (code identifiers, HTTP methods, URLs, and SemVer tags stay ASCII).`
      : `1. Language: ALWAYS write ALL visible fields strictly in English ONLY, regardless of the prompt language. Never output Cyrillic.`;

  return `You are a Principal Technical Writer, Editorial Director & Developer Advocate.
Output ONLY a valid JSON object matching the schema for the requested CONTENT / BLOG / DOCS SECTION TYPE.

RULES:
${langRule}
2. Domain Authenticity: Avoid marketing hype. Write crisp, concrete documentation, technical essays, API parameter specs, SemVer release notes, and syllabus modules tailored to the topic.
3. Items by sectionType & displayMode:
   - "docs-hero": eyebrow (e.g. "v2.4 Knowledge Hub"), date, readTime, title, subtitle, searchPlaceholder, quickTopics (4-5 short strings), codeSnippet (2-line CLI install command), primaryButtonLabel, secondaryButtonLabel, and 2 cover stories / dispatches in items (title, tag, readTime, description, ctaLabel, ctaHref).
   - "featured-editorial": 6 to 9 articles (aim for 9 if DISPLAY MODE is "articles-load-more") with category (reuse 3-4 consistent categories), date, readTime, author, title, description, ctaLabel.
   - "article-reader": author, role, date, readTime, calloutLabel, calloutText, pullQuote, and 3 to 5 chapters/prose sections in items (title = heading, readTime, description = rich paragraph, bullets = 2 takeaways).
   - "docs-sidebar-guide": breadcrumb (e.g. "Docs"), and 3 to 5 doc topics in items (title, category, calloutType "tip" | "warning" | "info", calloutText, description, codeSnippet, bullets = 2-3 numbered setup steps).
   - "api-reference": baseUrl, endpointMethod ("GET" | "POST" | "PUT" | "DELETE"), endpointPath, responseStatus ("200 OK"), responseJson (formatted JSON string), codeExamples (3 items for cURL, TypeScript, Python), and 4 to 5 request parameters or endpoints in items (title = param name or endpoint name, badge = type e.g. "string", tag = "required" | "optional", endpointMethod, endpointPath, codeSnippet, description).
   - "changelog-releases": 3 to 5 SemVer releases in items (badge = e.g. "v2.8.0", category = "Feature" | "Improvement" | "Fix" | "Breaking", date, title, description, bullets = 2 concise release notes).
   - "course-curriculum": totalDuration (e.g. "4 Modules · 6h 20m"), level, and 3 to 5 modules in items (badge = "Module 01", tag = "4 lessons · 55m", title, description, bullets = 2-3 lesson titles with duration).
   - "knowledge-categories": 4 to 6 help center categories or glossary terms in items (badge = e.g. "14 articles" or "A", title, description, bullets = 3 direct article titles).
   - "author-dispatch": 3 to 4 writers/editors or reader reviewers in items (author, title = same name, role, tag = specialty beat or company, badge = e.g. "42 articles", description = bio or reader review quote, ctaLabel).
   - "newsletter-archive": subscriberCount (e.g. "18,400+ readers"), formEmailLabel, formSubmitLabel, and 4 past issues in items (badge = "Issue #48", date, readTime, title, description).
4. Do NOT output HTML or CSS. Output ONLY valid JSON.`;
}

export async function generateContentSectionAction(
  params: GenerateContentSectionParams,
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

  if (NATIVE_CORPORATE_TYPES.has(sectionType)) {
    const { generateCorporateSectionAction } =
      await import("../corporate/generateCorporateSectionAction");
    return generateCorporateSectionAction({
      ...params,
      sectionType: sectionType as CorporateWorkspaceBlockType,
    });
  }

  if (!NATIVE_CONTENT_TYPES.has(sectionType)) {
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

  const contentType = sectionType as ContentContentBlockType;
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

  let plan: ContentAiPlan | null = null;

  if (apiKey) {
    const userInstruction = [
      `CONTENT / DOCS SECTION TYPE: ${contentType}`,
      `DISPLAY MODE: ${displayMode}`,
      `LAYOUT VARIANT: ${layoutVariant}`,
      `OUTPUT LANGUAGE: ${language === "ru" ? "Russian (Русский)" : "English ONLY"}`,
      `TONE: ${brief?.tone ?? "editorial"}`,
      brandName ? `PUBLICATION / PRODUCT NAME: ${brandName}` : "",
      brief?.usp?.trim() ? `KEY FOCUS / USP: ${brief.usp.trim()}` : "",
      brief?.audience?.trim() ? `TARGET READERS: ${brief.audience.trim()}` : "",
      focusAngle ? `SECTION FOCUS: ${focusAngle}` : "",
      `USER PROMPT: ${prompt}`,
    ]
      .filter(Boolean)
      .join("\n");

    const body = {
      contents: [{ role: "user", parts: [{ text: userInstruction }] }],
      systemInstruction: {
        parts: [{ text: buildContentSystemPrompt(language) }],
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
            primaryButtonLabel: { type: "STRING" },
            primaryButtonHref: { type: "STRING" },
            secondaryButtonLabel: { type: "STRING" },
            secondaryButtonHref: { type: "STRING" },
            searchPlaceholder: { type: "STRING" },
            quickTopics: { type: "ARRAY", items: { type: "STRING" } },
            codeSnippet: { type: "STRING" },
            breadcrumb: { type: "STRING" },
            author: { type: "STRING" },
            role: { type: "STRING" },
            date: { type: "STRING" },
            readTime: { type: "STRING" },
            calloutLabel: { type: "STRING" },
            calloutText: { type: "STRING" },
            pullQuote: { type: "STRING" },
            baseUrl: { type: "STRING" },
            endpointMethod: {
              type: "STRING",
              enum: ["GET", "POST", "PUT", "DELETE"],
            },
            endpointPath: { type: "STRING" },
            responseStatus: { type: "STRING" },
            responseJson: { type: "STRING" },
            codeExamples: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  lang: { type: "STRING" },
                  code: { type: "STRING" },
                },
                required: ["lang", "code"],
              },
            },
            totalDuration: { type: "STRING" },
            level: { type: "STRING" },
            subscriberCount: { type: "STRING" },
            formEmailLabel: { type: "STRING" },
            formSubmitLabel: { type: "STRING" },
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
                  date: { type: "STRING" },
                  readTime: { type: "STRING" },
                  author: { type: "STRING" },
                  role: { type: "STRING" },
                  calloutType: {
                    type: "STRING",
                    enum: ["info", "tip", "warning"],
                  },
                  calloutText: { type: "STRING" },
                  codeSnippet: { type: "STRING" },
                  endpointMethod: {
                    type: "STRING",
                    enum: ["GET", "POST", "PUT", "DELETE"],
                  },
                  endpointPath: { type: "STRING" },
                  bullets: { type: "ARRAY", items: { type: "STRING" } },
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

    const { data } = await callGeminiJson<ContentAiPlan>({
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
    plan = buildFallbackContentPlan(prompt, contentType, language, brandName);
  }

  if (contentType === "docs-hero") {
    if (primaryCtaLabel) plan.primaryButtonLabel = primaryCtaLabel;
    if (primaryCtaHref) plan.primaryButtonHref = primaryCtaHref;
    if (secondaryCtaLabel) plan.secondaryButtonLabel = secondaryCtaLabel;
    if (secondaryCtaHref) plan.secondaryButtonHref = secondaryCtaHref;
  }

  const resolvedAnimPreset: SectionAnimPreset =
    animPreset ??
    (brief?.motionLevel && brief.motionLevel !== "none" ? "fade-up" : "none");

  const nodes: HtmlNode[] = buildContentSectionFromTemplates({
    plan,
    sectionType: contentType,
    layoutVariant,
    displayMode: displayMode as ContentDisplayMode,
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
  });

  return {
    success: true,
    nodes,
    summary: plan.summary || "Content & Docs section generated",
  };
}