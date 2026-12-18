"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  FileArchive,
  FileText,
  Languages,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

function useBentoMotion(ref: React.RefObject<HTMLElement | null>) {
  const [isActive, setIsActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMq = () => setReducedMotion(mq.matches);
    updateMq();
    mq.addEventListener("change", updateMq);

    const el = ref.current;
    if (!el || mq.matches) {
      setIsActive(false);
      return () => mq.removeEventListener("change", updateMq);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsActive(entry.isIntersecting && !mq.matches);
        }
      },
      { threshold: 0.14 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      mq.removeEventListener("change", updateMq);
    };
  }, [ref]);

  return { isActive: isActive && !reducedMotion, reducedMotion };
}

const ARCHIVE_MINI_ITEMS = [
  { title: "Метро у незвідані світи", meta: "сьогодні, 08:04 · голосом", tag: "Трікстер" },
  { title: "Сходи без верхнього поверху", meta: "вчора, 07:31 · голосом", tag: "Тінь" },
  { title: "Море за вікном кімнати", meta: "понеділок, 09:12 · текстом", tag: "Самість" },
  { title: "Годинник без стрілок", meta: "субота, 08:40 · голосом", tag: "Персона" },
  { title: "Ключ під темною водою", meta: "пʼятниця, 07:19 · голосом", tag: "Аніма" },
  { title: "Метро у незвідані світи", meta: "сьогодні, 08:04 · голосом", tag: "Трікстер" },
  { title: "Сходи без верхнього поверху", meta: "вчора, 07:31 · голосом", tag: "Тінь" },
  { title: "Море за вікном кімнати", meta: "понеділок, 09:12 · текстом", tag: "Самість" },
  { title: "Годинник без стрілок", meta: "субота, 08:40 · голосом", tag: "Персона" },
  { title: "Ключ під темною водою", meta: "пʼятниця, 07:19 · голосом", tag: "Аніма" },
];

const NO_AUTH_PILLS_1 = [
  "Без логіну",
  "Без пароля",
  "0 серверних БД",
  "Тільки твій браузер",
  "Без підписок",
  "Миттєвий старт",
];

const NO_AUTH_PILLS_2 = [
  "Локальний архів",
  "Натисни й говори",
  "Експорт у .zip",
  "Без спаму на пошту",
  "Приватно завжди",
  "Дані у тебе",
];

const NO_AUTH_PILLS_3 = [
  "100% локально",
  "Ніхто не читає",
  "Без реєстрації",
  "Працює спросоння",
  "Універсальний експорт",
  "15 секунд на розбір",
];

