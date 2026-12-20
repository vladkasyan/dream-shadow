"use client";

import { useEffect, useState, type RefObject } from "react";

type PhoneDemoMode = "idle" | "recording" | "text" | "analyzing" | "result";

const WAVE_DELAYS = [
  "0s",
  "0.12s",
  "0.24s",
  "0.06s",
  "0.3s",
  "0.18s",
  "0.36s",
  "0.1s",
  "0.26s",
  "0.04s",
  "0.2s",
  "0.14s",
  "0.28s",
  "0.08s",
  "0.22s",
  "0.16s",
];

const TEXT_PLACEHOLDER =
  "Мені снилася річка на світанку, а на березі стояв білий кінь зі срібним ключем…";

interface PhoneMockupProps {
  phoneRef?: RefObject<HTMLDivElement | null>;
  glintRef?: RefObject<HTMLDivElement | null>;
}

function fmtPhoneTime(sec: number): string {
  return `0${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** Realistic titanium iPhone (~393/852 ratio) with interactive client-only Dream Shadow demo. */
export function PhoneMockup({ phoneRef, glintRef }: PhoneMockupProps) {
  const [mode, setMode] = useState<PhoneDemoMode>("idle");
  const [recSec, setRecSec] = useState(0);
  const [draftText, setDraftText] = useState("");
  const [todayLabel, setTodayLabel] = useState("четвер, 17 грудня");

  useEffect(() => {
    try {
      const fmt = new Intl.DateTimeFormat("uk-UA", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
      setTodayLabel(fmt.format(new Date()));
    } catch {
      // Keep SSR default
    }
  }, []);

  useEffect(() => {
    if (mode !== "recording") return;
    setRecSec(0);
    const id = window.setInterval(() => {
      setRecSec((prev) => (prev < 180 ? prev + 1 : prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  useEffect(() => {
    if (mode !== "analyzing") return;
    const id = window.setTimeout(() => setMode("result"), 2000);
    return () => window.clearTimeout(id);
  }, [mode]);

  return (
    <div className="ds-phone" ref={phoneRef}>
      <span className="ds-hw ds-hw-action" aria-hidden="true" />
      <span className="ds-hw ds-hw-vol-up" aria-hidden="true" />
      <span className="ds-hw ds-hw-vol-down" aria-hidden="true" />
      <span className="ds-hw ds-hw-power" aria-hidden="true" />

      <div className="ds-bezel">
        <div className="ds-screen">
          <div className="ds-glare" ref={glintRef} aria-hidden="true" />
          <div className="ds-island" aria-hidden="true" />

          <div className="ds-statusbar" aria-hidden="true">
            <span>8:04</span>
            <span className="ds-sicons">
              <svg viewBox="0 0 18 12" fill="currentColor">
                <rect x="0" y="7" width="3" height="5" rx="1" />
                <rect x="4.5" y="5" width="3" height="7" rx="1" />
                <rect x="9" y="2.5" width="3" height="9.5" rx="1" />
                <rect x="13.5" y="0" width="3" height="12" rx="1" opacity=".35" />
              </svg>
              <svg
                viewBox="0 0 16 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="M1.5 4a10 10 0 0 1 13 0M4 7a6 6 0 0 1 8 0" />
                <circle cx="8" cy="10" r="1.1" fill="currentColor" stroke="none" />
              </svg>
              <svg viewBox="0 0 27 12">
                <rect
                  x=".5"
                  y=".5"
                  width="21"
                  height="11"
                  rx="3.5"
                  fill="none"
                  stroke="currentColor"
                  opacity=".4"
                />
                <rect x="2" y="2" width="15" height="8" rx="2" fill="currentColor" />
                <path
                  d="M24.5 4v4a2.2 2.2 0 0 0 0-4z"
                  fill="currentColor"
                  opacity=".4"
                />
              </svg>
            </span>
          </div>

          {/* Header */}
          {mode === "result" ? (
            <div className="ds-app-head" style={{ alignItems: "center" }}>
              <button
                type="button"
                onClick={() => setMode("idle")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--ds-ink-2)",
                  fontSize: "4cqw",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                ← Назад
              </button>
              <span
                style={{
                  fontSize: "3.1cqw",
                  fontWeight: 600,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "var(--ds-gold)",
                  background: "var(--ds-gold-soft)",
                  border: "1px solid rgba(245,158,11,.3)",
                  padding: "1cqw 2.6cqw",
                  borderRadius: "999px",
                }}
              >
                приклад
              </span>
            </div>
          ) : (
            <div className="ds-app-head">
              <div>
                <div className="ds-app-brand">
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <path
                      d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
                      fill="#818CF8"
                    />
                    <circle cx="80" cy="22" r="4" fill="#F59E0B" />
                  </svg>
                  Dream Shadow
                </div>
                <div className="ds-app-date">{todayLabel}</div>
              </div>
              <div className="ds-lang" aria-hidden="true">
                <span className="on">UA</span>
                <span>EN</span>
              </div>
            </div>
          )}

          {/* Idle & Recording states */}
          {(mode === "idle" || mode === "recording") && (
            <>
              <div className="ds-greeting">
                <h2>
                  {mode === "recording" ? "Слухаю тебе…" : "Що тобі снилося?"}
                </h2>
                <p>
                  {mode === "recording"
                    ? "Говори вільно — усе збережеться"
                    : "Нашепочи його, поки він не розчинився"}
                </p>
              </div>

              <div className="ds-mic-zone">
                {mode === "recording" && (
                  <div className="ds-phone-wave" aria-hidden="true">
                    {WAVE_DELAYS.map((delay, idx) => (
                      <i key={idx} style={{ animationDelay: delay }} />
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setMode(mode === "recording" ? "analyzing" : "recording")
                  }
                  aria-label={
                    mode === "recording"
                      ? "Зупинити запис та розібрати сон"
                      : "Спробувати голосовий запис у демо"
                  }
                  className={`ds-mic-btn ${
                    mode === "recording" ? "is-recording" : ""
                  }`}
                >
                  {mode === "recording" ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="7" y="7" width="10" height="10" rx="2.5" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="9" y="2.5" width="6" height="11" rx="3" />
                      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
                    </svg>
                  )}
                </button>

                <p className="ds-mic-status">
                  {mode === "recording" ? (
                    <>
                      Слухаю тебе… <b>{fmtPhoneTime(recSec)}</b>
                    </>
                  ) : (
                    "Натисни один раз і розкажи свій сон (до 3 хв)"
                  )}
                </p>

                {mode === "recording" ? (
                  <div className="ds-rec-actions">
                    <button
                      type="button"
                      className="ds-rec-stop"
                      onClick={() => setMode("analyzing")}
                    >
                      Стоп → розбір
                    </button>
                    <button
                      type="button"
                      className="ds-rec-cancel"
                      onClick={() => setMode("idle")}
                    >
                      Скасувати
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="ds-text-btn"
                    onClick={() => setMode("text")}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                    Написати текстом
                  </button>
                )}
              </div>

              <p className="ds-app-foot">
                AI-розбір • Архів зберігається лише локально
              </p>
            </>
          )}

          {/* Text state */}
          {mode === "text" && (
            <>
              <div className="ds-greeting" style={{ marginTop: "7%" }}>
                <h2>Що тобі снилося?</h2>
                <p>Занотуй образи, емоції та деталі, які запам’яталися</p>
              </div>
              <div className="ds-phone-text-box">
                <textarea
                  className="ds-phone-textarea"
                  data-clarity-mask="true"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={TEXT_PLACEHOLDER}
                  aria-label="Текст сну (демо)"
                />
                <button
                  type="button"
                  className="ds-phone-primary"
                  onClick={() => setMode("analyzing")}
                >
                  Розібрати сон
                </button>
                <button
                  type="button"
                  className="ds-phone-back"
                  onClick={() => setMode("idle")}
                >
                  ← Повернутися до запису голосом
                </button>
              </div>
            </>
          )}

          {/* Analyzing spinner state (~2s) */}
          {mode === "analyzing" && (
            <div className="ds-phone-loading">
              <div className="ds-phone-spinner">
                <svg
                  viewBox="0 0 100 100"
                  style={{
                    width: "11cqw",
                    height: "11cqw",
                    filter: "drop-shadow(0 0 12px rgba(129,140,248,.65))",
                  }}
                  aria-hidden="true"
                >
                  <path
                    d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
                    fill="#818CF8"
                  />
                  <circle cx="80" cy="22" r="4" fill="#F59E0B" />
                </svg>
              </div>
              <h3
                style={{
                  marginTop: "6cqw",
                  fontFamily: "var(--font-serif), Lora, serif",
                  fontStyle: "italic",
                  fontSize: "5.2cqw",
                  lineHeight: 1.35,
                }}
              >
                Занурююся в образи сну...
              </h3>
              <p
                style={{
                  marginTop: "2.2cqw",
                  fontSize: "3.5cqw",
                  color: "var(--ds-ink-3)",
                }}
              >
                Символи, архетипи, питання
              </p>
            </div>
          )}

          {/* Result card state */}
          {mode === "result" && (
            <div className="ds-phone-result">
              <div>
                <h3
                  style={{
                    fontFamily: "var(--font-serif), Lora, serif",
                    fontSize: "6.4cqw",
                    fontWeight: 500,
                    lineHeight: 1.18,
                  }}
                >
                  Річка на світанку
                </h3>
                <p
                  style={{
                    marginTop: "1cqw",
                    fontSize: "3.2cqw",
                    color: "var(--ds-ink-3)",
                  }}
                >
                  сон → розбір за 15 секунд
                </p>
              </div>

              <div
                style={{
                  padding: "3.6cqw",
                  borderRadius: "4.4cqw",
                  background: "rgba(255,255,255,.04)",
                  border: "1px solid var(--ds-line)",
                }}
              >
                <div
                  style={{
                    fontSize: "2.8cqw",
                    fontWeight: 600,
                    letterSpacing: "0.16em",
                    textTransform: "uppercase",
                    color: "var(--ds-ink-3)",
                    marginBottom: "1.6cqw",
                  }}
                >
                  Ключові символи
                </div>
                <p style={{ fontSize: "3.6cqw", lineHeight: 1.45, color: "var(--ds-ink-2)" }}>
                  <b style={{ color: "var(--ds-ink)" }}>Срібний ключ</b> — доступ
                  до власного рішення, яке вже поруч.
                </p>
              </div>

              <div
                style={{
                  padding: "3.6cqw",
                  borderRadius: "4.4cqw",
                  background: "rgba(255,255,255,.04)",
                  border: "1px solid var(--ds-line)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "1.6cqw",
                  }}
                >
                  <span
                    style={{
                      fontSize: "2.8cqw",
                      fontWeight: 600,
                      letterSpacing: "0.16em",
                      textTransform: "uppercase",
                      color: "var(--ds-ink-3)",
                    }}
                  >
                    Архетипи
                  </span>
                  <span
                    style={{
                      fontSize: "3.1cqw",
                      fontWeight: 600,
                      color: "#FBBF24",
                      background: "var(--ds-gold-soft)",
                      border: "1px solid rgba(245,158,11,.35)",
                      padding: "0.8cqw 2.4cqw",
                      borderRadius: "999px",
                    }}
                  >
                    Провідник
                  </span>
                </div>
                <p style={{ fontSize: "3.6cqw", lineHeight: 1.45, color: "var(--ds-ink-2)" }}>
                  Спокійна внутрішня опора у момент переходу.
                </p>
              </div>

              <div
                style={{
                  padding: "3.6cqw",
                  borderRadius: "4.4cqw",
                  background: "rgba(245,158,11,.07)",
                  border: "1px solid rgba(245,158,11,.18)",
                }}
              >
                <div
                  style={{
                    fontSize: "2.8cqw",
                    fontWeight: 600,
                    letterSpacing: "0.16em",
                    textTransform: "uppercase",
                    color: "var(--ds-gold)",
                    marginBottom: "1.4cqw",
                  }}
                >
                  Питання для рефлексії
                </div>
                <p
                  style={{
                    fontFamily: "var(--font-serif), Lora, serif",
                    fontStyle: "italic",
                    fontSize: "3.7cqw",
                    lineHeight: 1.45,
                    color: "#F5E7CE",
                  }}
                >
                  Які двері ти зараз вагаєшся відчинити?
                </p>
              </div>
            </div>
          )}

          {/* Tabbar + Home Indicator */}
          <nav className="ds-tabbar" aria-hidden="true">
            <button
              type="button"
              className="ds-tab on"
              onClick={() => setMode("idle")}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="9" y="2.5" width="6" height="11" rx="3" />
                <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
              </svg>
              Запис
            </button>
            <span className="ds-tab">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z" />
                <path d="M4 19a2 2 0 0 1 2-2h13" />
              </svg>
              Архів
              <span className="ds-badge">3</span>
            </span>
          </nav>
          <span className="ds-home-indicator" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
