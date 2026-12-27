import styles from "./echoes-mind-tile.module.css";

type Spot = { x: number; y: number };

/* Places on the tile, in hundredths of its width, down and across from its middle. */
const HUBS: (Spot & { tag: string })[] = [
  { tag: "places", x: -20, y: -12 },
  { tag: "type", x: 20, y: 22 },
];
const PHOTOS: (Spot & { src: string; to: number[] })[] = [
  { src: "/img/echoes/flower.jpg", x: -32, y: 14, to: [0] },
  /* two tags, so it sits between the two hubs */
  { src: "/img/echoes/ing.jpg", x: 7, y: 2, to: [0, 1] },
];
const WORDS: (Spot & { text: string; to: number })[] = [
  { text: "A corner shop", x: 22, y: -25, to: 0 },
  { text: "Halftone dots", x: -17, y: 38, to: 1 },
  { text: "Moss Type", x: 28, y: 43, to: 1 },
];

const ties: [Spot, Spot][] = [
  ...PHOTOS.flatMap((p) => p.to.map((h): [Spot, Spot] => [p, HUBS[h]])),
  ...WORDS.map((w): [Spot, Spot] => [w, HUBS[w.to]]),
];

const at = ({ x, y }: Spot) => ({ left: `${50 + x}cqw`, top: `calc(50cqh + ${y}cqw)` });

/**
 * Day 24 on the wall: Echoes' mind map, small. Two tags as hubs, the
 * cards hanging off them on dotted ties, and one photo with both tags
 * settled in between. Nothing moves.
 */
export default function EchoesMindTile() {
  return (
    <div className={styles.tile} role="img" aria-label="Echoes' mind map: saved photos and links gathered around their tags">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/echoes/icon-512.png" alt="" className={styles.mark} draggable={false} />
      <svg className={styles.ties} viewBox="-50 -50 100 100" aria-hidden="true">
        {ties.map(([a, b], i) => (
          <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
        ))}
      </svg>
      {PHOTOS.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p.src} src={p.src} alt="" className={styles.photo} style={at(p)} draggable={false} />
      ))}
      {WORDS.map((w) => (
        <span key={w.text} className={styles.words} style={at(w)}>
          {w.text}
        </span>
      ))}
      {HUBS.map((h) => (
        <span key={h.tag} className={styles.hub} style={at(h)}>
          #{h.tag}
        </span>
      ))}
    </div>
  );
}
