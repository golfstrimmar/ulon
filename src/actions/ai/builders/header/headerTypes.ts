export type HeaderSearchMode = "none" | "small" | "full";
export type HeaderLayoutMode = "single-row" | "two-row";
export type HeaderArrangement =
  | "classic"
  | "menu-left"
  | "centered-logo"
  | "floating-pill"
  | "minimal-drawer";

export interface HeaderBuilderOptions {
  includeLogo: boolean;
  includeMenu: boolean;
  cascadingMenu: boolean;
  buttonsCount: 0 | 1 | 2;
  searchType: HeaderSearchMode;
  includePhone: boolean;
  includeEmail: boolean;
  includeAddress: boolean;
  includeLanguageSwitcher: boolean;
  includeSocials: boolean;
  layoutMode: HeaderLayoutMode;
  arrangement: HeaderArrangement;
  sticky: boolean;
}

export const DEFAULT_HEADER_OPTIONS: HeaderBuilderOptions = {
  includeLogo: true,
  includeMenu: true,
  cascadingMenu: true,
  buttonsCount: 1,
  searchType: "small",
  includePhone: false,
  includeEmail: false,
  includeAddress: false,
  includeLanguageSwitcher: false,
  includeSocials: false,
  layoutMode: "single-row",
  arrangement: "classic",
  sticky: false,
};

export interface HeaderMenuChildItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export interface HeaderMenuItemPlan {
  label: string;
  href: string;
  isActive?: boolean;
  children?: HeaderMenuChildItem[];
}

export interface HeaderButtonPlan {
  label: string;
  variant: "primary" | "outline" | "ghost";
  href?: string;
}

export interface HeaderAiPlan {
  summary: string;
  brandName: string;
  logoSvgPaths: string[];
  menuItems: HeaderMenuItemPlan[];
  buttons: HeaderButtonPlan[];
  searchPlaceholder: string;
  phone: string;
  email: string;
  address: string;
  languages: string[];
  styleTweaks?: {
    headerBg?: string;
    headerShadow?: string;
    buttonRadiusPx?: number;
    menuGapPx?: number;
  };
}
