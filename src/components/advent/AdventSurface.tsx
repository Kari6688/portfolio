"use client";

import { useDialKit } from "dialkit";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { GeistSans } from "geist/font/sans";
import { Search } from "lucide-react";
import BackLink from "@/components/shell/BackLink";
import { Button } from "@/components/playground/ui/button";
import { Input } from "@/components/playground/ui/input";
import {
  ADVENT_MONTH,
  ADVENT_YEAR,
  dayCount,
  doors,
  doorFor,
  kinds,
  lastDay,
  openDate,
  opensAt,
  placeOf,
  type Kind,
} from "@/data/advent";
import { demoFor, previewFor } from "./demos";
import { over, timing, type Match, type Transition } from "./cardMotion";
import styles from "./advent.module.css";
import "@/components/gifts/gifts-ui.css";

const DAY = 86_400_000;

/* The tiles' corner, rounded-md in the gift guide's kit, which the card
   keeps on its way out of a tile and back into it. */
const CORNER = 8;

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
    The panel's own numbers, live. The wall itself is set the way day
    14's gift guide is and has no dials of its own any more; these are
    the shadow under the panel a day opens in. The defaults are the
    design: the panel only shows in development or behind ?dials.
  */
  const dials = useDialKit(
    "Playground wall",
    {
      shadow: {
        panel: [34, 0, 120, 1],
        panelDark: [0.45, 0, 0.8, 0.01],
      },
    },
    {
      id: "advent-wall",
      persist: true,
      /* Opened straight onto a day, the wall's dials fold away so the
         day's own (the lamps' lighting, say) are the ones in reach. */
      defaultCollapsed: from !== undefined,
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

  /* The search and the kind tabs over the wall, as on day 14. */
  const [kind, setKind] = useState<"All" | Kind>("All");
  const [query, setQuery] = useState("");
  const wallRef = useRef<HTMLUListElement>(null);

  const openCount = useMemo(
    /* Open means there is something to see: a day that has come with
       nothing behind it yet is still to come. */
    () =>
      now === null
        ? 0
        : doors.filter((d) => !d.bonus && now >= opensAt(d.day) && demoFor(d.day)).length,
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

  /* Arriving on a link to a day that is a site of its own goes to it.
     Here and not a redirect on the server, so the link keeps the day's
     own card when it is pasted. */
  useEffect(() => {
    const door = from === undefined ? undefined : doorFor(from);
    if (door?.href && demoFor(door.day) && Date.now() >= opensAt(door.day)) {
      window.location.replace(door.href);
    }
  }, [from]);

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
        ? over(origin, at, o.match as Match, o.corner ? CORNER : null)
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
        ? over(to, at, cl.match as Match, cl.corner ? CORNER : null)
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
    [open, show, card],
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
    /* one past the end of the month has no date of its own */
    if (left <= 0) return { open: true, label: doorFor(day)?.bonus ? "Bonus" : date };
    if (left < DAY) return { open: false, label: clockTo(left), ticking: true };
    return { open: false, label: date };
  };

  /* What the search and the tabs leave on the wall. Only open days are
     searched or sorted: a shut tile does not say what it is, so neither
     a word nor a kind can find it. "All" keeps the whole month. */
  const q = query.trim().toLowerCase();
  const filtering = q !== "" || kind !== "All";
  const shown = doors.filter((d) => {
    if (!filtering) return true;
    if (!standing(d.day).open) return false;
    if (kind !== "All" && d.kind !== kind) return false;
    if (q && !`${d.title} ${d.kind} ${d.premise}`.toLowerCase().includes(q))
      return false;
    return true;
  });

  const search = (cls: string) => (
    <label className={cls}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search, e.g. stamp"
        aria-label="Search"
        className="h-9 rounded-full border-transparent bg-muted pl-9 text-[13px] shadow-none focus-visible:border-transparent focus-visible:ring-0"
      />
    </label>
  );

  return (
    <div className={styles.page} data-lit={open !== null ? "" : undefined}>
      {/*
        Set the way day 14's gift guide is, in the same kit (shadcn/ui on
        Geist, scoped to `.gx`; see gifts-ui.css): a quiet top bar with
        a search, one line of hero, category tabs, and then nothing but
        tiles, each with its name and its date under it. Opening one
        still puts the day up in the panel below, outside `.gx`, so the
        demos at full size are untouched by the kit.
      */}
      <main className={`gx ${GeistSans.variable} @container min-h-svh w-full`}>
        {/* top bar */}
        <nav className="relative flex h-16 items-center gap-6 px-5 @3xl:px-8">
          <BackLink className="shrink-0 leading-none" />
          {search(
            "absolute top-1/2 left-1/2 hidden w-[min(24rem,40%)] -translate-x-1/2 -translate-y-1/2 @2xl:block",
          )}
        </nav>

        {/* hero: what the month is for, and where it is posted */}
        <header className="px-5 pt-10 pb-10 text-center @3xl:pt-16 @3xl:pb-14">
          <h1 className="mx-auto max-w-xl text-2xl leading-tight font-medium tracking-tight @3xl:text-3xl">
            Exploring interactions and bringing tactile elements to the web
            {/* The full stop is the way into the prototype playground:
                a real link, but nothing on the page says so. */}
            <a href="/playground" className={styles.secret} aria-label="Playground">
              .
            </a>
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Follow me on{" "}
            <a
              className="text-foreground underline-offset-4 hover:underline"
              href="https://x.com/karima_svg"
              target="_blank"
              rel="noreferrer"
            >
              X <span aria-hidden="true">↗</span>
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>{" "}
            for daily updates
          </p>
          {search("relative mx-auto mt-6 block max-w-xs @2xl:hidden")}
        </header>

        {/* filters */}
        <div className="sticky top-0 z-10 bg-background/90 backdrop-blur">
          <div className="flex flex-col gap-3 px-5 py-3 @3xl:flex-row @3xl:items-center @3xl:gap-6 @3xl:px-8">
            <div
              role="tablist"
              aria-label="Kind"
              className="-mx-5 flex min-w-0 gap-5 overflow-x-auto px-5 [scrollbar-width:none] @3xl:mx-0 @3xl:flex-1 @3xl:px-0"
            >
              {(["All", ...kinds] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={kind === k}
                  onClick={() => setKind(k)}
                  className={`shrink-0 cursor-pointer py-1 text-sm transition-colors ${kind === k ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {k}
                </button>
              ))}
            </div>
            {/* where the gift guide has its list switch: on a phone a
                full-width pill over the tabs, wider at the row's end */}
            <p
              className="shrink-0 rounded-full bg-muted px-3.5 py-1.5 text-center text-[13px] leading-none text-muted-foreground tabular-nums @3xl:order-last"
              aria-live="polite"
            >
              <span className="text-foreground">{openCount} open</span>
              <span aria-hidden="true"> · </span>
              {dayCount - openCount} to come
            </p>
          </div>
        </div>

        {/* the days */}
        {shown.length ? (
          <ul
            key={`${kind}`}
            ref={wallRef}
            className="grid animate-in grid-cols-2 gap-x-3 gap-y-6 px-5 pt-3 pb-16 duration-300 fade-in @2xl:grid-cols-3 @3xl:gap-x-4 @3xl:gap-y-10 @3xl:px-8 @5xl:grid-cols-4"
          >
            {shown.map((door) => {
              const st = standing(door.day);
              const Demo = previewFor(door.day);
              const pick = () => {
                originRef.current = tileBox(door.day);
                show(door.day);
              };
              /* A day that is a site of its own opens there, in a new
                 tab: its tile is a link, and the picture on it a preview. */
              const away = st.open ? door.href : undefined;
              const Tile = away ? "a" : "div";
              const press = away
                ? { href: away, target: "_blank", rel: "noreferrer" }
                : {
                    role: "button",
                    tabIndex: 0,
                    onClick: pick,
                    onKeyDown: (e: ReactKeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        pick();
                      }
                    },
                  };
              return (
                <li
                  key={door.day}
                  className={styles.cell}
                  data-day={door.day}
                  /* The tile that is up in the panel is not also on
                     the wall: it has been picked up. */
                  data-up={
                    open === door.day && card.wall.hideTile && !landing
                      ? ""
                      : undefined
                  }
                >
                  {/*
                    A div and not a button, because an open tile has a
                    working demo in it and a button inside a button is
                    not HTML. `inert` keeps the demo from taking a click
                    or a tab, so the tile is the one thing to press.
                  */}
                  <Tile
                    {...press}
                    aria-label={
                      st.open
                        ? `${placeOf(door)} — ${door.title}${away ? " (opens in a new tab)" : ""}`
                        : `${placeOf(door)} — ${st.label}`
                    }
                    className={`${styles.tile} group block w-full cursor-pointer text-left`}
                    data-shut={st.open ? undefined : ""}
                  >
                    <span className={styles.tileArt} data-art>
                      {/* Shut: frosted, with only its number on it.
                          Open: the thing itself, small. */}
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

                    {/* Name and date, the way a gift has name and price.
                        A shut day has no name to give yet. */}
                    <span className="mt-2 flex items-baseline justify-between gap-3 text-[13px]">
                      <span
                        className={`truncate ${st.open ? "" : "text-muted-foreground"}`}
                      >
                        {st.open ? door.title : `Day ${door.day}`}
                      </span>
                      {away ? <span className="-ml-2 mr-auto shrink-0">↗</span> : null}
                      <span
                        className={`shrink-0 tabular-nums ${st.ticking ? "text-foreground" : "text-muted-foreground"}`}
                      >
                        {st.label}
                      </span>
                    </span>
                  </Tile>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 px-5 py-24 text-center text-sm text-muted-foreground">
            Nothing open here with those filters.
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer rounded-full"
              onClick={() => {
                setKind("All");
                setQuery("");
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </main>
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
              ? `${placeOf(lit)} — ${lit.title}`
              : `${placeOf(lit)} — opens ${openDate(lit.day)}`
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
