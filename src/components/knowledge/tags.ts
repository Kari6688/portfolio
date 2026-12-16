import { THEMES, themesOf, WORD } from "./concepts";
import { kindOf } from "./kinds";
import type { Card } from "./types";

/**
 * Tags: what a card is about, in a word or two.
 *
 * A card comes with tags read from its own words, from the same small
 * vocabulary of ideas the map uses to find what two cards share
 * (concepts.ts), so a quote about noticing and an article on attention
 * both land under "attention" without anyone tagging them. The person
 * can take those off and add their own; once they have touched a
 * card's tags, theirs are the tags.
 */

/** The ideas a card's words point to most, at most `max`. */
export function readTags(card: Card, max = 2): string[] {
  const text = kindOf(card).text(card);
  const counts = new Map<string, number>();
  for (const m of text.matchAll(WORD)) for (const t of themesOf(m[0])) counts.set(t, (counts.get(t) ?? 0) + 1);
  // Ties go to the order the vocabulary lists them in, so it is stable.
  const order = Object.keys(THEMES);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))
    .slice(0, max)
    .map(([t]) => t);
}

/** The tags a card shows: the person's own, or the ones read from it. */
export const tagsOf = (card: Card): string[] => card.tags ?? readTags(card);

/** Whether the tags shown were chosen by the person. */
export const ownTags = (card: Card) => card.tags !== undefined;

/** A tag as typed, made tidy: lower case, single spaces, no #. */
export const cleanTag = (raw: string) =>
  raw
    .replace(/^#+/, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);

/**
 * Whether it is the person's own: a photo they took, something they
 * said, or a note with no one else's name on it. A quote with a source,
 * or a link, is someone else's idea. They can change it on the card.
 */
export const isMine = (card: Card): boolean =>
  card.mine ?? (card.kind === "photo" || card.kind === "voice" || (card.kind === "quote" && !card.source && !card.url));

/** Every tag in use, most used first. */
export function allTags(cards: Card[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of cards) for (const t of tagsOf(c)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
