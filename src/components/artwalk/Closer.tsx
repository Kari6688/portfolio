"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { imageSet, imageUrl, pageUrl, type Work } from "./museum";
import Visitor, { VISITOR_CM } from "./Visitor";
import styles from "./artwalk.module.css";

const cm = (n: number) => `${Math.round(n)}`;

/** One work up close, with its label. It comes off the wall and goes back. */
export default function Closer({
  work,
  from,
  onClose,
  onStep,
  first,
  last,
}: {
  work: Work;
  /** Where it was hanging when it was picked. */
  from: DOMRect | null;
  onClose: () => void;
  onStep: (by: 1 | -1) => void;
  first: boolean;
  last: boolean;
}) {
  const pic = useRef<HTMLImageElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const shut = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    shut.current?.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const runs = [
      root.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 180,
        easing: "ease-out",
      }),
    ];
    const at = pic.current?.getBoundingClientRect();
    if (from && at?.width) {
      const s = from.width / at.width;
      const x = from.left + from.width / 2 - (at.left + at.width / 2);
      const y = from.top + from.height / 2 - (at.top + at.height / 2);
      runs.push(
        pic.current?.animate(
          [
            { transform: `translate(${x}px, ${y}px) scale(${s})` },
            { transform: "none" },
          ],
          { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        ),
      );
    }
    return () => runs.forEach((r) => r?.cancel());
    // Only on the way in: stepping swaps the picture, not the panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Ahead of the advent wall's own keys, which would shut the day or
     turn to the next one. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key !== "Escape" && !by) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") onClose();
      else if (by === 1 ? !last : !first) onStep(by as 1 | -1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, onStep, first, last]);

  const tall = Math.max(work.h, VISITOR_CM);
  return (
    <div ref={root} className={styles.closer} role="dialog" aria-label={work.title}>
      <div className={styles.closerArt} onClick={onClose}>
        <img
          key={work.id}
          ref={pic}
          src={imageUrl(work.image)}
          srcSet={imageSet(work.image)}
          sizes="(max-width: 820px) 92vw, 60vw"
          width={Math.round(work.w * 10)}
          height={Math.round(work.h * 10)}
          alt={work.alt || work.title}
          style={{
            ["--shape" as string]: work.w / work.h,
            backgroundImage: work.blur ? `url("${work.blur}")` : undefined,
          }}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      <div className={styles.closerLabel} key={`l${work.id}`}>
        <h2 className={styles.closerTitle}>{work.title}</h2>
        <p className={styles.closerBy}>
          {work.artist}
          <br />
          {work.date}
          {work.place ? `, ${work.place}` : ""}
        </p>
        {work.text ? <p className={styles.closerText}>{work.text}</p> : null}
        <div className={styles.size}>
          <span
            className={styles.sizeArt}
            style={{ aspectRatio: `${work.w} / ${work.h}`, height: `${(work.h / tall) * 100}%` }}
          />
          <span
            className={styles.sizeWho}
            style={{ height: `${(VISITOR_CM / tall) * 100}%` }}
          >
            <Visitor pose="back" />
          </span>
          <span className={styles.sizeSay}>
            {cm(work.h)} × {cm(work.w)} cm
            {work.medium ? <small>{work.medium}</small> : null}
          </span>
        </div>
        <a
          className={styles.source}
          href={pageUrl(work.id)}
          target="_blank"
          rel="noreferrer"
        >
          Art Institute of Chicago <span aria-hidden="true">↗</span>
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      </div>

      <div className={styles.closerNav}>
        <button type="button" onClick={() => onStep(-1)} disabled={first} aria-label="Previous work">
          ←
        </button>
        <button type="button" onClick={() => onStep(1)} disabled={last} aria-label="Next work">
          →
        </button>
        <button ref={shut} type="button" onClick={onClose}>
          Step back
        </button>
      </div>
    </div>
  );
}
