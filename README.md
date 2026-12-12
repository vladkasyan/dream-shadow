# Dream Shadow — AI-щоденник снів (PWA MVP)

Швидкий мобільний PWA-щоденник снів із голосовим записом і глибоким юнгіанським психологічним аналізом на базі **Gemini 2.5 Flash** (`@google/genai`).

## Стек
- **Next.js 15 (App Router)** + **TypeScript**
- **Tailwind CSS** (тема Deep Midnight / Obsidian `#09090B`)
- **Lucide Icons**
- **Google GenAI SDK (`@google/genai`)**, модель `gemini-2.5-flash` (native audio)
- **MediaRecorder API** (`audio/mp4` для iOS Safari, `audio/webm` для Chrome/Desktop)
- **localStorage** (повністю локальне зберігання без БД та авторизації)

## Швидкий старт

1. Перейди у папку проєкту:
   ```bash
   cd dream-shadow
   ```

2. Створи `.env.local` на основі `.env.local.example` та додай свій ключ з [Google AI Studio](https://aistudio.google.com/apikey):
   ```env
   GEMINI_API_KEY=ваш_ключ_тут
   ```

3. Запусти dev-сервер:
   ```bash
   npm run dev
   ```

4. Відкрий `http://localhost:3000`.

## Встановлення як PWA на iPhone (Safari)
> Для доступу до мікрофона на мобільному пристрої потрібен HTTPS (наприклад, деплой на Vercel або тунель `cloudflared` / `ngrok`).

1. Відкрий сайт у **Safari**.
2. Натисни кнопку **Поділитися** (Share) → **На початковий екран** (Add to Home Screen).
3. Відкривай Dream Shadow як нативний додаток у повноекранному темному режимі.
