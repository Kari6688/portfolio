import styles from "./connect.module.css";

/**
 * The four things on the board: a photo of a book, a line from it, a
 * thought said out loud on the way home, and a link. The same four
 * kinds the knowledge map holds, so connecting them is the same
 * gesture it will be there.
 *
 * The quote is William Morris, from "The Beauty of Life", a lecture
 * given in 1880 and printed in "Hopes and Fears for Art" in 1882.
 */

export type Kind = "photo" | "quote" | "voice" | "link";
export type Card = { id: string; kind: Kind; fx: number; fy: number };

/** Where each card starts, as fractions of the board, wide and narrow. */
export const startWide: Card[] = [
  { id: "book", kind: "photo", fx: 0.2, fy: 0.42 },
  { id: "quote", kind: "quote", fx: 0.5, fy: 0.28 },
  { id: "voice", kind: "voice", fx: 0.8, fy: 0.46 },
  { id: "link", kind: "link", fx: 0.52, fy: 0.74 },
];

export const startNarrow: Card[] = [
  { id: "book", kind: "photo", fx: 0.29, fy: 0.21 },
  { id: "quote", kind: "quote", fx: 0.71, fy: 0.4 },
  { id: "voice", kind: "voice", fx: 0.3, fy: 0.62 },
  { id: "link", kind: "link", fx: 0.69, fy: 0.84 },
];

/** The board starts with the book joined to its line, so a tap has
    somewhere to go before anything has been drawn. */
export const startLinks = [{ id: "l0", from: "book", to: "quote", createdAt: 0 }];

/** The tile on the wall starts already wired, so its pulses have
    somewhere to run. */
export const stillLinks = [
  ...startLinks,
  { id: "l1", from: "quote", to: "voice", createdAt: 0 },
  { id: "l2", from: "voice", to: "link", createdAt: 0 },
];

/* A voice note's waveform, fixed so it draws the same every time. */
const bars = [3, 5, 8, 6, 9, 12, 7, 4, 6, 10, 13, 9, 5, 3, 6, 8, 11, 7, 4, 6, 9, 5, 3, 2];

export function CardFace({ kind }: { kind: Kind }) {
  if (kind === "photo") {
    return (
      <>
        <div className={styles.photo} aria-hidden="true">
          <div className={styles.book}>
            <span className={styles.bookTitle}>Hopes and Fears for Art</span>
            <span className={styles.bookBy}>William Morris</span>
          </div>
        </div>
        <p className={styles.caption}>Read this next</p>
      </>
    );
  }
  if (kind === "quote") {
    return (
      <>
        <p className={styles.quote}>
          “Have nothing in your houses that you do not know to be useful, or believe to be
          beautiful.”
        </p>
        <p className={styles.meta}>William Morris, 1880</p>
      </>
    );
  }
  if (kind === "voice") {
    return (
      <>
        <div className={styles.voiceHead}>
          <span className={styles.play} aria-hidden="true" />
          <span className={styles.bars} aria-hidden="true">
            {bars.map((h, i) => (
              <i key={i} style={{ height: `${h * 7}%` }} />
            ))}
          </span>
          <span className={styles.meta}>0:12</span>
        </div>
        <p className={styles.said}>Keep fewer things, and make each one well. Same for screens?</p>
      </>
    );
  }
  return (
    <>
      <p className={styles.meta}>karidesign.studio/31</p>
      <p className={styles.linkTitle}>Thirty-one interactions, one a day</p>
    </>
  );
}

export const labels: Record<Kind, string> = {
  photo: "Photo: Hopes and Fears for Art, read this next",
  quote: "Quote from William Morris",
  voice: "Voice note, 12 seconds",
  link: "Link: Thirty-one interactions",
};
