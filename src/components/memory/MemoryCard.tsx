"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import {
  VISIT_GAP,
  ageAt,
  forget as forgetStore,
  load,
  memories,
  oldCard,
  packPts,
  r3,
  save,
  tally,
  type Ev,
  type Memory,
} from "./history";
import { ASPECT, Card, creaseOf, drawCard, fontsReady, type Pt } from "./paint";
import styles from "./memory.module.css";

/**
 * Day 17 — an interface with memory.
 *
 * A library card that keeps what happens to it. A press leaves a
 * fingerprint, a rub greys it and lifts the print, a fast one scuffs,
 * a corner pulled over leaves a crease when it springs back. Each
 * visit is stamped in the table and each touch pencilled beside it,
 * and the paper yellows with handling and with time, so it is older
 * every time you come back. Everything is kept in this browser.
 *
 * Under it, the timeline is the card's life: every touch a tick, every
 * visit a date. Drag it back and the card is played back to that
 * moment, younger, with fewer marks.
 */

type UI = {
  view: number;
  total: number;
  when: string;
  what: string;
  mine: boolean;
  playing: boolean;
};

const fmtWhen = (t: number) =>
  new Date(t).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const fmtDay = (t: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });

const VERB: Record<Ev["k"], string> = {
  v: "Picked up",
  p: "Pressed",
  r: "Rubbed",
  f: "Folded",
};

