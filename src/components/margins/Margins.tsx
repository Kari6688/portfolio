"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as Press,
} from "react";
import Link from "next/link";
import { OVERLAY, anchorFromRange, anchorNear, findSpot, readText } from "./anchor";
import { handStyle, useDials } from "./dials";
import { apart, boxOf, origin, outline, rubOut, shift } from "./ink";
import Frame, { type Corner } from "./Frame";
import InkSurface from "./InkSurface";
import NoteCard from "./NoteCard";
import { herNotes } from "./notes";
import { HER_NOTES_OPEN, caseStudiesOpen, previewing } from "./open";
import { drawMark } from "./pencil";
import { load, save } from "./store";
import SendPanel from "./SendPanel";
import Tray from "./Tray";
import Written from "./Written";
import type { Anchor, Box, Mark, Note, Sent, Spot, Tool } from "./types";
import styles from "./margins.module.css";

/** Under this there is no margin, and a note opens on a slip instead. */
const NARROWEST = 150;
const WIDEST = 300;
const GAP = 26;
const EDGE = 14;

const MARKS: { mark: Mark; label: string; icon: string }[] = [
  { mark: "underline", label: "Underline", icon: "M3 16.5c3-1.2 6 .8 9-.2s4-.6 5-.3M6 4v5a4 4 0 0 0 8 0V4" },
  { mark: "circle", label: "Circle", icon: "M5 5.5C8 2.500 16 3 17.500 8.500S12 17.500 7 16 1.500 8 7.500 4.500" },
  { mark: "bracket", label: "Bracket", icon: "M9 3C6 3 6 3.500 6 6v8c0 2.500 0 3 3 3M12 7h4M12 10h5M12 13h3" },
];

const useClient = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Laid = { spots: Record<string, Spot>; tops: Record<string, number>; room: number; left: number; right: number };

/** Dragged by dx, dy, and k times the size it was about a still point. */
type Drag = { id: string; dx: number; dy: number; k: number; ax: number; ay: number; from: string };

/** Strokes this close in time and place are one piece of writing. */
const TOGETHER_MS = 1600;
const TOGETHER_PX = 48;

