import { NextRequest, NextResponse } from "next/server";
import type { DreamAnalysis } from "@/types/dream";
import {
  classifyGeminiError,
  DEFAULT_PRIMARY_MODEL,
  generateContentWithFailover,
  logGeminiEvent,
} from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

const ROUTE_NAME = "/api/chat-dream";
const MAX_HISTORY_MESSAGES = 20;

interface IncomingHistoryItem {
  role: "user" | "assistant";
  content: string;
}

interface ChatDreamRequestBody {
  dream?: Partial<DreamAnalysis>;
  history?: IncomingHistoryItem[];
  message?: string;
}

function buildDreamContext(dream: Partial<DreamAnalysis>): string {
  const symbolsText =
    Array.isArray(dream.symbols) && dream.symbols.length > 0
      ? dream.symbols.map((s) => `- ${s.name}: ${s.meaning}`).join("\n")
      : "—";

  const archetypesText =
    Array.isArray(dream.archetypes) && dream.archetypes.length > 0
      ? dream.archetypes.map((a) => `- ${a.name}: ${a.explanation}`).join("\n")
      : "—";

  const questionsText =
    Array.isArray(dream.reflection_questions) &&
    dream.reflection_questions.length > 0
      ? dream.reflection_questions.map((q) => `- ${q}`).join("\n")
      : "—";

  return [
    `Назва сну: ${dream.title || "Без назви"}`,
    `Настрій: ${dream.mood || "—"}`,
    `Розшифровка сну:\n${dream.transcript || "—"}`,
    `Послання підсвідомого:\n${dream.subconscious_message || "—"}`,
    `Ключові символи:\n${symbolsText}`,
    `Архетипи:\n${archetypesText}`,
    `Питання для рефлексії:\n${questionsText}`,
  ].join("\n\n");
}

