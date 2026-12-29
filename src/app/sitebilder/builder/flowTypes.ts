export type WizardPhase = 1 | 2 | 3 | 4 | 5;

export interface PhaseMeta {
  id: WizardPhase;
  key: "skeleton" | "theme" | "fill" | "refine" | "generate";
  label: string;
}

export const WIZARD_PHASES: PhaseMeta[] = [
  { id: 1, key: "skeleton", label: "Каркас" },
  { id: 2, key: "theme", label: "Тематика" },
  { id: 3, key: "fill", label: "Наполнение" },
  { id: 4, key: "refine", label: "Доводка" },
  { id: 5, key: "generate", label: "Запуск" },
];