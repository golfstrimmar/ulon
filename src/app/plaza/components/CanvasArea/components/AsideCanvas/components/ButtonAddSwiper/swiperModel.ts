import type { HtmlNode } from "@/types/HtmlNode";

export interface SwiperBreakpoint {
  id: string;
  width: number;
  slidesPerView: number | "auto";
  spaceBetween: number;
}

export interface SwiperBuilderParams {
  sliderClass: string;
  slidesCount: number;
  slidesPerView: number | "auto";
  spaceBetween: number;
  loop: boolean;
  speed: number;
  autoplayEnabled: boolean;
  autoplayDelay: number;
  showNavigation: boolean;
  showPagination: boolean;
  useBreakpoints: boolean;
  breakpoints: SwiperBreakpoint[];
}

export const DEFAULT_SWIPER_BREAKPOINTS: SwiperBreakpoint[] = [
  { id: "bp-1", width: 768, slidesPerView: 2, spaceBetween: 15 },
  { id: "bp-2", width: 1200, slidesPerView: 3, spaceBetween: 20 },
];

export function sanitizeClassName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^\.+/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-");
  return cleaned || "custom-swiper";
}

function buildNavButtonNode(
  direction: "prev" | "next",
  buttonClass: string,
): HtmlNode {
  const isPrev = direction === "prev";
  const sideProp = isPrev ? "left: 0 !important" : "right: 0 !important";
  const pathD = isPrev
    ? "M15.75 19.5 8.25 12l7.5-7.5"
    : "m8.25 4.5 7.5 7.5-7.5 7.5";

  return {
    tag: "div",
    class: `${buttonClass} swiper-button-${direction}`,
    style: `${sideProp}; width: 40px !important; height: 40px !important; margin-top: 0 !important; display: flex !important; align-items: center; justify-content: center; cursor: pointer; border-radius: 100%; border: none; background: color-mix(in srgb, var(--accent) 13%, transparent); backdrop-filter: blur(8px); color: var(--slate-400); outline: 2px solid transparent; outline-offset: 2px; transition: all 0.2s ease; top: 50% !important; transform: translate(0%, -50%) !important; &::after { display: none !important; content: none !important; } &:hover { background: var(--accent); outline-color: var(--accent); color: var(--teal-400); } &:active { background: var(--teal-300); outline-color: var(--accent); color: var(--teal-200); }`,
    attributes: {},
    children: [
      {
        tag: "i",
        class: `${buttonClass}-icon svg-wrapper`,
        style:
          "transition: all 0.2s ease-in-out; display: inline-flex; align-items: center; justify-content: center; line-height: 0; vertical-align: middle; width: 20px; height: 20px; pointer-events: none; svg { width: 100%; height: 100%; display: block; }",
        attributes: {},
        children: [
          {
            tag: "svg",
            class: "",
            style: "width: 100%; height: 100%; display: block;",
            attributes: {
              xmlns: "http://www.w3.org/2000/svg",
              fill: "none",
              viewBox: "0 0 24 24",
              "stroke-width": "1.5",
              stroke: "currentColor",
            },
            children: [
              {
                tag: "path",
                class: "",
                style: "",
                attributes: {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: pathD,
                },
                children: [],
              },
            ],
          },
        ],
      },
    ],
  };
}

