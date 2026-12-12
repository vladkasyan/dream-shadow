"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { TRANSLATIONS, type Translations, type UiLang } from "@/lib/i18n";

const UI_LANG_STORAGE_KEY = "dream_shadow_ui_lang_v1";

interface LanguageContextValue {
  lang: UiLang;
  setLang: (next: UiLang) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function detectInitialBrowserLang(): UiLang {
  if (typeof window === "undefined") return "uk";
  try {
    const saved = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (saved === "uk" || saved === "en") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }

  const navLang = (
    navigator.language ||
    (Array.isArray(navigator.languages) ? navigator.languages[0] : "") ||
    ""
  ).toLowerCase();

  return navLang.startsWith("uk") ? "uk" : "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<UiLang>("uk");

  useEffect(() => {
    const detected = detectInitialBrowserLang();
    setLangState(detected);
    document.documentElement.lang = detected;
  }, []);

  const setLang = useCallback((next: UiLang) => {
    setLangState(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
    try {
      window.localStorage.setItem(UI_LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: TRANSLATIONS[lang],
    }),
    [lang, setLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return ctx;
}
