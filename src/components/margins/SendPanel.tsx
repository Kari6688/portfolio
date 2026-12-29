"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { site } from "@/data/site";
import type { Note } from "./types";
import styles from "./margins.module.css";

/** The notes as words, for where only words will go. */
const asText = (notes: Note[]) =>
  notes
    .map((n) =>
      [
        n.anchor.kind === "text" ? `“${n.anchor.quote}”` : "On a picture",
        n.text,
        n.drawing?.length || n.ink ? "(a drawing)" : "",
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");

/**
 * What the paper plane opens. The notes go to Karima's inbox on this site;
 * where that cannot take them, they can be copied or emailed instead, so
 * it is never a button that does nothing.
 */
export default function SendPanel({
  study,
  notes,
  title,
  onClose,
}: {
  study: string;
  notes: Note[];
  title: string;
  onClose: () => void;
}) {
  const [state, setState] = useState<"asking" | "open" | "sending" | "sent" | "shut">("asking");
  const [error, setError] = useState("");
  const [from, setFrom] = useState("");
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let here = true;
    fetch("/api/margins?ready")
      .then((r) => r.json())
      .then((r: { ready?: boolean }) => here && setState(r.ready ? "open" : "shut"))
      .catch(() => here && setState("shut"));
    return () => {
      here = false;
    };
  }, []);

  useEffect(() => {
    if (state === "open" && matchMedia("(pointer: fine)").matches)
      field.current?.focus({ preventScroll: true });
  }, [state]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/margins", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ study, from, phone: window.innerWidth < 768, notes }),
      });
      if (res.ok) {
        setState("sent");
        return;
      }
      const said = (await res.json().catch(() => ({}))) as { error?: string };
      setError(said.error ?? "Couldn’t send them. Try again.");
      setState(res.status === 503 ? "shut" : "open");
    } catch {
      setError("Couldn’t send them. Try again.");
      setState("open");
    }
  };

  const count = `${notes.length} ${notes.length === 1 ? "note" : "notes"}`;
  const mail = `mailto:${site.email}?subject=${encodeURIComponent("Notes in your margins")}&body=${encodeURIComponent(asText(notes).slice(0, 1500))}`;

  return (
    <div className={styles.send} role="dialog" aria-label={title} data-keep="">
      {state === "sent" ? (
        <p role="status">Sent. Thank you for writing in my margins.</p>
      ) : state === "shut" ? (
        <>
          <p>
            Email your notes to <strong>{site.email}</strong>.
            {notes.some((n) => n.ink || n.drawing?.length) ? " Drawings can’t go with them." : null}
          </p>
          <div className={styles.sendRow}>
            <button
              type="button"
              className={styles.sendGo}
              onClick={() =>
                navigator.clipboard
                  .writeText(asText(notes))
                  .then(() => setCopied(true))
                  .catch(() => setError("Couldn’t copy them."))
              }
            >
              {copied ? "Copied" : `Copy ${count}`}
            </button>
            <a href={mail}>Open email</a>
          </div>
        </>
      ) : (
        <form onSubmit={send}>
          <p>{title}</p>
          <input
            ref={field}
            value={from}
            maxLength={120}
            placeholder="Your name or email, if you like"
            aria-label="Your name or email, if you like"
            onChange={(e) => setFrom(e.target.value)}
          />
          <div className={styles.sendRow}>
            <button type="submit" className={styles.sendGo} disabled={state !== "open"}>
              {state === "sending" ? "Sending" : `Send ${count}`}
            </button>
          </div>
        </form>
      )}
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" className={styles.sendClose} aria-label="Close" onClick={onClose}>
        <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5.500 5.500l9 9M14.500 5.500l-9 9" />
        </svg>
      </button>
    </div>
  );
}
