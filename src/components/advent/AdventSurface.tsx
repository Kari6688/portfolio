"use client";

import { useDialKit } from "dialkit";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import NavBar from "@/components/shell/NavBar";
import RailNav from "@/components/shell/RailNav";
import {
  ADVENT_MONTH,
  ADVENT_YEAR,
  dayCount,
  doors,
  doorFor,
  lastDay,
  openDate,
  opensAt,
} from "@/data/advent";
import { demoFor, previewFor } from "./demos";
import styles from "./advent.module.css";

const DAY = 86_400_000;

/*
  "Dec 18" — what fits under a tile this size.

  A fixed locale, not the reader's. The site is in English and this is
  the one date on it that has to be the same two words on every tile at
  every width; left to the browser it is "18 Dec." in Canada and "18.
  Dez." in Germany, and a caption that changes length by locale is a
  caption that wraps on some of them.
*/
const shortDate = (day: number) =>
  new Date(ADVENT_YEAR, ADVENT_MONTH - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

/*
  A shadow as a depth, not as a list of offsets.

  One number for how far off the wall a thing stands, and one for how
  dark the room is. Three layers under the hairline: a tight contact
  shadow that keeps the edge sitting on the page, a middle one for the
  body, and a wide soft one that is only there when it is lifted — the
  way a card held over a table throws a sharp shadow at its foot and a
  blur everywhere else. A single layer of the same size reads as a grey
  smudge round the thing rather than as height.
*/
const INK = "20, 18, 40";
const px = (n: number) => `${Math.round(n * 100) / 100}px`;
function depth(d: number, dark: number, ring = "0 0 0 1px var(--chip-line)") {
  if (d <= 0 || dark <= 0) return ring;
  return [
    ring,
    `0 ${px(Math.min(d * 0.08, 1.5))} ${px(Math.min(d * 0.2, 3))} rgba(${INK}, ${(dark * 0.55).toFixed(3)})`,
    `0 ${px(d * 0.35)} ${px(d * 0.8)} ${px(-d * 0.15)} rgba(${INK}, ${(dark * 0.6).toFixed(3)})`,
    `0 ${px(d)} ${px(d * 2)} ${px(-d * 0.5)} rgba(${INK}, ${dark.toFixed(3)})`,
  ].join(", ");
}

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
      /* Tuned on the wall and read back off the panel. */
      grid: {
        columns: [6, 2, 8, 1],
      },
      size: {
        /* Width over height. Portrait below 1, landscape above. */
        shape: [0.8, 0.5, 1.6, 0.02],
        corner: [5, 0, 24, 1],
      },
      spacing: {
        /* Between tiles, across and down, in rem. */
        across: [1.875, 0, 6, 0.125],
        down: [2.75, 0, 8, 0.125],
        /* Between a tile and its caption, in rem. */
        caption: [1.25, 0, 2, 0.0625],
        /* The air between the control row and the wall, in rem. */
        top: [2.625, 0, 5, 0.125],
      },
      type: {
        caption: [0.75, 0.5, 1.5, 0.0625],
        /* The big number on a shut tile, as a share of the tile. */
        number: [17, 8, 60, 1],
      },
      /* How a tile becomes the panel and goes back again. */
      open: {
        /* Grow the panel out of the tile that was pressed, or just
           lift it into place in the middle of the page. */
        fromTile: true,
        duration: [520, 120, 1400, 10],
        /* Past 0 the panel overshoots and settles; 0 is a plain ease. */
        overshoot: [0.14, 0, 0.6, 0.01],
        /* How long the blur takes to come up, in ms. */
        backdrop: [340, 0, 1200, 10],
        close: [320, 0, 1200, 10],
      },
      shadow: {
        /* How far off the wall a tile stands at rest and under the
           pointer, in px, and how dark its shadow is. */
        rest: [4, 0, 32, 0.5],
        hover: [18, 0, 64, 1],
        lift: [3, 0, 12, 0.5],
        tile: [0.14, 0, 0.6, 0.01],
        /* The panel over the blurred page. */
        panel: [44, 0, 120, 1],
        panelDark: [0.3, 0, 0.8, 0.01],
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
    const dy = ((e.clientY - d.y) / box.width) * 100;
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
    /* Open means there is something to see: a day that has come with
       nothing behind it yet is still to come. */
    () =>
      now === null
        ? 0
        : doors.filter((d) => now >= opensAt(d.day) && demoFor(d.day)).length,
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
    window.history.pushState(null, "", day === null ? "/31" : `/31/${day}`);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const m = window.location.pathname.match(/^\/31\/(\d+)/);
      setOpen(m ? Number(m[1]) : null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /*
    Opening: the panel comes out of the tile.

    The tile's box is taken when it is pressed and the panel is laid
    out where it will end up; the first frame then puts it back over
    the tile — moved and shrunk to the tile's width — and lets it go.
    A transform and an opacity and nothing else, so it is the
    compositor's work and the demo inside is laid out once, at full
    size, rather than every frame on the way up.

    Reached any other way — a link straight to a day, the back button —
    there is no tile to come out of, and it lifts into place instead.
  */
  const originRef = useRef<DOMRect | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const lampRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const isOpen = open !== null;
  const motion = dials.open;

  const tileBox = (day: number) =>
    wallRef.current
      ?.querySelector<HTMLElement>(`[data-day="${day}"] [data-art]`)
      ?.getBoundingClientRect() ?? null;

  /* Where the panel would have to be, from where it is, to sit over a
     box on the wall. Matched on width and centred, so a landscape
     panel over a portrait tile is a strip across its middle that
     grows — and fades in on the way, so the mismatch is never seen. */
  const over = (to: DOMRect, from: DOMRect) => {
    const s = to.width / from.width;
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${s})`;
  };

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const origin = originRef.current;
    originRef.current = null;
    closingRef.current = false;
    if (!isOpen || !body) return;
    const quick = reducedMotion();
    const ms = quick ? 1 : motion.duration;
    const ease = `cubic-bezier(0.2, ${(1 + motion.overshoot).toFixed(2)}, 0.3, 1)`;
    const at = body.getBoundingClientRect();
    const start =
      origin && motion.fromTile
        ? over(origin, at)
        : "translateY(0.875rem) scale(0.97)";
    const a = body.animate(
      [{ transform: start }, { transform: "none" }],
      { duration: ms, easing: ease },
    );
    const b = body.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: Math.max(1, ms * 0.4),
      easing: "ease-out",
    });
    return () => {
      a.cancel();
      b.cancel();
    };
    /* Only on the way in: stepping to the next day swaps what is in
       the panel, not the panel. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  /* Closing runs the same flight backwards, into the tile it is for,
     and the page is put back only once it has landed. */
  const close = useCallback(() => {
    const body = bodyRef.current;
    const lamp = lampRef.current;
    if (open === null || !body || !lamp || closingRef.current) {
      if (!closingRef.current) show(null);
      return;
    }
    if (reducedMotion() || motion.close <= 0) {
      show(null);
      return;
    }
    closingRef.current = true;
    const to = motion.fromTile ? tileBox(open) : null;
    const at = body.getBoundingClientRect();
    const ms = motion.close;
    const ease = "cubic-bezier(0.32, 0.72, 0, 1)";
    body.animate(
      [
        { transform: "none" },
        { transform: to ? over(to, at) : "translateY(0.5rem) scale(0.97)" },
      ],
      { duration: ms, easing: ease, fill: "forwards" },
    );
    body.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: ms * 0.6,
      delay: ms * 0.4,
      easing: "ease-in",
      fill: "forwards",
    });
    const fade = lamp.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: ms,
      easing: "ease-out",
      fill: "forwards",
    });
    fade.onfinish = () => show(null);
  }, [open, show, motion.close, motion.fromTile]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" && open < lastDay) show(open + 1);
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
  }, [open, show, close]);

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
    /* Still the date once it is open. The caption under a tile says
       which day it is, and that does not stop being true the moment
       the day arrives — an open tile wearing its title instead was the
       one caption on the wall that did not match the others. */
    /* Its day has come but nothing is behind it yet: it stays shut and
       says so, rather than wearing a date that has already passed. */
    if (left <= 0 && !demoFor(day)) return { open: false, label: "Coming soon" };
    if (left <= 0) return { open: true, label: date };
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
              {dayCount - openCount} to come
            </p>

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
            data-move={dials.arrange.move ? "" : undefined}
            style={{
              ["--wall-cols" as string]: String(Math.round(dials.grid.columns)),
              ["--r" as string]: String(dials.size.shape),
              ["--wall-across" as string]: `${dials.spacing.across}rem`,
              ["--wall-down" as string]: `${dials.spacing.down}rem`,
              ["--capgap" as string]: `${dials.spacing.caption}rem`,
              ["--top" as string]: `${dials.spacing.top}rem`,
              ["--corner" as string]: `${dials.size.corner}px`,
              ["--say-size" as string]: `${dials.type.caption}rem`,
              ["--num-size" as string]: `${dials.type.number}cqw`,
              ["--tile-shadow" as string]: depth(
                dials.shadow.rest,
                dials.shadow.tile,
              ),
              ["--tile-shadow-hover" as string]: depth(
                dials.shadow.hover,
                dials.shadow.tile * 1.4,
              ),
              ["--tile-focus" as string]: depth(
                dials.shadow.hover,
                dials.shadow.tile * 1.4,
                "0 0 0 2px var(--blue)",
              ),
              ["--tile-lift" as string]: `${-dials.shadow.lift}px`,
            }}
          >
            {doors.map((door) => {
              /* Where a tile has been dragged to, if anywhere. The grid
                 puts it in its column; this is how far off that it was
                 carried, as a share of the wall's width. */
              const put = placed[door.day];
              const st = standing(door.day);
              const Demo = previewFor(door.day);
              return (
                <div
                  className={styles.cell}
                  key={door.day}
                  data-day={door.day}
                  /* The tile that is up in the panel is not also on
                     the wall: it has been picked up. */
                  data-up={open === door.day ? "" : undefined}
                  data-held={
                    dragRef.current?.day === door.day ? "" : undefined
                  }
                  style={
                    put
                      ? ({
                          ["--dx" as string]: put[0].toFixed(3),
                          ["--dy" as string]: put[1].toFixed(3),
                        } as object)
                      : undefined
                  }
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
                    aria-label={`${door.day} of ${dayCount} — ${door.title}`}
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
                      originRef.current = tileBox(door.day);
                      show(door.day);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        originRef.current = tileBox(door.day);
                        show(door.day);
                      }
                    }}
                  >
                    <span className={styles.tileArt} data-art>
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

                    {/* The date, and nothing else. The number was a
                        line of its own under every tile and the same
                        number again in the tile above it — two places
                        for one fact, on a caption that is only ever as
                        wide as a hundred-pixel tile. */}
                    <span className={styles.tileFoot}>
                      <span
                        className={styles.tileSay}
                        data-tick={st.ticking ? "" : undefined}
                      >
                        {st.label}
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
          ref={lampRef}
          className={styles.lamp}
          style={{
            ["--lamp-fade" as string]: `${motion.backdrop}ms`,
            ["--card-shadow" as string]: depth(
              dials.shadow.panel,
              dials.shadow.panelDark,
            ),
          }}
          role="dialog"
          aria-modal="true"
          /* A shut door does not say what is behind it, by name or by
             any other means. The day and when it opens is all there is
             to announce, which is all there is to see. */
          aria-label={
            litOpen
              ? `${lit.day} of ${dayCount} — ${lit.title}`
              : `${lit.day} of ${dayCount} — opens ${openDate(lit.day)}`
          }
        >
          <button
            type="button"
            className={styles.lampBack}
            aria-label="Close"
            onClick={close}
          />

          <div ref={bodyRef} className={styles.lampBody}>
            {/* Inside the card, not loose in the corner of the window:
                it closes this, so it belongs to this. Outside the
                scroller, so it stays put while the card scrolls. */}
            <button
              type="button"
              className={styles.lampX}
              onClick={close}
            >
              <span aria-hidden="true">×</span>
              <span className="visually-hidden">Close</span>
            </button>

            <div className={styles.lampScroll}>
            {/*
              Shut is shut: no number, no title and no premise. What is
              behind the glass stays behind it until the day.

              One line, though, in the middle of it. A pane with nothing
              at all on it is a pane that might be broken — and the one
              thing a shut door is for is saying when it opens, which it
              can do without giving away what is behind it.
            */}
            <div className={styles.lampArt} data-shut={litOpen && Lit ? undefined : ""}>
              {litOpen && Lit ? (
                <Lit />
              ) : (
                <p className={`${styles.lampWhen} bit`}>
                  {litOpen
                    ? "Coming soon"
                    : now !== null && opensAt(lit.day) - now < DAY
                      ? `Coming in ${clockTo(opensAt(lit.day) - now)}`
                      : shortDate(lit.day)}
                </p>
              )}
            </div>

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
              disabled={lit.day >= lastDay}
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
