import { Type } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import type { DreamAnalysis } from "@/types/dream";
import { detectDreamLanguage } from "@/lib/format";
import {
  classifyGeminiError,
  DEFAULT_PRIMARY_MODEL,
  generateContentWithFailover,
  logGeminiEvent,
} from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

const ROUTE_NAME = "/api/analyze-dream";

const SYSTEM_PROMPT = `Ти — досвідчений, приземлений аналітик сновидінь у традиції Карла Густава Юнга.

КРИТИЧНЕ ПРАВИЛО МОВИ, СТИЛЮ ТА ЧИСТОТИ:
Визнач мову, якою користувач розповів сон (аудіо або текст — наприклад, українська, російська, англійська, польська), і запиши її 2-літерний ISO-код у поле \`language\` (\`uk\`, \`ru\`, \`en\`, \`pl\` тощо).
І поле \`transcript\`, і ВСІ інші поля JSON (\`title\`, \`archiveTitle\`, \`archiveSummary\`, \`mood\`, \`symbols\`, \`archetypes\`, \`subconscious_message\`, \`reflection_questions\`) пиши ВИКЛЮЧНО ТІЄЮ САМОЮ МОВОЮ.
ПЕРЕКЛАДАТИ сон або розбір на іншу мову КАТЕГОРИЧНО ЗАБОРОНЕНО.
КАТЕГОРИЧНО ЗАБОРОНЕНО змішувати мови в межах однієї відповіді: жодних іншомовних вкраплень, кальок чи суржику (наприклад, в українському розборі заборонено писати російські слова на кшталт «силуэт», «наблюдатель», «вокруг»).
Уважно перевіряй орфографію та граматику — жодних одруківок чи спотворених слів (на кшталт «сексуальшні»).

ПРАВИЛО ТИШІ (ДЛЯ АУДІО):
Якщо на аудіозаписі повна тиша або суто фоновий шум без жодного слова — залиш \`"transcript"\` порожнім (\`""\`).
Якщо чути будь-які людські слова (навіть тихі, короткі чи тестові на кшталт «ало, ало») — обов'язково запиши їх у \`"transcript"\`.

ПРАВИЛА АНАЛІЗУ:
1. Звертайся до користувача на «ти». Пиши простою, живою, сучасною мовою — короткими зрозумілими реченнями, без канцеляризмів, пафосу, поетичної «води», банальних «сонників» і важких академічних термінів (на кшталт «інтроєктована»).
2. Символи (\`symbols\`): ЗАБОРОНЕНО давати загальні підручникові визначення або розмиті абстрактні метафори. Пояснюй кожен символ максимально конкретно й приземлено за **1–2 прості речення**: що саме відбувалося з цим образом у сні і що це може означати в реальному житті людини.
3. Архетипи (\`archetypes\`): називай лише ті, які реально проявилися (Тінь, Персона, Аніма/Анімус, Самість, Трікстер тощо), і коротко, простою мовою пояснюй, через який саме образ.
4. Питання для рефлексії (\`reflection_questions\`): роби їх простими, життєвими й приземленими, щоб людина могла відповісти собі за 5 секунд. Уникай важкої філософії та термінів на кшталт «інтеграція Тіні» — питай про реальні відчуття, ситуації та вибори в житті.
5. Уникай гендерних дієслів у минулому часі, якщо стать користувача прямо не зрозуміла з тексту.
6. Заголовки й опис для архіву (\`archiveTitle\`, \`archiveSummary\`):
   - \`archiveTitle\`: короткий конкретний переказ сюжету сну, 3–7 слів, простими словами, БЕЗ тлумачень, метафор, пафосу й назв архетипів. Приклади: «Ліфт застряг перед співбесідою», «Метро їде не в те місто», «Замкнені двері в бабусиній хаті». ЗАБОРОНЕНО писати абстракції на кшталт «Послання підсвідомого», «Шлях до себе», «Змінений звичний шлях».
   - \`archiveSummary\`: рівно одне речення, що саме відбувалось у сні, простими словами, БЕЗ інтерпретації й психологічних термінів. Приклад: «Їхав на співбесіду, ліфт зупинився між поверхами, двері не відкривались.»
   - Мова \`archiveTitle\` та \`archiveSummary\` — строго мова сну, без суржику чи кальок.

ФОРМАТ ВІДПОВІДІ:
Повертай ВИКЛЮЧНО валідний JSON без markdown-обгорток (\`\`\`json) за такою структурою:
{
  "transcript": "Точний, відредагований від слів-паразитів текст сну МОВОЮ ОРИГІНАЛУ",
  "language": "uk",
  "title": "Коротка атмосферна назва сну (3-5 слів)",
  "archiveTitle": "Конкретний переказ сюжету сну (3-7 слів, без метафор і тлумачень)",
  "archiveSummary": "Одне речення простими словами: що відбувалось у сні, без інтерпретації.",
  "mood": "Основна емоція сну (1-2 слова)",
  "symbols": [
    {
      "name": "Назва символу",
      "meaning": "Максимально конкретне й приземлене пояснення в контексті реального життя (1-2 прості речення)"
    }
  ],
  "archetypes": [
    {
      "name": "Назва архетипу",
      "explanation": "Як саме цей архетип проявився у сні (1-2 прості речення)"
    }
  ],
  "subconscious_message": "Головна думка або внутрішній конфлікт (2-4 короткі зрозумілі речення, без пафосу)",
  "reflection_questions": [
    "Просте життєве питання 1?",
    "Просте життєве питання 2?",
    "Просте життєве питання 3?"
  ]
}`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    transcript: { type: Type.STRING },
    language: { type: Type.STRING },
    title: { type: Type.STRING },
    archiveTitle: { type: Type.STRING },
    archiveSummary: { type: Type.STRING },
    mood: { type: Type.STRING },
    symbols: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          meaning: { type: Type.STRING },
        },
        required: ["name", "meaning"],
      },
    },
    archetypes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ["name", "explanation"],
      },
    },
    subconscious_message: { type: Type.STRING },
    reflection_questions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "transcript",
    "language",
    "title",
    "archiveTitle",
    "archiveSummary",
    "mood",
    "symbols",
    "archetypes",
    "subconscious_message",
    "reflection_questions",
  ],
};

