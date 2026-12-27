import Star from "@/components/shell/Star";
import { works } from "./facts";
import styles from "./badge.module.css";

type Props = {
  company: string;
  /** Null until it is first turned, so nothing plays on arrival. */
  back?: boolean | null;
  /** Only the front, and nothing in it to press: the tile on the wall. */
  still?: boolean;
};

/**
 * The badge: one black card, printed in white.
 *
 * The front is who she is and who it is for. The back is her work, three
 * lines, each a way in. After Karima's reference: a photo, a rule, a lot
 * of black.
 */
export default function BadgeObject({ company, back = null, still = false }: Props) {
  /* One line, as large as the name allows. */
  const size = Math.min(29, 340 / Math.max(1, company.length));
  return (
    <div className={styles.badge}>
      <span className={styles.shade} data-side={back === null ? undefined : back ? "back" : "front"} />
      <div className={styles.turn} data-back={back ? "" : undefined}>
        <div className={styles.face} inert={!!back || still}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.photo} src="/img/about/portrait.jpg" alt="Karima" draggable={false} />
          <p className={styles.name}>Karima Afghoul</p>
          <p className={styles.role}>
            <span>Product designer</span>
            <span>Toronto</span>
            <span>EN, FR, RU</span>
          </p>
          <span className={styles.rule} />
          <p className={styles.site}>karidesign.studio</p>
          <p className={styles.company} style={{ fontSize: `calc(${size.toFixed(1)} * var(--u))` }}>{company}</p>
        </div>
        {still ? null : (
          <nav className={`${styles.face} ${styles.rear}`} aria-label="My work" inert={!back}>
            {works.map((w) => (
              <a key={w.name} href={w.href} target="_blank" rel="noreferrer" draggable={false}>
                {w.name}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.art} alt="" draggable={false} style={{ objectPosition: w.at }} />
              </a>
            ))}
          </nav>
        )}
      </div>
      <span className={styles.slot} aria-hidden="true" />
      <span className={styles.loop} aria-hidden="true"><Star /></span>
    </div>
  );
}
