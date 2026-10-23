import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import ContactLink from "@/components/shell/ContactLink";
import { site } from "@/data/site";
import BookStack from "./BookStack";
import Scatter, { type ScatterItem } from "./Scatter";
import styles from "./about.module.css";

const CONTACT_CTA: Record<string, { cta: string; download?: boolean; copy?: boolean }> = {
  Resume: { cta: "Download", download: true },
  Email: { cta: "Copy email", copy: true },
};

/** A grey card waiting on a photograph. */
function Photo({ label, ratio }: { label: string; ratio: number }) {
  return (
    <span className={`${styles.photo} ph`} role="img" aria-label={label}
          style={{ ["--ratio" as string]: String(ratio) }}>
      <span className={`ph-label bit`}>{label}</span>
    </span>
  );
}

/** Named before it exists: the tooltip says so rather than the card. */
function Soon({ label, ratio }: { label: string; ratio: number }) {
  return (
    <span className={styles.soonCard} tabIndex={0}>
      <span className={`${styles.photo} ph`} role="img" aria-label={label}
            style={{ ["--ratio" as string]: String(ratio) }}>
        <span className={`ph-label bit`}>{label}</span>
      </span>
      <span className={`${styles.tip} bit`} role="status">Coming soon</span>
    </span>
  );
}

const ITEMS: ScatterItem[] = [
  { id: "p1", x: 1, y: 8, tilt: -4, w: 12, node: <Photo label="Photo" ratio={4 / 5} /> },
  { id: "matcha", x: 22, y: 0, tilt: 3, w: 9.5, node: <Soon label="Matcha app" ratio={3 / 4} /> },
  { id: "p2", x: 40, y: 14, tilt: 2, w: 13.5, node: <Photo label="Photo" ratio={5 / 4} /> },
  /* Square to the page: a pile of books is the one thing here that
     should not look tipped over. */
  { id: "books", x: 62, y: 2, tilt: 0, w: 12, node: <BookStack /> },
  { id: "p3", x: 83, y: 18, tilt: 5, w: 10.5, node: <Photo label="Photo" ratio={4 / 5} /> },
];

/**
 * About.
 *
 * The top of the page is a pile rather than a grid: photographs, the
 * library and what is coming, tilted and draggable. Underneath, the
 * note, and then the ways to reach her — which used to hang off the nav
 * and belong on the page about the person.
 */
export default function AboutSurface() {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Identity />
      </header>

      <Scatter items={ITEMS} />

      <div className={styles.main}>
        <h1 className={`${styles.title} display`}>About.</h1>

        {/* Placeholder copy — the real note is being written. */}
        <div className={styles.body}>
          <p>
            I&rsquo;m Karima — a product designer and a brand designer. I work
            across both because the same judgment runs through them: what a
            thing says, and what it does when someone uses it.
          </p>
          <p>
            [Placeholder. A longer note on how I work — craft, judgment, and
            designing for the business — goes here, in Karima&rsquo;s own
            words.]
          </p>
        </div>

        <div className={styles.contact}>
          <p className={`${styles.contactLabel} bit`}>Contact</p>
          <div className={`${styles.contactList} bit bit-16`}>
            {site.links.map((link) => {
              const cta = CONTACT_CTA[link.label];
              return cta ? (
                <ContactLink
                  key={link.label}
                  label={link.label}
                  href={link.href}
                  cta={cta.cta}
                  download={cta.download}
                  copy={cta.copy ? site.email : undefined}
                />
              ) : (
                <a
                  key={link.label}
                  href={link.href}
                  className={styles.contactItem}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className={styles.footer}>
        <NavBar active="about" />
      </div>
    </div>
  );
}
