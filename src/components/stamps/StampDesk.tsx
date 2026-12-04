"use client";

import { useDialKit } from "dialkit";
import {
  animate,
  motion,
  motionValue,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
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
import { createPortal } from "react-dom";
import BackLink from "@/components/shell/BackLink";
import { designs, inks, outline, type StampDesign } from "./art";
import { afterPress, inkMask, type Grain } from "./ink";
import { play, playIfAllowed, wake } from "./sound";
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

/* Where a thing lies on the table: its centre as a share of the table's
   width and height, and how far it is turned. */
type Spot = { x: number; y: number; r: number };
type Key = "book" | "pad" | `s${number}`;
type Mv = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  r: MotionValue<number>;
  s: MotionValue<number>;
};

const DRY = 0.06;
let serial = 0;

const STAMP_KEYS = designs.map((_, i) => `s${i}` as Key);
const ALL_KEYS: Key[] = ["book", "pad", ...STAMP_KEYS];

/* The book's boards stand proud of its pages by this much, in px. */
const COVER = { x: 22, top: 18, bottom: 24 };

/** A face is a fifth of the open book, within reason. */
const faceFor = (bookW: number) => Math.max(56, Math.min(170, bookW * 0.2));

const NARROW = 760;

/**
 * Where things fall when they are put down without care. The turns are
 * multiplied by the mess dial, so 0 is a tidy desk and 2 is a student's.
 */
function scatter(w: number, mess: number, jitter = false): Record<Key, Spot> {
  const narrow = w < NARROW;
  /* The book in the middle; the pad and the stamps around it, clear of
     its pages, two on each side. */
  const base: Record<string, Spot> = narrow
    ? {
        book: { x: 0.5, y: 0.36, r: -1.5 },
        pad: { x: 0.26, y: 0.72, r: 5 },
        s0: { x: 0.63, y: 0.66, r: 12 },
        s1: { x: 0.86, y: 0.65, r: -9 },
        s2: { x: 0.65, y: 0.84, r: 18 },
        s3: { x: 0.87, y: 0.83, r: -14 },
      }
    : {
        book: { x: 0.5, y: 0.53, r: -2 },
        pad: { x: 0.115, y: 0.34, r: 7 },
        s0: { x: 0.865, y: 0.23, r: 14 },
        s1: { x: 0.885, y: 0.56, r: -9 },
        s2: { x: 0.85, y: 0.86, r: 22 },
        s3: { x: 0.12, y: 0.8, r: -17 },
      };
  /* A little different every time the page opens, as a desk is. Never
     the book: it is the one thing that is put down square-ish on purpose. */
  const wobble = (k: string, n: number) =>
    jitter && k !== "book" ? (Math.random() - 0.5) * 2 * n : 0;
  return Object.fromEntries(
    Object.entries(base).map(([k, s]) => [
      k,
      {
        x: s.x + wobble(k, 0.018),
        y: s.y + wobble(k, 0.025),
        r: (s.r + wobble(k, 8)) * mess,
      },
    ]),
  ) as Record<Key, Spot>;
}

/**
 * A stamp desk, as it is left: a book open in the middle, the pad off to
 * one side, the stamps wherever they were last put down.
 *
 * Everything on it can be moved. Drag the book or the pad to shift it;
 * click the book to lean in and read it, click it again (or the table) to
 * sit back. A stamp picked up is in your hand — it follows the pointer, a
 * little behind it, lifted off the desk with its shadow thrown wide.
 * Press on the pad and it takes ink; press on the page and it prints;
 * press anywhere else and it is put down there, turned however it was in
 * the hand. Each print uses up most of what is on the rubber, so the
 * first one off a fresh dip is solid, the second broken and pale, the
 * third a ghost — and the rim of the stamp shows how much is left.
 *
 * Drag a stamp straight onto the page and letting go is the press. Esc
 * puts it back where it was. The wheel, or R, turns it in the hand.
 */
/**
 * `embedded` puts the desk inside something else (the day 3 panel on the
 * challenge wall): it fills its box instead of the window and leaves the
 * page's title and back link to the page.
 */
