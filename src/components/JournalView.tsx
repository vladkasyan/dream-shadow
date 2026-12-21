"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  HardDrive,
  MessageSquare,
  Mic,
  Search,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { DreamEntry } from "@/types/dream";
import { formatDreamDate } from "@/lib/format";
import { exportArchiveAsZip } from "@/lib/export";
import { LanguageToggle } from "./LanguageToggle";

const WAITLIST_URL = "https://tally.so/r/vXN4rv";
const FEEDBACK_URL = "https://tally.so/r/jeBxd4";

interface JournalViewProps {
  dreams: DreamEntry[];
  isLoaded: boolean;
  onSelectDream: (dreamId: string) => void;
  onGoToRecord: () => void;
}

interface PatternItem {
  label: string;
  count: number;
}

interface DreamPatterns {
  archetypes: PatternItem[];
  moods: PatternItem[];
  symbols: PatternItem[];
}

function getTopCounts(entries: string[][], limit = 3): PatternItem[] {
  const counts = new Map<
    string,
    { label: string; count: number; firstSeenOrder: number }
  >();
  let order = 0;

  for (const list of entries) {
    // Count at most once per dream so repeated mentions in one dream don't skew frequency
    const seenInDream = new Set<string>();
    for (const raw of list) {
      const cleaned = raw.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seenInDream.has(key)) continue;
      seenInDream.add(key);

      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { label: cleaned, count: 1, firstSeenOrder: order });
        order += 1;
      }
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.firstSeenOrder - b.firstSeenOrder)
    .slice(0, limit)
    .map(({ label, count }) => ({ label, count }));
}

function computeDreamPatterns(dreams: DreamEntry[]): DreamPatterns {
  const archetypes = getTopCounts(
    dreams.map((d) => d.archetypes.map((a) => a.name)),
    3
  );
  const moods = getTopCounts(
    dreams.map((d) => (d.mood ? [d.mood] : [])),
    3
  );
  const symbols = getTopCounts(
    dreams.map((d) => d.symbols.map((s) => s.name)),
    3
  );

  return {
    archetypes,
    moods,
    symbols,
  };
}

function getArchiveCardTitle(dream: DreamEntry): string {
  const custom = dream.archiveTitle?.trim();
  return custom || dream.title;
}

