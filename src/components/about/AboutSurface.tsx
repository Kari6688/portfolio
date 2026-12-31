import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import BookStack from "./BookStack";
import Scatter, { type ScatterItem } from "./Scatter";
import styles from "./about.module.css";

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
  tag,
  ratio,
}: {
  src: string;
  alt: string;
  /* Optional: the portrait carries none. A caption tells you what you
     are looking at, and a face does not need telling. */
  caption?: string;
  /* Pinned to the card and always on, where a caption waits under the
     pointer. One thing in the pile needs pointing at rather than
     labelling. */
  tag?: string;
  ratio: number;
}) {
  const card = (
    <span className={styles.photo} style={{ ["--ratio" as string]: String(ratio) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} draggable={false} loading="lazy" />
      {caption ? (
        <span className={`${styles.caption} bit`}>{caption}</span>
      ) : null}
    </span>
  );

  /* The tag hangs off the corner, and the card clips to its own rounded
     edge — so the tag cannot live inside it. */
  if (!tag) return card;
  return (
    <span className={styles.tagged}>
      {card}
      <span className={`${styles.tag} bit`}>{tag}</span>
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

/*
  Where everything lies, read off the arrangement Karima sent.

  Measured rather than eyeballed: her screenshot is 2,245px of band at
  that scale, so every card's unrotated top-left corner, taken out of
  its rotated bounding box, converts straight into the percentages
  below. The pile fills the band exactly — the gallery's right edge
  lands on 100% — which is why the band's own ratio and its right-hand
  margin changed with it.

  The Tenryu-ji photograph is not in that arrangement, so it is not in
  the pile. It is kept here, commented, because taking a photograph off
  the page is her call and not mine: put the block back and it rejoins
  the pile.
*/
const items = (books: string[]): ScatterItem[] => [
  {
    /*
      First in the array and in the middle of the band — two different
      things. The deck on a phone opens on whatever comes first here, so
      the face is the card you meet. Scattered, x is what places it.
    */
    id: "portrait",
    x: 29.2,
    y: 11.9,
    tilt: -1,
    w: 21,
    /* Over the run and the matcha mark it overlaps, where being first in
       this array would otherwise put it under both. */
    lift: 5,
    node: (
      <Photo
        src="/img/about/portrait.jpg"
        alt="Karima, in a dark jumper against a pale grey wall"
        tag="That’s me!"
        ratio={2 / 3}
      />
    ),
  },
  {
    id: "run",
    x: 10.5,
    y: 1.5,
    tilt: -4,
    w: 20.2,
    node: (
      <Photo
        src="/img/about/half-marathon.jpg"
        alt="Karima at the finish of a half marathon, medal in hand"
        caption="Ran my 3rd half marathon"
        ratio={3 / 4}
      />
    ),
  },
  /*
  {
    id: "kyoto",
    x: 27,
    y: 0,
    tilt: 3,
    w: 19.8,
    node: (
      <Photo
        src="/img/about/tenryuji.jpg"
        alt="Karima under the wooden gate at Tenryu-ji in Kyoto"
        caption="Tenryu-ji, Kyoto"
        ratio={4 / 3}
      />
    ),
  },
  */
  {
    id: "matcha",
    x: 44.5,
    y: 0,
    tilt: 4,
    /* The smallest thing in the pile: a mark rather than a picture, and
       it has nothing in it that needs the room. */
    w: 14.7,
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
    y: 34.5,
    tilt: -8,
    w: 20.7,
    node: (
      <Photo
        src="/img/about/museum.jpg"
        alt="Stone spheres on the lawn outside the Louisiana Museum of Modern Art, with the glass gallery behind the trees"
        caption="Louisiana Museum in Copenhagen"
        ratio={3 / 4}
      />
    ),
  },
  {
    id: "speaker",
    x: 61.7,
    y: 1.7,
    tilt: 3,
    w: 20.2,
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
    x: 78.4,
    y: 39.3,
    tilt: 6,
    w: 21.6,
    node: (
      <Photo
        src="/img/about/gallery.jpg"
        alt="The MoMA PS1 book fair seen from above: vitrines of printed matter with people around them, and handwritten pages pinned up the wall behind."
        caption="MoMA PS1 NYC book fair"
        ratio={3 / 4}
      />
    ),
  },
  /*
    Square to the page: a pile of books is the one thing here that should
    not look tipped over.

    Last, so it lies over the gallery photograph rather than under it —
    its count sits in the overlap and was being read through the corner
    of a picture.
  */
  { id: "books", x: 55.4, y: 66.4, tilt: 0, w: 21.6, lift: 6, node: <BookStack slugs={books} /> },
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
export default function AboutSurface({ books }: { books: string[] }) {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Identity />
      </header>

      <Scatter items={items(books)} />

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

        {/* Under the paragraphs rather than down at the foot of the
            window: on this page the text is the whole of the page, and
            the thing to do when you have read it is get in touch. */}
        <SiteFooter />
      </div>

      <div className={styles.footer}>
        <NavBar active="about" />
      </div>
    </div>
  );
}
