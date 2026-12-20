"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Keyboard,
  Mic,
  Moon,
  RefreshCw,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
  MAX_RECORDING_SECONDS,
  useAudioRecorder,
  type RecordedAudio,
} from "@/hooks/useAudioRecorder";
import {
  formatTimer,
  formatTodayLabel,
  getGreetingPeriod,
  type GreetingPeriod,
} from "@/lib/format";
import { AnalyzingLoader } from "./AnalyzingLoader";
import { LanguageToggle } from "./LanguageToggle";

const MIN_TEXT_LENGTH = 15;

export interface SubmitResult {
  ok: boolean;
  code?: string;
}

export interface ApiErrorState {
  code:
    | "NO_SPEECH"
    | "NETWORK_ERROR"
    | "SERVICE_UNAVAILABLE"
    | "TIMEOUT"
    | "RATE_LIMIT"
    | "AUTH_FAILED"
    | "GENERIC";
  fallbackMessage?: string;
  isRetryable: boolean;
  mode: "voice" | "text";
}

interface RecordViewProps {
  inputMode: "voice" | "text";
  onInputModeChange: (mode: "voice" | "text") => void;
  dreamText: string;
  onDreamTextChange: (text: string) => void;
  pendingRetryAudio: RecordedAudio | null;
  onClearPendingRetryAudio: () => void;
  isAnalyzing: boolean;
  analyzingMode: "voice" | "text";
  apiError: ApiErrorState | null;
  onClearApiError: () => void;
  onSubmitAudio: (recorded: RecordedAudio) => Promise<SubmitResult>;
  onSubmitText: (text: string) => Promise<SubmitResult>;
}

