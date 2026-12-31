"use client";

import { useDialKit } from "dialkit";
import { useEffect, useRef, useState } from "react";
import { decodeXmas, type XmasStamp } from "@/components/postage/christmas";
import { perforated } from "@/components/postage/art";
import ChristmasStamp from "@/components/postage/ChristmasStamp";
import { XMAS_TUNE } from "@/components/postage/christmasTune";
import PeelSheet from "@/components/postage/PeelSheet";
import { LIMITS, linkFor, STAMP_ROT, STAMPS_MAX } from "./code";
import CrossStitch, { type Mirror, type Stitches } from "./CrossStitch";
import { Doodle, EnvelopeFront, EnvelopePreview, envVars, isAirmail, StitchBorder, WaxSeal } from "./EnvelopeArt";
import { backDoodle, type Deco, type Look, LOOK_DEFAULT, DOODLES, EH, EW, PAPERS, PENS, SEAL_MOTIFS, SEALS, strokesSvg, TIP } from "./envelope";
import Dither from "./Dither";
import { inter, serif } from "./font";
import Greeting, { GREET_AT, GREET_ROT, LETTERING_DEFAULT, type Lettering } from "./Greeting";
import { CHRISTMAS, type Edition, EditionContext, editionVars } from "./edition";
import { postcardPicture, sharePicture } from "./picture";
import Workshop, { ChartTiles, type ShopTab } from "./Workshop";
import Guides, { transformKey } from "./Guides";
import { type Palette, PALETTE_DEFAULT, PaletteContext } from "./palette";
import { PICTURES, stitchesOf, THREADS, type Picture, type StitchMode, type Thread } from "./kit";
import styles from "./postcard.module.css";

type Side = "front" | "back";
/* What the controls are on: either side of the card, or its envelope. */
type Tab = Side | "envelope";
/* The send, in order: the card turns to its picture, lifts and turns on
   its side over an envelope that has come up to meet it, drops in, the
   flap folds over, and the envelope turns to show who it is for. */
type Phase = "edit" | "lift" | "drop" | "fold" | "wax" | "squeeze" | "sent";

/* An easing dial as a CSS curve; a spring, if the dial is switched to
   one, falls back to the default. */
type Curve = { type: string; ease?: number[] };
const bezier = (c: unknown, fallback: string) => {
  const e = (c as Curve | undefined)?.ease;
  return Array.isArray(e) && e.length === 4 ? `cubic-bezier(${e.join(", ")})` : fallback;
};
const ease = (duration: number, e: [number, number, number, number]) => ({ type: "easing" as const, duration, ease: e });

const reduced = () =>
  typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Day 19 — a Christmas postcard you make yourself.
 *
 * The front is a picture and a stamp: pick one of a few, or your own
 * photo, and pick one of day 18's Christmas stamps, which lands with a
 * press and can be dragged where you want it. Across the bottom, a few
 * words of greeting are cross-stitched in day 16's letters as you type. Turn the card over and
 * the back is a message and a patch of aida to cross-stitch on, by
 * dragging over it or by sewing out a chart. Send it, and it goes into
 * an envelope that seals itself and turns over to show who it is for.
 *
 * Nothing leaves the page: a photo of your own is read where it is.
 *
 * The New Year card (/new-year) is this same desk with other things on
 * it: see ./edition.ts.
 */
