"use client";

import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import type { Standing } from "./shelf-order";
import styles from "./library.module.css";

export type StackTune = {
  /** Gravity, as a multiple of Matter's default. */
  gravity: number;
  /** How much books grip each other: 0 slides, 1 sticks. */
  friction: number;
  /** How much a book bounces off another. */
  bounce: number;
  /** A tap pulls the book this far out of the stack, in px. */
  pullDistance: number;
  /** The tap's pull, in ms. */
  pullDuration: number;
  /** The tap's pull, as a cubic bezier. */
  pullEase: [number, number, number, number];
};

type Props = {
  shelf: Standing[];
  /** The book whose details are showing. */
  selected: number;
  onSelect: (index: number) => void;
  tune: StackTune;
  /** Bumped to stack the books up again. */
  restack: number;
  /** Put every book back on the pile. */
  onTidy: () => void;
};

/* A press that travels less than this, and lets go sooner than the next,
   is a tap: it pulls the book out rather than dragging it. */
const TAP_SLOP = 6;
const TAP_MS = 280;

/**
 * The books on a phone: a stack on a table, and every one of them a body.
 *
 * Each book is a box as long as the book is tall and as thick as its spine
 * photo says, and Matter does the rest — they rest on each other, grip by
 * friction, and anything taken out from under the others leaves them with
 * nothing to stand on. Press one and drag it, and it comes with your
 * finger, dragging whatever was lying on it for as long as friction holds.
 * Tap one and it is pulled out sideways on an eased curve, which is
 * enough to bring the ones above it down if it was deep in the stack.
 *
 * The page draws the books, not Matter: one element per book, moved by a
 * transform every frame, so they stay real images with real shadows.
 */
