"use client";

import { useEffect, useRef } from "react";
import { base, ROWS } from "./font";
import { cloth, cross, needle, pixel, screen, tip } from "./draw";
import styles from "./lettering.module.css";

const RED = "#c4162a";

/**
 * Day 16 on the wall: A, B, C — the A lit on a screen, the B sewn, and
 * the C still being sewn, the needle at the end of its thread. Drawn
 * once for the size of the tile; nothing moves.
 */
export default function LetteringTile() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const draw = () => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const ctx = c.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const letters = ["A", "B", "C"];
      const cols = 17;
      const cell = Math.floor(Math.min(w / (cols + 4), h / (ROWS + 6)));
      const ox = Math.round((w - cols * cell) / 2);
      const oy = Math.round((h - ROWS * cell) / 2);
      /* Cloth everywhere, the screen up to the gap after the A. */
      cloth(ctx, w, h, cell, ox, oy);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, ox + 5.5 * cell, h);
      ctx.clip();
      screen(ctx, w, h, cell, ox, oy);
      ctx.restore();
      let x0 = 0;
      let n = 0;
      let last: ReturnType<typeof tip> | null = null;
      letters.forEach((ch, li) => {
        const rows = base[ch];
        const filled: [number, number][] = [];
        rows.forEach((row, gy) => [...row].forEach((v, gx) => v === "#" && filled.push([gx, gy])));
        filled.forEach(([gx, gy], i) => {
          const x = ox + (x0 + gx) * cell;
          const y = oy + gy * cell;
          const key = `t${n++}`;
          if (li === 0) pixel(ctx, x, y, cell, 1, RED);
          else if (li === 1) cross(ctx, x, y, cell, 2, RED, key);
          else if (i < 9) {
            const s = i === 8 ? 1.6 : 2;
            cross(ctx, x, y, cell, s, RED, key);
            if (i === 8) last = tip(x, y, cell, s, key);
          }
        });
        x0 += rows[0].length + 1;
      });
      const t = last as ReturnType<typeof tip> | null;
      if (t) needle(ctx, t.x, t.y, t.dx, t.dy, cell, RED);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={styles.tile} role="img" aria-label="The letters A, B and C: the A in red pixels, the B cross-stitched in red thread, and the C half sewn with the needle still in it">
      <canvas ref={ref} />
    </div>
  );
}
