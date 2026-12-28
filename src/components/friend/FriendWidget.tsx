"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointer } from "react";
import BackLink from "@/components/shell/BackLink";
import CallRuler from "./CallRuler";
import NoteView, { wordSize } from "./NoteView";
import { kindWords, replies } from "./kit";
import {
  blank, decode, ditherPhoto, encode, isBlank, isZone, LIMITS, pointCount, SIDE, simplify, strokePath,
  type Ink, type Note, type Point, type Stroke,
} from "./note";
import { awake, cities, cityOf, clock, nextAt, say, toneOf } from "./time";
import styles from "./friend.module.css";

const INKS: { ink: Ink; name: string }[] = [
  { ink: 0, name: "Ink" },
  { ink: 1, name: "Blue" },
  { ink: 2, name: "Red" },
];

/** How long the note is in the air, and how long a friend takes to answer. */
const FLIGHT = 480;
const ANSWER = 3200;

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Day 30 — a widget for two.
 *
 * Two Home Screen widgets, yours and a friend's, in two time zones. What
 * you put on yours lands on theirs, and the ruler under them finds an
 * hour when both of you are up. Each widget wears its own time of day.
 *
 * On its own the page plays the friend: a doodle comes back, unless it is
 * night over there, in which case it waits for their morning. Opened from
 * a link, the friend is whoever sent it and nothing is made up.
 */
