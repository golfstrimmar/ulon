export type WizardPhase = 1 | 2 | 3;

export interface PhaseMeta {
  id: WizardPhase;
  key: "build" | "refine" | "generate";
  label: string;
}

export const WIZARD_PHASES: PhaseMeta[] = [
  { id: 1, key: "build", label: "Setup & Fill" },
  { id: 2, key: "refine", label: "Refine" },
  { id: 3, key: "generate", label: "Generate" },
];