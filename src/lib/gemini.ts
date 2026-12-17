import {
  GoogleGenAI,
  type GenerateContentConfig,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";

export const DEFAULT_PRIMARY_MODEL = "gemini-3.1-flash-lite";
export const DEFAULT_MODEL_CHAIN = [
  "gemini-3.1-flash-lite", // 1) Primary (500 RPD)
  "gemini-3.5-flash-lite", // 2) First fallback (500 RPD)
  "gemini-3.8-flash", // 3) Emergency fallback (20 RPD)
  "gemini-4-hydrogen", // 4) Emergency fallback (20 RPD)
] as const;

export const PER_ATTEMPT_TIMEOUT_MS = 12_000;
export const FAILOVER_DELAY_MS = 300;
export const TOTAL_TIME_BUDGET_MS = 50_000;

export type GeminiErrorType =
  | "MISSING_API_KEY"
  | "BAD_REQUEST"
  | "PAYLOAD_TOO_LARGE"
  | "NO_SPEECH"
  | "AUTH_ERROR"
  | "MODEL_NOT_FOUND"
  | "RATE_LIMIT"
  | "SERVICE_UNAVAILABLE"
  | "UPSTREAM_5XX"
  | "TIMEOUT"
  | "EMPTY_RESPONSE"
  | "PARSE_ERROR"
  | "UNKNOWN_ERROR";

export interface ClassifiedGeminiError {
  errorType: GeminiErrorType;
  httpStatus: number;
  upstreamStatus: number | null;
  retryable: boolean;
  code: string;
  userMessage: string;
}

export interface FailoverGenerateOptions {
  apiKey: string;
  route: string;
  contents: GenerateContentParameters["contents"];
  config?: GenerateContentConfig;
  inputMode?: "audio" | "text" | "chat";
  timeoutMs?: number;
}

export interface FailoverGenerateResult {
  response: GenerateContentResponse;
  model: string;
  attempts: number;
  durationMs: number;
  usedFallback: boolean;
}

export function resolveGeminiModels(): string[] {
  const envList = process.env.GEMINI_MODELS;
  if (envList && envList.trim()) {
    const parsed = envList
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const unique = Array.from(new Set(parsed));
    if (unique.length > 0) {
      return unique;
    }
  }

  const envPrimary = process.env.GEMINI_MODEL?.trim();
  const envFallback = process.env.GEMINI_FALLBACK_MODEL?.trim();

  // If GEMINI_MODEL is explicitly set to gemini-3.5-flash-lite, keep gemini-3.1-flash-lite first
  // so 3.5-flash-lite stays as fallback #1 instead of causing 503/504 stalls on attempt 1.
  const ordered: string[] = [];
  if (envPrimary && envPrimary !== "gemini-3.5-flash-lite") {
    ordered.push(envPrimary);
  }
  if (envFallback) {
    if (ordered.length === 0) {
      ordered.push(DEFAULT_PRIMARY_MODEL, envFallback);
    } else {
      ordered.push(envFallback);
    }
  }

  ordered.push(...DEFAULT_MODEL_CHAIN);
  return Array.from(new Set(ordered.filter(Boolean)));
}

export function logGeminiEvent(
  route: string,
  level: "info" | "warn" | "error",
  payload: Record<string, unknown>
) {
  // Structured log for Vercel Logs — never includes dream text, transcript, or user messages
  const line = JSON.stringify({
    route,
    timestamp: new Date().toISOString(),
    ...payload,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

function extractStatusCode(error: unknown): number | null {
  if (error && typeof error === "object") {
    const record = error as { status?: unknown; code?: unknown };
    if (typeof record.status === "number") return record.status;
    if (typeof record.code === "number") return record.code;
  }
  const message = error instanceof Error ? error.message : String(error ?? "");
  const jsonCodeMatch = message.match(/"code"\s*:\s*(\d{3})/);
  if (jsonCodeMatch) return Number(jsonCodeMatch[1]);
  const statusMatch = message.match(
    /\b(400|401|403|404|408|413|422|429|500|502|503|504)\b/
  );
  if (statusMatch) return Number(statusMatch[1]);
  return null;
}

function isAbortOrTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { name?: string; code?: string; message?: string; cause?: unknown };
  const name = (err.name || "").toLowerCase();
  const code = (err.code || "").toLowerCase();
  const msg = (err.message || "").toLowerCase();

  if (
    name === "timeouterror" ||
    name === "aborterror" ||
    code === "abort_err" ||
    code === "etimedout" ||
    msg.includes("aborted due to timeout") ||
    msg.includes("the operation was aborted") ||
    msg.includes("timed out") ||
    msg.includes("timeout") ||
    msg.includes("deadline_exceeded")
  ) {
    return true;
  }

  if (err.cause && err.cause !== error) {
    return isAbortOrTimeoutError(err.cause);
  }
  return false;
}

export function classifyGeminiError(
  error: unknown,
  modelName?: string
): ClassifiedGeminiError {
  if (error instanceof SyntaxError) {
    return {
      errorType: "PARSE_ERROR",
      httpStatus: 502,
      upstreamStatus: null,
      retryable: false,
      code: "PARSE_ERROR",
      userMessage:
        "Не вдалося опрацювати формат відповіді моделі. Спробуй ще раз.",
    };
  }

  if (isAbortOrTimeoutError(error)) {
    return {
      errorType: "TIMEOUT",
      httpStatus: 504,
      upstreamStatus: 504,
      retryable: true,
      code: "TIMEOUT",
      userMessage:
        "AI-сервіс відповідав занадто довго. Спробуй ще раз — твій сон збережено.",
    };
  }

  const rawMessage =
    error instanceof Error ? error.message : String(error ?? "");
  const lower = rawMessage.toLowerCase();
  const upstreamStatus = extractStatusCode(error);

  if (
    upstreamStatus === 401 ||
    upstreamStatus === 403 ||
    lower.includes("api key") ||
    lower.includes("permission_denied")
  ) {
    return {
      errorType: "AUTH_ERROR",
      httpStatus: 401,
      upstreamStatus,
      retryable: false,
      code: "AUTH_FAILED",
      userMessage: "Невірний GEMINI_API_KEY. Перевір ключ у .env.local.",
    };
  }

  if (
    upstreamStatus === 404 ||
    lower.includes("not_found") ||
    lower.includes("no longer available")
  ) {
    return {
      errorType: "MODEL_NOT_FOUND",
      httpStatus: 404,
      upstreamStatus,
      retryable: false,
      code: "MODEL_NOT_FOUND",
      userMessage: `Модель ${modelName || DEFAULT_PRIMARY_MODEL} недоступна для цього ключа API.`,
    };
  }

  if (
    upstreamStatus === 429 ||
    lower.includes("quota") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit")
  ) {
    return {
      errorType: "RATE_LIMIT",
      httpStatus: 429,
      upstreamStatus: upstreamStatus ?? 429,
      retryable: true,
      code: "RATE_LIMIT",
      userMessage:
        "Перевищено ліміт запитів Gemini API. Зачекай хвилину й спробуй знову.",
    };
  }

  if (
    upstreamStatus === 503 ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded")
  ) {
    return {
      errorType: "SERVICE_UNAVAILABLE",
      httpStatus: 503,
      upstreamStatus: 503,
      retryable: true,
      code: "SERVICE_UNAVAILABLE",
      userMessage:
        "AI-сервіс тимчасово перевантажений. Спробуй ще раз за кілька секунд — твій сон збережено.",
    };
  }

  if (upstreamStatus !== null && upstreamStatus >= 500 && upstreamStatus < 600) {
    return {
      errorType: "UPSTREAM_5XX",
      httpStatus: 502,
      upstreamStatus,
      retryable: true,
      code: "UPSTREAM_5XX",
      userMessage:
        "Тимчасовий збій на боці AI-сервісу. Спробуй ще раз — твій сон збережено.",
    };
  }

  return {
    errorType: "UNKNOWN_ERROR",
    httpStatus: 500,
    upstreamStatus,
    retryable: false,
    code: "GENERIC",
    userMessage: "Не вдалося розшифрувати сон. Спробуй ще раз.",
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateContentWithFailover(
  options: FailoverGenerateOptions
): Promise<FailoverGenerateResult> {
  const {
    apiKey,
    route,
    contents,
    config,
    inputMode = "text",
    timeoutMs = PER_ATTEMPT_TIMEOUT_MS,
  } = options;

  const models = resolveGeminiModels();
  const primaryModel = models[0] ?? DEFAULT_PRIMARY_MODEL;
  // Strictly max 1 attempt per model in the failover chain
  const attemptPlan = models;

  const ai = new GoogleGenAI({ apiKey });
  const startedAt = Date.now();
  let lastError: unknown;

  for (let i = 0; i < attemptPlan.length; i += 1) {
    const model = attemptPlan[i];
    const attemptNumber = i + 1;
    const attemptStart = Date.now();
    const remainingBudget = TOTAL_TIME_BUDGET_MS - (attemptStart - startedAt);
    const effectiveTimeoutMs = Math.max(
      3000,
      Math.min(timeoutMs, remainingBudget)
    );

    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          ...config,
          abortSignal: AbortSignal.timeout(effectiveTimeoutMs),
        },
      });

      const durationMs = Date.now() - startedAt;
      const attemptDurationMs = Date.now() - attemptStart;
      const usedFallback = model !== primaryModel;

      logGeminiEvent(route, "info", {
        event: "gemini_success",
        status: 200,
        model,
        usedFallback,
        attempts: attemptNumber,
        attemptDurationMs,
        durationMs,
        inputMode,
      });

      return {
        response,
        model,
        attempts: attemptNumber,
        durationMs,
        usedFallback,
      };
    } catch (err) {
      lastError = err;
      const classified = classifyGeminiError(err, model);
      const attemptDurationMs = Date.now() - attemptStart;
      const elapsedMs = Date.now() - startedAt;
      const hasNextAttempt = i + 1 < attemptPlan.length;
      const nextModel = hasNextAttempt ? attemptPlan[i + 1] : null;

      const canFailover =
        classified.retryable &&
        hasNextAttempt &&
        elapsedMs + FAILOVER_DELAY_MS + 3000 < TOTAL_TIME_BUDGET_MS;

      if (!canFailover) {
        // Attach metadata for caller error handler
        if (err && typeof err === "object") {
          Object.assign(err, {
            _geminiModel: model,
            _geminiAttempts: attemptNumber,
          });
        }
        throw err;
      }

      logGeminiEvent(route, "warn", {
        event: "gemini_failover",
        errorType: classified.errorType,
        status: classified.httpStatus,
        upstreamStatus: classified.upstreamStatus,
        attempt: attemptNumber,
        model,
        nextModel,
        switchedModel: nextModel !== model,
        failoverDelayMs: FAILOVER_DELAY_MS,
        attemptDurationMs,
        durationMs: elapsedMs,
        inputMode,
      });

      await sleep(FAILOVER_DELAY_MS);
    }
  }

  throw lastError;
}
