"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import NavBar from "@/components/shell/NavBar";
import RailNav from "@/components/shell/RailNav";
import SiteFooter from "@/components/shell/SiteFooter";
import {
  ADVENT_MONTH,
  ADVENT_YEAR,
  doors,
  doorFor,
  openDate,
  opensAt,
} from "@/data/advent";
import { demoFor } from "./demos";
import { CELL, spotFor, tidyFor } from "./scatter";
import styles from "./advent.module.css";

const DAY = 86_400_000;

/** "18 Dec" — what fits under a tile this size. */
const shortDate = (day: number) =>
  new Date(ADVENT_YEAR, ADVENT_MONTH - 1, day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });

/** hh:mm:ss, zero-padded, for the last day before a tile opens. */
function clockTo(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
}

/**
 * Twenty-five interactions, on one wall.
 *
 * A wall and not a board. The set runs from a switch to a scrubber, and
 * laying them out as twenty-five identical squares would be a claim that
 * they are twenty-five of the same thing. They are pinned up instead:
 * columns keep them from colliding and reflow them on any screen, and
 * each one takes part of its column at its own size, so no two edges
 * line up and the columns stop reading as columns.
 *
 * It is a calendar, so a day is shut until midnight on it — in the
 * reader's own time, because a calendar that opens on someone else's
 * midnight is wrong twice a day. A shut tile is not hidden and not
 * empty: it is frosted, and it says when it opens. More than a day out
 * that is a date; inside a day it is a clock running down, which is the
 * one piece of information a date cannot give you.
 *
 * Nothing opens in place. A tile is a thumbnail — most of them will be
 * too small to use — so picking one puts it up over a blurred page at
 * the size it was built at, and gives it a URL of its own while it is
 * there. That URL is the link worth posting: it is this wall, with that
 * one thing open on it, and it has its own card when it is pasted.
 */
