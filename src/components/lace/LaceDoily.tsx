"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { LaceEngine, type Stroke } from "./engine";
import { SAMPLE } from "./sample";
import styles from "./lace.module.css";

/**
 * Lace you draw. It was day 18; it came off the wall and is not
 * being made, but it is still here at /lace.
 *
 * A round pricking, the card of pinholes bobbin lace is worked over,
 * and a finger or a mouse instead of bobbins. Wherever you draw, the
 * ground is worked behind you: twisted pairs laid pin to pin, a knot at
 * each pin, repeated round the doily as if it had been folded and cut.
 * The line itself becomes the gimp, the heavy cord that outlines a
 * motif. Close a loop and it fills with cloth stitch; reach the edge
 * and it finishes in scallops.
 */

const FOLDS = [6, 8, 12] as const;
const GROUND = "#141c29";

export default function LaceDoily({
  embedded = false,
  still = false,
}: {
  /** In the wall's panel: no back link, the panel's height. */
  embedded?: boolean;
  /** A still for the wall: a finished doily, drawn once. */
  still?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const prickRef = useRef<HTMLCanvasElement>(null);
  const netRef = useRef<HTMLCanvasElement>(null);
  const motifRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<LaceEngine | null>(null);
  const [folds, setFolds] = useState(8);
  const [count, setCount] = useState(0);
  const [sure, setSure] = useState(false);

  useEffect(() => {
    const stage = stageRef.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const e = new LaceEngine(
      { prick: prickRef.current!, net: netRef.current!, motif: motifRef.current!, live: liveRef.current! },
      reduced || still,
    );
    engine.current = e;
    e.onChange = () => setCount(e.strokes.length);
    if (still) e.strokes = SAMPLE.map((s): Stroke => ({ pts: s.pts, closed: s.closed }));

    const fit = () => {
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      /* Room under the doily for the controls, except in the still. */
      const below = still ? 0 : Math.min(76, r.height * 0.14);
      const above = still ? 0 : embedded ? 8 : Math.min(56, r.height * 0.08);
      const h = r.height - below - above;
      const R = Math.min(r.width, h) * (still ? 0.47 : 0.45);
      e.layout(r.width, r.height, dpr, r.width / 2, above + h / 2, R);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => {
      ro.disconnect();
      e.stop();
      engine.current = null;
    };
  }, [embedded, still]);

  /* Pointer: one stroke per press, with every coalesced sample. */
  const drawing = useRef<number | null>(null);
  const local = (ev: PointerEvent | React.PointerEvent) => {
    const r = liveRef.current!.getBoundingClientRect();
    return [ev.clientX - r.left, ev.clientY - r.top] as const;
  };
  const onDown = (ev: React.PointerEvent) => {
    if (still || drawing.current !== null || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    drawing.current = ev.pointerId;
    (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
    setSure(false);
    const [x, y] = local(ev);
    engine.current?.begin(x, y);
  };
  const onMove = (ev: React.PointerEvent) => {
    if (drawing.current !== ev.pointerId) return;
    const native = ev.nativeEvent;
    const list = typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
    for (const p of list.length ? list : [native]) {
      const [x, y] = local(p);
      engine.current?.extend(x, y);
    }
  };
  const onUp = (ev: React.PointerEvent) => {
    if (drawing.current !== ev.pointerId) return;
    drawing.current = null;
    engine.current?.end();
  };

  const pickFolds = (n: number) => {
    setFolds(n);
    engine.current?.setFolds(n);
  };

  const undo = useCallback(() => {
    setSure(false);
    engine.current?.undo();
  }, []);

  const wipe = () => {
    if (!sure) {
      setSure(true);
      return;
    }
    setSure(false);
    engine.current?.wipe();
  };

  const save = async () => {
    const blob = await engine.current?.picture(GROUND);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lace.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  useEffect(() => {
    if (still) return;
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z") {
        ev.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [still, undo]);

  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 2500);
    return () => clearTimeout(t);
  }, [sure]);

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-embedded={embedded || undefined}
      data-still={still || undefined}
    >
      {!embedded && !still && <BackLink className={styles.back} href="/31" />}
      <canvas ref={prickRef} className={styles.canvas} aria-hidden="true" />
      <div className={styles.lace}>
        <canvas ref={netRef} className={styles.canvas} aria-hidden="true" />
        <canvas ref={motifRef} className={styles.canvas} aria-hidden="true" />
        <canvas
          ref={liveRef}
          className={`${styles.canvas} ${styles.pad}`}
          role={still ? undefined : "img"}
          aria-label={
            still
              ? undefined
              : `A round lace doily with ${folds} folds and ${count} ${count === 1 ? "line" : "lines"} drawn. Draw on it to work more lace.`
          }
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      </div>

      {!still && (
        <>
          <p className={styles.hint} data-gone={count > 0 || undefined} aria-hidden={count > 0}>
            Draw on the pinholes to work lace. Close a loop to fill it.
          </p>
          <div className={styles.controls}>
            <div className={styles.folds} role="radiogroup" aria-label="Folds">
              {FOLDS.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={folds === n}
                  className={styles.fold}
                  data-on={folds === n || undefined}
                  onClick={() => pickFolds(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <button type="button" className={styles.btn} onClick={undo} disabled={!count}>
              Undo
            </button>
            <button
              type="button"
              className={styles.btn}
              onClick={wipe}
              disabled={!count}
              data-sure={sure || undefined}
            >
              {sure ? "Unpick all?" : "Unpick"}
            </button>
            <button type="button" className={styles.btn} onClick={save} disabled={!count}>
              Save
            </button>
          </div>
        </>
      )}
    </div>
  );
}
