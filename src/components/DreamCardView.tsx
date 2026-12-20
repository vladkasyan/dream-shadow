"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  FileDown,
  FileText,
  HelpCircle,
  Layers,
  MessageCircle,
  Mic,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { DreamChatMessage, DreamEntry } from "@/types/dream";
import { formatDreamDate, formatTimer, type DreamLang } from "@/lib/format";
import {
  copyDreamMarkdown,
  downloadSingleDreamMarkdown,
  resolveDreamLanguage,
} from "@/lib/export";
import { DreamChat, type AutoSendPrompt } from "./DreamChat";

function buildArchetypePrompt(archetypeName: string, lang: DreamLang): string {
  switch (lang) {
    case "ru":
      return `Объясни простыми словами, что такое архетип "${archetypeName}" и как именно он проявился в этом сне?`;
    case "pl":
      return `Wyjaśnij prostymi słowami, czym jest archetyp "${archetypeName}" i jak dokładnie przejawił się w tym śnie?`;
    case "en":
      return `Explain in simple words what the archetype "${archetypeName}" is and how exactly it appeared in this dream?`;
    default:
      return `Поясни простими словами, що таке архетип "${archetypeName}" і як саме він проявився в цьому сні?`;
  }
}

function buildQuestionPrompt(question: string, lang: DreamLang): string {
  switch (lang) {
    case "ru":
      return `Объясни этот вопрос проще и приведи короткий пример из жизни, о чём здесь можно подумать: "${question}"`;
    case "pl":
      return `Wyjaśnij to pytanie prościej i podaj krótki przykład z życia, nad czym można się tu zastanowić: "${question}"`;
    case "en":
      return `Explain this question more simply and give a short real-life example of what to reflect on: "${question}"`;
    default:
      return `Поясни це питання простіше і наведи короткий приклад із життя, про що тут можна подумати: "${question}"`;
  }
}

interface DreamCardViewProps {
  dream: DreamEntry;
  onBack: () => void;
  onDelete: (id: string) => void;
  onToggleQuestion: (dreamId: string, questionIndex: number) => void;
  onAppendChatMessages: (
    dreamId: string,
    newMessages: DreamChatMessage[]
  ) => void;
}

