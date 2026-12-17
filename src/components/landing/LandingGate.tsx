"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LandingExperience } from "./LandingExperience";

const DREAMS_STORAGE_KEY = "dream_shadow_entries_v1";
const SEEN_APP_STORAGE_KEY = "ds_seen_app";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function LandingGate() {
  const router = useRouter();
  const [showLanding, setShowLanding] = useState(false);

  useIsomorphicLayoutEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const forceLanding = params.get("landing") === "1";

      if (!forceLanding) {
        const seenApp =
          window.localStorage.getItem(SEEN_APP_STORAGE_KEY) === "1";

        let hasDreams = false;
        const rawDreams = window.localStorage.getItem(DREAMS_STORAGE_KEY);
        if (rawDreams) {
          try {
            const parsed = JSON.parse(rawDreams);
            hasDreams = Array.isArray(parsed) && parsed.length > 0;
          } catch {
            hasDreams = false;
          }
        }

        if (seenApp || hasDreams) {
          router.replace("/app");
          return;
        }
      }
    } catch {
      // Fallback to showing landing if localStorage access fails
    }

    setShowLanding(true);
  }, [router]);

  if (!showLanding) {
    return <div className="min-h-screen bg-[#09090B]" aria-hidden="true" />;
  }

  return <LandingExperience />;
}