const newId = () => `y-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const tint = (note: Note) =>
  (note.color ? { "--yours": note.color } : undefined) as CSSProperties | undefined;

/**
 * Margins you can write in.
 *
 * Dropped as the last child of any positioned element, it annotates that
 * element: selecting words in it, or tapping a sentence or a picture with
 * the type tool, leaves a mark there and a note in the margin beside it,
 * and the pencils draw straight on the page.
 * It touches none of the markup it sits in. Marks are drawn over the page
 * and found again by the words they were made on.
 */
export default function Margins({
  id,
  gated = false,
  raised = false,
}: {
  /** Whose margins: the key the notes are kept under. */
  id: string;
  /** On a page that only has margins once they are open. */
  gated?: boolean;
  /** Clear of the Before and After buttons on the advent wall. */
  raised?: boolean;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const marks = useRef(new Map<string, SVGGElement>());
  /* A note growing moves the ones under it. */
  const growth = useRef<ResizeObserver | null>(null);

  const [on, setOn] = useState(false);
  const [hers, setHers] = useState<Note[]>([]);
  const [mine, setMine] = useState<Note[]>([]);
  const [laid, setLaid] = useState<Laid>({ spots: {}, tops: {}, room: 0, left: 0, right: 0 });
  const [active, setActive] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [kept, setKept] = useState<Tool>("pencil");
  const [picked, setPicked] = useState<string | null>(null);
  const [size, setSize] = useState(1);
  const [past, setPast] = useState<Note[][]>([]);
  const [ahead, setAhead] = useState<Note[][]>([]);
  const [sending, setSending] = useState(false);
  /* Karima looking at what someone sent, in place: who from, and no pencil. */
  const [reading, setReading] = useState<string | null>(null);
  const [touch, setTouch] = useState(false);
  const latest = useRef<{ id: string; at: number } | null>(null);
  const grainId = useId();
  /* What has the box round it, and where a drag has got it to. */
  const [held, setHeld] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragged = useRef(false);
  const [pending, setPending] = useState<Anchor | null>(null);
  const [erased, setErased] = useState<Note | null>(null);

  const dials = useDials();
  const allowed = MARKS.filter(({ mark }) => dials.marks[mark]);

  const { draw, type, line, grain, rough } = dials.pencil;
  const tools: Tool[] = [
    "move",
    ...(draw || !type ? (["pencil"] as const) : []),
    ...(type ? (["type"] as const) : []),
    "eraser",
  ];
  const colors = [
    { name: "Graphite", value: dials.hand.pencil },
    { name: "Blue", value: dials.colours.blue },
    { name: "Red", value: dials.colours.red },
    { name: "Green", value: dials.colours.green },
    { name: "Yellow", value: dials.colours.yellow },
  ];
  const color = colors.some((c) => c.value === picked) ? (picked as string) : colors[0].value;

  const root = () => overlay.current?.parentElement ?? null;
  const wide = laid.room >= NARROWEST;

  /* What is open is only known in the browser: the preview flag is in the
     URL and the reader's notes are in their storage. */
  useEffect(() => {
    const look = previewing();
    const sent = new URLSearchParams(window.location.search).get("sent");
    if (sent && gated) {
      setReading("Opening their notes");
      setOn(true);
      let here = true;
      fetch(`/api/margins?id=${encodeURIComponent(sent)}`)
        .then(async (res) => {
          const got = (await res.json()) as Sent & { error?: string };
          if (!here) return;
          if (res.ok) setHers(got.notes);
          setReading(res.ok ? `From ${got.from || "someone"}` : (got.error ?? "That didn’t work."));
        })
        .catch(() => here && setReading("Couldn’t reach the inbox."));
      return () => {
        here = false;
      };
    }
    if (gated && !caseStudiesOpen() && !look) return;
    setOn(true);
    setHers(HER_NOTES_OPEN || look ? (herNotes[id] ?? []) : []);
    setMine(load(id));
    setPast([]);
    setAhead([]);
    setTouch(matchMedia("(pointer: coarse)").matches);
  }, [id, gated]);

  const notes = useMemo(() => [...hers, ...mine], [hers, mine]);

  /* Several rubs, or a line and the next, can land before a render. */
  const mineRef = useRef(mine);
  useClient(() => {
    mineRef.current = mine;
  }, [mine]);

  const keep = (next: Note[]) => {
    mineRef.current = next;
    setMine(next);
    save(id, next);
  };

  /* The note whose letters are already part of a step. */
  const typing = useRef<string | null>(null);

  /** Remembered, it is a step that undo goes back over. */
  const change = (next: Note[], remember: boolean) => {
    const was = mineRef.current;
    if (remember) setPast((p) => [...p.slice(-39), was]);
    if (remember) typing.current = null;
    setAhead([]);
    keep(next);
  };

  /* All that is typed in one go is one step, and the first letters of a new
     note are part of making it. */
  useEffect(() => {
    if (active !== typing.current) typing.current = null;
  }, [active]);
  const retype = (next: Note) => {
    change(
      mineRef.current.map((n) => (n.id === next.id ? next : n)),
      typing.current !== next.id,
    );
    typing.current = next.id;
  };

  const stroke = (pts: number[]) => {
    const el = root();
    if (!el) return;
    const index = readText(el);
    const box = boxOf(pts);
    const made = { color, width: Math.round(line * size * 10) / 10 };
    const all = mineRef.current;
    const now = Date.now();
    const recent = latest.current;
    const before =
      recent && now - recent.at < TOGETHER_MS
        ? all.find((n) => n.id === recent.id && n.ink)
        : undefined;
    const spot = before && findSpot(el, index, before.anchor);
    if (before?.ink && spot) {
      const o = origin(spot);
      const here = shift(pts, -o.x, -o.y);
      if (before.ink.some((s) => apart(boxOf(s.pts), boxOf(here)) < TOGETHER_PX)) {
        latest.current = { id: before.id, at: now };
        const ink = [...before.ink, { ...made, pts: here }];
        change(
          all.map((n) => (n.id === before.id ? { ...n, ink } : n)),
          true,
        );
        return;
      }
    }
    const anchor = anchorNear(el, box);
    const place = anchor && findSpot(el, index, anchor);
    if (!anchor || !place) return;
    const o = origin(place);
    const note: Note = {
      id: newId(),
      by: "you",
      anchor,
      mark: "ink",
      text: "",
      ink: [{ ...made, pts: shift(pts, -o.x, -o.y) }],
    };
    latest.current = { id: note.id, at: now };
    /* Placed now, so the line is not gone for a frame. */
    setLaid((was) => ({ ...was, spots: { ...was.spots, [note.id]: place } }));
    change([...all, note], true);
  };

  const rubbed = useRef(false);
  const rub = (x: number, y: number, first: boolean) => {
    if (first) rubbed.current = false;
    const all = mineRef.current;
    const el = root();
    const o = el?.getBoundingClientRect();
    const words = [...(overlay.current?.querySelectorAll<HTMLElement>("[data-note]") ?? [])].find(
      (w) => {
        const q = w.getBoundingClientRect();
        const [l, t] = [q.left - (o?.left ?? 0), q.top - (o?.top ?? 0)];
        return x > l - 4 && x < l + q.width + 4 && y > t && y < t + q.height;
      },
    )?.dataset.note;
    const lines = rubOut(all, laid.spots, x, y);
    const next = words ? lines.filter((n) => n.id !== words) : lines;
    if (next === all) return;
    change(next, !rubbed.current);
    rubbed.current = true;
  };

  /* Words, wherever on the page it was tapped. */
  const place = (x: number, y: number) => {
    const el = root();
    if (!el) return;
    if (active) {
      putDown();
      return;
    }
    const index = readText(el);
    const left = Math.min(x, el.clientWidth + laid.right - 170);
    const top = y - (dials.hand.size * size * dials.hand.lineHeight) / 2;
    const anchor = anchorNear(el, { x: left, y, w: 1, h: 1 });
    const spot = anchor && findSpot(el, index, anchor);
    if (!anchor || !spot) return;
    const o = origin(spot);
    const note: Note = {
      id: newId(),
      by: "you",
      anchor,
      mark: "ink",
      text: "",
      place: { x: Math.round(left - o.x), y: Math.round(top - o.y) },
      color,
      size,
    };
    setLaid((was) => ({ ...was, spots: { ...was.spots, [note.id]: spot } }));
    change([...mineRef.current, note], true);
    typing.current = note.id;
    setActive(note.id);
  };

  /* A place that was tapped and left empty was only a tap. */
  const putDown = () => {
    setActive(null);
    const all = mineRef.current;
    const next = all.filter((n) => !n.place || n.text.trim());
    if (next.length === all.length) return;
    change(next, false);
    /* Unless it had words once, and emptying it is a step of its own. */
    setPast((p) => {
      const was = p.at(-1);
      return was?.every((n) => next.some((m) => m.id === n.id)) ? p.slice(0, -1) : p;
    });
  };

  /* Colour and thickness go to what is in hand as well as what is next. */
  const dress = (with_: { color?: string; size?: number }) => {
    const all = mineRef.current;
    const id = active ?? held;
    const note = all.find((n) => n.id === id && n.mark === "ink");
    if (!note) return;
    const width = with_.size && Math.round(line * with_.size * 10) / 10;
    const next = note.ink
      ? {
          ...note,
          ink: note.ink.map((s) => ({
            ...s,
            color: with_.color ?? s.color,
            width: width ?? s.width,
          })),
        }
      : { ...note, ...with_ };
    change(
      all.map((n) => (n.id === id ? next : n)),
      !active,
    );
  };

  const remove = (id: string) => {
    change(
      mineRef.current.filter((n) => n.id !== id),
      true,
    );
    setHeld(null);
    setActive(null);
  };

  const hold = (note: Note) => {
    setHeld(note.id);
    setPending(null);
    setPicked(note.color ?? note.ink?.[0].color ?? null);
  };

  /** Somewhere else on the page, and beside different words from now on. */
  const settle = (note: Note, { dx, dy, k, ax, ay }: Omit<Drag, "id" | "from">, box: Box) => {
    const el = root();
    const spot = laid.spots[note.id];
    if (!el || !spot) return;
    const o = origin(spot);
    const x = (v: number) => ax + (v - ax) * k + dx;
    const y = (v: number) => ay + (v - ay) * k + dy;
    let next: Note = note;
    if (note.mark !== "ink") {
      next = { ...note, moved: { x: Math.round(x(box.x) - o.x), y: Math.round(y(box.y) - o.y) } };
    } else {
      const lines = note.ink?.map((s) => ({
        ...s,
        width: Math.round(s.width * k * 10) / 10,
        pts: s.pts.map((v, i) => (i % 3 === 0 ? x(v + o.x) : i % 3 === 1 ? y(v + o.y) : v)),
      }));
      const now = lines ? boxOf(lines.flatMap((s) => s.pts)) : { x: x(box.x), y: y(box.y), w: 1, h: box.h * k };
      const anchor = anchorNear(el, now);
      const at = anchor && findSpot(el, readText(el), anchor);
      if (!anchor || !at) return;
      const to = origin(at);
      next = {
        ...note,
        anchor,
        ink: lines?.map((s) => ({ ...s, pts: shift(s.pts, -to.x, -to.y) })),
        place: note.place && { x: Math.round(now.x - to.x), y: Math.round(now.y - to.y) },
        size: note.place && Math.round((note.size ?? 1) * k * 100) / 100,
      };
      setLaid((was) => ({ ...was, spots: { ...was.spots, [note.id]: at } }));
    }
    change(
      mineRef.current.map((n) => (n.id === note.id ? next : n)),
      true,
    );
  };

  /** As far as something can go without leaving the page. */
  const reach = (box: Box, dx: number, dy: number) => {
    const el = root();
    const within = (v: number, lo: number, hi: number) => Math.max(Math.min(v, Math.max(hi, 0)), Math.min(lo, 0));
    return {
      dx: within(dx, -laid.left - box.x, (el?.clientWidth ?? 0) + laid.right - box.x - box.w),
      dy: within(dy, -24 - box.y, (el?.clientHeight ?? 0) + 24 - box.y - box.h),
    };
  };

  const press = (
    e: Press<Element>,
    note: Note,
    box: Box,
    corner: Corner | null,
    tapped?: () => void,
  ) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.stopPropagation();
    dragged.current = false;
    const [x0, y0, pid] = [e.clientX, e.clientY, e.pointerId];
    const slack = e.pointerType === "mouse" ? 3 : 6;
    /* The corner across from the one in hand stays where it is. */
    const west = corner === "nw" || corner === "sw";
    const north = corner === "nw" || corner === "ne";
    const ax = west ? box.x + box.w : box.x;
    const ay = north ? box.y + box.h : box.y;
    const from = `${west ? "100%" : "0"} ${north ? "100%" : "0"}`;
    const edge = west ? ax + laid.left : (root()?.clientWidth ?? 0) + laid.right - ax;
    const across = Math.hypot(box.w, box.h) || 1;
    let now: Drag | null = null;

    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== pid) return;
      const [dx, dy] = [m.clientX - x0, m.clientY - y0];
      if (!now && Math.hypot(dx, dy) < slack) return;
      dragged.current = true;
      if (corner) {
        /* Along the diagonal, so it keeps its shape. */
        const out = ((west ? -dx : dx) * box.w + (north ? -dy : dy) * box.h) / across;
        const size = note.size ?? 1;
        const least = note.place ? 0.4 / size : Math.min(1, 14 / across);
        const most = Math.min(note.place ? 6 / size : 8, Math.max(1, edge / (box.w || 1)));
        const k = Math.max(least, Math.min(most, 1 + out / across));
        now = { id: note.id, dx: 0, dy: 0, k, ax, ay, from };
      } else now = { id: note.id, ...reach(box, dx, dy), k: 1, ax, ay, from };
      setDrag(now);
    };
    const end = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== pid) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
      /* The click a drag ends in comes first, and is the one to ignore. */
      window.setTimeout(() => {
        dragged.current = false;
      }, 50);
      const latest = mineRef.current.find((n) => n.id === note.id);
      if (now && m.type === "pointerup" && latest) settle(latest, now, box);
      else if (!now) tapped?.();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  /** Where one of ours is on the page, from the element it is in. */
  const boxIn = (at: Element): Box | null => {
    const el = root()?.getBoundingClientRect();
    const own = at.closest("[data-note]")?.getBoundingClientRect();
    return el && own ? { x: own.x - el.x, y: own.y - el.y, w: own.width, h: own.height } : null;
  };

  const inkBox = (note: Note): Box | null => {
    const spot = laid.spots[note.id];
    if (!note.ink || !spot) return null;
    const o = origin(spot);
    const b = boxOf(note.ink.flatMap((s) => s.pts));
    return { ...b, x: b.x + o.x, y: b.y + o.y };
  };

  const lift = (id: string): CSSProperties | undefined =>
    drag?.id === id
      ? {
          transform: `translate(${drag.dx}px, ${drag.dy}px) scale(${drag.k})`,
          transformOrigin: drag.from,
        }
      : undefined;

  const go = (back: boolean) => {
    const to = (back ? past : ahead).at(-1);
    if (!to) return;
    const was = mineRef.current;
    setPast(back ? past.slice(0, -1) : [...past, was]);
    setAhead(back ? [...ahead, was] : ahead.slice(0, -1));
    keep(to);
    latest.current = null;
    setActive(null);
    setHeld(null);
    setErased(null);
  };
  const undo = () => go(true);

  /* Command or Control Z, and with Shift to do it again. In words being
     typed it is the browser's, until there are none left. */
  useEffect(() => {
    if (!on || (!past.length && !ahead.length)) return;
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "z" || !(e.metaKey || e.ctrlKey) || e.altKey) return;
      const field = (e.target as Element).closest?.("input, textarea");
      if (field && (!overlay.current?.contains(field) || (field as HTMLTextAreaElement).value)) return;
      e.preventDefault();
      go(!e.shiftKey);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [on, past, ahead]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------------------------------------ measuring */
  const notesRef = useRef<Note[]>(notes);
  const pendingRef = useRef(pending);

  const measure = useCallback(() => {
    const el = overlay.current?.parentElement;
    if (!el) return;
    const index = readText(el);
    const spots: Record<string, Spot> = {};
    for (const note of notesRef.current) {
      const s = findSpot(el, index, note.anchor);
      if (s) spots[note.id] = s;
    }
    if (pendingRef.current) {
      const s = findSpot(el, index, pendingRef.current);
      if (s) spots.pending = s;
    }

    /* The margin is what is left between the text and whatever scrolls. */
    let scroller: HTMLElement | null = el.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY))
      scroller = scroller.parentElement;
    const edge =
      scroller && scroller !== document.body
        ? scroller.getBoundingClientRect().left + scroller.clientWidth
        : document.documentElement.clientWidth;
    const own = el.getBoundingClientRect();
    const room = Math.floor(Math.min(WIDEST, edge - own.right - GAP - EDGE));
    /* As far as there is paper to draw on. The left is kept short: on a
       case study it is where the chapters are listed. */
    const left = Math.floor(Math.max(0, Math.min(40, own.left)));
    const right = Math.floor(Math.max(0, edge - own.right));

    /* Level with the words, or as close under them as the one above lets
       it be. */
    const tops: Record<string, number> = {};
    let floor = -Infinity;
    notesRef.current
      .filter((note) => spots[note.id] && !note.moved && cards.current.has(note.id))
      .sort((a, b) => spots[a.id].lines[0].y - spots[b.id].lines[0].y)
      .forEach((note) => {
        const top = Math.max(spots[note.id].lines[0].y - 2, floor);
        tops[note.id] = Math.round(top);
        floor = top + (cards.current.get(note.id)?.offsetHeight ?? 0) + 18;
      });

    const next = { spots, tops, room, left, right };
    setLaid((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
  }, []);

  useClient(() => {
    notesRef.current = notes;
    pendingRef.current = pending;
    if (on) measure();
  }, [on, notes, pending, active, wide, dials.hand, measure]);

  useEffect(() => {
    const el = root();
    if (!on || !el) return;
    let frame = 0;
    const soon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const size = new ResizeObserver(soon);
    size.observe(el);
    growth.current = size;
    cards.current.forEach((c) => size.observe(c));
    /* A tab switched, a block scrolled in: anything but ourselves. */
    const change = new MutationObserver((records) => {
      if (records.some((r) => !overlay.current?.contains(r.target))) soon();
    });
    change.observe(el, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    el.addEventListener("transitionend", soon);
    el.addEventListener("load", soon, true);
    window.addEventListener("resize", soon);
    void document.fonts?.ready.then(soon);
    /* The advent panel flies in scaled, which nothing above reports. */
    const late = [300, 1200].map((ms) => window.setTimeout(soon, ms));
    return () => {
      cancelAnimationFrame(frame);
      late.forEach(clearTimeout);
      size.disconnect();
      growth.current = null;
      change.disconnect();
      el.removeEventListener("transitionend", soon);
      el.removeEventListener("load", soon, true);
      window.removeEventListener("resize", soon);
    };
  }, [on, measure]);

  /* -------------------------------------------------------------- marking */
  const add = (anchor: Anchor, mark: Mark) => {
    const note: Note = {
      id: newId(),
      by: "you",
      anchor,
      mark,
      text: "",
      color: picked ?? undefined,
    };
    change([...mineRef.current, note], true);
    typing.current = note.id;
    setFresh(note.id);
    setActive(note.id);
    setPending(null);
    setErased(null);
    window.getSelection()?.removeAllRanges();
  };

  /* Words picked out the ordinary way, with or without the pencil. */
  useEffect(() => {
    const el = root();
    if (!on || reading || !el) return;
    let timer = 0;
    let down = false;
    let fromSelection = false;
    const read = () => {
      if (down) return;
      const sel = window.getSelection();
      const range = sel?.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : null;
      const inside =
        range && el.contains(range.startContainer) && !overlay.current?.contains(range.startContainer);
      const anchor = inside ? anchorFromRange(el, range) : null;
      if (anchor) {
        fromSelection = true;
        setPending(anchor);
      } else if (fromSelection) {
        fromSelection = false;
        setPending(null);
      }
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(read, 160);
    };
    const press = () => {
      down = true;
    };
    const release = () => {
      down = false;
      later();
    };
    document.addEventListener("selectionchange", later);
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("pointerup", release, true);
    document.addEventListener("pointercancel", release, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", later);
      document.removeEventListener("pointerdown", press, true);
      document.removeEventListener("pointerup", release, true);
      document.removeEventListener("pointercancel", release, true);
    };
  }, [on, reading]);

  /* A tap opens a mark that is there. */
  useEffect(() => {
    const el = root();
    if (!on || !el) return;
    const tap = (e: MouseEvent) => {
      const t = e.target as Element;
      if (overlay.current?.contains(t)) return;
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      if (t.closest("a, button, input, [role='tab'], [role='slider']")) return;
      const o = el.getBoundingClientRect();
      const x = e.clientX - o.left;
      const y = e.clientY - o.top;
      const hit = notes.find((n) => {
        if (n.mark === "ink") return false;
        const s = laid.spots[n.id];
        return (
          s?.shown &&
          s.lines.some((l) => x > l.x - 6 && x < l.x + l.w + 6 && y > l.y - 5 && y < l.y + l.h + 5)
        );
      });
      if (hit) {
        setPending(null);
        setActive(hit.id);
        return;
      }
      setActive(null);
    };
    el.addEventListener("click", tap);
    return () => el.removeEventListener("click", tap);
  }, [on, notes, laid.spots]);

  /* A press anywhere else lets go. */
  useEffect(() => {
    if (!held) return;
    const away = (e: globalThis.PointerEvent) => {
      if (!(e.target as Element).closest?.("[data-keep]")) setHeld(null);
    };
    const key = (e: KeyboardEvent) => {
      if (active || (e.target as Element).closest?.("input, textarea")) return;
      const note = mineRef.current.find((n) => n.id === held);
      if (!note) return;
      const by = e.shiftKey ? 10 : 1;
      const step = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[
        e.key
      ];
      const element = overlay.current?.querySelector(`[data-note="${held}"]`);
      const box = inkBox(note) ?? (element && boxIn(element));
      if (e.key === "Delete" || e.key === "Backspace") remove(held);
      else if (step && box)
        settle(note, { ...reach(box, step[0], step[1]), k: 1, ax: box.x, ay: box.y }, box);
      else return;
      /* The advent wall turns its days with the same arrows. */
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [held, active, laid]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Escape puts down one thing at a time, and only then is the page's. */
  useEffect(() => {
    if (!active && !pending && !tool && !held) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      if (active) putDown();
      else if (sending) setSending(false);
      else if (held) setHeld(null);
      else if (pending) {
        setPending(null);
        window.getSelection()?.removeAllRanges();
      } else setTool(null);
    };
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [active, pending, tool, held, sending]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!erased) return;
    const t = window.setTimeout(() => setErased(null), 6000);
    return () => clearTimeout(t);
  }, [erased]);

  /* A phone's keyboard covers the foot of the page without resizing it. */
  useEffect(() => {
    const vv = window.visualViewport;
    if (!on || !vv) return;
    const fit = () =>
      overlay.current?.style.setProperty(
        "--kb",
        `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`,
      );
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, [on]);

  /* --------------------------------------------------------------- drawing */
  const placed = notes
    .filter((n) => laid.spots[n.id] && n.mark !== "ink")
    .sort((a, b) => laid.spots[a.id].lines[0].y - laid.spots[b.id].lines[0].y);
  const current = placed.find((n) => n.id === active) ?? null;
  const pend = pending ? laid.spots.pending : undefined;

  const texture = grain || rough ? `url(#${grainId})` : undefined;

  const take = (t: Tool) => {
    putDown();
    setHeld(null);
    setTool(t);
    if (t !== "eraser") setKept(t);
    setPending(null);
    window.getSelection()?.removeAllRanges();
  };

  const edit = (note: Note) => {
    take("type");
    setPicked(note.color ?? null);
    setSize(note.size ?? 1);
    setActive(note.id);
  };

  const mineOnPage = mine.some((n) => n.mark === "ink");
  const caption =
    tool === null
      ? mine.length || gated
        ? null
        : dials.words.start
      : tool === "move"
        ? mineOnPage && !held
          ? dials.words.move
          : null
        : tool === "eraser" || mineOnPage
          ? null
          : tool === "type"
            ? dials.words.type
            : touch
              ? `${dials.words.draw}. ${dials.words.scroll}.`
              : dials.words.draw;

  const card = (note: Note) => (
    <NoteCard
      key={note.id}
      note={note}
      dials={dials}
      editing={note.by === "you" && active === note.id}
      onChange={retype}
      onErase={() => {
        remove(note.id);
        setErased(note);
      }}
      onDone={() => setActive(null)}
    />
  );

  /* On a slip, going to a note goes to its words as well. */
  const step = (by: number) => {
    const i = placed.findIndex((n) => n.id === active);
    const next = placed[(i + by + placed.length) % placed.length];
    if (!next) return;
    setActive(next.id);
    marks.current.get(next.id)?.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const picker = (
    <>
      {(allowed.length ? allowed : MARKS.slice(0, 1)).map(({ mark, label, icon }) => (
        <button
          key={mark}
          type="button"
          className={styles.pick}
          /* Keeps the words selected through the press. */
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => pending && add(pending, mark)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={icon} />
          </svg>
          {label}
        </button>
      ))}
    </>
  );

  return (
    <div ref={overlay} className={styles.overlay} style={handStyle(dials.hand)} {...{ [OVERLAY]: "" }}>
      {on ? (
        <>
          <svg className={styles.ink} aria-hidden="true">
            <defs>
              <filter id={grainId} x="-10%" y="-10%" width="120%" height="120%">
                {/* A ragged edge, then flecks of paper through the middle. */}
                <feTurbulence type="fractalNoise" baseFrequency="0.4" numOctaves="2" seed="4" result="tooth" />
                <feDisplacementMap in="SourceGraphic" in2="tooth" scale={rough} xChannelSelector="R" yChannelSelector="G" result="line" />
                <feColorMatrix
                  in="tooth"
                  values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -14 ${13 - 9 * grain}`}
                />
                <feComposite in="line" operator="in" />
              </filter>
            </defs>
            {notes.map((note) => {
              const spot = laid.spots[note.id];
              if (!note.ink || !spot?.shown) return null;
              const o = origin(spot);
              const d = drag?.id === note.id ? drag : null;
              const box = inkBox(note);
              return (
                <g
                  key={note.id}
                  data-keep=""
                  className={styles.made}
                  transform={
                    d
                      ? `translate(${d.dx + d.ax} ${d.dy + d.ay}) scale(${d.k}) translate(${o.x - d.ax} ${o.y - d.ay})`
                      : `translate(${o.x} ${o.y})`
                  }
                  filter={texture}
                  onPointerDown={(e) => {
                    if (e.pointerType !== "mouse" || !box || reading) return;
                    e.preventDefault();
                    hold(note);
                    press(e, note, box, null);
                  }}
                  onClick={() => !reading && hold(note)}
                >
                  {note.ink.map((s, i) => (
                    <path
                      key={i}
                      d={outline(s.width, s.pts)}
                      fill={s.color}
                    />
                  ))}
                </g>
              );
            })}
          </svg>

          <svg className={styles.marks} aria-hidden="true">
            {pend?.lines.map((l, i) => (
              <rect
                key={i}
                className={styles.pending}
                x={l.x - 2}
                y={l.y}
                width={l.w + 4}
                height={l.h}
                rx={2}
              />
            ))}
            {placed.map((note) => {
              const spot = laid.spots[note.id];
              if (!spot.shown) return null;
              return (
                <g
                  key={note.id}
                  ref={(g) => {
                    if (g) marks.current.set(note.id, g);
                    else marks.current.delete(note.id);
                  }}
                  data-by={note.by}
                  style={tint(note)}
                  data-active={active === note.id || undefined}
                  data-draw={note.by === "karima" || fresh === note.id || undefined}
                >
                  {(note.mark === "ink" ? [] : drawMark(note.id, note.mark, spot)).map((d, i) => (
                    <path
                      key={i}
                      d={d}
                      pathLength={1}
                      style={{ "--i": i } as CSSProperties}
                    />
                  ))}
                </g>
              );
            })}
          </svg>

          {wide
            ? placed.map((note) => {
                const editing = note.by === "you" && active === note.id;
                const blank = !note.text && !note.drawing?.length;
                if (blank && !editing) return null;
                const o = origin(laid.spots[note.id]);
                const width = overlay.current?.clientWidth ?? 0;
                const grab = (e: Press<HTMLElement>) => {
                  const box = boxIn(e.currentTarget);
                  if (box) press(e, note, box, null);
                };
                return (
                  <div
                    key={note.id}
                    ref={(el) => {
                      const was = cards.current.get(note.id);
                      if (was === el) return;
                      if (was) growth.current?.unobserve(was);
                      if (el) {
                        cards.current.set(note.id, el);
                        growth.current?.observe(el);
                      } else cards.current.delete(note.id);
                    }}
                    className={styles.note}
                    data-by={note.by}
                    data-shown={laid.spots[note.id].shown || undefined}
                    data-active={active === note.id || undefined}
                    data-note={note.id}
                    style={{
                      ...tint(note),
                      width: laid.room,
                      ...(note.moved
                        ? {
                            top: o.y + note.moved.y,
                            left: Math.min(o.x + note.moved.x, width + laid.right - laid.room),
                          }
                        : { top: laid.tops[note.id] ?? 0 }),
                      ...lift(note.id),
                    }}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse")
                        marks.current.get(note.id)?.setAttribute("data-lit", "");
                    }}
                    onPointerLeave={() => marks.current.get(note.id)?.removeAttribute("data-lit")}
                  >
                    {editing ? (
                      <>
                        {card(note)}
                        <Frame hollow corners={false} onPress={grab} />
                      </>
                    ) : note.by !== "you" ? (
                      card(note)
                    ) : (
                      <button
                        type="button"
                        className={styles.reopen}
                        aria-label={`Edit your note: ${note.text || "a drawing"}`}
                        onPointerDown={(e) => e.pointerType === "mouse" && grab(e)}
                        onClick={() => {
                          if (!dragged.current) setActive(note.id);
                          dragged.current = false;
                        }}
                      >
                        {card(note)}
                      </button>
                    )}
                  </div>
                );
              })
            : null}

          {wide && pend ? (
            <div
              className={styles.popover}
              role="toolbar"
              aria-label="Mark this"
              style={{
                left: Math.max(0, pend.lines[0].x),
                top: pend.lines[0].y - 10,
              }}
            >
              {picker}
            </div>
          ) : null}

          {tool && tool !== "move" ? (
            <InkSurface
              tool={tool}
              color={color}
              width={line * size}
              grain={texture}
              left={laid.left}
              right={laid.right}
              onStroke={stroke}
              onRub={rub}
              onTap={place}
            />
          ) : null}

          {notes.map((note) => {
            const spot = laid.spots[note.id];
            if (!note.place || !spot?.shown) return null;
            const o = origin(spot);
            const x = o.x + note.place.x;
            const width = overlay.current?.clientWidth ?? 0;
            return (
              <Written
                key={note.id}
                note={note}
                x={x}
                y={o.y + note.place.y}
                /* Its box is half a letter bigger all round, and that must
                   not reach past the page: a phone would widen to fit it. */
                most={Math.max(
                  90,
                  Math.min(
                    420 * Math.max(1, note.size ?? 1),
                    width + laid.right - x - 4 - (dials.hand.size * (note.size ?? 1)) / 2,
                  ),
                )}
                longest={dials.note.longest}
                placeholder={dials.words.placeholder}
                editing={active === note.id}
                still={tool === "pencil" || tool === "eraser" || !!reading}
                onChange={(text) => retype({ ...note, text })}
                transform={lift(note.id)}
                held={held === note.id}
                onPress={(e, corner) => {
                  const box = boxIn(e.currentTarget);
                  const again = held === note.id || tool === "type";
                  if (!again) hold(note);
                  if (box)
                    press(e, note, box, corner, () => {
                      if (again && !corner && active !== note.id) edit(note);
                    });
                }}
                onClick={() => {
                  if (dragged.current) dragged.current = false;
                  else if (held === note.id || tool === "type") edit(note);
                  else hold(note);
                }}
                onRemove={() => remove(note.id)}
                onDone={putDown}
              />
            );
          })}

          {mine.map((note) => {
            const box = held === note.id && laid.spots[note.id]?.shown ? inkBox(note) : null;
            if (!box || !note.ink) return null;
            const pad = Math.max(...note.ink.map((s) => s.width)) / 2 + 7;
            return (
              <Frame
                key={note.id}
                style={{
                  left: box.x - pad,
                  top: box.y - pad,
                  width: box.w + pad * 2,
                  height: box.h + pad * 2,
                  ...lift(note.id),
                }}
                onPress={(e, corner) => press(e, note, box, corner)}
                onRemove={() => remove(note.id)}
              />
            );
          })}

          <div className={styles.dock} data-raised={raised || undefined}>
            {!wide && current ? (
              <div
                className={styles.slip}
                role="dialog"
                aria-label={current.by === "karima" ? "Karima’s note" : current.by === "you" ? "Your note" : "Their note"}
                data-by={current.by}
                style={tint(current)}
              >
                <p className={styles.quote}>
                  {current.anchor.kind === "text" ? current.anchor.quote : "On this picture"}
                </p>
                {card(current)}
                {current.by !== "you" || placed.length > 1 ? (
                  <div className={styles.slipNav}>
                    {placed.length > 1 ? (
                      <>
                        <button type="button" aria-label="Note before" onClick={() => step(-1)}>
                          ‹
                        </button>
                        <span>
                          {placed.indexOf(current) + 1} of {placed.length}
                        </span>
                        <button type="button" aria-label="Note after" onClick={() => step(1)}>
                          ›
                        </button>
                      </>
                    ) : null}
                    {current.by !== "you" ? (
                      <button
                        type="button"
                        className={styles.done}
                        onClick={() => setActive(null)}
                      >
                        Close
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : reading ? (
              <div className={styles.bar}>
                {!wide && placed.length ? (
                  <button type="button" onClick={() => step(1)}>
                    {placed.length} {placed.length === 1 ? "note" : "notes"}
                  </button>
                ) : null}
                <p className={styles.who}>{reading}</p>
                <Link href="/margins/inbox">Inbox</Link>
              </div>
            ) : !wide && pend ? (
              <div className={styles.bar} role="toolbar" aria-label="Mark this">
                {picker}
              </div>
            ) : (
              <>
                {erased ? (
                  <div className={styles.bar}>
                    <button
                      type="button"
                      onClick={() => {
                        change([...mineRef.current, erased], true);
                        setErased(null);
                      }}
                    >
                      Undo erase
                    </button>
                  </div>
                ) : sending ? (
                  <SendPanel
                    study={id}
                    notes={mine}
                    title={dials.words.send}
                    onClose={() => setSending(false)}
                  />
                ) : caption ? (
                  <p className={styles.hint}>{caption}</p>
                ) : null}
                <Tray
                  label={dials.words.start}
                  tools={tools}
                  tool={tool}
                  onTool={take}
                  colors={colors}
                  color={color}
                  onColor={(value) => {
                    setPicked(value);
                    dress({ color: value });
                  }}
                  size={size}
                  onSize={(by) => {
                    setSize(by);
                    dress({ size: by });
                  }}
                  onUndo={past.length ? undo : undefined}
                  onNotes={
                    !wide && placed.length
                      ? () => {
                          putDown();
                          setTool(null);
                          step(1);
                        }
                      : undefined
                  }
                  sendLabel={dials.words.send}
                  onSend={
                    mine.length
                      ? () => {
                          putDown();
                          setHeld(null);
                          setErased(null);
                          setSending(!sending);
                        }
                      : undefined
                  }
                  onToggle={() => {
                    if (tool === null) take(tools.includes(kept) ? kept : tools[0]);
                    else {
                      putDown();
                      setHeld(null);
                      setTool(null);
                      setSending(false);
                    }
                  }}
                />
              </>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
