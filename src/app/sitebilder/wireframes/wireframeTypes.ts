import type {
  SectionDisplayMode,
  SectionLayoutVariant,
} from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { FooterBuilderOptions } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type { LandingBlockType } from "../aiSiteBuilderPresets";

export interface WireframeRenderProps {
  type: LandingBlockType;
  layoutVariant: SectionLayoutVariant;
  displayMode: SectionDisplayMode;
  heroAsSlider: boolean;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  accent: string;
  accentSoft: string;
  strokeAccent: string;
  block: string;
  muted: string;
  line: string;
  frameStroke: string;
}
