import styles from "./card.module.css";

/** The first side: a dark pass, made out to them, with K, A and R off
    the bottom of it. The A is a pen's, swept over two set letters. */
export default function CardFront({ company }: { company: string }) {
  return (
    <>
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
    </>
  );
}
