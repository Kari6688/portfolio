"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CARD_W, type Card, type Connection, type MapState } from "./types";

/**
 * The map, kept in this browser.
 *
 * One versioned object under one key, so a later day can add a field
 * without a saved board failing to load: anything unknown is kept, and
 * anything missing gets its default. The page and the panel on the wall
 * read and write the same board.
 */

export const STORAGE_KEY = "knowledge-map:v1";

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** A host without the www, for the card to say where a link goes. */
export const siteOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Something pasted that is a link, made whole if it came without its scheme. */
export function asUrl(text: string): string | null {
  const t = text.trim();
  if (!t || /\s/.test(t)) return null;
  const withScheme = /^https?:\/\//i.test(t) ? t : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(t) ? `https://${t}` : null;
  if (!withScheme) return null;
  try {
    const u = new URL(withScheme);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** The last part of a link's path as words, for a link nobody has named. */
export function slugWords(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop() ?? "";
    return decodeURIComponent(last)
      .replace(/\.[a-z]{2,5}$/i, "")
      .replace(/[-_+]+/g, " ")
      .trim();
  } catch {
    return "";
  }
}

/**
 * What a typed or shared piece of text becomes: a link card when it is a
 * link, otherwise a quote, with "Words. — Someone" split so who said it
 * stays apart from what they said. Shared by the map's composer and the
 * library's.
 */
export function cardFromText(raw: string, opts: { title?: string; source?: string; url?: string } = {}): NewCard | null {
  const t = raw.trim();
  if (!t) return null;
  const title = opts.title?.trim() || undefined;
  const link = asUrl(t);
  if (link) return { kind: "link", url: link, site: siteOf(link), title };
  const m = t.match(/^([\s\S]+?)\s+[—–-]{1,2}\s*([^—–\n]{2,80})$/);
  const body = (m ? m[1] : t).replace(/^["“”']+|["“”']+$/g, "").trim();
  const source = opts.source?.trim() || (m ? m[2].trim() : undefined);
  const from = opts.url ? asUrl(opts.url) ?? undefined : undefined;
  return { kind: "quote", text: body, source, title, ...(from ? { url: from } : {}) };
}

/** Asks the site for a saved link's own title and description. */
export async function readLink(href: string): Promise<{ pageTitle?: string; description?: string; image?: string }> {
  try {
    const res = await fetch(`/api/knowledge/unfurl?url=${encodeURIComponent(href)}`);
    if (!res.ok) return {};
    const meta = (await res.json()) as { title?: string; description?: string; image?: string };
    return {
      ...(meta.title ? { pageTitle: meta.title } : {}),
      ...(meta.description ? { description: meta.description } : {}),
      ...(meta.image ? { image: meta.image } : {}),
    };
  } catch {
    /* Offline, or the page would not say: the card keeps its link. */
    return {};
  }
}

const t0 = Date.UTC(2026, 11, 21);

/**
 * What is on the board the first time, so it is not an empty room: a
 * few things somebody saved over a year, placed so one pair is already
 * close enough to show what they share and the rest are waiting to be
 * brought together.
 */
export const SEED: Card[] = [
  {
    id: "seed-kintsugi",
    kind: "link",
    url: "https://en.wikipedia.org/wiki/Kintsugi",
    site: "en.wikipedia.org",
    title: "Kintsugi",
    description:
      "The Japanese art of repairing broken pottery with gold, so the crack becomes part of the object's history instead of something to hide.",
    x: -300,
    y: -190,
    createdAt: t0,
  },
  {
    id: "seed-wabi",
    kind: "link",
    url: "https://en.wikipedia.org/wiki/Wabi-sabi",
    site: "en.wikipedia.org",
    title: "Wabi-sabi",
    description: "A way of seeing beauty in what is imperfect, impermanent and incomplete.",
    x: 20,
    y: -150,
    createdAt: t0 + 1,
  },
  {
    id: "seed-eames",
    kind: "quote",
    text: "The details are not the details. They make the design.",
    source: "Charles Eames",
    x: 330,
    y: -230,
    createdAt: t0 + 2,
  },
  {
    id: "seed-oliver",
    kind: "quote",
    text: "Attention is the beginning of devotion.",
    source: "Mary Oliver, Upstream",
    x: -560,
    y: 110,
    createdAt: t0 + 3,
  },
  {
    id: "seed-zettel",
    kind: "link",
    url: "https://en.wikipedia.org/wiki/Zettelkasten",
    site: "en.wikipedia.org",
    title: "Zettelkasten",
    description:
      "A way of keeping notes as small cards that link to one another, so ideas connect and grow over time.",
    x: -160,
    y: 150,
    createdAt: t0 + 4,
  },
  {
    id: "seed-jobs",
    kind: "quote",
    text: "Creativity is just connecting things.",
    source: "Steve Jobs, Wired, 1996",
    x: 420,
    y: 70,
    createdAt: t0 + 5,
  },
  {
    id: "seed-culkin",
    kind: "quote",
    text: "We shape our tools and thereafter our tools shape us.",
    source: "John M. Culkin",
    x: 130,
    y: 300,
    createdAt: t0 + 6,
  },
  /* Day 21: two things noticed out in the world, each placed near the
     saved idea it turned out to be about. */
  {
    id: "seed-photo-archive",
    kind: "photo",
    src: "/img/about/gallery.jpg",
    w: 675,
    h: 900,
    caption: "A gallery of notes laid out on tables, an archive you can walk around.",
    x: -190,
    y: 400,
    createdAt: Date.UTC(2026, 11, 22),
  },
  {
    id: "seed-photo-speaker",
    kind: "photo",
    src: "/img/about/speaker.jpg",
    w: 675,
    h: 900,
    caption: "Building a speaker by hand, with clamps and borrowed tools.",
    x: 450,
    y: 330,
    createdAt: Date.UTC(2026, 11, 22) + 1,
  },
];

export const seedState = (): MapState => ({ version: 1, cards: SEED.map((c) => ({ ...c })), connections: [] });

function read(): MapState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as Partial<MapState> & Record<string, unknown>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.cards)) return seedState();
    return {
      ...parsed,
      version: 1,
      cards: parsed.cards.filter((c): c is Card => !!c && typeof c.id === "string"),
      connections: Array.isArray(parsed.connections) ? (parsed.connections as Connection[]) : [],
    };
  } catch {
    return seedState();
  }
}

