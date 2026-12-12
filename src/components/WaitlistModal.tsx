"use client";

import { FormEvent, useEffect, useState } from "react";
import { CheckCircle2, Smartphone, Sparkles, X } from "lucide-react";

const WAITLIST_KEY = "dream_shadow_waitlist_v1";

interface WaitlistModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WaitlistModal({ isOpen, onClose }: WaitlistModalProps) {
  const [email, setEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    try {
      const existing = window.localStorage.getItem(WAITLIST_KEY);
      if (existing) setSavedEmail(existing);
    } catch {
      // Ignore storage errors
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Введи коректну email-адресу.");
      return;
    }
    setError(null);
    try {
      window.localStorage.setItem(WAITLIST_KEY, trimmed);
    } catch {
      // Ignore storage errors
    }
    setSavedEmail(trimmed);
    setEmail("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="waitlist-title"
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-[#27272A] bg-[#18181B] p-6 shadow-2xl animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-indigo-500/15 blur-2xl" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрити"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#27272A] bg-[#09090B]/70 text-zinc-400 transition hover:text-zinc-100"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300">
          <Smartphone className="h-5 w-5" strokeWidth={1.7} />
        </div>

        <h2
          id="waitlist-title"
          className="font-serif text-xl font-medium text-zinc-100"
        >
          Dream Shadow для iOS
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Ми готуємо нативний iPhone-додаток із віджетом на екран блокування,
          записом із Apple Watch та картою повторюваних символів.
        </p>

        {savedEmail ? (
          <div className="mt-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-emerald-200">
                  Ти у списку раннього доступу
                </p>
                <p className="text-xs text-emerald-300/80 break-all">
                  Надішлемо запрошення в TestFlight на {savedEmail}.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full rounded-xl border border-[#27272A] bg-[#09090B] py-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700"
            >
              Повернутися до архіву
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div>
              <label htmlFor="waitlist-email" className="sr-only">
                Email
              </label>
              <input
                id="waitlist-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@email.com"
                autoComplete="email"
                className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {error && (
                <p className="mt-1.5 text-xs text-rose-400">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-3 text-sm font-medium text-white shadow-[0_0_24px_rgba(129,140,248,0.3)] transition hover:bg-indigo-400 active:scale-[0.99]"
            >
              <Sparkles className="h-4 w-4" />
              Записатися на ранній доступ
            </button>
            <p className="text-center text-[11px] leading-relaxed text-zinc-500">
              Email потрібен лише для того, щоб надіслати одне запрошення в
              TestFlight, коли вийде iOS-версія. Жодного спаму.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
