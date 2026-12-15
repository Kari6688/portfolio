"use client";

import { useDialKit } from "dialkit";
import { useEffect, useRef, useState } from "react";
import Seal from "@/components/letter/Seal";
import { decodeXmas, type XmasStamp } from "@/components/postage/christmas";
import ChristmasStamp from "@/components/postage/ChristmasStamp";
import Postmark from "@/components/postage/Postmark";
import { LIMITS, linkFor } from "./code";
import CrossStitch, { type Stitches } from "./CrossStitch";
import Greeting from "./Greeting";
import { CHARTS, PICTURES, STAMPS, stitchesOf, THREADS, threadIds, type Picture, type Thread } from "./kit";
import styles from "./postcard.module.css";

type Side = "front" | "back";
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
 * Day 20 — a Christmas postcard you make yourself.
 *
 * The front is a picture and a stamp: pick one of a few, or your own
 * photo, and pick one of day 19's Christmas stamps, which lands with a
 * press and can be dragged where you want it. Across the bottom, a few
 * words of greeting are cross-stitched in day 16's letters as you type. Turn the card over and
 * the back is a message and a patch of aida to cross-stitch on, by
 * dragging over it or by sewing out a chart. Send it, and it goes into
 * an envelope that seals itself and turns over to show who it is for.
 *
 * Nothing leaves the page: a photo of your own is read where it is.
 */
