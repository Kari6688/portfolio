"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import BackLink from "@/components/shell/BackLink";
import Closer from "./Closer";
import { INTRO, place, wallHeight } from "./layout";
import {
  fetchRooms,
  imageSet,
  imageUrl,
  type Hung,
  type Kind,
} from "./museum";
import Visitor, { VISITOR_CM, type Pose } from "./Visitor";
import styles from "./artwalk.module.css";

const KINDS: { kind: Kind; label: string }[] = [
  { kind: "Painting", label: "Paintings" },
  { kind: "Sculpture", label: "Sculptures" },
];
/** How much of the wall is left in view with your nose to it, in cm. */
const NEAR = 120;
/** One step, in cm: how far the wall moves between the walk's drawings. */
const STEP = 34;

/**
 * A gallery with every picture hung at its real size.
 *
 * On a screen every painting is the same size, which is the first thing
 * a museum would tell you is wrong. Here they share one scale, with a
 * person walking along in front of them, and the rooms run in order of
 * time.
 */
export default function ArtWalk({ embedded = false }: { embedded?: boolean }) {
  const [kind, setKind] = useState<Kind>("Painting");
  const [hung, setHung] = useState<Partial<Record<Kind, Hung[]>>>({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [near, setNear] = useState(0);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [open, setOpen] = useState<{ id: number; from: DOMRect | null } | null>(
    null,
  );
  const [at, setAt] = useState(0);
  const [pose, setPose] = useState<{ pose: Pose; flip: boolean }>({
    pose: "back",
    flip: false,
  });

  const stage = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const rooms = hung[kind];

  useEffect(() => {
    if (rooms) return;
    const stop = new AbortController();
    fetchRooms(kind, stop.signal).then(
      (got) => setHung((h) => ({ ...h, [kind]: got })),
      () => {
        if (!stop.signal.aborted) setFailed(true);
      },
    );
    return () => stop.abort();
  }, [kind, rooms, attempt]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const see = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    see();
    const ro = new ResizeObserver(see);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* The strip of floor holds the controls, and in the advent panel the
     before and after pill as well. */
  const phone = size.w < 720;
  const ground = (phone ? 132 : 96) + (embedded ? 64 : 0);
  const floor = Math.max(0, size.h - ground);
  /* The top bar is over the wall, not part of it. */
  const span = Math.max(0, floor - 64);
  /* The closer you stand, the more they step aside. */
  const who = (phone ? 0.2 : 0.26) * (1 - near);

  const full = useMemo(() => (rooms ? wallHeight(rooms) : 260), [rooms]);
  /* Evenly by ratio, so each notch looks like the same step forward. */
  const scale = span / (full * Math.pow(NEAR / full, near));

  const laid = useMemo(
    () =>
      rooms && size.w
        ? place(
            rooms,
            kind,
            scale,
            floor,
            phone ? 20 : 40,
            size.w * 0.3,
          )
        : null,
    [rooms, kind, scale, floor, phone, size.w],
  );
  const flat = useMemo(() => laid?.rooms.flatMap((r) => r.works) ?? [], [laid]);

  /*
    Stepping closer keeps you in front of the same picture. Everything on
    the wall moves when the scale does, so the place is remembered as
    "this far across that column" and found again in the new layout.
  */
  const spot = useRef<{ id: number; part: number } | null>(null);
  const mark = useCallback(() => {
    const el = wall.current;
    if (!el || !flat.length) return;
    const x = el.scrollLeft + el.clientWidth / 2;
    let best = flat[0];
    for (const p of flat)
      if (Math.abs(p.x + p.col / 2 - x) < Math.abs(best.x + best.col / 2 - x))
        best = p;
    spot.current = { id: best.work.id, part: (x - best.x) / best.col };
  }, [flat]);
  useLayoutEffect(() => {
    const el = wall.current;
    const s = spot.current;
    spot.current = null;
    const p = s && flat.find((f) => f.work.id === s.id);
    if (!el || !s || !p) return;
    el.scrollLeft = p.x + s.part * p.col - el.clientWidth / 2;
  }, [flat]);

  /* The walk: a drawing per step of wall, and round to face the pictures
     once the wall stops. */
  const last = useRef(0);
  const rest = useRef(0);
  const onScroll = () => {
    const el = wall.current;
    if (!el || !laid) return;
    const x = el.scrollLeft;
    const flip = x < last.current;
    const odd = Math.floor(x / Math.max(1, STEP * scale)) % 2 === 1;
    if (x !== last.current) {
      const next: Pose = odd ? "stride" : "pass";
      setPose((p) =>
        p.pose === next && p.flip === flip ? p : { pose: next, flip },
      );
    }
    last.current = x;
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(
      () => setPose({ pose: "back", flip: false }),
      180,
    );
    const mid = x + el.clientWidth / 2;
    let i = 0;
    laid.rooms.forEach((r, n) => {
      if (r.x <= mid) i = n;
    });
    setAt(i);
  };
  useEffect(() => () => window.clearTimeout(rest.current), []);

  const calm = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const goTo = (x: number) =>
    wall.current?.scrollTo({ left: x, behavior: calm() ? "auto" : "smooth" });

  /* A mouse wheel only goes up and down; the gallery only goes along. */
  useEffect(() => {
    const el = wall.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 20 : 1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  /* Fingers scroll by themselves. A mouse has to be taught to drag, and
     to keep going a little when it lets go. */
  const drag = useRef({ on: false, x: 0, from: 0, moved: false, v: 0, t: 0 });
  const glide = useRef(0);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);
  const onDown = (e: React.PointerEvent) => {
    cancelAnimationFrame(glide.current);
    drag.current.moved = false;
    if (e.pointerType !== "mouse" || e.button !== 0 || !wall.current) return;
    drag.current = {
      on: true,
      x: e.clientX,
      from: wall.current.scrollLeft,
      moved: false,
      v: 0,
      t: e.timeStamp,
    };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = wall.current;
    if (!d.on || !el) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 5) return;
      d.moved = true;
      el.setPointerCapture(e.pointerId);
    }
    const to = d.from - (e.clientX - d.x);
    const dt = Math.max(1, e.timeStamp - d.t);
    d.v = d.v * 0.6 + ((to - el.scrollLeft) / dt) * 0.4;
    d.t = e.timeStamp;
    el.scrollLeft = to;
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.on) return;
    d.on = false;
    /* Held still before letting go: put down, not thrown. */
    if (!d.moved || calm() || e.timeStamp - d.t > 80) return;
    let v = d.v;
    let then = performance.now();
    const run = (now: number) => {
      const dt = Math.min(40, now - then);
      then = now;
      if (wall.current) wall.current.scrollLeft += v * dt;
      v *= Math.pow(0.996, dt);
      if (Math.abs(v) > 0.03) glide.current = requestAnimationFrame(run);
    };
    glide.current = requestAnimationFrame(run);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!by || !wall.current) return;
    e.preventDefault();
    wall.current.scrollBy({
      left: by * size.w * 0.4,
      behavior: calm() ? "auto" : "smooth",
    });
  };

  /* Up close, and stepping along from there. The wall follows, so the
     picture that goes back is where you are standing. */
  const index = open ? flat.findIndex((p) => p.work.id === open.id) : -1;
  const lit = index >= 0 ? flat[index] : null;
  const close = useCallback(() => {
    const id = open?.id;
    setOpen(null);
    requestAnimationFrame(() =>
      wall.current
        ?.querySelector<HTMLElement>(`[data-work="${id}"]`)
        ?.focus({ preventScroll: true }),
    );
  }, [open]);
  const step = useCallback(
    (by: 1 | -1) => {
      const p = flat[index + by];
      if (!p || !wall.current) return;
      setOpen({ id: p.work.id, from: null });
      wall.current.scrollLeft = p.x + p.col / 2 - wall.current.clientWidth / 2;
    },
    [flat, index],
  );

  const swap = (k: Kind) => {
    if (k === kind) return;
    cancelAnimationFrame(glide.current);
    setFailed(false);
    setKind(k);
    setAt(0);
    if (wall.current) wall.current.scrollLeft = 0;
  };

  return (
    <div
      ref={stage}
      className={styles.stage}
      data-embedded={embedded ? "" : undefined}
      style={{ ["--ground" as string]: `${ground}px` }}
    >
      <div className={styles.under} inert={!!lit}>
        <div
          ref={wall}
          className={styles.wall}
          tabIndex={0}
          role="region"
          aria-label="Gallery wall"
          aria-busy={!rooms && !failed}
          onScroll={onScroll}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKey}
          onClickCapture={(e) => {
            if (drag.current.moved) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          <div className={styles.run} style={{ width: laid?.width }}>
            {laid?.rooms.map(({ room, x, works }) => (
              <section key={room.id} aria-label={`${room.from} to ${room.to}`}>
                <div
                  className={styles.intro}
                  style={{ left: x, width: INTRO, top: 64, height: span }}
                >
                  <p className={styles.years}>
                    {room.from}–{room.to}
                  </p>
                  <h2 className={styles.introTitle}>{room.says[kind].title}</h2>
                  <p className={styles.introText}>{room.says[kind].text}</p>
                </div>
                {works.map((p) => (
                  <div key={p.work.id}>
                    {p.stand ? (
                      <span
                        className={styles.stand}
                        style={{
                          left: p.left - 6,
                          width: p.w + 12,
                          top: floor - p.stand,
                          height: p.stand,
                        }}
                      />
                    ) : null}
                    <button
                      type="button"
                      className={styles.work}
                      data-work={p.work.id}
                      data-kind={kind}
                      aria-label={`${p.work.title}, ${p.work.artist}, ${p.work.date}`}
                      style={{ left: p.left, top: p.top, width: p.w, height: p.h }}
                      onClick={(e) =>
                        setOpen({
                          id: p.work.id,
                          from: e.currentTarget.getBoundingClientRect(),
                        })
                      }
                    >
                      <img
                        src={imageUrl(p.work.image, 400)}
                        srcSet={imageSet(p.work.image)}
                        sizes={`${Math.ceil(p.w)}px`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        style={
                          p.work.blur
                            ? { backgroundImage: `url("${p.work.blur}")` }
                            : undefined
                        }
                      />
                    </button>
                    <p
                      className={styles.label}
                      aria-hidden="true"
                      style={{
                        left: p.x,
                        width: p.col,
                        top: p.stand ? floor + 8 : p.top + p.h + 10,
                      }}
                    >
                      <span>{p.work.title}</span>
                      <span>
                        {p.work.artist}, {p.work.date}
                      </span>
                    </p>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </div>

        {rooms ? (
          <div
            className={styles.visitor}
            style={{
              left: `${who * 100}%`,
              top: floor - VISITOR_CM * scale + 6,
              height: VISITOR_CM * scale,
            }}
          >
            <Visitor pose={pose.pose} flip={pose.flip} />
          </div>
        ) : (
          <div className={styles.wait} role="status">
            {failed ? (
              <>
                <p>The museum isn’t answering.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false);
                    setAttempt((n) => n + 1);
                  }}
                >
                  Try again
                </button>
              </>
            ) : (
              <p>Hanging the pictures</p>
            )}
          </div>
        )}

        <div className={styles.top}>
          {embedded ? null : <BackLink href="/31" />}
          <div className={styles.kinds} role="group" aria-label="What to show">
            {KINDS.map((k) => (
              <button
                key={k.kind}
                type="button"
                aria-pressed={kind === k.kind}
                onClick={() => swap(k.kind)}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.controls}>
          <nav className={styles.time} aria-label="Rooms">
            {laid?.rooms.map(({ room, x }, i) => (
              <button
                key={room.id}
                type="button"
                aria-current={i === at ? "true" : undefined}
                aria-label={`${room.says[kind].title}, ${room.from} to ${room.to}`}
                onClick={() => goTo(Math.max(0, x - (phone ? 20 : 40)))}
              >
                {room.from}
              </button>
            ))}
          </nav>
          <label className={styles.distance}>
            <span>Far</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={near}
              disabled={!rooms}
              aria-label="How close you stand"
              onChange={(e) => {
                mark();
                setNear(Number(e.target.value));
              }}
              /* Its arrows are its own, not the wall's or the calendar's. */
              onKeyDown={(e) => e.stopPropagation()}
            />
            <span>Close</span>
          </label>
        </div>
      </div>

      {lit && open ? (
        <Closer
          work={lit.work}
          from={open.from}
          onClose={close}
          onStep={step}
          first={index === 0}
          last={index === flat.length - 1}
        />
      ) : null}
    </div>
  );
}
