"use client";

import { useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Media } from "@/data/case-studies/types";
import styles from "./casestudy.module.css";

type Item = { title: string; body: string; media: Media };

/**
 * Three problems, closed.
 *
 * Each row shows only what it is about. The pointer opens one: its
 * explanation unfolds, the other two go quiet, and the screen it is
 * about comes up in the panel beside them. One panel serves all three,
 * so the screens take turns instead of competing — and at rest it holds
 * the first of them, dimmed, rather than standing empty.
 *
 * A pointer is not the only way in. Focus opens a row for the keyboard,
 * and a tap opens it on a phone, where the panel sits under the list
 * rather than beside it.
 */
export default function ProblemAreas({ items }: { items: Item[] }) {
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? 0;

  /* Touch raises pointerenter too, and then leaves it hanging there —
     so only a mouse gets to drive this by moving over it. */
  const mouse = (e: ReactPointerEvent) => e.pointerType === "mouse";

  return (
    <div className={styles.problems} data-open={active !== null ? "" : undefined}>
      <div className={styles.problemList}>
        {items.map((item, i) => (
          <button
            key={item.title}
            type="button"
            className={styles.problem}
            data-on={i === active ? "" : undefined}
            aria-expanded={i === active}
            onPointerEnter={(e) => mouse(e) && setActive(i)}
            onPointerLeave={(e) => mouse(e) && setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            /* Touch toggles on the release. Not a click handler: a mouse
               raises one too, and since the pointer has already opened
               the row by then, clicking it would shut it again. */
            onPointerUp={(e) => {
              if (!mouse(e)) setActive((a) => (a === i ? null : i));
            }}
          >
            <span className={`${styles.problemIndex} bit`} aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className={styles.problemTitle}>{item.title}</span>
            {/* The track, not the text, is what opens: a row eased from
                0fr to 1fr takes its own height with it. */}
            <span className={styles.problemReveal}>
              <span className={styles.problemBody}>{item.body}</span>
            </span>
          </button>
        ))}
      </div>

      <div className={styles.problemMedia} aria-hidden="true">
        {items.map((item, i) => (
          <span
            key={item.media.label}
            className={styles.problemScreen}
            data-on={i === shown ? "" : undefined}
          >
            {item.media.src ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                className={styles.problemArt}
                data-fit={item.media.fit ?? "cover"}
                src={item.media.src}
                alt=""
                loading="lazy"
              />
            ) : (
              <span className={`${styles.problemArt} ph`}>
                <span className="ph-label bit">{item.media.label}</span>
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
