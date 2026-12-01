"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { library } from "@/data/library";
import { pileOrder, toBack, toFront } from "@/components/library/pile-order";
import styles from "../advent.module.css";

/* A quarter of the cover across: far enough that a tap which slips is
   still a tap, near enough that the gesture never feels like work. */
const DEAL = 0.25;
const SLOP = 10;

type Drag = { id: number; x: number; w: number; dx: number; moved: boolean };

/**
 * Day one — the pile that is on the library page, at the size of a tile.
 *
 * Not a mock-up of it: the same books, the same order, the same two
 * gestures. The thing being shown off is that a pile answers a phone
 * where a shelf cannot, so showing it on a desk at phone proportions is
 * the honest way round.
 */
export default function BookPile() {
  const [order, setOrder] = useState<number[]>(() => pileOrder(library));
  const [dx, setDx] = useState(0);
  const dragRef = useRef<Drag | null>(null);
  const swallowRef = useRef(false);
  const front = order[0];

  const onDown = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (i !== front || e.button !== 0) return;
    const w = e.currentTarget.getBoundingClientRect().width;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, x: e.clientX, w, dx: 0, moved: false };
  };

  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    d.dx = e.clientX - d.x;
    if (Math.abs(d.dx) > SLOP) d.moved = true;
    setDx(d.dx);
  };

  const onUp = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    setDx(0);
    if (d.moved) swallowRef.current = true;
    if (Math.abs(d.dx) > d.w * DEAL) setOrder(toBack(order, i));
  };

  const onCancel = () => {
    if (dragRef.current?.moved) swallowRef.current = true;
    dragRef.current = null;
    setDx(0);
  };

  return (
    <div className={styles.pileDemo}>
      <div
        className={styles.pile}
        style={{ ["--pile-deep" as string]: String(library.length - 1) }}
      >
        {library.map((book, i) => {
          const d = Math.max(0, order.indexOf(i));
          return (
            <button
              type="button"
              key={book.slug}
              className={styles.pileBook}
              data-front={d === 0 ? "" : undefined}
              data-dragging={d === 0 && dx !== 0 ? "" : undefined}
              style={{
                ["--book-ground" as string]: book.ground,
                ["--book-ink" as string]: book.ink,
                ["--d" as string]: String(d),
                ...(d === 0 && dx !== 0
                  ? {
                      ["--dx" as string]: `${dx}px`,
                      ["--dr" as string]: `${Math.max(-4, Math.min(4, dx * 0.02))}deg`,
                    }
                  : null),
              }}
              onPointerDown={onDown(i)}
              onPointerMove={onMove}
              onPointerUp={onUp(i)}
              onPointerCancel={onCancel}
              onClick={() => {
                if (swallowRef.current) {
                  swallowRef.current = false;
                  return;
                }
                setOrder(i === front ? toBack(order, i) : toFront(order, i));
              }}
            >
              {book.cover ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  className={styles.pileArt}
                  src={book.cover.src}
                  width={book.cover.w}
                  height={book.cover.h}
                  alt=""
                  draggable={false}
                />
              ) : (
                <span className={styles.pileDrawn}>{book.title}</span>
              )}
              <span className={styles.pileTab} aria-hidden="true">
                {book.title}
              </span>
              <span className="visually-hidden">
                {d === 0 ? "Put away" : "Bring up"} {book.title}
              </span>
            </button>
          );
        })}
      </div>

      <p className={`${styles.demoNote} bit`}>
        Tap a strip · swipe the top one away ·{" "}
        <Link href="/library" className={styles.demoLink}>
          on the library page
        </Link>
      </p>
    </div>
  );
}
