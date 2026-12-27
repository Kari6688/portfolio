import Star from "@/components/shell/Star";
import { site } from "@/data/site";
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
 * The badge: a business card on a clip, blue one side, white the other.
 *
 * The front is only her name, as wide as the card. The back is set like a
 * form: who it is for and how to reach her, then her work in a ruled box,
 * three lines, each a way in. After the blue and white card Karima sent.
 */
export default function BadgeObject({ company, back = null, still = false }: Props) {
  return (
    <div className={styles.badge}>
      <span className={styles.shade} data-side={back === null ? undefined : back ? "back" : "front"} />
      <div className={styles.turn} data-back={back ? "" : undefined}>
        <div className={styles.face} inert={!!back || still}>
          <p className={styles.to}>For {company}</p>
          <p className={styles.hint}>(Work on the back)</p>
          <p className={styles.name}>{site.name}</p>
        </div>
        {still ? null : (
          <div className={`${styles.face} ${styles.rear}`} inert={!back}>
            <p className={styles.kind}>Hello</p>
            <p className={styles.who}>{site.name}</p>
            <dl className={styles.facts}>
              <dt>For:</dt>
              <dd>{company}</dd>
              <dt>Role:</dt>
              <dd>Product designer</dd>
              <dt>Based:</dt>
              <dd>Toronto</dd>
            </dl>
            <nav className={styles.box} aria-label="My work">
              <p>My work</p>
              {works.map((w) => (
                <a key={w.name} href={w.href} target="_blank" rel="noreferrer" draggable={false}>
                  {w.name}
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </nav>
            <p className={styles.web}>karidesign.studio</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.photo} src="/img/about/portrait.jpg" alt="Karima" draggable={false} />
          </div>
        )}
      </div>
      <span className={styles.slot} aria-hidden="true" />
      <span className={styles.loop} aria-hidden="true"><Star /></span>
    </div>
  );
}
