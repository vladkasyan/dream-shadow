"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./landing.css";
import { BentoDetails } from "./BentoDetails";
import { FaqAccordion } from "./FaqAccordion";
import {
  AnalysisFeatureDemo,
  ArchiveFeatureDemo,
  VoiceFeatureDemo,
} from "./FeatureDemos";
import { FloatingNav } from "./FloatingNav";
import { PhoneMockup } from "./PhoneMockup";

gsap.registerPlugin(ScrollTrigger);

const STAR_SEEDS = Array.from({ length: 110 }, (_, idx) => {
  const pseudo = (n: number) => {
    const x = Math.sin(idx * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    left: `${(pseudo(1) * 100).toFixed(2)}%`,
    top: `${(pseudo(2) * 100).toFixed(2)}%`,
    size: pseudo(3) < 0.14 ? "2.4px" : "1.3px",
    delay: `${(pseudo(4) * 4).toFixed(2)}s`,
    duration: `${(3 + pseudo(5) * 4).toFixed(2)}s`,
    amber: pseudo(6) < 0.16,
  };
});

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function LunarRings({ className }: { className: string }) {
  return (
    <div className={`ds-rings ${className}`} aria-hidden="true">
      <span className="ds-ring ds-ring-1" />
      <span className="ds-ring ds-ring-2" />
      <span className="ds-ring ds-ring-3" />
      <span className="ds-ring ds-ring-4" />
    </div>
  );
}

export function LandingExperience() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const starsRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const phoneRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const stageGlowRef = useRef<HTMLDivElement | null>(null);
  const stageRingsRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);
  const stageCtaRef = useRef<HTMLAnchorElement | null>(null);
  const tryHintRef = useRef<HTMLParagraphElement | null>(null);
  const moonGradId = useId();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      root.classList.add("ds-anim");

      const ctx = gsap.context(() => {
        // Hero stagger: blur -> sharp + fade + rise
        gsap.from(".ds-hero-in", {
          opacity: 0,
          y: 34,
          filter: "blur(12px)",
          duration: 1.15,
          ease: "power3.out",
          stagger: 0.13,
          delay: 0.15,
          clearProps: "filter",
        });

        // Pinned scrubbed hero -> text parallax fade -> phone rise -> rings & glare -> bottom CTA
        if (stageRef.current && phoneRef.current) {
          const phoneTl = gsap.timeline({
            scrollTrigger: {
              trigger: stageRef.current,
              start: "top top",
              end: "+=130%",
              scrub: 0.6,
              pin: true,
              anticipatePin: 1,
            },
          });

          phoneTl
            .fromTo(
              phoneRef.current,
              {
                yPercent: 84,
                rotateX: 26,
                rotateZ: -1.2,
                scale: 0.97,
                transformOrigin: "50% 100%",
              },
              {
                yPercent: 0,
                rotateX: 0,
                rotateZ: 0,
                scale: 1,
                ease: "power1.inOut",
                duration: 1,
              },
              0
            )
            .to(
              heroCopyRef.current,
              {
                y: -145,
                scale: 0.93,
                opacity: 0,
                filter: "blur(8px)",
                ease: "power1.in",
                duration: 0.78,
              },
              0
            )
            .set(heroCopyRef.current, { pointerEvents: "none" }, 0.32)
            .to(scrollHintRef.current, { autoAlpha: 0, duration: 0.15 }, 0)
            .fromTo(
              tryHintRef.current,
              { autoAlpha: 0, x: 12 },
              {
                autoAlpha: 1,
                x: 0,
                ease: "power2.out",
                duration: 0.22,
              },
              0.78
            )
            .fromTo(
              stageCtaRef.current,
              { opacity: 0, y: 26 },
              {
                opacity: 1,
                y: 0,
                ease: "power2.out",
                duration: 0.3,
              },
              0.72
            )
            .set(stageCtaRef.current, { pointerEvents: "auto" }, 0.85)
            .fromTo(
              stageGlowRef.current,
              { opacity: 0.5, scale: 0.84 },
              { opacity: 1, scale: 1.14, ease: "power1.inOut", duration: 1 },
              0
            )
            .fromTo(
              stageRingsRef.current,
              { opacity: 0.45, scale: 0.88 },
              { opacity: 1, scale: 1.06, ease: "power1.inOut", duration: 1 },
              0
            )
            .fromTo(
              glareRef.current,
              { xPercent: -170, rotation: 14, opacity: 0 },
              {
                xPercent: 330,
                rotation: 14,
                opacity: 0.85,
                ease: "none",
                duration: 0.55,
              },
              0.4
            )
            .to(glareRef.current, { opacity: 0, duration: 0.2 }, 0.95);

          // Gentle idle float
          gsap.to(phoneRef.current, {
            y: -5,
            duration: 2.6,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
            scrollTrigger: {
              trigger: stageRef.current,
              start: "top top",
              end: "+=130%",
              toggleActions: "play none none reverse",
            },
          });
        }

        // Section reveals: blur -> sharp, fade, rise, once
        gsap.utils.toArray<HTMLElement>(".ds-reveal").forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 52,
            filter: "blur(10px)",
            duration: 1.05,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 84%",
              once: true,
            },
            clearProps: "filter",
          });
        });

        // Subtle starfield parallax
        if (starsRef.current) {
          gsap.to(starsRef.current, {
            yPercent: -6,
            ease: "none",
            scrollTrigger: {
              trigger: root,
              start: "top top",
              end: "bottom bottom",
              scrub: 1,
            },
          });
        }
      }, root);

      return () => {
        ctx.revert();
        root.classList.remove("ds-anim");
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <div id="top" ref={rootRef} className="ds-landing">
      <div className="ds-stars" ref={starsRef} aria-hidden="true">
        {STAR_SEEDS.map((star, idx) => (
          <i
            key={idx}
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: star.delay,
              animationDuration: star.duration,
              background: star.amber ? "#FBBF24" : "#fff",
            }}
          />
        ))}
      </div>
      <div className="ds-grain" aria-hidden="true" />

      <FloatingNav />

      <main className="ds-main">
        {/* ============ HERO + PINNED PHONE STAGE ============ */}
        <div className="ds-stage" ref={stageRef}>
          <div className="ds-stage-glow" ref={stageGlowRef} aria-hidden="true" />
          <div ref={stageRingsRef} className="ds-stage-rings-wrap" aria-hidden="true">
            <LunarRings className="ds-stage-rings" />
          </div>

          <div className="ds-hero-copy" ref={heroCopyRef}>
            <div className="ds-moon-wrap ds-hero-in">
              <svg className="ds-moon" viewBox="0 0 100 100" aria-hidden="true">
                <defs>
                  <linearGradient id={moonGradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#C7CCFE" />
                    <stop offset=".55" stopColor="#818CF8" />
                    <stop offset="1" stopColor="#6366F1" />
                  </linearGradient>
                </defs>
                <path
                  d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
                  fill={`url(#${moonGradId})`}
                />
                <circle cx="80" cy="22" r="3.2" fill="#F59E0B" />
                <circle cx="90" cy="40" r="2" fill="#FBBF24" opacity=".8" />
              </svg>
            </div>
            <p className="ds-wordmark ds-hero-in">Dream Shadow</p>
            <h1 className="ds-h1 ds-hero-in">
              Прокинувся —
              <br />і вже <span className="ds-lora">забув сон?</span>
            </h1>
            <p className="ds-hero-sub ds-hero-in">
              Надиктуй його голосом, поки пам’ятаєш. Розбір за 15 секунд.
            </p>
            <div className="ds-cta-row ds-hero-in">
              <Link className="ds-cta" href="/app">
                Спробувати без реєстрації
                <ArrowIcon />
              </Link>
              <span className="ds-cta-note">
                Прямо в браузері, нічого встановлювати не треба
              </span>
            </div>
          </div>

          <p className="ds-try-hint" ref={tryHintRef} aria-hidden="true">
            ← мікрофон натискається
          </p>

          <div className="ds-phone-scene">
            <PhoneMockup phoneRef={phoneRef} glintRef={glareRef} />
          </div>

          <div className="ds-scroll-hint" ref={scrollHintRef} aria-hidden="true">
            <span className="ds-scroll-hint-inner">
              гортай
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </span>
          </div>

          <div className="ds-stage-cta-wrap">
            <Link className="ds-cta ds-stage-cta" ref={stageCtaRef} href="/app">
              Спробувати без реєстрації
              <ArrowIcon />
            </Link>
          </div>
        </div>

        {/* ============ FEATURE 1 ============ */}
        <section className="ds-block">
          <div className="ds-wrap">
            <div className="ds-feature ds-reveal">
              <div className="ds-f-copy">
                <p className="ds-f-num">01 — запис</p>
                <h2 className="ds-h2">
                  Голосом, поки <span className="ds-lora">не розчинився</span>
                </h2>
                <p>
                  Сон живе в пам’яті хвилини після пробудження. Одна кнопка — і
                  ти просто розповідаєш його вголос, до трьох хвилин. Не треба
                  спросоння друкувати і згадувати, де на клавіатурі літера «ї».
                </p>
              </div>
              <div className="ds-f-visual">
                <VoiceFeatureDemo />
              </div>
            </div>
          </div>
        </section>

        {/* ============ FEATURE 2 ============ */}
        <section className="ds-block">
          <div className="ds-wrap">
            <div className="ds-feature ds-flip ds-reveal">
              <div className="ds-f-copy">
                <p className="ds-f-num">02 — розбір</p>
                <h2 className="ds-h2">
                  Символи, архетипи, <span className="ds-lora">питання</span>
                </h2>
                <p>
                  Жодних сонників у стилі «бачити поїзд — до дороги». Розбір
                  дивиться на твій сюжет очима Юнга і Фрейда: що означають
                  образи, хто в цьому сні діє — і яке питання він тобі ставить.
                </p>
              </div>
              <div className="ds-f-visual">
                <AnalysisFeatureDemo />
              </div>
            </div>
          </div>
        </section>

        {/* ============ FEATURE 3 ============ */}
        <section className="ds-block">
          <div className="ds-wrap">
            <div className="ds-feature ds-reveal">
              <div className="ds-f-copy">
                <p className="ds-f-num">03 — архів</p>
                <h2 className="ds-h2">
                  Архів <span className="ds-lora">тільки у тебе</span>
                </h2>
                <p>
                  Сни — це особисте. Тому архів живе локально у твоєму
                  браузері: без акаунта, без паролів і без серверів, де хтось
                  міг би їх прочитати. Повертайся до старих снів і помічай, які
                  образи повторюються.
                </p>
              </div>
              <div className="ds-f-visual">
                <ArchiveFeatureDemo />
              </div>
            </div>
          </div>
        </section>

        {/* ============ BENTO «ДРІБНИЦІ» ============ */}
        <BentoDetails />

        {/* ============ STEPS ============ */}
        <section className="ds-block">
          <div className="ds-wrap">
            <div className="ds-steps-head ds-reveal">
              <h2 className="ds-h2">Як це працює</h2>
              <p>
                Від подушки до розбору — менше хвилини. Найважче тут — не
                заснути назад.
              </p>
            </div>
            <div className="ds-steps">
              <div className="ds-step ds-reveal">
                <span className="ds-s-time">0:00</span>
                <div className="ds-s-ico">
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
                </div>
                <h4>Надиктував</h4>
                <p>
                  Прокинувся, натиснув мікрофон і розповів сон так, як
                  пам’ятаєш. Або написав текстом, якщо поруч хтось спить.
                </p>
              </div>
              <div className="ds-step ds-reveal">
                <span className="ds-s-time">+15 с</span>
                <div className="ds-s-ico">
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <path
                      d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
                <h4>Зачекав</h4>
                <p>
                  Місяць крутиться, поки розбір занурюється в образи твого сну.
                  Зазвичай це близько п’ятнадцяти секунд.
                </p>
              </div>
              <div className="ds-step ds-reveal">
                <span className="ds-s-time">готово</span>
                <div className="ds-s-ico">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z" />
                  </svg>
                </div>
                <h4>Отримав розбір</h4>
                <p>
                  Символи, архетип, питання для рефлексії — і чат, де можна
                  докопатися глибше, якщо сон не відпускає.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============ FAQ PILLS ============ */}
        <FaqAccordion />

        {/* ============ RINGED FINALE ============ */}
        <section className="ds-finale ds-reveal">
          <LunarRings className="ds-finale-rings" />
          <svg className="ds-moon" viewBox="0 0 100 100" aria-hidden="true">
            <path
              d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
              fill={`url(#${moonGradId})`}
            />
            <circle cx="80" cy="22" r="3.2" fill="#F59E0B" />
            <circle cx="90" cy="40" r="2" fill="#FBBF24" opacity=".8" />
          </svg>
          <h2 className="ds-h2 ds-finale-h2">
            Сон → розбір
            <br />
            за <span className="ds-lora">15 секунд</span>
          </h2>
          <p className="ds-f-sub">
            Наступний сон уже сьогодні вночі. Встигни його впіймати, поки він
            не розчинився.
          </p>
          <div className="ds-cta-row">
            <Link className="ds-cta" href="/app">
              Спробувати
              <ArrowIcon />
            </Link>
            <span className="ds-addr">dream-shadow.vercel.app</span>
          </div>
        </section>
      </main>

      <footer className="ds-footer">
        <span className="ds-f-brand">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path
              d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
              fill="#818CF8"
            />
          </svg>
          Dream Shadow
        </span>
        <span>Голосовий щоденник снів · dream-shadow.vercel.app · © 2026</span>
        <Link href="/app">Відкрити застосунок →</Link>
      </footer>
    </div>
  );
}