export default function PostcardDesk({ embedded = false }: { embedded?: boolean }) {
  const [side, setSide] = useState<Side>("front");
  const [phase, setPhase] = useState<Phase>("edit");

  const [pic, setPic] = useState(0);
  const [own, setOwn] = useState<string | null>(null);
  const [stamps, setStamps] = useState(STAMPS);
  const [stamp, setStamp] = useState(0);
  const [seed, setSeed] = useState(STAMPS[0].stamp.seed);
  const [at, setAt] = useState({ x: 70, y: 4 });
  const [greeting, setGreeting] = useState("Merry & bright");
  const [greetThread, setGreetThread] = useState<Thread>("red");

  const [message, setMessage] = useState("");
  const [to, setTo] = useState("");
  const [thread, setThread] = useState<Thread>("red");
  const [stitches, setStitches] = useState<Stitches>(() => new Map());
  const [nudge, setNudge] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);
  const [size, setSize] = useState({ cw: 0, sh: 0 });
  /* Stamps are drawn after hydration: their slip is a sine of the seed,
     which the server and the browser round a hair differently. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  /* A stamp made on day 19 comes along in its link, as ?s=, and is the
     one on the card to start with. */
  useEffect(() => {
    const mine = decodeXmas(new URLSearchParams(window.location.search).get("s"));
    if (!mine) return;
    setStamps([{ name: "Yours", stamp: { ...mine, mark: false } }, ...STAMPS]);
    setSeed(mine.seed);
  }, []);

  /* The card is as big as the stage lets a 5:7 card be, with room left
     round it for the envelope to come up under it. */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize({ cw: Math.max(160, Math.min(width * 0.9, (height * 0.92) / 1.4, 420)), sh: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => () => void (own && URL.revokeObjectURL(own)), [own]);

  const picture: Picture = pic === -1 ? { id: "own", name: "Your photo", src: own ?? undefined, at: "50% 50%" } : PICTURES[pic];
  const s: XmasStamp = { ...stamps[stamp].stamp, seed };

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
  const vars = {
    "--k": d.card.scale,
    "--lift": d.card.above,
    "--drop": d.card.inside,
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

  replayRef.current = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSide("front");
    setPhase("edit");
    later(450, () => run(0));
  };

  const send = () => {
    if (phase !== "edit") return;
    if (!message.trim()) {
      setSide("back");
      setNudge((n) => n + 1);
      later(side === "back" ? 0 : 700, () => textRef.current?.focus({ preventScroll: true }));
      return;
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (reduced()) {
      setSide("front");
      setPhase("sent");
      return;
    }
    setSide("front");
    run(side === "back" ? 700 : 0);
  };

  /* Sent: the card as a link, for whoever it is for. */
  const [copied, setCopied] = useState<"" | "yes" | "show">("");
  const [link, setLink] = useState("");
  const copyLink = async () => {
    const url = await linkFor({ pic: Math.max(0, pic), stamp: s, at, message, to, greeting, greetThread, stitches });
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
    setLink("");
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("edit");
    setSide("front");
    setMessage("");
    setTo("");
    setStitches(new Map());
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
  const drag = useRef<{ x: number; y: number; ax: number; ay: number; moved: boolean } | null>(null);
  const stampDown = (e: React.PointerEvent) => {
    if (phase !== "edit") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ax: at.x, ay: at.y, moved: false };
  };
  const stampMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const card = cardRef.current;
    if (!d || !card) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    const r = card.getBoundingClientRect();
    setAt({
      x: Math.min(76, Math.max(0, d.ax + (dx / r.width) * 100)),
      y: Math.min(78, Math.max(0, d.ay + (dy / r.height) * 100)),
    });
  };
  const stampUp = () => {
    if (drag.current && !drag.current.moved) setSeed((n) => n + 1);
    drag.current = null;
  };

  const name = to.trim();
  const busy = phase !== "edit";

  return (
    <div className={`${styles.desk} ${embedded ? styles.embedded : ""}`}>
      <div className={styles.layout}>
      <div
        ref={stageRef}
        className={styles.stage}
        data-phase={phase}
        style={{ ...vars, ["--cw" as string]: `${size.cw}px`, ["--sh" as string]: `${size.sh}px` }}
      >
        {size.cw > 0 && (
          <>
            <div className={`${styles.env} ${styles.envBack}`} aria-hidden="true" />

            <div className={styles.mover}>
              <div ref={cardRef} className={styles.card} data-side={side}>
                <div className={`${styles.face} ${styles.front}`} aria-hidden={side !== "front"} inert={side !== "front" || busy}>
                  <PictureView picture={picture} plain={!!greeting.trim()} />
                  <Greeting text={greeting} color={THREADS[greetThread].color} />
                  <button
                    type="button"
                    className={styles.stamp}
                    style={{ left: `${at.x}%`, top: `${at.y}%` }}
                    onPointerDown={stampDown}
                    onPointerMove={stampMove}
                    onPointerUp={stampUp}
                    onPointerCancel={() => (drag.current = null)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSeed((n) => n + 1)}
                    aria-label="The stamp. Drag to move it, tap to print another."
                  >
                    {mounted && <ChristmasStamp key={`${stamp}-${seed}`} stamp={s} className={styles.stampArt} />}
                  </button>
                </div>

                <div className={`${styles.face} ${styles.back}`} aria-hidden={side !== "back"} inert={side !== "back" || busy}>
                  <div className={styles.postcardWord}>Post card</div>
                  <textarea
                    key={nudge}
                    ref={textRef}
                    className={`${styles.message} ${nudge ? styles.nudge : ""}`}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={180}
                    placeholder="Write something warm…"
                    aria-label="Your message"
                  />
                  <div className={styles.lower}>
                    <CrossStitch stitches={stitches} thread={thread} onChange={setStitches} disabled={busy} />
                    <div className={styles.address}>
                      <label className={styles.toLabel}>
                        To
                        <input
                          className={styles.to}
                          value={to}
                          onChange={(e) => setTo(e.target.value)}
                          maxLength={28}
                          placeholder="who it's for"
                        />
                      </label>
                      <span className={styles.rule} />
                      <span className={styles.rule} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className={`${styles.env} ${styles.pocket}`} aria-hidden="true">
              <svg viewBox="0 0 108 80" preserveAspectRatio="none">
                <path d="M0 0 L54 40 L108 0 V80 H0 Z" fill="#efe5d2" />
                <path d="M0 80 L46 41 M108 80 L62 41" stroke="rgba(90,65,30,.16)" strokeWidth=".5" fill="none" />
                <path d="M0 0 L54 40 L108 0" stroke="rgba(90,65,30,.18)" strokeWidth=".5" fill="none" />
              </svg>
            </div>
            <div className={`${styles.env} ${styles.flap}`} aria-hidden="true">
              <span className={styles.flapOut} />
              <span className={styles.flapIn} />
            </div>

            <div className={`${styles.env} ${styles.wax}`} aria-hidden="true">
              <Seal wax="cranberry" motif="holly" initial="" pour={0.85} seed={7} pressed className={styles.waxSeal} />
            </div>

            <div className={`${styles.env} ${styles.envFront}`} aria-hidden={phase !== "sent"}>
              <Postmark className={styles.postmark} />
              <div className={styles.envTo}>
                <span className={styles.envToWord}>To</span>
                <span className={styles.envName}>{name || "someone dear"}</span>
                <span className={styles.rule} />
                <span className={styles.rule} />
              </div>
            </div>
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
              <p className={styles.hint}>Your own photo stays with you, so the link carries the snowy street instead.</p>
            )}
            <button type="button" className={styles.secondary} onClick={again}>
              Write another
            </button>
          </div>
        ) : (
          <>
            <div className={styles.sides} role="tablist" aria-label="Side of the card">
              {(["front", "back"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={side === k}
                  className={styles.sideTab}
                  onClick={() => setSide(k)}
                  disabled={busy}
                >
                  {k === "front" ? "Front" : "Back"}
                </button>
              ))}
              <span className={styles.sidePill} data-side={side} aria-hidden="true" />
            </div>

            {side === "front" ? (
              <>
                <Row label="Picture">
                  {PICTURES.map((p, i) => (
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
                <Row label="Stamp">
                  {stamps.map((o, i) => (
                    <button
                      key={o.name}
                      type="button"
                      className={styles.stampChip}
                      aria-pressed={stamp === i}
                      aria-label={`${o.name} stamp`}
                      title={o.name}
                      onClick={() => {
                        setStamp(i);
                        setSeed((n) => n + 1);
                      }}
                      disabled={busy}
                    >
                      {mounted && (
                        <ChristmasStamp stamp={o.stamp} className={styles.stampChipArt} />
                      )}
                    </button>
                  ))}
                </Row>
                <Row label="Greeting">
                  <input
                    className={styles.greetInput}
                    value={greeting}
                    onChange={(e) => setGreeting(e.target.value)}
                    maxLength={LIMITS.greeting}
                    placeholder="A few words to stitch"
                    aria-label="Greeting, stitched on the front"
                    disabled={busy}
                  />
                  {threadIds.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`${styles.swatch} ${styles.swatchSmall}`}
                      aria-pressed={greetThread === t}
                      aria-label={`${THREADS[t].name} thread for the greeting`}
                      title={THREADS[t].name}
                      style={{ ["--thread" as string]: THREADS[t].color }}
                      onClick={() => setGreetThread(t)}
                      disabled={busy}
                    />
                  ))}
                </Row>
                <p className={styles.hint}>Drag the stamp to move it. Tap it for another print.</p>
              </>
            ) : (
              <>
                <Row label="Thread">
                  {threadIds.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={styles.swatch}
                      aria-pressed={thread === t}
                      aria-label={`${THREADS[t].name} thread`}
                      title={THREADS[t].name}
                      style={{ ["--thread" as string]: THREADS[t].color }}
                      onClick={() => setThread(t)}
                      disabled={busy}
                    />
                  ))}
                </Row>
                <Row label="Chart">
                  {CHARTS.map((c) => (
                    <button key={c.id} type="button" className={styles.chip} onClick={() => sewChart(c.rows)} disabled={busy}>
                      {c.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`${styles.chip} ${styles.chipQuiet}`}
                    onClick={() => setStitches(new Map())}
                    disabled={busy || stitches.size === 0}
                  >
                    Unpick
                  </button>
                </Row>
                <p className={styles.hint}>Drag over the cloth to stitch. Start on a stitch to unpick.</p>
              </>
            )}

            <button type="button" className={styles.primary} onClick={send} disabled={busy}>
              Send it
            </button>
          </>
        )}
      </div>
      </div>
    </div>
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
export function PictureView({ picture, small, plain }: { picture: Picture; small?: boolean; plain?: boolean }) {
  /* A stitched greeting takes the place of the printed one. */
  const words = !small && !plain;
  if (picture.printed === "fawns") {
    return (
      <div className={`${styles.pic} ${styles.fawns}`}>
        {words && (
          <span className={`${styles.greet} ${styles.greetLeft}`}>
            Merry
            <br />
            Christmas
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/globe/fawns.webp" alt="" className={styles.fawnsArt} draggable={false} />
        <span className={styles.drift} />
      </div>
    );
  }
  if (picture.printed === "bauble") {
    return (
      <div className={`${styles.pic} ${styles.bauble}`}>
        <span className={styles.baubleArt} />
        {words && <span className={`${styles.greet} ${styles.greetLow}`}>Season&rsquo;s greetings</span>}
      </div>
    );
  }
  return (
    <div className={styles.pic}>
      {picture.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture.src} alt="" className={styles.photo} style={{ objectPosition: picture.at }} draggable={false} />
      )}
    </div>
  );
}
