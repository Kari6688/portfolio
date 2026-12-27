"use client";

import { useEffect, useRef, useState } from "react";
import { play, wake } from "@/components/stamps/sound";
import { fit, jobs, wins } from "./facts";
import { calm } from "./sound";
import styles from "./hello.module.css";

type State = "in" | "out" | "stamped";

/** Next month, as a date stamp prints it. */
const nextMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 1)
    .toLocaleDateString("en-US", { month: "short", year: "2-digit" })
    .toUpperCase();
};

/**
 * A library card in the pocket at the back of a book.
 *
 * Pull it out and every job is a loan, out and back. The last line has
 * the reader's company on it and no date: the date stamp is theirs to
 * bring down. Turn it over for the work.
 */
export default function LibraryPass({ company }: { company: string; mail: string }) {
  const [state, setState] = useState<State>("in");
  const [back, setBack] = useState(false);
  const [date, setDate] = useState("");
  const [lift, setLift] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLLIElement>(null);
  const tool = useRef<HTMLButtonElement>(null);
  const grab = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const busy = useRef(false);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  const pull = () => {
    wake();
    play("slide", 0.5, 0.05);
    setState("out");
  };

  /* The stamp goes to the line wherever it is let go from, presses, and
     comes back to where it stands. */
  const press = async (from = { x: 0, y: 0 }) => {
    const t = tool.current;
    const r = row.current;
    if (!t || !r || busy.current || back) return;
    busy.current = true;
    wake();
    t.style.transform = "";
    const a = t.getBoundingClientRect();
    const b = r.getBoundingClientRect();
    /* The rubber is the foot of the tool; the date is the row's middle column. */
    const x = b.left + b.width * 0.64 - (a.left + a.width / 2);
    const y = b.top + b.height * 0.55 - (a.bottom - a.height * 0.04);
    const quick = calm();
    const at = (dx: number, dy: number, r2 = 0) => `translate(${dx}px, ${dy}px) rotate(${r2}deg)`;
    await t
      .animate(
        [
          { transform: at(from.x, from.y, -4) },
          { transform: at(x, y - 46, -6), offset: 0.66, easing: "cubic-bezier(.6,0,.9,.4)" },
          { transform: at(x, y, -3) },
        ],
        { duration: quick ? 1 : 520, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" },
      )
      .finished.catch(() => null);
    if (!live.current) return;
    play("stamp", 0.9, 0.05);
    navigator.vibrate?.(18);
    setDate(nextMonth());
    setState("stamped");
    const home = t.animate(
      [
        { transform: at(x, y, -3) },
        { transform: at(x, y, -3), offset: 0.2 },
        { transform: at(x, y - 50, -7), offset: 0.45 },
        { transform: "none" },
      ],
      { duration: quick ? 1 : 760, easing: "ease-in-out" },
    );
    t.getAnimations().forEach((k) => k !== home && k.cancel());
    await home.finished.catch(() => null);
    busy.current = false;
  };

  const next =
    state === "in"
      ? { say: "Pull the card", go: pull }
      : state === "out" && !back
        ? { say: "Stamp it", go: () => void press() }
        : { say: back ? "Back to the front" : "Turn it over", go: () => setBack((v) => !v) };

  return (
    <>
      <div className={styles.stage}>
        <div className={styles.book}>
          <div className={styles.plate} aria-hidden="true">
            <span>Ex libris</span>
          </div>
          <div
            ref={card}
            className={styles.loan}
            data-state={state === "in" ? "in" : "out"}
            data-held={lift ? "" : undefined}
            style={{ ["--lift" as string]: `${lift}px` }}
            onPointerDown={(e) => {
              if (state !== "in") return;
              e.currentTarget.setPointerCapture(e.pointerId);
              grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
            }}
            onPointerMove={(e) => {
              const g = grab.current;
              if (!g || g.id !== e.pointerId) return;
              const d = Math.min(0, Math.max(-140, e.clientY - g.y));
              if (Math.abs(d) > 4) g.moved = true;
              setLift(d);
            }}
            onPointerUp={(e) => {
              const g = grab.current;
              grab.current = null;
              if (!g) return;
              if (!g.moved || e.clientY - g.y < -36) pull();
              setLift(0);
            }}
            onPointerCancel={() => {
              grab.current = null;
              setLift(0);
            }}
          >
            <div className={styles.loanTurn} data-back={back ? "" : undefined}>
              <div className={styles.loanFace} inert={back}>
                <p className={styles.call}>
                  <span>AFG</span>
                  <span>Nº 0027</span>
                </p>
                <p className={styles.author}>Karima Afghoul</p>
                <p className={styles.subject}>Product &amp; interaction designer</p>
                <p className={styles.cols}>
                  <span>Borrower</span>
                  <span>Out</span>
                  <span>Back</span>
                </p>
                <ul>
                  {jobs.map((j, i) => (
                    <li key={j.role}>
                      <span>
                        <b>{j.place}</b>
                        {j.role}
                      </span>
                      <i style={{ rotate: `${[-3, 2, -1.5, 3][i]}deg` }}>{j.out}</i>
                      <i style={{ rotate: `${[2, -2, 3, 0][i]}deg` }}>{j.back}</i>
                    </li>
                  ))}
                  <li ref={row} className={styles.yours} data-on={state === "stamped" ? "" : undefined}>
                    <span>
                      <b style={{ fontSize: `calc(${fit(company, 16, 12)} * var(--u))` }}>{company}</b>
                      Your next designer
                    </span>
                    <i>{date}</i>
                    <i className={styles.never}>{date ? "NEVER" : ""}</i>
                  </li>
                </ul>
              </div>
              <div className={`${styles.loanFace} ${styles.loanBack}`} inert={!back}>
                <p className={styles.cols}>
                  <span>Also by this designer</span>
                </p>
                {wins.map((w) => (
                  <a key={w.id} href={w.href} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.art} alt="" draggable={false} style={{ objectPosition: w.at }} />
                    <span>
                      <strong>{w.figure}</strong>
                      {w.label}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
          <div className={styles.pocket} aria-hidden="true">
            <span>karidesign.studio</span>
            <small>Please handle with curiosity</small>
          </div>
          <button
            ref={tool}
            type="button"
            className={styles.stamper}
            data-ready={state === "in" ? undefined : ""}
            data-done={back ? "" : undefined}
            disabled={state === "in" || back}
            aria-label={`Stamp the card for ${company}`}
            onPointerDown={(e) => {
              if (busy.current) return;
              wake();
              e.currentTarget.setPointerCapture(e.pointerId);
              grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
            }}
            onPointerMove={(e) => {
              const g = grab.current;
              if (!g || g.id !== e.pointerId) return;
              const x = e.clientX - g.x;
              const y = e.clientY - g.y;
              if (Math.hypot(x, y) > 5) g.moved = true;
              e.currentTarget.style.transform = `translate(${x}px, ${y}px) rotate(-4deg)`;
            }}
            onPointerUp={(e) => {
              const g = grab.current;
              grab.current = null;
              if (!g) return;
              void press({ x: e.clientX - g.x, y: e.clientY - g.y });
            }}
            onPointerCancel={(e) => {
              grab.current = null;
              e.currentTarget.style.transform = "";
            }}
            onClick={(e) => {
              /* A pointer has already pressed it; this is the keyboard. */
              if (e.detail === 0) void press();
            }}
          >
            <svg viewBox="0 0 90 130" aria-hidden="true">
              <defs>
                <linearGradient id="hw" x1="0" x2="1">
                  <stop offset="0" stopColor="#6d2c1c" />
                  <stop offset=".35" stopColor="#b85a3a" />
                  <stop offset="1" stopColor="#5a2115" />
                </linearGradient>
                <linearGradient id="hm" x1="0" x2="1">
                  <stop offset="0" stopColor="#83878d" />
                  <stop offset=".4" stopColor="#eef0f2" />
                  <stop offset="1" stopColor="#6d7178" />
                </linearGradient>
              </defs>
              <path d="M45 2c15 0 23 10 23 21 0 12-11 16-12 30l-1 17H35l-1-17C33 39 22 35 22 23 22 12 30 2 45 2z" fill="url(#hw)" />
              <path d="M31 12c3-4 7-6 12-6" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" fill="none" />
              <rect x="31" y="68" width="28" height="9" rx="2" fill="url(#hm)" />
              <path d="M16 77h58l4 36H12z" fill="url(#hm)" />
              <rect x="22" y="85" width="46" height="18" rx="2" fill="#23242a" />
              <text x="45" y="98" textAnchor="middle" fontSize="11" fill="#fff" fontFamily="var(--font-bit)">DATE</text>
              <rect x="9" y="113" width="72" height="8" rx="1.5" fill="#33343b" />
              <rect x="13" y="121" width="64" height="6" rx="1" fill="#5b3fb0" />
            </svg>
          </button>
        </div>
      </div>
      <div className={styles.act}>
        <button type="button" onClick={next.go}>{next.say}</button>
      </div>
    </>
  );
}