export function buildSwiperNodes(params: SwiperBuilderParams): HtmlNode[] {
  const cls = sanitizeClassName(params.sliderClass);
  const sectionClass = `${cls}-section`;
  const paginationClass = `${cls}-pagination`;
  const prevClass = `${cls}-prev`;
  const nextClass = `${cls}-next`;
  const bulletClass = `${cls}-bullet`;

  const sortedBreakpoints = params.useBreakpoints
    ? [...params.breakpoints]
        .filter((bp) => bp.width > 0)
        .sort((a, b) => a.width - b.width)
    : [];

  const breakpointsEntries = sortedBreakpoints
    .map((bp) => {
      const spv =
        bp.slidesPerView === "auto" ? "'auto'" : Number(bp.slidesPerView) || 1;
      return `${bp.width}: { slidesPerView: ${spv}, spaceBetween: ${Number(bp.spaceBetween) || 0} }`;
    })
    .join(", ");

  const optionsParts: string[] = [
    `slidesPerView: ${params.slidesPerView === "auto" ? "'auto'" : Number(params.slidesPerView) || 1}`,
    `spaceBetween: ${Number(params.spaceBetween) || 0}`,
    `loop: ${params.loop}`,
    `speed: ${Math.max(0, Number(params.speed) || 0)}`,
  ];

  if (params.autoplayEnabled) {
    optionsParts.push(
      `autoplay: { delay: ${Math.max(100, Number(params.autoplayDelay) || 3000)}, disableOnInteraction: false }`,
    );
  }

  if (params.showNavigation) {
    optionsParts.push(
      `navigation: { nextEl: parentSection.querySelector('.${nextClass}'), prevEl: parentSection.querySelector('.${prevClass}') }`,
    );
  }

  if (params.showPagination) {
    optionsParts.push(
      `pagination: { el: parentSection.querySelector('.${paginationClass}'), clickable: true, bulletClass: '${bulletClass}', bulletActiveClass: 'is-active' }`,
    );
  }

  if (breakpointsEntries) {
    optionsParts.push(`breakpoints: { ${breakpointsEntries} }`);
  }

  optionsParts.push("observer: true", "observeParents: true");

  const initFnName = `init_${cls.replace(/-/g, "_")}`;

  const scriptText = `/* @component: .${cls} */ (function () { function ${initFnName}() { document.querySelectorAll('.${cls}').forEach(function (container) { if (container.swiper) { container.swiper.destroy(true, true); } const parentSection = container.closest('.${sectionClass}') || container.parentElement || container; new Swiper(container, { ${optionsParts.join(", ")} }); }); } let cssLink = document.getElementById('swiper-css'); if (!cssLink) { cssLink = document.createElement('link'); cssLink.id = 'swiper-css'; cssLink.rel = 'stylesheet'; cssLink.href = '/vendor/swiper/swiper-bundle.min.css'; cssLink.addEventListener('load', function () { document.querySelectorAll('.${cls}').forEach(function (c) { if (c.swiper) c.swiper.update(); }); }); const stylesTag = document.getElementById('compiled-classes-styles'); if (stylesTag && stylesTag.parentNode) { stylesTag.parentNode.insertBefore(cssLink, stylesTag); } else { document.head.appendChild(cssLink); } } if (typeof Swiper !== 'undefined') { ${initFnName}(); } else { let script = document.getElementById('swiper-js'); if (!script) { script = document.createElement('script'); script.id = 'swiper-js'; script.src = '/vendor/swiper/swiper-bundle.min.js'; document.head.appendChild(script); } script.addEventListener('load', ${initFnName}); } })(); /* @end: .${cls} */`;

  const slides: HtmlNode[] = Array.from(
    { length: Math.max(1, params.slidesCount) },
    (_, i) => ({
      tag: "div",
      class: `swiper-slide ${cls}__slide`,
      style: "",
      attributes: {},
      children: [
        {
          tag: "div",
          class: `${cls}__card`,
          style:
            "height: 100%; border: 1px solid color-mix(in srgb, var(--slate-500) 78%, transparent); margin: 0 auto;",
          attributes: {},
          children: [
            {
              tag: "h3",
              text: `Slide ${i + 1}`,
              class: "",
              style: "",
              attributes: {},
              children: [],
            },
          ],
        },
      ],
    }),
  );

  const swiperChildren: HtmlNode[] = [
    {
      tag: "div",
      class: "swiper-wrapper",
      style: "",
      attributes: {},
      children: slides,
    },
  ];

  if (params.showPagination) {
    swiperChildren.push({
      tag: "div",
      class: paginationClass,
      style: `display: flex;min-height: 12px; flex-direction: row; align-items: center; justify-content: center; gap: 8px; margin-top: 16px; .${bulletClass} { width: 8px; height: 8px; border-radius: 50%; background: var(--slate-300); opacity: 0.6; cursor: pointer; transition: all 0.3s ease; &.is-active { width: 12px; height: 12px; background: var(--teal-500); opacity: 1; } &:hover:not(.is-active) { opacity: 0.9; } }`,
      attributes: {},
      children: [],
    });
  }

  const sectionChildren: HtmlNode[] = [
    {
      tag: "div",
      class: `${cls} swiper`,
      style: "width: 100%;",
      attributes: {},
      children: swiperChildren,
    },
  ];

  if (params.showNavigation) {
    sectionChildren.push(
      buildNavButtonNode("prev", prevClass),
      buildNavButtonNode("next", nextClass),
    );
  }

  return [
    {
      tag: "script",
      class: "",
      style: "",
      attributes: {},
      text: scriptText,
      children: [],
    },
    {
      tag: "section",
      class: sectionClass,
      style: params.showNavigation
        ? "position: relative; padding: 0 48px; width: 100%; box-sizing: border-box;"
        : "position: relative; width: 100%; box-sizing: border-box;",
      attributes: {},
      children: sectionChildren,
    },
  ];
}
