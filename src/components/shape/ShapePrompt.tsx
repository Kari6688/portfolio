"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as RKeyboardEvent,
  type PointerEvent as RPointerEvent,
} from "react";
import BackLink from "@/components/shell/BackLink";
import {
  MAX_LEVEL,
  PROMPT,
  headline,
  ideas,
  keysFor,
  levelNames,
  sentence,
  type Idea,
  type Tone,
} from "./script";
import styles from "./shape.module.css";

/**
 * A prompt you shape by hand.
 *
 * The prompt is one line and never changes; everything after it is said
 * with the hands, on the text itself, while it is being written:
 *
 * - stretch a paragraph (pinch out, or drag its edge down) and it says
 *   more; squeeze it and it says less, down to a single word;
 * - drag an idea up or down and the day is re-planned around it — the
 *   first sentence of each moved idea is rewritten for its new place,
 *   and the headline for the new first and last;
 * - push sideways while a paragraph is writing and the sentence being
 *   written turns, practical one way and dreamy the other.
 *
 * The words are scripted (./script.ts): a static page has no model to
 * call, and what is being shown is the steering, not the writing.
 */

type Shown = { key: string; tone: Tone; words: string[]; full: boolean };
type Para = { idea: Idea; level: number; steer: number; shown: Shown[]; busy: boolean; active: number };
type Engine = { order: string[]; paras: Record<string, Para>; head: string[]; headBusy: boolean; intro: boolean };

const TICK = 62;
const ERASE = 2;

const toneOf = (steer: number): Tone => (steer >= 0 ? "d" : "p");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function fresh(): Engine {
  const paras: Record<string, Para> = {};
  for (const idea of ideas) paras[idea.id] = { idea, level: 2, steer: -0.5, shown: [], busy: false, active: -1 };
  return { order: ideas.map((i) => i.id), paras, head: [], headBusy: true, intro: true };
}

/** One step of one paragraph towards what its level, place and voice ask for. */
function step(p: Para, rank: number, count: number, burst: boolean): boolean {
  const tone = toneOf(p.steer);
  const target = keysFor(p.level, rank, count);
  const n = Math.max(target.length, p.shown.length);
  for (let i = 0; i < n; i++) {
    const s = p.shown[i];
    const t = target[i];
    if (s && t) {
      if (s.key === t && (s.full || s.tone === tone)) {
        if (s.full) continue;
        const all = sentence(p.idea, s.key, s.tone).split(" ");
        if (burst) s.words = all;
        else s.words.push(all[s.words.length]);
        s.full = s.words.length >= all.length;
        p.active = i;
        return true;
      }
      p.active = i;
      if (s.words.length) {
        s.words.splice(burst ? 0 : -ERASE);
        return true;
      }
      s.key = t;
      s.tone = tone;
      s.full = false;
      return true;
    }
    if (s && !t) {
      const last = p.shown[p.shown.length - 1];
      p.active = p.shown.length - 1;
      if (last.words.length) last.words.splice(burst ? 0 : -ERASE);
      else p.shown.pop();
      return true;
    }
    if (!s && t) {
      p.shown.push({ key: t, tone, words: [], full: false });
      p.active = i;
      return true;
    }
  }
  p.active = -1;
  return false;
}

function stepHead(e: Engine, burst: boolean): boolean {
  const want = headline(e.order.map((id) => e.paras[id].idea)).split(" ");
  let c = 0;
  while (c < e.head.length && c < want.length && e.head[c] === want[c]) c++;
  if (e.head.length > c) {
    e.head.splice(burst ? c : Math.max(c, e.head.length - ERASE));
    return true;
  }
  if (e.head.length < want.length) {
    if (burst) e.head = want;
    else e.head.push(want[e.head.length]);
    return true;
  }
  return false;
}

type View = {
  order: string[];
  head: string;
  headBusy: boolean;
  paras: Record<string, { level: number; steer: number; busy: boolean; active: number; shown: { key: string; tone: Tone; text: string }[] }>;
};

const view = (e: Engine): View => ({
  order: [...e.order],
  head: e.head.join(" "),
  headBusy: e.headBusy,
  paras: Object.fromEntries(
    Object.values(e.paras).map((p) => [
      p.idea.id,
      {
        level: p.level,
        steer: p.steer,
        busy: p.busy,
        active: p.active,
        shown: p.shown.map((s) => ({ key: s.key, tone: s.tone, text: s.words.join(" ") })),
      },
    ]),
  ),
});

