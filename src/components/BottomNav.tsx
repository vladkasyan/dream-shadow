"use client";

import { BookOpen, Mic } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { AppScreen } from "@/types/dream";

interface BottomNavProps {
  activeScreen: AppScreen;
  dreamCount: number;
  disabled?: boolean;
  onNavigate: (screen: "record" | "journal") => void;
}

export function BottomNav({
  activeScreen,
  dreamCount,
  disabled = false,
  onNavigate,
}: BottomNavProps) {
  const { t } = useLanguage();
  const isRecordActive = activeScreen === "record";
  const isJournalActive = activeScreen === "journal" || activeScreen === "detail";

  return (
    <nav
      aria-label={t.nav.ariaLabel}
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#27272A]/80 glass-nav pb-safe md:bottom-5 md:left-1/2 md:right-auto md:w-auto md:-translate-x-1/2 md:rounded-full md:border md:border-[#27272A] md:pb-0 md:shadow-[0_12px_40px_rgba(0,0,0,0.6)]"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-6 pt-2.5 pb-1 md:gap-2 md:px-3 md:py-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onNavigate("record")}
          className={`group flex min-w-[110px] flex-col items-center gap-1 rounded-2xl px-4 py-1.5 transition-all ${
            isRecordActive
              ? "text-indigo-300"
              : "text-zinc-500 hover:text-zinc-300"
          } ${disabled ? "pointer-events-none opacity-40" : ""}`}
        >
          <span
            className={`flex h-8 w-12 items-center justify-center rounded-full transition-all ${
              isRecordActive
                ? "bg-indigo-500/15 ring-1 ring-indigo-400/30"
                : "bg-transparent group-hover:bg-zinc-900"
            }`}
          >
            <Mic
              className="h-[18px] w-[18px]"
              strokeWidth={isRecordActive ? 2.1 : 1.7}
            />
          </span>
          <span className="text-[11px] font-medium tracking-wide">
            {t.nav.record}
          </span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onNavigate("journal")}
          className={`group flex min-w-[110px] flex-col items-center gap-1 rounded-2xl px-4 py-1.5 transition-all ${
            isJournalActive
              ? "text-indigo-300"
              : "text-zinc-500 hover:text-zinc-300"
          } ${disabled ? "pointer-events-none opacity-40" : ""}`}
        >
          <span
            className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-all ${
              isJournalActive
                ? "bg-indigo-500/15 ring-1 ring-indigo-400/30"
                : "bg-transparent group-hover:bg-zinc-900"
            }`}
          >
            <BookOpen
              className="h-[18px] w-[18px]"
              strokeWidth={isJournalActive ? 2.1 : 1.7}
            />
            {dreamCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#18181B] px-1 text-[10px] font-semibold text-zinc-300 ring-1 ring-[#27272A]">
                {dreamCount > 99 ? "99+" : dreamCount}
              </span>
            )}
          </span>
          <span className="text-[11px] font-medium tracking-wide">
            {t.nav.archive}
          </span>
        </button>
      </div>
    </nav>
  );
}
