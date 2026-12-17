"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { DreamCardView } from "@/components/DreamCardView";
import { JournalView } from "@/components/JournalView";
import {
  RecordView,
  type ApiErrorState,
  type SubmitResult,
} from "@/components/RecordView";
import type { RecordedAudio } from "@/hooks/useAudioRecorder";
import { useDreamJournal } from "@/hooks/useDreamJournal";
import { buildTextIdempotencyKey } from "@/lib/dedupe";
import type { AppScreen, DreamAnalysis } from "@/types/dream";

export default function DreamShadowAppPage() {
  useEffect(() => {
    try {
      window.localStorage.setItem("ds_seen_app", "1");
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, []);

  const {
    dreams,
    isLoaded,
    addDream,
    deleteDream,
    toggleReflectionQuestion,
    appendChatMessages,
  } = useDreamJournal();

  const [screen, setScreen] = useState<AppScreen>("record");
  const [returnScreen, setReturnScreen] = useState<"record" | "journal">(
    "journal"
  );
  const [selectedDreamId, setSelectedDreamId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingMode, setAnalyzingMode] = useState<"voice" | "text">("voice");

  // Lifted unsent dream & retry state so switching tabs (Запис ↔ Архів) never loses it
  const [inputMode, setInputMode] = useState<"voice" | "text">("voice");
  const [dreamText, setDreamText] = useState("");
  const [pendingRetryAudio, setPendingRetryAudio] =
    useState<RecordedAudio | null>(null);
  const [apiError, setApiError] = useState<ApiErrorState | null>(null);
  const isSubmittingRef = useRef(false);

  const activeDream = selectedDreamId
    ? dreams.find((item) => item.id === selectedDreamId)
    : undefined;

  const analyzeFormData = useCallback(
    async (
      formData: FormData,
      meta: {
        inputMode: "voice" | "text";
        durationSec?: number;
        idempotencyKey: string;
        sourceText?: string;
      }
    ): Promise<SubmitResult> => {
      if (isSubmittingRef.current) {
        return { ok: false, code: "IN_FLIGHT" };
      }

      isSubmittingRef.current = true;
      setApiError(null);
      setAnalyzingMode(meta.inputMode);
      setIsAnalyzing(true);

      try {
        const response = await fetch("/api/analyze-dream", {
          method: "POST",
          headers: {
            "X-Idempotency-Key": meta.idempotencyKey,
          },
          body: formData,
        });

        let payload:
          | (DreamAnalysis & { error?: string; code?: string; retryable?: boolean })
          | { error?: string; code?: string; retryable?: boolean };
        try {
          payload = (await response.json()) as
            | DreamAnalysis
            | { error?: string; code?: string; retryable?: boolean };
        } catch {
          payload = {};
        }

        if (!response.ok) {
          const message =
            "error" in payload && payload.error ? payload.error : undefined;
          const payloadCode = "code" in payload ? payload.code : undefined;
          const isNoSpeech = payloadCode === "NO_SPEECH";
          const errorCode: ApiErrorState["code"] = isNoSpeech
            ? "NO_SPEECH"
            : payloadCode === "SERVICE_UNAVAILABLE" || response.status === 503
              ? "SERVICE_UNAVAILABLE"
              : payloadCode === "TIMEOUT" || response.status === 504
                ? "TIMEOUT"
                : payloadCode === "RATE_LIMIT" || response.status === 429
                  ? "RATE_LIMIT"
                  : payloadCode === "AUTH_FAILED" || response.status === 401
                    ? "AUTH_FAILED"
                    : "GENERIC";

          setApiError({
            code: errorCode,
            fallbackMessage: message,
            isRetryable: !isNoSpeech,
            mode: meta.inputMode,
          });
          return { ok: false, code: payloadCode };
        }

        const saved = addDream(payload as DreamAnalysis, meta);
        setSelectedDreamId(saved.id);
        setReturnScreen("record");
        setScreen("detail");
        return { ok: true };
      } catch {
        setApiError({
          code: "NETWORK_ERROR",
          isRetryable: true,
          mode: meta.inputMode,
        });
        return { ok: false, code: "NETWORK_ERROR" };
      } finally {
        isSubmittingRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [addDream]
  );

  const handleSubmitAudio = useCallback(
    async (recorded: RecordedAudio): Promise<SubmitResult> => {
      const effectiveMime =
        recorded.blob.type || recorded.mimeType || "audio/mp4";
      const formData = new FormData();
      const file = new File([recorded.blob], `dream.${recorded.extension}`, {
        type: effectiveMime,
      });
      formData.append("audio", file);
      formData.append("mimeType", effectiveMime);

      const result = await analyzeFormData(formData, {
        inputMode: "voice",
        durationSec: recorded.durationSec,
        idempotencyKey: recorded.idempotencyKey,
      });

      if (result.ok || result.code === "NO_SPEECH") {
        setPendingRetryAudio(null);
      } else if (result.code !== "IN_FLIGHT") {
        setPendingRetryAudio(recorded);
      }

      return result;
    },
    [analyzeFormData]
  );

  const handleSubmitText = useCallback(
    async (text: string): Promise<SubmitResult> => {
      const formData = new FormData();
      formData.append("text", text);

      const result = await analyzeFormData(formData, {
        inputMode: "text",
        idempotencyKey: buildTextIdempotencyKey(text),
        sourceText: text,
      });

      if (result.ok) {
        setDreamText("");
      }

      return result;
    },
    [analyzeFormData]
  );

  const handleClearApiError = useCallback(() => {
    setApiError(null);
  }, []);

  const handleSelectDream = (dreamId: string) => {
    setSelectedDreamId(dreamId);
    setReturnScreen("journal");
    setScreen("detail");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleDeleteDream = (id: string) => {
    deleteDream(id);
    setSelectedDreamId(null);
    setScreen("journal");
  };

  const handleNavigate = (target: "record" | "journal") => {
    if (isAnalyzing) return;
    setScreen(target);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#09090B] midnight-ambient">
      {screen === "record" && (
        <RecordView
          inputMode={inputMode}
          onInputModeChange={setInputMode}
          dreamText={dreamText}
          onDreamTextChange={setDreamText}
          pendingRetryAudio={pendingRetryAudio}
          onClearPendingRetryAudio={() => setPendingRetryAudio(null)}
          isAnalyzing={isAnalyzing}
          analyzingMode={analyzingMode}
          apiError={apiError}
          onClearApiError={handleClearApiError}
          onSubmitAudio={handleSubmitAudio}
          onSubmitText={handleSubmitText}
        />
      )}

      {screen === "journal" && (
        <JournalView
          dreams={dreams}
          isLoaded={isLoaded}
          onSelectDream={handleSelectDream}
          onGoToRecord={() => handleNavigate("record")}
        />
      )}

      {screen === "detail" && activeDream && (
        <DreamCardView
          dream={activeDream}
          onBack={() => setScreen(returnScreen)}
          onDelete={handleDeleteDream}
          onToggleQuestion={toggleReflectionQuestion}
          onAppendChatMessages={appendChatMessages}
        />
      )}

      <BottomNav
        activeScreen={screen}
        dreamCount={dreams.length}
        disabled={isAnalyzing}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