export default function AdventSurface({ open: from }: { open?: number }) {
  /* Scattered or squared up. Two ways of looking at the same wall, and
     the only control it has left: the set is twenty-five things, which
     is few enough to take in at once and not worth a filter. */
  const [tidy, setTidy] = useState(false);
  const [open, setOpen] = useState<number | null>(from ?? null);
  /* Null until mounted. The server has no business guessing which doors
     are open for a reader whose midnight it does not know, so the first
     paint is every tile shut and the clock arrives with the client. */
  const [now, setNow] = useState<number | null>(null);
  /* The clock only has to be set up once, when it starts. Depending on
     the timestamp itself would tear the interval down and build it again
     every tick. */
  const ticking = now !== null;

  const openCount = useMemo(
    () => (now === null ? 0 : doors.filter((d) => now >= opensAt(d.day)).length),
    [now],
  );

  /* A second at a time only while something is actually counting down;
     the rest of the month a minute is plenty and twenty-five tiles are
     not re-rendered sixty times for nothing. */
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const soon = doors.some((d) => {
      const left = opensAt(d.day) - Date.now();
      return left > 0 && left < DAY;
    });
    const id = window.setInterval(tick, soon ? 1000 : 30_000);
    return () => window.clearInterval(id);
  }, [ticking]);

  /* The URL is the state. Pushed rather than navigated: it is the same
     wall either way, and a round trip to the server to put a panel over
     it would be a page load to open a lightbox. */
  const show = useCallback((day: number | null) => {
    setOpen(day);
    window.history.pushState(null, "", day === null ? "/25" : `/25/${day}`);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const m = window.location.pathname.match(/^\/25\/(\d+)/);
      setOpen(m ? Number(m[1]) : null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(null);
      if (e.key === "ArrowRight" && open < 25) show(open + 1);
      if (e.key === "ArrowLeft" && open > 1) show(open - 1);
    };
    window.addEventListener("keydown", onKey);
    /* The page behind does not scroll under the panel. */
    const had = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = had;
    };
  }, [open, show]);

  const lit = open === null ? undefined : doorFor(open);
  const Lit = lit ? demoFor(lit.day) : null;
  const litOpen = !!lit && now !== null && now >= opensAt(lit.day);

  /* What a shut tile says: a date while it is more than a day out, and
     a clock once it is inside one. Short, because the caption is as
     wide as the tile over it and the tiles here are small. */
  const standing = (day: number) => {
    const date = shortDate(day);
    if (now === null) return { open: false, label: date };
    const left = opensAt(day) - now;
    if (left <= 0) return { open: true, label: "" };
    if (left < DAY) return { open: false, label: clockTo(left), ticking: true };
    return { open: false, label: date };
  };

  return (
    <div className={styles.page} data-lit={open !== null ? "" : undefined}>
      {/*
        The menu, but not the identity above it. Every other page on this
        site starts where the identity ends, and this one does not: it is
        twenty-five things to look at rather than something to read, and
        a name, a title and a paragraph were a screen of type standing
        between a visitor and the only thing on the page. The one line
        left over the wall says what is open and what to show, which is a
        caption on it rather than a header over it.

        The menu stays, because taking the heading off a page is not the
        same as taking the way out of it. It costs nothing below 1081px —
        the rail is not drawn there at all and the column goes with it —
        so the wall still has the whole page on a laptop and a phone, and
        gives up the margin only where there is margin to give.
      */}
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <RailNav />
        </div>

        <div className={styles.bodyMain}>
          <div className={styles.controls}>
            <p className={`${styles.state} bit`} aria-live="polite">
              <span className={styles.stateOn}>{openCount} open</span>
              <span aria-hidden="true"> · </span>
              {25 - openCount} to come
            </p>

            {/*
              Two ways of looking at the wall, drawn rather than named.
              The scatter is what the page is, and squaring it up is the
              one thing anyone wants from a scatter — a word for either
              would be longer than the picture of it.
            */}
            <div className={styles.modes} role="group" aria-label="Layout">
              <button
                type="button"
                className={styles.mode}
                data-on={tidy ? undefined : ""}
                aria-pressed={!tidy}
                onClick={() => setTidy(false)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="3.2" cy="4.4" r="1.5" />
                  <circle cx="9.1" cy="2.9" r="1.5" />
                  <circle cx="13.1" cy="6.4" r="1.5" />
                  <circle cx="5.9" cy="9.6" r="1.5" />
                  <circle cx="11.4" cy="12.6" r="1.5" />
                  <circle cx="2.6" cy="13.1" r="1.5" />
                </svg>
                <span className="visually-hidden">Scattered</span>
              </button>

              <button
                type="button"
                className={styles.mode}
                data-on={tidy ? "" : undefined}
                aria-pressed={tidy}
                onClick={() => setTidy(true)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="3" cy="3" r="1.5" />
                  <circle cx="8" cy="3" r="1.5" />
                  <circle cx="13" cy="3" r="1.5" />
                  <circle cx="3" cy="8" r="1.5" />
                  <circle cx="8" cy="8" r="1.5" />
                  <circle cx="13" cy="8" r="1.5" />
                  <circle cx="3" cy="13" r="1.5" />
                  <circle cx="8" cy="13" r="1.5" />
                  <circle cx="13" cy="13" r="1.5" />
                </svg>
                <span className="visually-hidden">In order</span>
              </button>
            </div>
          </div>

          {/*
            A canvas, not a flow. The wall is one screen and nothing
            scrolls, so every tile has a real place on a box of a known
            size — its own cell, nudged off centre and sized a little
            differently from its neighbours. A tile never leaves its
            cell, so no two can collide however the window is resized.
          */}
          <div
            className={styles.wall}
            data-tidy={tidy ? "" : undefined}
            style={{
              ["--colw" as string]: CELL.w.toFixed(4),
              ["--rowh" as string]: CELL.h.toFixed(4),
              ["--jam" as string]: String(CELL.jam),
            }}
          >
            {doors.map((door, nth) => {
              const spot = tidy ? tidyFor(nth) : spotFor(door.day, nth);
              const st = standing(door.day);
              const Demo = demoFor(door.day);
              return (
                <div
                  className={styles.cell}
                  key={door.day}
                  style={{
                    ["--x" as string]: spot.x.toFixed(3),
                    ["--y" as string]: spot.y.toFixed(3),
                    ["--h" as string]: spot.h.toFixed(3),
                    ["--r" as string]: String(spot.r),
                  }}
                >
                  {/*
                    A div and not a button, because an open tile has a
                    working demo in it and a button inside a button is
                    not HTML. `inert` is what keeps that honest: the
                    demo renders and moves, and nothing in it can be
                    clicked or tabbed to, so the tile is the only thing
                    anyone can press and pressing it opens the panel
                    where the demo is usable at full size.
                  */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`${door.day} of 25 — ${door.title}`}
                    className={styles.tile}
                    data-shut={st.open ? undefined : ""}
                    onClick={() => show(door.day)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        show(door.day);
                      }
                    }}
                  >
                    <span className={styles.tileArt}>
                      {/* Shut: frosted, with nothing behind it to make
                          out. Open and built: the thing itself, small.
                          Open and not built: the same frost, which is
                          the truth rather than an apology. */}
                      {st.open && Demo ? (
                        <span className={styles.tilePeek} inert>
                          <Demo />
                        </span>
                      ) : (
                        <span className={styles.frost} aria-hidden="true">
                          <span className={styles.frostNum}>
                            {String(door.day).padStart(2, "0")}
                          </span>
                        </span>
                      )}
                    </span>

                    {/* The number, then what the day is doing. Two
                        short lines rather than one long one: the
                        caption is only ever as wide as the tile over
                        it, and these tiles are a hundred pixels. */}
                    <span className={styles.tileFoot}>
                      <span className={`${styles.tileDay} bit`}>
                        {String(door.day).padStart(2, "0")}
                      </span>
                      <span
                        className={styles.tileSay}
                        data-tick={st.ticking ? "" : undefined}
                      >
                        {st.open ? door.title : st.label}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <SiteFooter />
        </div>
      </div>

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active="advent" />
        </div>
      </div>

      {/*
        Over the page, not instead of it. The wall stays where it was and
        is blurred behind the panel rather than replaced, so closing puts
        you back exactly where you were looking — and so the thing on top
        reads as one of the wall's tiles picked up rather than as a
        different page that happens to have arrived.
      */}
      {lit ? (
        <div
          className={styles.lamp}
          role="dialog"
          aria-modal="true"
          /* A shut door does not say what is behind it, by name or by
             any other means. The day and when it opens is all there is
             to announce, which is all there is to see. */
          aria-label={
            litOpen
              ? `${lit.day} of 25 — ${lit.title}`
              : `${lit.day} of 25 — opens ${openDate(lit.day)}`
          }
        >
          <button
            type="button"
            className={styles.lampBack}
            aria-label="Close"
            onClick={() => show(null)}
          />

          <div className={styles.lampBody}>
            {/* Inside the card, not loose in the corner of the window:
                it closes this, so it belongs to this. Outside the
                scroller, so it stays put while the card scrolls. */}
            <button
              type="button"
              className={styles.lampX}
              onClick={() => show(null)}
            >
              <span aria-hidden="true">×</span>
              <span className="visually-hidden">Close</span>
            </button>

            <div className={styles.lampScroll}>
            {/*
              Shut is shut. No number, no date, no title and no premise:
              the whole card is the frosted glass, and what is behind it
              stays behind it until the day. Everything that was written
              here is on the tile the panel was opened from — the day,
              and either the date or the clock running down to it — so
              nothing is lost by the panel keeping quiet, and the thing
              it is protecting is the one thing worth protecting.
            */}
            <div className={styles.lampArt} data-shut={litOpen ? undefined : ""}>
              {litOpen && Lit ? <Lit /> : null}
            </div>

            {litOpen ? (
              <div className={styles.lampSay}>
                <p className={`${styles.lampNum} bit`}>
                  {String(lit.day).padStart(2, "0")} / 25 · {lit.kind}
                </p>
                <p className={styles.lampTitle}>{lit.title}</p>
                <p className={styles.lampNote}>{lit.premise}</p>
              </div>
            ) : null}
            </div>
          </div>

          <div className={styles.lampNav}>
            <button
              type="button"
              className={`${styles.lampStep} bit`}
              disabled={lit.day <= 1}
              onClick={() => show(lit.day - 1)}
            >
              ‹ Before
            </button>
            <button
              type="button"
              className={`${styles.lampStep} bit`}
              disabled={lit.day >= 25}
              onClick={() => show(lit.day + 1)}
            >
              After ›
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
