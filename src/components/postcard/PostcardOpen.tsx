"use client";

import { useEffect, useState } from "react";
import ChristmasStamp from "@/components/postage/ChristmasStamp";
import CrossStitch, { type Stitches } from "./CrossStitch";
import { decode, type Postcard } from "./code";
import Greeting from "./Greeting";
import { PICTURES, THREADS } from "./kit";
import { PictureView } from "./PostcardDesk";
import styles from "./postcard.module.css";

/**
 * A postcard someone sent you: the card itself, and nothing else to do
 * with it but turn it over. Tap it, or press Enter, and it flips.
 *
 * The cross stitch is sewn the first time the back comes round, square
 * by square, so the patch is made in front of you rather than found.
 */
export default function PostcardOpen() {
  const [card, setCard] = useState<Postcard | null | "none">(null);
  const [back, setBack] = useState(false);
  const [sewn, setSewn] = useState<Stitches | null>(null);

  useEffect(() => {
    const read = () => {
      const code = window.location.hash.slice(1);
      if (!code) return setCard("none");
      decode(code).then((p) => setCard(p ?? "none"));
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const turn = () => {
    if (!card || card === "none") return;
    setBack((b) => !b);
    if (!sewn) {
      const list = [...card.stitches];
      const step = Math.min(24, 1400 / Math.max(1, list.length));
      /* after the flip has come round */
      setSewn(new Map(list.map(([cell, s], i) => [cell, { t: s.t, delay: 520 + Math.round(i * step) }])));
    }
  };

  if (card === null) return <div className={styles.open} />;

  if (card === "none") {
    return (
      <div className={styles.open}>
        <div className={styles.lost}>
          <p className={styles.doneLine}>This postcard got lost on the way.</p>
          <p className={styles.hint}>The link may have been cut short when it was copied.</p>
          <a className={styles.primary} href="/postcard">
            Make one of your own
          </a>
        </div>
      </div>
    );
  }

  const name = card.to.trim();

  return (
    <div className={styles.open}>
      <p className={styles.openFor}>{name ? `For ${name}` : "For you"}</p>

      <div
        className={styles.openCard}
        role="button"
        tabIndex={0}
        aria-label={back ? "The back of the postcard. Turn it over to see the front." : "A postcard. Turn it over to read it."}
        onClick={turn}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            turn();
          }
        }}
      >
        <div className={styles.card} data-side={back ? "back" : "front"}>
          <div className={`${styles.face} ${styles.front}`} aria-hidden={back}>
            <PictureView picture={PICTURES[card.pic]} plain={!!card.greeting.trim()} />
            <Greeting text={card.greeting} color={THREADS[card.greetThread].color} delay={500} />
            <span className={styles.stamp} style={{ left: `${card.at.x}%`, top: `${card.at.y}%` }}>
              <ChristmasStamp stamp={card.stamp} className={`${styles.stampArt} ${styles.stampStill}`} />
            </span>
          </div>

          <div className={`${styles.face} ${styles.back}`} aria-hidden={!back}>
            <div className={styles.postcardWord}>Post card</div>
            <p className={`${styles.message} ${styles.messageRead}`}>{card.message}</p>
            <div className={styles.lower}>
              <CrossStitch stitches={sewn ?? new Map()} thread="red" onChange={() => {}} disabled />
              <div className={styles.address}>
                <span className={styles.toLabel}>
                  To <span className={styles.to}>{name}</span>
                </span>
                <span className={styles.rule} />
                <span className={styles.rule} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className={styles.openHint}>{back ? "Tap to see the front" : "Tap to turn it over"}</p>
      <a className={styles.openOwn} href="/postcard">
        Make your own postcard
      </a>
    </div>
  );
}