export default function StampDesk({ embedded = false }: { embedded?: boolean } = {}) {
  /*
    The numbers, live: the print, the pigment, the hand and the table.
    Shown in development or behind ?dials; shut, these are the defaults.
  */
  const dials = useDialKit(
    "Stamps",
    {
      press: {
        /* How much ink a press drives into the paper. */
        pressure: [1.34, 0.4, 1.8, 0.01],
        /* What is left on the rubber after a print, as a share. */
        carry: [0.55, 0.05, 0.9, 0.01],
        /* How much one side of a print outweighs the other. */
        lean: [0.33, 0, 1, 0.01],
        /* How long the rubber stays down, in ms. */
        dwell: [80, 0, 400, 5],
        /* How long it takes to come down, in ms. */
        drop: [170, 30, 300, 5],
      },
      grain: {
        /* Size of the felt's blotches. */
        blotch: [61, 6, 80, 1],
        /* How much the paper's tooth breaks the print up. */
        grain: [0.48, 0, 1, 0.01],
        /* Low is crisp and dry, high is soft and wet. */
        softness: [0.08, 0.02, 0.5, 0.01],
        /* Fine pinholes all over, even in a full print. */
        speckle: [0.55, 0, 1, 0.01],
        /* The faintest a print is drawn, under its holes. */
        floor: [0.39, 0, 1, 0.01],
      },
      pigment: {
        /* How opaque the ink is on the paper. */
        density: [0.83, 0.3, 1, 0.01],
        /* How loud the colour is once it has dried. */
        saturation: [1.15, 0, 2, 0.01],
        /* Contrast of the print against the paper. */
        contrast: [1.08, 0.5, 2, 0.01],
        /* How far wet ink spreads into the fibres, in px. */
        bleed: [0.25, 0, 2, 0.05],
        /* The flash of wet ink as it lands. */
        wet: [1.64, 1, 2, 0.01],
        ...Object.fromEntries(inks.map((k) => [k.id, k.hex])),
      },
      hand: {
        /* How tightly the stamp follows the pointer. */
        follow: [990, 100, 2000, 10],
        /* How much it lags, as weight. */
        weight: [0.6, 0.1, 2, 0.05],
        /* How high it rides when held, as a shadow. */
        lift: [1, 0, 2, 0.05],
        /* Degrees per wheel step or R. */
        turn: [10, 1, 45, 1],
      },
      table: {
        /* How carelessly things are left. 0 is squared up. */
        mess: [1.2, 0, 2.5, 0.05],
        /* How far a click on the book leans in. */
        zoom: [1.44, 1.1, 2.6, 0.01],
        /* Springiness of things settling. */
        settle: [150, 60, 800, 10],
        top: "#ebe6dc",
        paper: "#f6f3ed",
        tidy: { type: "action" },
      },
      sound: {
        /* Loudness of the pad and the page. 0 is silent. */
        volume: [0.64, 0, 1.5, 0.01],
        /* How much each press's pitch wanders, as a share. */
        vary: [0.06, 0, 0.3, 0.01],
      },
      page: {
        clear: { type: "action" },
      },
    },
    {
      id: "stamps",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("clear")) setPrints([]);
        if (path.endsWith("tidy")) tidyRef.current();
      },
    },
  );

  const palette = useMemo(
    () =>
      inks.map((k) => ({
        ...k,
        hex: (dials.pigment as unknown as Record<string, string>)[k.id] ?? k.hex,
      })),
    [dials.pigment],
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
      speckle: dials.grain.speckle,
    }),
    [
      dials.press.pressure,
      dials.press.lean,
      dials.grain.blotch,
      dials.grain.grain,
      dials.grain.softness,
      dials.grain.speckle,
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
  const [size, setSize] = useState({ w: 1280, h: 800 });
  const [spots, setSpots] = useState<Record<Key, Spot>>(() =>
    scatter(1280, 1),
  );
  const [order, setOrder] = useState<Key[]>(ALL_KEYS);
  const [zoom, setZoom] = useState(1);

  const deskRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Partial<Record<Key, HTMLElement | null>>>({});
  const bookRef = useRef<HTMLDivElement>(null);
  const padRef = useRef<HTMLDivElement>(null);

  /* Where each thing actually is this frame, in px from the table's
     corner. Springs chase the spots; the hit tests read these. */
  const [mv] = useState<Record<Key, Mv>>(
    () =>
      Object.fromEntries(
        ALL_KEYS.map((k) => [
          k,
          {
            x: motionValue(0),
            y: motionValue(0),
            r: motionValue(0),
            s: motionValue(1),
          },
        ]),
      ) as Record<Key, Mv>,
  );

  /* Mirrors for the handlers, which outlive the render they were made in. */
  const heldRef = useRef(held);
  const loadsRef = useRef(loads);
  const inkRef = useRef(inkIdx);
  const returningRef = useRef(false);
  const grainRef = useRef(grain);
  const dialsRef = useRef(dials);
  const spotsRef = useRef(spots);
  const orderRef = useRef(order);
  const zoomRef = useRef(zoom);
  const sizeRef = useRef(size);
  const dragKey = useRef<Key | null>(null);
  heldRef.current = held;
  loadsRef.current = loads;
  inkRef.current = inkIdx;
  returningRef.current = returning;
  grainRef.current = grain;
  dialsRef.current = dials;
  spotsRef.current = spots;
  orderRef.current = order;
  zoomRef.current = zoom;
  sizeRef.current = size;

  const tidyRef = useRef(() => {});
  tidyRef.current = () => {
    setSpots(scatter(sizeRef.current.w, dialsRef.current.table.mess));
    setZoom(1);
  };

  /* A new mess level re-lays the table, so the dial is read off the desk. */
  const firstMess = useRef(true);
  useEffect(() => {
    if (firstMess.current) {
      firstMess.current = false;
      return;
    }
    setSpots(scatter(sizeRef.current.w, dials.table.mess));
  }, [dials.table.mess]);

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

  /* -------------------------------------------------------- measures */

  const narrow = size.w < NARROW;
  const bookW = Math.round(
    narrow
      ? size.w * 0.9 - COVER.x * 2
      : Math.min(size.w * 0.54, size.h * 0.6 * 1.6, 860),
  );
  const bookH = Math.round(bookW / 1.6);
  const face = faceFor(bookW);
  const handle = face * 1.14;
  const padW = Math.round(narrow ? size.w * 0.3 : Math.max(130, Math.min(230, bookW * 0.3)));

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    let first = true;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize({ w: width, h: height });
      /* The first measure is the real table: lay it out for that size. */
      if (first) {
        first = false;
        measured.current = true;
        setSpots(scatter(width, dialsRef.current.table.mess, true));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Move each thing toward where it lies. The one being dragged goes
     straight there; the rest settle on a spring. The book, leaned into,
     comes to the middle of the table, squares up and grows. */
  const placed = useRef(false);
  const measured = useRef(false);
  const entered = useRef(false);
  const still = useReducedMotion();
  useEffect(() => {
    const k = dials.table.settle;
    /* On open, everything comes onto the table from just off it: the
       book up from below, the rest in from whichever side is nearer,
       one after another. Until the table is measured, it all waits
       out of sight. */
    const entering = measured.current && !entered.current && !still;
    const waiting = !measured.current && !still;
    let nth = 0;
    const spring = { type: "spring" as const, stiffness: k, damping: Math.sqrt(k) * 1.6 };
    const zt = Math.min(1, Math.max(0, (zoom - 1) / Math.max(0.01, dials.table.zoom - 1)));
    for (const key of ALL_KEYS) {
      const s = spots[key];
      let x = s.x * size.w;
      let y = s.y * size.h;
      let r = s.r;
      let sc = 1;
      if (key === "book") {
        x += (size.w / 2 - x) * zt;
        y += (size.h / 2 + (narrow ? 0 : 10) - y) * zt;
        r *= 1 - zt;
        sc = zoom;
      }
      const m = mv[key];
      if (waiting || entering) {
        const from =
          key === "book"
            ? { x, y: y + size.h * 0.85 }
            : { x: x + (s.x < 0.5 ? -1 : 1) * size.w * 0.55, y: y + size.h * 0.08 };
        const turn = key === "book" ? -6 : s.x < 0.5 ? -25 : 25;
        m.x.jump(from.x);
        m.y.jump(from.y);
        m.r.jump(r + turn);
        m.s.jump(sc);
        if (entering) {
          if (nth === 0) void playIfAllowed("slide", dialsRef.current.sound.volume);
          const enter = {
            type: "spring" as const,
            stiffness: 110,
            damping: 17,
            delay: 0.1 + 0.09 * nth++,
          };
          animate(m.x, x, enter);
          animate(m.y, y, enter);
          animate(m.r, r, enter);
        }
      } else if (!placed.current || dragKey.current === key) {
        m.x.jump(x);
        m.y.jump(y);
        m.r.jump(r);
        m.s.jump(sc);
      } else {
        animate(m.x, x, spring);
        animate(m.y, y, spring);
        animate(m.r, r, spring);
        animate(m.s, sc, spring);
      }
    }
    placed.current = true;
    if (entering) entered.current = true;
  }, [spots, size, zoom, narrow, mv, still, dials.table.settle, dials.table.zoom]);

  const front = useCallback((k: Key) => {
    setOrder((o) => [...o.filter((x) => x !== k), k]);
  }, []);

  /**
   * Where a screen point falls inside `target`, which sits somewhere in
   * the thing `key` — undoing that thing's turn and scale. Null if it
   * misses.
   */
  const localIn = useCallback(
    (key: Key, target: HTMLElement | null, cx: number, cy: number) => {
      const item = itemRefs.current[key];
      const table = tableRef.current;
      if (!item || !target || !table) return null;
      const t = table.getBoundingClientRect();
      const m = mv[key];
      /* The thing turns about its own centre, which is where its margins
         put it relative to the point it is placed at. */
      const ox = (parseFloat(item.style.marginLeft) || 0) + item.offsetWidth / 2;
      const oy = (parseFloat(item.style.marginTop) || 0) + item.offsetHeight / 2;
      const dx = cx - t.left - m.x.get() - ox;
      const dy = cy - t.top - m.y.get() - oy;
      const a = (m.r.get() * Math.PI) / 180;
      const s = m.s.get() || 1;
      let lx = (dx * Math.cos(a) + dy * Math.sin(a)) / s + item.offsetWidth / 2;
      let ly = (-dx * Math.sin(a) + dy * Math.cos(a)) / s + item.offsetHeight / 2;
      for (let el: HTMLElement | null = target; el && el !== item; el = el.offsetParent as HTMLElement | null) {
        lx -= el.offsetLeft;
        ly -= el.offsetTop;
      }
      const w = target.offsetWidth;
      const h = target.offsetHeight;
      if (lx < 0 || ly < 0 || lx > w || ly > h) return null;
      return { x: lx, y: ly, w, h };
    },
    [mv],
  );

  /** Which of book and pad is uppermost under a point, if either. */
  const surfaceAt = useCallback(
    (x: number, y: number) => {
      const o = orderRef.current;
      const book = localIn("book", bookRef.current, x, y);
      const pad = localIn("pad", padRef.current, x, y);
      if (book && pad) {
        return o.indexOf("book") > o.indexOf("pad")
          ? ({ kind: "book", at: book } as const)
          : ({ kind: "pad", at: pad } as const);
      }
      if (book) return { kind: "book", at: book } as const;
      if (pad) return { kind: "pad", at: pad } as const;
      return null;
    },
    [localIn],
  );

  /* ------------------------------------------------------------ hand */

  const press = useRef({ down: false, contact: false, released: false, at: 0 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const move = useRef<{
    key: Key;
    x: number;
    y: number;
    from: Spot;
    moved: boolean;
  } | null>(null);

  /* The stamp in the hand. Raw pointer, and a spring behind it for weight. */
  const px = useMotionValue(-400);
  const py = useMotionValue(-400);
  const follow = { stiffness: dials.hand.follow, damping: 52 * Math.sqrt(dials.hand.weight / 0.6), mass: dials.hand.weight };
  const sx = useSpring(px, follow);
  const sy = useSpring(py, follow);
  /* Height off the desk: 1 in the hand, 0 on the paper. */
  const h = useMotionValue(1);
  const rot = useMotionValue(0);
  const rotS = useSpring(rot, { stiffness: 260, damping: 26 });
  const lift = dials.hand.lift;
  const scale = useTransform(h, [0, 1], [0.955, 1 + 0.06 * lift]);
  const castX = useTransform(h, [0, 1], [3, 3 + 17 * lift]);
  const castY = useTransform(h, [0, 1], [4, 4 + 26 * lift]);
  const castO = useTransform(h, [0, 1], [0.35, 0.55]);
  const contactO = useTransform(h, [0, 0.6], [0.6, 0]);

  const setLoad = useCallback((i: number, l: Load) => {
    const next = loadsRef.current.slice();
    next[i] = l;
    loadsRef.current = next;
    setLoads(next);
  }, []);

  const toTable = (x: number, y: number) => {
    const t = tableRef.current?.getBoundingClientRect();
    const { w, h: hh } = sizeRef.current;
    if (!t) return { x: 0.5, y: 0.5 };
    return {
      x: Math.min(0.98, Math.max(0.02, (x - t.left) / w)),
      y: Math.min(0.98, Math.max(0.04, (y - t.top) / hh)),
    };
  };

  /* Put the stamp in the hand down on the table, where it is. */
  const setDown = useCallback(
    (x: number, y: number) => {
      const d = heldRef.current;
      if (d === null) return;
      const key = `s${d}` as Key;
      const at = toTable(x, y);
      const r = rot.get();
      setSpots((s) => ({ ...s, [key]: { ...at, r } }));
      front(key);
      const t = tableRef.current?.getBoundingClientRect();
      const m = mv[key];
      if (t) {
        m.x.jump(x - t.left);
        m.y.jump(y - t.top);
        m.r.jump(r);
      }
      setReturning(true);
      px.set(x);
      py.set(y);
      animate(h, 0.05, { duration: 0.16, ease: "easeOut" });
      window.setTimeout(() => {
        setHeld(null);
        setReturning(false);
      }, 170);
    },
     
    [front, h, mv, px, py, rot],
  );

  /* What happens at the moment of contact, wherever that is. */
  const contact = useCallback(
    (x: number, y: number) => {
      const d = heldRef.current;
      if (d === null) return;
      const load = loadsRef.current[d];
      const hit = surfaceAt(x, y);

      const { volume, vary } = dialsRef.current.sound;
      if (hit?.kind === "pad") {
        /* The pad sits a little under the page. */
        play("ink", volume * 0.9, vary);
        setLoad(d, { ink: 1, inkId: inks[inkRef.current].id });
        setGhosts((g) =>
          [
            ...g,
            {
              id: ++serial,
              d,
              x: hit.at.x / hit.at.w,
              y: hit.at.y / hit.at.h,
              rot: rot.get() - mv.pad.r.get(),
            },
          ].slice(-5),
        );
        return;
      }

      /* Dry or not, rubber on paper makes the sound. */
      if (hit?.kind === "book") play("stamp", volume, vary);
      if (hit?.kind === "book" && load.ink >= DRY) {
        const seed = Math.floor(Math.random() * 1e6);
        setPrints((p) => [
          ...p,
          {
            id: ++serial,
            d,
            inkId: load.inkId,
            x: hit.at.x / hit.at.w,
            y: hit.at.y / hit.at.w,
            rot: rot.get() - mv.book.r.get() + (Math.random() - 0.5) * 3,
            ink: load.ink,
            seed,
            mask: inkMask(load.ink, seed, grainRef.current),
          },
        ]);
        setLoad(d, {
          ...load,
          ink: afterPress(load.ink, dialsRef.current.press.carry),
        });
      }
    },
    [mv, rot, setLoad, surfaceAt],
  );

  const raise = useCallback(() => {
    press.current.down = false;
    animate(h, 1, { type: "spring", stiffness: 420, damping: 24 });
  }, [h]);

  const release = useCallback(() => {
    const p = press.current;
    if (!p.down) return;
    p.released = true;
    if (p.contact) {
      const dwell = dialsRef.current.press.dwell;
      const wait = Math.max(0, dwell - (performance.now() - p.at));
      window.setTimeout(raise, wait);
    }
  }, [raise]);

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
          animate(h, 0, {
            duration: dialsRef.current.press.drop / 1000,
            ease: [0.5, 0, 1, 1],
          }).then(() => {
            contact(x, y);
            const p = press.current;
            p.contact = true;
            p.at = performance.now();
            if (p.released) window.setTimeout(raise, dialsRef.current.press.dwell);
          });
        },
        far ? 160 : 0,
      );
    },
    [contact, h, raise, px, py, sx, sy],
  );

  /* Where a stamp lying on the table is, on screen. */
  const restCentre = (i: number) => {
    const t = tableRef.current?.getBoundingClientRect();
    const m = mv[`s${i}` as Key];
    return t ? [t.left + m.x.get(), t.top + m.y.get()] : [0, 0];
  };

  const pickUp = useCallback(
    (i: number, x?: number, y?: number) => {
      const [cx, cy] = restCentre(i);
      const r = mv[`s${i}` as Key].r.get();
      px.jump(cx);
      py.jump(cy);
      sx.jump(cx);
      sy.jump(cy);
      rot.jump(r);
      rotS.jump(r);
      h.set(0.15);
      animate(h, 1, { type: "spring", stiffness: 380, damping: 22 });
      setHeld(i);
      front(`s${i}` as Key);
      if (x !== undefined && y !== undefined) {
        px.set(x);
        py.set(y);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [front, h, mv, px, py, rot, rotS, sx, sy],
  );

  /* Back to where it was lying. */
  const putBack = useCallback(() => {
    const i = heldRef.current;
    if (i === null || returningRef.current) return;
    const [cx, cy] = restCentre(i);
    setReturning(true);
    px.set(cx);
    py.set(cy);
    rot.set(mv[`s${i}` as Key].r.get());
    animate(h, 0.1, { duration: 0.28, ease: "easeOut" });
    window.setTimeout(() => {
      setHeld(null);
      setReturning(false);
    }, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h, mv, px, py, rot]);

  const toggleZoom = useCallback(() => {
    setZoom((z) => (z > 1.01 ? 1 : dialsRef.current.table.zoom));
    front("book");
  }, [front]);

  /* ------------------------------------------------------------ input */

  const onStampDown = (i: number) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    wake();
    if (returningRef.current) return;
    if (heldRef.current !== null) {
      /* Holding another one: put that one down here instead. */
      pressOrSetDown(e.clientX, e.clientY);
      return;
    }
    pickUp(i, e.clientX, e.clientY);
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  /* Keyboard: Enter on a stamp picks it up over the book. */
  const onStampClick = (i: number) => (e: React.MouseEvent) => {
    if (e.detail !== 0) return;
    if (heldRef.current === i) return putBack();
    pickUp(i);
    const t = tableRef.current?.getBoundingClientRect();
    if (t) {
      px.set(t.left + mv.book.x.get());
      py.set(t.top + mv.book.y.get());
    }
  };

  const pressOrSetDown = (x: number, y: number) => {
    if (surfaceAt(x, y)) pressAt(x, y);
    else setDown(x, y);
  };

  const onDown = (e: React.PointerEvent) => {
    wake();
    if (e.button !== 0 || returningRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest("a, [data-ui]")) return;

    if (heldRef.current !== null) {
      e.preventDefault();
      pressOrSetDown(e.clientX, e.clientY);
      return;
    }

    const item = target.closest<HTMLElement>("[data-item]");
    const key = item?.dataset.item as Key | undefined;
    if (key === "book" || key === "pad") {
      e.preventDefault();
      front(key);
      move.current = {
        key,
        x: e.clientX,
        y: e.clientY,
        from: spotsRef.current[key],
        moved: false,
      };
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }

    /* The bare table: sit back from the book. */
    if (zoomRef.current > 1.01) setZoom(1);
  };

  const onMove = (e: React.PointerEvent) => {
    const m = move.current;
    if (m) {
      const dx = e.clientX - m.x;
      const dy = e.clientY - m.y;
      if (!m.moved && Math.hypot(dx, dy) < 5) return;
      m.moved = true;
      dragKey.current = m.key;
      /* Dragging the book out of a lean sits back first. */
      if (m.key === "book" && zoomRef.current > 1.01) {
        const { w, h: hh } = sizeRef.current;
        const t = tableRef.current?.getBoundingClientRect();
        if (t) {
          m.from = {
            x: mv.book.x.get() / w,
            y: mv.book.y.get() / hh,
            r: mv.book.r.get(),
          };
        }
        dragKey.current = null;
        setZoom(1);
      }
      const { w, h: hh } = sizeRef.current;
      setSpots((s) => ({
        ...s,
        [m.key]: {
          ...m.from,
          x: Math.min(0.98, Math.max(0.02, m.from.x + dx / w)),
          y: Math.min(0.98, Math.max(0.04, m.from.y + dy / hh)),
        },
      }));
      return;
    }

    if (heldRef.current === null || returningRef.current) return;
    const g = drag.current;
    if (g && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) g.moved = true;
    if (press.current.down) return;
    px.set(e.clientX);
    py.set(e.clientY);
  };

  const onUp = (e: React.PointerEvent) => {
    const m = move.current;
    if (m) {
      move.current = null;
      dragKey.current = null;
      if (!m.moved && m.key === "book") toggleZoom();
      return;
    }

    const g = drag.current;
    drag.current = null;
    if (g?.moved && heldRef.current !== null) {
      const x = e.clientX;
      const y = e.clientY;
      if (surfaceAt(x, y)) {
        pressAt(x, y);
        release();
      } else {
        setDown(x, y);
      }
      return;
    }
    release();
  };

  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;
    const wheel = (e: WheelEvent) => {
      if (heldRef.current !== null) {
        e.preventDefault();
        rot.set(rot.get() + Math.sign(e.deltaY || e.deltaX) * dialsRef.current.hand.turn);
        return;
      }
      /* Pinch, or ctrl and the wheel, over the book leans in and out. */
      if (e.ctrlKey && localIn("book", bookRef.current, e.clientX, e.clientY)) {
        e.preventDefault();
        const max = Math.max(2.6, dialsRef.current.table.zoom);
        setZoom((z) => Math.min(max, Math.max(1, z * Math.exp(-e.deltaY * 0.01))));
      }
    };
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea, [contenteditable]")) return;
      wake();
      if (heldRef.current === null) {
        if (e.key === "z" || e.key === "Z") toggleZoom();
        return;
      }
      const step = e.shiftKey ? 48 : 16;
      const move: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const turn = dialsRef.current.hand.turn * 2.5;
      if (e.key === "Escape") {
        /* Taken here, so a panel around the desk does not close too. */
        e.preventDefault();
        return putBack();
      }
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
        rot.set(rot.get() + (e.shiftKey ? -turn : turn));
      }
    };
    desk.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      desk.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, [localIn, pressAt, putBack, px, py, release, rot, toggleZoom]);

  const ink = palette[inkIdx];
  const z = (k: Key) => 2 + order.indexOf(k);
  const pigment = dials.pigment;
  const printFilter = `saturate(${pigment.saturation}) contrast(${pigment.contrast})${pigment.bleed > 0 ? ` blur(${pigment.bleed}px)` : ""}`;

  return (
    <div
      ref={deskRef}
      className={`${styles.desk}${embedded ? ` ${styles.embedded}` : ""}`}
      data-holding={held !== null || undefined}
      data-zoomed={zoom > 1.01 || undefined}
      style={
        {
          /* In the challenge wall's panel the table is the panel's
             colour; on its own page it is the dial's. */
          "--top": embedded ? "#dedeeb" : dials.table.top,
          "--paper": dials.table.paper,
          "--wet": pigment.wet,
        } as React.CSSProperties
      }
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div ref={tableRef} className={styles.table}>
        {/* ------------------------------------------------ the ink */}
        <motion.section
          ref={(el) => {
            itemRefs.current.pad = el;
          }}
          data-item="pad"
          className={styles.item}
          aria-label="Ink pad"
          style={{
            x: mv.pad.x,
            y: mv.pad.y,
            rotate: mv.pad.r,
            width: padW,
            marginLeft: -padW / 2,
            marginTop: -padW * 0.62,
            zIndex: z("pad"),
          }}
        >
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
          </div>

          <div
            className={styles.swatches}
            role="radiogroup"
            aria-label="Ink colour"
            data-ui=""
          >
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
        </motion.section>

        {/* ------------------------------------------------ the book */}
        <motion.section
          ref={(el) => {
            itemRefs.current.book = el;
          }}
          data-item="book"
          className={`${styles.item} ${styles.notebook}`}
          aria-label="Stamp book"
          style={{
            x: mv.book.x,
            y: mv.book.y,
            rotate: mv.book.r,
            scale: mv.book.s,
            width: bookW + COVER.x * 2,
            height: bookH + COVER.top + COVER.bottom,
            marginLeft: -(bookW + COVER.x * 2) / 2,
            marginTop: -(bookH + COVER.top + COVER.bottom) / 2,
            padding: `${COVER.top}px ${COVER.x}px ${COVER.bottom}px`,
            zIndex: z("book") + (zoom > 1.01 ? 60 : 0),
          }}
        >
          <div className={styles.cover} />
          <div className={styles.pages}>
            <div className={styles.stack} data-side="left" />
            <div className={styles.stack} data-side="right" />
            <div
              ref={bookRef}
              className={styles.book}
              style={{ width: bookW, height: bookH }}
            >

              <div className={styles.prints} style={{ filter: printFilter }}>
                {prints.map((p) => (
                  <PrintMark
                    key={p.id}
                    p={p}
                    w={bookW}
                    face={face}
                    color={hexOf(p.inkId)}
                    floor={dials.grain.floor}
                    density={pigment.density}
                  />
                ))}
              </div>
              <div className={styles.gutter} />
            </div>
          </div>
        </motion.section>

        {/* ------------------------------------------------ the stamps */}
        {designs.map((d, i) => {
          const key = `s${i}` as Key;
          const l = loads[i];
          return (
            <motion.button
              key={d.id}
              ref={(el) => {
                itemRefs.current[key] = el;
              }}
              type="button"
              data-item={key}
              className={`${styles.item} ${styles.lying}`}
              aria-label={`${d.name} stamp${held === i ? ", in hand" : ""}`}
              aria-pressed={held === i}
              style={{
                x: mv[key].x,
                y: mv[key].y,
                rotate: mv[key].r,
                width: handle,
                height: handle,
                marginLeft: -handle / 2,
                marginTop: -handle / 2,
                zIndex: z(key) + 30,
                visibility: held === i ? "hidden" : undefined,
              }}
              onPointerDown={onStampDown(i)}
              onClick={onStampClick(i)}
            >
              <StampTop d={d} load={l} hex={hexOf(l.inkId)} />
            </motion.button>
          );
        })}
      </div>

      {!embedded && (
        <header className={styles.head} data-ui="">
          <BackLink href="/31/3" />
          <h1 className={styles.title}>Karima&rsquo;s stamps from Japan</h1>
        </header>
      )}


      {/* ------------------------------------------------ in the hand */}
      {/* In the body, so it follows the pointer in window coordinates even
          when the desk sits inside a panel that is itself moved or scaled. */}
      {held !== null &&
        createPortal(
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
          {/* Leaning into the book is coming closer to everything,
              the stamp in the hand included. */}
          <motion.div className={styles.held} style={{ scale: mv.book.s }}>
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
        </motion.div>,
          document.body,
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
  density,
}: {
  p: Print;
  w: number;
  face: number;
  color: string;
  floor: number;
  density: number;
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
        opacity: density * (floor + (1 - floor) * Math.min(1, p.ink)),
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

/** The stamp seen from above: the handle, its rim, the face on the knob. */
export function StampTop({ d, load, hex }: { d: StampDesign; load: Load; hex: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  const inked = load.ink >= DRY;
  return (
    <svg viewBox="0 0 100 100" className={styles.top}>
      <defs>
        <radialGradient id={`b${u}`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#45433f" />
          <stop offset="0.55" stopColor="#1e1d1b" />
          <stop offset="1" stopColor="#0c0c0b" />
        </radialGradient>
        <radialGradient id={`k${u}`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#ebe7df" />
          <stop offset="1" stopColor="#cfcac0" />
        </radialGradient>
        <path id={`t${u}`} d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" />
      </defs>
      <path
        d={outline(d.shape, 49.6)}
        fill={inked ? hex : "#3a3836"}
        opacity={inked ? 0.45 + 0.55 * load.ink : 1}
      />
      <path d={outline(d.shape, 47.6)} fill={`url(#b${u})`} />
      <text className={styles.topText} fill="#b4aea4" fontSize="4.1" letterSpacing="1.2">
        <textPath href={`#t${u}`}>
          {`${d.name.toUpperCase()} STATION · EKI STAMP · JAPAN · 2026 ·`}
        </textPath>
      </text>
      <circle cx="50" cy="50" r="31" fill="#080808" />
      <circle cx="50" cy="50" r="27" fill={`url(#k${u})`} />
      <g
        transform="translate(29 29) scale(0.21)"
        color={inked ? hex : "#c8462e"}
        opacity="0.92"
        dangerouslySetInnerHTML={{ __html: d.art(`s${u}`) }}
      />
    </svg>
  );
}
