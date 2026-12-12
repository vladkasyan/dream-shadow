import type { UiLang } from "./i18n";

export function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatDreamDate(isoDate: string, uiLang: UiLang = "uk"): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  const locale = uiLang === "en" ? "en-US" : "uk-UA";
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

  if (isToday) return uiLang === "en" ? `Today, ${time}` : `Сьогодні, ${time}`;
  if (isYesterday) {
    return uiLang === "en" ? `Yesterday, ${time}` : `Вчора, ${time}`;
  }

  if (uiLang === "en") {
    const dayMonth = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(date);
    return `${dayMonth}, ${time}`;
  }

  const dayMonth = new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
  })
    .format(date)
    .toLowerCase();

  return `${dayMonth}, ${time}`;
}

export type GreetingPeriod = "morning" | "afternoon" | "evening" | "night";

export function getGreetingPeriod(): GreetingPeriod {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 23) return "evening";
  return "night";
}

export function formatTodayLabel(
  uiLang: UiLang = "uk",
  compact = false
): string {
  const now = new Date();
  if (uiLang === "en") {
    return new Intl.DateTimeFormat(
      "en-US",
      compact
        ? { month: "short", day: "numeric" }
        : { weekday: "long", month: "short", day: "numeric" }
    ).format(now);
  }

  const formatted = new Intl.DateTimeFormat(
    "uk-UA",
    compact
      ? { day: "numeric", month: "long" }
      : { weekday: "long", day: "numeric", month: "long" }
  )
    .format(now)
    .toLowerCase();

  if (compact) return formatted;
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export type DreamLang = "uk" | "ru" | "pl" | "en";

export function detectDreamLanguage(
  sample: string,
  fallback: DreamLang = "uk"
): DreamLang {
  const hasCyrillic = /[а-яА-ЯёЁіїєґІЇЄҐ]/.test(sample);
  if (hasCyrillic) {
    const ukHits = (sample.match(/[іїєґІЇЄҐ]/g) || []).length;
    const ruHits = (sample.match(/[ыэъёЫЭЪЁ]/g) || []).length;
    if (ruHits > ukHits) return "ru";
    return "uk";
  }
  if (/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(sample)) return "pl";
  if (/[a-zA-Z]/.test(sample)) return "en";
  return fallback;
}
