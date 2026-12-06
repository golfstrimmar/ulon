export interface PresetChip {
  label: string;
  prompt: string;
}

export interface ThemeOption {
  id: string;
  name: string;
  desc: string;
}

export const PRESET_CHIPS: PresetChip[] = [
  {
    label: "💈 Barbershop",
    prompt:
      "Stylish bold landing page for a barbershop: classic haircuts, beard grooming, pricing, barbers, client reviews, and an online booking form.",
  },
  {
    label: "🏋️ Fitness Club",
    prompt:
      "Modern premium fitness club landing page: workout programs, membership plans with tabs, trainers, FAQ, and a trial session signup form.",
  },
  {
    label: "☕ Coffee Shop",
    prompt:
      "Cozy coffee shop and roastery website: signature drinks, fresh pastries, coffee bean varieties, atmosphere, guest reviews, and table reservation.",
  },
  {
    label: "💻 SaaS / IT",
    prompt:
      "High-converting landing page for a B2B SaaS automation platform: key features, pricing plans (Start, Pro, Enterprise), customer testimonials, FAQ, and demo access.",
  },
  {
    label: "🚗 Auto Service",
    prompt:
      "Reliable auto repair and detailing center landing page: service list, maintenance pricing, warranties, car owner reviews, and diagnostic booking.",
  },
];

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "emerald",
    name: "🌿 Emerald Eco",
    desc: "Fresh palette: mint background, emerald accent #10b981, and deep forest green",
  },
  {
    id: "dark",
    name: "🌙 Dark Premium",
    desc: "Deep dark background #090d16 with golden-amber accent #f59e0b",
  },
  {
    id: "light-blue",
    name: "💎 Light Business",
    desc: "Crisp white background, graphite text, and sapphire accent #2563eb",
  },
  {
    id: "purple",
    name: "⚡ Neon Purple",
    desc: "Dark style #09090b with purple neon #8b5cf6",
  },
  {
    id: "warm-orange",
    name: "🍂 Warm Craft",
    desc: "Warm background, coffee headings, and terracotta accent #ea580c",
  },
  {
    id: "auto",
    name: "✨ Auto (by topic)",
    desc: "AI automatically picks colors matching your business domain",
  },
];
