"use client";

import { useDialKit } from "dialkit";
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import BackLink from "@/components/shell/BackLink";
import { designs, inks, type StampDesign } from "./art";
import { afterPress, inkMask, type Grain } from "./ink";
import styles from "./stamps.module.css";

type Load = { ink: number; inkId: string };
type Print = {
  id: number;
  d: number;
  /* The preset, not the colour, so retuning a preset recolours the page. */
  inkId: string;
  /* Centre, as a share of the book's width on both axes, so a page
     keeps its prints where they were when the window is resized. */
  x: number;
  y: number;
  rot: number;
  ink: number;
  seed: number;
  mask: string;
};
type Ghost = { id: number; d: number; x: number; y: number; rot: number };

const DRY = 0.03;
let serial = 0;

/** A face is a fifth of the open book, within reason. */
const faceFor = (bookW: number) => Math.max(64, Math.min(170, bookW * 0.2));

/**
 * A stamp desk: the pad, the book, the stamps.
 *
 * Pick a stamp up and it is in your hand — it follows the pointer, a
 * little behind it, lifted off the desk with its shadow thrown wide. Press
 * and it comes down: the shadow pulls in under it, and whatever it was
 * over takes the contact. The pad gives it ink; the page takes it. Each
 * print uses up most of what is on the rubber, so the first one off a
 * fresh dip is solid, the second is broken and pale, and the third is a
 * ghost — and the rim of the stamp in your hand shows how much is left.
 *
 * Drag straight from the rack to the page and letting go is the press.
 * Esc, or the rack, puts it back. The wheel turns it in the hand.
 */
