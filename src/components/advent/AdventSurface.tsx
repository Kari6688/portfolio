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
import { over, timing, type Match, type Transition } from "./cardMotion";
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
        columns: [4, 2, 8, 1],
      },
      /* The sentence over the wall and the follow line under it. */
      title: {
        /* Largest it gets, in rem, and how fast it gets there, in vw.
           A phone floors at 2rem whatever these say. */
        size: [3.5, 1.5, 6, 0.0625],
        scale: [3.6, 1, 8, 0.1],
        leading: [0.98, 0.8, 1.4, 0.01],
        /* Letter spacing, in em. */
        tracking: [-0.015, -0.08, 0.05, 0.001],
        /* Line length, in characters. */
        measure: [20, 10, 40, 0.5],
        /* Air above the title, between it and the follow line, and
           between the follow line and the row over the wall, in rem. */
        above: [2.25, 0, 6, 0.125],
        gap: [1.25, 0, 4, 0.0625],
        below: [2.25, 0, 6, 0.125],
        /* The follow line's size, in rem. */
        follow: [1.0625, 0.75, 1.75, 0.0625],
      },
      size: {
        /* Width over height. Portrait below 1, landscape above. */
        shape: [0.9, 0.5, 1.6, 0.02],
        corner: [5, 0, 24, 1],
      },
      spacing: {
        /* Between tiles, across and down, in rem. */
        across: [1.75, 0, 6, 0.125],
        down: [2.625, 0, 8, 0.125],
        /* Between a tile and its caption, in rem. */
        caption: [0.5, 0, 2, 0.0625],
        /* The air between the control row and the wall, in rem. */
        top: [3.125, 0, 5, 0.125],
      },
      type: {
        caption: [0.875, 0.5, 1.5, 0.0625],
        /* The big number on a shut tile, as a share of the tile. */
        number: [15, 8, 60, 1],
      },
      shadow: {
        /* How far off the wall a tile stands at rest and under the
           pointer, in px, and how dark its shadow is. */
        rest: [6, 0, 32, 0.5],
        hover: [14, 0, 64, 1],
        lift: [3.5, 0, 12, 0.5],
        tile: [0.13, 0, 0.6, 0.01],
        /* The panel over the blurred page. */
        panel: [34, 0, 120, 1],
        panelDark: [0.45, 0, 0.8, 0.01],
      },
      arrange: {
        _collapsed: true,
        /* Pick a tile up and put it where you want it. */
        move: true,
        reset: { type: "action" },
        copy: { type: "action" },
      },
    },
    {
      id: "advent-wall",
      persist: true,
      /* Opened straight onto a day, the wall's dials fold away so the
         day's own (the lamps' lighting, say) are the ones in reach. */
      defaultCollapsed: from !== undefined,
      onAction: (path: string) => {
        if (path.endsWith("reset")) setPlaced({});
        if (path.endsWith("copy")) copyPlaced();
      },
    },
  );


  /*
    The card's way in and out, on a panel of its own.

    Everything that moves when a tile is opened or closed: the card's
    flight, what it does with its shape on the way, the content inside
    it, the blur behind it and the tile it came from. "Replay" opens the
    last tile again from where it is on the wall, and "speed" slows the
    whole thing down so it can be watched.
  */
  const replayRef = useRef<() => void>(() => {});
  const card = useDialKit(
    "Card open & close",
    {
      replay: { type: "action", label: "Replay" },
      /* 1 is real time; lower to watch it in slow motion. */
      speed: [1, 0.1, 1, 0.05],
      open: {
        motion: { type: "spring", visualDuration: 0.5, bounce: 0.1 },
        /* Grow out of the tile that was pressed, or lift into place. */
        fromTile: true,
        /* How the card is fitted over the tile at the start: stretched
           to its exact box, or scaled evenly to its width, height, or
           to fit inside / cover it. */
        match: {
          type: "select",
          options: ["stretch", "width", "height", "contain", "cover"],
          default: "stretch",
        },
        /* Keep the tile's own rounded corners on the way. */
        corner: true,
        /* Opacity at the start, and how much of the flight it takes to
           reach full. */
        fadeFrom: [0.2, 0, 1, 0.05],
        fade: [0.35, 0, 1, 0.05],
        /* Only when it is not coming out of a tile. */
        liftScale: [0.69, 0.6, 1, 0.01],
        liftY: [-27, -80, 80, 1],
      },
      content: {
        /* The demo inside comes in after the card has started, so it
           is never seen stretched; and leaves first on the way out. */
        delay: [0, 0, 800, 10],
        fadeIn: [280, 0, 1000, 10],
        rise: [21, 0, 40, 1],
        fadeOut: [50, 0, 600, 10],
      },
      close: {
        motion: { type: "spring", visualDuration: 0.25, bounce: 0.1 },
        /* Shrink back into the tile, or drop away in place. */
        toTile: true,
        match: {
          type: "select",
          options: ["stretch", "width", "height", "contain", "cover"],
          default: "stretch",
        },
        corner: true,
        /* When the card starts to fade, as a share of the flight, and
           what it fades to. */
        fadeAt: [0.4, 0, 1, 0.05],
        fadeTo: [0.4, 0, 1, 0.05],
        dropScale: [0.81, 0.6, 1, 0.01],
        dropY: [8, -80, 80, 1],
      },
      backdrop: {
        fadeIn: [60, 0, 1200, 10],
        fadeOut: [50, 0, 1200, 10],
        blur: [51, 0, 100, 1],
        /* How much ink is washed over the page behind, in %. */
        wash: [13, 0, 40, 1],
      },
      wall: {
        /* The tile is not on the wall while it is up in the card. */
        hideTile: true,
        /* The Before / After pill under the card. */
        navDelay: [250, 0, 800, 10],
        navFade: [410, 0, 800, 10],
      },
    },
    {
      id: "advent-card",
      persist: true,
      /* Opened straight onto a day, the wall's dials fold away so the
         day's own (the lamps' lighting, say) are the ones in reach. */
      defaultCollapsed: from !== undefined,
      onAction: (path: string) => {
        if (path.endsWith("replay")) replayRef.current();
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
  const lastRef = useRef<number | null>(from ?? null);
  const isOpen = open !== null;
  if (open !== null) lastRef.current = open;

  const tileBox = (day: number) =>
    wallRef.current
      ?.querySelector<HTMLElement>(`[data-day="${day}"] [data-art]`)
      ?.getBoundingClientRect() ?? null;

  /* The parts of the lamp that move separately from the card. */
  const lampParts = () => {
    const lamp = lampRef.current;
    return {
      back: lamp?.querySelector<HTMLElement>("[data-back]") ?? null,
      nav: lamp?.querySelector<HTMLElement>("[data-nav]") ?? null,
      inside: bodyRef.current?.querySelector<HTMLElement>("[data-inside]") ?? null,
    };
  };

  /*
    The backdrop comes and goes by its blur and its tint, not by its
    opacity. Fading an element that has a backdrop-filter drops the
    filter the moment the fade starts, so closing used to flash the
    page sharp under a white haze before it cleared — the "goes white".
    Taking the blur down to nothing and the tint to clear instead keeps
    the page soft the whole way and lets it come into focus.
  */
  const backdropFrames = (back: HTMLElement) => {
    const cs = getComputedStyle(back);
    const filter = cs.backdropFilter || "none";
    return [
      {
        backdropFilter: "blur(0px) saturate(1)",
        WebkitBackdropFilter: "blur(0px) saturate(1)",
        backgroundColor: `color-mix(in srgb, ${cs.backgroundColor} 0%, transparent)`,
      },
      {
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        backgroundColor: cs.backgroundColor,
      },
    ];
  };

  /* The tile comes back under the card as the card lands, so the two
     cross over instead of a blank card turning into a tile. */
  const [landing, setLanding] = useState(false);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const origin = originRef.current;
    originRef.current = null;
    closingRef.current = false;
    if (!isOpen || !body) return;
    const o = card.open;
    const quick = reducedMotion();
    const speed = quick ? 20 : card.speed;
    const t = timing(o.motion as Transition, speed);
    if (quick) t.duration = 1;
    const at = body.getBoundingClientRect();
    const fit =
      origin && o.fromTile
        ? over(origin, at, o.match as Match, o.corner ? dials.size.corner : null)
        : null;
    const start = fit
      ? fit.transform
      : `translateY(${o.liftY}px) scale(${o.liftScale})`;
    const runs: Animation[] = [];
    runs.push(
      body.animate(
        [
          { transform: start, ...(fit?.radius ? { borderRadius: fit.radius } : {}) },
          { transform: "none", ...(fit?.radius ? { borderRadius: "0.625rem" } : {}) },
        ],
        { duration: t.duration, easing: t.easing },
      ),
    );
    runs.push(
      body.animate([{ opacity: o.fadeFrom }, { opacity: 1 }], {
        duration: Math.max(1, t.duration * o.fade),
        easing: "ease-out",
      }),
    );
    const { back, nav, inside } = lampParts();
    const s = (ms: number) => (quick ? 1 : ms / speed);
    const c = card.content;
    if (inside && (c.fadeIn > 0 || c.delay > 0)) {
      runs.push(
        inside.animate(
          [
            { opacity: 0, transform: `translateY(${c.rise}px)` },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: Math.max(1, s(c.fadeIn)),
            delay: s(c.delay),
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            fill: "backwards",
          },
        ),
      );
    }
    if (back) {
      runs.push(
        back.animate(backdropFrames(back), {
          duration: Math.max(1, s(card.backdrop.fadeIn)),
          easing: "ease-out",
        }),
      );
    }
    if (nav) {
      runs.push(
        nav.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: Math.max(1, s(card.wall.navFade)),
          delay: s(card.wall.navDelay),
          easing: "ease-out",
          fill: "backwards",
        }),
      );
    }
    return () => runs.forEach((r) => r.cancel());
    /* Only on the way in: stepping to the next day swaps what is in
       the panel, not the panel. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  /* Closing runs its own flight, into the tile it is for, and the page
     is put back only once everything has landed. */
  const close = useCallback(
    (then?: () => void) => {
      const body = bodyRef.current;
      if (closingRef.current) return;
      const done = () => {
        setLanding(false);
        show(null);
        then?.();
      };
      if (open === null || !body || reducedMotion()) {
        done();
        return;
      }
      closingRef.current = true;
      setLanding(true);
      const cl = card.close;
      const speed = card.speed;
      const t = timing(cl.motion as Transition, speed);
      const to = cl.toTile ? tileBox(open) : null;
      const at = body.getBoundingClientRect();
      const fit = to
        ? over(to, at, cl.match as Match, cl.corner ? dials.size.corner : null)
        : null;
      const end = fit
        ? fit.transform
        : `translateY(${cl.dropY}px) scale(${cl.dropScale})`;
      const runs: Animation[] = [];
      runs.push(
        body.animate(
          [
            { transform: "none", ...(fit?.radius ? { borderRadius: "0.625rem" } : {}) },
            { transform: end, ...(fit?.radius ? { borderRadius: fit.radius } : {}) },
          ],
          { duration: t.duration, easing: t.easing, fill: "forwards" },
        ),
      );
      runs.push(
        body.animate([{ opacity: 1 }, { opacity: cl.fadeTo }], {
          duration: Math.max(1, t.duration * (1 - cl.fadeAt)),
          delay: t.duration * cl.fadeAt,
          easing: "ease-in",
          fill: "forwards",
        }),
      );
      const { back, nav, inside } = lampParts();
      const s = (ms: number) => Math.max(1, ms / speed);
      if (inside) {
        runs.push(
          inside.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: s(card.content.fadeOut),
            easing: "ease-in",
            fill: "forwards",
          }),
        );
      }
      if (back) {
        runs.push(
          back.animate(backdropFrames(back).reverse(), {
            duration: s(card.backdrop.fadeOut),
            easing: "ease-out",
            fill: "forwards",
          }),
        );
      }
      if (nav) {
        runs.push(
          nav.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: s(Math.min(200, card.backdrop.fadeOut)),
            easing: "ease-out",
            fill: "forwards",
          }),
        );
      }
      void Promise.all(runs.map((r) => r.finished)).then(done, done);
    },
    [open, show, card, dials.size.corner],
  );

  /* Replay: shut whatever is up, then open the last tile again out of
     the wall, so a change on the panel can be watched straight away. */
  replayRef.current = () => {
    const day = open ?? lastRef.current ?? doors[0].day;
    const again = () =>
      requestAnimationFrame(() => {
        originRef.current = tileBox(day);
        show(day);
      });
    if (open !== null) close(again);
    else again();
  };

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      /* A demo that used the key itself (the stamp desk moving a stamp
         with the arrows) has the last word. */
      if (e.defaultPrevented) return;
      /* Arrows typed into a field move its caret, not the wall (the
         search bar on day 6 is a text box). */
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (e.key === "Escape") close();
      if (typing) return;
      if (e.key === "ArrowRight" && open < lastDay) show(open + 1);
      if (e.key === "ArrowLeft" && open > 1) show(open - 1);
    };
    window.addEventListener("keydown", onKey);
    /*
      The page behind does not scroll under the panel.

      Locked on the root, with the scrollbar's gutter kept. Hiding the
      overflow on its own takes the scrollbar away, wherever scrollbars
      take up room (Windows, or a Mac with a mouse plugged in): the wall
      got 15px wider while the card was up, every tile reflowed under
      the blur, the card closed into where its tile was in that wider
      layout, and then the whole wall snapped back as the scrollbar
      returned. Keeping the gutter means the wall never changes size.
    */
    const root = document.documentElement;
    const had = { o: root.style.overflow, g: root.style.scrollbarGutter };
    root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = had.o;
      root.style.scrollbarGutter = had.g;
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

        <div
          className={styles.bodyMain}
          /* On the column, not the header: the row under it reads one. */
          style={{
            ["--title-size" as string]: `${dials.title.size}rem`,
            ["--title-scale" as string]: `${dials.title.scale}vw`,
            ["--title-leading" as string]: String(dials.title.leading),
            ["--title-tracking" as string]: `${dials.title.tracking}em`,
            ["--title-measure" as string]: `${dials.title.measure}ch`,
            ["--title-above" as string]: `${dials.title.above}rem`,
            ["--title-gap" as string]: `${dials.title.gap}rem`,
            ["--title-below" as string]: `${dials.title.below}rem`,
            ["--follow-size" as string]: `${dials.title.follow}rem`,
          }}
        >
          {/* What the month is for, and where it is posted day by day. */}
          <header className={styles.head}>
            <h1 className={`${styles.title} display`}>
              Exploring interactions and bringing tactile elements to the web
              {/* The full stop is the way into the prototype playground:
                  a real link, but nothing on the page says so. */}
              <a href="/playground" className={styles.secret} aria-label="Playground">
                .
              </a>
            </h1>
            <p className={styles.blurb}>
              Follow me on{" "}
              <a
                className={styles.follow}
                href="https://x.com/karima_svg"
                target="_blank"
                rel="noreferrer"
              >
                X <span aria-hidden="true">↗</span>
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>{" "}
              for daily updates
            </p>
          </header>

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
                  data-up={
                    open === door.day && card.wall.hideTile && !landing
                      ? ""
                      : undefined
                  }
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
                    aria-label={
                      st.open
                        ? `${door.day} of ${dayCount} — ${door.title}`
                        : `${door.day} of ${dayCount} — ${st.label}`
                    }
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
            ["--lamp-blur" as string]: `${card.backdrop.blur}px`,
            ["--lamp-wash" as string]: `${card.backdrop.wash}%`,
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
            litOpen && Lit
              ? `${lit.day} of ${dayCount} — ${lit.title}`
              : `${lit.day} of ${dayCount} — opens ${openDate(lit.day)}`
          }
        >
          <button
            type="button"
            className={styles.lampBack}
            data-back
            aria-label="Close"
            onClick={() => close()}
          />

          <div ref={bodyRef} className={styles.lampBody}>
            {/* Inside the card, not loose in the corner of the window:
                it closes this, so it belongs to this. Outside the
                scroller, so it stays put while the card scrolls. */}
            <button
              type="button"
              className={styles.lampX}
              onClick={() => close()}
            >
              <span aria-hidden="true">×</span>
              <span className="visually-hidden">Close</span>
            </button>

            <div className={styles.lampScroll} data-inside>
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

          <div className={styles.lampNav} data-nav>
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
