"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function FloatingNav() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`ds-nav-outer ${isScrolled ? "is-scrolled" : ""}`}
      aria-label="Верхня навігація"
    >
      <div className="ds-nav-bar">
        <a
          href="#top"
          className="ds-nav-brand"
          aria-label="Dream Shadow — на початок сторінки"
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path
              d="M70 6a44 44 0 1 0 24 62A35 35 0 0 1 70 6z"
              fill="#818CF8"
            />
            <circle cx="80" cy="22" r="4" fill="#F59E0B" />
          </svg>
          <span>Dream Shadow</span>
        </a>

        <Link className="ds-nav-open" href="/app">
          Відкрити
        </Link>
      </div>
    </header>
  );
}