export function BentoDetails() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { isActive, reducedMotion } = useBentoMotion(sectionRef);

  // Zip staged cycle: 0=poised, 1=file1 in, 2=file2 in, 3=file3 in, 4=ready badge pops, 5=hold
  const [zipStep, setZipStep] = useState(4);
  // Passing wave index for pills (indigo / gold)
  const [pillWave, setPillWave] = useState(0);
  // UA / EN switcher cycle
  const [langDemo, setLangDemo] = useState<"uk" | "en">("uk");
  // Mini chat cycle: 0=user only, 1=typing dots, 2=ai reply
  const [chatStep, setChatStep] = useState(2);

  useEffect(() => {
    if (reducedMotion || !isActive) {
      setZipStep(4);
      setChatStep(2);
      return;
    }

    let zStep = 0;
    setZipStep(0);
    const zipTimer = window.setInterval(() => {
      zStep = (zStep + 1) % 7; // 0:poised, 1..3:files fly, 4..5:ready hold, 6:reset
      setZipStep(zStep > 4 ? 4 : zStep);
    }, 620);

    const waveTimer = window.setInterval(() => {
      setPillWave((prev) => (prev + 1) % 6);
    }, 360);

    const langTimer = window.setInterval(() => {
      setLangDemo((prev) => (prev === "uk" ? "en" : "uk"));
    }, 2400);

    let cStep = 0;
    setChatStep(1);
    const chatTimer = window.setInterval(() => {
      cStep = (cStep + 1) % 5; // 0:user, 1:dots, 2..4:ai reply hold
      setChatStep(cStep >= 2 ? 2 : cStep);
    }, 1050);

    return () => {
      window.clearInterval(zipTimer);
      window.clearInterval(waveTimer);
      window.clearInterval(langTimer);
      window.clearInterval(chatTimer);
    };
  }, [isActive, reducedMotion]);

  const getPillGlow = (idx: number, rowOffset: number) => {
    const distance = Math.abs((idx % 6) - ((pillWave + rowOffset) % 6));
    if (distance === 0) return rowOffset % 2 === 0 ? "is-glow-indigo" : "is-glow-gold";
    if (distance === 1) return rowOffset % 2 === 0 ? "is-glow-soft-indigo" : "is-glow-soft-gold";
    return "";
  };

  return (
    <section
      className={`ds-block ${isActive ? "is-bento-active" : ""}`}
      ref={sectionRef}
      aria-labelledby="bento-heading"
    >
      <div className="ds-wrap">
        <div className="ds-sec-head ds-reveal">
          <p className="ds-sec-eyebrow">Дрібниці, що мають значення</p>
          <h2 id="bento-heading" className="ds-h2">
            Швидко зранку.{" "}
            <span className="ds-lora">Спокійно всередині.</span>
          </h2>
          <p>
            Усе спроєктовано для перших хвилин після сну — без зайвих меню,
            форм і шуму.
          </p>
        </div>

        <div className="ds-bento-grid">
          {/* 1. Half card: Full-bleed infinite dream archive feed */}
          <article className="ds-bento-card ds-reveal">
            <div className="ds-bento-stage ds-bento-archive" aria-hidden="true">
              <div className="ds-bento-archive-track">
                {ARCHIVE_MINI_ITEMS.map((item, idx) => (
                  <div className="ds-bento-archive-row" key={idx}>
                    <div className="ds-bar-left">
                      <span className="ds-bar-moon">☾</span>
                      <div>
                        <div className="ds-bar-title">{item.title}</div>
                        <div className="ds-bar-meta">{item.meta}</div>
                      </div>
                    </div>
                    <span className="ds-bar-tag">{item.tag}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="ds-bento-scrim" aria-hidden="true" />
            <div className="ds-bento-copy">
              <span className="ds-bento-ico">
                <Archive strokeWidth={1.8} />
              </span>
              <h4>Жива стрічка снів</h4>
              <p>
                Усі записи під рукою у хронології: гортай, шукай за символами і
                помічай повтори.
              </p>
            </div>
          </article>

          {/* 2. Half card: Full-bleed staged .zip export */}
          <article className="ds-bento-card ds-reveal">
            <div className="ds-bento-stage ds-bento-zip" aria-hidden="true">
              <div className="ds-zip-rings" />
              <div className="ds-zip-files">
                <div
                  className={`ds-zip-card ds-zc-1 ${
                    zipStep >= 1 ? "is-packed" : ""
                  }`}
                >
                  <FileText size={16} />
                  <span>01-метро.md</span>
                </div>
                <div
                  className={`ds-zip-card ds-zc-2 ${
                    zipStep >= 2 ? "is-packed" : ""
                  }`}
                >
                  <FileText size={16} />
                  <span>02-сходи.md</span>
                </div>
                <div
                  className={`ds-zip-card ds-zc-3 ${
                    zipStep >= 3 ? "is-packed" : ""
                  }`}
                >
                  <FileText size={16} />
                  <span>backup.json</span>
                </div>
              </div>

              <div
                className={`ds-zip-archive-pill ${
                  zipStep >= 1 && zipStep < 4 ? "is-catching" : ""
                } ${zipStep >= 4 ? "is-complete" : ""}`}
              >
                <span className="ds-zip-ico-box">
                  <FileArchive size={20} />
                </span>
                <div className="ds-zip-pill-body">
                  <div className="ds-zip-name">dream-shadow-archive.zip</div>
                  <div className="ds-zip-meta-row">
                    <span className="ds-zip-sub">
                      {zipStep >= 4
                        ? "3 файли запаковано"
                        : zipStep === 0
                          ? "Готуємо архів…"
                          : `Додано ${zipStep} з 3…`}
                    </span>
                    <span
                      className={`ds-zip-badge ${
                        zipStep >= 4 ? "is-shown" : ""
                      }`}
                    >
                      готово
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="ds-bento-scrim" aria-hidden="true" />
            <div className="ds-bento-copy">
              <span className="ds-bento-ico">
                <FileArchive strokeWidth={1.8} />
              </span>
              <h4>Експорт одним .zip</h4>
              <p>
                Завантажуй увесь щоденник одним кліком — окремі Markdown-файли
                та резервний JSON.
              </p>
            </div>
          </article>

          {/* 3. Wide card: Tilted edge-bleed pills with passing indigo/gold wave */}
          <article className="ds-bento-card ds-bento-wide ds-reveal">
            <div className="ds-bento-stage ds-bento-pills" aria-hidden="true">
              <div className="ds-pills-tilt">
                <div className="ds-pills-row ds-pills-row-1">
                  {[...NO_AUTH_PILLS_1, ...NO_AUTH_PILLS_1].map((label, idx) => (
                    <span
                      className={`ds-glass-pill ${getPillGlow(idx, 0)}`}
                      key={idx}
                    >
                      {label}
                    </span>
                  ))}
                </div>
                <div className="ds-pills-row ds-pills-row-2">
                  {[...NO_AUTH_PILLS_2, ...NO_AUTH_PILLS_2].map((label, idx) => (
                    <span
                      className={`ds-glass-pill ${getPillGlow(idx, 2)}`}
                      key={idx}
                    >
                      {label}
                    </span>
                  ))}
                </div>
                <div className="ds-pills-row ds-pills-row-3">
                  {[...NO_AUTH_PILLS_3, ...NO_AUTH_PILLS_3].map((label, idx) => (
                    <span
                      className={`ds-glass-pill ${getPillGlow(idx, 4)}`}
                      key={idx}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="ds-bento-scrim" aria-hidden="true" />
            <div className="ds-bento-copy">
              <span className="ds-bento-ico">
                <ShieldCheck strokeWidth={1.8} />
              </span>
              <h4>Без реєстрації та чужих серверів</h4>
              <p>
                Немає акаунта, не треба вигадувати пароль — сни не залишаються на
                сторонніх базах і завжди належать лише тобі.
              </p>
            </div>
          </article>

          {/* 4. Pair card: Oversized UA / EN toggle + bleeding localized card */}
          <article className="ds-bento-card ds-reveal">
            <div className="ds-bento-stage ds-bento-lang" aria-hidden="true">
              <div className="ds-lang-backdrop-card">
                <div className="ds-lang-backdrop-meta">
                  {langDemo === "uk" ? "АРХІВ · РОЗБІР" : "ARCHIVE · ANALYSIS"}
                </div>
                <div className="ds-lang-backdrop-title">
                  {langDemo === "uk"
                    ? "Що тобі снилося?"
                    : "What did you dream?"}
                </div>
                <div className="ds-lang-chips-row">
                  <span className="ds-lang-mini-chip">
                    {langDemo === "uk" ? "ключові символи" : "key symbols"}
                  </span>
                  <span className="ds-lang-mini-chip gold">
                    {langDemo === "uk" ? "архетипи" : "archetypes"}
                  </span>
                </div>
              </div>
              <div className="ds-lang-pill-demo">
                <span className={langDemo === "uk" ? "on" : ""}>UA</span>
                <span className={langDemo === "en" ? "on" : ""}>EN</span>
              </div>
            </div>
            <div className="ds-bento-scrim" aria-hidden="true" />
            <div className="ds-bento-copy">
              <span className="ds-bento-ico">
                <Languages strokeWidth={1.8} />
              </span>
              <h4>Дві мови + мова твого сну</h4>
              <p>
                Інтерфейс перемикається між UA та EN, а розбір завжди звучить
                мовою, якою ти говориш.
              </p>
            </div>
          </article>

          {/* 5. Pair card: Oversized bleeding reflection dialogue */}
          <article className="ds-bento-card ds-reveal">
            <div className="ds-bento-stage ds-bento-chat" aria-hidden="true">
              <div className="ds-chat-ghost">
                Поїзд, що везе не туди — образ автопілота
              </div>
              <div className="ds-chat-bubble ds-chat-user">
                А що означає саме срібний ключ у кінці сну?
              </div>
              <div
                className={`ds-chat-bubble ds-chat-ai ${
                  chatStep === 1 ? "is-typing" : ""
                } ${chatStep >= 1 ? "is-shown" : ""}`}
              >
                {chatStep === 1 ? (
                  <span className="ds-chat-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : (
                  "Доступ до власного рішення, яке вже поруч — достатньо перемкнути курс."
                )}
              </div>
            </div>
            <div className="ds-bento-scrim" aria-hidden="true" />
            <div className="ds-bento-copy">
              <span className="ds-bento-ico">
                <MessageCircle strokeWidth={1.8} />
              </span>
              <h4>Діалог із розбором</h4>
              <p>
                Можна розпитати про будь-яку деталь сну або перемкнути погляд на
                психоаналіз Фрейда.
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
