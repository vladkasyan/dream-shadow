"use client";

import { useCallback, useEffect, useState } from "react";
import type { DreamAnalysis, DreamChatMessage, DreamEntry } from "@/types/dream";
import { buildContentFingerprint, upsertDreamEntry } from "@/lib/dedupe";

const STORAGE_KEY = "dream_shadow_entries_v1";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `dream_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function readFromStorage(): DreamEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      checkedQuestions: Array.isArray(item.checkedQuestions)
        ? item.checkedQuestions
        : [],
      messages: Array.isArray(item.messages) ? item.messages : [],
    })) as DreamEntry[];
  } catch {
    return [];
  }
}

export function useDreamJournal() {
  const [dreams, setDreams] = useState<DreamEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setDreams(readFromStorage());
    setIsLoaded(true);
  }, []);

  const persist = useCallback((next: DreamEntry[]) => {
    setDreams(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors on private browsing
    }
  }, []);

  const addDream = useCallback(
    (
      analysis: DreamAnalysis,
      meta: {
        inputMode: "voice" | "text";
        durationSec?: number;
        idempotencyKey?: string;
        sourceText?: string;
      }
    ): DreamEntry => {
      const candidate: DreamEntry = {
        ...analysis,
        id: generateId(),
        createdAt: new Date().toISOString(),
        inputMode: meta.inputMode,
        durationSec: meta.durationSec,
        idempotencyKey: meta.idempotencyKey,
        contentFingerprint: buildContentFingerprint(
          meta.sourceText || analysis.transcript
        ),
        checkedQuestions: [],
        messages: [],
      };
      const { entries, saved } = upsertDreamEntry(readFromStorage(), candidate);
      persist(entries);
      return saved;
    },
    [persist]
  );

  const deleteDream = useCallback(
    (id: string) => {
      const next = readFromStorage().filter((item) => item.id !== id);
      persist(next);
    },
    [persist]
  );

  const toggleReflectionQuestion = useCallback(
    (dreamId: string, questionIndex: number) => {
      const next = readFromStorage().map((item) => {
        if (item.id !== dreamId) return item;
        const exists = item.checkedQuestions.includes(questionIndex);
        const checkedQuestions = exists
          ? item.checkedQuestions.filter((idx) => idx !== questionIndex)
          : [...item.checkedQuestions, questionIndex];
        return { ...item, checkedQuestions };
      });
      persist(next);
    },
    [persist]
  );

  const appendChatMessages = useCallback(
    (dreamId: string, newMessages: DreamChatMessage[]) => {
      if (newMessages.length === 0) return;
      const next = readFromStorage().map((item) => {
        if (item.id !== dreamId) return item;
        return {
          ...item,
          messages: [...item.messages, ...newMessages],
        };
      });
      persist(next);
    },
    [persist]
  );

  return {
    dreams,
    isLoaded,
    addDream,
    deleteDream,
    toggleReflectionQuestion,
    appendChatMessages,
  };
}
