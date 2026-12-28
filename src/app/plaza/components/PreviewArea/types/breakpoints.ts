export type BreakpointId =
  | "full"
  | "2xl"
  | "xl"
  | "lg"
  | "md"
  | "sm"
  | "xs"
  | "xxs"
  | "custom";

export interface DevicePreset {
  id: string;
  name: string;
  width: number;
  height: number;
}

export const DEVICE_PRESETS: DevicePreset[] = [
  { id: "iphone-se", name: "iPhone SE", width: 375, height: 667 },
  { id: "iphone-14", name: "iPhone 14", width: 390, height: 844 },
  { id: "iphone-15-pro", name: "iPhone 15 Pro", width: 393, height: 852 },
  { id: "iphone-16-pro-max", name: "iPhone 16 Pro Max", width: 430, height: 932 },
  { id: "galaxy-s24", name: "Galaxy S24", width: 360, height: 780 },
  { id: "pixel-8", name: "Pixel 8", width: 412, height: 915 },
  { id: "ipad-mini", name: "iPad Mini", width: 768, height: 1024 },
  { id: "ipad-air", name: "iPad Air", width: 820, height: 1180 },
  { id: "macbook-air", name: "MacBook Air", width: 1440, height: 900 },
];

export interface BreakpointItem {
  id: BreakpointId;
  name: string;
  label: string;
  segment: string;
  width: number | "100%";
  height?: number;
  icon: string;
  tooltip: string;
  mediaQuery: string;
  tailwindPrefix?: string;
  deviceType: string;
  rotatedWidth?: number;
  rotatedHeight?: number;
}

/**
 * 🔹 Breakpoints strictly aligned with corridors from QUICK_BREAKPOINTS:
 * 2xl: ≥ 1536px          => preview viewport: 1536×900
 * xl:  1280px – 1535px   => preview viewport: 1366×768
 * lg:  1024px – 1279px   => preview viewport: 1152×768
 * md:  768px – 1023px    => preview viewport: 834×1112
 * sm:  640px – 767px     => preview viewport: 667×375
 * xs:  480px – 639px     => preview viewport: 540×844
 * xxs: ≤ 479px           => preview viewport: 375×667
 */
export const BREAKPOINTS: BreakpointItem[] = [
  {
    id: "full",
    name: "Full",
    label: "100%",
    segment: "100%",
    width: "100%",
    icon: "↔️",
    tooltip: "Full width (100%) — fluid responsive screen",
    mediaQuery: "Fluid (100%)",
    deviceType: "Fluid",
  },
  {
    id: "2xl",
    name: "2XL",
    label: "≥1536px",
    segment: "≥1536px",
    width: 1536,
    height: 900,
    icon: "🖥️",
    tooltip: "Отрезок 2XL: от 1536px и выше (большие мониторы)",
    mediaQuery: "(min-width: 1536px)",
    tailwindPrefix: "2xl:",
    deviceType: "Desktop HD",
  },
  {
    id: "xl",
    name: "XL",
    label: "1280–1535px",
    segment: "1280–1535px",
    width: 1366,
    height: 768,
    icon: "💻",
    tooltip: "Отрезок XL: от 1280px до 1535px (ноутбуки и десктопы)",
    mediaQuery: "(min-width: 1280px) and (max-width: 1535px)",
    tailwindPrefix: "xl:",
    deviceType: "Desktop / Laptop",
  },
  {
    id: "lg",
    name: "LG",
    label: "1024–1279px",
    segment: "1024–1279px",
    width: 1152,
    height: 768,
    icon: "💻",
    tooltip: "Отрезок LG: от 1024px до 1279px (ультрабуки / планшеты ландшафт)",
    mediaQuery: "(min-width: 1024px) and (max-width: 1279px)",
    tailwindPrefix: "lg:",
    deviceType: "Laptop / Tablet",
    rotatedWidth: 768,
    rotatedHeight: 1024,
  },
  {
    id: "md",
    name: "MD",
    label: "768–1023px",
    segment: "768–1023px",
    width: 834,
    height: 1112,
    icon: "📟",
    tooltip: "Отрезок MD: от 768px до 1023px (планшеты портрет)",
    mediaQuery: "(min-width: 768px) and (max-width: 1023px)",
    tailwindPrefix: "md:",
    deviceType: "Tablet",
    rotatedWidth: 1024,
    rotatedHeight: 768,
  },
  {
    id: "sm",
    name: "SM",
    label: "640–767px",
    segment: "640–767px",
    width: 667,
    height: 375,
    icon: "📱",
    tooltip: "Отрезок SM: от 640px до 767px (большие смартфоны ландшафт)",
    mediaQuery: "(min-width: 640px) and (max-width: 767px)",
    tailwindPrefix: "sm:",
    deviceType: "Mobile L",
    rotatedWidth: 375,
    rotatedHeight: 667,
  },
  {
    id: "xs",
    name: "XS",
    label: "480–639px",
    segment: "480–639px",
    width: 540,
    height: 844,
    icon: "📱",
    tooltip: "Отрезок XS: от 480px до 639px (смартфоны портрет)",
    mediaQuery: "(min-width: 480px) and (max-width: 639px)",
    tailwindPrefix: "base",
    deviceType: "Mobile",
    rotatedWidth: 640,
    rotatedHeight: 360,
  },
  {
    id: "xxs",
    name: "XXS",
    label: "≤479px",
    segment: "≤479px",
    width: 375,
    height: 667,
    icon: "📱",
    tooltip: "Отрезок XXS: от 0 до 479px (малые экраны / iPhone SE)",
    mediaQuery: "(max-width: 479px)",
    tailwindPrefix: "base",
    deviceType: "Mobile S",
    rotatedWidth: 480,
    rotatedHeight: 320,
  },
];