export default function FriendWidget({ embedded = false }: { embedded?: boolean }) {
  /* Null on the server, which does not know the reader's clock. */
  const [now, setNow] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [zone, setZone] = useState("Europe/London");
  const [name, setName] = useState("Jen");
  const [me, setMe] = useState("");
  /** The friend is real: the page was opened from their link. */
  const [real, setReal] = useState(false);

  const [note, setNote] = useState<Note>(blank);
  const [mode, setMode] = useState<"draw" | "write">("draw");
  const [ink, setInk] = useState<Ink>(0);
  const [live, setLive] = useState<Stroke | null>(null);
  /** What the friend has on theirs, and what they sent back to mine. */
  const [sent, setSent] = useState<{ note: Note; id: number } | null>(null);
  const [inbox, setInbox] = useState<{ note: Note; id: number } | null>(null);
  const [flying, setFlying] = useState<Note | null>(null);
  const [owed, setOwed] = useState(false);
  const [link, setLink] = useState<{ state: "" | "copied" | "shown"; url: string }>({ state: "", url: "" });
  const [problem, setProblem] = useState("");

  const mineRef = useRef<HTMLDivElement>(null);
  const theirsRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const wordsRef = useRef<HTMLTextAreaElement>(null);
  const points = useRef<Point[]>([]);
  const pen = useRef<number | null>(null);
  const count = useRef(0);
  const lastWords = useRef(-1);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 10_000);
    /* A friend in the reader's own city is no use for showing two clocks. */
    const t = Date.now();
    if (clock(t, "Europe/London").minute === clock(t, Intl.DateTimeFormat().resolvedOptions().timeZone).minute) {
      setZone("America/New_York");
    }
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (embedded) return;
    const read = async () => {
      const code = window.location.hash.slice(1);
      if (!code) return;
      /* From the Home Screen widget: a name, a place and maybe the words,
         to be finished here. After the `#` too, so none of it is sent. */
      if (code.startsWith("to=")) {
        const start = new URLSearchParams(code);
        const place = start.get("zone");
        const words = (start.get("say") ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.words);
        setName((start.get("to") ?? "").slice(0, LIMITS.name));
        if (isZone(place)) setZone(place);
        setNote({ ...blank(), words });
        return;
      }
      const l = await decode(code);
      if (!l) {
        setProblem("This note got cut short on the way. Ask for the link again.");
        return;
      }
      setProblem("");
      setReal(true);
      setOwed(false);
      setSent(null);
      setNote(blank());
      setName(l.from);
      setMe(l.to);
      setZone(l.zone);
      setInbox({ note: l.note, id: ++count.current });
    };
    void read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [embedded]);

  const friend = name.trim() || "your friend";
  const at = now === null ? null : picked === null ? now : nextAt(picked, now);
  const here = at === null ? null : new Date(at);
  const myMinute = here ? here.getHours() * 60 + here.getMinutes() : null;
  const theirMinute = at === null ? null : clock(at, zone).minute;
  const myTone = myMinute === null ? "day" : toneOf(myMinute);
  const theirTone = theirMinute === null ? "day" : toneOf(theirMinute);
  const theyAreUp = theirMinute !== null && awake(theirMinute);

  /* The answer waits for them to be awake. Dragging the ruler to their
     morning is enough to get it. */
  useEffect(() => {
    if (!owed || !theyAreUp || real) return;
    const id = window.setTimeout(() => {
      setOwed(false);
      const n = ++count.current;
      setInbox({ note: replies[(sent?.id ?? 0) % replies.length], id: n });
    }, ANSWER);
    return () => window.clearTimeout(id);
  }, [owed, theyAreUp, real, sent?.id]);

  /* ------------------------------------------------------- the drawing */

  const pointAt = (e: { clientX: number; clientY: number }): Point => {
    const r = mineRef.current!.getBoundingClientRect();
    const on = (v: number) => Math.max(0, Math.min(SIDE, Math.round(v * SIDE)));
    return [on((e.clientX - r.left) / r.width), on((e.clientY - r.top) / r.height)];
  };
  const full = note.strokes.length >= LIMITS.strokes || pointCount(note) >= LIMITS.points;

  const down = (e: RPointer<HTMLDivElement>) => {
    if (inbox || mode !== "draw" || full || pen.current !== null || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pen.current = e.pointerId;
    points.current = [pointAt(e)];
    setLive({ ink, points: points.current });
  };
  const move = (e: RPointer<HTMLDivElement>) => {
    if (pen.current !== e.pointerId) return;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const c of all.length ? all : [e.nativeEvent]) {
      const p = pointAt(c);
      const last = points.current[points.current.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 3) points.current = [...points.current, p];
    }
    setLive({ ink, points: points.current });
  };
  const up = (e: RPointer<HTMLDivElement>) => {
    if (pen.current !== e.pointerId) return;
    pen.current = null;
    setLive(null);
    const made = simplify(points.current).slice(0, Math.max(1, LIMITS.points - pointCount(note)));
    setNote((n) => ({ ...n, strokes: [...n.strokes, { ink, points: made }] }));
  };

  /** Takes back the last thing: a stroke, then the words, then the photo. */
  const undo = () =>
    setNote((n) =>
      n.strokes.length
        ? { ...n, strokes: n.strokes.slice(0, -1) }
        : n.words
          ? { ...n, words: "" }
          : { ...n, picture: null },
    );

  const suggest = () => {
    lastWords.current = (lastWords.current + 1) % kindWords.length;
    setNote((n) => ({ ...n, words: kindWords[lastWords.current] }));
  };

  const photo = async (file: File | undefined) => {
    if (!file) return;
    try {
      const picture = await ditherPhoto(file);
      setNote((n) => ({ ...n, picture }));
      setProblem("");
    } catch {
      setProblem("That photo wouldn’t open. Try a JPG or a PNG.");
    }
  };

  /* ------------------------------------------------------- the sending */

  const land = useCallback((n: Note) => {
    setFlying(null);
    setSent({ note: n, id: ++count.current });
    setOwed(true);
  }, []);

  const send = () => {
    if (isBlank(note) || flying) return;
    const going = { ...note, words: note.words.trim() };
    setNote(blank());
    setMode("draw");
    setLink({ state: "", url: "" });
    setSent(null);
    if (still()) land(going);
    else setFlying(going);
  };

  /* From my widget's box to theirs, whichever way that is on this screen. */
  useLayoutEffect(() => {
    const [ghost, a, b] = [ghostRef.current, mineRef.current, theirsRef.current];
    if (!flying || !ghost || !a || !b) return;
    const [from, to] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
    const run = ghost.animate(
      [
        { transform: "none", opacity: 1 },
        { opacity: 1, offset: 0.7 },
        { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`, opacity: 0 },
      ],
      { duration: FLIGHT, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" },
    );
    run.onfinish = () => land(flying);
    return () => run.cancel();
  }, [flying, land]);

  const share = async () => {
    if (!sent) return;
    const code = await encode({
      note: sent.note,
      from: me.trim(),
      to: name.trim(),
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    const url = `${window.location.origin}/friend#${code}`;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "A note for you", url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setLink({ state: "copied", url });
      window.setTimeout(() => setLink((l) => (l.state === "copied" ? { state: "", url: "" } : l)), 2500);
    } catch {
      setLink({ state: "shown", url });
    }
  };

  const writeBack = () => {
    setInbox(null);
    setNote(blank());
  };

  const status = problem
    ? problem
    : inbox
      ? `From ${friend}`
      : flying
        ? "On its way"
        : sent
          ? theyAreUp || real
            ? `It’s on ${friend}’s widget`
            : `${friend} is asleep. It’ll be there in the morning.`
          : "";

  return (
    <main className={styles.page} data-embedded={embedded ? "" : undefined}>
      {embedded ? null : (
        <div className={styles.bar}>
          <BackLink className={styles.back} />
        </div>
      )}
      <h1 className="visually-hidden">A widget for two</h1>

      <div className={styles.stage}>
        {/* theirs */}
        <div className={styles.side} data-who="them">
          <div
            ref={theirsRef}
            className={styles.widget}
            data-tone={theirTone}
            data-clock={sent ? undefined : ""}
            role="img"
            aria-label={`${friend}’s widget${sent?.note.words ? `: ${sent.note.words}` : sent ? ", with your doodle on it" : ""}`}
          >
            {sent ? <NoteView key={sent.id} note={sent.note} replay /> : null}
            <Time minute={theirMinute} over={!!sent?.note.picture} />
          </div>
          <div className={styles.label}>
            <input
              className={styles.name}
              value={name}
              maxLength={LIMITS.name}
              placeholder="Their name"
              aria-label="Your friend’s name"
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
            <span className={styles.city}>
              {cityOf(zone)}
              <select value={zone} aria-label="Where they live" onChange={(e) => setZone(e.target.value)}>
                {cities.some((c) => c.zone === zone) ? null : <option value={zone}>{cityOf(zone)}</option>}
                {cities.map((c) => (
                  <option key={c.zone} value={c.zone}>
                    {c.name}
                  </option>
                ))}
              </select>
            </span>
          </div>
        </div>

        {/* mine */}
        <div className={styles.side} data-who="me">
          <div className={styles.over}>
            <div
              ref={mineRef}
              className={styles.widget}
              data-tone={myTone}
              data-pen={!inbox && mode === "draw" ? "" : undefined}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              {inbox ? (
                <NoteView key={inbox.id} note={inbox.note} replay />
              ) : (
                <>
                  <NoteView note={note} words={mode === "draw"} />
                  {live ? (
                    <svg className={styles.strokes} viewBox={`0 0 ${SIDE} ${SIDE}`} aria-hidden="true">
                      <path d={strokePath(live.points)} data-ink={live.ink} />
                    </svg>
                  ) : null}
                  {mode === "write" ? (
                    <label className={styles.words} data-size={wordSize(note.words)} data-over={note.picture ? "" : undefined} data-field="">
                      <span className={styles.grow} data-text={`${note.words || "Something kind"}\u200b`}>
                        <textarea
                          ref={wordsRef}
                          autoFocus
                          rows={1}
                          value={note.words}
                          maxLength={LIMITS.words}
                          placeholder="Something kind"
                          aria-label={`Words for ${friend}`}
                          onChange={(e) => setNote((n) => ({ ...n, words: e.target.value.replace(/\n/g, " ") }))}
                        />
                      </span>
                    </label>
                  ) : isBlank(note) && !live && !flying ? (
                    <p className={styles.hint}>Draw something for {friend}</p>
                  ) : null}
                </>
              )}
              <Time minute={myMinute} over={!!(inbox?.note ?? note).picture} />
            </div>
            {flying ? (
              <div ref={ghostRef} className={styles.ghost} data-tone={myTone} aria-hidden="true">
                <NoteView note={flying} />
              </div>
            ) : null}
          </div>
          <div className={styles.label}>
            <input
              className={styles.name}
              value={me}
              maxLength={LIMITS.name}
              placeholder="You"
              aria-label="Your name"
              autoComplete="off"
              onChange={(e) => setMe(e.target.value)}
            />
            <span className={styles.city} suppressHydrationWarning>
              {now === null ? "" : cityOf(Intl.DateTimeFormat().resolvedOptions().timeZone)}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.tools} role="group" aria-label="Your widget">
        {inbox ? (
          <button type="button" className={styles.send} onClick={writeBack}>
            Write back
          </button>
        ) : (
          <>
            <div className={styles.modes}>
              <button type="button" aria-pressed={mode === "draw"} onClick={() => setMode("draw")}>
                Draw
              </button>
              <button type="button" aria-pressed={mode === "write"} onClick={() => setMode("write")}>
                Write
              </button>
              <button type="button" onClick={() => fileRef.current?.click()}>
                Photo
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void photo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className={styles.extra} data-tone={myTone}>
              {mode === "draw" ? (
                INKS.map((i) => (
                  <button
                    key={i.ink}
                    type="button"
                    className={styles.ink}
                    data-ink={i.ink}
                    aria-label={i.name}
                    aria-pressed={ink === i.ink}
                    onClick={() => setInk(i.ink)}
                  />
                ))
              ) : (
                <button type="button" className={styles.quiet} onClick={suggest}>
                  Suggest one
                </button>
              )}
            </div>
            <button type="button" className={styles.quiet} disabled={isBlank(note)} onClick={undo}>
              Undo
            </button>
            <button type="button" className={styles.send} disabled={isBlank(note) || !!flying} onClick={send}>
              Send
            </button>
          </>
        )}
      </div>

      <div className={styles.status}>
        <p role="status">{status}</p>
        {sent && !flying && !problem ? (
          link.state === "shown" ? (
            <input readOnly value={link.url} aria-label="The link" onFocus={(e) => e.target.select()} />
          ) : (
            <button type="button" onClick={() => void share()}>
              {link.state === "copied" ? "Link copied" : real ? `Get the link for ${friend}` : "Send it to someone for real"}
            </button>
          )
        ) : null}
      </div>

      {at !== null && myMinute !== null ? (
        <CallRuler minute={myMinute} at={at} live={picked === null} zone={zone} name={friend} onPick={setPicked} />
      ) : (
        <div className={styles.call} style={{ visibility: "hidden" } as CSSProperties} />
      )}
    </main>
  );
}

function Time({ minute, over }: { minute: number | null; over: boolean }) {
  const [t, half] = minute === null ? ["", ""] : say(minute).split(" ");
  return (
    <p className={styles.time} data-over={over ? "" : undefined}>
      {t} <small>{half}</small>
    </p>
  );
}
