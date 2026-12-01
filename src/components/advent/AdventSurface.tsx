"use client";

import { useDialKit } from "dialkit";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import NavBar from "@/components/shell/NavBar";
import RailNav from "@/components/shell/RailNav";
import {
  ADVENT_MONTH,
  ADVENT_YEAR,
  doors,
  doorFor,
  openDate,
  opensAt,
} from "@/data/advent";
import { demoFor } from "./demos";
import {
  GRID,
  cellSize,
  cellsFor,
  dealFor,
  spotFor,
  tidyFor,
  type Grid,
} from "./scatter";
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
  /*
    In order or at random. Two ways of looking at the same wall, and
    the only control it has left: the set is twenty-five things, which
    is few enough to take in at once and not worth a filter.

    Order is what the page opens on. It is a calendar — the numbers
    run one to twenty-five and reading them in that order is the first
    thing anyone does with it — and the scatter is the second look
    rather than the first.

    Random is random. The seed is what makes it so: pressing it again
    deals the cells out afresh, so it is a wall being shuffled rather
    than one arrangement with a switch in front of it.
  */
  const [tidy, setTidy] = useState(true);
  const [seed, setSeed] = useState(1);
  const [open, setOpen] = useState<number | null>(from ?? null);
  /* Null until mounted. The server has no business guessing which doors
     are open for a reader whose midnight it does not know, so the first
     paint is every tile shut and the clock arrives with the client. */
  const [now, setNow] = useState<number | null>(null);
  /* The clock only has to be set up once, when it starts. Depending on
     the timestamp itself would tear the interval down and build it again
     every tick. */
  const ticking = now !== null;

  /*
    The wall's own numbers, live.

    Everything the layout turns on is here rather than hard-set in the
    stylesheet, because these are the numbers worth turning: how the
    cells are cut, how much of its cell a tile takes, how big the type
    under it is. The defaults are the design — the panel only shows in
    development or behind ?dials, and with it shut the page renders
    exactly as it would without any of this.
  */
  const dials = useDialKit(
    "Playground wall",
    {
      grid: {
        columns: [GRID.cols, 3, 10, 1],
        rows: [GRID.rows, 2, 7, 1],
        /* Every other column dropped by this much of a cell. */
        stagger: [GRID.stagger, 0, 0.6, 0.02],
        /* Cells left empty, so the scatter has holes in it. */
        gaps: [GRID.gaps, 0, 8, 1],
      },
      size: {
        /* The share of its cell the biggest tile takes. The rest is the
           nudge's, which is what keeps two tiles from ever meeting. */
        tile: [GRID.jam, 0.4, 0.98, 0.01],
        /* How much smaller the smallest tile is than the biggest. */
        variation: [GRID.small, 0.4, 1, 0.01],
        corner: [5, 0, 24, 1],
      },
      spacing: {
        /* What the caption takes under the art, in rem. */
        caption: [1.875, 0.75, 4, 0.0625],
        gap: [0.3125, 0, 1.5, 0.0625],
        /* The air between the control row and the canvas, in rem. */
        top: [1, 0, 5, 0.125],
      },
      type: {
        day: [0.6875, 0.5, 1.5, 0.0625],
        caption: [0.625, 0.5, 1.5, 0.0625],
        /* The big number on a shut tile, as a share of the tile. */
        number: [26, 8, 60, 1],
      },
      arrange: {
        _collapsed: true,
        /* Pick a tile up and put it where you want it. */
        move: false,
        reset: { type: "action" },
        copy: { type: "action" },
      },
    },
    {
      id: "advent-wall",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("reset")) setPlaced({});
        if (path.endsWith("copy")) copyPlaced();
      },
    },
  );

  const grid: Grid = useMemo(
    () => ({
      cols: Math.round(dials.grid.columns),
      rows: Math.round(dials.grid.rows),
      stagger: dials.grid.stagger,
      jam: dials.size.tile,
      small: dials.size.variation,
      gaps: Math.round(dials.grid.gaps),
    }),
    [
      dials.grid.columns,
      dials.grid.rows,
      dials.grid.stagger,
      dials.grid.gaps,
      dials.size.tile,
      dials.size.variation,
    ],
  );
  const cells = useMemo(() => cellsFor(grid, doors.length), [grid]);
  const deal = useMemo(
    () => dealFor(cells, doors.length, seed),
    [cells, seed],
  );
  const size = useMemo(() => cellSize(grid), [grid]);

  /* Where a tile has been dragged to, as a percentage of the canvas.
     An offset rather than a position, so a hand-placed tile still moves
     with the grid when the grid is retuned. */
  const [placed, setPlaced] = useState<Record<number, [number, number]>>({});
  const wallRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: number;
    day: number;
    x: number;
    y: number;
    from: [number, number];
    moved: boolean;
  } | null>(null);
  const swallowRef = useRef(false);

  /* The panel can set values but it cannot carry a record out, so the
     one way to keep an arrangement is to take the numbers away with
     you. They go on the clipboard in the shape scatter.ts wants. */
  /*
    Picking a tile up. Only when the panel asks for it — the wall's job
    is to be looked at, and a tile that slid under the pointer every
    time it was pressed would be a wall you could not open anything on.
    The offset is in percentages of the canvas rather than pixels, so an
    arrangement survives the window being resized and means the same
    thing on another screen.
  */
  const onTileDown =
    (day: number) => (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dials.arrange.move || e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        id: e.pointerId,
        day,
        x: e.clientX,
        y: e.clientY,
        from: placed[day] ?? [0, 0],
        moved: false,
      };
    };

  const onTileMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const box = wallRef.current?.getBoundingClientRect();
    if (!d || d.id !== e.pointerId || !box) return;
    const dx = ((e.clientX - d.x) / box.width) * 100;
    const dy = ((e.clientY - d.y) / box.height) * 100;
    if (Math.abs(e.clientX - d.x) > 3 || Math.abs(e.clientY - d.y) > 3) {
      d.moved = true;
    }
    setPlaced((was) => ({
      ...was,
      [d.day]: [d.from[0] + dx, d.from[1] + dy],
    }));
  };

  const onTileUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    /* A pointer that moved is a gesture, and the click the browser is
       about to synthesise from it is not a second decision. */
    if (d.moved) swallowRef.current = true;
  };

  const copyPlaced = useCallback(() => {
    const rows = Object.entries(placed)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([d, [x, y]]) => `  ${d}: [${x.toFixed(2)}, ${y.toFixed(2)}],`)
      .join("\n");
    void navigator.clipboard?.writeText(
      `/* Hand-placed on the wall, as percentages of the canvas. */\n` +
        `export const PLACED: Record<number, [number, number]> = {\n${rows}\n};\n`,
    );
  }, [placed]);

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
              Reading the numbers in order is what a calendar is for, so
              that is the first of them and the one the page opens on;
              the scatter is the second look. A word for either would be
              longer than the picture of it.

              Random is a button rather than a state: pressing it while
              it is already on deals the cells out again, which is what
              "random" means to anyone who presses it twice.
            */}
            <div className={styles.modes} role="group" aria-label="Layout">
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

              <button
                type="button"
                className={styles.mode}
                data-on={tidy ? undefined : ""}
                aria-pressed={!tidy}
                onClick={() => {
                  setTidy(false);
                  setSeed((n) => n + 1);
                }}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="3.2" cy="4.4" r="1.5" />
                  <circle cx="9.1" cy="2.9" r="1.5" />
                  <circle cx="13.1" cy="6.4" r="1.5" />
                  <circle cx="5.9" cy="9.6" r="1.5" />
                  <circle cx="11.4" cy="12.6" r="1.5" />
                  <circle cx="2.6" cy="13.1" r="1.5" />
                </svg>
                <span className="visually-hidden">
                  {tidy ? "Scatter them" : "Scatter them again"}
                </span>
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
            ref={wallRef}
            className={styles.wall}
            data-tidy={tidy ? "" : undefined}
            data-move={dials.arrange.move ? "" : undefined}
            style={{
              ["--colw" as string]: size.w.toFixed(4),
              ["--rowh" as string]: size.h.toFixed(4),
              ["--jam" as string]: String(size.jam),
              ["--cap" as string]: `${dials.spacing.caption}rem`,
              ["--capgap" as string]: `${dials.spacing.gap}rem`,
              ["--top" as string]: `${dials.spacing.top}rem`,
              ["--corner" as string]: `${dials.size.corner}px`,
              ["--day-size" as string]: `${dials.type.day}rem`,
              ["--say-size" as string]: `${dials.type.caption}rem`,
              ["--num-size" as string]: `${dials.type.number}cqw`,
            }}
          >
            {doors.map((door, nth) => {
              const base = tidy
                ? tidyFor(nth, grid)
                : spotFor(door.day, deal[nth % deal.length], grid, seed);
              /* Hand-placing is the scatter's. In order the wall is a
                 grid of twenty-five in a row, and a tile nudged out of
                 line would be the one thing that view exists to not
                 have. */
              const put = tidy ? undefined : placed[door.day];
              const spot = put
                ? { ...base, x: base.x + put[0], y: base.y + put[1] }
                : base;
              const st = standing(door.day);
              const Demo = demoFor(door.day);
              return (
                <div
                  className={styles.cell}
                  key={door.day}
                  data-held={
                    dragRef.current?.day === door.day ? "" : undefined
                  }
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
                    onPointerDown={onTileDown(door.day)}
                    onPointerMove={onTileMove}
                    onPointerUp={onTileUp}
                    onPointerCancel={onTileUp}
                    onClick={() => {
                      if (swallowRef.current) {
                        swallowRef.current = false;
                        return;
                      }
                      show(door.day);
                    }}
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
        </div>
      </div>

      {/*
        No sign-off under the wall. Every other page ends on one because
        every other page is read to the end and then wants somewhere to
        go next; this one is a single screen that never scrolls, so the
        line was not an ending — it was a strip of the canvas spent on
        links that are already in the margin.

        The bar stays. It is not drawn above 1081px, where the menu in
        the margin is the nav; below it, it is the only way off the page.
      */}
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
