"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

/**
 * Resolves a design token (e.g. "--foreground") to an rgb string a canvas can
 * use, and re-reads it when the theme changes. Canvas cannot read CSS
 * variables, so this is the one place theme changes behaviour, not just colour.
 */
export function useTokenColor(token: string, fallback = "rgb(128,128,128)"): string {
  const { resolvedTheme } = useTheme();
  const [color, setColor] = useState(fallback);

  useEffect(() => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
    if (!raw) return;
    // Paint the token into one pixel so any CSS colour syntax (oklch too) becomes rgb.
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the DOM after the theme class changes
    setColor(`rgb(${r},${g},${b})`);
  }, [token, resolvedTheme]);

  return color;
}
