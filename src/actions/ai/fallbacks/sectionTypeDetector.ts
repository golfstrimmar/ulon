import type { SectionType } from "../../generateAiSiteAction";

export function detectSectionType(
  prompt: string,
  explicit?: SectionType,
): Exclude<SectionType, "auto"> {
  if (explicit && explicit !== "auto") return explicit;
  const p = prompt.toLowerCase();
  if (p.includes("hero") || p.includes("первый экран") || p.includes("баннер"))
    return "hero";
  if (p.includes("логотип") || p.includes("партн") || p.includes("logo"))
    return "logos";
  if (p.includes("калькулятор") || p.includes("calculat") || p.includes("roi"))
    return "calculator";
  if (p.includes("интеграц") || p.includes("integrat")) return "integrations";
  if (p.includes("гайд") || p.includes("чек-лист") || p.includes("magnet"))
    return "lead-magnet";
  if (p.includes("roadmap") || p.includes("дорожн") || p.includes("таймлайн"))
    return "roadmap";
  if (p.includes("блог") || p.includes("стать") || p.includes("blog"))
    return "blog";
  if (p.includes("истори") || p.includes("манифест") || p.includes("story"))
    return "story";
  if (p.includes("таймер") || p.includes("отсчет") || p.includes("countdown"))
    return "countdown";
  if (p.includes("счетчик") || p.includes("счётчик") || p.includes("stat"))
    return "stats";
  if (p.includes("рейтинг") || p.includes("rating") || p.includes("trustpilot"))
    return "ratings";
  if (p.includes("услуг") || p.includes("service")) return "services";
  if (p.includes("шаг") || p.includes("этап") || p.includes("step"))
    return "steps";
  if (p.includes("таб") || p.includes("вкладк") || p.includes("tab"))
    return "tabs";
  if (p.includes("кейс") || p.includes("портфол") || p.includes("case"))
    return "cases";
  if (p.includes("видео") || p.includes("video")) return "video";
  if (p.includes("сравн") || p.includes("compar")) return "comparison";
  if (p.includes("команд") || p.includes("эксперт") || p.includes("team"))
    return "team";
  if (p.includes("pric") || p.includes("тариф") || p.includes("цен"))
    return "pricing";
  if (p.includes("faq") || p.includes("вопрос") || p.includes("аккордеон"))
    return "faq";
  if (p.includes("отзыв") || p.includes("testimonial") || p.includes("review"))
    return "testimonials";
  if (
    p.includes("форм") ||
    p.includes("заявк") ||
    p.includes("контакт") ||
    p.includes("contact")
  )
    return "contact";
  if (p.includes("cta") || p.includes("призыв")) return "cta";
  if (p.includes("header") || p.includes("шапк") || p.includes("меню"))
    return "header";
  if (p.includes("footer") || p.includes("подвал") || p.includes("футер"))
    return "footer";
  return "features";
}
