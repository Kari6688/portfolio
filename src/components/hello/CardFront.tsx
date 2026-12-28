import styles from "./card.module.css";

/**
 * What is printed on the first side: a dark pass, made out to them, with
 * K, A and R off the bottom of it. Karima is sending her own artwork for
 * this; it goes in place of the lettering, and the tilt and the metal,
 * which are TiltCard's, stay as they are.
 */
export default function CardFront({ company }: { company: string }) {
  return (
    <div className={styles.front}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.letters} src="/img/hello/kar.svg" alt="" draggable={false} />
      <span className={styles.slot} />
      <p className={styles.to}>
        <span>Made for</span>
        <span>{company}</span>
      </p>
      <p className={styles.from}>
        <span>Karima Afghoul</span>
        <span>Turn me over</span>
      </p>
    </div>
  );
}