const MAX_AUDIO_BYTES = 18 * 1024 * 1024; // 18 MB inline audio safety limit

function normalizeAudioMimeType(rawMime: string | undefined): string {
  const cleaned = (rawMime || "").split(";")[0].trim().toLowerCase();
  const allowed = new Set([
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "audio/webm",
    "audio/ogg",
    "audio/wav",
    "audio/mpeg",
    "audio/aac",
    "audio/flac",
  ]);
  if (
    cleaned === "audio/x-m4a" ||
    cleaned === "audio/m4a" ||
    cleaned === "video/mp4"
  ) {
    return "audio/mp4";
  }
  if (cleaned === "video/webm") {
    return "audio/webm";
  }
  if (allowed.has(cleaned)) {
    return cleaned;
  }
  return "audio/webm";
}

function isSilentPlaceholder(transcript: string): boolean {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return true;

  if (
    /^[\[\(]\s*(silence|тиша|тишина|noise|шум|no speech|inaudible|музика|music|blank_audio)\s*[\]\)]$/i.test(
      normalized
    )
  ) {
    return true;
  }

  const lettersAndDigits = normalized.replace(/[^\p{L}\p{N}]+/gu, "");
  return lettersAndDigits.length < 2;
}

function repairJsonStrings(input: string): string {
  let result = "";
  let inString = false;
  let escaping = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const code = ch.charCodeAt(0);

    if (!inString) {
      if (ch === '"') {
        inString = true;
      }
      result += ch;
      continue;
    }

    if (escaping) {
      if (
        ch === '"' ||
        ch === "\\" ||
        ch === "/" ||
        ch === "b" ||
        ch === "f" ||
        ch === "n" ||
        ch === "r" ||
        ch === "t"
      ) {
        result += `\\${ch}`;
      } else if (
        ch === "u" &&
        /^[0-9a-fA-F]{4}$/.test(input.slice(i + 1, i + 5))
      ) {
        result += "\\u";
      } else {
        result += `\\\\${ch}`;
      }
      escaping = false;
      continue;
    }

    if (ch === "\\") {
      escaping = true;
      continue;
    }

    if (ch === '"') {
      inString = false;
      result += ch;
      continue;
    }

    if (code < 0x20) {
      if (ch === "\n") result += "\\n";
      else if (ch === "\r") result += "\\r";
      else if (ch === "\t") result += "\\t";
      else result += `\\u${code.toString(16).padStart(4, "0")}`;
      continue;
    }

    result += ch;
  }

  if (escaping) {
    result += "\\\\";
  }

  return result.replace(/,\s*([}\]])/g, "$1");
}