export default function StampDesk() {
  /*
    The print's own numbers, live — how the ink breaks up, how hard the
    hand presses, how much each press uses, and the five inks. Shown in
    development or behind ?dials; with it shut these are the defaults.
  */
  const dials = useDialKit(
    "Stamps",
    {
      press: {
        /* How much ink a press drives into the paper. */
        pressure: [1, 0.4, 1.8, 0.01],
        /* What is left on the rubber after a print, as a share. */
        falloff: [0.36, 0.05, 0.9, 0.01],
        /* How much one side of a print outweighs the other. */
        lean: [0.33, 0, 1, 0.01],
      },
      grain: {
        /* Size of the felt's blotches. */
        blotch: [30, 6, 80, 1],
        /* How much the paper's tooth breaks the print up. */
        grain: [0.5, 0, 1, 0.01],
        /* Low is crisp and dry, high is soft and wet. */
        softness: [0.13, 0.02, 0.5, 0.01],
        /* The faintest a print is drawn, under its holes. */
        floor: [0.62, 0, 1, 0.01],
      },
      inks: Object.fromEntries(inks.map((k) => [k.id, k.hex])),
      page: {
        clear: { type: "action" },
      },
    },
    {
      id: "stamps",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("clear")) setPrints([]);
      },
    },
  );

  const palette = useMemo(
    () =>
      inks.map((k) => ({
        ...k,
        hex: (dials.inks as Record<string, string>)[k.id] ?? k.hex,
      })),
    [dials.inks],
  );
  const hexOf = useCallback(
    (id: string) => palette.find((k) => k.id === id)?.hex ?? palette[0].hex,
    [palette],
  );

  const grain: Grain = useMemo(
    () => ({
      pressure: dials.press.pressure,
      tilt: dials.press.lean,
      blotch: dials.grain.blotch,
      grain: dials.grain.grain,
      softness: dials.grain.softness,
    }),
    [
      dials.press.pressure,
      dials.press.lean,
      dials.grain.blotch,
      dials.grain.grain,
      dials.grain.softness,
    ],
  );

  const [held, setHeld] = useState<number | null>(null);
  const [returning, setReturning] = useState(false);
  const [loads, setLoads] = useState<Load[]>(() =>
    designs.map(() => ({ ink: 0, inkId: inks[0].id })),
  );
  const [inkIdx, setInkIdx] = useState(0);
  const [prints, setPrints] = useState<Print[]>([]);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [bookW, setBookW] = useState(720);

  const deskRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const rackRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);

  /* Mirrors for the handlers, which outlive the render they were made in. */
  const heldRef = useRef(held);
  const loadsRef = useRef(loads);
  const inkRef = useRef(inkIdx);
  const returningRef = useRef(false);
  const grainRef = useRef(grain);
  const falloffRef = useRef(dials.press.falloff);
  heldRef.current = held;
  loadsRef.current = loads;
  inkRef.current = inkIdx;
  returningRef.current = returning;
  grainRef.current = grain;
  falloffRef.current = dials.press.falloff;

  /* Retuning the grain re-prints the page with it, so the dial is read
     off what is already there rather than off the next press. */
  const firstGrain = useRef(true);
  useEffect(() => {
    if (firstGrain.current) {
      firstGrain.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      setPrints((ps) =>
        ps.map((p) => ({ ...p, mask: inkMask(p.ink, p.seed, grain) })),
      );
    }, 120);
    return () => window.clearTimeout(t);
  }, [grain]);

  const press = useRef({ down: false, contact: false, released: false, at: 0 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  /* The stamp in the hand. Raw pointer, and a spring behind it for weight. */
  const px = useMotionValue(-400);
  const py = useMotionValue(-400);
  const sx = useSpring(px, { stiffness: 900, damping: 52, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 900, damping: 52, mass: 0.6 });
  /* Height off the desk: 1 in the hand, 0 on the paper. */
  const h = useMotionValue(1);
  const rot = useMotionValue(0);
  const rotS = useSpring(rot, { stiffness: 260, damping: 26 });
  const scale = useTransform(h, [0, 1], [0.955, 1.06]);
  const castX = useTransform(h, [0, 1], [3, 20]);
  const castY = useTransform(h, [0, 1], [4, 30]);
  const castO = useTransform(h, [0, 1], [0.12, 0.32]);
  const contactO = useTransform(h, [0, 0.6], [0.6, 0]);

  const face = faceFor(bookW);
  const handle = face * 1.14;

  useEffect(() => {
    const el = bookRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBookW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const within = (el: HTMLElement | null, x: number, y: number) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? r : null;
  };

  const setLoad = useCallback((i: number, l: Load) => {
    const next = loadsRef.current.slice();
    next[i] = l;
    loadsRef.current = next;
    setLoads(next);
  }, []);

  /* What happens at the moment of contact, wherever that is. */
  const contact = useCallback(
    (x: number, y: number) => {
      const d = heldRef.current;
      if (d === null) return;
      const load = loadsRef.current[d];

      const pad = within(padRef.current, x, y);
      if (pad) {
        setLoad(d, { ink: 1, inkId: inks[inkRef.current].id });
        setGhosts((g) =>
          [
            ...g,
            {
              id: ++serial,
              d,
              x: (x - pad.left) / pad.width,
              y: (y - pad.top) / pad.height,
              rot: rot.get(),
            },
          ].slice(-5),
        );
        return;
      }

      const book = within(bookRef.current, x, y);
      if (book && load.ink >= DRY) {
        const seed = Math.floor(Math.random() * 1e6);
        setPrints((p) => [
          ...p,
          {
            id: ++serial,
            d,
            inkId: load.inkId,
            x: (x - book.left) / book.width,
            y: (y - book.top) / book.width,
            rot: rot.get() + (Math.random() - 0.5) * 3,
            ink: load.ink,
            seed,
            mask: inkMask(load.ink, seed, grainRef.current),
          },
        ]);
        setLoad(d, { ...load, ink: afterPress(load.ink, falloffRef.current) });
      }
    },
    [rot, setLoad],
  );

  const lift = useCallback(() => {
    press.current.down = false;
    animate(h, 1, { type: "spring", stiffness: 420, damping: 24 });
  }, [h]);

  const release = useCallback(() => {
    const p = press.current;
    if (!p.down) return;
    p.released = true;
    if (p.contact) {
      const wait = Math.max(0, 110 - (performance.now() - p.at));
      window.setTimeout(lift, wait);
    }
  }, [lift]);

  const pressAt = useCallback(
    (x: number, y: number) => {
      if (heldRef.current === null || press.current.down) return;
      const far = Math.hypot(x - sx.get(), y - sy.get()) > 24;
      px.set(x);
      py.set(y);
      press.current = { down: true, contact: false, released: false, at: 0 };
      window.setTimeout(
        () => {
          sx.jump(x);
          sy.jump(y);
          animate(h, 0, { duration: 0.085, ease: [0.5, 0, 1, 1] }).then(() => {
            contact(x, y);
            const p = press.current;
            p.contact = true;
            p.at = performance.now();
            if (p.released) window.setTimeout(lift, 110);
          });
        },
        far ? 160 : 0,
      );
    },
    [contact, h, lift, px, py, sx, sy],
  );

  const slotCentre = (i: number) => {
    const r = slotRefs.current[i]?.getBoundingClientRect();
    return r ? [r.left + r.width / 2, r.top + r.height / 2] : [0, 0];
  };

  const pickUp = useCallback(
    (i: number, x?: number, y?: number) => {
      const [cx, cy] = slotCentre(i);
      px.jump(cx);
      py.jump(cy);
      sx.jump(cx);
      sy.jump(cy);
      rot.jump(0);
      rotS.jump(0);
      h.set(0.15);
      animate(h, 1, { type: "spring", stiffness: 380, damping: 22 });
      setHeld(i);
      if (x !== undefined && y !== undefined) {
        px.set(x);
        py.set(y);
      }
    },
    [h, px, py, rot, rotS, sx, sy],
  );

  const putBack = useCallback(() => {
    const i = heldRef.current;
    if (i === null || returningRef.current) return;
    const [cx, cy] = slotCentre(i);
    setReturning(true);
    px.set(cx);
    py.set(cy);
    rot.set(0);
    animate(h, 0.1, { duration: 0.28, ease: "easeOut" });
    window.setTimeout(() => {
      setHeld(null);
      setReturning(false);
    }, 300);
  }, [h, px, py, rot]);

  /* ------------------------------------------------------------ input */

  const onSlotDown = (i: number) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    if (returningRef.current) return;
    if (heldRef.current === i) {
      putBack();
      return;
    }
    pickUp(i, e.clientX, e.clientY);
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  /* Keyboard: Enter on a stamp in the rack picks it up over the book. */
  const onSlotClick = (i: number) => (e: React.MouseEvent) => {
    if (e.detail !== 0) return;
    if (heldRef.current === i) return putBack();
    const r = bookRef.current?.getBoundingClientRect();
    pickUp(i);
    if (r) {
      px.set(r.left + r.width / 2);
      py.set(r.top + r.height / 2);
    }
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || heldRef.current === null || returningRef.current) return;
    if (within(rackRef.current, e.clientX, e.clientY)) {
      putBack();
      return;
    }
    e.preventDefault();
    pressAt(e.clientX, e.clientY);
  };

  const onMove = (e: React.PointerEvent) => {
    if (heldRef.current === null || returningRef.current) return;
    const g = drag.current;
    if (g && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) g.moved = true;
    if (press.current.down) return;
    px.set(e.clientX);
    py.set(e.clientY);
  };

  const onUp = (e: React.PointerEvent) => {
    const g = drag.current;
    drag.current = null;
    if (g?.moved && heldRef.current !== null) {
      const x = e.clientX;
      const y = e.clientY;
      if (within(bookRef.current, x, y) || within(padRef.current, x, y)) {
        pressAt(x, y);
        release();
      }
      return;
    }
    release();
  };

  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;
    const wheel = (e: WheelEvent) => {
      if (heldRef.current === null) return;
      e.preventDefault();
      rot.set(rot.get() + Math.sign(e.deltaY || e.deltaX) * 6);
    };
    const key = (e: KeyboardEvent) => {
      if (heldRef.current === null) return;
      const step = e.shiftKey ? 48 : 16;
      const move: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      if (e.key === "Escape") return putBack();
      if (move[e.key]) {
        e.preventDefault();
        px.set(px.get() + move[e.key][0]);
        py.set(py.get() + move[e.key][1]);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (e.repeat) return;
        pressAt(px.get(), py.get());
        window.setTimeout(release, 60);
      } else if (e.key === "r" || e.key === "R") {
        rot.set(rot.get() + (e.shiftKey ? -15 : 15));
      }
    };
    desk.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      desk.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, [pressAt, putBack, px, py, release, rot]);

  const ink = palette[inkIdx];

  return (
    <div
      ref={deskRef}
      className={styles.desk}
      data-holding={held !== null || undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <header className={styles.head}>
        <BackLink href="/25/3" />
        <h1 className={styles.title}>Karima&rsquo;s stamps from Japan</h1>
      </header>

      <div className={styles.table}>
        {/* ------------------------------------------------ the ink */}
        <section className={styles.inkArea} aria-label="Ink">
          <div className={styles.padCase}>
            <div
              ref={padRef}
              className={styles.felt}
              style={{ "--felt": ink.hex } as React.CSSProperties}
            >
              {ghosts.map((g) => (
                <div
                  key={g.id}
                  className={styles.ghost}
                  style={{
                    left: `${g.x * 100}%`,
                    top: `${g.y * 100}%`,
                    width: face,
                    height: face,
                    transform: `translate(-50%, -50%) rotate(${g.rot}deg)`,
                  }}
                >
                  <svg
                    viewBox="0 0 200 200"
                    dangerouslySetInnerHTML={{
                      __html: designs[g.d].art(`g${g.id}`),
                    }}
                  />
                </div>
              ))}
            </div>
            <div className={styles.padLabel}>
              <span>Stamp pad</span>
              <span>{ink.name}</span>
            </div>
          </div>

          <div className={styles.swatches} role="radiogroup" aria-label="Ink colour">
            {palette.map((k, i) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={i === inkIdx}
                aria-label={k.name}
                className={styles.swatch}
                data-on={i === inkIdx || undefined}
                style={{ "--felt": k.hex } as React.CSSProperties}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setInkIdx(i)}
              >
                <span className={styles.swatchFelt} />
              </button>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------ the book */}
        <section className={styles.notebook} aria-label="Stamp book">
          <div className={styles.cover} />
          <div className={styles.stack} data-side="left" />
          <div className={styles.stack} data-side="right" />
          <div ref={bookRef} className={styles.book}>
            {designs.map((d, i) => (
              <div
                key={d.id}
                className={styles.guide}
                style={{
                  left: (0.125 + i * 0.25) * bookW,
                  top: 0.31 * bookW,
                  width: face,
                  height: face,
                }}
              />
            ))}

            <div className={styles.prints}>
              {prints.map((p) => (
                <PrintMark
                  key={p.id}
                  p={p}
                  w={bookW}
                  face={face}
                  color={hexOf(p.inkId)}
                  floor={dials.grain.floor}
                />
              ))}
            </div>
            <div className={styles.gutter} />
          </div>
        </section>

        {/* ------------------------------------------------ the stamps */}
        <section ref={rackRef} className={styles.rack} aria-label="Stamps">
          {designs.map((d, i) => {
            const l = loads[i];
            const dots = l.ink > 0.6 ? 3 : l.ink > 0.2 ? 2 : l.ink >= DRY ? 1 : 0;
            return (
              <div key={d.id} className={styles.slotWrap}>
                <button
                  ref={(el) => {
                    slotRefs.current[i] = el;
                  }}
                  type="button"
                  className={styles.slot}
                  aria-label={`${d.name} stamp${held === i ? ", in hand" : ""}`}
                  aria-pressed={held === i}
                  onPointerDown={onSlotDown(i)}
                  onClick={onSlotClick(i)}
                >
                  <span className={styles.well} />
                  {held !== i && <StampTop d={d} load={l} hex={hexOf(l.inkId)} />}
                </button>
                <div className={styles.slotLabel}>
                  <span>{d.name}</span>
                  <span className={styles.meter} aria-hidden="true">
                    {[0, 1, 2].map((k) => (
                      <i
                        key={k}
                        style={{ background: k < dots ? hexOf(l.inkId) : undefined }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      </div>

      {/* ------------------------------------------------ in the hand */}
      {held !== null && (
        <motion.div
          className={styles.hand}
          style={{
            x: sx,
            y: sy,
            width: handle,
            height: handle,
            marginLeft: -handle / 2,
            marginTop: -handle / 2,
          }}
          aria-hidden="true"
        >
          <motion.div
            className={styles.cast}
            style={{ x: castX, y: castY, opacity: castO }}
          />
          <motion.div className={styles.contactShadow} style={{ opacity: contactO }} />
          <motion.div className={styles.held} style={{ scale, rotate: rotS }}>
            <StampTop
              d={designs[held]}
              load={loads[held]}
              hex={hexOf(loads[held].inkId)}
            />
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

const PrintMark = memo(function PrintMark({
  p,
  w,
  face,
  color,
  floor,
}: {
  p: Print;
  w: number;
  face: number;
  color: string;
  floor: number;
}) {
  const m = `m${p.id}`;
  return (
    <div
      className={styles.print}
      style={{
        left: p.x * w,
        top: p.y * w,
        width: face,
        height: face,
        color,
        opacity: floor + (1 - floor) * Math.min(1, p.ink),
        transform: `translate(-50%, -50%) rotate(${p.rot}deg)`,
      }}
    >
      <svg viewBox="0 0 200 200">
        <defs>
          <mask id={m} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <image href={p.mask} x="0" y="0" width="200" height="200" preserveAspectRatio="none" />
          </mask>
        </defs>
        <g
          mask={`url(#${m})`}
          dangerouslySetInnerHTML={{ __html: designs[p.d].art(`p${p.id}`) }}
        />
      </svg>
    </div>
  );
});

/** The stamp seen from above: the handle, its rim, the label on the knob. */
function StampTop({ d, load, hex }: { d: StampDesign; load: Load; hex: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  const inked = load.ink >= DRY;
  return (
    <svg viewBox="0 0 100 100" className={styles.top}>
      <defs>
        <radialGradient id={`b${u}`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#3b3a38" />
          <stop offset="0.55" stopColor="#1b1a19" />
          <stop offset="1" stopColor="#0c0c0b" />
        </radialGradient>
        <radialGradient id={`k${u}`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#ebe7df" />
          <stop offset="1" stopColor="#cfcac0" />
        </radialGradient>
        <path id={`t${u}`} d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" />
      </defs>
      <circle
        cx="50"
        cy="50"
        r="49.6"
        fill={inked ? hex : "#2a2928"}
        opacity={inked ? 0.45 + 0.55 * load.ink : 1}
      />
      <circle cx="50" cy="50" r="47.6" fill={`url(#b${u})`} />
      <text className={styles.topText} fill="#a8a39a" fontSize="4.1" letterSpacing="1.2">
        <textPath href={`#t${u}`}>
          {`${d.name.toUpperCase()} STATION · EKI STAMP · JAPAN · 2026 · ${d.id.slice(0, 3).toUpperCase()}-01 ·`}
        </textPath>
      </text>
      <circle cx="50" cy="50" r="31" fill="#080808" />
      <circle cx="50" cy="50" r="27" fill={`url(#k${u})`} />
      <g
        transform="translate(29 29) scale(0.21)"
        color="#c8462e"
        opacity="0.92"
        dangerouslySetInnerHTML={{ __html: d.art(`s${u}`) }}
      />
    </svg>
  );
}