export default function MemoryCard({
  embedded = false,
  still = false,
}: {
  /** In the wall's panel: no back link, the panel's height. */
  embedded?: boolean;
  /** A still for the wall: the borrowed card, drawn once. */
  still?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const trackCanvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<{
    setView: (n: number) => void;
    play: () => void;
    swap: () => void;
    forget: () => void;
  } | null>(null);
  const [ui, setUi] = useState<UI>({ view: 0, total: 0, when: "", what: "", mine: true, playing: false });
  const [sure, setSure] = useState(false);

  useEffect(() => {
    const desk = deskRef.current!;
    const canvas = canvasRef.current!;
    const g = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const S = {
      events: [] as Ev[],
      mems: [] as Memory[],
      view: 0,
      mine: !still,
      card: null as Card | null,
      box: { x: 0, y: 0, w: 0, h: 0, rot: -0.018 },
      dpr: 1,
      fold: null as { from: Pt; to: Pt } | null,
      unfold: null as { from: Pt; to: Pt; t0: number } | null,
      play: null as { t0: number; dur: number } | null,
      ptr: null as null | {
        id: number;
        start: Pt;
        last: Pt;
        mode: "pending" | "rub" | "fold";
        pts: number[];
        t: number;
        lastT: number;
        speed: number;
      },
      raf: 0,
      dirty: false,
      track: { w: 0, xs: [] as number[], pad: 14 },
    };

    /* ---- the card's life ------------------------------------------ */

    const begin = (mine: boolean) => {
      S.mine = mine;
      if (mine) {
        S.events = load();
        const last = S.events[S.events.length - 1];
        if (!last || Date.now() - last.t > VISIT_GAP) {
          S.events.push({ k: "v", t: Date.now() });
          save(S.events);
        }
      } else {
        S.events = oldCard();
      }
      S.mems = memories(S.events);
      S.view = S.events.length;
      S.card?.reset();
      S.card?.playTo(S.events, S.view);
    };

    const commit = (e: Ev) => {
      const last = S.events[S.events.length - 1];
      if (last && e.t - last.t > VISIT_GAP) S.events.push({ k: "v", t: e.t });
      S.events.push(e);
      S.view = S.events.length;
      S.card?.playTo(S.events, S.view);
      S.mems = memories(S.events);
      if (S.mine) save(S.events);
      push();
      request();
    };

    const setView = (n: number) => {
      n = Math.max(0, Math.min(S.events.length, Math.round(n)));
      if (n === S.view) return;
      S.view = n;
      S.card?.playTo(S.events, n);
      push();
      request();
    };

    /* What the caption says about where the timeline stands. */
    const push = () => {
      const { events, view } = S;
      const total = events.length;
      let when = "";
      let what = "";
      if (view >= total) {
        const t = tally(events);
        when = "Now";
        what =
          t.touches === 0
            ? S.mine && t.visits <= 1
              ? "New today. Press it, rub it, pull a corner over."
              : "Picked up again."
            : [
                `${t.visits} visit${t.visits === 1 ? "" : "s"}`,
                `${t.touches} touch${t.touches === 1 ? "" : "es"}`,
                `${t.creases} crease${t.creases === 1 ? "" : "s"}`,
              ].join(", ");
      } else if (view === 0) {
        when = events[0] ? fmtWhen(events[0].t) : "";
        what = "Before it was held";
      } else {
        const e = events[view - 1];
        const m = S.mems.find((x) => x.i === view - 1);
        when = fmtWhen(e.t);
        what = m ? m.text : VERB[e.k];
      }
      setUi({ view, total, when, what, mine: S.mine, playing: !!S.play });
      drawTrack();
    };

    /* ---- drawing -------------------------------------------------- */

    const layout = () => {
      const r = desk.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      S.dpr = dpr;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      const room = still ? 0.84 : 0.86;
      const h = Math.min(r.height * room, (r.width * 0.86) / ASPECT);
      const w = h * ASPECT;
      S.box = { ...S.box, x: (r.width - w) / 2, y: (r.height - h) / 2, w, h };
      const px = Math.round(w * dpr);
      if (!S.card || Math.abs(S.card.W - px) > 24) {
        S.card = new Card(px, px / ASPECT);
        S.card.playTo(S.events, S.view);
      }
      drawTrack();
      request();
    };

    const render = () => {
      S.raf = 0;
      const card = S.card;
      if (!card) return;
      const now = performance.now();
      if (S.unfold) {
        const k = Math.min(1, (now - S.unfold.t0) / 320);
        const e = 1 - Math.pow(1 - k, 3);
        const { from, to } = S.unfold;
        S.fold = k >= 1 ? null : { from, to: { x: to.x + (from.x - to.x) * e, y: to.y + (from.y - to.y) * e } };
        if (k >= 1) S.unfold = null;
        else request();
      }
      if (S.play) {
        const k = Math.min(1, (now - S.play.t0) / S.play.dur);
        setView(Math.round(k * S.events.length));
        if (k >= 1) {
          S.play = null;
          push();
        } else request();
      }
      const age = ageAt(S.events, S.view, Date.now());
      card.compose(age);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      drawCard(g, card, S.box, age, S.fold);
    };
    const request = () => {
      if (!S.raf) S.raf = requestAnimationFrame(render);
    };

    /* The timeline: a tick for every touch, a gap and a date for every
       visit, so a busy afternoon reads as a dense patch and a year away
       as a space. */
    const drawTrack = () => {
      const tc = trackCanvasRef.current;
      const tr = trackRef.current;
      if (!tc || !tr) return;
      const r = tr.getBoundingClientRect();
      const dpr = S.dpr;
      tc.width = Math.round(r.width * dpr);
      tc.height = Math.round(r.height * dpr);
      const t = tc.getContext("2d")!;
      t.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { events, view } = S;
      const n = events.length;
      const pad = S.track.pad;
      const W = r.width - pad * 2;
      const H = r.height;
      const gap = Math.max(4, n * 0.025);
      const slots: number[] = [];
      let s = 0;
      events.forEach((e, i) => {
        if (e.k === "v" && i > 0) s += gap;
        slots.push(s);
        s += 1;
      });
      /* First touch at the left end, the latest at the right. */
      const span = Math.max(1, s - 1);
      const xs = slots.map((v) => pad + (v / span) * (W - 6));
      S.track = { w: r.width, xs, pad };
      const base = H * 0.58;
      t.lineCap = "round";
      /* The rail. */
      t.fillStyle = "rgba(244,238,223,0.14)";
      t.fillRect(pad, base, W, 1);
      let lastLabel = -1e9;
      events.forEach((e, i) => {
        const x = xs[i];
        const past = i < view;
        if (e.k === "v") {
          t.fillStyle = past ? "rgba(244,238,223,0.6)" : "rgba(244,238,223,0.2)";
          t.fillRect(x - 0.5, base - 14, 1, 20);
          t.font = '700 10px "PP NeueBit", ui-monospace, monospace';
          const label = fmtDay(e.t).toUpperCase();
          const lw = t.measureText(label).width;
          if (x - lastLabel > lw + 10 && x + lw < r.width) {
            t.fillText(label, x + 3, base + 14);
            lastLabel = x;
          }
          return;
        }
        const hgt = e.k === "f" ? 12 : e.k === "r" ? 8 : 5;
        t.fillStyle =
          e.k === "f"
            ? past
              ? "rgba(232,140,104,0.95)"
              : "rgba(232,140,104,0.25)"
            : past
              ? "rgba(244,238,223,0.55)"
              : "rgba(244,238,223,0.14)";
        t.fillRect(x - 0.5, base - hgt, 1, hgt);
      });
      /* Memories, as dots above the ticks. */
      for (const m of S.mems) {
        const x = xs[m.i];
        t.beginPath();
        t.arc(x, base - 19, 2, 0, Math.PI * 2);
        t.fillStyle = m.i < view ? "rgba(244,238,223,0.9)" : "rgba(244,238,223,0.3)";
        t.fill();
      }
      /* Where the card is shown. */
      const tx = view === 0 ? pad : view >= n ? xs[n - 1] + 3 : xs[view - 1];
      t.fillStyle = "#f4eedf";
      t.fillRect(tx - 1, base - 24, 2, 30);
      t.beginPath();
      t.arc(tx, base + 7, 5, 0, Math.PI * 2);
      t.fill();
    };

    /* ---- hands on the card ---------------------------------------- */

    /** A pointer, in the card's own unrotated pixels. */
    const local = (cx: number, cy: number): Pt => {
      const r = desk.getBoundingClientRect();
      const { x, y, w, h, rot } = S.box;
      const dx = cx - r.left - (x + w / 2);
      const dy = cy - r.top - (y + h / 2);
      const c = Math.cos(-rot);
      const s = Math.sin(-rot);
      return { x: dx * c - dy * s + w / 2, y: dx * s + dy * c + h / 2 };
    };
    const edgeBand = () => Math.max(26, Math.min(S.box.w, S.box.h) * 0.17);
    const onCard = (p: Pt, slop = 6) =>
      p.x > -slop && p.y > -slop && p.x < S.box.w + slop && p.y < S.box.h + slop;
    const nearEdge = (p: Pt) =>
      Math.min(p.x, p.y, S.box.w - p.x, S.box.h - p.y) < edgeBand();

    const rubEvent = (p: NonNullable<typeof S.ptr>): Ev | null => {
      if (p.pts.length < 2) return null;
      return { k: "r", t: p.t, pts: packPts(p.pts), s: r3(Math.min(1, p.speed)) };
    };

    const onDown = (e: PointerEvent) => {
      if (S.ptr || (e.pointerType === "mouse" && e.button !== 0)) return;
      const p = local(e.clientX, e.clientY);
      if (!onCard(p)) return;
      if (S.play) {
        S.play = null;
      }
      if (S.view < S.events.length) setView(S.events.length);
      S.unfold = null;
      S.fold = null;
      desk.setPointerCapture(e.pointerId);
      S.ptr = {
        id: e.pointerId,
        start: p,
        last: p,
        mode: nearEdge(p) ? "fold" : "pending",
        pts: [r3(p.x / S.box.w), r3(p.y / S.box.h)],
        t: Date.now(),
        lastT: performance.now(),
        speed: 0,
      };
      push();
      e.preventDefault();
    };

    const onMove = (e: PointerEvent) => {
      const p0 = S.ptr;
      if (!p0) {
        if (e.pointerType === "mouse") {
          const p = local(e.clientX, e.clientY);
          desk.style.cursor = onCard(p) ? (nearEdge(p) ? "grab" : "pointer") : "";
        }
        return;
      }
      if (e.pointerId !== p0.id) return;
      const p = local(e.clientX, e.clientY);
      const card = S.card!;
      if (p0.mode === "fold") {
        const lim = Math.min(S.box.w, S.box.h) * 1.1;
        let dx = p.x - p0.start.x;
        let dy = p.y - p0.start.y;
        const d = Math.hypot(dx, dy);
        if (d > lim) {
          dx *= lim / d;
          dy *= lim / d;
        }
        S.fold = d > 3 ? { from: p0.start, to: { x: p0.start.x + dx, y: p0.start.y + dy } } : null;
        desk.style.cursor = "grabbing";
        request();
        return;
      }
      if (p0.mode === "pending") {
        if (Math.hypot(p.x - p0.start.x, p.y - p0.start.y) < 7) return;
        p0.mode = "rub";
        card.hold();
      }
      const now = performance.now();
      const step = Math.hypot(p.x - p0.last.x, p.y - p0.last.y);
      const dt = Math.max(1, now - p0.lastT);
      /* Speed in card widths a second, smoothed, kept at its peak-ish. */
      const v = (step / S.box.w) * (1000 / dt);
      p0.speed = Math.max(p0.speed * 0.98, Math.min(1, v / 3.2));
      if (step < S.box.w * 0.014 || p0.pts.length > 160) return;
      p0.last = p;
      p0.lastT = now;
      p0.pts.push(r3(p.x / S.box.w), r3(p.y / S.box.h));
      const ev = rubEvent(p0);
      if (ev && ev.k === "r") {
        card.restore();
        card.preview(ev);
      }
      request();
    };

    const onUp = (e: PointerEvent) => {
      const p0 = S.ptr;
      if (!p0 || e.pointerId !== p0.id) return;
      S.ptr = null;
      desk.style.cursor = "";
      const card = S.card!;
      if (p0.mode === "pending") {
        const p = p0.start;
        commit({ k: "p", t: Date.now(), x: r3(p.x / S.box.w), y: r3(p.y / S.box.h), a: r3(Math.random() * Math.PI) });
      } else if (p0.mode === "rub") {
        card.restore();
        card.release();
        const ev = rubEvent(p0);
        if (ev) commit(ev);
      } else if (S.fold) {
        const { from, to } = S.fold;
        const d = Math.hypot(from.x - to.x, from.y - to.y);
        const c = d > S.box.w * 0.06 ? creaseOf(from, to, S.box.w, S.box.h) : null;
        if (c) {
          commit({
            k: "f",
            t: Date.now(),
            ax: r3(c.ax),
            ay: r3(c.ay),
            bx: r3(c.bx),
            by: r3(c.by),
            d: r3(Math.min(1, d / (Math.min(S.box.w, S.box.h) * 0.6))),
            sd: c.sd,
          });
        }
        if (reduce) S.fold = null;
        else S.unfold = { from, to, t0: performance.now() };
        request();
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (S.view < S.events.length) setView(S.events.length);
      commit({
        k: "p",
        t: Date.now(),
        x: r3(0.3 + Math.random() * 0.5),
        y: r3(0.3 + Math.random() * 0.5),
        a: r3(Math.random() * Math.PI),
      });
    };

    /* ---- the timeline under it ------------------------------------ */

    const tr = trackRef.current;
    let scrub: number | null = null;
    const viewAt = (cx: number) => {
      const r = tr!.getBoundingClientRect();
      const x = cx - r.left;
      const xs = S.track.xs;
      if (!xs.length || x < xs[0] - 2) return 0;
      if (x >= xs[xs.length - 1]) return xs.length;
      let n = 0;
      while (n < xs.length && xs[n] <= x) n++;
      return n;
    };
    const onTrackDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      S.play = null;
      scrub = e.pointerId;
      tr!.setPointerCapture(e.pointerId);
      setView(viewAt(e.clientX));
      push();
      e.preventDefault();
    };
    const onTrackMove = (e: PointerEvent) => {
      if (scrub !== e.pointerId) return;
      setView(viewAt(e.clientX));
    };
    const onTrackUp = (e: PointerEvent) => {
      if (scrub === e.pointerId) scrub = null;
    };
    const onTrackKey = (e: KeyboardEvent) => {
      const n = S.events.length;
      const big = Math.max(1, Math.round(n / 10));
      const to =
        e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? S.view - 1
          : e.key === "ArrowRight" || e.key === "ArrowUp"
            ? S.view + 1
            : e.key === "PageDown"
              ? S.view - big
              : e.key === "PageUp"
                ? S.view + big
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? n
                    : null;
      if (to === null) return;
      e.preventDefault();
      S.play = null;
      setView(to);
    };

    api.current = {
      setView,
      play: () => {
        if (S.play) {
          S.play = null;
          setView(S.events.length);
          push();
          return;
        }
        const n = S.events.length;
        S.view = 0;
        S.card?.reset();
        S.play = { t0: performance.now(), dur: reduce ? 1 : Math.min(9000, 2200 + n * 14) };
        push();
        request();
      },
      swap: () => {
        S.play = null;
        begin(!S.mine);
        push();
        request();
      },
      forget: () => {
        forgetStore();
        S.play = null;
        S.events = [];
        begin(true);
        push();
        request();
      },
    };

    /* ---- start ----------------------------------------------------- */

    begin(!still);
    layout();
    push();
    let alive = true;
    fontsReady().then(() => {
      if (!alive || !S.card) return;
      S.card.reprint();
      S.card.reset();
      S.card.playTo(S.events, S.view);
      drawTrack();
      request();
    });
    const ro = new ResizeObserver(layout);
    ro.observe(desk);
    if (tr) ro.observe(tr);

    if (!still) {
      desk.addEventListener("pointerdown", onDown);
      desk.addEventListener("pointermove", onMove);
      desk.addEventListener("pointerup", onUp);
      desk.addEventListener("pointercancel", onUp);
      desk.addEventListener("keydown", onKey);
      tr?.addEventListener("pointerdown", onTrackDown);
      tr?.addEventListener("pointermove", onTrackMove);
      tr?.addEventListener("pointerup", onTrackUp);
      tr?.addEventListener("pointercancel", onTrackUp);
      tr?.addEventListener("keydown", onTrackKey);
    }
    /* The card keeps ageing while it lies here; look again now and then. */
    const tick = window.setInterval(request, 60000);

    return () => {
      alive = false;
      cancelAnimationFrame(S.raf);
      window.clearInterval(tick);
      ro.disconnect();
      desk.removeEventListener("pointerdown", onDown);
      desk.removeEventListener("pointermove", onMove);
      desk.removeEventListener("pointerup", onUp);
      desk.removeEventListener("pointercancel", onUp);
      desk.removeEventListener("keydown", onKey);
      tr?.removeEventListener("pointerdown", onTrackDown);
      tr?.removeEventListener("pointermove", onTrackMove);
      tr?.removeEventListener("pointerup", onTrackUp);
      tr?.removeEventListener("pointercancel", onTrackUp);
      tr?.removeEventListener("keydown", onTrackKey);
      api.current = null;
    };
  }, [still]);

  const onForget = useCallback(() => {
    if (!sure) {
      setSure(true);
      window.setTimeout(() => setSure(false), 3500);
      return;
    }
    setSure(false);
    api.current?.forget();
  }, [sure]);

  const atNow = ui.view >= ui.total;

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-embedded={embedded ? "" : undefined}
      data-still={still ? "" : undefined}
    >
      <div
        ref={deskRef}
        className={styles.desk}
        {...(still
          ? { role: "img", "aria-label": "An old library card, yellowed, creased in half, its corners turned and its edge worn grey by a thumb" }
          : {
              role: "button",
              tabIndex: 0,
              "aria-label":
                "A card that remembers how it is held. Press it to leave a fingerprint, rub it to wear the print, pull a corner over to crease it. Enter presses it.",
            })}
      >
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      </div>

      {!still && (
        <div className={styles.timeline}>
          <p className={styles.caption} aria-live="polite">
            <span className={`${styles.when} bit`}>{ui.when}</span>
            <span className={styles.what}>{ui.what}</span>
          </p>
          <div
            ref={trackRef}
            className={styles.track}
            role="slider"
            tabIndex={0}
            aria-label="The card's life, from first held to now"
            aria-valuemin={0}
            aria-valuemax={ui.total}
            aria-valuenow={ui.view}
            aria-valuetext={`${ui.when}: ${ui.what}`}
          >
            <canvas ref={trackCanvasRef} className={styles.canvas} aria-hidden="true" />
          </div>
          <div className={styles.buttons}>
            <button type="button" className={`${styles.btn} bit`} onClick={() => api.current?.play()}>
              {ui.playing ? "Stop" : "Play its life"}
            </button>
            <button type="button" className={`${styles.btn} bit`}
              aria-label={ui.mine ? "Borrow somebody else's card, three years old" : "Back to your own card"}
              onClick={() => api.current?.swap()}
            >
              {ui.mine ? "An old card" : "Your card"}
            </button>
            {!atNow && !ui.playing ? (
              <button type="button" className={`${styles.btn} bit`} onClick={() => api.current?.setView(ui.total)}>
                Back to now
              </button>
            ) : (
              ui.mine && (
                <button type="button" className={`${styles.btn} bit`} data-sure={sure ? "" : undefined}
                  aria-label={sure ? "Tap again to forget everything this card remembers" : "Forget everything this card remembers"}
                  onClick={onForget}
                >
                  {sure ? "Really?" : "Forget"}
                </button>
              )
            )}
          </div>
        </div>
      )}
      {!embedded && !still && <BackLink className={styles.back} />}
    </div>
  );
}
