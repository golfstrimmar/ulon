export type WizardPhase = 1 | 2 | 3 | 4 | 5 | 6;

export interface PhaseMeta {
  id: WizardPhase;
  key: "skeleton" | "theme" | "customize" | "fill" | "refine" | "generate";
  label: string;
}

export const WIZARD_PHASES: PhaseMeta[] = [
  { id: 1, key: "skeleton", label: "Скелетон" },
  { id: 2, key: "theme", label: "Тематика" },
  { id: 3, key: "customize", label: "Настройка" },
  { id: 4, key: "fill", label: "Наполнение" },
  { id: 5, key: "refine", label: "Доводка" },
  { id: 6, key: "generate", label: "Запуск" },
];