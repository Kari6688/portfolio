"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointer } from "react";
import BackLink from "@/components/shell/BackLink";
import CallRuler from "./CallRuler";
import NoteView, { paperStyle, wordSize } from "./NoteView";
import { kindWords, replies } from "./kit";
import {
  blank, decode, encode, isBlank, isZone, LIMITS, pointCount, readPhoto, SIDE, simplify, strokePath,
  type Note, type Point, type Stroke,
} from "./note";
import { isPaper, papers, type PaperId } from "./papers";
import { leave, linkOf, listen, otherOf, roomFrom, shown, type Room } from "./room";
import { awake, cities, cityOf, clock, nextAt, say } from "./time";
import styles from "./friend.module.css";

/** How long the note is in the air, and how long a friend takes to answer. */
const FLIGHT = 480;
const ANSWER = 3200;

const ME = "friend:me";
const LOST = "This note got cut short on the way. Ask for the link again.";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * A widget for two. It was day 30, and waits for a day of its own.
 *
 * Two Home Screen widgets, yours and a friend's. A few words, a photo or
 * a doodle on yours lands on theirs, on a colour you pick, and the ruler
 * under them finds an hour when both of you are up.
 *
 * It opens three ways. On its own it plays the friend: something comes
 * back, unless it is night over there, in which case it waits for their
 * morning. From a link with a note in it, the friend is whoever sent it.
 * From a room's link, which is what the iPhone widget opens, notes are
 * kept on the server and land on the other one's Home Screen.
 */