export default function PhysicsStack({
  shelf,
  selected,
  onSelect,
  tune,
  restack,
  onTidy,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const bookEls = useRef<(HTMLDivElement | null)[]>([]);
  const world = useRef<{
    engine: Matter.Engine;
    bodies: Matter.Body[];
    sizes: { w: number; h: number }[];
  } | null>(null);
  const tuneRef = useRef(tune);
  tuneRef.current = tune;
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const [height, setHeight] = useState(0);

  /* Build the world: the floor, two walls, and the books stacked up from
     the floor in the order the shelf deals them, the first on top. */
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let raf = 0;
    let visible = true;

    const build = () => {
      const W = box.clientWidth;
      const longest = Math.min(W * 0.78, 304);
      const sizes = shelf.map((st) => {
        const w = longest * (0.82 + (st.scale - 0.76) * 0.75);
        const ratio = st.book.spine ? st.book.spine.w / st.book.spine.h : 0.09;
        return { w, h: Math.max(10, w * ratio) };
      });
      const stackH = sizes.reduce((n, s) => n + s.h, 0);
      /* Room above the stack for a book to be lifted and thrown. */
      const H = Math.round(stackH + 140);
      setHeight(H);

      const t = tuneRef.current;
      const engine = Matter.Engine.create({
        enableSleeping: true,
        positionIterations: 10,
        velocityIterations: 8,
      });
      engine.gravity.y = t.gravity;

      const wall = { isStatic: true, friction: 0.6 };
      Matter.Composite.add(engine.world, [
        Matter.Bodies.rectangle(W / 2, H + 30, W * 3, 60, wall),
        /* The walls stand a quarter of the width past each edge, so a
           book can be pulled half off the screen — the page clips it —
           but never lost off it. */
        Matter.Bodies.rectangle(-W * 0.25 - 30, H / 2, 60, H * 4, wall),
        Matter.Bodies.rectangle(W * 1.25 + 30, H / 2, 60, H * 4, wall),
      ]);

      let y = H;
      const bodies: Matter.Body[] = [];
      for (let k = shelf.length - 1; k >= 0; k -= 1) {
        const { w, h } = sizes[k];
        y -= h;
        /* Squared up by hand rather than by a ruler. */
        const jit = (((k * 7) % 5) - 2) * 4;
        const body = Matter.Bodies.rectangle(W / 2 + jit, y + h / 2, w, h, {
          friction: t.friction,
          frictionStatic: t.friction * 1.4,
          restitution: t.bounce,
          density: 0.0018,
          slop: 0.02,
          chamfer: { radius: 1.5 },
        });
        bodies[k] = body;
      }
      Matter.Composite.add(engine.world, bodies);
      /* A stack at rest stays at rest until something touches it. */
      bodies.forEach((b) => Matter.Sleeping.set(b, true));
      world.current = { engine, bodies, sizes };
    };

    const draw = () => {
      const w = world.current;
      if (!w) return;
      w.bodies.forEach((b, k) => {
        const el = bookEls.current[k];
        if (!el) return;
        const { w: bw, h: bh } = w.sizes[k];
        if (el.dataset.w !== String(bw)) {
          el.dataset.w = String(bw);
          el.style.width = `${bw}px`;
          el.style.height = `${bh}px`;
          el.style.setProperty("--w", `${bw}px`);
          el.style.setProperty("--h", `${bh}px`);
        }
        el.style.transform = `translate3d(${b.position.x - bw / 2}px, ${b.position.y - bh / 2}px, 0) rotate(${b.angle}rad)`;
      });
    };

    const loop = () => {
      const w = world.current;
      if (w && visible) {
        Matter.Engine.update(w.engine, 1000 / 60);
        draw();
      }
      raf = requestAnimationFrame(loop);
    };

    build();
    draw();
    raf = requestAnimationFrame(loop);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(box);

    let lastW = box.clientWidth;
    const ro = new ResizeObserver(() => {
      if (Math.abs(box.clientWidth - lastW) < 1) return;
      lastW = box.clientWidth;
      if (world.current) Matter.Engine.clear(world.current.engine);
      build();
      draw();
    });
    ro.observe(box);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      if (world.current) Matter.Engine.clear(world.current.engine);
      world.current = null;
    };
  }, [shelf, restack]);

  /* The dials, live, without rebuilding the stack. */
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    w.engine.gravity.y = tune.gravity;
    w.bodies.forEach((b) => {
      b.friction = tune.friction;
      b.frictionStatic = tune.friction * 1.4;
      b.restitution = tune.bounce;
    });
  }, [tune.gravity, tune.friction, tune.bounce]);

  /* Finger to body: a stiff spring from where the finger is to the point
     on the book it pressed, so the book hangs off the finger by that
     point and swings like something held by one corner. */
  const press = useRef<{
    id: number;
    k: number;
    x: number;
    y: number;
    t: number;
    moved: boolean;
    grip: Matter.Constraint;
  } | null>(null);

  const local = (e: React.PointerEvent) => {
    const r = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (k: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    const w = world.current;
    if (!w || press.current || e.button !== 0) return;
    const body = w.bodies[k];
    const p = local(e);
    Matter.Sleeping.set(body, false);
    const grip = Matter.Constraint.create({
      pointA: { x: p.x, y: p.y },
      bodyB: body,
      pointB: { x: p.x - body.position.x, y: p.y - body.position.y },
      stiffness: 0.18,
      damping: 0.12,
      length: 0,
    });
    Matter.Composite.add(w.engine.world, grip);
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = {
      id: e.pointerId,
      k,
      x: p.x,
      y: p.y,
      t: performance.now(),
      moved: false,
      grip,
    };
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = press.current;
    if (!d || d.id !== e.pointerId) return;
    const p = local(e);
    if (Math.hypot(p.x - d.x, p.y - d.y) > TAP_SLOP) d.moved = true;
    d.grip.pointA = p;
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = press.current;
    const w = world.current;
    if (!d || d.id !== e.pointerId || !w) return;
    press.current = null;
    Matter.Composite.remove(w.engine.world, d.grip);
    const tap = !d.moved && performance.now() - d.t < TAP_MS;
    selectRef.current(shelf[d.k].index);
    if (tap) pull(d.k);
  };

  /* A tap: the book is drawn out sideways, towards the side with more
     room, along the eased curve on the dial. It is pulled by a spring on
     its middle rather than placed, so whatever is lying on it is dragged
     by friction and falls when it runs out of book to lie on. */
  const pull = (k: number) => {
    const w = world.current;
    const box = boxRef.current;
    if (!w || !box) return;
    const t = tuneRef.current;
    const body = w.bodies[k];
    Matter.Sleeping.set(body, false);
    const from = { x: body.position.x, y: body.position.y };
    const W = box.clientWidth;
    const dir = from.x < W / 2 ? 1 : -1;
    /* No further than the wall on that side lets it go. */
    const half = w.sizes[k].w / 2;
    const room = dir > 0 ? W * 1.25 - (from.x + half) : from.x - half + W * 0.25;
    const reach = Math.max(0, Math.min(t.pullDistance, room - 4));
    const grip = Matter.Constraint.create({
      pointA: { ...from },
      bodyB: body,
      pointB: { x: 0, y: 0 },
      stiffness: 0.3,
      damping: 0.2,
      length: 0,
    });
    Matter.Composite.add(w.engine.world, grip);
    const ease = bezier(...t.pullEase);
    const start = performance.now();
    const step = () => {
      const u = Math.min(1, (performance.now() - start) / t.pullDuration);
      grip.pointA = { x: from.x + dir * reach * ease(u), y: from.y };
      if (u < 1) requestAnimationFrame(step);
      else Matter.Composite.remove(w.engine.world, grip);
    };
    requestAnimationFrame(step);
  };

  return (
    <div className={styles.phys} ref={boxRef} style={{ height: height || undefined }}>
      <button type="button" className={`${styles.tidy} bit`} onClick={onTidy}>
        Tidy up
      </button>
      {shelf.map((st, k) => (
        <div
          key={st.book.slug}
          ref={(el) => {
            bookEls.current[k] = el;
          }}
          className={styles.physBook}
          data-selected={st.index === selected ? "" : undefined}
          role="button"
          tabIndex={0}
          aria-pressed={st.index === selected}
          aria-label={`${st.book.title} by ${st.book.author}`}
          onPointerDown={onDown(k)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(st.index);
              pull(k);
            }
          }}
          style={{ ["--book-ground" as string]: st.book.ground }}
        >
          <span className={styles.physSpine}>
            {st.book.spine ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                className={styles.physArt}
                src={st.book.spine.src}
                alt=""
                draggable={false}
              />
            ) : (
              <span className={styles.physTitle}>{st.book.title}</span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

/* A CSS cubic-bezier as a function of time, for the pull. Newton's
   method on x, then y at that t — the same curve the dial draws. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const e = sx(t) - x;
      const d = dx(t);
      if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
