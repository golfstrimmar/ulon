export type FooterLayoutMode =
  | "columns"
  | "cta-top"
  | "compact"
  | "centered-editorial"
  | "split-asymmetric"
  | "bento-cards";
export type FooterNewsletterMode = "none" | "email-inline" | "cta-button";

export interface FooterBuilderOptions {
  layoutMode: FooterLayoutMode;
  includeLogo: boolean;
  includeDescription: boolean;
  menuColumnsCount: 0 | 2 | 3 | 4;
  newsletterMode: FooterNewsletterMode;
  includeNewsletterConsent: boolean;
  includePhone: boolean;
  includeEmail: boolean;
  includeAddress: boolean;
  includeWorkingHours: boolean;
  includeSocials: boolean;
  includeLanguageSwitcher: boolean;
  includeLegalLinks: boolean;
  includeCopyright: boolean;
  includeBackToTop: boolean;
  darkSurface: boolean;
}

export const DEFAULT_FOOTER_OPTIONS: FooterBuilderOptions = {
  layoutMode: "columns",
  includeLogo: true,
  includeDescription: true,
  menuColumnsCount: 3,
  newsletterMode: "email-inline",
  includeNewsletterConsent: false,
  includePhone: true,
  includeEmail: true,
  includeAddress: false,
  includeWorkingHours: false,
  includeSocials: true,
  includeLanguageSwitcher: false,
  includeLegalLinks: true,
  includeCopyright: true,
  includeBackToTop: true,
  darkSurface: false,
};

export interface FooterLinkPlan {
  label: string;
  href: string;
}

export interface FooterColumnPlan {
  title: string;
  links: FooterLinkPlan[];
}

export interface FooterAiPlan {
  summary: string;
  brandName: string;
  logoSvgPaths: string[];
  description: string;
  columns: FooterColumnPlan[];
  newsletterTitle: string;
  newsletterSubtitle: string;
  newsletterPlaceholder: string;
  newsletterButtonLabel: string;
  newsletterConsentText: string;
  ctaButtonLabel: string;
  ctaButtonHref: string;
  phone: string;
  email: string;
  address: string;
  workingHours: string;
  languages: string[];
  copyright: string;
  legalLinks: FooterLinkPlan[];
  backToTopLabel: string;
}
