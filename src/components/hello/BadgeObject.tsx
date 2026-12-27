import type { ReactNode } from "react";
import Star from "@/components/shell/Star";
import { fit, wins, type Holder } from "./facts";
import styles from "./badge.module.css";

/* Chevrons that open out as they cross the foot of the acrylic one's card. */
const chevrons = Array.from({ length: 17 }, (_, i) => {
  const x = i * 13 - 16;
  const d = 15 - Math.abs(i - 6) * 1.5;
  return `M${x},0 l${d.toFixed(1)},22 l${(-d).toFixed(1)},22`;
}).join("");

type Props = {
  holder: Holder;
  company: string;
  inside?: boolean;
  back?: boolean;
  /** Only the front, and nothing in it to press: the tile on the wall. */
  still?: boolean;
};

/**
 * The badge itself: a card in a holder, and the fitting that hangs it.
 *
 * Three holders, after Karima's references. Black rubber with the strap
 * looped through its slot; a soft clear sleeve on a snap tab, cut away at
 * one side for a thumb; and a hard acrylic case on a swivel clip. What
 * is printed is held back on all three: a mark, a name, a job, and a lot
 * of card left alone.
 */
export default function BadgeObject({ holder, company, inside = false, back = false, still = false }: Props) {
  const status = inside ? "Day one" : "Pending";
  /* The logo is as big as its longest word allows: 173 of --u across. */
  const longest = Math.max(...company.split(" ").map((w) => w.length));
  const logo = { fontSize: `calc(${Math.min(37, 270 / longest).toFixed(1)} * var(--u))` };
  const size = (big: number, small: number) => ({ fontSize: `calc(${fit(company, big, small)} * var(--u))` });

  const front: Record<Holder, ReactNode> = {
    black: (
      <>
        <p className={styles.row}>
          <span>{company}</span>
          <span className={styles.status}>{status}</span>
        </p>
        <span className={styles.mark}><Star /></span>
        <p className={styles.who}>
          Karima Afghoul
          <span>Product designer</span>
        </p>
        <p className={styles.small}>
          <Star />
          <span>karidesign.studio</span>
        </p>
      </>
    ),
    clear: (
      <>
        <p className={styles.logo} style={logo}>{company}</p>
        <p className={styles.who}>
          Karima Afghoul
          <span>Product designer</span>
          <span className={styles.status}>{status}</span>
        </p>
      </>
    ),
    acrylic: (
      <>
        <span className={styles.mark}><Star /></span>
        <p className={styles.name}>Karima Afghoul</p>
        <p className={styles.who}>
          <span>Product designer</span>
          <span style={size(14, 13)}>{company}</span>
          <span className={styles.status}>{status}</span>
        </p>
        <svg className={styles.lines} viewBox="0 0 190 44" preserveAspectRatio="none" aria-hidden="true">
          <path d={chevrons} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      </>
    ),
  };

  return (
    <div className={styles.badge} data-holder={holder} data-inside={inside ? "" : undefined}>
      <div className={styles.turn} data-back={back ? "" : undefined}>
        <div className={styles.face} inert={back || still}>
          <span className={styles.shell} />
          <div className={styles.card}>{front[holder]}</div>
          <span className={styles.gloss} />
        </div>
        {still ? null : (
          <div className={`${styles.face} ${styles.rear}`} inert={!back}>
            <span className={styles.shell} />
            <div className={`${styles.card} ${styles.facts}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/about/portrait.jpg" alt="Karima" draggable={false} />
              {wins.map((w) => (
                <a key={w.id} href={w.href} target="_blank" rel="noreferrer" draggable={false}>
                  <strong>{w.figure}</strong>
                  <span>{w.label}</span>
                </a>
              ))}
            </div>
            <span className={styles.gloss} />
          </div>
        )}
      </div>
      <span className={styles.fitting} aria-hidden="true">
        <i />
        <b />
      </span>
    </div>
  );
}
