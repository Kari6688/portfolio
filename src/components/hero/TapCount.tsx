"use client";

import { useEffect, useState } from "react";

const KEY = "hero-taps";

/**
 * Counts taps on the hero (AsciiBirds fires a "hero-tap" window event).
 * This version remembers the count in the visitor's browser. For one shared
 * count across all visitors, swap localStorage for an API route + database.
 */
export default function TapCount({ className }: { className?: string }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let start = 0;
    try {
      start = Number(localStorage.getItem(KEY)) || 0;
    } catch {}
    setCount(start);

    const onTap = () =>
      setCount((c) => {
        const next = (c ?? 0) + 1;
        try {
          localStorage.setItem(KEY, String(next));
        } catch {}
        return next;
      });
    window.addEventListener("hero-tap", onTap);
    return () => window.removeEventListener("hero-tap", onTap);
  }, []);

  if (count === null) return null;
  return (
    <p className={className}>
      {count.toLocaleString("en-US")} {count === 1 ? "tap" : "taps"}
    </p>
  );
}
