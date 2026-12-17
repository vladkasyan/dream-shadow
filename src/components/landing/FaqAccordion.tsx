"use client";

import { useState } from "react";

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "Чи потрібна реєстрація чи акаунт?",
    a: "Ні. Ти відкриваєш Dream Shadow і одразу надиктовуєш або записуєш сон — без пошти, паролів і підтверджень.",
  },
  {
    q: "Де зберігаються мої сни?",
    a: "Усі сни, розбори та повідомлення в чаті зберігаються лише локально у твоєму браузері (localStorage). На сервері архів не зберігається, а в будь-яку мить усе можна вивантажити одним .zip-файлом.",
  },
  {
    q: "Якими мовами працює розбір?",
    a: "Можеш розповідати сон українською, англійською, польською чи будь-якою іншою мовою — розбір і питання прийдуть тією ж мовою. Інтерфейс легко перемикається між UA та EN.",
  },
  {
    q: "Скільки часу триває розбір?",
    a: "Зазвичай близько 15 секунд від зупинки запису до готової картки з ключовими символами, архетипами та питанням для рефлексії.",
  },
  {
    q: "Чи це звичайний сонник із шаблонами?",
    a: "Ні. У застосунку немає таблиць на кшталт «вода — до новин». Аналіз дивиться на контекст саме твого сюжету крізь аналітичну психологію Юнга — а в міні-чаті можна перемкнутися й на погляд Фрейда.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="ds-block" aria-labelledby="faq-heading">
      <div className="ds-wrap">
        <div className="ds-sec-head ds-reveal">
          <p className="ds-sec-eyebrow">Часті запитання</p>
          <h2 id="faq-heading" className="ds-h2">
            Усе, що хочеться{" "}
            <span className="ds-lora">уточнити перед сном</span>
          </h2>
        </div>

        <div className="ds-faq-list ds-reveal">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className={`ds-faq-pill ${isOpen ? "is-open" : ""}`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  className="ds-faq-trigger"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                >
                  <span className="ds-faq-q">{item.q}</span>
                  <span className="ds-faq-icon" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                </button>
                <div className="ds-faq-panel" aria-hidden={!isOpen}>
                  <div className="ds-faq-panel-inner">
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