export default function PostcardDesk({ embedded = false, edition = CHRISTMAS }: { embedded?: boolean; edition?: Edition }) {
  const [side, setSide] = useState<Side>("front");
  const [tab, setTab] = useState<Tab>("front");
  const [deco, setDeco] = useState<Deco>(edition.deco);
  const [envTurned, setEnvTurned] = useState(false);
  const [phase, setPhase] = useState<Phase>("edit");

  const [pic, setPic] = useState(edition.pictures[0] ?? 0);
  const [own, setOwn] = useState<string | null>(null);
  const [stamps, setStamps] = useState(edition.stamps);
  const [stamp, setStamp] = useState(0);
  /* Whether a stamp is on the card at all: one put back on the sheet is not. */
  const [stamped, setStamped] = useState(true);
  const [seed, setSeed] = useState(edition.stamps[0].stamp.seed);
  const [at, setAt] = useState(edition.stampAt);
  const [greeting, setGreeting] = useState("Merry & bright");
  const [greetThread, setGreetThread] = useState<Thread>("red");
  const [greetAt, setGreetAt] = useState(GREET_AT);
  /* The greeting can be taken off the front altogether, and kept for later. */
  /* the front carries no words now: the picture and the stamp only */
  const [greetOn, setGreetOn] = useState(false);
  /* How big the stamp and the greeting are, and how they are turned. */
  const [stampScale, setStampScale] = useState(1);
  const [stampRot, setStampRot] = useState(STAMP_ROT);
  /* Stamps stuck down before the one in hand, under it. Each is a stamp
     from the pack (by its place there), its print, where it is, its size
     and its turn. Press one to pick it up again. */
  type Placed = { i: number; seed: number; at: { x: number; y: number }; k: number; rot: number };
  const [others, setOthers] = useState<Placed[]>([]);
  const [greetScale, setGreetScale] = useState(1);
  const [greetRot, setGreetRot] = useState(GREET_ROT);
  /* How the greeting is set (day 16), the patch's mirror (day 17), and
     which of the workshop's tabs is open, if it is. */
  const [greetLook, setGreetLook] = useState<Lettering>(LETTERING_DEFAULT);
  const [mirror, setMirror] = useState<Mirror>("off");
  const [shop, setShop] = useState<ShopTab | null>(null);
  /* Which of them is picked up, with its guides round it. */
  const [sel, setSel] = useState<"stamp" | "greet" | null>(null);

  const [message, setMessage] = useState("");
  const [to, setTo] = useState("");
  const [thread, setThread] = useState<Thread>(edition.threads[0]);
  const [stitches, setStitches] = useState<Stitches>(() => new Map());
  const [stitchMode, setStitchMode] = useState<StitchMode>("both");
  const [borderThread, setBorderThread] = useState<Thread>(edition.id === "christmas" ? "green" : edition.borderThreads[0]);
  const [nudge, setNudge] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);
  const [size, setSize] = useState({ cw: 0, sh: 0, pw: 0, gap: 0, shift: 0 });
  /* Stamps are drawn after hydration: their slip is a sine of the seed,
     which the server and the browser round a hair differently. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  /* A stamp made on day 18 comes along in its link, as ?s=, and is the
     one on the card to start with. */
  useEffect(() => {
    const mine = decodeXmas(new URLSearchParams(window.location.search).get("s"), true);
    if (!mine) return;
    setStamps([{ name: "Yours", stamp: { ...mine, mark: false } }, ...edition.stamps]);
    setSeed(mine.seed);
  }, [edition]);

  /* The card is as big as the stage lets a 5:7 card be, with room left
     round it for the envelope to come up under it. */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      const tall = (height * 0.92) / 1.4;
      if (width < 560) {
        /* On a phone there is no room to keep both sides clear, so the
           pack sits at the left edge and the card takes the rest, moved
           over to make way while the front is out; on the back and the
           envelope it comes back to the middle. */
        const edge = 10;
        const gap = 10;
        const pw = Math.round(Math.min(118, Math.max(86, width * 0.25)));
        const cw = Math.max(140, Math.min(width - 2 * edge - pw - gap, tall, 420));
        const shift = Math.max(0, edge + pw + gap + cw / 2 - width / 2);
        setSize({ cw, sh: height, pw, gap, shift });
        return;
      }
      /* room is kept either side for the stamp pack */
      const room = Math.min(width * 0.9, width - 2 * Math.min(265, width * 0.27));
      setSize({ cw: Math.max(140, Math.min(room, tall, 420)), sh: height, pw: 0, gap: 0, shift: 0 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => () => void (own && URL.revokeObjectURL(own)), [own]);

  const picture: Picture = pic === -1 ? { id: "own", name: "Your photo", src: own ?? undefined, at: "50% 50%" } : PICTURES[pic];
  const s: XmasStamp = { ...stamps[stamp].stamp, seed };
  /* the front is always the picture as it is; dots are no longer offered */
  const dither = false;

  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  /* The send, on dials: how far and how fast the card goes in, the
     envelope's size, and the wax. Shown in development or with ?dials. */
  const replayRef = useRef<() => void>(() => {});
  const d = useDialKit(
    "Postcard into envelope",
    {
      replay: { type: "action", label: "Replay" },
      /* 1 is real time; lower to watch it slowly. */
      speed: [1, 0.1, 2, 0.05],
      card: {
        /* how small it gets on its side, against its size on the desk */
        scale: [0.62, 0.45, 0.72, 0.01],
        /* where it waits above the envelope, and where it ends up in
           it, in card widths from the middle */
        above: [-0.44, -0.8, 0, 0.01],
        inside: [0.36, 0.1, 0.6, 0.01],
        lift: ease(0.75, [0.55, 0.05, 0.25, 1]),
        pause: [100, 0, 800, 10],
        drop: ease(0.65, [0.5, 0, 0.3, 1]),
      },
      envelope: {
        width: [1.08, 0.9, 1.3, 0.01],
        height: [0.78, 0.65, 0.95, 0.01],
        /* how far below the middle it sits */
        below: [0.32, 0, 0.6, 0.01],
        /* when it starts coming up, as a share of the card's lift */
        riseAt: [0.6, 0, 1, 0.05],
        rise: ease(0.7, [0.2, 0.8, 0.25, 1]),
        fold: ease(0.56, [0.5, 0, 0.25, 1]),
      },
      seal: {
        size: [0.28, 0.12, 0.45, 0.01],
        press: [420, 100, 1200, 10],
        hold: [380, 0, 1500, 10],
        turn: [260, 100, 800, 10],
      },
    },
    {
      id: "postcard-send",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("replay")) replayRef.current();
      },
    },
  );
  const sp = 1 / Math.max(0.1, d.speed);
  const ms = (c: unknown, fallback: number) => {
    const v = Number((c as { duration?: number } | undefined)?.duration);
    return (Number.isFinite(v) ? v * 1000 : fallback) * sp;
  };
  const T = {
    lift: ms(d.card.lift, 750),
    pause: d.card.pause * sp,
    drop: ms(d.card.drop, 650),
    rise: ms(d.envelope.rise, 700),
    fold: ms(d.envelope.fold, 560),
    wax: d.seal.press * sp,
    hold: d.seal.hold * sp,
    turn: d.seal.turn * sp,
  };
  /* However the dials are set, the card goes all the way in: on its
     side it is no taller than the envelope, less a margin, and comes to
     rest with its edge above the envelope's bottom. */
  const fit = (() => {
    const { width: ew, height: eh, below: ey } = d.envelope;
    const k = Math.min(d.card.scale, eh - 0.12, (ew - 0.1) / 1.4);
    const inside = Math.min(d.card.inside, ey + eh / 2 - k / 2 - 0.05);
    return { k, inside };
  })();

  /* Each edition keeps its own settings of the two panels below. */
  const dialSet = edition.id === "christmas" ? "" : `-${edition.id}`;

  /* The envelope's drawing, on dials of its own: the pen, the size of
     each pattern, and the colours of the papers and pens. */
  const e = useDialKit(
    "Envelope drawing",
    {
      pen: {
        width: [LOOK_DEFAULT.width, 0.5, 3.5, 0.05],
        ink: [LOOK_DEFAULT.ink, 0.3, 1, 0.01],
        /* how far the hand wanders off the line */
        wobble: [LOOK_DEFAULT.wobble, 0, 3, 0.05],
        /* how far a straight line runs on past its corner */
        overshoot: [LOOK_DEFAULT.overshoot, 0, 8, 0.1],
        /* a second, fainter pass over each line */
        retrace: [LOOK_DEFAULT.retrace, 0, 1, 0.05],
        /* how ragged the ink's edge is */
        grain: [LOOK_DEFAULT.grain, 0, 3, 0.05],
      },
      patterns: {
        inset: [LOOK_DEFAULT.inset, 3, 18, 0.5],
        waveHeight: [LOOK_DEFAULT.waveHeight, 0.5, 6, 0.1],
        waveLength: [LOOK_DEFAULT.waveLength, 3, 18, 0.5],
        loopSize: [LOOK_DEFAULT.loopSize, 1, 6, 0.1],
        holly: [LOOK_DEFAULT.holly, 0.8, 3.5, 0.05],
        vine: [LOOK_DEFAULT.vine, 0.5, 2, 0.05],
        bow: [LOOK_DEFAULT.bow, 0.5, 2.5, 0.05],
      },
      papers: Object.fromEntries(edition.papers.map((i) => [PAPERS[i].id, { type: "color" as const, default: LOOK_DEFAULT.papers[i] }])),
      pens: {
        white: { type: "color", default: LOOK_DEFAULT.pens[0][0] },
        gold: { type: "color", default: LOOK_DEFAULT.pens[1][0] },
        red: { type: "color", default: LOOK_DEFAULT.pens[2][0] },
        many1: { type: "color", default: LOOK_DEFAULT.pens[3][0] },
        many2: { type: "color", default: LOOK_DEFAULT.pens[3][1] },
        many3: { type: "color", default: LOOK_DEFAULT.pens[3][2] },
        many4: { type: "color", default: LOOK_DEFAULT.pens[3][3] },
      },
    },
    { id: `postcard-envelope${dialSet}`, persist: true },
  );
  /* Every other colour, on a third panel: the desk, the card, the
     threads, the envelope's lining and stripes and ink, and the wax. */
  const col = (v: string) => ({ type: "color" as const, default: v });
  const dialThreads = [...new Set([...edition.threads, ...edition.borderThreads])];
  const c = useDialKit(
    "Postcard colours",
    {
      desk: {
        background: col(edition.colours.desk.background),
        glow: col(edition.colours.desk.glow),
        ink: col(edition.colours.desk.ink),
        dim: col(edition.colours.desk.dim),
      },
      card: {
        front: col(edition.colours.card.front),
        back: col(edition.colours.card.back),
        writing: col(edition.colours.card.writing),
        labels: col(edition.colours.card.labels),
        rules: col(edition.colours.card.rules),
        aida: col(edition.colours.card.aida),
        tacking: col(edition.colours.card.tacking),
        dots: col("#0b0b0c"),
      },
      threads: Object.fromEntries(dialThreads.map((t) => [t, col(PALETTE_DEFAULT.threads[t])])),
      envelope: {
        lining: col(edition.colours.envelope.lining),
        liningDots: col(edition.colours.envelope.liningDots),
        airmailA: col(edition.colours.envelope.airmailA),
        airmailB: col(edition.colours.envelope.airmailB),
        berries: col(LOOK_DEFAULT.berry),
        nameOnLight: col(LOOK_DEFAULT.textLight),
        nameOnDark: col(LOOK_DEFAULT.textDark),
        postmarkOnLight: col(LOOK_DEFAULT.postmarkLight),
        postmarkOnDark: col(LOOK_DEFAULT.postmarkDark),
      },
      wax: Object.fromEntries(SEALS.map((w, i) => [w.wax, col(LOOK_DEFAULT.wax[i])])),
    },
    { id: `postcard-colours${dialSet}`, persist: true },
  );
  const str = (o: unknown, k: string, fallback: string) => {
    const v = (o as Record<string, unknown>)?.[k];
    return typeof v === "string" && v ? v : fallback;
  };
  const palette: Palette = {
    threads: { ...PALETTE_DEFAULT.threads, ...Object.fromEntries(dialThreads.map((t) => [t, str(c.threads, t, PALETTE_DEFAULT.threads[t])])) },
    aida: c.card.aida,
    tack: c.card.tacking,
  };
  const colourVars = { ...editionVars(c), "--pcDots": c.card.dots } as React.CSSProperties;

  const look: Look = {
    ...e.pen,
    ...e.patterns,
    berry: c.envelope.berries,
    wax: SEALS.map((w, i) => str(c.wax, w.wax, LOOK_DEFAULT.wax[i])),
    textLight: c.envelope.nameOnLight,
    textDark: c.envelope.nameOnDark,
    postmarkLight: c.envelope.postmarkOnLight,
    postmarkDark: c.envelope.postmarkOnDark,
    papers: PAPERS.map((p) => String((e.papers as Record<string, unknown>)[p.id] ?? p.paper)),
    pens: [[e.pens.white], [e.pens.gold], [e.pens.red], [e.pens.many1, e.pens.many2, e.pens.many3, e.pens.many4]].map((l) =>
      l.map(String),
    ),
  };

  const vars = {
    "--k": fit.k,
    "--lift": d.card.above,
    "--drop": fit.inside,
    "--ew": d.envelope.width,
    "--eh": d.envelope.height,
    "--ey": d.envelope.below,
    "--seal": d.seal.size,
    "--liftT": T.lift,
    "--liftE": bezier(d.card.lift, "cubic-bezier(0.55, 0.05, 0.25, 1)"),
    "--dropT": T.drop,
    "--dropE": bezier(d.card.drop, "cubic-bezier(0.5, 0, 0.3, 1)"),
    "--riseT": T.rise,
    "--riseAt": d.envelope.riseAt,
    "--riseE": bezier(d.envelope.rise, "cubic-bezier(0.2, 0.8, 0.25, 1)"),
    "--foldT": T.fold,
    "--foldE": bezier(d.envelope.fold, "cubic-bezier(0.5, 0, 0.25, 1)"),
    "--waxT": T.wax,
    "--turnT": T.turn,
  } as React.CSSProperties;

  /* The card goes in: one step after another, each when the last has
     had its time. */
  const run = (from: number) => {
    let t = from;
    later(t, () => setPhase("lift"));
    t += Math.max(T.lift, d.envelope.riseAt * T.lift + T.rise) + T.pause;
    later(t, () => setPhase("drop"));
    t += T.drop;
    later(t, () => setPhase("fold"));
    t += T.fold;
    later(t, () => setPhase("wax"));
    t += T.wax + T.hold;
    later(t, () => setPhase("squeeze"));
    t += T.turn;
    later(t, () => setPhase("sent"));
  };

  /* Into the workshop: the card turns to whichever side the tab works on. */
  const openShop = (k: ShopTab) => {
    setShop(k);
    pickTab(k === "stitch" ? "back" : "front");
  };
  /* The stamp on the card, changed in the workshop: it is the one in its
     place in the pack too, and a fresh print of it is pressed on. */
  const editStamp = (patch: Partial<XmasStamp>) => {
    setStamps((list) => list.map((o, i) => (i === stamp ? { ...o, stamp: { ...o.stamp, ...patch } } : o)));
    if (!("words" in patch)) setSeed((n) => n + 1);
    setStamped(true);
  };

  const pickTab = (t: Tab) => {
    setTab(t);
    setSel(null);
    if (t !== "envelope") setSide(t);
  };

  replayRef.current = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTab("front");
    setSide("front");
    setPhase("edit");
    later(450, () => run(0));
  };

  const send = () => {
    if (phase !== "edit") return;
    if (!message.trim()) {
      const was = tab;
      pickTab("back");
      setNudge((n) => n + 1);
      later(was === "back" ? 0 : 700, () => textRef.current?.focus({ preventScroll: true }));
      return;
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
    setSel(null);
    if (reduced()) {
      pickTab("front");
      setPhase("sent");
      return;
    }
    /* from the envelope, the card comes back first; from the back, it
       turns to its picture */
    const wait = tab === "envelope" ? 420 : side === "back" ? 700 : 0;
    pickTab("front");
    run(wait);
  };

  /* Sent: the card as a picture too, front and back, to share without a
     link. It is drawn as soon as the card is sealed, so that a tap can
     hand it straight to the share sheet (a phone won't open one for a tap
     that has had to wait). */
  const [shot, setShot] = useState<Blob | null>(null);
  const [saving, setSaving] = useState(false);
  const facesOf = () => {
    const [front, back] = Array.from(cardRef.current?.children ?? []) as HTMLElement[];
    return front && back ? { front, back } : null;
  };
  useEffect(() => {
    if (phase !== "sent") return;
    const f = facesOf();
    if (!f) return;
    let live = true;
    postcardPicture(f.front, f.back, edition.pictureDesk)
      .then((b) => live && setShot(b))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [phase, edition]);
  const savePicture = async () => {
    if (saving) return;
    const f = facesOf();
    let blob = shot;
    if (!blob && f) {
      setSaving(true);
      blob = await postcardPicture(f.front, f.back, edition.pictureDesk).catch(() => null);
      setSaving(false);
    }
    if (blob) await sharePicture(blob, to.trim() ? `Postcard for ${to.trim()}` : "Postcard");
  };

  /* Sent: the card as a link, for whoever it is for. */
  const [copied, setCopied] = useState<"" | "yes" | "show">("");
  const [link, setLink] = useState("");
  const copyLink = async () => {
    /* with none in hand, the last one stuck down goes first */
    const top: Placed | null = stamped ? { i: stamp, seed, at, k: stampScale, rot: stampRot } : (others[others.length - 1] ?? null);
    const rest = stamped ? others : others.slice(0, -1);
    const url = await linkFor({
      pic: pic === -1 ? edition.standIn : pic,
      stamp: top ? { ...stamps[top.i].stamp, seed: top.seed } : s,
      at: top?.at ?? at,
      stampScale: top?.k ?? stampScale,
      stampRot: top?.rot ?? stampRot,
      more: rest.map((o) => ({ stamp: { ...stamps[o.i].stamp, seed: o.seed }, at: o.at, scale: o.k, rot: o.rot })),
      message,
      to,
      greeting: greetOn ? greeting : "",
      greetThread,
      greetAt,
      greetScale,
      greetRot,
      greetLook,
      stamped: !!top, stitches, stitchMode, borderThread, deco, dither: dither && pic !== -1 }, edition.path);
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
      later(2200, () => setCopied((c) => (c === "yes" ? "" : c)));
    } catch {
      /* no clipboard: show the link to copy by hand */
      setCopied("show");
    }
  };

  const again = () => {
    setCopied("");
    setShot(null);
    setLink("");
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("edit");
    pickTab("front");
    setMessage("");
    setTo("");
    setStitches(new Map());
    setOthers([]);
  };

  const sewChart = (rows: string[]) => {
    const list = stitchesOf(rows, thread);
    const step = reduced() ? 0 : Math.min(22, 1300 / list.length);
    setStitches(new Map(list.map(([cell, t], i) => [cell, { t, delay: Math.round(i * step) }])));
  };

  const pickOwn = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    setOwn(URL.createObjectURL(file));
    setPic(-1);
  };

  /* The stamp: a drag moves it, a tap prints another of the same. */
  /* The stamps, as on day 19's sheet: pull a corner of one in the row
     and it peels off into your hand. Let it go on the card and it sticks
     there, kept whole on the card; let it go back over the row and it
     goes back into its place. The one on the card can be picked up the
     same way: carried, put somewhere else on the card, or put back. */
  const deskRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  type Carried = { i: number; seed: number; w: number; k: number; gx: number; gy: number; x: number; y: number; rot: number; pointerId: number; from: "sheet" | "card" };
  /* the one in hand, for the drop to read as it is now */
  const hand = useRef<Placed | null>(null);
  hand.current = stamped ? { i: stamp, seed, at, k: stampScale, rot: stampRot } : null;
  /* how many are on the card, the one in hand included */
  const onCard = others.length + (stamped ? 1 : 0);
  const [carry, setCarry] = useState<Carried | null>(null);
  const [peeled, setPeeled] = useState<number | null>(null);
  const refill = useRef(0);
  const press = useRef<{ i: number; id: number; grab: { x: number; y: number } } | null>(null);

  /* Where the stamp goes for its middle at (x, y) px on the card, moved
     in as far as it takes for all of it, at its size and turned as it
     is, to be on the card. As the top left of it unturned, in percent. */
  const stampAt = (x: number, y: number, k: number, rot: number, cr: { width: number; height: number }) => {
    const w = cr.width * 0.24;
    const h = (w * 380) / 300;
    const a = (rot * Math.PI) / 180;
    const ex = (k * (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)))) / 2;
    const ey = (k * (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)))) / 2;
    const cx = Math.min(cr.width - ex, Math.max(ex, x));
    const cy = Math.min(cr.height - ey, Math.max(ey, y));
    return { x: ((cx - w / 2) / cr.width) * 100, y: ((cy - h / 2) / cr.height) * 100 };
  };

  /* how wide a stamp is on the card, in px */
  const stampW = () => (cardRef.current?.getBoundingClientRect().width ?? 300) * 0.24;
  const local = (x: number, y: number) => {
    const r = deskRef.current?.getBoundingClientRect();
    return { x: x - (r?.left ?? 0), y: y - (r?.top ?? 0) };
  };

  const peelOff = (i: number, e: { clientX: number; clientY: number; pointerId: number; grab: { x: number; y: number } }, chipW: number) => {
    if (phase !== "edit" || onCard >= STAMPS_MAX) return;
    const w = stampW();
    const k = w / chipW;
    const p = local(e.clientX, e.clientY);
    window.clearTimeout(refill.current);
    setPeeled(i);
    setSel(null);
    setCarry({ i, seed: seed + 1, w, k: 1, gx: e.grab.x * k, gy: e.grab.y * k, x: p.x, y: p.y, rot: STAMP_ROT + (Math.random() - 0.5) * 12, pointerId: e.pointerId, from: "sheet" });
  };

  /* The one on the card: a press and a pull picks it up; a press alone
     prints another of the same. */
  const drag = useRef<{ x: number; y: number; moved: boolean; was: boolean } | null>(null);
  const stampDown = (e: React.PointerEvent) => {
    if (phase !== "edit" || e.button !== 0) return;
    e.preventDefault();
    drag.current = { x: e.clientX, y: e.clientY, moved: false, was: sel === "stamp" };
    setSel("stamp");
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const stampMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moved = true;
    const r = e.currentTarget.getBoundingClientRect();
    const w = stampW() * stampScale;
    const p = local(e.clientX, e.clientY);
    /* held where it was grabbed, as a share of its size */
    const gx = ((d.x - r.left) / r.width) * w;
    const gy = ((d.y - r.top) / r.height) * w * (380 / 300);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setStamped(false);
    setSel(null);
    setCarry({ i: stamp, seed, w, k: stampScale, gx, gy, x: p.x, y: p.y, rot: stampRot, pointerId: e.pointerId, from: "card" });
  };
  const stampUp = () => {
    /* a tap on the one already picked up prints another of it */
    if (drag.current && !drag.current.moved && drag.current.was) setSeed((n) => n + 1);
    drag.current = null;
  };

  /* One stuck down before: a tap takes it in hand (the one in hand is
     stuck down where it is); a pull picks it up to move or put back. */
  const odrag = useRef<{ x: number; y: number; n: number; moved: boolean } | null>(null);
  const takeUp = (n: number) => {
    const o = others[n];
    if (!o) return;
    setOthers((list) => {
      const next = list.filter((_, j) => j !== n);
      return stamped ? [...next, { i: stamp, seed, at, k: stampScale, rot: stampRot }] : next;
    });
    setStamp(o.i);
    setSeed(o.seed);
    setAt(o.at);
    setStampScale(o.k);
    setStampRot(o.rot);
    setStamped(true);
    setSel("stamp");
  };
  const otherDown = (n: number) => (e: React.PointerEvent) => {
    if (phase !== "edit" || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    odrag.current = { x: e.clientX, y: e.clientY, n, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const otherMove = (e: React.PointerEvent) => {
    const d = odrag.current;
    if (!d || d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moved = true;
    const o = others[d.n];
    if (!o) return;
    const r = e.currentTarget.getBoundingClientRect();
    const w = stampW() * o.k;
    const p = local(e.clientX, e.clientY);
    const gx = ((d.x - r.left) / r.width) * w;
    const gy = ((d.y - r.top) / r.height) * w * (380 / 300);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setOthers((list) => list.filter((_, j) => j !== d.n));
    setSel(null);
    setCarry({ i: o.i, seed: o.seed, w, k: o.k, gx, gy, x: p.x, y: p.y, rot: o.rot, pointerId: e.pointerId, from: "card" });
  };
  const otherUp = () => {
    const d = odrag.current;
    odrag.current = null;
    if (d && !d.moved) takeUp(d.n);
  };

  useEffect(() => {
    if (!carry) return;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== carry.pointerId) return;
      const p = local(e.clientX, e.clientY);
      setCarry((c) => (c ? { ...c, x: p.x, y: p.y } : c));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== carry.pointerId) return;
      const c = carry;
      setCarry(null);
      drag.current = null;
      const dr = deskRef.current?.getBoundingClientRect();
      const sr = sheetRef.current?.getBoundingClientRect();
      const cr = cardRef.current?.getBoundingClientRect();
      const h = (c.w * 380) / 300;
      /* where its middle is, on the screen */
      const mx = (dr?.left ?? 0) + c.x - c.gx + c.w / 2;
      const my = (dr?.top ?? 0) + c.y - c.gy + h / 2;
      if (sr && mx > sr.left && mx < sr.right && my > sr.top && my < sr.bottom) {
        /* back on the sheet, in its place */
        /* (one picked up off the card already left it when it was lifted) */
        setPeeled(null);
        return;
      }
      if (!cr) return;
      /* the one in hand stays where it is, under this one */
      const held = hand.current;
      if (held) setOthers((o) => [...o, held].slice(-(STAMPS_MAX - 1)));
      /* stuck down on the card, wholly on it: its middle kept far enough
         in for all of it, at its size */
      setStamp(c.i);
      setSeed(c.seed);
      setAt(stampAt(mx - cr.left, my - cr.top, c.k, c.rot, cr));
      setStampScale(c.k);
      setStampRot(c.rot);
      setStamped(true);
      setSel("stamp");
      refill.current = window.setTimeout(() => setPeeled(null), 380);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [carry]);
  useEffect(() => () => window.clearTimeout(refill.current), []);

  /* Made bigger, each is moved in as far as it takes to stay whole on the card. */
  const setStampTransform = (k: number, r: number) => {
    setStampScale(k);
    setStampRot(r);
    const cr = cardRef.current?.getBoundingClientRect();
    if (!cr) return;
    const w = cr.width * 0.24;
    const h = (w * 380) / 300;
    setAt((a) => stampAt((a.x / 100) * cr.width + w / 2, (a.y / 100) * cr.height + h / 2, k, r, cr));
  };
  const setGreetTransform = (k: number, r: number) => {
    setGreetScale(k);
    setGreetRot(r);
    requestAnimationFrame(() => {
      const el = cardRef.current?.querySelector<HTMLElement>(`.${styles.greeting}`);
      if (el) setGreetAt((g) => keepOn(el, g.x, g.y));
    });
  };

  /* A press anywhere but on the one picked up puts it down. */
  useEffect(() => {
    if (!sel) return;
    const off = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (t?.closest?.(`.${styles.stamp}, .${styles.greeting}`)) return;
      setSel(null);
    };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [sel]);

  /* The greeting moves the same way, kept whole on the card. */
  const gdrag = useRef<{ x: number; y: number; ax: number; ay: number } | null>(null);
  const keepOn = (el: HTMLElement, x: number, y: number) => {
    const card = cardRef.current;
    if (!card) return { x, y };
    const c = card.getBoundingClientRect();
    const g = el.getBoundingClientRect();
    const hw = Math.min(50, ((g.width / c.width) * 100) / 2 + 1);
    const hh = Math.min(50, ((g.height / c.height) * 100) / 2 + 1);
    return { x: Math.min(100 - hw, Math.max(hw, x)), y: Math.min(100 - hh, Math.max(hh, y)) };
  };
  const greetMove: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown: (e) => {
      if (phase !== "edit") return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setSel("greet");
      gdrag.current = { x: e.clientX, y: e.clientY, ax: greetAt.x, ay: greetAt.y };
    },
    onPointerMove: (e) => {
      const g = gdrag.current;
      const card = cardRef.current;
      if (!g || !card) return;
      const r = card.getBoundingClientRect();
      setGreetAt(keepOn(e.currentTarget, g.ax + ((e.clientX - g.x) / r.width) * 100, g.ay + ((e.clientY - g.y) / r.height) * 100));
    },
    onPointerUp: () => (gdrag.current = null),
    onPointerCancel: () => (gdrag.current = null),
    onFocus: () => setSel("greet"),
    onKeyDown: (e) => {
      if (transformKey(e, greetScale, greetRot, setGreetTransform)) return;
      const step = e.shiftKey ? 6 : 2;
      const k: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      const m = k[e.key];
      if (!m) return;
      e.preventDefault();
      setGreetAt(keepOn(e.currentTarget, greetAt.x + m[0], greetAt.y + m[1]));
    },
  };

  const name = to.trim();
  const busy = phase !== "edit";
  const patch = stitchMode !== "border";
  const border = stitchMode !== "patch";
  const back = backDoodle(deco, look);
  const setD = (k: keyof Deco, v: number) => setDeco((o) => ({ ...o, [k]: v }));

  return (
    <EditionContext.Provider value={edition}>
    <PaletteContext.Provider value={palette}>
    <div ref={deskRef} data-edition={edition.id} className={`${styles.desk} ${inter.variable} ${serif.variable} ${embedded ? styles.embedded : ""}`} style={colourVars}>
      <div className={styles.layout}>
      <div
        ref={stageRef}
        className={styles.stage}
        data-phase={phase}
        data-tab={tab}
        style={{ ...vars, ...envVars(deco, look), ["--cw" as string]: `${size.cw}px`, ["--sh" as string]: `${size.sh}px`, ...(size.pw ? { ["--pw" as string]: `${size.pw}px`, ["--pgap" as string]: `${size.gap}px`, ["--shift" as string]: `${size.shift}px` } : {}) }}
      >
        {size.cw > 0 && (
          <>
            <div className={`${styles.env} ${styles.envBack}`} aria-hidden="true" />

            <div className={styles.mover}>
              <div ref={cardRef} className={styles.card} data-side={side}>
                <div className={`${styles.face} ${styles.front}`} aria-hidden={side !== "front"} inert={side !== "front" || busy}>
                  <PictureView picture={picture} dither={dither} />
                  {greetOn && (
                    <Greeting text={greeting} color={palette.threads[greetThread]} at={greetAt} rot={greetRot} scale={greetScale} look={greetLook} move={greetMove}>
                      {sel === "greet" && !busy && <Guides scale={greetScale} rot={greetRot} onChange={setGreetTransform} below={greetAt.y < 18} />}
                    </Greeting>
                  )}
                  {others.map((o, n) => (
                    <button
                      key={`${n}-${o.i}-${o.seed}`}
                      type="button"
                      className={styles.stamp}
                      data-stamp
                      style={{ left: `${o.at.x}%`, top: `${o.at.y}%`, transform: `rotate(${o.rot}deg) scale(${o.k})` }}
                      onPointerDown={otherDown(n)}
                      onPointerMove={otherMove}
                      onPointerUp={otherUp}
                      onPointerCancel={() => (odrag.current = null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          takeUp(n);
                        }
                      }}
                      aria-label={`${stamps[o.i]?.name ?? "A"} stamp. Tap to pick it up, or drag it to move it or put it back in the pack.`}
                    >
                      {mounted && <ChristmasStamp scalloped stamp={{ ...stamps[o.i].stamp, seed: o.seed }} className={`${styles.stampArt} ${styles.stampStill}`} />}
                    </button>
                  ))}
                  {stamped && (
                    <button
                      type="button"
                      className={styles.stamp}
                      data-stamp
                      style={{ left: `${at.x}%`, top: `${at.y}%`, transform: `rotate(${stampRot}deg) scale(${stampScale})` }}
                      data-picked={sel === "stamp" || undefined}
                      onPointerDown={stampDown}
                      onPointerMove={stampMove}
                      onPointerUp={stampUp}
                      onPointerCancel={() => (drag.current = null)}
                      onFocus={() => setSel("stamp")}
                      onKeyDown={(e) => {
                        if (transformKey(e, stampScale, stampRot, setStampTransform)) return;
                        if (e.key === "Enter" || e.key === " ") setSeed((n) => n + 1);
                      }}
                      aria-label="The stamp. Drag to move it or put it back in the pack; drag a corner to size it and the top handle to turn it. Tap it again to print another."
                    >
                      {mounted && <ChristmasStamp scalloped key={`${stamp}-${seed}`} stamp={s} className={styles.stampArt} />}
                      {sel === "stamp" && !busy && <Guides scale={stampScale} rot={stampRot} onChange={setStampTransform} below={at.y < 12} />}
                    </button>
                  )}
                </div>

                <div className={`${styles.face} ${styles.back}`} aria-hidden={side !== "back"} inert={side !== "back" || busy}>
                  {border && <StitchBorder key={`${stitchMode}-${borderThread}`} thread={borderThread} />}
                  <textarea
                    key={nudge}
                    ref={textRef}
                    className={`${styles.message} ${nudge ? styles.nudge : ""}`}
                    data-message
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={180}
                    placeholder={edition.prompt}
                    aria-label="Your message"
                  />
                  <div className={styles.lower} data-lower>
                    {patch ? (
                      <CrossStitch stitches={stitches} thread={thread} onChange={setStitches} disabled={busy} />
                    ) : (
                      <span />
                    )}
                    <div className={styles.address}>
                      <label className={styles.toLabel} data-to-label>
                        To
                        <input
                          className={styles.to}
                          data-to
                          value={to}
                          onChange={(e) => setTo(e.target.value)}
                          maxLength={28}
                          placeholder="name"
                        />
                      </label>
                      <span className={styles.rule} data-rule />
                      <span className={styles.rule} data-rule />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className={`${styles.env} ${styles.pocket}`} aria-hidden="true">
              <svg viewBox={`0 0 ${EW} ${EH}`} preserveAspectRatio="none">
                <path d={`M0 0 L${EW / 2} ${EH / 2} L${EW} 0 V${EH} H0 Z`} fill="var(--envShade)" />
                <path d={`M0 ${EH} L92 82 M${EW} ${EH} L124 82`} stroke="rgba(40,25,10,.16)" strokeWidth=".8" fill="none" />
                <path d={`M0 0 L${EW / 2} ${EH / 2} L${EW} 0`} stroke="rgba(40,25,10,.18)" strokeWidth=".8" fill="none" />
                <g dangerouslySetInnerHTML={{ __html: strokesSvg(back.body, look) }} />
              </svg>
            </div>
            <div className={`${styles.env} ${styles.flap}`} aria-hidden="true">
              <span className={styles.flapOut}>
                <Doodle svg={strokesSvg(back.flap, look)} h={TIP} />
              </span>
              <span className={styles.flapIn} />
            </div>

            <div className={`${styles.env} ${styles.wax}`} aria-hidden="true">
              <WaxSeal deco={deco} className={styles.waxSeal} look={look} />
            </div>

            <div
              className={`${styles.env} ${styles.envFront} ${isAirmail(deco) ? styles.airmail : ""}`}
              aria-hidden={phase !== "sent"}
            >
              <EnvelopeFront deco={deco} name={name} look={look} />
            </div>


            {/* the stamp pack, beside the card: pull a corner of one */}
            <div
              ref={sheetRef}
              className={styles.pack}
              inert={tab !== "front" || busy}
              aria-hidden={tab !== "front" || busy}
              role="group"
              aria-label="A pack of stamps"
            >
              <span className={styles.packLabel} aria-hidden="true">
                Stamps
              </span>
              <div className={styles.packSheet}>
                    {stamps.map((o, i) => (
                      <div
                        key={o.name}
                        className={styles.stampChipWrap}
                        onPointerDown={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          press.current = { i, id: e.pointerId, grab: { x: e.clientX - r.left, y: e.clientY - r.top } };
                        }}
                        onPointerUp={() => (press.current = null)}
                        onPointerLeave={(e) => {
                          /* a quick pull that leaves the stamp before the
                             sheet has caught it still peels it off */
                          const pr = press.current;
                          press.current = null;
                          if (!pr || pr.id !== e.pointerId || pr.i !== i || e.buttons !== 1 || carry) return;
                          peelOff(i, { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, grab: pr.grab }, e.currentTarget.getBoundingClientRect().width);
                        }}
                      >
                        <PeelSheet
                          outline={perforated(XMAS_TUNE.press.hole, XMAS_TUNE.press.pitch)}
                          back="#f6f2e9"
                          gone={peeled === i}
                          onPeelOff={(e) => peelOff(i, e, sheetRef.current?.querySelector("button")?.getBoundingClientRect().width ?? 42)}
                        >
                          <button
                            type="button"
                            className={styles.stampChip}
                            aria-pressed={stamped && stamp === i}
                            aria-label={`${o.name} stamp. Tap to put it on the card, or peel it off and drop it where you like.`}
                            title={`${o.name}: tap, or pull a corner to peel it off`}
                            onClick={() => {
                              setStamp(i);
                              setSeed((n) => n + 1);
                              setStamped(true);
                              setSel("stamp");
                            }}
                            disabled={busy}
                          >
                            {mounted && <ChristmasStamp scalloped stamp={o.stamp} className={styles.stampChipArt} />}
                          </button>
                        </PeelSheet>
                      </div>
                    ))}
              </div>
            </div>

            <button
              type="button"
              className={styles.preview}
              onClick={() => setEnvTurned((t) => !t)}
              inert={tab !== "envelope" || busy}
              aria-label={envTurned ? "The front of the envelope. Tap to turn it over." : "The back of the envelope. Tap to turn it over."}
            >
              <EnvelopePreview deco={deco} name={name} front={envTurned} look={look} />
            </button>
          </>
        )}
      </div>

      <div className={styles.controls}>
        {phase === "sent" ? (
          <div className={styles.done}>
            <p className={styles.doneLine}>Sealed{name ? ` for ${name}` : ""}. Send them the link.</p>
            <button type="button" className={styles.primary} onClick={copyLink}>
              {copied === "yes" ? "Link copied" : "Copy link for a friend"}
            </button>
            {copied === "show" && (
              <input
                className={styles.linkBox}
                readOnly
                value={link}
                aria-label="The postcard's link"
                onFocus={(e) => e.currentTarget.select()}
                autoFocus
              />
            )}
            {pic === -1 && (
              <p className={styles.hint}>{edition.ownNote}</p>
            )}
            <button type="button" className={styles.secondary} onClick={savePicture} disabled={saving}>
              {saving ? "Making the picture…" : "Save as a picture"}
            </button>
            <button type="button" className={styles.secondary} onClick={again}>
              Write another
            </button>
          </div>
        ) : (
          <>
            {shop ? (
              <Workshop
                tab={shop}
                onTab={openShop}
                onClose={() => setShop(null)}
                busy={busy}
                palette={palette}
                greeting={greeting}
                onGreeting={setGreeting}
                greetOn={greetOn}
                onGreetOn={setGreetOn}
                greetThread={greetThread}
                onGreetThread={setGreetThread}
                look={greetLook}
                onLook={setGreetLook}
                greetMax={LIMITS.greeting}
                stitches={stitches}
                onStitches={setStitches}
                thread={thread}
                onThread={setThread}
                mirror={mirror}
                onMirror={setMirror}
                stitchMode={stitchMode}
                onStitchMode={setStitchMode}
                borderThread={borderThread}
                onBorderThread={setBorderThread}
                onChart={sewChart}
                stamp={s}
                onStamp={editStamp}
              />
            ) : (
            <>
            <div className={styles.sides} role="tablist" aria-label="What to work on">
              {(["front", "back", "envelope"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={tab === k}
                  className={styles.sideTab}
                  onClick={() => pickTab(k)}
                  disabled={busy}
                >
                  {k === "front" ? "Front" : k === "back" ? "Back" : "Envelope"}
                </button>
              ))}
              <span className={styles.sidePill} data-side={tab} aria-hidden="true" />
            </div>

            {tab === "envelope" ? (
              <>
                <Row label="Paper">
                  {edition.papers.map((i) => [PAPERS[i], i] as const).map(([p, i]) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`${styles.swatch} ${styles.paperSwatch}`}
                      aria-pressed={deco.paper === i}
                      aria-label={`${p.name} paper`}
                      title={p.name}
                      style={{ ["--thread" as string]: look.papers[i] }}
                      onClick={() => setD("paper", i)}
                    />
                  ))}
                </Row>
                <Row label="Doodle">
                  {edition.doodles.map((i) => [DOODLES[i], i] as const).map(([o, i]) => (
                    <button
                      key={o.id}
                      type="button"
                      className={styles.chip}
                      aria-pressed={deco.doodle === i}
                      onClick={() => setD("doodle", i)}
                    >
                      {o.name}
                    </button>
                  ))}
                </Row>
                <Row label="Pen">
                  {edition.pens.map((i) => [PENS[i], i] as const).map(([o, i]) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`${styles.swatch} ${styles.swatchSmall} ${styles.penSwatch}`}
                      aria-pressed={deco.pen === i}
                      aria-label={`${o.name} pen`}
                      title={o.name}
                      style={{
                        ["--thread" as string]:
                          look.pens[i].length > 1
                            ? `conic-gradient(${look.pens[i].join(", ")}, ${look.pens[i][0]})`
                            : look.pens[i][0],
                      }}
                      onClick={() => setD("pen", i)}
                      disabled={DOODLES[deco.doodle].id === "airmail" || DOODLES[deco.doodle].id === "none"}
                    />
                  ))}
                </Row>
                <Row label="Wax">
                  {edition.seals.map((i) => [SEALS[i], i] as const).map(([o, i]) => (
                    <button
                      key={o.wax}
                      type="button"
                      className={`${styles.chip} ${styles.waxChip}`}
                      aria-pressed={deco.seal === i}
                      aria-label={`${o.name} wax`}
                      title={o.name}
                      onClick={() => setD("seal", i)}
                    >
                      <WaxSeal deco={{ ...deco, seal: i }} className={styles.waxChipArt} look={look} />
                    </button>
                  ))}
                  {edition.motifs.map((i) => [SEAL_MOTIFS[i], i] as const).map(([m, i]) => (
                    <button
                      key={m}
                      type="button"
                      className={styles.chip}
                      aria-pressed={deco.motif === i}
                      aria-label={`${m === "initial" ? "The year" : m} pressed into the wax`}
                      onClick={() => setD("motif", i)}
                    >
                      {m === "initial" ? "’27" : m === "snowflake" ? "Snow" : m[0].toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                </Row>
                <p className={styles.hint}>Tap the envelope to turn it over.</p>
              </>
            ) : tab === "front" ? (
              <>
                <Row label="Picture">
                  {edition.pictures.map((i) => [PICTURES[i], i] as const).map(([p, i]) => (
                    <button
                      key={p.id}
                      type="button"
                      className={styles.thumb}
                      aria-pressed={pic === i}
                      aria-label={p.name}
                      title={p.name}
                      onClick={() => setPic(i)}
                      disabled={busy}
                    >
                      <PictureView picture={p} small />
                    </button>
                  ))}
                  <label className={`${styles.thumb} ${styles.upload}`} aria-pressed={pic === -1} title="Your own photo">
                    {own ? <PictureView picture={{ id: "own", name: "", src: own }} small /> : <span aria-hidden="true">+</span>}
                    <input
                      type="file"
                      accept="image/*"
                      className={styles.file}
                      aria-label="Use your own photo"
                      onChange={(e) => pickOwn(e.target.files?.[0])}
                      disabled={busy}
                    />
                  </label>
                </Row>
              </>
            ) : (
              <>
                <Row label="Stitch">
                  {(["patch", "border", "both"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={styles.chip}
                      aria-pressed={stitchMode === m}
                      onClick={() => setStitchMode(m)}
                      disabled={busy}
                    >
                      {m === "patch" ? "Patch" : m === "border" ? "Border" : "Both"}
                    </button>
                  ))}
                </Row>
                {patch && (
                  <>
                    <Row label="Pattern">
                      <ChartTiles
                        thread={thread}
                        palette={palette}
                        busy={busy}
                        onChart={sewChart}
                        canClear={stitches.size > 0}
                        onClear={() => setStitches(new Map())}
                      />
                    </Row>
                    <Row label="Thread">
                      {edition.threads.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={`${styles.swatch} ${styles.swatchSmall}`}
                          aria-pressed={thread === t}
                          aria-label={`${THREADS[t].name} thread for the patch`}
                          title={THREADS[t].name}
                          style={{ ["--thread" as string]: palette.threads[t] }}
                          onClick={() => setThread(t)}
                          disabled={busy}
                        />
                      ))}
                    </Row>
                  </>
                )}
                {border && (
                  <Row label="Border">
                    {edition.borderThreads.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`${styles.swatch} ${styles.swatchSmall}`}
                        aria-pressed={borderThread === t}
                        aria-label={`${THREADS[t].name} thread for the border`}
                        title={THREADS[t].name}
                        style={{ ["--thread" as string]: palette.threads[t] }}
                        onClick={() => setBorderThread(t)}
                        disabled={busy}
                      />
                    ))}
                  </Row>
                )}
                {patch && <p className={styles.hint}>Pick a pattern, or drag over the cloth to stitch your own. Start on a stitch to unpick.</p>}
              </>
            )}
            </>
            )}

            <button type="button" className={styles.primary} onClick={send} disabled={busy}>
              Send it
            </button>
          </>
        )}
      </div>
      </div>

      {/* a stamp in the hand */}
      {carry && mounted && (
        <div
          className={styles.carried}
          style={{
            width: carry.w,
            left: carry.x - carry.gx,
            top: carry.y - carry.gy,
            transform: `rotate(${carry.rot}deg)`,
            transformOrigin: `${carry.gx}px ${carry.gy}px`,
          }}
          aria-hidden="true"
        >
          <ChristmasStamp scalloped stamp={{ ...stamps[carry.i].stamp, seed: carry.seed }} className={styles.stampChipArt} />
        </div>
      )}
    </div>
    </PaletteContext.Provider>
    </EditionContext.Provider>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <div className={styles.chips}>{children}</div>
    </div>
  );
}

/** The front's picture, at full size on the card or as a thumbnail. */
export function PictureView({
  picture,
  small,
  dither,
}: {
  picture: Picture;
  small?: boolean;
  /** Shown as dots that move under a finger. */
  dither?: boolean;
}) {
  if (dither && picture.src) {
    return (
      <div className={`${styles.pic} ${styles.dots}`}>
        <Dither src={picture.src} at={picture.at} cols={small ? 22 : 56} live={!small} />
      </div>
    );
  }
  return (
    <div className={styles.pic}>
      {picture.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={small ? (picture.thumb ?? picture.src) : picture.src} alt="" className={styles.photo} style={{ objectPosition: picture.at }} draggable={false} />
      )}
    </div>
  );
}
