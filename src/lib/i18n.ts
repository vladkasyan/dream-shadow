export type UiLang = "uk" | "en";

export type RecorderErrorCode =
  | "UNSUPPORTED"
  | "PERMISSION_DENIED"
  | "NOT_FOUND"
  | "IN_USE"
  | "DISCONNECTED"
  | "RECORD_FAILED"
  | "SAVE_FAILED"
  | "NO_SPEECH"
  | "START_FAILED";

export function pluralizeUk(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} сон`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} сни`;
  }
  return `${count} снів`;
}

export function pluralizeUkGenitive(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} сну`;
  return `${count} снів`;
}

export function pluralizeEn(count: number): string {
  return count === 1 ? "1 dream" : `${count} dreams`;
}

export interface Translations {
  nav: {
    ariaLabel: string;
    record: string;
    archive: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  record: {
    listeningTitle: string;
    listeningSubtitle: string;
    voiceSubtitle: string;
    textSubtitle: string;
    desktopTagline: string;
    startAria: string;
    stopAria: string;
    tapHint: string;
    unsupportedHint: string;
    cancel: string;
    tapToAnalyze: string;
    autoStopHint: string;
    textPlaceholder: string;
    textAria: string;
    anyLangHint: string;
    minTextHint: string;
    analyzeButton: string;
    switchToText: string;
    switchToVoice: string;
    privacyNote: string;
    retry: string;
    switchToTextLink: string;
    dismissAlert: string;
    interruptTitle: string;
    interruptBody: (time: string) => string;
    continueRecording: string;
    goToText: string;
    recorderErrors: Record<RecorderErrorCode, string>;
  };
  loader: {
    voiceSteps: string[];
    textSteps: string[];
    subtitle: string;
  };
  journal: {
    title: string;
    loading: string;
    savedLocally: (count: number) => string;
    emptySubtitle: string;
    exportShort: string;
    exportFull: string;
    exportTitle: string;
    exporting: string;
    exported: string;
    localNotice: string;
    yourPatterns: string;
    basedOn: (count: number) => string;
    archetypes: string;
    emotions: string;
    keySymbols: string;
    searchPlaceholder: string;
    clearSearch: string;
    emptyTitle: string;
    emptyBody: string;
    recordFirst: string;
    noSearchResults: (query: string) => string;
    resetSearch: string;
    waitlistTitle: string;
    waitlistSubtitle: string;
    feedbackTitle: string;
    feedbackSubtitle: string;
  };
  card: {
    back: string;
    export: string;
    exportAria: string;
    exportTitle: string;
    downloadMd: string;
    copyText: string;
    copied: string;
    deleteAria: string;
    voiceBadge: string;
    textBadge: string;
    yourDream: string;
    dreamTranscript: string;
    expand: string;
    collapse: string;
    subconsciousMessage: string;
    keySymbols: string;
    archetypes: string;
    whatIsThis: string;
    reflectionQuestions: string;
    checkQuestionAria: string;
    uncheckQuestionAria: string;
    discussQuestionTitle: string;
    deleteButton: string;
    deleteModalTitle: string;
    deleteModalBody: (title: string) => string;
    cancel: string;
    deleteConfirm: string;
  };
  chat: {
    title: string;
    freudChip: string;
    thinking: string;
    placeholder: string;
    inputAria: string;
    sendAria: string;
    genericError: string;
    networkError: string;
  };
  errors: {
    noSpeech: string;
    networkSaved: string;
    serviceUnavailable: string;
    timeout: string;
    analyzeFailed: string;
    rateLimit: string;
    authFailed: string;
  };
  inAppBanner: {
    message: string;
    dismissAria: string;
  };
}

export const TRANSLATIONS: Record<UiLang, Translations> = {
  uk: {
    nav: {
      ariaLabel: "Основна навігація",
      record: "Запис",
      archive: "Архів",
    },
    greetings: {
      morning: "Що тобі снилося?",
      afternoon: "Що тобі снилося?",
      evening: "Що тобі снилося?",
      night: "Що тобі снилося?",
    },
    record: {
      listeningTitle: "Слухаю тебе...",
      listeningSubtitle: "Говори вільно, не підбираючи слів — усе збережеться",
      voiceSubtitle: "Нашепочи його, поки він не розчинився",
      textSubtitle: "Занотуй образи, емоції та деталі, які запам’яталися",
      desktopTagline:
        "Не сонник із шаблонами, а розбір через твої образи та архетипи Юнга.",
      startAria: "Почати запис сну голосом",
      stopAria: "Зупинити запис та розшифрувати сон",
      tapHint: "Натисни один раз і розкажи свій сон (до 3 хв)",
      unsupportedHint: "Запис голосу недоступний у цьому браузері",
      cancel: "Скасувати",
      tapToAnalyze: "Натисни кнопку, щоб розібрати сон",
      autoStopHint: "Запис автоматично завершиться на 03:00",
      textPlaceholder:
        "Мені наснилося, що я йду порожнім коридором зі скляними дверима, а за вікном шумить темне море...",
      textAria: "Текст сну",
      anyLangHint: "Пиши будь-якою мовою — відповідь буде тією ж",
      minTextHint: "Опиши сон хоча б у кількох словах (мінімум 15 символів)",
      analyzeButton: "Розібрати сон",
      switchToText: "Написати текстом",
      switchToVoice: "Повернутися до запису голосом",
      privacyNote: "AI-розбір • Архів зберігається лише локально",
      retry: "Спробувати ще раз",
      switchToTextLink: "Перейти на текстовий ввід",
      dismissAlert: "Закрити повідомлення",
      interruptTitle: "Перервати запис?",
      interruptBody: (time) =>
        `Зараз триває голосовий запис (${time}). Якщо перейти до текстового вводу, аудіо буде втрачено.`,
      continueRecording: "Продовжити запис",
      goToText: "До тексту",
      recorderErrors: {
        UNSUPPORTED:
          "Цей браузер не підтримує запис голосу. Скористайся текстовим режимом нижче.",
        PERMISSION_DENIED:
          "Немає доступу до мікрофона. Дозволь мікрофон у налаштуваннях браузера або введи сон текстом.",
        NOT_FOUND:
          "Мікрофон не знайдено. Перевір підключення пристрою або введи сон текстом.",
        IN_USE:
          "Мікрофон зараз зайнятий іншою програмою. Звільни його або введи сон текстом.",
        DISCONNECTED:
          "З'єднання з мікрофоном перервалося. Перевір мікрофон і спробуй ще раз.",
        RECORD_FAILED:
          "Не вдалося записати звук із мікрофона. Спробуй ще раз або введи сон текстом.",
        SAVE_FAILED: "Помилка під час збереження аудіо. Спробуй ще раз.",
        NO_SPEECH: "Не почув мови, спробуй ще раз",
        START_FAILED:
          "Не вдалося почати запис голосу. Спробуй ще раз або перейди на текстовий ввід.",
      },
    },
    loader: {
      voiceSteps: [
        "Слухаю твій сон...",
        "Розшифровую символи...",
        "Шукаю прояви архетипів...",
        "Формую юнгіанський розбір...",
      ],
      textSteps: [
        "Занурююся в образи сну...",
        "Розшифровую символи...",
        "Шукаю прояви архетипів...",
        "Формую юнгіанський розбір...",
      ],
      subtitle: "Трохи тиші, поки образи складаються в цілісну картину",
    },
    journal: {
      title: "Архів снів",
      loading: "Завантаження...",
      savedLocally: (count) => `Збережено локально: ${pluralizeUk(count)}`,
      emptySubtitle: "Твій особистий щоденник підсвідомого",
      exportShort: "Всі сни (.zip)",
      exportFull: "Завантажити всі сни (.zip)",
      exportTitle: "Завантажити всі сни у форматі Markdown + резервна копія",
      exporting: "Архівую...",
      exported: "Збережено",
      localNotice:
        "Сни зберігаються локально в браузері — очищення кешу чи даних сайту видалить архів.",
      yourPatterns: "Твої патерни",
      basedOn: (count) => `На основі ${pluralizeUkGenitive(count)}`,
      archetypes: "Архетипи",
      emotions: "Емоції",
      keySymbols: "Ключові символи",
      searchPlaceholder: "Пошук за символом, архетипом або текстом...",
      clearSearch: "Очистити пошук",
      emptyTitle: "Тут поки тихо",
      emptyBody:
        "Запиши свій перший сон одразу після пробудження, щоб побачити ключові символи та архетипи.",
      recordFirst: "Записати перший сон",
      noSearchResults: (query) => `За запитом «${query}» нічого не знайдено`,
      resetSearch: "Скинути пошук",
      waitlistTitle: "Отримати мобільний додаток першим",
      waitlistSubtitle: "iOS та Android • Віджет на екран блокування",
      feedbackTitle: "Знайшли баг або є ідея?",
      feedbackSubtitle: "Допоможи покращити Dream Shadow",
    },
    card: {
      back: "Назад",
      export: "Експорт",
      exportAria: "Експортувати сон",
      exportTitle: "Завантажити .md або скопіювати текст",
      downloadMd: "Завантажити .md",
      copyText: "Скопіювати текст",
      copied: "Скопійовано",
      deleteAria: "Видалити запис",
      voiceBadge: "Голос",
      textBadge: "Текст",
      yourDream: "Твій сон",
      dreamTranscript: "Розшифровка сну",
      expand: "Розгорнути",
      collapse: "Згорнути",
      subconsciousMessage: "Послання підсвідомого",
      keySymbols: "Ключові символи",
      archetypes: "Архетипи",
      whatIsThis: "Що це?",
      reflectionQuestions: "Питання для рефлексії",
      checkQuestionAria: "Позначити питання як осмислене",
      uncheckQuestionAria: "Зняти позначку з питання",
      discussQuestionTitle: "Пояснити питання простіше в чаті",
      deleteButton: "Видалити цей сон з архіву",
      deleteModalTitle: "Видалити сон?",
      deleteModalBody: (title) =>
        `Запис «${title}» та його історія чату будуть видалені з архіву без можливості відновлення.`,
      cancel: "Скасувати",
      deleteConfirm: "Видалити",
    },
    chat: {
      title: "Діалог рефлексії",
      freudChip: "Погляд Фрейда",
      thinking: "Міркую...",
      placeholder: "Запитати про деталь сну...",
      inputAria: "Запитати про деталь сну",
      sendAria: "Надіслати повідомлення",
      genericError: "Не вдалося отримати відповідь. Спробуй ще раз.",
      networkError: "Помилка з'єднання. Спробуй ще раз.",
    },
    errors: {
      noSpeech: "Не почув мови, спробуй ще раз",
      networkSaved:
        "Помилка з'єднання. Перевір інтернет і спробуй ще раз — твій сон збережено.",
      serviceUnavailable:
        "AI-сервіс тимчасово перевантажений. Спробуй ще раз за кілька секунд — твій сон збережено.",
      timeout:
        "AI-сервіс відповідав занадто довго. Спробуй ще раз — твій сон збережено.",
      analyzeFailed: "Не вдалося проаналізувати сон. Спробуй ще раз.",
      rateLimit:
        "Перевищено ліміт запитів Gemini API. Зачекай хвилину й спробуй знову.",
      authFailed: "Помилка ключа Gemini API. Перевір налаштування сервера.",
    },
    inAppBanner: {
      message:
        "Відкрий у Safari (··· → Відкрити в браузері), щоб сни збереглися в архіві, а мікрофон працював стабільно.",
      dismissAria: "Закрити підказку",
    },
  },
  en: {
    nav: {
      ariaLabel: "Main navigation",
      record: "Record",
      archive: "Archive",
    },
    greetings: {
      morning: "What did you dream?",
      afternoon: "What did you dream?",
      evening: "What did you dream?",
      night: "What did you dream?",
    },
    record: {
      listeningTitle: "Listening...",
      listeningSubtitle: "Speak freely without filtering — everything will be captured",
      voiceSubtitle: "Whisper it before it fades",
      textSubtitle: "Jot down the images, emotions, and details you remember",
      desktopTagline:
        "Not a cliché dream dictionary — analysis through your own imagery and Jungian archetypes.",
      startAria: "Start recording dream by voice",
      stopAria: "Stop recording and analyze dream",
      tapHint: "Tap once and speak your dream (up to 3 min)",
      unsupportedHint: "Voice recording is not supported in this browser",
      cancel: "Cancel",
      tapToAnalyze: "Tap the button to analyze your dream",
      autoStopHint: "Recording stops automatically at 03:00",
      textPlaceholder:
        "I dreamed I was walking down an empty hallway with glass doors while a dark sea roared outside...",
      textAria: "Dream text",
      anyLangHint: "Write in any language — analysis matches your language",
      minTextHint: "Describe your dream in at least a few words (min. 15 characters)",
      analyzeButton: "Analyze dream",
      switchToText: "Type instead",
      switchToVoice: "Switch back to voice",
      privacyNote: "AI analysis • Archive stored locally only",
      retry: "Try again",
      switchToTextLink: "Switch to text input",
      dismissAlert: "Dismiss message",
      interruptTitle: "Discard recording?",
      interruptBody: (time) =>
        `A voice recording is in progress (${time}). Switching to text will discard this audio.`,
      continueRecording: "Keep recording",
      goToText: "Switch to text",
      recorderErrors: {
        UNSUPPORTED:
          "This browser doesn't support voice recording. Use text input below instead.",
        PERMISSION_DENIED:
          "Microphone access denied. Allow microphone in browser settings or type your dream.",
        NOT_FOUND:
          "No microphone found. Check your device or type your dream below.",
        IN_USE:
          "Your microphone is currently used by another app. Free it or type your dream.",
        DISCONNECTED:
          "Microphone connection was interrupted. Check your mic and try again.",
        RECORD_FAILED:
          "Couldn't record audio from microphone. Try again or switch to text.",
        SAVE_FAILED: "Error saving audio. Please try again.",
        NO_SPEECH: "No speech detected, please try again",
        START_FAILED:
          "Couldn't start voice recording. Try again or switch to text input.",
      },
    },
    loader: {
      voiceSteps: [
        "Listening to your dream...",
        "Decoding the symbols...",
        "Tracing the archetypes...",
        "Shaping your Jungian reading...",
      ],
      textSteps: [
        "Stepping into the imagery...",
        "Decoding the symbols...",
        "Tracing the archetypes...",
        "Shaping your Jungian reading...",
      ],
      subtitle: "A quiet moment while the images come together",
    },
    journal: {
      title: "Dream Archive",
      loading: "Loading...",
      savedLocally: (count) => `Stored locally: ${pluralizeEn(count)}`,
      emptySubtitle: "Your private subconscious journal",
      exportShort: "All (.zip)",
      exportFull: "Download all dreams (.zip)",
      exportTitle: "Download all dreams as Markdown + JSON backup",
      exporting: "Zipping...",
      exported: "Saved",
      localNotice:
        "Dreams are stored locally in your browser — clearing site data or cache will erase your archive.",
      yourPatterns: "Your Patterns",
      basedOn: (count) => `Based on ${pluralizeEn(count)}`,
      archetypes: "Archetypes",
      emotions: "Emotions",
      keySymbols: "Key Symbols",
      searchPlaceholder: "Search by symbol, archetype, or text...",
      clearSearch: "Clear search",
      emptyTitle: "Quiet here for now",
      emptyBody:
        "Record your first dream right after waking up to uncover key symbols and archetypes.",
      recordFirst: "Record first dream",
      noSearchResults: (query) => `No dreams found for “${query}”`,
      resetSearch: "Reset search",
      waitlistTitle: "Get the mobile app first",
      waitlistSubtitle: "iOS & Android • Lock screen widget",
      feedbackTitle: "Found a bug or have an idea?",
      feedbackSubtitle: "Help improve Dream Shadow",
    },
    card: {
      back: "Back",
      export: "Export",
      exportAria: "Export dream",
      exportTitle: "Download .md or copy text",
      downloadMd: "Download .md",
      copyText: "Copy text",
      copied: "Copied",
      deleteAria: "Delete dream",
      voiceBadge: "Voice",
      textBadge: "Text",
      yourDream: "Your dream",
      dreamTranscript: "Dream transcript",
      expand: "Expand",
      collapse: "Collapse",
      subconsciousMessage: "Subconscious message",
      keySymbols: "Key symbols",
      archetypes: "Archetypes",
      whatIsThis: "What is this?",
      reflectionQuestions: "Reflection questions",
      checkQuestionAria: "Mark question as reflected",
      uncheckQuestionAria: "Unmark question",
      discussQuestionTitle: "Explain this question more simply in chat",
      deleteButton: "Delete this dream from archive",
      deleteModalTitle: "Delete dream?",
      deleteModalBody: (title) =>
        `“${title}” and its reflection chat will be permanently deleted from your archive.`,
      cancel: "Cancel",
      deleteConfirm: "Delete",
    },
    chat: {
      title: "Reflection dialogue",
      freudChip: "Freud's View",
      thinking: "Thinking...",
      placeholder: "Ask about a detail of the dream...",
      inputAria: "Ask about a detail of the dream",
      sendAria: "Send message",
      genericError: "Couldn't get a reply. Please try again.",
      networkError: "Connection error. Please try again.",
    },
    errors: {
      noSpeech: "No speech detected, please try again",
      networkSaved:
        "Connection error. Check your internet and try again — your dream is saved.",
      serviceUnavailable:
        "AI service is temporarily overloaded. Try again in a few seconds — your dream is saved.",
      timeout:
        "AI service took too long to respond. Try again — your dream is saved.",
      analyzeFailed: "Couldn't analyze the dream. Please try again.",
      rateLimit: "Gemini API rate limit reached. Wait a minute and try again.",
      authFailed: "Gemini API key error. Check server configuration.",
    },
    inAppBanner: {
      message:
        "Open in Safari (··· → Open in browser) so your dreams stay saved locally and voice input works smoothly.",
      dismissAria: "Dismiss banner",
    },
  },
};
