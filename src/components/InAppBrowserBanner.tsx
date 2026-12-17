"use client";

import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const DISMISSED_STORAGE_KEY = "dream_shadow_inapp_banner_dismissed_v1";
const UI_LANG_STORAGE_KEY = "dream_shadow_ui_lang_v1";
const IN_APP_UA_REGEX = /Barcelona|Instagram|FBAN|FBAV/i;

const RU_MESSAGE =
  "Открой в Safari (··· → Открыть в браузере), чтобы сны сохранились в архиве, а микрофон работал стабильно.";
const RU_DISMISS_ARIA = "Закрыть подсказку";

export function InAppBrowserBanner() {
  const { lang, t } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [isRussianBrowser, setIsRussianBrowser] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    if (!IN_APP_UA_REGEX.test(ua)) return;

    try {
      if (window.sessionStorage.getItem(DISMISSED_STORAGE_KEY) === "1") {
        return;
      }
    } catch {
      // Ignore sessionStorage restrictions in hardened webviews
    }

    const navLang = (
      navigator.language ||
      (Array.isArray(navigator.languages) ? navigator.languages[0] : "") ||
      ""
    ).toLowerCase();
    setIsRussianBrowser(navLang.startsWith("ru"));
    setVisible(true);
  }, []);

  if (!visible) return null;

  // Respect explicit UA/EN toggle, while serving RU copy to Russian-locale visitors who haven't manually switched to EN
  let hasManualLang = false;
  try {
    hasManualLang = Boolean(window.localStorage.getItem(UI_LANG_STORAGE_KEY));
  } catch {
    // Ignore storage errors
  }

  const useRussian = lang === "en" && !hasManualLang && isRussianBrowser;
  const message = useRussian ? RU_MESSAGE : t.inAppBanner.message;
  const dismissAria = useRussian ? RU_DISMISS_ARIA : t.inAppBanner.dismissAria;

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(DISMISSED_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div
      role="region"
      aria-label="Browser notice"
      className="relative z-40 w-full border-b border-indigo-400/20 bg-[#121218]/90 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-md items-start gap-2.5 px-4 py-2.5 md:max-w-2xl md:items-center md:px-6">
        <ExternalLink
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-300 md:mt-0"
          strokeWidth={1.8}
        />
        <p className="flex-1 text-[11.5px] leading-snug text-zinc-200">
          {message}
        </p>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={dismissAria}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
