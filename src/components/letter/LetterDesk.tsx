"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import PostageStamp from "@/components/postage/PostageStamp";
import StampMaker from "@/components/postage/StampMaker";
import { borders, inks, motifs } from "@/components/postage/art";
import type { StampSettings } from "@/components/postage/defaults";
import {
  BACKS,
  backIds,
  decode,
  encode,
  envelopeStamp,
  FACES,
  faceIds,
  INKS,
  inkIds,
  TYPE_SIZE,
  LIMITS,
  MOTIFS,
  STITCHES,
  stitchIds,
  THREADS,
  threadIds,
  WAXES,
  waxIds,
  type BackKind,
  type Face,
  type InkId,
  type Letter,
  type Piece,
  type Motif,
  type StitchId,
  type Thread,
  type Wax,
} from "./code";
import {
  backArt,
  expireAt,
  expiresOn,
  fromNow,
  LASTS,
  type Lasts,
  longDay,
  openAt,
  opensOn,
  pictureToAscii,
  shortDay,
  untilParts,
  WHEN,
  ymd,
  addDays,
  type When,
} from "./kit";
import Seal, { MotifArt } from "./Seal";
import Sheet from "./Sheet";
import Stitch from "./Stitch";
import { STICKERS, STICKER_NAME, StickerArt, type StickerId } from "./stickers";
import styles from "./letter.module.css";

/*
 * The two ends of one letter.
 *
 *   write → folding → seal → sealed            (the sender)
 *   front → back → opening → read              (the recipient, #<letter>)
 *
 * The front is where a letter waits: until its day it shows the stamp,
 * the postmark and a countdown, and cannot be turned over.
 */
type Mode = "loading" | "write" | "folding" | "seal" | "sealed" | "front" | "back" | "opening" | "read" | "lost";
type Tab = "stamp" | "sticker" | "stitch" | "type" | "back" | "when";

const TABS: { id: Tab; label: string }[] = [
  { id: "stamp", label: "Stamps" },
  { id: "sticker", label: "Stickers" },
  { id: "stitch", label: "Stitch" },
  { id: "type", label: "Type" },
  { id: "back", label: "Back" },
  { id: "when", label: "When" },
];

/* ms of holding to pour a full seal, and to break one. */
const POUR_MS = 1500;
const BREAK_MS = 750;
/* Below this the stamp has nothing to bite into. */
const ENOUGH = 0.35;

const MOTIF_NAME: Record<Motif, string> = {
  holly: "Holly",
  star: "Star",
  snowflake: "Snowflake",
  initial: "Initial",
};

const after = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reduced = () =>
  typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const faceStyle = (face: Face) =>
  ({ ["--face" as string]: FACES[face].css, ["--face-scale" as string]: FACES[face].scale }) as React.CSSProperties;

/** Ticks once a second while something on screen is counting. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/**
 * Dec 10 — a letter to someone you love, made from the week's pieces.
 *
 * Write it, then make it yours: a stamp from the stamp maker, a stitched
 * border, a typeface, and a picture on the back drawn in type. Choose
 * when it can be opened and how long the link lasts. Fold it into the
 * envelope and press a wax seal on it. What comes out is a link: the
 * person who opens it gets the envelope, waits for its day if it has one,
 * breaks the seal, and can write one back.
 */