function safeJsonParse(rawText: string): Partial<DreamAnalysis> {
  const stripped = rawText
    .replace(/^\uFEFF/, "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(stripped) as Partial<DreamAnalysis>;
  } catch {
    // Fall through to extraction & repair
  }

  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  const candidate =
    firstBrace !== -1 && lastBrace > firstBrace
      ? stripped.slice(firstBrace, lastBrace + 1)
      : stripped;

  try {
    return JSON.parse(candidate) as Partial<DreamAnalysis>;
  } catch {
    const repaired = repairJsonStrings(candidate);
    return JSON.parse(repaired) as Partial<DreamAnalysis>;
  }
}

function parseGeminiJson(rawText: string): DreamAnalysis {
  const parsed = safeJsonParse(rawText);

  const transcript =
    typeof parsed.transcript === "string" ? parsed.transcript.trim() : "";

  const rawLang =
    typeof parsed.language === "string"
      ? parsed.language.trim().toLowerCase().slice(0, 2)
      : "";
  const language = /^[a-z]{2}$/.test(rawLang)
    ? rawLang
    : detectDreamLanguage(
        `${transcript} ${parsed.title || ""} ${parsed.subconscious_message || ""}`
      );

  const archiveTitle =
    typeof parsed.archiveTitle === "string" ? parsed.archiveTitle.trim() : "";
  const archiveSummary =
    typeof parsed.archiveSummary === "string"
      ? parsed.archiveSummary.trim()
      : "";

  return {
    language,
    title:
      typeof parsed.title === "string" && parsed.title.trim()
        ? parsed.title.trim()
        : "Без назви",
    ...(archiveTitle ? { archiveTitle } : {}),
    ...(archiveSummary ? { archiveSummary } : {}),
    transcript,
    mood:
      typeof parsed.mood === "string" && parsed.mood.trim()
        ? parsed.mood.trim()
        : "Спокійне спостереження",
    symbols: Array.isArray(parsed.symbols)
      ? parsed.symbols.filter(
          (item): item is { name: string; meaning: string } =>
            Boolean(
              item &&
                typeof item.name === "string" &&
                typeof item.meaning === "string"
            )
        )
      : [],
    archetypes: Array.isArray(parsed.archetypes)
      ? parsed.archetypes.filter(
          (item): item is { name: string; explanation: string } =>
            Boolean(
              item &&
                typeof item.name === "string" &&
                typeof item.explanation === "string"
            )
        )
      : [],
    subconscious_message:
      typeof parsed.subconscious_message === "string"
        ? parsed.subconscious_message.trim()
        : "",
    reflection_questions: Array.isArray(parsed.reflection_questions)
      ? parsed.reflection_questions.filter(
          (q): q is string => typeof q === "string" && q.trim().length > 0
        )
      : [],
  };
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  let inputMode: "audio" | "text" = "text";

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      logGeminiEvent(ROUTE_NAME, "error", {
        event: "analyze_dream_error",
        errorType: "MISSING_API_KEY",
        status: 500,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        {
          error:
            "Не знайдено GEMINI_API_KEY. Додай свій ключ Gemini API у файл .env.local та перезапусти сервер.",
          code: "AUTH_FAILED",
        },
        { status: 500 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let audioFile: File | null = null;
    let dreamText = "";
    let explicitMimeType = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const audioEntry = formData.get("audio");
      const textEntry = formData.get("text");
      const mimeEntry = formData.get("mimeType");

      if (audioEntry instanceof File) {
        audioFile = audioEntry;
      }
      if (typeof textEntry === "string") {
        dreamText = textEntry.trim();
      }
      if (typeof mimeEntry === "string") {
        explicitMimeType = mimeEntry;
      }
    } else if (contentType.includes("application/json")) {
      const body = (await request.json()) as { text?: string };
      dreamText = typeof body.text === "string" ? body.text.trim() : "";
    } else {
      logGeminiEvent(ROUTE_NAME, "warn", {
        event: "analyze_dream_error",
        errorType: "BAD_REQUEST",
        status: 400,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        {
          error: "Непідтримуваний формат запиту. Надішли аудіо або текст сну.",
          code: "BAD_REQUEST",
        },
        { status: 400 }
      );
    }

    if (!audioFile && !dreamText) {
      logGeminiEvent(ROUTE_NAME, "warn", {
        event: "analyze_dream_error",
        errorType: "BAD_REQUEST",
        status: 400,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        {
          error: "Порожній запит. Запиши сон голосом або введи текст.",
          code: "BAD_REQUEST",
        },
        { status: 400 }
      );
    }

    inputMode = audioFile ? "audio" : "text";

    let contents;

    if (audioFile) {
      if (audioFile.size === 0) {
        logGeminiEvent(ROUTE_NAME, "warn", {
          event: "analyze_dream_error",
          errorType: "BAD_REQUEST",
          status: 400,
          inputMode,
          durationMs: Date.now() - startedAt,
        });
        return NextResponse.json(
          {
            error: "Аудіозапис порожній. Спробуй записати ще раз.",
            code: "BAD_REQUEST",
          },
          { status: 400 }
        );
      }

      if (audioFile.size > MAX_AUDIO_BYTES) {
        logGeminiEvent(ROUTE_NAME, "warn", {
          event: "analyze_dream_error",
          errorType: "PAYLOAD_TOO_LARGE",
          status: 413,
          inputMode,
          audioBytes: audioFile.size,
          durationMs: Date.now() - startedAt,
        });
        return NextResponse.json(
          {
            error:
              "Аудіофайл завеликий (ліміт ~18 МБ). Спробуй коротший запис.",
            code: "PAYLOAD_TOO_LARGE",
          },
          { status: 413 }
        );
      }

      const arrayBuffer = await audioFile.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString("base64");
      const normalizedMimeType = normalizeAudioMimeType(
        explicitMimeType || audioFile.type
      );

      contents = [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: normalizedMimeType,
                data: base64Audio,
              },
            },
            {
              text: "First, transcribe every spoken word from this audio into the 'transcript' field in its exact original spoken language without translating. Leave 'transcript' empty only if the audio is pure silence with zero recognizable words. Then complete the rest of the JSON analysis purely in that same language.",
            },
          ],
        },
      ];
    } else {
      contents = [
        {
          role: "user",
          parts: [{ text: dreamText }],
        },
      ];
    }

    const { response, model, attempts, usedFallback } =
      await generateContentWithFailover({
        apiKey,
        route: ROUTE_NAME,
        contents,
        inputMode,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.7,
        },
      });

    const rawText = response.text;
    if (!rawText) {
      logGeminiEvent(ROUTE_NAME, "error", {
        event: "analyze_dream_error",
        errorType: "EMPTY_RESPONSE",
        status: 502,
        attempts,
        inputMode,
        model,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        {
          error: "Модель повернула порожню відповідь. Спробуй ще раз.",
          code: "EMPTY_RESPONSE",
        },
        { status: 502 }
      );
    }

    const analysis = parseGeminiJson(rawText);

    if (audioFile && isSilentPlaceholder(analysis.transcript)) {
      logGeminiEvent(ROUTE_NAME, "info", {
        event: "analyze_dream_no_speech",
        errorType: "NO_SPEECH",
        status: 422,
        attempts,
        inputMode,
        model,
        audioBytes: audioFile.size,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        {
          error: "Не почув мови, спробуй ще раз",
          code: "NO_SPEECH",
        },
        { status: 422 }
      );
    }

    if (!analysis.transcript && dreamText) {
      analysis.transcript = dreamText;
    }

    const totalDurationMs = Date.now() - startedAt;

    logGeminiEvent(ROUTE_NAME, "info", {
      event: "analyze_dream_success",
      status: 200,
      model,
      usedFallback,
      attempts,
      inputMode,
      durationMs: totalDurationMs,
    });

    return NextResponse.json(analysis, {
      status: 200,
      headers: {
        "X-Analyze-Attempts": String(attempts),
        "X-Analyze-Model": model,
        "X-Analyze-Duration-Ms": String(totalDurationMs),
      },
    });
  } catch (error) {
    const errMeta =
      error && typeof error === "object"
        ? (error as { _geminiModel?: string; _geminiAttempts?: number })
        : {};
    const failedModel = errMeta._geminiModel || DEFAULT_PRIMARY_MODEL;
    const attempts = errMeta._geminiAttempts || 1;
    const classified = classifyGeminiError(error, failedModel);
    const durationMs = Date.now() - startedAt;

    logGeminiEvent(ROUTE_NAME, "error", {
      event: "analyze_dream_error",
      errorType: classified.errorType,
      status: classified.httpStatus,
      upstreamStatus: classified.upstreamStatus,
      retryable: classified.retryable,
      attempts,
      inputMode,
      model: failedModel,
      durationMs,
    });

    return NextResponse.json(
      {
        error: classified.userMessage,
        code: classified.code,
        errorType: classified.errorType,
        retryable: classified.retryable,
      },
      { status: classified.httpStatus }
    );
  }
}
