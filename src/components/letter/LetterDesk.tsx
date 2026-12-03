"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { decode, encode, LIMITS, MOTIFS, WAXES, waxIds, type Letter, type Motif, type Wax } from "./code";
import Seal, { MotifArt } from "./Seal";
import styles from "./letter.module.css";

/*
 * The two ends of one letter.
 *
 *   write → folding → seal → sealed       (the sender, no fragment)
 *   arrived → opening → read              (the recipient, #<letter>)
 */
type Mode = "loading" | "write" | "folding" | "seal" | "sealed" | "arrived" | "opening" | "read" | "lost";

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

/**
 * Day 23 — a letter, sealed with wax, sent as a link.
 *
 * Write a short letter, fold it into the envelope, and press and hold
 * on the flap: wax pours for as long as you hold, and letting go brings
 * the stamp down on whatever is there. Big or small, lumpy or neat,
 * that seal is the one that travels — the link carries the pour with
 * the words. Whoever opens it gets the envelope first and has to hold
 * on the seal until it gives.
 */
export default function LetterDesk() {
  const [mode, setMode] = useState<Mode>("loading");
  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [from, setFrom] = useState("");
  const [wax, setWax] = useState<Wax>("cranberry");
  const [motif, setMotif] = useState<Motif>("holly");
  const [seed, setSeed] = useState(1);

  /* The pour, 0 to 1, and whether the stamp has come down on it. */
  const [pour, setPour] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [stamping, setStamping] = useState(false);

  /* The receiving end: how close the seal is to giving, 0 to 1. */
  const [strain, setStrain] = useState(0);
  const [received, setReceived] = useState<Letter | null>(null);

  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const hold = useRef<{ raf: number; t0: number; from: number } | null>(null);

  /* Which end of the letter this is, read off the fragment. */
  useEffect(() => {
    const read = async () => {
      const code = location.hash.slice(1);
      if (!code) {
        setSeed(Math.floor(Math.random() * 100000));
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
      setMode("arrived");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const initial = (from.trim()[0] ?? "").toUpperCase();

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
      const letter: Letter = {
        to: to.trim(),
        body: body.trim(),
        from: from.trim(),
        wax,
        motif,
        size: Math.max(0.5, amount),
        seed,
      };
      const code = await encode(letter);
      setLink(`${location.origin}${location.pathname}#${code}`);
      await after(reduced() ? 0 : 350);
      setMode("sealed");
    },
    [to, body, from, wax, motif, seed],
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
    if (mode !== "arrived") return;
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
    if (!hold.current || mode !== "arrived") return;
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
    } else if (mode === "arrived") open();
  };

  const send = async () => {
    const text = received ? "" : to.trim() ? `A letter for ${to.trim()}` : "A letter for you";
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: text, url: link });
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

  const restart = () => {
    history.replaceState(null, "", location.pathname);
    setTo("");
    setBody("");
    setFrom("");
    setPour(0);
    setPressed(false);
    setLink("");
    setReceived(null);
    setSeed(Math.floor(Math.random() * 100000));
    setMode("write");
  };

  /* -------------------------------------------------------------- view */

  const sending = mode === "folding" || mode === "seal" || mode === "sealed";
  const receiving = mode === "arrived" || mode === "opening";
  const shown = received ?? {
    to,
    body,
    from,
    wax,
    motif,
    size: pour,
    seed,
  };
  const sealInitial = received ? (received.from[0] ?? "").toUpperCase() : initial;

  return (
    <div className={styles.desk} data-mode={mode}>
      <header className={styles.head}>
        <BackLink href="/31/23" />
        <span className={`${styles.day} bit`}>23 / 31</span>
      </header>

      <main className={styles.stage}>
        {mode === "write" || mode === "folding" ? (
          <section className={styles.writeCol}>
            <p className={`${styles.cue} bit`}>Write someone a letter</p>
            <form
              className={styles.sheet}
              data-folding={mode === "folding" ? "" : undefined}
              onSubmit={(e) => {
                e.preventDefault();
                fold();
              }}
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
            </form>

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

            <button
              type="button"
              className={`${styles.go} bit`}
              disabled={!body.trim() || mode === "folding"}
              onClick={fold}
            >
              Fold it into the envelope →
            </button>
          </section>
        ) : null}

        {(sending && mode !== "folding") || receiving ? (
          <section className={styles.envCol}>
            <p className={`${styles.cue} bit`} aria-live="polite">
              {mode === "seal" && !pressed && pour === 0 && "Press and hold on the flap to pour the wax"}
              {mode === "seal" && !pressed && pour > 0 && pour < ENOUGH && "A little more"}
              {mode === "seal" && !pressed && pour >= ENOUGH && "Let go to press the seal"}
              {mode === "seal" && pressed && "Sealed"}
              {mode === "sealed" && (to.trim() ? `Ready for ${to.trim()}` : "Ready to send")}
              {mode === "arrived" && (received?.to ? `A letter for ${received.to}` : "A letter for you")}
              {mode === "opening" && " "}
            </p>

            <div
              className={styles.envelope}
              data-open={mode === "opening" ? "" : undefined}
              data-arrived={receiving ? "" : undefined}
            >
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
                tabIndex={mode === "seal" || mode === "arrived" ? 0 : -1}
                aria-label={mode === "arrived" ? "Break the seal" : "Pour the wax and press the seal"}
                onPointerDown={mode === "arrived" ? startBreak : startPour}
                onPointerUp={mode === "arrived" ? endBreak : endPour}
                onPointerCancel={mode === "arrived" ? endBreak : endPour}
                onKeyDown={keyed}
                style={{ ["--strain" as string]: strain }}
              >
                {(pour > 0 || received) && (
                  <Seal
                    className={styles.seal}
                    wax={shown.wax}
                    motif={shown.motif}
                    initial={sealInitial}
                    pour={received ? received.size : pour}
                    seed={shown.seed}
                    pressed={received ? true : pressed}
                    broken={mode === "opening"}
                  />
                )}
                {stamping && <span className={styles.stamp} aria-hidden="true" />}
              </div>
            </div>

            {mode === "arrived" && <p className={`${styles.hint} bit`}>Press and hold the seal to open it</p>}

            {mode === "sealed" && (
              <div className={styles.sendBox}>
                <button type="button" className={`${styles.go} bit`} onClick={send}>
                  {copied ? "Link copied" : "Send it →"}
                </button>
                <input className={styles.link} readOnly value={link} aria-label="The letter's link" onFocus={(e) => e.target.select()} />
                <p className={styles.small}>
                  The letter lives in the link. Nothing is saved anywhere, so only whoever has the
                  link can read it.
                </p>
                <div className={styles.after}>
                  <a className="bit" href={link} target="_blank" rel="noopener">
                    See what they will see ↗
                  </a>
                  <button type="button" className="bit" onClick={restart}>
                    Write another
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : null}

        {mode === "read" && received && (
          <section className={styles.readCol}>
            <article className={`${styles.sheet} ${styles.unfolded}`}>
              <p className={styles.salute}>
                <span>Dear</span> {received.to || "you"},
              </p>
              <p className={styles.bodyRead}>{received.body}</p>
              <p className={styles.signoff}>
                <span>With love,</span>
                <strong>{received.from || "someone"}</strong>
              </p>
            </article>
            <p className={styles.small}>
              Written by someone who visited this site. Nothing is stored here: the letter only
              exists in the link you were sent.
            </p>
            <button type="button" className={`${styles.go} bit`} onClick={restart}>
              Write one back →
            </button>
          </section>
        )}

        {mode === "lost" && (
          <section className={styles.readCol}>
            <p className={styles.cue}>This letter got lost on the way. The link may have been cut short.</p>
            <button type="button" className={`${styles.go} bit`} onClick={restart}>
              Write one instead →
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
