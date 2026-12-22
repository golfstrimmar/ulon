import type { HtmlNode } from "@/types/HtmlNode";

export type { HtmlNode };

export interface ThemeConfig {
  id: string;
  name: string;
  colors: Record<string, string>;
  typography: Record<string, string>;
  shape: Record<string, string>;
}

export interface PresetFolderInfo {
  name: string;
  files: string[];
}

export type TokenCategory =
  | "color"
  | "font"
  | "fontSize"
  | "lineHeight"
  | "radius"
  | "borderWidth"
  | "shadow";

export type TokenScope = "root" | "button";

export interface ThemeTokenEntry {
  key: string;
  cssVar: string;
  rawValue: string;
  fallback: string;
  normalized: string;
  category: TokenCategory;
}

export type MappingConfidence = "exact" | "guessed" | "none";

export interface MappingPlanItem {
  id: string;
  scope: TokenScope;
  category: TokenCategory;
  isHover: boolean;
  originalValue: string;
  normalizedValue: string;
  properties: string[];
  suggestedLocalVar: string | null;
  suggestedCssVar: string | null;
  confidence: MappingConfidence;
}

export interface MappingOverrideEntry {
  localVar?: string | null;
  cssVar?: string | null;
}

export interface MappingChange {
  property: string;
  from: string;
  to: string;
}