function getArchiveCardSummary(dream: DreamEntry): string {
  const custom = dream.archiveSummary?.trim();
  if (custom) return custom;

  const cleaned = (dream.transcript || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "";

  const firstSentenceMatch = cleaned.match(/^(.+?[.!?…])(?:\s|$)/);
  const candidate = firstSentenceMatch ? firstSentenceMatch[1].trim() : cleaned;
  const maxLen = 150;

  if (candidate.length <= maxLen) {
    return candidate;
  }

  const sliced = candidate.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > 60 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[,;:\s]+$/, "")}…`;
}

export function JournalView({
  dreams,
  isLoaded,
  onSelectDream,
  onGoToRecord,
}: JournalViewProps) {
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [justExported, setJustExported] = useState(false);

  const patterns = useMemo(() => {
    if (dreams.length < 3) return null;
    return computeDreamPatterns(dreams);
  }, [dreams]);

  const filteredDreams = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dreams;

    return dreams.filter((dream) => {
      const inTitle = dream.title.toLowerCase().includes(q);
      const inArchiveTitle = (dream.archiveTitle || "")
        .toLowerCase()
        .includes(q);
      const inArchiveSummary = (dream.archiveSummary || "")
        .toLowerCase()
        .includes(q);
      const inMood = dream.mood.toLowerCase().includes(q);
      const inTranscript = dream.transcript.toLowerCase().includes(q);
      const inMessage = dream.subconscious_message.toLowerCase().includes(q);
      const inSymbols = dream.symbols.some(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.meaning.toLowerCase().includes(q)
      );
      const inArchetypes = dream.archetypes.some(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.explanation.toLowerCase().includes(q)
      );

      return (
        inTitle ||
        inArchiveTitle ||
        inArchiveSummary ||
        inMood ||
        inTranscript ||
        inMessage ||
        inSymbols ||
        inArchetypes
      );
    });
  }, [dreams, query]);

  const handleExportArchive = async () => {
    if (dreams.length === 0 || isExporting) return;

    setIsExporting(true);
    try {
      await exportArchiveAsZip(dreams);
      setJustExported(true);
      window.setTimeout(() => setJustExported(false), 2200);
    } finally {
      setIsExporting(false);
    }
  };

  const handleTogglePatternFilter = (label: string) => {
    setQuery((prev) =>
      prev.trim().toLowerCase() === label.toLowerCase() ? "" : label
    );
  };

  return (
    <div className="min-h-[100dvh] pt-safe pb-28">
      <main className="mx-auto flex w-full max-w-md flex-col px-5 pt-4 pb-6 md:max-w-2xl md:px-6">
        {/* Header */}
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-serif text-xl font-medium tracking-tight text-zinc-100 sm:text-2xl">
              {t.journal.title}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              {isLoaded
                ? dreams.length > 0
                  ? t.journal.savedLocally(dreams.length)
                  : t.journal.emptySubtitle
                : t.journal.loading}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {dreams.length > 0 && (
              <button
                type="button"
                disabled={isExporting}
                title={t.journal.exportTitle}
                onClick={() => void handleExportArchive()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#27272A] bg-[#18181B] px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-indigo-400/40 hover:text-zinc-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:px-3 sm:py-2 sm:text-xs"
              >
                {justExported ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">{t.journal.exported}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5 text-indigo-300" />
                    {isExporting ? (
                      <span>{t.journal.exporting}</span>
                    ) : (
                      <>
                        <span className="sm:hidden">{t.journal.exportShort}</span>
                        <span className="hidden sm:inline">
                          {t.journal.exportFull}
                        </span>
                      </>
                    )}
                  </>
                )}
              </button>
            )}
            <LanguageToggle />
          </div>
        </header>

        {/* Unobtrusive local storage warning */}
        {isLoaded && dreams.length > 0 && (
          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] leading-relaxed text-zinc-500">
            <HardDrive className="h-3 w-3 shrink-0 text-zinc-600" />
            <span>{t.journal.localNotice}</span>
          </p>
        )}

        {/* Patterns block (only when 3+ dreams saved) */}
        {isLoaded && patterns && (
          <section
            data-clarity-mask="true"
            className="mt-4 rounded-2xl border border-[#27272A] bg-gradient-to-br from-[#18181B] via-[#18181B] to-indigo-950/25 p-4 animate-fade-up"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <h2 className="text-[11px] font-semibold uppercase tracking-widest text-zinc-300">
                  {t.journal.yourPatterns}
                </h2>
              </div>
              <span className="shrink-0 text-[11px] text-zinc-500">
                {t.journal.basedOn(dreams.length)}
              </span>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {/* Top Archetypes */}
              {patterns.archetypes.length > 0 && (
                <div className="min-w-0 space-y-1.5">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    {t.journal.archetypes}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {patterns.archetypes.map((item) => {
                      const active =
                        query.trim().toLowerCase() === item.label.toLowerCase();
                      return (
                        <button
                          key={item.label}
                          type="button"
                          title={item.label}
                          onClick={() => handleTogglePatternFilter(item.label)}
                          className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] leading-tight transition ${
                            active
                              ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                              : "border-amber-400/20 bg-amber-500/10 text-amber-300/90 hover:border-amber-400/40"
                          }`}
                        >
                          <span className="inline-block max-w-full truncate align-bottom">
                            {item.label}
                          </span>
                          {item.count > 1 && (
                            <span className="shrink-0 text-[10px] opacity-70 tabular-nums">
                              ×{item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Top Moods */}
              {patterns.moods.length > 0 && (
                <div className="min-w-0 space-y-1.5">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    {t.journal.emotions}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {patterns.moods.map((item) => {
                      const active =
                        query.trim().toLowerCase() === item.label.toLowerCase();
                      return (
                        <button
                          key={item.label}
                          type="button"
                          title={item.label}
                          onClick={() => handleTogglePatternFilter(item.label)}
                          className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] leading-tight transition ${
                            active
                              ? "border-indigo-400/60 bg-indigo-500/25 text-indigo-100"
                              : "border-indigo-400/20 bg-indigo-500/10 text-indigo-300 hover:border-indigo-400/40"
                          }`}
                        >
                          <span className="inline-block max-w-full truncate align-bottom">
                            {item.label}
                          </span>
                          {item.count > 1 && (
                            <span className="shrink-0 text-[10px] opacity-70 tabular-nums">
                              ×{item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Key Symbols */}
              {patterns.symbols.length > 0 && (
                <div className="min-w-0 space-y-1.5">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    {t.journal.keySymbols}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {patterns.symbols.map((item) => {
                      const active =
                        query.trim().toLowerCase() === item.label.toLowerCase();
                      return (
                        <button
                          key={item.label}
                          type="button"
                          title={item.label}
                          onClick={() => handleTogglePatternFilter(item.label)}
                          className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] leading-tight transition ${
                            active
                              ? "border-zinc-500 bg-zinc-800 text-zinc-100"
                              : "border-[#27272A] bg-[#09090B]/80 text-zinc-300 hover:border-zinc-600"
                          }`}
                        >
                          <span className="inline-block max-w-full truncate align-bottom">
                            {item.label}
                          </span>
                          {item.count > 1 && (
                            <span className="shrink-0 text-[10px] text-zinc-500 tabular-nums">
                              ×{item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Search input */}
        {dreams.length > 0 && (
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              inputMode="search"
              data-clarity-mask="true"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.journal.searchPlaceholder}
              className="w-full rounded-2xl border border-[#27272A] bg-[#18181B] py-3 pl-10 pr-10 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-400/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
            {query && (
              <button
                type="button"
                aria-label={t.journal.clearSearch}
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-500 hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Dream list or empty states */}
        <section data-clarity-mask="true" className="mt-4 space-y-3">
          {!isLoaded ? (
            <div className="space-y-3">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-28 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]/70"
                />
              ))}
            </div>
          ) : dreams.length === 0 ? (
            <div className="mt-8 flex flex-col items-center rounded-3xl border border-[#27272A] bg-[#18181B]/70 px-6 py-12 text-center animate-fade-up">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300">
                <Sparkles className="h-6 w-6" strokeWidth={1.6} />
              </div>
              <h2 className="mt-4 font-serif text-lg font-medium text-zinc-100">
                {t.journal.emptyTitle}
              </h2>
              <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-zinc-400">
                {t.journal.emptyBody}
              </p>
              <button
                type="button"
                onClick={onGoToRecord}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-indigo-500 px-5 py-2.5 text-xs font-medium text-white shadow-[0_0_24px_rgba(129,140,248,0.28)] transition hover:bg-indigo-400 active:scale-95"
              >
                <Mic className="h-3.5 w-3.5" />
                {t.journal.recordFirst}
              </button>
            </div>
          ) : filteredDreams.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-[#27272A] bg-[#18181B]/60 px-6 py-10 text-center">
              <p className="text-sm text-zinc-300">
                {t.journal.noSearchResults(query)}
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-3 text-xs font-medium text-indigo-300 hover:text-indigo-200"
              >
                {t.journal.resetSearch}
              </button>
            </div>
          ) : (
            filteredDreams.map((dream) => {
              const cardTitle = getArchiveCardTitle(dream);
              const cardSummary = getArchiveCardSummary(dream);
              const primaryArchetype =
                Array.isArray(dream.archetypes) && dream.archetypes[0]?.name
                  ? dream.archetypes[0]
                  : null;
              const symbols = Array.isArray(dream.symbols) ? dream.symbols : [];
              const visibleSymbols = symbols.slice(0, 2);
              const hiddenSymbolsCount = symbols.length - visibleSymbols.length;

              return (
                <button
                  key={dream.id}
                  type="button"
                  onClick={() => onSelectDream(dream.id)}
                  className="group block w-full rounded-2xl border border-[#27272A] bg-[#18181B] p-4 text-left transition hover:border-indigo-400/35 hover:bg-[#1C1C21] active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-zinc-500">
                        {formatDreamDate(dream.createdAt, lang)}
                      </p>
                      <h2 className="mt-1 truncate font-serif text-base font-medium text-zinc-100 group-hover:text-indigo-200">
                        {cardTitle}
                      </h2>
                    </div>
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-indigo-300" />
                  </div>

                  {cardSummary && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {cardSummary}
                    </p>
                  )}

                  {(primaryArchetype || visibleSymbols.length > 0) && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {primaryArchetype && (
                        <span
                          title={primaryArchetype.name}
                          className="inline-flex max-w-full min-w-0 items-center rounded-full border border-amber-400/20 bg-amber-500/10 px-2.5 py-0.5 text-[11px] text-amber-300/90"
                        >
                          <span className="truncate">
                            {primaryArchetype.name}
                          </span>
                        </span>
                      )}
                      {visibleSymbols.map((symbol, idx) => (
                        <span
                          key={`${symbol.name}-${idx}`}
                          title={symbol.name}
                          className="inline-flex max-w-full min-w-0 items-center rounded-full border border-indigo-400/20 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] text-indigo-300"
                        >
                          <span className="truncate">{symbol.name}</span>
                        </span>
                      ))}
                      {hiddenSymbolsCount > 0 && (
                        <span className="text-[11px] text-zinc-500">
                          +{hiddenSymbolsCount}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </section>

        {/* Unified Mobile Waitlist & Feedback Card */}
        <aside className="mt-8 mb-8 overflow-hidden rounded-2xl border border-[#27272A] bg-[#18181B] divide-y divide-white/5">
          <a
            href={WAITLIST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex w-full items-center justify-between gap-3 bg-gradient-to-r from-transparent via-transparent to-indigo-950/30 px-4 py-3.5 text-left transition hover:bg-white/[0.03] active:bg-white/[0.05]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300">
                <Smartphone className="h-4 w-4" strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-xs font-medium text-zinc-200">
                  {t.journal.waitlistTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {t.journal.waitlistSubtitle}
                </p>
              </div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition group-hover:text-indigo-300" />
          </a>

          <a
            href={FEEDBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.03] active:bg-white/[0.05]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-500/10 text-amber-300">
                <MessageSquare className="h-4 w-4" strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-xs font-medium text-zinc-200">
                  {t.journal.feedbackTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {t.journal.feedbackSubtitle}
                </p>
              </div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition group-hover:text-zinc-300" />
          </a>
        </aside>
      </main>
    </div>
  );
}
