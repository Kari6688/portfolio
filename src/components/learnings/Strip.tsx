"use client";

import { useRef } from "react";
import { bars, busiest, longDay, shortDay, total } from "./log";
import styles from "./learnings.module.css";

/**
 * A bar for every day since the site began. Drag along it, or hold it
 * with the arrow keys, and the log under it goes to that day.
 */
export default function Strip({ date, onPick }: { date: string; onPick: (date: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const last = bars.length - 1;
  const i = Math.max(0, bars.findIndex((b) => b.date === date));
  const on = bars[i];

  const pick = (n: number) => {
    const next = bars[Math.min(last, Math.max(0, n))];
    if (next.date !== date) onPick(next.date);
  };
  const pickAt = (x: number) => {
    const box = ref.current!.getBoundingClientRect();
    pick(Math.floor(((x - box.left) / box.width) * bars.length));
  };

  const said = on.count === 0 ? "a quiet day" : `${on.count} ${on.count === 1 ? "change" : "changes"}`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-[13px] tabular-nums">
        <p>
          {longDay(on.date)} <span className="text-muted-foreground">· {said}</span>
        </p>
        <p className="text-muted-foreground">{total} in all</p>
      </div>
      <div
        ref={ref}
        className={`${styles.strip} mt-2 rounded-sm`}
        role="slider"
        tabIndex={0}
        aria-label="Day"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={i}
        aria-valuetext={`${longDay(on.date)}, ${said}`}
        onPointerDown={(e) => {
          if (e.button !== 0 || drag.current !== null) return;
          drag.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          pickAt(e.clientX);
        }}
        onPointerMove={(e) => {
          if (drag.current === e.pointerId) pickAt(e.clientX);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          const step: Record<string, number> = {
            ArrowLeft: i - 1,
            ArrowDown: i - 1,
            ArrowRight: i + 1,
            ArrowUp: i + 1,
            PageDown: i - 7,
            PageUp: i + 7,
            Home: 0,
            End: last,
          };
          if (!(e.key in step)) return;
          /* Handled here, so the wall does not also turn to the next day. */
          e.preventDefault();
          pick(step[e.key]);
        }}
      >
        {bars.map((b) => (
          <span
            key={b.date}
            className={styles.slot}
            data-on={b.date === on.date ? "" : undefined}
            data-quiet={b.count ? undefined : ""}
            style={{ ["--h" as string]: b.count / busiest }}
          >
            <span className={styles.bar} />
          </span>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground tabular-nums" aria-hidden="true">
        <span>{shortDay(bars[0].date)}</span>
        <span>{shortDay(bars[last].date)}</span>
      </div>
    </div>
  );
}