export default function FriendWidget({ embedded = false }: { embedded?: boolean }) {
  /* Null on the server, which does not know the reader's clock. */
  const [now, setNow] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [zone, setZone] = useState("Europe/London");
  const [name, setName] = useState("Jen");
  const [me, setMe] = useState("");
  /** The friend is real: the page was opened from a link of theirs. */
  const [real, setReal] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [heard, setHeard] = useState(false);

  const [note, setNote] = useState<Note>(blank);
  const [mode, setMode] = useState<"draw" | "write">("write");
  const [live, setLive] = useState<Stroke | null>(null);
  /** What the friend has on theirs, and what they sent back to mine. */
  const [sent, setSent] = useState<{ note: Note; id: number } | null>(null);
  const [inbox, setInbox] = useState<{ note: Note; id: number } | null>(null);
  const [flying, setFlying] = useState<Note | null>(null);
  const [sending, setSending] = useState(false);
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
    if (clock(t, "Europe/London").minute === clock(t, myZone()).minute) setZone("America/New_York");
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (embedded) return;
    const read = async () => {
      const code = window.location.hash.slice(1);
      if (!code) return;
      setProblem("");
      const start = new URLSearchParams(code);
      const into = roomFrom(start);
      if (into) {
        try {
          setMe(window.localStorage.getItem(ME) ?? "");
        } catch {
          /* private window: they type it again */
        }
        const [words, paper] = [start.get("say") ?? "", start.get("paper")];
        setReal(true);
        setName("");
        setNote({ ...blank(isPaper(paper) ? paper : "white"), words: words.replace(/\s+/g, " ").trim().slice(0, LIMITS.words) });
        setRoom(into);
        return;
      }
      const l = await decode(code);
      if (!l) {
        setProblem(LOST);
        return;
      }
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

  /* A room is read when it is opened and each time the page comes back. */
  const last = useRef({ note: "", sent: "" });
  useEffect(() => {
    if (!room) return;
    let gone = false;
    last.current = { note: "", sent: "" };
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const h = await listen(room);
        if (gone) return;
        if (!h.ready) {
          setProblem("Sending isn’t switched on yet.");
          return;
        }
        if (h.sent && h.sent.id !== last.current.sent) {
          last.current.sent = h.sent.id;
          setSent({ note: shown(room, h.sent, otherOf(room).as), id: ++count.current });
        }
        if (h.note) {
          setHeard(true);
          setName(h.note.name);
          if (isZone(h.note.zone)) setZone(h.note.zone);
          if (h.note.id !== last.current.note) {
            last.current.note = h.note.id;
            /* Not over something half written. */
            const from = { note: shown(room, h.note, room.as), id: ++count.current };
            setNote((n) => {
              if (isBlank(n)) setInbox(from);
              return n;
            });
          }
        }
      } catch (e) {
        if (!gone) setProblem((e as Error).message);
      }
    };
    void check();
    const id = window.setInterval(check, 20_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      gone = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [room]);

  const friend = name.trim() || "your friend";
  const Friend = name.trim() || "Your friend";
  const at = now === null ? null : picked === null ? now : nextAt(picked, now);
  const here = at === null ? null : new Date(at);
  const myMinute = here ? here.getHours() * 60 + here.getMinutes() : null;
  const theirMinute = at === null ? null : clock(at, zone).minute;
  const theyAreUp = theirMinute !== null && awake(theirMinute);

  /* The answer waits for them to be awake. Dragging the ruler to their
     morning is enough to get it. */
  useEffect(() => {
    if (!owed || !theyAreUp || real) return;
    const id = window.setTimeout(() => {
      setOwed(false);
      setInbox({ note: replies[(((sent?.id ?? 1) - 1) >> 1) % replies.length], id: ++count.current });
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
    setLive(points.current);
  };
  const move = (e: RPointer<HTMLDivElement>) => {
    if (pen.current !== e.pointerId) return;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const c of all.length ? all : [e.nativeEvent]) {
      const p = pointAt(c);
      const q = points.current[points.current.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 3) points.current = [...points.current, p];
    }
    setLive(points.current);
  };
  const up = (e: RPointer<HTMLDivElement>) => {
    if (pen.current !== e.pointerId) return;
    pen.current = null;
    setLive(null);
    const made = simplify(points.current).slice(0, Math.max(1, LIMITS.points - pointCount(note)));
    setNote((n) => ({ ...n, strokes: [...n.strokes, made] }));
  };

  /** Takes back the last thing: a stroke, then the photo, then the words. */
  const undo = () =>
    setNote((n) =>
      n.strokes.length
        ? { ...n, strokes: n.strokes.slice(0, -1) }
        : n.picture
          ? { ...n, picture: null }
          : { ...n, words: "" },
    );

  const suggest = () => {
    lastWords.current = (lastWords.current + 1) % kindWords.length;
    setNote((n) => ({ ...n, words: kindWords[lastWords.current] }));
  };

  const photo = async (file: File | undefined) => {
    if (!file) return;
    try {
      const picture = await readPhoto(file);
      setNote((n) => ({ ...n, picture }));
      setProblem("");
    } catch {
      setProblem("That photo wouldn’t open. Try a JPG or a PNG.");
    }
  };

  const paint = (paper: PaperId) => setNote((n) => ({ ...n, paper }));

  /* ------------------------------------------------------- the sending */

  const land = useCallback((n: Note) => {
    setFlying(null);
    setSent({ note: n, id: ++count.current });
    setOwed(true);
  }, []);

  const send = async () => {
    if (isBlank(note) || flying || sending) return;
    const going = { ...note, words: note.words.trim() };
    if (room) {
      setSending(true);
      setProblem("");
      try {
        await leave(room, going, me.trim(), myZone());
      } catch (e) {
        setProblem((e as Error).message);
        return;
      } finally {
        setSending(false);
      }
    }
    setNote(blank(note.paper));
    setMode("write");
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
        { transform: "none" },
        { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})` },
      ],
      { duration: FLIGHT, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" },
    );
    run.onfinish = () => land(flying);
    return () => run.cancel();
  }, [flying, land]);

  /** The link to pass on: the other half of a room, or this note whole. */
  const share = async () => {
    const url = room
      ? linkOf(otherOf(room))
      : sent
        ? `${window.location.origin}/friend#${await encode({ note: sent.note, from: me.trim(), to: name.trim(), zone: myZone() })}`
        : "";
    if (!url) return;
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

  const rename = (v: string) => {
    setMe(v);
    if (!room) return;
    try {
      window.localStorage.setItem(ME, v);
    } catch {
      /* private window */
    }
  };

  const status = problem
    ? problem
    : sending
      ? "Sending"
      : inbox
        ? `From ${friend}`
        : flying
          ? "On its way"
          : sent
            ? theyAreUp || real
              ? `It’s on ${friend}’s widget`
              : `${Friend} is asleep. It’ll be there in the morning.`
            : "";

  const canShare = room ? !heard && !problem : sent && !flying && !problem;
  const shareLabel = room
    ? "Copy your friend’s link"
    : real
      ? `Get the link for ${friend}`
      : "Send it to someone for real";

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
            style={paperStyle(sent?.note.paper ?? "white")}
            role="img"
            aria-label={`${Friend}’s widget${sent?.note.words ? `: ${sent.note.words}` : sent ? ", with your picture on it" : ""}`}
          >
            {sent ? <NoteView key={sent.id} note={sent.note} replay /> : <Clock minute={theirMinute} />}
          </div>
          <div className={styles.label}>
            <input
              className={styles.name}
              value={name}
              maxLength={LIMITS.name}
              readOnly={!!room}
              placeholder={room ? "Your friend" : "Their name"}
              aria-label="Your friend’s name"
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
            {room ? (
              <span className={styles.city}>{heard ? cityOf(zone) : ""}</span>
            ) : (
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
            )}
          </div>
        </div>

        {/* mine */}
        <div className={styles.side} data-who="me">
          <div className={styles.over}>
            <div
              ref={mineRef}
              className={styles.widget}
              style={paperStyle((inbox?.note ?? note).paper)}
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
                    <svg
                      className={styles.strokes}
                      viewBox={`0 0 ${SIDE} ${SIDE}`}
                      data-over={note.picture ? "" : undefined}
                      aria-hidden="true"
                    >
                      <path d={strokePath(live)} />
                    </svg>
                  ) : null}
                  {mode === "write" ? (
                    <label className={styles.words} data-size={wordSize(note.words)} data-over={note.picture ? "" : undefined} data-field="">
                      <span className={styles.grow} data-text={`${note.words || "Say something kind"}\u200b`}>
                        <textarea
                          ref={wordsRef}
                          rows={1}
                          value={note.words}
                          maxLength={LIMITS.words}
                          placeholder="Say something kind"
                          aria-label={`Words for ${friend}`}
                          onChange={(e) => setNote((n) => ({ ...n, words: e.target.value.replace(/\n/g, " ") }))}
                        />
                      </span>
                    </label>
                  ) : isBlank(note) && !live ? (
                    <p className={styles.hint}>Draw something for {friend}</p>
                  ) : null}
                </>
              )}
            </div>
            {flying ? (
              <div ref={ghostRef} className={`${styles.widget} ${styles.ghost}`} style={paperStyle(flying.paper)} aria-hidden="true">
                <NoteView note={flying} />
              </div>
            ) : null}
          </div>
          <div className={styles.label}>
            <input
              className={styles.name}
              value={me}
              maxLength={LIMITS.name}
              placeholder={room ? "Your name" : "You"}
              aria-label="Your name"
              autoComplete="off"
              onChange={(e) => rename(e.target.value)}
            />
            <span className={styles.city}>{now === null ? "" : cityOf(myZone())}</span>
          </div>
        </div>
      </div>

      <div className={styles.tools} role="group" aria-label="Your widget">
        {inbox ? (
          <button type="button" className={styles.send} onClick={() => setInbox(null)}>
            Write back
          </button>
        ) : (
          <>
            <div className={styles.modes}>
              <button
                type="button"
                aria-pressed={mode === "write"}
                onClick={() => {
                  setMode("write");
                  window.requestAnimationFrame(() => wordsRef.current?.focus());
                }}
              >
                Write
              </button>
              <button type="button" onClick={() => fileRef.current?.click()}>
                Photo
              </button>
              <button type="button" aria-pressed={mode === "draw"} onClick={() => setMode("draw")}>
                Draw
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
            <div className={styles.papers} role="group" aria-label="Colour">
              {papers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={styles.paper}
                  style={{ "--c": p.ground } as CSSProperties}
                  aria-label={p.name}
                  aria-pressed={note.paper === p.id}
                  onClick={() => paint(p.id)}
                />
              ))}
            </div>
            {isBlank(note) && mode === "write" ? (
              <button type="button" className={styles.quiet} onClick={suggest}>
                Suggest
              </button>
            ) : (
              <button type="button" className={styles.quiet} disabled={isBlank(note)} onClick={undo}>
                Undo
              </button>
            )}
            <button type="button" className={styles.send} disabled={isBlank(note) || !!flying || sending} onClick={() => void send()}>
              Send
            </button>
          </>
        )}
      </div>

      <div className={styles.status}>
        <p role="status">{status}</p>
        {canShare ? (
          link.state === "shown" ? (
            <input readOnly value={link.url} aria-label="The link" onFocus={(e) => e.target.select()} />
          ) : (
            <button type="button" onClick={() => void share()}>
              {link.state === "copied" ? "Link copied" : shareLabel}
            </button>
          )
        ) : null}
      </div>

      {room && !heard ? null : at !== null && myMinute !== null ? (
        <CallRuler minute={myMinute} at={at} live={picked === null} zone={zone} name={friend} onPick={setPicked} />
      ) : (
        <div className={styles.call} style={{ visibility: "hidden" }} />
      )}
    </main>
  );
}

/** With nothing on it, a widget is a clock. */
function Clock({ minute }: { minute: number | null }) {
  const [t, half] = minute === null ? ["", ""] : say(minute).split(" ");
  return (
    <p className={styles.time}>
      {t} <small>{half}</small>
    </p>
  );
}
