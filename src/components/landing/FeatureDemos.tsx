"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const BIG_WAVE_BARS = Array.from({ length: 36 }, (_, idx) => ({
  delay: `${((idx * 0.19) % 1.1).toFixed(2)}s`,
  duration: `${(0.8 + ((idx * 0.23) % 0.7)).toFixed(2)}s`,
}));

export function VoiceFeatureDemo() {
  const [seconds, setSeconds] = useState(141); // 02:21 and ticking live

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setSeconds((prev) => (prev >= 179 ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const formatted = `0${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(
    2,
    "0"
  )}`;

  return (
    <div className="ds-demo-card">
      <p className="ds-demo-label">Запис сну</p>
      <div className="ds-voice-state">
        <span className="ds-rec-dot" aria-hidden="true" />
        Слухаю тебе…
        <span className="ds-voice-time">{formatted}</span>
      </div>
      <div className="ds-big-wave" aria-hidden="true">
        {BIG_WAVE_BARS.map((bar, idx) => (
          <i
            key={idx}
            style={{
              animationDelay: bar.delay,
              animationDuration: bar.duration,
            }}
          />
        ))}
      </div>
      <p className="ds-voice-quote">
        «…і я сідаю в метро, а поїзд їде не туди, де треба, і станції взагалі{" "}
        <b>не з мого міста</b>…»
      </p>
    </div>
  );
}

export function AnalysisFeatureDemo() {
  const [lens, setLens] = useState<"jung" | "freud">("jung");
  const textRef = useRef<HTMLParagraphElement | null>(null);

  const switchLens = (next: "jung" | "freud") => {
    if (next === lens) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !textRef.current) {
      setLens(next);
      return;
    }
    gsap.to(textRef.current, {
      opacity: 0,
      y: 6,
      filter: "blur(4px)",
      duration: 0.16,
      onComplete: () => {
        setLens(next);
        if (textRef.current) {
          gsap.to(textRef.current, {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 0.28,
            clearProps: "filter,transform",
          });
        }
      },
    });
  };

  return (
    <div className="ds-demo-card">
      <p className="ds-demo-label">Приклад розбору</p>
      <h4 className="ds-dream-title">Метро у незвідані світи</h4>
      <p className="ds-dream-meta">сон → розбір за 15 секунд</p>
      <div className="ds-chips">
        <span className="ds-chip">символ: метро</span>
        <span className="ds-chip">символ: чуже місто</span>
        <span className="ds-chip gold">архетип: Трікстер</span>
      </div>

      <p className="ds-analysis-text" ref={textRef}>
        {lens === "jung" ? (
          <>
            Поїзд, що везе не туди, — образ руху, який ти{" "}
            <b>не контролюєш</b>. Трікстер у сні ламає маршрут саме там, де ти
            звик їхати на автоматі.
          </>
        ) : (
          <>
            Метро тут — <b>витіснене бажання</b> з’їхати з маршруту, який ти сам
            собі прописав. Чуже місто — те, куди свідомо ти собі їхати не
            дозволяєш.
          </>
        )}
      </p>

      <div className="ds-lens-tabs" role="tablist" aria-label="Погляд на сон">
        <button
          type="button"
          role="tab"
          aria-selected={lens === "jung"}
          className={lens === "jung" ? "on" : ""}
          onClick={() => switchLens("jung")}
        >
          Очима Юнга
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={lens === "freud"}
          className={lens === "freud" ? "on" : ""}
          onClick={() => switchLens("freud")}
        >
          Очима Фрейда
        </button>
      </div>

      <div className="ds-reflect">
        <p className="ds-r-label">Питання для рефлексії</p>
        <p>
          Куди ти зараз їдеш на автоматі — і що буде, якщо маршрут раптом
          зміниться?
        </p>
      </div>
    </div>
  );
}

const ARCHIVE_SAMPLES = [
  {
    title: "Метро у незвідані світи",
    meta: "сьогодні, 08:04 · голосом",
    tag: "Трікстер",
    note: "Маршрут, що веде не туди — сигнал вийти з режиму автопілота.",
  },
  {
    title: "Сходи, що не закінчуються",
    meta: "вчора, 07:31 · голосом",
    tag: "Тінь",
    note: "Відчуття постійного підйому без перепочинку вказує на накопичену втому.",
  },
  {
    title: "Море за вікном гуртожитку",
    meta: "понеділок, 09:12 · текстом",
    tag: "Самість",
    note: "Контраст замкненої кімнати й відкритої води — потреба у внутрішній свободі.",
  },
];

export function ArchiveFeatureDemo() {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  return (
    <div className="ds-demo-card">
      <p className="ds-demo-label">Архів снів</p>
      {ARCHIVE_SAMPLES.map((item, idx) => {
        const isOpen = activeIdx === idx;
        return (
          <button
            key={item.title}
            type="button"
            onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
            className={`ds-arch-item ds-arch-btn ${isOpen ? "is-open" : ""}`}
          >
            <span className="ds-arch-moon">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <path
                  d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <span className="ds-arch-body">
              <h4>{item.title}</h4>
              <span className="ds-a-meta">{item.meta}</span>
              {isOpen && <span className="ds-a-snippet">{item.note}</span>}
            </span>
            <span className="ds-a-tag">{item.tag}</span>
          </button>
        );
      })}
      <p className="ds-arch-note">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        Зберігається лише в цьому браузері. Видалити можна будь-якої миті — і
        сліду не лишиться.
      </p>
    </div>
  );
}
