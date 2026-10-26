"use client";

import { useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Media } from "@/data/case-studies/types";
import styles from "./casestudy.module.css";

type Item = { title: string; points: string[]; media?: Media };

/**
 * Two headed lists, and the picture belonging to whichever one you are
 * reading.
 *
 * The headings are the control. A separate before/after switch under
 * them said the same thing twice — the columns are already called
 * "Before signup" and "After signup" — and put the choice somewhere the
 * eye was not. Here the thing you are reading is the thing that is
 * showing.
 *
 * The frame holds both pictures stacked and fades between them, so it
 * stands at the height of the taller one and does not resize under the
 * pointer. A box that changes height while you move across it is a box
 * you end up chasing.
 */
export default function SplitShowcase({ items }: { items: Item[] }) {
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? 0;

  /* Touch raises pointerenter and then leaves it hanging; only a mouse
     drives this by moving over it. */
  const mouse = (e: ReactPointerEvent) => e.pointerType === "mouse";

  return (
    <div
      className={styles.showcase}
      data-open={active !== null ? "" : undefined}
    >
      <ul
        className={styles.list}
        style={
          { ["--list-n" as string]: String(Math.min(items.length, 4)) } as object
        }
      >
        {items.map((item, i) => (
          <li
            className={styles.listItem}
            data-on={i === active ? "" : undefined}
            key={item.title}
            onPointerEnter={(e) => mouse(e) && setActive(i)}
            onPointerLeave={(e) => mouse(e) && setActive(null)}
          >
            <button
              type="button"
              className={styles.showcaseTitle}
              aria-pressed={i === shown}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              /* The tap, on the release. A mouse raises a click too, and
                 by then hovering has already switched the picture. */
              onPointerUp={(e) => {
                if (!mouse(e)) setActive(i);
              }}
            >
              {item.title}
            </button>
            <ul className={styles.points}>
              {item.points.map((point) => (
                <li className={styles.point} key={point}>
                  {point}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {/* Only ever drawn at the phone size, where the frame pans. */}
      <p className={`${styles.showcaseHint} bit`} aria-hidden="true">
        Drag to follow the flow →
      </p>

      <div className={styles.showcaseMedia} aria-hidden="true">
        {items.map((item, i) =>
          item.media ? (
            <span
              key={item.media.label}
              className={styles.showcaseFrame}
              data-on={i === shown ? "" : undefined}
            >
              {item.media.src ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  className={styles.showcaseArt}
                  src={item.media.src}
                  alt=""
                  loading="lazy"
                />
              ) : (
                <span className={`${styles.showcaseArt} ph`}>
                  <span className="ph-label bit">{item.media.label}</span>
                </span>
              )}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}