export function RecordView({
  inputMode,
  onInputModeChange,
  dreamText,
  onDreamTextChange,
  pendingRetryAudio,
  onClearPendingRetryAudio,
  isAnalyzing,
  analyzingMode,
  apiError,
  onClearApiError,
  onSubmitAudio,
  onSubmitText,
}: RecordViewProps) {
  const { lang, t } = useLanguage();
  const [showTextHint, setShowTextHint] = useState(false);
  const [showSwitchConfirm, setShowSwitchConfirm] = useState(false);
  const [greetingPeriod, setGreetingPeriod] = useState<GreetingPeriod | null>(
    null
  );
  const [todayFull, setTodayFull] = useState("");
  const [todayCompact, setTodayCompact] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const submitCapturedAudio = useCallback(
    async (recorded: RecordedAudio) => {
      await onSubmitAudio(recorded);
    },
    [onSubmitAudio]
  );

  const {
    isRecording,
    durationSec,
    audioLevel,
    audioBars,
    errorCode: recorderErrorCode,
    isSupported,
    clearError: clearRecorderError,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useAudioRecorder({
    onAutoStop: (recorded) => {
      void submitCapturedAudio(recorded);
    },
  });

  useEffect(() => {
    setGreetingPeriod(getGreetingPeriod());
    setTodayFull(formatTodayLabel(lang, false));
    setTodayCompact(formatTodayLabel(lang, true));
  }, [lang]);

  // Automatically close switch confirmation if recording stops on its own
  useEffect(() => {
    if (!isRecording && showSwitchConfirm) {
      setShowSwitchConfirm(false);
    }
  }, [isRecording, showSwitchConfirm]);

  const trimmedTextLength = dreamText.trim().length;
  const isNearLimit =
    isRecording && durationSec >= MAX_RECORDING_SECONDS - 20;

  const canRetryVoice = Boolean(
    inputMode === "voice" &&
      apiError?.isRetryable &&
      apiError.mode === "voice" &&
      pendingRetryAudio &&
      !isRecording
  );
  const canRetryText = Boolean(
    inputMode === "text" &&
      apiError?.isRetryable &&
      apiError.mode === "text" &&
      trimmedTextLength >= MIN_TEXT_LENGTH
  );

  const resolveApiErrorMessage = (err: ApiErrorState): string => {
    switch (err.code) {
      case "NO_SPEECH":
        return t.errors.noSpeech;
      case "NETWORK_ERROR":
        return t.errors.networkSaved;
      case "SERVICE_UNAVAILABLE":
        return t.errors.serviceUnavailable;
      case "TIMEOUT":
        return t.errors.timeout;
      case "RATE_LIMIT":
        return t.errors.rateLimit;
      case "AUTH_FAILED":
        return t.errors.authFailed;
      default:
        return lang === "uk" && err.fallbackMessage
          ? err.fallbackMessage
          : t.errors.analyzeFailed;
    }
  };

  // Never show a stale "your dream is saved" retry banner if there's no payload left to retry
  const visibleApiError =
    apiError &&
    apiError.mode === inputMode &&
    (!apiError.isRetryable || canRetryVoice || canRetryText)
      ? resolveApiErrorMessage(apiError)
      : null;

  const recorderErrorText = recorderErrorCode
    ? t.record.recorderErrors[recorderErrorCode]
    : null;

  const combinedError = visibleApiError || recorderErrorText;

  const handleToggleRecord = async () => {
    onClearApiError();
    clearRecorderError();

    if (!isRecording) {
      onClearPendingRetryAudio();
      await startRecording();
      return;
    }

    const recorded = await stopRecording();
    if (recorded) {
      await submitCapturedAudio(recorded);
    }
  };

  const handleRetryAudio = async () => {
    if (!pendingRetryAudio || isAnalyzing) return;
    onClearApiError();
    clearRecorderError();
    await submitCapturedAudio(pendingRetryAudio);
  };

  const handleTextSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (isAnalyzing) return;

    const cleaned = dreamText.trim();
    if (cleaned.length < MIN_TEXT_LENGTH) {
      setShowTextHint(true);
      textareaRef.current?.focus();
      return;
    }

    setShowTextHint(false);
    onClearApiError();
    await onSubmitText(cleaned);
  };

  const handleSwitchMode = (nextMode: "voice" | "text") => {
    if (isRecording && nextMode === "text") {
      setShowSwitchConfirm(true);
      return;
    }
    setShowTextHint(false);
    clearRecorderError();
    onInputModeChange(nextMode);
  };

  const handleConfirmSwitchToText = () => {
    cancelRecording();
    setShowSwitchConfirm(false);
    setShowTextHint(false);
    clearRecorderError();
    onInputModeChange("text");
  };

  const handleDismissError = () => {
    onClearApiError();
    clearRecorderError();
    if (canRetryVoice) {
      onClearPendingRetryAudio();
    }
  };

  const greetingTitle = greetingPeriod
    ? t.greetings[greetingPeriod]
    : t.greetings.morning;

  return (
    <div className="flex min-h-[100dvh] flex-col pt-safe pb-nav-safe">
      {/* Top minimal brand bar with compact UA/EN switch */}
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-5 pt-3 pb-2 sm:px-6 md:max-w-xl">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#27272A] bg-[#18181B] text-indigo-300">
            <Moon className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <span className="truncate text-sm font-medium tracking-wide text-zinc-200">
            Dream Shadow
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {todayCompact && (
            <span className="text-xs text-zinc-500 sm:hidden">
              {todayCompact}
            </span>
          )}
          {todayFull && (
            <span className="hidden text-xs text-zinc-500 sm:inline">
              {todayFull}
            </span>
          )}
          <LanguageToggle />
        </div>
      </header>

      {isAnalyzing ? (
        <AnalyzingLoader mode={analyzingMode} />
      ) : (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-4 sm:gap-8 sm:py-6 md:max-w-xl">
          {/* Greeting block */}
          <section className="text-center animate-fade-up">
            <h1 className="font-serif text-3xl font-medium tracking-tight text-zinc-100">
              {isRecording ? t.record.listeningTitle : greetingTitle}
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              {isRecording
                ? t.record.listeningSubtitle
                : inputMode === "voice"
                  ? t.record.voiceSubtitle
                  : t.record.textSubtitle}
            </p>
            {!isRecording && (
              <p className="mx-auto mt-1.5 hidden max-w-sm text-[11px] leading-relaxed text-zinc-500 sm:block">
                {t.record.desktopTagline}
              </p>
            )}
          </section>

          {/* Error banner with safe Retry action */}
          {combinedError && (
            <div
              role="alert"
              className="mx-auto mt-3 flex w-full max-w-md items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-950/35 px-4 py-3 text-left animate-fade-up"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div className="flex-1 text-xs leading-relaxed text-rose-200">
                <p>{combinedError}</p>

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {canRetryVoice && (
                    <button
                      type="button"
                      onClick={() => void handleRetryAudio()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/20 px-3 py-1 text-[11px] font-medium text-indigo-200 transition hover:bg-indigo-500/30 active:scale-95"
                    >
                      <RefreshCw className="h-3 w-3" />
                      {t.record.retry}
                      {pendingRetryAudio?.durationSec
                        ? ` (${formatTimer(pendingRetryAudio.durationSec)})`
                        : ""}
                    </button>
                  )}

                  {canRetryText && (
                    <button
                      type="button"
                      onClick={() => void handleTextSubmit()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/20 px-3 py-1 text-[11px] font-medium text-indigo-200 transition hover:bg-indigo-500/30 active:scale-95"
                    >
                      <RefreshCw className="h-3 w-3" />
                      {t.record.retry}
                    </button>
                  )}

                  {recorderErrorCode && inputMode === "voice" && (
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("text")}
                      className="font-medium text-indigo-300 underline underline-offset-4 hover:text-indigo-200"
                    >
                      {t.record.switchToTextLink}
                    </button>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label={t.record.dismissAlert}
                onClick={handleDismissError}
                className="text-rose-300/70 hover:text-rose-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Core interaction zone */}
          {inputMode === "voice" ? (
            <section
              data-clarity-mask="true"
              className="flex flex-col items-center justify-center py-1 sm:py-2"
            >
              {/* Central pulsing record button */}
              <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
                {/* Ambient aura reacting to live microphone loudness */}
                <div
                  className={`pointer-events-none absolute inset-2 rounded-full blur-2xl transition-transform duration-100 ${
                    isRecording
                      ? "bg-indigo-500/45"
                      : "bg-[#818CF8]/25 animate-breathe"
                  }`}
                  style={
                    isRecording
                      ? {
                          transform: `scale(${1 + audioLevel * 0.55})`,
                          opacity: 0.45 + audioLevel * 0.55,
                        }
                      : undefined
                  }
                />

                {/* Live sound-reactive ring */}
                {isRecording && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-5 rounded-full border border-indigo-400/55 transition-transform duration-75"
                      style={{
                        transform: `scale(${0.98 + audioLevel * 0.24})`,
                        opacity: 0.35 + audioLevel * 0.6,
                      }}
                    />
                    <span className="pointer-events-none absolute inset-6 rounded-full border border-indigo-400/45 animate-pulse-ring" />
                    <span className="pointer-events-none absolute inset-6 rounded-full border border-amber-400/30 animate-pulse-ring-delayed" />
                  </>
                )}

                {/* Subtle outer halo ring when idle */}
                <span
                  className={`pointer-events-none absolute inset-5 rounded-full border transition-all duration-500 ${
                    isRecording
                      ? "scale-105 border-indigo-400/45"
                      : "border-[#818CF8]/25 shadow-[0_0_28px_rgba(129,140,248,0.16)]"
                  }`}
                />

                <button
                  type="button"
                  onClick={handleToggleRecord}
                  disabled={!isSupported && !isRecording}
                  aria-label={isRecording ? t.record.stopAria : t.record.startAria}
                  className={`group relative flex h-32 w-32 flex-col items-center justify-center rounded-full border transition-all duration-300 active:scale-95 sm:h-36 sm:w-36 ${
                    isRecording
                      ? "border-indigo-400/70 bg-gradient-to-b from-indigo-500/30 to-[#18181B] shadow-[0_0_55px_rgba(129,140,248,0.35)]"
                      : "border-[#818CF8]/35 bg-gradient-to-b from-[#23232E] to-[#13131A] shadow-[0_0_48px_rgba(129,140,248,0.22),0_12px_36px_rgba(0,0,0,0.65)] hover:border-[#818CF8]/60 hover:shadow-[0_0_58px_rgba(129,140,248,0.32)]"
                  } ${!isSupported ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  {isRecording ? (
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-400 text-[#09090B] shadow-lg transition-transform group-hover:scale-105 sm:h-12 sm:w-12">
                      <Square className="h-5 w-5 fill-current" />
                    </span>
                  ) : (
                    <Mic
                      className="h-10 w-10 text-[#818CF8] transition-transform duration-300 group-hover:scale-110 group-hover:text-indigo-200 sm:h-11 sm:w-11"
                      strokeWidth={1.65}
                    />
                  )}
                </button>
              </div>

              {/* Timer, live audio level bars & controls */}
              <div className="mt-3 flex min-h-[44px] flex-col items-center justify-start">
                {isRecording ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                        <span className="flex items-center gap-2 text-2xl font-medium tracking-wider text-zinc-100">
                          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                          <span className={isNearLimit ? "text-amber-300" : ""}>
                            {formatTimer(durationSec)}
                          </span>
                        </span>
                        <span className="text-xs text-zinc-500">
                          / {formatTimer(MAX_RECORDING_SECONDS)}
                        </span>
                      </div>

                      {/* Real-time microphone level bars */}
                      <div
                        aria-hidden="true"
                        className="flex h-6 items-center gap-1 rounded-full border border-[#27272A]/80 bg-[#18181B]/80 px-2.5"
                      >
                        {audioBars.map((level, idx) => (
                          <span
                            key={idx}
                            className="w-1 rounded-full bg-gradient-to-t from-indigo-400 to-amber-300 transition-[height] duration-75"
                            style={{
                              height: `${Math.round(4 + level * 14)}px`,
                              opacity: 0.45 + level * 0.55,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-4">
                      <button
                        type="button"
                        onClick={cancelRecording}
                        className="rounded-full border border-[#27272A] bg-[#18181B] px-3.5 py-1.5 text-xs text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
                      >
                        {t.record.cancel}
                      </button>
                      <span className="text-xs text-zinc-500">
                        {isNearLimit
                          ? t.record.autoStopHint
                          : t.record.tapToAnalyze}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="mt-1 text-xs tracking-wide text-zinc-500">
                    {isSupported ? t.record.tapHint : t.record.unsupportedHint}
                  </p>
                )}
              </div>
            </section>
          ) : (
            <section
              data-clarity-mask="true"
              className="py-2 animate-fade-up"
            >
              <form
                onSubmit={handleTextSubmit}
                className="space-y-3.5"
                noValidate
              >
                <div
                  className={`overflow-hidden rounded-3xl border bg-[#18181B] transition focus-within:ring-2 ${
                    showTextHint
                      ? "border-amber-400/50 focus-within:border-amber-400/60 focus-within:ring-amber-500/15"
                      : "border-[#27272A] focus-within:border-indigo-400/50 focus-within:ring-indigo-500/15"
                  }`}
                >
                  <label htmlFor="dream-textarea" className="sr-only">
                    {t.record.textAria}
                  </label>
                  <textarea
                    ref={textareaRef}
                    id="dream-textarea"
                    data-clarity-mask="true"
                    rows={6}
                    value={dreamText}
                    onChange={(e) => {
                      const next = e.target.value;
                      onDreamTextChange(next);
                      if (
                        showTextHint &&
                        next.trim().length >= MIN_TEXT_LENGTH
                      ) {
                        setShowTextHint(false);
                      }
                      if (
                        apiError?.mode === "text" &&
                        next.trim().length < MIN_TEXT_LENGTH
                      ) {
                        onClearApiError();
                      }
                    }}
                    placeholder={t.record.textPlaceholder}
                    className="w-full resize-none bg-transparent px-4 pt-4 pb-2 text-[15px] leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                    autoFocus
                  />
                  <div className="flex items-center justify-between border-t border-[#27272A]/70 px-4 py-2.5 text-[11px] text-zinc-500">
                    <span>{t.record.anyLangHint}</span>
                    <span
                      className={`tabular-nums ${
                        trimmedTextLength > 0 &&
                        trimmedTextLength < MIN_TEXT_LENGTH
                          ? "text-amber-300/90"
                          : ""
                      }`}
                    >
                      {trimmedTextLength < MIN_TEXT_LENGTH
                        ? `${trimmedTextLength}/${MIN_TEXT_LENGTH}`
                        : trimmedTextLength}
                    </span>
                  </div>
                </div>

                {showTextHint && (
                  <p
                    role="status"
                    className="px-1 text-xs text-amber-300/90 animate-fade-up"
                  >
                    {t.record.minTextHint}
                  </p>
                )}

                <button
                  type="submit"
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-medium transition active:scale-[0.99] ${
                    trimmedTextLength >= MIN_TEXT_LENGTH
                      ? "bg-indigo-500 text-white shadow-[0_0_28px_rgba(129,140,248,0.28)] hover:bg-indigo-400"
                      : "border border-[#27272A] bg-[#18181B] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  {t.record.analyzeButton}
                </button>
              </form>
            </section>
          )}

          {/* Switch between Voice and Text input + privacy note */}
          <div className="mb-1.5 flex flex-col items-center gap-2.5">
            {inputMode === "voice" ? (
              <button
                type="button"
                onClick={() => handleSwitchMode("text")}
                className="inline-flex items-center gap-2 rounded-full border border-[#27272A] bg-[#18181B]/90 px-4 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 active:scale-95"
              >
                <Keyboard className="h-3.5 w-3.5 text-zinc-400" />
                {t.record.switchToText}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSwitchMode("voice")}
                className="inline-flex items-center gap-2 rounded-full border border-[#27272A] bg-[#18181B]/90 px-4 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 active:scale-95"
              >
                <Mic className="h-3.5 w-3.5 text-indigo-300" />
                {t.record.switchToVoice}
              </button>
            )}

            <p className="text-center text-[11px] text-zinc-600">
              {t.record.privacyNote}
            </p>
          </div>
        </main>
      )}

      {/* Confirmation dialog to prevent accidental recording loss */}
      {showSwitchConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowSwitchConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="switch-confirm-title"
        >
          <div
            className="w-full max-w-xs rounded-3xl border border-[#27272A] bg-[#18181B] p-5 shadow-2xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="switch-confirm-title"
              className="font-serif text-lg font-medium text-zinc-100"
            >
              {t.record.interruptTitle}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              {t.record.interruptBody(formatTimer(durationSec))}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSwitchConfirm(false)}
                className="rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700"
              >
                {t.record.continueRecording}
              </button>
              <button
                type="button"
                onClick={handleConfirmSwitchToText}
                className="rounded-xl bg-rose-500/90 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-rose-500"
              >
                {t.record.goToText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