export function DreamCardView({
  dream,
  onBack,
  onDelete,
  onToggleQuestion,
  onAppendChatMessages,
}: DreamCardViewProps) {
  const { lang, t } = useLanguage();
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const [autoSendPrompt, setAutoSendPrompt] = useState<AutoSendPrompt | null>(
    null
  );
  const [isChatBusy, setIsChatBusy] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!confirmDelete && !isExportMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setConfirmDelete(false);
        setIsExportMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        isExportMenuOpen &&
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setIsExportMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [confirmDelete, isExportMenuOpen]);

  const completedCount = dream.checkedQuestions.length;
  const totalQuestions = dream.reflection_questions.length;
  const dreamLang = resolveDreamLanguage(dream, lang);

  const handleDownloadMarkdown = () => {
    downloadSingleDreamMarkdown(dream);
    setIsExportMenuOpen(false);
  };

  const handleCopyMarkdown = async () => {
    const ok = await copyDreamMarkdown(dream);
    if (ok) {
      setJustCopied(true);
      window.setTimeout(() => {
        setJustCopied(false);
        setIsExportMenuOpen(false);
      }, 1200);
    }
  };

  const triggerInstantChat = (promptText: string) => {
    if (isChatBusy) return;
    setAutoSendPrompt({
      text: promptText,
      nonce: Date.now(),
    });
  };

  const handleAskArchetype = (archetypeName: string) => {
    triggerInstantChat(buildArchetypePrompt(archetypeName, dreamLang));
  };

  const handleDiscussQuestion = (question: string) => {
    triggerInstantChat(buildQuestionPrompt(question, dreamLang));
  };

  return (
    <div className="flex min-h-[100dvh] flex-col pb-nav-safe animate-fade-up">
      {/* Sticky header */}
      <header className="sticky top-0 z-20 border-b border-[#27272A]/70 glass-nav pt-safe">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3 md:max-w-2xl md:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.card.back}</span>
          </button>

          <div className="flex items-center gap-1.5">
            {/* Single-dream export menu */}
            <div ref={exportMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                aria-label={t.card.exportAria}
                aria-expanded={isExportMenuOpen}
                title={t.card.exportTitle}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                  isExportMenuOpen
                    ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                    : "border-[#27272A]/80 bg-[#18181B]/70 text-zinc-300 hover:border-indigo-400/40 hover:text-zinc-100"
                }`}
              >
                {justCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">{t.card.copied}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5 text-indigo-300" />
                    <span>{t.card.export}</span>
                  </>
                )}
              </button>

              {isExportMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl border border-[#27272A] bg-[#18181B] p-1.5 shadow-2xl animate-fade-up"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDownloadMarkdown}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-zinc-200 transition hover:bg-zinc-800/80"
                  >
                    <FileDown className="h-3.5 w-3.5 text-indigo-300" />
                    <span>{t.card.downloadMd}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleCopyMarkdown()}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-zinc-200 transition hover:bg-zinc-800/80"
                  >
                    {justCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-emerald-300">
                          {t.card.copied}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-zinc-400" />
                        <span>{t.card.copyText}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={t.card.deleteAria}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-zinc-500 transition hover:border-rose-500/30 hover:bg-rose-950/30 hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main
        data-clarity-mask="true"
        className="mx-auto w-full max-w-md space-y-6 px-5 pt-6 pb-8 md:max-w-2xl md:px-6"
      >
        {/* Title, date, mood badge */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3 w-3" />
              {dream.mood}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-[11px] text-zinc-400">
              {dream.inputMode === "voice" ? (
                <>
                  <Mic className="h-3 w-3 text-zinc-500" />
                  {dream.durationSec
                    ? formatTimer(dream.durationSec)
                    : t.card.voiceBadge}
                </>
              ) : (
                <>
                  <FileText className="h-3 w-3 text-zinc-500" />
                  {t.card.textBadge}
                </>
              )}
            </span>
          </div>

          <h1 className="font-serif text-2xl font-medium leading-snug tracking-tight text-zinc-100 sm:text-3xl">
            {dream.title}
          </h1>

          <p className="text-xs text-zinc-500">
            {formatDreamDate(dream.createdAt, lang)}
          </p>
        </section>

        {/* Collapsible transcript block */}
        {dream.transcript && (
          <section className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#18181B]">
            <button
              type="button"
              onClick={() => setIsTranscriptOpen((prev) => !prev)}
              aria-expanded={isTranscriptOpen}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-zinc-400" strokeWidth={1.7} />
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-300">
                  {dream.inputMode === "text"
                    ? t.card.yourDream
                    : t.card.dreamTranscript}
                </span>
              </div>
              <span className="flex items-center gap-1 text-xs text-zinc-500">
                {isTranscriptOpen ? t.card.collapse : t.card.expand}
                {isTranscriptOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </button>

            {isTranscriptOpen ? (
              <div className="border-t border-[#27272A]/80 px-4 py-3.5">
                <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                  {dream.transcript}
                </p>
              </div>
            ) : (
              <div
                onClick={() => setIsTranscriptOpen(true)}
                className="cursor-pointer border-t border-[#27272A]/50 px-4 py-3"
              >
                <p className="line-clamp-2 text-xs leading-relaxed text-zinc-500">
                  {dream.transcript}
                </p>
              </div>
            )}
          </section>
        )}

        {/* Subconscious message (focal highlighted card) */}
        {dream.subconscious_message && (
          <section className="relative overflow-hidden rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-indigo-950/45 via-[#18181B] to-amber-950/20 p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-500/15 blur-2xl" />
            <div className="relative space-y-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" strokeWidth={1.8} />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-300/90">
                  {t.card.subconsciousMessage}
                </h2>
              </div>
              <p className="font-serif text-[16px] leading-relaxed text-zinc-100">
                {dream.subconscious_message}
              </p>
            </div>
          </section>
        )}

        {/* Key Symbols */}
        {dream.symbols.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Compass className="h-4 w-4 text-indigo-300" strokeWidth={1.7} />
              <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                {t.card.keySymbols}
              </h2>
            </div>

            <div className="space-y-2.5">
              {dream.symbols.map((symbol, index) => (
                <article
                  key={`${symbol.name}-${index}`}
                  className="rounded-2xl border border-[#27272A] bg-[#18181B] p-4 transition hover:border-zinc-700"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                    <h3 className="text-sm font-medium text-zinc-100">
                      {symbol.name}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {symbol.meaning}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Archetypes */}
        {dream.archetypes.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Layers className="h-4 w-4 text-amber-400" strokeWidth={1.7} />
              <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                {t.card.archetypes}
              </h2>
            </div>

            <div className="space-y-2.5">
              {dream.archetypes.map((archetype, index) => (
                <article
                  key={`${archetype.name}-${index}`}
                  className="rounded-2xl border border-[#27272A] bg-[#18181B] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                      {archetype.name}
                    </span>
                    <button
                      type="button"
                      disabled={isChatBusy}
                      onClick={() => handleAskArchetype(archetype.name)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#27272A] bg-[#09090B]/70 px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-amber-400/35 hover:bg-amber-500/10 hover:text-amber-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <HelpCircle className="h-3 w-3" />
                      <span>{t.card.whatIsThis}</span>
                    </button>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                    {archetype.explanation}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Reflection Questions Checklist */}
        {totalQuestions > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <HelpCircle
                  className="h-4 w-4 text-indigo-300"
                  strokeWidth={1.7}
                />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                  {t.card.reflectionQuestions}
                </h2>
              </div>
              <span className="text-[11px] text-zinc-500 tabular-nums">
                {completedCount}/{totalQuestions}
              </span>
            </div>

            <div className="space-y-2">
              {dream.reflection_questions.map((question, idx) => {
                const isChecked = dream.checkedQuestions.includes(idx);
                return (
                  <div
                    key={idx}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-4 transition ${
                      isChecked
                        ? "border-indigo-400/30 bg-indigo-950/25"
                        : "border-[#27272A] bg-[#18181B] hover:border-zinc-700"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleQuestion(dream.id, idx)}
                      aria-label={
                        isChecked
                          ? t.card.uncheckQuestionAria
                          : t.card.checkQuestionAria
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        isChecked
                          ? "border-indigo-400 bg-indigo-500 text-white"
                          : "border-zinc-700 bg-[#09090B] hover:border-indigo-400/60"
                      }`}
                    >
                      {isChecked && (
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isChatBusy}
                      onClick={() => handleDiscussQuestion(question)}
                      className="group flex flex-1 items-start justify-between gap-2.5 text-left disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span
                        className={`text-sm leading-relaxed transition ${
                          isChecked
                            ? "text-zinc-400 line-through decoration-zinc-600"
                            : "text-zinc-200 group-hover:text-indigo-200"
                        }`}
                      >
                        {question}
                      </span>
                      <span
                        title={t.card.discussQuestionTitle}
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition group-hover:bg-indigo-500/15 group-hover:text-indigo-300"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Mini-chat for Jungian reflection */}
        <DreamChat
          dream={dream}
          autoSendPrompt={autoSendPrompt}
          onAppendMessages={onAppendChatMessages}
          onBusyChange={setIsChatBusy}
        />

        {/* Bottom delete button for easy one-handed reach */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#27272A] bg-transparent py-3 text-xs font-medium text-zinc-500 transition hover:border-rose-500/30 hover:bg-rose-950/20 hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.card.deleteButton}
          </button>
        </div>
      </main>

      {/* Centered compact delete confirmation modal rendered in document.body */}
      {confirmDelete &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setConfirmDelete(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dream-title"
          >
            <div
              className="w-full max-w-xs rounded-3xl border border-[#27272A] bg-[#18181B] p-5 shadow-2xl animate-fade-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-400">
                <Trash2 className="h-4 w-4" strokeWidth={1.8} />
              </div>
              <h2
                id="delete-dream-title"
                className="font-serif text-lg font-medium text-zinc-100"
              >
                {t.card.deleteModalTitle}
              </h2>
              <p
                data-clarity-mask="true"
                className="mt-1.5 text-xs leading-relaxed text-zinc-400"
              >
                {t.card.deleteModalBody(dream.title)}
              </p>
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700"
                >
                  {t.card.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(dream.id)}
                  className="rounded-xl bg-rose-500/90 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-rose-500"
                >
                  {t.card.deleteConfirm}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
