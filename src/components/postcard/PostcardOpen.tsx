"use client";

import { useEffect, useState } from "react";
import ChristmasStamp from "@/components/postage/ChristmasStamp";
import CrossStitch, { type Stitches } from "./CrossStitch";
import { decode, type Postcard } from "./code";
import { EnvelopePreview, StitchBorder } from "./EnvelopeArt";
import { CHRISTMAS, type Edition, EditionContext, editionVars, paletteOf } from "./edition";
import Greeting from "./Greeting";
import { PICTURES, THREADS } from "./kit";
import { PaletteContext } from "./palette";
import { PictureView } from "./PostcardDesk";
import { inter, serif } from "./font";
import styles from "./postcard.module.css";

/**
 * A postcard someone sent you: the card itself, and nothing else to do
 * with it but turn it over. Tap it, or press Enter, and it flips.
 *
 * The cross stitch is sewn the first time the back comes round, square
 * by square, so the patch is made in front of you rather than found.
 *
 * A card sent in a decorated envelope arrives in it: the front, with
 * your name and the postmark, then turned over to the wax, which breaks
 * when you tap it and lets the card out.
 */
export default function PostcardOpen({ edition = CHRISTMAS }: { edition?: Edition }) {
  return (
    <EditionContext.Provider value={edition}>
      <PaletteContext.Provider value={paletteOf(edition)}>
        <Opened edition={edition} />
      </PaletteContext.Provider>
    </EditionContext.Provider>
  );
}

function Opened({ edition }: { edition: Edition }) {
  /* the page, in the edition's colours */
  const page = {
    className: `${styles.open} ${inter.variable} ${serif.variable}`,
    "data-edition": edition.id,
    style: editionVars(edition.colours),
  };
  const [card, setCard] = useState<Postcard | null | "none">(null);
  const [back, setBack] = useState(false);
  const [sewn, setSewn] = useState<Stitches | null>(null);
  /* the envelope: its front, its back, the seal broken, then the card */
  const [env, setEnv] = useState<"front" | "back" | "broken" | "open">("front");

  useEffect(() => {
    const read = () => {
      const code = window.location.hash.slice(1);
      if (!code) return setCard("none");
      decode(code).then((p) => {
        setCard(p ?? "none");
        setEnv(p?.deco ? "front" : "open");
      });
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

  if (card === null) return <div {...page} />;

  if (card === "none") {
    return (
      <div {...page}>
        <div className={styles.lost}>
          <p className={styles.doneLine}>This postcard got lost on the way.</p>
          <p className={styles.hint}>The link may have been cut short when it was copied.</p>
          <a className={styles.primary} href={edition.path}>
            Make one of your own
          </a>
        </div>
      </div>
    );
  }

  const name = card.to.trim();

  if (card.deco && env !== "open") {
    const step = () => {
      if (env === "front") setEnv("back");
      else if (env === "back") {
        setEnv("broken");
        window.setTimeout(() => setEnv("open"), 650);
      }
    };
    return (
      <div {...page}>
        <p className={styles.openFor}>{name ? `For ${name}` : "For you"}</p>
        <div className={styles.openEnv} data-tab="envelope" data-env={env}>
          <button
            type="button"
            className={styles.preview}
            onClick={step}
            aria-label={env === "front" ? "An envelope for you. Turn it over." : "The sealed back. Break the seal to open it."}
          >
            <EnvelopePreview deco={card.deco} name={name} front={env === "front"} broken={env === "broken"} />
          </button>
        </div>
        <p className={styles.openHint}>{env === "front" ? "Tap to turn it over" : "Tap the seal to open it"}</p>
        <a className={styles.openOwn} href={edition.path}>
          Make your own postcard
        </a>
      </div>
    );
  }

  return (
    <div {...page}>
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
            <PictureView picture={PICTURES[card.pic]} dither={card.dither} />
            <Greeting text={card.greeting} color={THREADS[card.greetThread].color} delay={500} at={card.greetAt} rot={card.greetRot} scale={card.greetScale} look={card.greetLook} />
            {card.more.map((o, k) => (
              <div
                key={k}
                className={styles.stamp}
                style={{ left: `${o.at.x}%`, top: `${o.at.y}%`, transform: `rotate(${o.rot}deg) scale(${o.scale})` }}
                aria-hidden="true"
              >
                <ChristmasStamp scalloped stamp={o.stamp} className={`${styles.stampArt} ${styles.stampStill}`} />
              </div>
            ))}
            {card.stamped && (
              <span
                className={styles.stamp}
                style={{ left: `${card.at.x}%`, top: `${card.at.y}%`, transform: `rotate(${card.stampRot}deg) scale(${card.stampScale})` }}
              >
                <ChristmasStamp scalloped stamp={card.stamp} className={`${styles.stampArt} ${styles.stampStill}`} />
              </span>
            )}
          </div>

          <div className={`${styles.face} ${styles.back}`} aria-hidden={!back}>
            {card.stitchMode !== "patch" && sewn && <StitchBorder thread={card.borderThread} delay={480} />}
            <p className={`${styles.message} ${styles.messageRead}`}>{card.message}</p>
            <div className={styles.lower}>
              {card.stitchMode !== "border" ? (
                <CrossStitch stitches={sewn ?? new Map()} thread="red" onChange={() => {}} disabled />
              ) : (
                <span />
              )}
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
      <a className={styles.openOwn} href={edition.path}>
        Make your own postcard
      </a>
    </div>
  );
}
