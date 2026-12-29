"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { boxOf, outline } from "./ink";
import { Sketch } from "./NoteCard";
import type { Note, Sent, SentLine } from "./types";
import styles from "./inbox.module.css";

const PAGE = 12;

async function ask<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? "That didn’t work.");
  return body;
}

function Lines({ note }: { note: Note }) {
  const ink = note.ink ?? [];
  const pad = Math.max(...ink.map((s) => s.width)) / 2 + 2;
  const b = boxOf(ink.flatMap((s) => s.pts));
  return (
    <svg
      className={styles.lines}
      viewBox={`${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`}
      style={{ width: b.w + pad * 2 }}
      role="img"
      aria-label="Drawn by hand"
    >
      {ink.map((s, i) => (
        <path key={i} d={outline(s.width, s.pts)} fill={s.color} />
      ))}
    </svg>
  );
}

function Entry({ line, study, onGone }: { line: SentLine; study: string; onGone: () => void }) {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);

  useEffect(() => {
    let here = true;
    ask<Sent>(`/api/margins?id=${line.id}`)
      .then((s) => here && setNotes(s.notes))
      .catch((e: Error) => here && setError(e.message));
    return () => {
      here = false;
    };
  }, [line.id]);

  return (
    <li className={styles.entry}>
      <header>
        <h2>{line.from || "Someone"}</h2>
        <p>
          {new Date(line.at).toLocaleString("en-US", {
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
          , on “{study}”, from a {line.phone ? "phone" : "computer"}
        </p>
      </header>
      {notes?.map((n) => (
        <div className={styles.note} key={n.id}>
          <p className={styles.quote}>{n.anchor.kind === "text" ? n.anchor.quote : "On a picture"}</p>
          <div style={{ color: n.color }}>
            {n.text ? <p className={styles.words}>{n.text}</p> : null}
            {n.drawing?.length ? <Sketch drawing={n.drawing} /> : null}
            {n.ink?.length ? <Lines note={n} /> : null}
          </div>
        </div>
      ))}
      {error ? <p role="alert">{error}</p> : null}
      <footer>
        <Link href={`/work/${line.study}?sent=${line.id}`}>See them on the page</Link>
        <button
          type="button"
          onBlur={() => setSure(false)}
          onClick={() => {
            if (!sure) setSure(true);
            else
              ask(`/api/margins?id=${line.id}`, { method: "DELETE" })
                .then(onGone)
                .catch((e: Error) => setError(e.message));
          }}
        >
          {sure ? "Delete for good" : "Delete"}
        </button>
      </footer>
    </li>
  );
}

/** Everything sent from the margins, newest first, for Karima alone. */
export default function Inbox({
  ready,
  signedIn,
  studies,
}: {
  ready: boolean;
  signedIn: boolean;
  studies: Record<string, string>;
}) {
  const [authed, setAuthed] = useState(signedIn);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState<SentLine[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    ask<{ sent: SentLine[] }>("/api/margins")
      .then((r) => setSent(r.sent))
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(() => {
    if (ready && authed) load();
  }, [ready, authed, load]);

  const signIn = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    ask("/api/objects/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ passcode: code }),
    })
      .then(() => setAuthed(true))
      .catch((e: Error) => setError(e.message));
  };

  return (
    <main className={styles.page}>
      <h1>Notes in your margins</h1>
      {!ready ? (
        <p>
          The inbox isn’t set up yet. The Vercel project needs an Upstash Redis store and an
          OBJECTS_PASSCODE.
        </p>
      ) : !authed ? (
        <form onSubmit={signIn}>
          <input
            type="password"
            autoComplete="current-password"
            value={code}
            aria-label="Passcode"
            placeholder="Passcode"
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit">Open</button>
        </form>
      ) : sent?.length ? (
        <>
          <ol>
            {sent.slice(0, shown).map((line) => (
              <Entry
                key={line.id}
                line={line}
                study={studies[line.study] ?? line.study}
                onGone={() => setSent((s) => s?.filter((l) => l.id !== line.id) ?? null)}
              />
            ))}
          </ol>
          {sent.length > shown ? (
            <button type="button" onClick={() => setShown(shown + PAGE)}>
              Older
            </button>
          ) : null}
        </>
      ) : sent ? (
        <p>Nobody has sent any yet.</p>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
    </main>
  );
}
