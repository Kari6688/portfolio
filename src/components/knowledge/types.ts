/**
 * The knowledge map: what a card is, and what the map keeps.
 *
 * Day 20 is the foundation; days 21 to 24 build on it. To add a kind of
 * card (a photo on 22, a voice note on 24):
 *
 *   1. add its type to the `Card` union below,
 *   2. give it an entry in `kinds.tsx` (how it draws, and the text the
 *      concept reveal reads from it),
 *   3. make it from the composer: `composerActions` can be a function,
 *      and is handed `add`, which places a new card and lands it.
 *
 * Each day's page shows the map as it was that day by passing `kinds`
 * to KnowledgeMap: day 20 draws links and quotes only, so a photo saved
 * on day 21 is kept but not shown there.
 *
 * Everything else — dragging, panning, the reveal as cards come close,
 * keeping it in this browser — already works for any kind.
 *
 * `connections` is for day 24 (drawing a thread from one card to
 * another). The map already keeps and draws them; nothing makes them yet.
 */

/** World coordinates: a card's top-left corner, in canvas pixels at scale 1. */
export type Point = { x: number; y: number };

type Base = {
  id: string;
  x: number;
  y: number;
  createdAt: number;
  /** Optional, the person's own name for it. */
  title?: string;
  /**
   * The person's own tags. Absent means none chosen yet, and the card
   * shows the ones read from its words (see tags.ts); an empty list
   * means they took them all off.
   */
  tags?: string[];
  /** Whether it is the person's own thought, not someone else's idea. Absent: guessed from the kind. */
  mine?: boolean;
};

export type LinkCard = Base & {
  kind: "link";
  url: string;
  /** The host without www, which is what the card says it is from. */
  site: string;
  /** From the page itself when it could be read, otherwise absent. */
  description?: string;
  /** The page's own title, read after saving; `title` wins over it. */
  pageTitle?: string;
  /** The page's own preview picture (og:image), for the thumbnail. */
  image?: string;
};

export type QuoteCard = Base & {
  kind: "quote";
  text: string;
  /** Who said it, or where it is from. */
  source?: string;
  /** The page it was saved from, when it came in through the share sheet. */
  url?: string;
};

/**
 * Day 21: something noticed in the world. A photo the person took or
 * picked is kept in IndexedDB under `photoId` (see photo/photoStore.ts);
 * the cards the map starts with point at a file on the site with `src`.
 * `w` and `h` are the image's own size, so the card keeps its shape
 * before the image has loaded.
 */
export type PhotoCard = Base & {
  kind: "photo";
  photoId?: string;
  src?: string;
  w: number;
  h: number;
  caption?: string;
};

/**
 * Day 23: a thought said out loud. The words are the card; the sound
 * it came from is kept beside the board (see voice/clips.ts), keyed by
 * the card's id, because a minute of audio would not fit where the
 * board is kept.
 */
export type VoiceCard = Base & {
  kind: "voice";
  /** What was said, as heard and then corrected by hand. May be empty. */
  transcript: string;
  /** Seconds. */
  duration: number;
  /** Loudness, 0–1: a small waveform of the whole take, for the card. */
  levels: number[];
  /** Whether the sound was kept in this browser. */
  audio?: boolean;
};

export type Card = LinkCard | QuoteCard | PhotoCard | VoiceCard;
export type CardKind = Card["kind"];

export type Connection = {
  id: string;
  from: string;
  to: string;
  createdAt: number;
};

export type View = { x: number; y: number; scale: number };

export type MapState = {
  version: 1;
  cards: Card[];
  connections: Connection[];
  /** Which set of starting cards this board has been given (store.ts). */
  seeds?: string;
};

/** Every card is this wide in the world; only its height follows its words. */
export const CARD_W = 248;
