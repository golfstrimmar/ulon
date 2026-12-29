export type WizardPhase = 1 | 2 | 3 | 4;

export interface PhaseMeta {
  id: WizardPhase;
  key: "customize" | "fill" | "refine" | "generate";
  label: string;
}

export const WIZARD_PHASES: PhaseMeta[] = [
  { id: 1, key: "customize", label: "Setup" },
  { id: 2, key: "fill", label: "Fill" },
  { id: 3, key: "refine", label: "Refine" },
  { id: 4, key: "generate", label: "Generate" },
];
