export interface PseudoItem {
  selector: string;
  label: string;
  category: "elements" | "states" | "tree" | "forms";
  defaultSnippet: string;
}

export const PSEUDO_LIBRARY: PseudoItem[] = [
  // ─── 2. ИНТЕРАКТИВНЫЕ СОСТОЯНИЯ (STATES) ────────────────────────────────────
  {
    selector: "&:hover",
    label: "&:hover (on hover)",
    category: "states",
    defaultSnippet: `&:hover {\n  \n}`,
  },
  {
    selector: "&:active",
    label: "&:active (on press/click)",
    category: "states",
    defaultSnippet: `&:active {\n  transform: scale(0.98);\n}`,
  },
  {
    selector: "&:focus",
    label: "&:focus (focused)",
    category: "states",
    defaultSnippet: `&:focus {\n  outline: 2px solid #6366f1;\n  outline-offset: 2px;\n}`,
  },
  {
    selector: "&:focus-visible",
    label: "&:focus-visible (keyboard focus)",
    category: "states",
    defaultSnippet: `&:focus-visible {\n  outline: 2px solid #6366f1;\n}`,
  },
  {
    selector: "&:focus-within",
    label: "&:focus-within (focus inside container)",
    category: "states",
    defaultSnippet: `&:focus-within {\n  border-color: #6366f1;\n}`,
  },
  {
    selector: "&:visited",
    label: "&:visited (visited link)",
    category: "states",
    defaultSnippet: `&:visited {\n  color: #a855f7;\n}`,
  },
  {
    selector: "&:target",
    label: "&:target (anchor target)",
    category: "states",
    defaultSnippet: `&:target {\n  animation: highlight 1s ease;\n}`,
  },
  // ─── 1. ПСЕВДОЭЛЕМЕНТЫ ────────────────────────────────────────────────────────
  {
    selector: "&:before",
    label: "&:before (left center)",
    category: "elements",
    defaultSnippet: `&:before {\n  content: "";\n  position: absolute;\n  top: 50%;\n  left: 0;\n  transform: translate(0, -50%);\n}`,
  },
  {
    selector: "&:after",
    label: "&:after (right center)",
    category: "elements",
    defaultSnippet: `&:after {\n  content: "";\n  position: absolute;\n  top: 50%;\n  right: 0;\n  transform: translate(0, -50%);\n}`,
  },
  {
    selector: "&::placeholder",
    label: "&::placeholder (placeholder text)",
    category: "elements",
    defaultSnippet: `&::placeholder {\n  color: #71717a;\n  opacity: 1;\n}`,
  },
  {
    selector: "&::selection",
    label: "&::selection (text selection)",
    category: "elements",
    defaultSnippet: `&::selection {\n  background-color: #6366f1;\n  color: #ffffff;\n}`,
  },
  {
    selector: "&::marker",
    label: "&::marker (list item marker)",
    category: "elements",
    defaultSnippet: `&::marker {\n  color: #6366f1;\n}`,
  },
  {
    selector: "&::first-letter",
    label: "&::first-letter (drop cap)",
    category: "elements",
    defaultSnippet: `&::first-letter {\n  font-size: 1.5em;\n  font-weight: bold;\n}`,
  },
  {
    selector: "&::first-line",
    label: "&::first-line (first line)",
    category: "elements",
    defaultSnippet: `&::first-line {\n  font-weight: 600;\n}`,
  },
  {
    selector: "&::backdrop",
    label: "&::backdrop (dialog/modal backdrop)",
    category: "elements",
    defaultSnippet: `&::backdrop {\n  background-color: rgba(0, 0, 0, 0.7);\n  backdrop-filter: blur(4px);\n}`,
  },
  {
    selector: "&::-webkit-scrollbar",
    label: "&::-webkit-scrollbar (scrollbar)",
    category: "elements",
    defaultSnippet: `&::-webkit-scrollbar {\n  width: 6px;\n  height: 6px;\n}`,
  },
  {
    selector: "&::-webkit-scrollbar-thumb",
    label: "&::-webkit-scrollbar-thumb (scrollbar thumb)",
    category: "elements",
    defaultSnippet: `&::-webkit-scrollbar-thumb {\n  background-color: #3f3f46;\n  border-radius: 4px;\n}`,
  },

  // ─── 3. СТРУКТУРНЫЕ ПСЕВДОКЛАССЫ (TREE) ────────────────────────────────────
  {
    selector: "&:first-child",
    label: "&:first-child (first child)",
    category: "tree",
    defaultSnippet: `&:first-child {\n  margin-top: 0;\n}`,
  },
  {
    selector: "&:last-child",
    label: "&:last-child (last child)",
    category: "tree",
    defaultSnippet: `&:last-child {\n  margin-bottom: 0;\n}`,
  },
  {
    selector: "&:only-child",
    label: "&:only-child (only child)",
    category: "tree",
    defaultSnippet: `&:only-child {\n  margin: 0;\n}`,
  },
  {
    selector: "&:nth-child(2)",
    label: "&:nth-child(2) (second child)",
    category: "tree",
    defaultSnippet: `&:nth-child(2) {\n  \n}`,
  },
  {
    selector: "&:nth-child(odd)",
    label: "&:nth-child(odd) (odd 1, 3, 5...)",
    category: "tree",
    defaultSnippet: `&:nth-child(odd) {\n  background-color: rgba(255, 255, 255, 0.02);\n}`,
  },
  {
    selector: "&:nth-child(even)",
    label: "&:nth-child(even) (even 2, 4, 6...)",
    category: "tree",
    defaultSnippet: `&:nth-child(even) {\n  background-color: rgba(255, 255, 255, 0.05);\n}`,
  },
  {
    selector: "&:first-of-type",
    label: "&:first-of-type (first of type)",
    category: "tree",
    defaultSnippet: `&:first-of-type {\n  \n}`,
  },
  {
    selector: "&:last-of-type",
    label: "&:last-of-type (last of type)",
    category: "tree",
    defaultSnippet: `&:last-of-type {\n  \n}`,
  },
  {
    selector: "&:nth-of-type(odd)",
    label: "&:nth-of-type(odd) (odd of type)",
    category: "tree",
    defaultSnippet: `&:nth-of-type(odd) {\n  \n}`,
  },
  {
    selector: "&:nth-of-type(even)",
    label: "&:nth-of-type(even) (even of type)",
    category: "tree",
    defaultSnippet: `&:nth-of-type(even) {\n  \n}`,
  },
  {
    selector: "&:empty",
    label: "&:empty (empty without content)",
    category: "tree",
    defaultSnippet: `&:empty {\n  display: none;\n}`,
  },
  {
    selector: "&:not(:last-child)",
    label: "&:not(:last-child) (all except last)",
    category: "tree",
    defaultSnippet: `&:not(:last-child) {\n  margin-bottom: 8px;\n}`,
  },
  {
    selector: "&:not(:first-child)",
    label: "&:not(:first-child) (all except first)",
    category: "tree",
    defaultSnippet: `&:not(:first-child) {\n  margin-top: 8px;\n}`,
  },

  // ─── 4. ФОРМЫ И УСЛОВИЯ (FORMS) ─────────────────────────────────────────────
  {
    selector: "&:disabled",
    label: "&:disabled (disabled element)",
    category: "forms",
    defaultSnippet: `&:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}`,
  },
  {
    selector: "&:enabled",
    label: "&:enabled (enabled element)",
    category: "forms",
    defaultSnippet: `&:enabled {\n  cursor: pointer;\n}`,
  },
  {
    selector: "&:checked",
    label: "&:checked (checked checkbox/radio)",
    category: "forms",
    defaultSnippet: `&:checked {\n  border-color: #6366f1;\n}`,
  },
  {
    selector: "&:required",
    label: "&:required (required field)",
    category: "forms",
    defaultSnippet: `&:required {\n  \n}`,
  },
  {
    selector: "&:valid",
    label: "&:valid (valid field)",
    category: "forms",
    defaultSnippet: `&:valid {\n  border-color: #10b981;\n}`,
  },
  {
    selector: "&:invalid",
    label: "&:invalid (invalid with error)",
    category: "forms",
    defaultSnippet: `&:invalid {\n  border-color: #ef4444;\n}`,
  },
  {
    selector: "&:read-only",
    label: "&:read-only (read-only)",
    category: "forms",
    defaultSnippet: `&:read-only {\n  background-color: #18181b;\n}`,
  },
  {
    selector: "&:placeholder-shown",
    label: "&:placeholder-shown (placeholder visible)",
    category: "forms",
    defaultSnippet: `&:placeholder-shown {\n  border-color: #27272a;\n}`,
  },
];

export const CATEGORY_LABELS: Record<PseudoItem["category"], string> = {
  elements: "Pseudo-elements (::before, ::after...)",
  states: "States (:hover, :active, :focus...)",
  tree: "Structure (:first-child, :last-child, :nth-child...)",
  forms: "Forms (:disabled, :checked, :invalid...)",
};

/**
 * Извлекает все псевдоселекторы, присутствующие в SCSS коде класса
 */
export function extractExistingPseudoSelectors(scssText: string): string[] {
  if (!scssText) return [];
  const found = new Set<string>();
  const regex = /(?:^|\n)\s*(&[:a-zA-Z0-9_()-]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(scssText)) !== null) {
    found.add(match[1]);
  }
  return Array.from(found);
}
