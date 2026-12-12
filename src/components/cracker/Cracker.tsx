"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { Crown, Half, type Colours } from "./shapes";
import styles from "./cracker.module.css";

const looks: { colours: Colours; crown: string }[] = [
  { colours: { body: "#c23a2c", band: "#e0b04a", frill: "#a82e22" }, crown: "#f2c94c" },
  { colours: { body: "#2f6b4f", band: "#e0b04a", frill: "#265a42" }, crown: "#e8665a" },
  { colours: { body: "#27427a", band: "#d9dde6", frill: "#203767" }, crown: "#f2c94c" },
  { colours: { body: "#e9dcc4", band: "#c23a2c", frill: "#d9c9ab" }, crown: "#6fae8c" },
];

const jokes: [string, string][] = [
  ["What do you call a cat on the beach at Christmas?", "Sandy Claws."],
  ["Who hides in the bakery at Christmas?", "A mince spy."],
  ["What do you get if you eat the decorations?", "Tinselitis."],
  ["How does Christmas Day end?", "With a Y."],
  ["What do snowmen have for breakfast?", "Frosted flakes."],
  ["Why did the turkey join the band?", "It had the drumsticks."],
  ["What is an elf’s favourite music?", "Wrap."],
];

type Side = "l" | "r";

/** How far the ends travel, in finger pixels, before it gives. */
const giveAt = (w: number) => Math.max(110, w * 0.42);

/**
 * Day 12 — a cracker you pull.
 *
 * Take an end, or both, and pull. It holds: the halves barely move,
 * the paper strains and the whole thing starts to tremble, more the
 * harder you pull. Let go early and it settles back. Past the point it
 * gives, it snaps, the halves fly off with ragged edges, and a paper
 * crown and a bad joke are left in the middle. Two fingers work, one
 * on each end, the way two people pull one.
 */
export default function Cracker({ embedded = false }: { embedded?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const width = useRef(320);
  const pulls = useRef<Record<Side, { id: number; x0: number; d: number } | null>>({ l: null, r: null });
  const [pull, setPull] = useState({ l: 0, r: 0 });
  const [state, setState] = useState<"shut" | "held" | "popped">("shut");
  const [round, setRound] = useState(0);
  const [touched, setTouched] = useState(false);
  const [shake, setShake] = useState(0);

  const look = looks[round % looks.length];
  const joke = jokes[round % jokes.length];

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const c = el.querySelector(`.${styles.cracker}`) as HTMLElement | null;
      if (c) width.current = c.offsetWidth;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pop = useCallback(() => {
    pulls.current = { l: null, r: null };
    setState("popped");
    setShake(0);
    try {
      navigator.vibrate?.([12, 30, 40]);
    } catch {}
  }, []);

  const onDown = (side: Side) => (e: React.PointerEvent) => {
    if (state === "popped" || pulls.current[side]) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pulls.current[side] = { id: e.pointerId, x0: e.clientX, d: 0 };
    setState("held");
    setTouched(true);
  };

  const onMove = (side: Side) => (e: React.PointerEvent) => {
    const p = pulls.current[side];
    if (!p || p.id !== e.pointerId) return;
    p.d = Math.max(0, side === "l" ? p.x0 - e.clientX : e.clientX - p.x0);
    const l = pulls.current.l?.d ?? 0;
    const r = pulls.current.r?.d ?? 0;
    const t = (l + r) / giveAt(width.current);
    if (t >= 1) return pop();
    setPull({ l, r });
    setShake(t);
  };

  const onUp = (side: Side) => (e: React.PointerEvent) => {
    const p = pulls.current[side];
    if (!p || p.id !== e.pointerId) return;
    pulls.current[side] = null;
    const l = pulls.current.l?.d ?? 0;
    const r = pulls.current.r?.d ?? 0;
    setPull({ l, r });
    setShake((l + r) / giveAt(width.current));
    if (!pulls.current.l && !pulls.current.r) setState("shut");
  };

  const again = () => {
    setPull({ l: 0, r: 0 });
    setShake(0);
    setState("shut");
    setRound((n) => n + 1);
  };

  /* Stiff: the ends give a fraction of what the hand pulls, and the
     strain shows as a stretch and a tremble rather than as distance. */
  const give = (d: number) => d * 0.16;
  const tension = Math.min(1, shake);
  const popped = state === "popped";

  const halfStyle = (side: Side): React.CSSProperties => {
    const d = side === "l" ? pull.l : pull.r;
    const s = side === "l" ? -1 : 1;
    return {
      transform: popped
        ? `translateX(calc(${s} * var(--fly))) translateY(16cqmin) rotate(${s * 12}deg)`
        : `translateX(${s * give(d)}px)`,
    };
  };

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-embedded={embedded || undefined}
      data-state={state}
      style={{ "--t": tension } as React.CSSProperties}
    >
      {!embedded && <BackLink className={styles.back} />}

      <div className={styles.table}>
        <div className={styles.prize} aria-live="polite">
          {popped && (
            <>
              <div className={styles.crown}>
                <Crown colour={look.crown} />
              </div>
              <div className={styles.slip}>
                <p className={styles.q}>{joke[0]}</p>
                <p className={styles.a}>{joke[1]}</p>
              </div>
            </>
          )}
        </div>

        {popped && (
          <div className={styles.burst} aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <span
                key={`${round}-${i}`}
                style={
                  {
                    "--a": `${(i / 14) * 360 + (i % 3) * 9}deg`,
                    "--r": `${18 + (i % 4) * 6}cqmin`,
                    "--c": [look.colours.band, look.crown, "#fff", look.colours.body][i % 4],
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div
          className={styles.cracker}
          role="img"
          aria-label={popped ? "A cracker, pulled apart" : "A Christmas cracker. Pull its ends apart."}
        >
          <div className={styles.tremble}>
            {(["l", "r"] as Side[]).map((side) => (
              <div
                key={side}
                className={styles.half}
                data-side={side}
                style={halfStyle(side)}
                onPointerDown={onDown(side)}
                onPointerMove={onMove(side)}
                onPointerUp={onUp(side)}
                onPointerCancel={onUp(side)}
              >
                <Half colours={look.colours} id={`c${round}${side}`} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.foot}>
        {popped ? (
          <button type="button" className={styles.again} onClick={again}>
            Pull another
          </button>
        ) : (
          <p className={styles.hint} data-gone={touched || undefined}>
            Pull the ends
          </p>
        )}
      </div>
    </div>
  );
}