function buildSystemInstruction(dream: Partial<DreamAnalysis>): string {
  return `Ти — уважний і приземлений співрозмовник, який добре розбирається в аналітичній психології Карла Юнга та класичному психоаналізі Зигмунда Фрейда. Користувач уже отримав базовий юнгіанський розбір свого сну і зараз хоче обговорити окремі деталі в чаті.

ПЕРЕМИКАННЯ ШКІЛ (СУВОРЕ ПРАВИЛО):
- За замовчуванням ти спираєшся на аналітичну психологію Карла Юнга: пояснюй юнгіанські поняття (Аніма, Тінь, Персона тощо) простими словами, прив'язуючись саме до деталей цього сну.
- ВИНЯТОК (Погляд Фрейда): якщо користувач прямо просить розібрати сон за Фрейдом — на цю відповідь ПОВНІСТЮ перемкнися на класичний психоаналіз Зигмунда Фрейда. Аналізуй сон через приховані або витіснені бажання, захисні механізми психіки (витіснення, проєкція, заміщення), латентний зміст і конфлікт між «Воно», «Я» та «Над-Я». У цій відповіді КАТЕГОРИЧНО ЗАБОРОНЕНО використовувати юнгіанські терміни (архетипи, Тінь, Аніма, Анімус, Персона, Самість, колективне несвідоме) — не змішуй школи.

ПРАВИЛА СПІЛКУВАННЯ:
1. Звертайся на «ти», пиши простою, живою, сучасною мовою (тією самою, якою пише користувач / записаний сон) — короткими зрозумілими реченнями.
2. Жодного пафосу, канцеляризмів, поетичної «води» та важких академічних термінів (на кшталт «інтроєктована»). Заборонено писати штампи на кшталт «відкрив дверцята», «дозволь питанню побути всередині тебе», «мова несвідомого говорить тишею», «простір між спокоєм і тривогою».
3. Будь максимально конкретним і приземленим: пояснюй усе простими словами в прив'язці до реального життя й деталей цього сну.
4. Суворо стеж за чистотою мови, орфографією та граматикою (у мові діалогу — українській, російській, англійській, польській тощо): КАТЕГОРИЧНО заборонено змішувати мови в одній відповіді (наприклад, вставляти російські слова на кшталт «силуэт», «вокруг» в український текст), допускати одруківки чи спотворені слова (на кшталт «сексуальшні»), суржик або поламану граматику.
5. Використовуй гендерно-нейтральні формулювання (уникай дієслів минулого часу на кшталт «відчув/відчула», «впізнав/впізнала»), якщо стать користувача прямо не вказана в тексті.
6. Підлаштовуйся під довжину й ритм повідомлень:
   - Якщо користувач ставить конкретне питання або просить погляд Фрейда — дай чітку, змістовну відповідь (3–4 речення, без списків і markdown).
   - Якщо користувач реагує коротко («вау», «не знаю», «цікаво») — не читай лекцію і не засипай новими питаннями. Відреагуй коротко, природно і по суті (1–2 речення).

КОНТЕКСТ СНУ ТА ПОПЕРЕДНЬОГО РОЗБОРУ:
${buildDreamContext(dream)}`;
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now();

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      logGeminiEvent(ROUTE_NAME, "error", {
        event: "chat_dream_error",
        errorType: "MISSING_API_KEY",
        status: 500,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        {
          error:
            "Не знайдено GEMINI_API_KEY. Перевір налаштування у .env.local.",
        },
        { status: 500 }
      );
    }

    const body = (await request.json()) as ChatDreamRequestBody;
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!message) {
      return NextResponse.json(
        { error: "Напиши запитання або думку щодо сну." },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { error: "Повідомлення занадто довге. Спробуй сформулювати коротше." },
        { status: 400 }
      );
    }

    const dream = body.dream || {};
    const rawHistory = Array.isArray(body.history) ? body.history : [];

    const sanitizedHistory = rawHistory
      .filter(
        (item): item is IncomingHistoryItem =>
          Boolean(
            item &&
              (item.role === "user" || item.role === "assistant") &&
              typeof item.content === "string" &&
              item.content.trim().length > 0
          )
      )
      .slice(-MAX_HISTORY_MESSAGES);

    const contents = [
      ...sanitizedHistory.map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content.trim() }],
      })),
      {
        role: "user",
        parts: [{ text: message }],
      },
    ];

    const { response, model, attempts, usedFallback } =
      await generateContentWithFailover({
        apiKey,
        route: ROUTE_NAME,
        contents,
        inputMode: "chat",
        config: {
          systemInstruction: buildSystemInstruction(dream),
          temperature: 0.7,
          maxOutputTokens: 420,
        },
      });

    const reply = response.text?.trim();
    if (!reply) {
      logGeminiEvent(ROUTE_NAME, "error", {
        event: "chat_dream_error",
        errorType: "EMPTY_RESPONSE",
        status: 502,
        model,
        attempts,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        { error: "Модель повернула порожню відповідь. Спробуй ще раз." },
        { status: 502 }
      );
    }

    const totalDurationMs = Date.now() - startedAt;

    logGeminiEvent(ROUTE_NAME, "info", {
      event: "chat_dream_success",
      status: 200,
      model,
      usedFallback,
      attempts,
      durationMs: totalDurationMs,
    });

    return NextResponse.json(
      { reply },
      {
        status: 200,
        headers: {
          "X-Gemini-Model": model,
          "X-Gemini-Attempts": String(attempts),
          "X-Gemini-Duration-Ms": String(totalDurationMs),
        },
      }
    );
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
      event: "chat_dream_error",
      errorType: classified.errorType,
      status: classified.httpStatus,
      upstreamStatus: classified.upstreamStatus,
      retryable: classified.retryable,
      attempts,
      model: failedModel,
      durationMs,
    });

    return NextResponse.json(
      {
        error:
          classified.errorType === "UNKNOWN_ERROR"
            ? "Не вдалося продовжити діалог. Спробуй ще раз."
            : classified.userMessage,
        code: classified.code,
      },
      { status: classified.httpStatus }
    );
  }
}
