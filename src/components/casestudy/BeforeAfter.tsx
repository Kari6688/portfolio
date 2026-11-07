import CoverVideo from "@/components/ui/CoverVideo";
import type { Media } from "@/data/case-studies/types";
import styles from "./casestudy.module.css";

type Side = { name: string; media: Media };
type Clip = { src: string; webm?: string; still: string };

/**
 * Two phones side by side: the screen that was, and the screen that
 * replaced it, playing.
 *
 * The toggle version of this block, `compare`, puts the two states in
 * the same place so the eye reads the change rather than the frames.
 * That is the right instrument when the two screens are the same shape.
 * This one is for when they are not: the page that replaced the landing
 * page is more than twice as tall, and most of what is new about it —
 * the price, the renewal, the ratings, the press — is below the fold.
 * A toggle showing the top of it would hide the argument.
 *
 * So the after runs, as a recording of someone scrolling it. The before
 * holds still beside it, because the before had nothing further down
 * worth seeing. That was the problem with it.
 *
 * Both sit in the same phone. Two screens of the same shape on a page
 * are read as two pictures; two screens in two identical handsets are
 * read as one before and one after, and the device is what says the
 * length on the right is a page and not a poster.
 */
export default function BeforeAfter({
  label,
  before,
  after,
  clip,
  caption,
}: {
  label?: string;
  before: Side;
  after: Side;
  /** The after, as a recording. Without it the after is a still too. */
  clip?: Clip;
  caption?: string;
}) {
  /*
    The handset. A shell in ink with the screen inset inside it and the
    earpiece across the top — the least a phone can be drawn as and
    still be read as one. It is decoration and says nothing a screen
    reader needs, so the frame is hidden from it and the screen inside
    carries the label.
  */
  const phone = (children: React.ReactNode) => (
    <span className={styles.baPhone}>
      <span className={styles.baBezel} aria-hidden="true" />
      <span className={styles.baEar} aria-hidden="true" />
      <span className={styles.baScreen}>{children}</span>
    </span>
  );

  const still = (media: Media) =>
    media.src ? (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img className={styles.baShot} src={media.src} alt={media.label} />
    ) : (
      <span className={`${styles.baShot} ${styles.baPh} ph`}>{media.label}</span>
    );

  return (
    <figure className={styles.ba}>
      <div className={styles.baPanel}>
        <div className={styles.baCol}>
          <p className={`${styles.baName} bit`}>{before.name}</p>
          {phone(still(before.media))}
        </div>

        <div className={styles.baCol}>
          <p className={`${styles.baName} bit`}>{after.name}</p>
          {phone(
            clip ? (
              <CoverVideo
                className={styles.baShot}
                src={clip.src}
                webm={clip.webm}
                still={clip.still}
                alt={after.media.label}
              />
            ) : (
              still(after.media)
            ),
          )}
        </div>
      </div>

      {label || caption ? (
        <figcaption className={styles.baFoot}>
          {label ? <span className={`${styles.baLabel} bit`}>{label}</span> : null}
          {caption ? <span className={styles.baCaption}>{caption}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
