"use client";

import { useEffect, useState } from "react";
import { Moon, Sparkles } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface AnalyzingLoaderProps {
  mode: "voice" | "text";
}

export function AnalyzingLoader({ mode }: AnalyzingLoaderProps) {
  const { t } = useLanguage();
  const steps = mode === "voice" ? t.loader.voiceSteps : t.loader.textSteps;
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % steps.length);
    }, 2400);
    return () => window.clearInterval(interval);
  }, [steps.length]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center animate-fade-up">
      <div className="relative flex h-44 w-44 items-center justify-center">
        {/* Ambient outer aura */}
        <div className="absolute inset-0 rounded-full bg-indigo-500/15 blur-2xl animate-breathe" />

        {/* Rotating orbital rings */}
        <div className="absolute inset-2 rounded-full border border-indigo-400/20" />
        <div className="absolute inset-2 rounded-full border-t border-indigo-400/80 animate-spin [animation-duration:3.2s]" />
        <div className="absolute inset-6 rounded-full border border-amber-400/15" />
        <div className="absolute inset-6 rounded-full border-b border-amber-400/60 animate-spin [animation-direction:reverse] [animation-duration:5s]" />

        {/* Core emblem */}
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#27272A] bg-[#18181B]/95 shadow-[0_0_40px_rgba(129,140,248,0.2)]">
          <Moon className="h-8 w-8 text-indigo-300" strokeWidth={1.6} />
          <Sparkles
            className="absolute right-4 top-4 h-3.5 w-3.5 text-amber-300 animate-pulse"
            strokeWidth={1.8}
          />
        </div>
      </div>

      <div className="mt-10 space-y-2.5">
        <p
          key={stepIndex}
          className="font-serif text-xl font-medium tracking-tight text-zinc-100 animate-fade-up"
        >
          {steps[stepIndex]}
        </p>
        <p className="text-xs tracking-wide text-zinc-500">
          {t.loader.subtitle}
        </p>
      </div>

      {/* Subtle phase indicators */}
      <div className="mt-7 flex items-center gap-2">
        {steps.map((_, idx) => (
          <span
            key={idx}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              idx === stepIndex
                ? "w-6 bg-indigo-400"
                : idx < stepIndex
                  ? "w-1.5 bg-indigo-400/40"
                  : "w-1.5 bg-zinc-800"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
