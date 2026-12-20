"use client";

import {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  ArrowUp,
  Brain,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { DreamChatMessage, DreamEntry } from "@/types/dream";
import { type DreamLang } from "@/lib/format";
import { resolveDreamLanguage } from "@/lib/export";

function buildFreudPrompt(lang: DreamLang): string {
  switch (lang) {
    case "ru":
      return "Разбери этот сон сугубо с точки зрения психоанализа Зигмунда Фрейда — через скрытые желания, вытесненные импульсы и защитные механизмы, без юнгианских архетипов.";
    case "pl":
      return "Przeanalizuj ten sen wyłącznie z perspektywy psychoanalizy Zygmunta Freuda — przez ukryte pragnienia, wyparte impulsy i mechanizmy obronne, bez jungowskich archetypów.";
    case "en":
      return "Analyze this dream strictly from Sigmund Freud's psychoanalytic perspective — through hidden desires, repressed impulses, and defense mechanisms, without Jungian archetypes.";
    default:
      return "Розбери цей сон суто з погляду психоаналізу Зигмунда Фрейда — через приховані бажання, витіснені імпульси та захисні механізми, без юнгіанських архетипів.";
  }
}

export interface AutoSendPrompt {
  text: string;
  nonce: number;
}

interface DreamChatProps {
  dream: DreamEntry;
  autoSendPrompt?: AutoSendPrompt | null;
  onAppendMessages: (dreamId: string, newMessages: DreamChatMessage[]) => void;
  onBusyChange?: (isBusy: boolean) => void;
}

function createMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function DreamChat({
  dream,
  autoSendPrompt,
  onAppendMessages,
  onBusyChange,
}: DreamChatProps) {
  const { lang, t } = useLanguage();
  const [input, setInput] = useState("");
  const [pendingUserMessage, setPendingUserMessage] =
    useState<DreamChatMessage | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [freudTriggered, setFreudTriggered] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const isSendingRef = useRef(false);
  const lastHandledNonceRef = useRef<number | null>(null);
  const dreamRef = useRef(dream);

  dreamRef.current = dream;

  // Notify parent when busy state changes
  useEffect(() => {
    onBusyChange?.(isSending);
  }, [isSending, onBusyChange]);

  // Reset local state when switching to another dream
  useEffect(() => {
    setInput("");
    setPendingUserMessage(null);
    setIsSending(false);
    setFreudTriggered(false);
    isSendingRef.current = false;
    lastHandledNonceRef.current = null;
    setError(null);
  }, [dream.id]);

  // Auto-resize textarea up to 4 lines
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input]);

  const scrollToChat = useCallback(() => {
    window.requestAnimationFrame(() => {
      containerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
  }, []);

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const trimmed = (overrideText ?? input).trim();
      if (!trimmed || isSendingRef.current) return;

      const currentDream = dreamRef.current;
      const userMsg: DreamChatMessage = {
        id: createMessageId(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      isSendingRef.current = true;
      setError(null);
      if (overrideText === undefined) {
        setInput("");
      }
      setPendingUserMessage(userMsg);
      setIsSending(true);
      scrollToChat();

      try {
        const response = await fetch("/api/chat-dream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dream: {
              title: currentDream.title,
              transcript: currentDream.transcript,
              mood: currentDream.mood,
              symbols: currentDream.symbols,
              archetypes: currentDream.archetypes,
              subconscious_message: currentDream.subconscious_message,
              reflection_questions: currentDream.reflection_questions,
            },
            history: currentDream.messages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
            message: trimmed,
          }),
        });

        const data = (await response.json()) as {
          reply?: string;
          error?: string;
        };

        if (!response.ok || !data.reply) {
          throw new Error(
            lang === "uk" && data.error ? data.error : t.chat.genericError
          );
        }

        const assistantMsg: DreamChatMessage = {
          id: createMessageId(),
          role: "assistant",
          content: data.reply,
          createdAt: new Date().toISOString(),
        };

        setPendingUserMessage(null);
        onAppendMessages(currentDream.id, [userMsg, assistantMsg]);
        scrollToChat();
      } catch (err) {
        setPendingUserMessage(null);
        setFreudTriggered(false);
        setInput(trimmed);
        setError(
          err instanceof Error && err.message !== "Failed to fetch"
            ? err.message
            : t.chat.networkError
        );
      } finally {
        isSendingRef.current = false;
        setIsSending(false);
      }
    },
    [input, lang, onAppendMessages, scrollToChat, t.chat.genericError, t.chat.networkError]
  );

  // Programmatic auto-send triggered from DreamCardView (archetypes / reflection questions)
  useEffect(() => {
    if (!autoSendPrompt?.text) return;
    if (lastHandledNonceRef.current === autoSendPrompt.nonce) return;
    if (isSendingRef.current) return;

    lastHandledNonceRef.current = autoSendPrompt.nonce;
    void sendMessage(autoSendPrompt.text);
  }, [autoSendPrompt, sendMessage]);

  const displayMessages = pendingUserMessage
    ? [...dream.messages, pendingUserMessage]
    : dream.messages;

  const hasUsedFreud =
    freudTriggered ||
    dream.messages.some(
      (msg) => msg.role === "user" && /фрейд|freud/i.test(msg.content)
    );

  const handleFreudPerspective = () => {
    if (isSending || hasUsedFreud) return;
    setFreudTriggered(true);
    const dreamLang = resolveDreamLanguage(dream, lang);
    void sendMessage(buildFreudPrompt(dreamLang));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <section
      ref={containerRef}
      data-clarity-mask="true"
      className="scroll-mb-24 space-y-3"
    >
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <MessageCircle
            className="h-4 w-4 text-indigo-300"
            strokeWidth={1.7}
          />
          <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
            {t.chat.title}
          </h2>
        </div>
        {dream.messages.length > 0 && (
          <span className="text-[11px] text-zinc-500 tabular-nums">
            {dream.messages.length}
          </span>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#18181B]">
        {/* Message thread (only shown once conversation starts) */}
        {displayMessages.length > 0 && (
          <div className="max-h-[420px] space-y-3 overflow-y-auto border-b border-[#27272A]/80 p-4">
            {displayMessages.map((msg) =>
              msg.role === "user" ? (
                <div key={msg.id} className="flex justify-end animate-fade-up">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md border border-indigo-400/25 bg-indigo-500/15 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-100">
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-start animate-fade-up">
                  <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-[#27272A] bg-[#09090B]/90 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-200">
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-indigo-300/80">
                      <Sparkles className="h-2.5 w-2.5 text-amber-300" />
                      <span>Dream Shadow</span>
                    </div>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              )
            )}

            {isSending && (
              <div className="flex justify-start animate-fade-up">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#27272A] bg-[#09090B]/90 px-3.5 py-2.5 text-xs text-zinc-400">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-400/70 animate-pulse [animation-delay:200ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400/70 animate-pulse [animation-delay:400ms]" />
                  </span>
                  <span>{t.chat.thinking}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Inline error */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b border-rose-500/20 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick alternative perspective chip (hidden once used in this dream) */}
        {!hasUsedFreud && (
          <div className="flex flex-wrap items-center gap-2 border-b border-[#27272A]/60 px-3 py-2">
            <button
              type="button"
              disabled={isSending}
              onClick={handleFreudPerspective}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#27272A] bg-[#09090B]/80 px-3 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-indigo-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Brain className="h-3 w-3 text-indigo-300" strokeWidth={1.8} />
              <span>{t.chat.freudChip}</span>
            </button>
          </div>
        )}

        {/* Compact unobtrusive input bar */}
        <form onSubmit={handleSubmit} className="flex items-end gap-2 p-2.5">
          <label htmlFor={`dream-chat-input-${dream.id}`} className="sr-only">
            {t.chat.inputAria}
          </label>
          <textarea
            ref={textareaRef}
            id={`dream-chat-input-${dream.id}`}
            data-clarity-mask="true"
            rows={1}
            value={input}
            disabled={isSending}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.chat.placeholder}
            className="max-h-28 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label={t.chat.sendAria}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500 text-white transition hover:bg-indigo-400 active:scale-95 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-600"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </form>
      </div>
    </section>
  );
}
