import type { Media } from "@/data/case-studies/types";
import styles from "./casestudy.module.css";

type Item = Media & { title?: string; bare?: boolean };

/**
 * A run of screens on one ground, each in the handset render and named
 * underneath.
 *
 * This is `beforeAfter`'s presentation without its machinery. That block
 * earns its JavaScript — a clip to drive, a transport to drive it with,
 * a toggle that takes over on a phone. A set of stills needs none of
 * that, and a static block that ships a client bundle to render three
 * images is paying for a capability it never uses. So the panel, the
 * handset and the name under it are shared through the stylesheet and
 * this renders on the server.
 *
 * Which also settles "remove the controls if it is static": there are no
 * controls here to remove, because there is nothing for them to control.
 * `beforeAfter` already draws its transport only when a side carries a
 * clip; the reason a run of stills had no handsets and no ground was
 * that it was going through `gallery`, which drew plain boxes.
 */
export default function Screens({
  items,
  label,
  flow,
  caption,
}: {
  items: Item[];
  label?: string;
  flow?: boolean;
  caption?: string;
}) {
  return (
    <figure className={styles.ba}>
      <div className={styles.baPanel} data-count={items.length}>
        {label ? <p className={`${styles.baLabel} bit`}>{label}</p> : null}

        <div className={styles.screensRun} data-flow={flow ? "true" : undefined}>
          {items.map((item, i) => (
            <div className={styles.screensCell} key={item.label}>
              {/* Between the cells rather than inside them, so the arrow
                  sits on the gap and not on either screen's column. */}
              {flow && i > 0 ? (
                <span className={styles.screensArrow} aria-hidden="true">
                  <svg viewBox="0 0 24 10">
                    <path
                      d="M0 5h21M17 1l4.2 4-4.2 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              ) : null}

              <div className={styles.baCol}>
                {item.bare ? (
                  /* Not a screen, so not in a handset — but the same
                     width as one, so the run still has a single rhythm. */
                  <span className={styles.screensBare}>
                    {item.src ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        className={styles.screensBareArt}
                        src={item.src}
                        alt={item.label}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className={`${styles.screensBareArt} ph`}>
                        <span className="ph-label bit">{item.label}</span>
                      </span>
                    )}
                  </span>
                ) : (
                  <span className={styles.baPhone}>
                    <span className={styles.baScreen}>
                      {item.src ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          className={styles.baShot}
                          src={item.src}
                          alt={item.label}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className={`${styles.baShot} ${styles.baPh} ph`}>
                          {item.label}
                        </span>
                      )}
                    </span>
                    {/* Decoration: the screen inside carries the label. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={styles.baFrame}
                      src="/img/rebates/phone-frame.webp"
                      alt=""
                      aria-hidden="true"
                    />
                  </span>
                )}

                {item.title ? (
                  <p className={`${styles.baName} bit`}>{item.title}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>

      {caption ? (
        <figcaption className={styles.baFoot}>
          <span className={styles.baCaption}>{caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}
