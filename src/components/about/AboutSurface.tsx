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

/**
 * A photograph, with a word about it.
 *
 * The caption waits under the pointer rather than sitting on the picture:
 * a pile of photographs is something you look at first and read second.
 * In the deck it is shown on whichever card is up, since there is no
 * pointer there to wait for.
 */
function Photo({
  src,
  alt,
  caption,
  ratio,
}: {
  src: string;
  alt: string;
  /* Optional: the portrait carries none. A caption tells you what you
     are looking at, and a face does not need telling. */
  caption?: string;
  ratio: number;
}) {
  return (
    <span className={styles.photo} style={{ ["--ratio" as string]: String(ratio) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} draggable={false} loading="lazy" />
      {caption ? (
        <span className={`${styles.caption} bit`}>{caption}</span>
      ) : null}
    </span>
  );
}

/** Named before it exists: the tooltip says so rather than the card. */
function Soon({
  src,
  alt,
  caption,
  ratio,
}: {
  src: string;
  alt: string;
  caption: string;
  ratio: number;
}) {
  return (
    <span className={styles.soonCard} tabIndex={0}>
      <span className={styles.photo} style={{ ["--ratio" as string]: String(ratio) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} draggable={false} loading="lazy" />
        {/* The mark alone does not say what it is for. */}
        <span className={`${styles.caption} bit`}>{caption}</span>
      </span>
      <span className={`${styles.tip} bit`} role="status">Coming soon</span>
    </span>
  );
}

const ITEMS: ScatterItem[] = [
  {
    /*
      First in the array and in the middle of the band — two different
      things. The deck on a phone opens on whatever comes first here, so
      the face is the card you meet. Scattered, x is what places it, and
      it has swapped places with the museum photo: the middle, rather
      than the left-hand end, where it read as the start of a queue.
    */
    id: "portrait",
    x: 43,
    y: 8,
    tilt: -3,
    w: 10,
    node: (
      <Photo
        src="/img/about/portrait.jpg"
        alt="Karima, in a dark jumper against a pale grey wall"
        ratio={2 / 3}
      />
    ),
  },
  {
    id: "run",
    x: 12,
    y: 2,
    tilt: -5,
    w: 9.5,
    node: (
      <Photo
        src="/img/about/half-marathon.jpg"
        alt="Karima at the finish of a half marathon, medal in hand"
        caption="Ran my 3rd half marathon"
        ratio={3 / 4}
      />
    ),
  },
  {
    id: "kyoto",
    x: 25,
    y: 16,
    tilt: 3,
    w: 12,
    node: (
      <Photo
        src="/img/about/tenryuji.jpg"
        alt="Karima under the wooden gate at Tenryu-ji in Kyoto"
        caption="Tenryu-ji, Kyoto"
        ratio={4 / 3}
      />
    ),
  },
  {
    id: "matcha",
    x: 54,
    y: 20,
    tilt: -3,
    /* The smallest thing in the pile: a mark rather than a picture, and
       it has nothing in it that needs the room. */
    w: 6.75,
    node: (
      <Soon
        src="/img/about/matcha.jpg"
        alt="The matcha app's mark, brushed in green"
        caption="Matcha app"
        /* Square, as the mark is drawn: cropped to a portrait card it
           would lose its own margins. */
        ratio={1}
      />
    ),
  },
  {
    id: "museum",
    x: 0,
    y: 12,
    tilt: -3,
    w: 9.5,
    node: (
      <Photo
        src="/img/about/museum.jpg"
        alt="A figure crossing a wide stone museum floor"
        caption="Wandering the museum"
        ratio={3 / 4}
      />
    ),
  },
  /* Square to the page: a pile of books is the one thing here that
     should not look tipped over. */
  { id: "books", x: 65, y: 15, tilt: 0, w: 10.5, node: <BookStack /> },
  {
    id: "speaker",
    x: 75,
    y: 1,
    tilt: -3,
    w: 9.5,
    node: (
      <Photo
        src="/img/about/speaker.jpg"
        alt="A speaker cabinet held in clamps on a workshop table"
        caption="Speaker-building workshop"
        ratio={3 / 4}
      />
    ),
  },
  {
    id: "gallery",
    x: 85,
    y: 13,
    tilt: 5,
    w: 10,
    node: (
      <Photo
        src="/img/about/gallery.jpg"
        alt="A gallery seen from above, vitrines and handwritten pages on the wall"
        caption="Gallery afternoon"
        ratio={3 / 4}
      />
    ),
  },
];

/**
 * About.
 *
 * The top of the page is a pile rather than a grid: photographs, the
 * library and what is coming, tilted and draggable. Underneath, held in
 * the middle of the page under the pile, the note — and then the ways to
 * reach her, which used to hang off the nav and belong on the page about
 * the person.
 */
export default function AboutSurface() {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Identity />
      </header>

      <Scatter items={ITEMS} />

      <div className={styles.main}>
        <h1 className={`${styles.title} display`}>Hey I&rsquo;m Karima!</h1>

        <div className={styles.body}>
          <p>
            I&rsquo;m a product designer who cares about craft, from how an
            experience flows to the small details that make it feel
            considered. I&rsquo;m drawn to products I believe in, and I want to
            keep growing by building things that feel meaningful to me and
            useful to others.
          </p>
          <p>
            Outside of design, you&rsquo;ll find me running, exploring new
            places, or noticing the little details in everyday spaces.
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