function write(state: MapState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Full or private: the board still works for this visit. */
  }
}

/**
 * Puts one card on the board from outside the map (a passage saved
 * from a note, say), without a live board on the page.
 */
export function appendToBoard(card: NewCard): Card {
  const state = read();
  const at = freeSpot(state.cards, new Map(), { x: 0, y: 0 }, 160);
  const full = { ...card, id: uid(), x: at.x, y: at.y, createdAt: Date.now() } as Card;
  write({ ...state, cards: [...state.cards, full] });
  return full;
}

/** The board as it is saved, for pages that only read it. */
export const readBoard = () => read();

/** A card as the composer makes it: everything but where and when. */
export type NewCard = Card extends infer C ? (C extends Card ? Omit<C, "id" | "x" | "y" | "createdAt"> : never) : never;

export function useMapStore({ still = false }: { still?: boolean } = {}) {
  const [state, setState] = useState<MapState>(seedState);
  const [ready, setReady] = useState(still);
  const loaded = useRef(still);

  useEffect(() => {
    if (still) return;
    setState(read());
    setReady(true);
    loaded.current = true;
  }, [still]);

  useEffect(() => {
    if (loaded.current && !still) write(state);
  }, [state, still]);

  const update = useCallback((fn: (s: MapState) => MapState) => setState((s) => fn(s)), []);

  const addCard = useCallback(
    (card: NewCard, at: { x: number; y: number }) => {
      const full = { ...card, id: uid(), x: at.x, y: at.y, createdAt: Date.now() } as Card;
      setState((s) => ({ ...s, cards: [...s.cards, full] }));
      return full;
    },
    [],
  );

  const patchCard = useCallback((id: string, patch: Partial<Card>) => {
    setState((s) => ({
      ...s,
      cards: s.cards.map((c) => (c.id === id ? ({ ...c, ...patch } as Card) : c)),
    }));
  }, []);

  /** Moves a card, and to the top of the pile while it is held. */
  const moveCard = useCallback((id: string, x: number, y: number, raise = false) => {
    setState((s) => {
      const i = s.cards.findIndex((c) => c.id === id);
      if (i < 0) return s;
      const moved = { ...s.cards[i], x, y } as Card;
      const cards = raise
        ? [...s.cards.slice(0, i), ...s.cards.slice(i + 1), moved]
        : s.cards.map((c, j) => (j === i ? moved : c));
      return { ...s, cards };
    });
  }, []);

  const removeCard = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      cards: s.cards.filter((c) => c.id !== id),
      connections: s.connections.filter((k) => k.from !== id && k.to !== id),
    }));
  }, []);

  const reset = useCallback(() => setState(seedState()), []);

  return { state, ready, update, addCard, patchCard, moveCard, removeCard, reset };
}

/** A free spot for a new card near a point, looking outward in a spiral. */
export function freeSpot(
  cards: Card[],
  sizes: Map<string, number>,
  near: { x: number; y: number },
  h = 140,
): { x: number; y: number } {
  const gap = 20;
  const hits = (x: number, y: number) =>
    cards.some((c) => {
      const ch = sizes.get(c.id) ?? 140;
      return x < c.x + CARD_W + gap && x + CARD_W + gap > c.x && y < c.y + ch + gap && y + h + gap > c.y;
    });
  const cx = near.x - CARD_W / 2;
  const cy = near.y - h / 2;
  for (let r = 0; r < 1600; r += 40) {
    const steps = Math.max(1, Math.floor(r / 12));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2 + r * 0.01;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.7;
      if (!hits(x, y)) return { x: Math.round(x), y: Math.round(y) };
    }
  }
  return { x: Math.round(cx), y: Math.round(cy) };
}
