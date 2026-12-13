"use client";

import { useContext, type ReactNode } from "react";
import { stem, themesOf, WORD } from "./concepts";
import { slugWords } from "./store";
import type { Card, CardKind, LinkCard, QuoteCard, VoiceCard } from "./types";
import ClipPlayer from "./voice/ClipPlayer";
import { VoiceCtx, firstLine } from "./voice/context";
import styles from "./knowledge.module.css";
import vstyles from "./voice/voice.module.css";

/**
 * Every kind of card: how it draws, and what text the reveal reads from
 * it. A new kind (a photo, a voice note) is one more entry here; the
 * canvas does not need to know about it.
 */

/** What is lit in a card's words while a neighbour shares it. */
export type Lit = { stems: Set<string>; themes: Set<string> } | null;

type Kind<C extends Card> = {
  /** The little word over the card. */
  label: string;
  /** Everything the concept reveal should read. */
  text: (card: C) => string;
  Body: (props: { card: C; lit: Lit }) => ReactNode;
};

/** Text with the words a neighbour shares marked. */
export function Marked({ text, lit }: { text: string; lit: Lit }) {
  if (!lit || (!lit.stems.size && !lit.themes.size)) return <>{text}</>;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    const w = m[0];
    const i = m.index ?? 0;
    const on = lit.stems.has(stem(w)) || themesOf(w).some((t) => lit.themes.has(t));
    if (!on) continue;
    if (i > last) out.push(text.slice(last, i));
    out.push(
      <mark key={i} className={styles.mark}>
        {w}
      </mark>,
    );
    last = i + w.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export const linkTitle = (c: LinkCard) => c.title || c.pageTitle || slugWords(c.url) || c.site;

const link: Kind<LinkCard> = {
  label: "Link",
  text: (c) => [c.title, c.pageTitle, c.description, c.title || c.pageTitle ? "" : slugWords(c.url)].filter(Boolean).join(". "),
  Body: ({ card, lit }) => (
    <>
      <p className={styles.linkTitle}>
        <Marked text={linkTitle(card)} lit={lit} />
      </p>
      {card.description && (
        <p className={styles.linkDesc}>
          <Marked text={card.description} lit={lit} />
        </p>
      )}
      <p className={`${styles.site} bit`}>{card.site}</p>
    </>
  ),
};

const quote: Kind<QuoteCard> = {
  label: "Quote",
  text: (c) => [c.title, c.text].filter(Boolean).join(". "),
  Body: ({ card, lit }) => (
    <>
      {card.title && (
        <p className={styles.quoteTitle}>
          <Marked text={card.title} lit={lit} />
        </p>
      )}
      <blockquote className={styles.quote}>
        <Marked text={card.text} lit={lit} />
      </blockquote>
      {card.source && <p className={styles.source}>{card.source}</p>}
    </>
  ),
};

/**
 * Day 24: a thought said out loud. The card leads with its first line;
 * the rest, and the voice it came from, are a tap away.
 */
function VoiceBody({ card, lit }: { card: VoiceCard; lit: Lit }) {
  const ctx = useContext(VoiceCtx);
  const first = firstLine(card.transcript);
  const more = card.transcript.trim().length > first.replace(/…$/, "").length + 1;
  return (
    <>
      {card.title && (
        <p className={styles.quoteTitle}>
          <Marked text={card.title} lit={lit} />
        </p>
      )}
      <p className={vstyles.first} data-empty={!first || undefined}>
        {first ? <Marked text={first} lit={lit} /> : "A thought, with no words written yet"}
      </p>
      <ClipPlayer id={card.id} levels={card.levels} duration={card.duration} audio={card.audio} />
      {ctx && (
        <button
          type="button"
          className={`${vstyles.open} bit`}
          data-nodrag
          // The canvas takes the pointer for panning otherwise, and the click with it.
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => ctx.open(card.id)}
        >
          {more ? "Read the rest" : first ? "Open" : "Add the words"}
        </button>
      )}
    </>
  );
}

const voice: Kind<VoiceCard> = {
  label: "Voice",
  text: (c) => [c.title, c.transcript].filter(Boolean).join(". "),
  Body: VoiceBody,
};

export const KINDS: { [K in CardKind]: Kind<Extract<Card, { kind: K }>> } = { link, quote, voice };

export function kindOf<C extends Card>(card: C): Kind<C> {
  return KINDS[card.kind] as unknown as Kind<C>;
}
