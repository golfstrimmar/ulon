export interface TagTheme {
  dot: string;
  badge: string;
}

const SECTION_TAGS = new Set([
  "section",
  "header",
  "footer",
  "main",
  "article",
  "aside",
  "nav",
]);
const LIST_TAGS = new Set(["ul", "ol", "li"]);
const INLINE_TEXT_TAGS = new Set(["span", "strong", "em", "b", "small"]);
const MEDIA_TAGS = new Set(["img", "picture", "video"]);
const ICON_TAGS = new Set(["i", "svg", "path"]);
const FORM_TAGS = new Set(["form", "input", "textarea", "select", "label"]);

export function getPastelTagTheme(rawTag?: string): TagTheme {
  const tag = (rawTag || "").trim().toLowerCase();

  if (SECTION_TAGS.has(tag)) {
    return {
      dot: "bg-amber-200/85 border-amber-100/50",
      badge: "bg-amber-200/10 border-amber-200/35 text-amber-200/90",
    };
  }
  if (tag === "div") {
    return {
      dot: "bg-indigo-200/85 border-indigo-100/50",
      badge: "bg-indigo-200/10 border-indigo-200/35 text-indigo-200/90",
    };
  }
  if (LIST_TAGS.has(tag)) {
    return {
      dot: "bg-teal-200/85 border-teal-100/50",
      badge: "bg-teal-200/10 border-teal-200/35 text-teal-200/90",
    };
  }
  if (/^h[1-6]$/.test(tag)) {
    return {
      dot: "bg-rose-200/85 border-rose-100/50",
      badge: "bg-rose-200/10 border-rose-200/35 text-rose-200/90",
    };
  }
  if (tag === "p") {
    return {
      dot: "bg-emerald-200/85 border-emerald-100/50",
      badge: "bg-emerald-200/10 border-emerald-200/35 text-emerald-200/90",
    };
  }
  if (INLINE_TEXT_TAGS.has(tag)) {
    return {
      dot: "bg-yellow-200/80 border-yellow-100/50",
      badge: "bg-yellow-200/10 border-yellow-200/35 text-yellow-200/90",
    };
  }
  if (tag === "a") {
    return {
      dot: "bg-sky-200/85 border-sky-100/50",
      badge: "bg-sky-200/10 border-sky-200/35 text-sky-200/90",
    };
  }
  if (tag === "button") {
    return {
      dot: "bg-purple-200/85 border-purple-100/50",
      badge: "bg-purple-200/10 border-purple-200/35 text-purple-200/90",
    };
  }
  if (MEDIA_TAGS.has(tag)) {
    return {
      dot: "bg-cyan-200/85 border-cyan-100/50",
      badge: "bg-cyan-200/10 border-cyan-200/35 text-cyan-200/90",
    };
  }
  if (ICON_TAGS.has(tag)) {
    return {
      dot: "bg-fuchsia-200/80 border-fuchsia-100/50",
      badge: "bg-fuchsia-200/10 border-fuchsia-200/35 text-fuchsia-200/90",
    };
  }
  if (FORM_TAGS.has(tag)) {
    return {
      dot: "bg-orange-200/85 border-orange-100/50",
      badge: "bg-orange-200/10 border-orange-200/35 text-orange-200/90",
    };
  }

  return {
    dot: "bg-zinc-300/80 border-zinc-200/40",
    badge: "bg-zinc-700/40 border-zinc-500/40 text-zinc-200",
  };
}

export function getStateRingClass(params: {
  isArmingMarker: boolean;
  isHovered: boolean;
  isTemplateMode: boolean;
  isFirstSlot: boolean;
  slotNumber: number | null;
  isDropDonor: boolean;
  isDropInside: boolean;
  isClicked: boolean;
  isSelected: boolean;
  hasChildren: boolean;
  isCollapsed: boolean;
}): string {
  const {
    isArmingMarker,
    isHovered,
    isTemplateMode,
    isFirstSlot,
    slotNumber,
    isDropDonor,
    isDropInside,
    isClicked,
    isSelected,
    hasChildren,
    isCollapsed,
  } = params;

  if (isArmingMarker && isHovered) {
    return "outline outline-2 outline-rose-400 outline-offset-1 shadow-[0_0_12px_rgba(244,63,94,0.6)]";
  }
  if (isTemplateMode && isFirstSlot) {
    return "outline outline-2 outline-amber-300/95 outline-offset-1";
  }
  if ((isTemplateMode && slotNumber !== null) || isDropDonor) {
    return "outline outline-2 outline-amber-400/70 outline-offset-1";
  }
  if (isDropInside) {
    return "outline outline-2 outline-sky-300/75 outline-offset-1";
  }
  if (isClicked) {
    return "outline outline-2 outline-emerald-400 outline-offset-1 shadow-[0_0_16px_rgba(16,185,129,0.85)]";
  }
  if (isSelected) {
    return "outline outline-2 outline-sky-300/70 outline-offset-1";
  }
  if (isHovered) {
    return "outline outline-2 outline-emerald-300/60 outline-offset-1";
  }
  if (hasChildren && isCollapsed) {
    return "outline outline-1 outline-cyan-400/75 outline-offset-1";
  }
  return "";
}
