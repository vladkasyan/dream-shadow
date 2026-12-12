"use client";

import { useLanguage } from "@/context/LanguageContext";

export function LanguageToggle() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Interface language"
      className="inline-flex shrink-0 items-center rounded-full border border-[#27272A] bg-[#18181B]/90 p-0.5 text-[11px] font-medium"
    >
      <button
        type="button"
        onClick={() => setLang("uk")}
        aria-pressed={lang === "uk"}
        className={`rounded-full px-2 py-0.5 leading-none transition ${
          lang === "uk"
            ? "bg-indigo-500/25 text-indigo-200 ring-1 ring-indigo-400/35"
            : "text-zinc-500 hover:text-zinc-300"
        }`}
      >
        UA
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`rounded-full px-2 py-0.5 leading-none transition ${
          lang === "en"
            ? "bg-indigo-500/25 text-indigo-200 ring-1 ring-indigo-400/35"
            : "text-zinc-500 hover:text-zinc-300"
        }`}
      >
        EN
      </button>
    </div>
  );
}