export default function LetterDesk() {
  const [mode, setMode] = useState<Mode>("loading");
  const [tab, setTab] = useState<Tab>("stamp");

  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [from, setFrom] = useState("");
  const [face, setFace] = useState<Face>("editorial");
  const [scale, setScale] = useState(1);
  const [ink, setInk] = useState<InkId>("ink");
  /* The stamp maker's current print, which goes on the letter when asked. */
  const [stamp, setStamp] = useState<StampSettings>({ b: 0, m: 0, k: 1, seed: 1 });
  const [pieces, setPieces] = useState<Piece[]>([
    { t: "stamp", stamp: { b: 0, m: 0, k: 1, seed: 1 }, x: 0.85, y: 0.2, r: 3, s: 1 },
  ]);
  const [stickerColor, setStickerColor] = useState<Thread>("red");
  const [stitch, setStitch] = useState<StitchId>("running");
  const [drawP, setDrawP] = useState<StitchId>("running");
  const [drawing, setDrawing] = useState(true);
  const [thread, setThread] = useState<Thread>("red");
  const [backKind, setBackKind] = useState<BackKind>("pine");
  const [picture, setPicture] = useState("");
  const [when, setWhen] = useState<When>("christmas");
  const [custom, setCustom] = useState("");
  const [lasts, setLasts] = useState<Lasts>("holidays");
  const [wax, setWax] = useState<Wax>("cranberry");
  const [motif, setMotif] = useState<Motif>("holly");
  const [seed, setSeed] = useState(1);

  /* The pour, 0 to 1, and whether the stamp has come down on it. */
  const [pour, setPour] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [stamping, setStamping] = useState(false);

  /* The receiving end. */
  const [strain, setStrain] = useState(0);
  const [received, setReceived] = useState<Letter | null>(null);
  /* The sender looking at their own letter as it will arrive. */
  const [peek, setPeek] = useState(false);
  const [skipAhead, setSkipAhead] = useState(false);
  const [turned, setTurned] = useState(false);

  const [sent, setSent] = useState<Letter | null>(null);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const hold = useRef<{ raf: number; t0: number; from: number } | null>(null);

  /* Which end of the letter this is, read off the fragment. */
  useEffect(() => {
    const read = async () => {
      const code = location.hash.slice(1);
      if (!code) {
        setSeed(Math.floor(Math.random() * 100000));
        const first = Math.floor(Math.random() * 900) + 1;
        setStamp((s) => ({ ...s, seed: first }));
        setPieces((ps) => ps.map((p) => (p.t === "stamp" ? { ...p, stamp: { ...p.stamp, seed: first } } : p)));
        setMode("write");
        return;
      }
      const l = await decode(code);
      if (!l) {
        setMode("lost");
        return;
      }
      setReceived(l);
      setStrain(0);
      setTurned(false);
      setMode("front");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const initial = (from.trim()[0] ?? "").toUpperCase();
  const opens = opensOn(when, custom);
  const expires = expiresOn(opens, lasts);

  const draft: Letter = useMemo(
    () => ({
      to: to.trim(),
      body: body.trim(),
      from: from.trim(),
      face,
      scale,
      ink,
      stitch: { p: stitch, c: thread },
      pieces,
      back: { kind: backKind, seed, art: picture },
      wax,
      motif,
      size: Math.max(0.5, pour),
      seed,
      opens,
      expires,
    }),
    [to, body, from, face, scale, ink, pieces, stitch, thread, backKind, picture, wax, motif, pour, seed, opens, expires],
  );

  const add = (p: Piece) => {
    if (pieces.length >= LIMITS.pieces) return;
    setPieces([...pieces, p]);
  };

  const addSticker = (id: StickerId) =>
    add({
      t: "sticker",
      id,
      c: stickerColor,
      x: 0.2 + Math.random() * 0.6,
      y: 0.25 + Math.random() * 0.5,
      r: Math.round(Math.random() * 30 - 15),
      s: 1,
    });

  const fold = async () => {
    if (!body.trim()) return;
    setMode("folding");
    await after(reduced() ? 0 : 1100);
    setMode("seal");
  };

  const stop = () => {
    if (hold.current) cancelAnimationFrame(hold.current.raf);
    hold.current = null;
  };

  /* ---------------------------------------------------- the sender's seal */

  const press = useCallback(
    async (amount: number) => {
      setStamping(true);
      await after(reduced() ? 0 : 260);
      setPressed(true);
      await after(reduced() ? 0 : 420);
      setStamping(false);
      const letter: Letter = { ...draft, size: Math.max(0.5, amount) };
      const code = await encode(letter);
      const st = envelopeStamp(letter);
      const s = st ? `${st.b}${st.m}${st.k}` : "010";
      /* The query is what the server sees, for the link preview: the
         stamp and the day, never the words. */
      setLink(`${location.origin}/letter?s=${s}${letter.opens ? `&o=${letter.opens}` : ""}#${code}`);
      setSent(letter);
      await after(reduced() ? 0 : 450);
      setMode("sealed");
    },
    [draft],
  );

  const startPour = (e: React.PointerEvent) => {
    if (mode !== "seal" || pressed || stamping) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const h = { raf: 0, t0: performance.now(), from: pour };
    hold.current = h;
    const tick = (now: number) => {
      /* Fast at first and slowing, the way a stick of wax gives up less
         the more of it has melted. */
      const t = Math.min(1, h.from + (now - h.t0) / POUR_MS);
      const p = 1 - Math.pow(1 - t, 1.6);
      setPour(p);
      if (t < 1) h.raf = requestAnimationFrame(tick);
    };
    h.raf = requestAnimationFrame(tick);
  };

  const endPour = () => {
    if (!hold.current || mode !== "seal") return;
    stop();
    if (pour >= ENOUGH) press(pour);
  };

  /* ---------------------------------------------- the recipient's seal */

  const open = useCallback(async () => {
    setStrain(1);
    setMode("opening");
    await after(reduced() ? 0 : 1500);
    setMode("read");
  }, []);

  const startBreak = (e: React.PointerEvent) => {
    if (mode !== "back") return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const h = { raf: 0, t0: performance.now(), from: strain };
    hold.current = h;
    const tick = (now: number) => {
      const s = Math.min(1, h.from + (now - h.t0) / BREAK_MS);
      setStrain(s);
      if (s >= 1) {
        hold.current = null;
        open();
        return;
      }
      h.raf = requestAnimationFrame(tick);
    };
    h.raf = requestAnimationFrame(tick);
  };

  /* Let go early and the wax settles back, rather than staying half-broken. */
  const endBreak = () => {
    if (!hold.current || mode !== "back") return;
    stop();
    setStrain(0);
  };

  useEffect(() => stop, []);

  const keyed = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (mode === "seal" && !pressed) {
      setPour(0.8);
      press(0.8);
    } else if (mode === "back") open();
  };

  const send = async () => {
    if (!sent) return;
    const who = sent.to ? `A letter for ${sent.to}` : "A letter for you";
    const text = `${who}. ${sent.opens ? `Open it on ${longDay(sent.opens)}.` : "Open it whenever you like."} The link works until ${longDay(sent.expires)}.`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: who, text, url: link });
        return;
      } catch {
        /* Dismissed, or refused: the copy below still works. */
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const restart = (replyTo = "") => {
    history.replaceState(null, "", "/letter");
    setTo(replyTo);
    setBody("");
    setFrom("");
    setPour(0);
    setPressed(false);
    setLink("");
    setSent(null);
    setReceived(null);
    setPeek(false);
    setSkipAhead(false);
    setTurned(false);
    setStrain(0);
    setSeed(Math.floor(Math.random() * 100000));
    setMode("write");
  };

  const preview = () => {
    if (!sent) return;
    setReceived(sent);
    setPeek(true);
    setSkipAhead(false);
    setTurned(false);
    setStrain(0);
    setMode("front");
    scrollTo({ top: 0 });
  };

  const backToSender = () => {
    setReceived(null);
    setPeek(false);
    setMode("sealed");
  };

  const onPicture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPicture(await pictureToAscii(file));
      setBackKind("picture");
    } catch {}
  };

  /* -------------------------------------------------------------- view */

  const letter = received ?? sent ?? draft;
  const receiving = mode === "front" || mode === "back" || mode === "opening" || mode === "read";
  const now = useNow(mode === "front" || mode === "sealed");
  const locked = receiving && !skipAhead && openAt(letter.opens) > now;
  const expired = receiving && !peek && expireAt(letter.expires) <= now;
  const sealInitial = (letter.from[0] ?? "").toUpperCase();
  const art = backArt(letter.back.kind, letter.back.seed, letter.back.art);

  return (
    <div className={styles.desk} data-mode={mode}>
      <header className={styles.head}>
        <BackLink href="/31" />
        <span className={`${styles.day} bit`}>10 / 31</span>
      </header>

      <main className={styles.stage}>
        {/* --------------------------------------------------- writing */}
        {(mode === "write" || mode === "folding") && (
          <section className={styles.compose}>
            <div className={styles.writeCol}>
              <p className={`${styles.cue} bit`}>Write to someone you love</p>
              <Sheet
                as="form"
                onSubmit={fold}
                folding={mode === "folding"}
                face={face}
                scale={scale}
                ink={ink}
                border={{ p: stitch, c: thread }}
                pieces={pieces}
                onPieces={setPieces}
                tool={tab === "stitch" && drawing ? "stitch" : "move"}
                draw={{ p: drawP, c: thread }}
              >
                <label className={styles.salute}>
                  <span>Dear</span>
                  <input
                    value={to}
                    maxLength={LIMITS.to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="who it is for"
                    aria-label="Who the letter is for"
                    autoComplete="off"
                  />
                  ,
                </label>
                <textarea
                  className={styles.body}
                  value={body}
                  maxLength={LIMITS.body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Merry Christmas…"
                  aria-label="Your letter"
                  rows={7}
                />
                <label className={styles.signoff}>
                  <span>With love,</span>
                  <input
                    value={from}
                    maxLength={LIMITS.from}
                    onChange={(e) => setFrom(e.target.value)}
                    placeholder="your name"
                    aria-label="Your name"
                    autoComplete="off"
                  />
                </label>
                <span className={`${styles.count} bit`} aria-live="polite">
                  {LIMITS.body - body.length} left
                </span>
              </Sheet>
              <p className={`${styles.hint} ${styles.sheetHint}`}>
                {tab === "stitch" && drawing
                  ? "Draw on the letter to stitch. Switch to another tab to write again."
                  : "Drag anything on the letter to move it. Its round handle turns and sizes it."}
              </p>
            </div>

            <div className={styles.kit}>
              <div className={styles.tabs} role="tablist">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    className={`${styles.tab} bit`}
                    onClick={() => setTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className={styles.panel} role="tabpanel">
                {tab === "stamp" && (
                  <div className={styles.stampBox}>
                    <StampMaker embedded initial={stamp} onChange={setStamp} />
                  </div>
                )}
                {tab === "stamp" && (
                  <button
                    type="button"
                    className={`${styles.go} bit`}
                    disabled={pieces.length >= LIMITS.pieces}
                    onClick={() =>
                      add({ t: "stamp", stamp, x: 0.3 + Math.random() * 0.4, y: 0.3 + Math.random() * 0.4, r: Math.round(Math.random() * 10 - 5), s: 1 })
                    }
                  >
                    Put this stamp on the letter +
                  </button>
                )}

                {tab === "sticker" && (
                  <>
                    <Chips label="Tap one to put it on">
                      {STICKERS.map((id) => (
                        <button
                          key={id}
                          type="button"
                          className={`${styles.chip} ${styles.stickerChip}`}
                          aria-label={STICKER_NAME[id]}
                          style={{ color: THREADS[stickerColor].color }}
                          onClick={() => addSticker(id)}
                        >
                          <svg viewBox="-26 -26 52 52" aria-hidden="true">
                            <g fill="currentColor" stroke="currentColor">
                              <StickerArt id={id} />
                            </g>
                          </svg>
                        </button>
                      ))}
                    </Chips>
                    <Chips label="Colour">
                      {threadIds.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={styles.swatch}
                          style={{ background: THREADS[t].color }}
                          aria-pressed={stickerColor === t}
                          aria-label={THREADS[t].name}
                          onClick={() => setStickerColor(t)}
                        />
                      ))}
                    </Chips>
                  </>
                )}

                {tab === "stitch" && (
                  <>
                    <Chips label="Stitch on the letter">
                      <button type="button" className={styles.chip} aria-pressed={drawing} onClick={() => setDrawing(!drawing)}>
                        {drawing ? "Drawing: on" : "Drawing: off"}
                      </button>
                      {stitchIds
                        .filter((s) => s !== "none")
                        .map((s) => (
                          <button key={s} type="button" className={styles.chip} aria-pressed={drawP === s} onClick={() => setDrawP(s)}>
                            <span className={styles.stitchIcon}>
                              <Stitch pattern={s} thread={thread} inset={5} pitch={8} />
                            </span>
                            {STITCHES[s]}
                          </button>
                        ))}
                    </Chips>
                    <div className={styles.row}>
                      <button
                        type="button"
                        className={`${styles.textBtn} bit`}
                        disabled={!pieces.some((p) => p.t === "stitch")}
                        onClick={() => {
                          const i = pieces.map((p) => p.t).lastIndexOf("stitch");
                          if (i >= 0) setPieces(pieces.filter((_, j) => j !== i));
                        }}
                      >
                        Undo last stitch
                      </button>
                      <button
                        type="button"
                        className={`${styles.textBtn} bit`}
                        disabled={!pieces.some((p) => p.t === "stitch")}
                        onClick={() => setPieces(pieces.filter((p) => p.t !== "stitch"))}
                      >
                        Clear stitches
                      </button>
                    </div>
                    <Chips label="Border">
                      {stitchIds.map((s) => (
                        <button key={s} type="button" className={styles.chip} aria-pressed={stitch === s} onClick={() => setStitch(s)}>
                          <span className={styles.stitchIcon}>
                            <Stitch pattern={s} thread={thread} inset={5} pitch={8} />
                          </span>
                          {STITCHES[s]}
                        </button>
                      ))}
                    </Chips>
                    <Chips label="Thread">
                      {threadIds.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={styles.swatch}
                          style={{ background: THREADS[t].color }}
                          aria-pressed={thread === t}
                          aria-label={THREADS[t].name}
                          onClick={() => setThread(t)}
                        />
                      ))}
                    </Chips>
                    <p className={styles.small}>A first pass at stitching; Dec 8 takes it further.</p>
                  </>
                )}

                {tab === "type" && (
                  <Chips label="Typeface">
                    {faceIds.map((f) => (
                      <button
                        key={f}
                        type="button"
                        className={`${styles.chip} ${styles.faceChip}`}
                        style={faceStyle(f)}
                        aria-pressed={face === f}
                        onClick={() => setFace(f)}
                      >
                        <span className={styles.faceSample}>Aa</span>
                        {FACES[f].name}
                      </button>
                    ))}
                  </Chips>
                )}
                {tab === "type" && (
                  <>
                    <label className={styles.slider}>
                      <span className={`${styles.label} bit`}>Size</span>
                      <input
                        type="range"
                        min={TYPE_SIZE.min}
                        max={TYPE_SIZE.max}
                        step={0.05}
                        value={scale}
                        onChange={(e) => setScale(Number(e.target.value))}
                        aria-label="Type size"
                      />
                      <span className="bit">{Math.round(scale * 100)}%</span>
                    </label>
                    <Chips label="Ink">
                      {inkIds.map((k) => (
                        <button
                          key={k}
                          type="button"
                          className={styles.swatch}
                          style={{ background: INKS[k].color }}
                          aria-pressed={ink === k}
                          aria-label={INKS[k].name}
                          onClick={() => setInk(k)}
                        />
                      ))}
                    </Chips>
                  </>
                )}

                {tab === "back" && (
                  <>
                    <Chips label="On the back">
                      {backIds.map((b) => (
                        <button key={b} type="button" className={styles.chip} aria-pressed={backKind === b} onClick={() => setBackKind(b)}>
                          {BACKS[b]}
                        </button>
                      ))}
                    </Chips>
                    {backKind === "picture" && (
                      <label className={`${styles.upload} bit`}>
                        {picture ? "Use another picture" : "Choose a picture"}
                        <input type="file" accept="image/*" onChange={onPicture} />
                      </label>
                    )}
                    <div className={styles.backPreview}>
                      <pre className={styles.ascii}>{backArt(backKind, seed, picture)}</pre>
                    </div>
                    <div className={styles.row}>
                      {backKind !== "picture" && (
                        <button type="button" className={`${styles.textBtn} bit`} onClick={() => setSeed(Math.floor(Math.random() * 100000))}>
                          Draw another
                        </button>
                      )}
                    </div>
                    <p className={styles.small}>
                      {backKind === "picture"
                        ? "Your picture is turned into type in your browser. Only the type travels with the letter, never the photo."
                        : "Drawn in type, so it travels inside the link."}
                    </p>
                  </>
                )}

                {tab === "when" && (
                  <>
                    <Chips label="Can be opened">
                      {WHEN.map((w) => (
                        <button key={w.id} type="button" className={styles.chip} aria-pressed={when === w.id} onClick={() => setWhen(w.id)}>
                          {w.label}
                        </button>
                      ))}
                    </Chips>
                    {when === "custom" && (
                      <input
                        type="date"
                        className={styles.date}
                        value={custom}
                        min={ymd(addDays(new Date(), 1))}
                        onChange={(e) => setCustom(e.target.value)}
                        aria-label="The day it can be opened"
                      />
                    )}
                    <Chips label="Link lasts">
                      {LASTS.map((l) => (
                        <button key={l.id} type="button" className={styles.chip} aria-pressed={lasts === l.id} onClick={() => setLasts(l.id)}>
                          {l.label}
                        </button>
                      ))}
                    </Chips>
                    <Dates opens={opens} expires={expires} />
                  </>
                )}
              </div>

              <button
                type="button"
                className={`${styles.go} bit`}
                disabled={!body.trim() || mode === "folding"}
                onClick={fold}
              >
                Fold it into the envelope →
              </button>
              {!body.trim() && <p className={styles.small}>Write something first.</p>}
            </div>
          </section>
        )}

        {/* --------------------------------------- the sender sealing */}
        {(mode === "seal" || mode === "sealed") && (
          <section className={styles.envCol}>
            <p className={`${styles.cue} bit`} aria-live="polite">
              {mode === "seal" && !pressed && pour === 0 && "Press and hold on the flap to pour the wax"}
              {mode === "seal" && !pressed && pour > 0 && pour < ENOUGH && "A little more"}
              {mode === "seal" && !pressed && pour >= ENOUGH && "Let go to press the seal"}
              {mode === "seal" && pressed && "Sealed"}
              {mode === "sealed" && (letter.to ? `Ready for ${letter.to}` : "Ready to send")}
            </p>

            {mode === "seal" ? (
              <EnvelopeBack
                letter={draft}
                pour={pour}
                pressed={pressed}
                stamping={stamping}
                initial={initial}
                strain={0}
                onDown={startPour}
                onUp={endPour}
                onKey={keyed}
                focusable={!pressed}
              />
            ) : (
              <div className={styles.flip} key="front">
                <EnvelopeFront letter={letter} />
              </div>
            )}

            {mode === "seal" && !pressed && pour === 0 && (
              <div className={styles.choose}>
                <fieldset className={styles.row}>
                  <legend className="bit">Wax</legend>
                  {waxIds.map((w) => (
                    <button
                      key={w}
                      type="button"
                      className={styles.swatch}
                      style={{ background: WAXES[w].base }}
                      aria-pressed={wax === w}
                      aria-label={WAXES[w].name}
                      onClick={() => setWax(w)}
                    />
                  ))}
                </fieldset>
                <fieldset className={styles.row}>
                  <legend className="bit">Seal</legend>
                  {MOTIFS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={styles.motif}
                      aria-pressed={motif === m}
                      aria-label={MOTIF_NAME[m]}
                      onClick={() => setMotif(m)}
                    >
                      <svg viewBox="-26 -26 52 52" aria-hidden="true">
                        <g fill="currentColor" stroke="currentColor">
                          <MotifArt motif={m} initial={initial} />
                        </g>
                      </svg>
                    </button>
                  ))}
                </fieldset>
              </div>
            )}

            {mode === "sealed" && sent && (
              <div className={styles.sendBox}>
                <Dates opens={sent.opens} expires={sent.expires} />
                <button type="button" className={`${styles.go} ${styles.primary} bit`} onClick={send}>
                  {copied ? "Link copied" : "Send it →"}
                </button>
                <input className={styles.link} readOnly value={link} aria-label="The letter's link" onFocus={(e) => e.target.select()} />
                <p className={styles.small}>
                  For this preview the letter lives in the link itself: nothing is saved on a server, and
                  anyone who has the link can read it.
                </p>
                <div className={styles.after}>
                  <button type="button" className="bit" onClick={preview}>
                    See what they will see
                  </button>
                  <button type="button" className="bit" onClick={() => restart()}>
                    Write another
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ---------------------------------------------- receiving */}
        {(mode === "front" || mode === "back" || mode === "opening") && received && (
          <section className={styles.envCol}>
            <p className={`${styles.cue} bit`} aria-live="polite">
              {expired
                ? "This letter's link has expired"
                : mode === "front"
                  ? received.to
                    ? `A letter for ${received.to}`
                    : "A letter for you"
                  : mode === "back"
                    ? "Press and hold the seal to open it"
                    : " "}
            </p>

            {mode === "front" ? (
              <div className={styles.flip} key="front">
                <EnvelopeFront letter={received} dim={expired} />
              </div>
            ) : (
              <div className={styles.flip} key="back">
                <EnvelopeBack
                  letter={received}
                  pour={received.size}
                  pressed
                  stamping={false}
                  initial={sealInitial}
                  strain={strain}
                  broken={mode === "opening"}
                  open={mode === "opening"}
                  onDown={startBreak}
                  onUp={endBreak}
                  onKey={keyed}
                  focusable={mode === "back"}
                />
              </div>
            )}

            {mode === "front" && expired && (
              <>
                <p className={styles.small}>
                  It could be read until {longDay(received.expires)}. Ask {received.from || "whoever sent it"} to send it again.
                </p>
                <button type="button" className={`${styles.go} bit`} onClick={() => restart(received.from)}>
                  Write one instead →
                </button>
              </>
            )}

            {mode === "front" && !expired && locked && (
              <div className={styles.wait}>
                <Countdown ms={openAt(received.opens) - now} />
                <p className={`${styles.hint} bit`}>Opens on {longDay(received.opens)}</p>
                {peek && (
                  <button type="button" className={`${styles.textBtn} bit`} onClick={() => setSkipAhead(true)}>
                    Skip to opening day (only you can do this)
                  </button>
                )}
              </div>
            )}

            {mode === "front" && !expired && !locked && (
              <button type="button" className={`${styles.go} ${styles.primary} bit`} onClick={() => setMode("back")}>
                Turn it over →
              </button>
            )}

            {mode === "front" && !expired && <ExpiryNote expires={received.expires} />}
            {peek && mode === "front" && (
              <button type="button" className={`${styles.textBtn} bit`} onClick={backToSender}>
                ← Back to sending
              </button>
            )}
          </section>
        )}

        {mode === "read" && received && (
          <section className={styles.readCol}>
            <div className={styles.flip} key={turned ? "b" : "f"}>
              {turned ? (
                <Sheet
                  as="article"
                  className={styles.backSheet}
                  face={received.face}
                  scale={1}
                  ink="ink"
                  border={received.stitch}
                  pieces={[]}
                >
                  <pre className={styles.ascii}>{art}</pre>
                </Sheet>
              ) : (
                <Sheet
                  as="article"
                  className={styles.unfolded}
                  face={received.face}
                  scale={received.scale}
                  ink={received.ink}
                  border={received.stitch}
                  pieces={received.pieces}
                >
                  <p className={styles.salute}>
                    <span>Dear</span> {received.to || "you"},
                  </p>
                  <p className={styles.bodyRead}>{received.body}</p>
                  <p className={styles.signoff}>
                    <span>With love,</span>
                    <strong>{received.from || "someone"}</strong>
                  </p>
                </Sheet>
              )}
            </div>
            <button type="button" className={`${styles.textBtn} bit`} onClick={() => setTurned((t) => !t)}>
              {turned ? "Turn it back" : "Turn the letter over ↻"}
            </button>
            <button type="button" className={`${styles.go} ${styles.primary} bit`} onClick={() => restart(received.from)}>
              Write one back →
            </button>
            <ExpiryNote expires={received.expires} />
            {peek ? (
              <button type="button" className={`${styles.textBtn} bit`} onClick={backToSender}>
                ← Back to sending
              </button>
            ) : (
              <p className={styles.small}>
                Written by someone who visited this site. The letter lives in the link you were sent, not on a server.
              </p>
            )}
          </section>
        )}

        {mode === "lost" && (
          <section className={styles.readCol}>
            <p className={styles.cue}>This letter got lost on the way. The link may have been cut short.</p>
            <button type="button" className={`${styles.go} bit`} onClick={() => restart()}>
              Write one instead →
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

/* ================================================================ parts */

function Chips({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className={styles.chips}>
      <legend className={`${styles.label} bit`}>{label}</legend>
      <div className={styles.chipRow}>{children}</div>
    </fieldset>
  );
}

function Dates({ opens, expires }: { opens: string; expires: string }) {
  return (
    <dl className={styles.dates}>
      <div>
        <dt className="bit">Opens</dt>
        <dd>{opens ? `${longDay(opens)}, ${fromNow(opens)}` : "As soon as it arrives"}</dd>
      </div>
      <div>
        <dt className="bit">Link expires</dt>
        <dd>After {longDay(expires)}</dd>
      </div>
    </dl>
  );
}

function ExpiryNote({ expires }: { expires: string }) {
  if (!expires) return null;
  return (
    <p className={`${styles.expiry} bit`}>
      This link works until {longDay(expires)} · {fromNow(expires) === "today" ? "last day" : fromNow(expires).replace("in ", "") + " left"}
    </p>
  );
}

function Countdown({ ms }: { ms: number }) {
  const { days, hours, minutes, seconds } = untilParts(ms);
  const cells: [number, string][] = [
    [days, days === 1 ? "day" : "days"],
    [hours, "hrs"],
    [minutes, "min"],
    [seconds, "sec"],
  ];
  return (
    <div className={styles.countdown} role="timer" aria-label={`Opens in ${days} days, ${hours} hours and ${minutes} minutes`}>
      {cells.map(([n, l]) => (
        <span key={l} className={styles.cell}>
          <strong className="bit">{String(n).padStart(2, "0")}</strong>
          <span className="bit">{l}</span>
        </span>
      ))}
    </div>
  );
}

/** The side with the address: the stamp, the postmark and who it is for. */
function EnvelopeFront({ letter, dim }: { letter: Letter; dim?: boolean }) {
  const st = envelopeStamp(letter);
  return (
    <div className={styles.envFront} data-dim={dim ? "" : undefined} style={faceStyle(letter.face)}>
      <Stitch pattern={letter.stitch.p} thread={letter.stitch.c} inset={10} />
      {st && (
        <div className={styles.stampSpot}>
          <PostageStamp border={borders[st.b]} motif={motifs[st.m]} ink={inks[st.k]} seed={st.seed} className={styles.stampArt} />
        </div>
      )}
      <div className={styles.postmark} aria-hidden="true">
        <span className="bit">{letter.opens ? "Open on" : "By hand"}</span>
        <strong className="bit">{letter.opens ? shortDay(letter.opens) : "★"}</strong>
        <span className="bit">{letter.opens ? letter.opens.slice(0, 4) : "with love"}</span>
      </div>
      <div className={styles.address}>
        <span>For</span>
        <strong>{letter.to || "you"}</strong>
        {letter.from && <em>from {letter.from}</em>}
      </div>
    </div>
  );
}

/** The side with the flap, which the seal holds shut. */
function EnvelopeBack({
  letter,
  pour,
  pressed,
  stamping,
  initial,
  strain,
  broken,
  open,
  onDown,
  onUp,
  onKey,
  focusable,
}: {
  letter: Letter;
  pour: number;
  pressed: boolean;
  stamping: boolean;
  initial: string;
  strain: number;
  broken?: boolean;
  open?: boolean;
  onDown: (e: React.PointerEvent) => void;
  onUp: () => void;
  onKey: (e: React.KeyboardEvent) => void;
  focusable: boolean;
}) {
  return (
    <div className={styles.envelope} data-open={open ? "" : undefined}>
      <div className={styles.pocket} />
      <div className={styles.tuck} />
      <svg className={styles.front} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="0,0 50,56 0,100" fill="#e6d7bb" />
        <polygon points="100,0 50,56 100,100" fill="#e6d7bb" />
        <polygon points="0,100 50,50 100,100" fill="#ebdec6" />
        <polyline points="0,100 50,50 100,100" fill="none" stroke="rgba(90,70,40,.18)" strokeWidth=".4" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className={styles.flap} />
      <div
        className={styles.sealSpot}
        role="button"
        tabIndex={focusable ? 0 : -1}
        aria-label={pressed ? "Break the seal" : "Pour the wax and press the seal"}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        style={{ ["--strain" as string]: strain }}
      >
        {pour > 0 && (
          <Seal
            className={styles.seal}
            wax={letter.wax}
            motif={letter.motif}
            initial={initial}
            pour={pour}
            seed={letter.seed}
            pressed={pressed}
            broken={broken}
          />
        )}
        {stamping && <span className={styles.stamp} aria-hidden="true" />}
      </div>
    </div>
  );
}