type Gesture =
  | { kind: "body"; id: string; pid: number; touch: boolean; x0: number; y0: number; axis: "x" | "y" | null; steer0: number; level0: number }
  | { kind: "edge"; id: string; pid: number; y0: number; level0: number }
  | { kind: "steer"; id: string; pid: number; x0: number; steer0: number; width: number }
  | { kind: "move"; id: string; pid: number; from: number; to: number; y0: number; tops: number[]; heights: number[]; gap: number };

export default function ShapePrompt({ embedded = false }: { embedded?: boolean }) {
  const engine = useRef<Engine>(fresh());
  const [v, setV] = useState<View>(() => view(engine.current));
  const [touchy, setTouchy] = useState(false);
  /** Which paragraph is being shaped, to show its detail and voice. */
  const [shaping, setShaping] = useState<{ id: string; what: "detail" | "steer" | "move" } | null>(null);
  const [pinch, setPinch] = useState<{ id: string; scale: number } | null>(null);
  const linger = useRef<number>(0);
  const calm = useRef(false);

  const scroller = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const g = useRef<Gesture | null>(null);
  const flip = useRef<{ id: string; top: number } | null>(null);

  /* ------------------------------------------------------------ engine */
  const tick = useCallback(() => {
    const e = engine.current;
    let changed = false;
    const burst = calm.current;
    e.headBusy = stepHead(e, burst);
    changed ||= e.headBusy;
    let blocked = e.intro && e.headBusy;
    e.order.forEach((id, rank) => {
      const p = e.paras[id];
      if (blocked) return;
      p.busy = step(p, rank, e.order.length, burst);
      changed ||= p.busy;
      if (e.intro && p.busy) blocked = true;
    });
    if (e.intro && !changed) e.intro = false;
    if (changed) setV(view(e));
    else setV((prev) => (Object.values(prev.paras).some((p) => p.busy) || prev.headBusy ? view(e) : prev));
  }, []);

  useEffect(() => {
    calm.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTouchy(window.matchMedia("(pointer: coarse)").matches);
    const t = window.setInterval(tick, TICK);
    return () => window.clearInterval(t);
  }, [tick]);

  const show = useCallback((id: string, what: "detail" | "steer" | "move", hold = false) => {
    window.clearTimeout(linger.current);
    setShaping({ id, what });
    if (!hold) linger.current = window.setTimeout(() => setShaping(null), 1400);
  }, []);

  const setLevel = useCallback(
    (id: string, level: number) => {
      const p = engine.current.paras[id];
      const l = clamp(level, 0, MAX_LEVEL);
      if (p.level === l) return;
      p.level = l;
      engine.current.intro = false;
      tick();
    },
    [tick],
  );

  const setSteer = useCallback(
    (id: string, steer: number) => {
      const p = engine.current.paras[id];
      const before = toneOf(p.steer);
      p.steer = clamp(steer, -1, 1);
      /* Turned while nothing is being written: rewrite the last sentence
         in the new voice, which is writing, which can then be steered. */
      if (toneOf(p.steer) !== before && !p.busy) {
        const last = p.shown[p.shown.length - 1];
        if (last && last.tone !== toneOf(p.steer)) last.full = false;
      }
      setV(view(engine.current));
    },
    [],
  );

  const reorder = useCallback(
    (from: number, to: number) => {
      const e = engine.current;
      if (from === to) return;
      const [id] = e.order.splice(from, 1);
      e.order.splice(to, 0, id);
      e.intro = false;
      setV(view(e));
    },
    [],
  );

  const restart = () => {
    engine.current = fresh();
    setV(view(engine.current));
    setShaping(null);
  };

  /* ---------------------------------------------- pinch, trackpad pinch */
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let pin: { id: string; d0: number; level0: number } | null = null;
    let wheel = { id: "", acc: 0, t: 0 };
    const paraOf = (t: EventTarget | null) => (t as HTMLElement | null)?.closest?.<HTMLElement>("[data-para]")?.dataset.para;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const id = paraOf(e.touches[0].target) ?? paraOf(e.touches[1].target);
      if (!id) return;
      e.preventDefault();
      g.current = null;
      pin = { id, d0: Math.max(dist(e.touches), 30), level0: engine.current.paras[id].level };
      show(id, "detail", true);
      setPinch({ id, scale: 1 });
    };
    const onMove = (e: TouchEvent) => {
      if (!pin || e.touches.length < 2) return;
      e.preventDefault();
      const ratio = dist(e.touches) / pin.d0;
      setLevel(pin.id, pin.level0 + Math.round(Math.log2(ratio) * 2.6));
      setPinch({ id: pin.id, scale: clamp(1 + (ratio - 1) * 0.05, 0.96, 1.04) });
    };
    const onEnd = (e: TouchEvent) => {
      if (!pin || e.touches.length >= 2) return;
      show(pin.id, "detail");
      pin = null;
      setPinch(null);
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      const id = paraOf(e.target);
      if (!id) return;
      e.preventDefault();
      const now = performance.now();
      if (wheel.id !== id || now - wheel.t > 350) wheel = { id, acc: 0, t: now };
      wheel.t = now;
      wheel.acc -= e.deltaY;
      const p = engine.current.paras[id];
      if (Math.abs(wheel.acc) > 28) {
        setLevel(id, p.level + Math.sign(wheel.acc));
        wheel.acc = 0;
      }
      show(id, "detail");
    };
    /* Safari's own pinch, which would zoom the page instead. */
    const onGesture = (e: Event) => {
      if (paraOf(e.target)) e.preventDefault();
    };
    el.addEventListener("touchstart", onStart, { passive: false });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("gesturestart", onGesture);
    el.addEventListener("gesturechange", onGesture);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("gesturestart", onGesture);
      el.removeEventListener("gesturechange", onGesture);
    };
  }, [setLevel, show]);

  /* ------------------------------------------------- pointer gestures */
  const onBodyDown = (e: RPointerEvent, id: string) => {
    if (e.button !== 0 || g.current) return;
    const p = engine.current.paras[id];
    g.current = {
      kind: "body",
      id,
      pid: e.pointerId,
      touch: e.pointerType === "touch",
      x0: e.clientX,
      y0: e.clientY,
      axis: null,
      steer0: p.steer,
      level0: p.level,
    };
  };

  const onEdgeDown = (e: RPointerEvent, id: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    g.current = { kind: "edge", id, pid: e.pointerId, y0: e.clientY, level0: engine.current.paras[id].level };
    show(id, "detail", true);
  };

  const onSteerDown = (e: RPointerEvent, id: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    const steer = ((e.clientX - r.left) / r.width) * 2 - 1;
    setSteer(id, steer);
    g.current = { kind: "steer", id, pid: e.pointerId, x0: e.clientX, steer0: clamp(steer, -1, 1), width: r.width };
    show(id, "steer", true);
  };

  const onGripDown = (e: RPointerEvent, id: string) => {
    if (e.button !== 0 || !list.current) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const order = engine.current.order;
    const nodes = order.map((o) => els.current.get(o)!);
    const tops = nodes.map((n) => n.offsetTop);
    const heights = nodes.map((n) => n.offsetHeight);
    const gap = nodes.length > 1 ? tops[1] - tops[0] - heights[0] : 0;
    const from = order.indexOf(id);
    g.current = { kind: "move", id, pid: e.pointerId, from, to: from, y0: e.clientY - list.current.getBoundingClientRect().top, tops, heights, gap };
    els.current.get(id)?.setAttribute("data-lifted", "");
    show(id, "move", true);
  };

  const onMove = (e: RPointerEvent) => {
    const s = g.current;
    if (!s || s.pid !== e.pointerId) return;
    if (s.kind === "body") {
      const dx = e.clientX - s.x0;
      const dy = e.clientY - s.y0;
      if (!s.axis) {
        if (Math.hypot(dx, dy) < 7) return;
        s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (s.axis === "y" && s.touch) {
          g.current = null; /* a finger going up or down is scrolling */
          return;
        }
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      }
      if (s.axis === "x") {
        setSteer(s.id, s.steer0 + dx / 150);
        show(s.id, "steer", true);
      } else {
        setLevel(s.id, s.level0 + Math.round(dy / 44));
        show(s.id, "detail", true);
      }
    } else if (s.kind === "edge") {
      setLevel(s.id, s.level0 + Math.round((e.clientY - s.y0) / 40));
    } else if (s.kind === "steer") {
      setSteer(s.id, s.steer0 + ((e.clientX - s.x0) / s.width) * 2);
    } else if (s.kind === "move" && list.current) {
      const sc = scroller.current;
      if (sc) {
        const r = sc.getBoundingClientRect();
        if (e.clientY < r.top + 48) sc.scrollTop -= 10;
        else if (e.clientY > r.bottom - 48) sc.scrollTop += 10;
      }
      const y = e.clientY - list.current.getBoundingClientRect().top;
      const dy = y - s.y0;
      const h = s.heights[s.from];
      const centre = s.tops[s.from] + h / 2 + dy;
      let to = 0;
      s.tops.forEach((t, i) => {
        if (i !== s.from && t + s.heights[i] / 2 < centre) to++;
      });
      s.to = to;
      const order = engine.current.order;
      order.forEach((id, i) => {
        const n = els.current.get(id);
        if (!n) return;
        let shift = 0;
        if (i === s.from) shift = dy;
        else if (s.from < to && i > s.from && i <= to) shift = -(h + s.gap);
        else if (to < s.from && i >= to && i < s.from) shift = h + s.gap;
        n.style.transform = shift ? `translateY(${shift}px)` : "";
      });
    }
  };

  const onUp = (e: RPointerEvent) => {
    const s = g.current;
    if (!s || s.pid !== e.pointerId) return;
    g.current = null;
    if (s.kind === "move") {
      const dragged = els.current.get(s.id);
      const top = dragged ? dragged.getBoundingClientRect().top : 0;
      for (const n of els.current.values()) {
        n.style.transition = "none";
        n.style.transform = "";
      }
      dragged?.removeAttribute("data-lifted");
      flip.current = { id: s.id, top };
      if (s.to === s.from) settle();
      else reorder(s.from, s.to);
      show(s.id, "move");
    } else if (s.kind !== "body" || s.axis) {
      show(s.id, s.kind === "steer" || (s.kind === "body" && s.axis === "x") ? "steer" : "detail");
    }
  };

  /* After a drop: the dragged one eases from where the hand let it go
     into its slot; the rest are already where they belong. */
  const settle = useCallback(() => {
    const f = flip.current;
    flip.current = null;
    if (!f) return;
    const n = els.current.get(f.id);
    if (n) {
      const off = f.top - n.getBoundingClientRect().top;
      n.style.transform = `translateY(${off}px)`;
      void n.offsetHeight;
      n.style.transition = "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)";
      n.style.transform = "";
    }
    requestAnimationFrame(() => {
      for (const m of els.current.values()) if (m !== n) m.style.transition = "";
      window.setTimeout(() => {
        if (n) n.style.transition = "";
      }, 300);
    });
  }, []);

  const orderKey = v.order.join();
  useLayoutEffect(() => {
    settle();
  }, [orderKey, settle]);

  /* -------------------------------------------------------- keyboard */
  const onKey = (e: RKeyboardEvent, id: string) => {
    const p = engine.current.paras[id];
    const i = engine.current.order.indexOf(id);
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      reorder(i, clamp(i + (e.key === "ArrowUp" ? -1 : 1), 0, ideas.length - 1));
      show(id, "move");
      requestAnimationFrame(() => els.current.get(id)?.focus());
    } else if (e.key === "+" || e.key === "=" || e.key === "ArrowDown") {
      e.preventDefault();
      setLevel(id, p.level + 1);
      show(id, "detail");
    } else if (e.key === "-" || e.key === "_" || e.key === "ArrowUp") {
      e.preventDefault();
      setLevel(id, p.level - 1);
      show(id, "detail");
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setSteer(id, p.steer + (e.key === "ArrowRight" ? 0.5 : -0.5));
      show(id, "steer");
    }
  };

  /* ---------------------------------------------------------- render */
  const writing = v.headBusy || v.order.some((id) => v.paras[id].busy);

  return (
    <div className={styles.page} data-embedded={embedded ? "" : undefined}>
      {!embedded && <BackLink className={styles.back} />}
      <div ref={scroller} className={styles.scroll}>
        <div className={styles.sheet}>
          <div className={styles.prompt}>
            <span className={styles.spark} aria-hidden="true" data-on={writing ? "" : undefined} />
            <span className={styles.promptText}>{PROMPT}</span>
            <span className={styles.status} aria-live="polite">
              {writing ? "Writing" : "Done"}
            </span>
            <button type="button" className={styles.again} onClick={restart}>
              Start over
            </button>
          </div>

          <h2 className={styles.title}>A Saturday in Montreal</h2>
          <p className={styles.sub}>
            {v.head}
            {v.headBusy && <span className={styles.caret} aria-hidden="true" />}
            {" "}
          </p>

          <div
            ref={list}
            className={styles.list}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            {v.order.map((id, rank) => {
              const p = v.paras[id];
              const idea = ideas.find((i) => i.id === id)!;
              const isShaping = shaping?.id === id;
              const steering = p.busy || (isShaping && shaping?.what === "steer");
              const empty = p.shown.every((s) => !s.text);
              return (
                <article
                  key={id}
                  ref={(n) => {
                    if (n) els.current.set(id, n);
                    else els.current.delete(id);
                  }}
                  data-para={id}
                  data-rank={rank}
                  data-busy={p.busy ? "" : undefined}
                  data-shaping={isShaping ? shaping?.what : undefined}
                  className={styles.para}
                  style={pinch?.id === id ? { scale: `1 ${pinch.scale}` } : undefined}
                  tabIndex={0}
                  aria-label={`${idea.tag}, ${rank + 1} of ${v.order.length}, ${levelNames[p.level]}. Plus and minus change the detail, left and right the voice, Alt and the arrows the order.`}
                  onKeyDown={(e) => onKey(e, id)}
                >
                  <button
                    type="button"
                    className={styles.grip}
                    aria-label={`Move ${idea.tag}`}
                    tabIndex={-1}
                    onPointerDown={(e) => onGripDown(e, id)}
                  >
                    <span className={styles.rank}>{String(rank + 1).padStart(2, "0")}</span>
                    <span className={styles.dots} aria-hidden="true" />
                  </button>

                  <div className={styles.body} onPointerDown={(e) => onBodyDown(e, id)}>
                    {p.level === 0 && empty ? (
                      <span className={styles.chip}>{idea.tag}</span>
                    ) : empty && !p.busy ? (
                      <span className={styles.pending}>{idea.tag}</span>
                    ) : (
                      <p className={styles.text}>
                        {p.shown.map((s, i) => (
                          <span key={s.key} className={styles.sentence} data-tone={s.tone}>
                            {s.text}
                            {p.busy && p.active === i && <span className={styles.caret} aria-hidden="true" />}
                            {i < p.shown.length - 1 && s.text ? " " : ""}
                          </span>
                        ))}
                        {p.busy && p.active >= p.shown.length && <span className={styles.caret} aria-hidden="true" />}
                      </p>
                    )}
                  </div>

                  <div className={styles.foot}>
                    <div
                      className={styles.steer}
                      data-show={steering ? "" : undefined}
                      role="slider"
                      aria-label={`Voice of ${idea.tag}`}
                      aria-valuemin={-1}
                      aria-valuemax={1}
                      aria-valuenow={Math.round(p.steer * 10) / 10}
                      aria-valuetext={toneOf(p.steer) === "d" ? "Dreamy" : "Practical"}
                      onPointerDown={(e) => onSteerDown(e, id)}
                    >
                      <span className={styles.steerEnd} data-on={toneOf(p.steer) === "p" ? "" : undefined}>
                        Practical
                      </span>
                      <span className={styles.track}>
                        <span className={styles.knob} style={{ left: `${(p.steer + 1) * 50}%` }} />
                      </span>
                      <span className={styles.steerEnd} data-on={toneOf(p.steer) === "d" ? "" : undefined}>
                        Dreamy
                      </span>
                    </div>

                    <button
                      type="button"
                      className={styles.edge}
                      aria-label={`Stretch ${idea.tag}`}
                      tabIndex={-1}
                      onPointerDown={(e) => onEdgeDown(e, id)}
                    >
                      <span />
                    </button>

                    <div className={styles.detail} aria-hidden="true">
                      <span className={styles.detailName}>{levelNames[p.level]}</span>
                      {Array.from({ length: MAX_LEVEL + 1 }, (_, l) => (
                        <i key={l} data-on={l <= p.level ? "" : undefined} />
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      <ul className={styles.hints}>
        <li>
          <b>{touchy ? "Pinch out" : "Drag down"}</b> on a paragraph to say more, <b>{touchy ? "in" : "up"}</b> to say less
          {touchy ? "" : " (or pinch the trackpad)"}
        </li>
        <li>
          <b>Drag the number</b> to change what comes first
        </li>
        <li>
          <b>{touchy ? "Swipe" : "Drag"} sideways</b> while it writes to steer the voice
        </li>
      </ul>
    </div>
  );
}
