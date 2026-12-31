/**
 * Thirty-one interactions, one a day through December.
 *
 * An advent calendar of small things: a toggle, a stepper, an undo — the
 * parts of an interface everyone has used a hundred times and nobody has
 * had to think about, built once each, properly, with the thinking shown.
 *
 * Each entry is a tile on the wall. `title` is what it is and `premise`
 * is the problem it is about, which is the part worth reading before the
 * thing itself. Whether one exists yet is not written here: it is
 * whether a demo is registered for that day, which is one fact in one
 * place rather than two that can disagree.
 *
 * The dates are a gate again. A day is shut until midnight on it, and a
 * shut tile says when it opens rather than pretending to be nothing —
 * past a day away as a date, inside a day as a clock running down. That
 * is the whole of what an advent calendar is, and the page is still one
 * link: everything is on it, and what is shut is shut in public.
 */
import { MUSEUM_URL } from "@/lib/echoes";

export type Kind = "Controls" | "Feedback" | "Gesture" | "Layout";

export const kinds: Kind[] = ["Controls", "Feedback", "Gesture", "Layout"];

export type Door = {
  day: number;
  title: string;
  premise: string;
  /**
   * What kind of problem it is, which is what the wall filters on.
   *
   * Four, because four is the most a row of chips can hold before it
   * stops being a glance — and because every one of the thirty-one
   * falls into one of them without being pushed.
   */
  kind: Kind;
  /** An extra after the last day: on the wall, and not counted in the month. */
  bonus?: boolean;
  /**
   * Where the day itself is, when that is a site of its own. Its tile is
   * a preview that opens it in a new tab, and a link to the day goes
   * straight there.
   */
  href?: string;
};

/** December 2026: the month they are dated to. */
export const ADVENT_YEAR = 2026;
export const ADVENT_MONTH = 12;

export const doors: Door[] = [
  {
    day: 1,
    kind: "Layout",
    title: "A map that stays a map",
    premise:
      "Pointing at a pin names it where it is; opening one puts the photo and the line about it beside the map rather than over it, so nothing you were reading the map for is ever covered by what you asked it. A shop past the edge is not dropped either — it sits on the nearest border with an arrow pointing the way, the way a paper map says the good place is further up the road.",
  },
  {
    day: 2,
    kind: "Gesture",
    title: "A shelf that becomes a stack",
    premise:
      "On a wide screen the books stand on a shelf, spines out, and one opens to its cover and a line about it. Nine spines will not fit across a phone, so there they come off the shelf and lie in a stack on the table, and every one of them is a body with weight and grip. Drag one and it comes with your finger; tap one and it is pulled out sideways, and if it was near the bottom, whatever was lying on it loses its footing and comes down. Tidy up puts them back.",
  },
  {
    day: 3,
    kind: "Gesture",
    title: "A stamp that runs out of ink",
    premise:
      "Four station stamps, a pad and a book. Ink loads on the pad and leaves on the page, about two thirds of what is left each press, so the first print is solid, the second broken and the third a ghost — paler as holes in the ink, not as a lower opacity, because that is what a dry stamp does.",
  },
  {
    day: 4,
    kind: "Feedback",
    title: "Ten lamps, switched on",
    premise:
      "Light is feedback before it is decoration: switch a lamp on and the room answers. Ten lamps that changed what a lamp looks like, from the Bauhaus table lamp to Zettel’z, each in a dark room of its own. Turn one on and the room comes back, and with it who made the lamp and why it mattered.",
  },
  {
    day: 5,
    kind: "Gesture",
    title: "A bill you can fold",
    premise:
      "A sheet of glass with a linocut etched into it, the size and curl of a bill out of a wallet. Take hold of it anywhere: it bends after your hand, a corner folds over and creases, and when you let go it eases itself flat and floats back. Nothing about folding is written down; the sheet is cloth whose springs will not stretch.",
  },
  {
    day: 6,
    kind: "Feedback",
    title: "A search bar that reads ahead",
    premise:
      "In an agent's prompt bar you find out what it understood only after you send. This one reads along: a word that points at a file or a skill lights up and the thing itself comes up on the bar's edge. Stop halfway and it offers a few ways the sentence could end, each with its reason (the review is Monday, Dana asked for slides) and the one thing you didn't name but will need. Send it, and it makes them in the order they depend on each other, showing each as it is done.",
  },
  {
    day: 7,
    kind: "Feedback",
    title: "A small black cat",
    premise:
      "Poke him and he answers, in a line at the top. Feed him and he eats. Leave him alone and he falls asleep; keep poking and he stops finding it funny. The same press gets a different answer depending on what came before it, which is what makes a thing feel like someone is there: a mood is feedback with a memory.",
  },
  {
    day: 8,
    kind: "Layout",
    title: "A shelf of things worth keeping",
    premise:
      "Bookmarks pile up in a browser and stop being findable the week after. This is the shelf they go on instead: design resources in folders inside folders, each with a few words on what it is and its own logo in colour. Open and shut folders, or all of them at once; tap the search icon and it opens into the field; drag the list wider when the names need it. With a pointer, a link shows itself beside the list before you go.",
  },
  {
    day: 9,
    kind: "Gesture",
    title: "A frosted window",
    premise:
      "A window over New York in a snowfall, fogged over, the city outside only smudges of light and colour with the snow moving behind them. Wipe it with a finger, or a pressed mouse, and the street comes through sharp, snow coming down all over it. Water gathers in beads along the sides of a wipe, and a long wipe leaves enough to run. Leave it, and the fog comes back the way it does on real glass, in from the edges first, then the middle, until you would have to wipe it again.",
  },
  {
    day: 10,
    kind: "Gesture",
    title: "Text with its own pull",
    premise:
      "What if text had gravity, and what else could a cursor do to it? Seven ways for a cursor and text to meet, on one sheet. Words pull the cursor in and catch it; letters scatter, swell under a lens, sweep up like filings or ripple like water. A paragraph parts round a toolbar, and a word answers in the margin as you hover it.",
  },
  {
    day: 11,
    kind: "Gesture",
    title: "A field that ripples",
    premise:
      "What if a page answered a tap the way water does? A field of dots, at rest until you touch it: tap anywhere and a ring travels out, pushing everything it passes and fading as it goes. Make the field squares, lines, dust or ASCII, and the same wave reads differently in each. Then take it with you: the code for whatever you picked, as one HTML file or one React component, with nothing to install.",
  },
  {
    day: 12,
    kind: "Gesture",
    title: "A snow globe you shake",
    premise:
      "Two spotted fawns, nose to nose on a drift of snow, under glass on a black base. Grab the globe and shake it, or shake your phone, and the water lags behind the glass the way real water does: the snow lifts off the drift and swirls round, faster the harder you shook, then slows, drifts down and settles on the snow again, big flakes first. Leave it be and everything goes still.",
  },
  {
    day: 13,
    kind: "Gesture",
    title: "Koi in the hero",
    premise:
      "What if the top of a page were a pond? A soft wash of colour with koi drawn in type swimming through it, each one a string of characters that bends along the way it has swum, tail beating. They keep out of each other's way, and if two do touch, a ring opens where they met and they part. Tap a fish and it darts off; tap the water near them and they come over to see what it was. With a mouse, a trail of characters follows the pointer.",
  },
  {
    day: 14,
    kind: "Layout",
    title: "The small things",
    premise:
      "Favorite objects from 2026, set like a curated shop: each a picture with its name under it. A search, category tabs and a sort are the only furniture. Open one and it comes forward with its brand, its name and where to get it.",
  },
  {
    day: 15,
    kind: "Layout",
    title: "Wishlist",
    premise:
      "The other half of the small things: a wishlist for 2027, set on the same page. The things I want next, each a picture with its name under it, with the same search, tabs and sort. Open one and it comes forward with its brand, its name and where to find it; the top bar links back to what I loved this year.",
  },
  {
    day: 16,
    kind: "Controls",
    title: "Type you can sew",
    premise:
      "A pixel face and a cross-stitch alphabet are the same idea in two materials: a letter drawn in squares. Type a line and it is set in one face, seven squares tall, either lit on a screen or sewn into aida, and switching between them goes square by square in the order a hand would sew. New letters are stitched in cross by cross with the needle still in the thread. And the face is yours: tap a square of any letter to redraw it, again to make it a half stitch, and every other one of that letter changes with it.",
  },
  {
    day: 17,
    kind: "Controls",
    title: "Cross stitch patterns",
    premise:
      "A square of Aida and eleven skeins. Drag across the cloth and each square you pass gets a cross, made the way a hand makes one: the under leg, then the top leg over it, every top leg leaning the same way. Start a drag on a stitch of the thread you are holding and it unpicks instead, and mirror it two, four or eight ways and a snowflake makes itself. Turn it over and the same piece is a printed chart, a symbol to each colour, a heavier line every ten and arrows on the middle, with a key of how many stitches and skeins of each and how big it comes out on 14-count.",
  },
  {
    day: 18,
    kind: "Controls",
    title: "A Christmas stamp of your own",
    premise:
      "A stamp press with Christmas in the drawer: a robin on a branch, a fir with its garland, a reindeer, holly, a bauble, a gingerbread man mid-run, a snowflake and a cottage with its windows lit. Pick one, pick an ink, and type your own words along the bottom, which are set into the plate as you type and printed when you are done. Then pull a corner and peel it off the sheet like a sticker, and stick it down wherever you like.",
  },
  {
    day: 19,
    kind: "Controls",
    title: "A Christmas postcard",
    premise:
      "What if a card were made rather than picked? Choose the picture on the front, or use a photo of your own, then peel a stamp out of the pack and press it on wherever you like, sized and turned by hand. The greeting is sewn or lit in pixels, and the stamp and the cross stitch on the back can be remade from scratch. Then send it: it drops into an envelope, the flap folds over and it turns round to show who it is for.",
  },
  {
    day: 20,
    kind: "Layout",
    title: "A place for the links you save",
    premise:
      "What if every link I meant to come back to had one place to land? It grew into an app of its own, Echoes. Paste a link and it becomes a card that reads the page for you: its picture, a line about it and the site it came from. It starts with the ninety-five sites on my inspiration shelf, tagged by what they are, and a search that finds them by name or by tag.",
  },
  {
    day: 21,
    kind: "Layout",
    title: "Images in Echoes",
    premise:
      "What if the things I notice in the real world could sit beside the links I save? Echoes learns to keep images. Take a photo or pick one on your phone, or paste or drag one in on a laptop, give it a few words, and it joins the library as a card of its own, with its own tab. A book cover can say “read this next”; a shop sign can sit beside an article about lettering.",
  },
  {
    day: 22,
    kind: "Feedback",
    title: "Ways to record",
    premise:
      "What if I could tell at a glance that the app was picking up my voice? Part of it is the screen and part of it is the hand. Three ways to work one recorder: tap, with four ways of showing it hears you; hold, like a walkie-talkie, dragging away to throw it out; and hold, then slide up onto a lock to go hands-free.",
  },
  {
    day: 23,
    kind: "Feedback",
    title: "Voice notes in Echoes",
    premise:
      "What if I could say a thought out loud and find it later, already sorted? Echoes gets a record button that is the recorder: tap it and it fills with your voice as you talk, tap again and the note is saved. It writes down what you said and picks out the main point, with the full transcript folded underneath. Every note can go in a category, Ideas, To do or Journal to start, renamed or added to as you like.",
  },
  {
    day: 24,
    kind: "Layout",
    title: "A mind map in Echoes",
    premise:
      "What if the things I save could find each other? Echoes gets a second way to look at the library: a map that lays itself out. Every tag is a hub, each card is pulled in by its tags, and one with two tags settles between them, which is where unrelated things meet. Drag a card and it stays where you put it, drag a hub to move it, or shuffle and let it all find its place again.",
  },
  {
    day: 25,
    kind: "Feedback",
    title: "A footer with a view",
    premise:
      "What if the end of the page were somewhere you had been? My own photos, red rock and boulders and an observatory at sunset, set entirely in type. At night the stars come out over them, and a tap on the sky brings one down. The characters lean toward your pointer as it passes and keep a little of its colour for a moment after. Switch between five places, and between day, night and blueprint.",
  },
  {
    day: 26,
    kind: "Layout",
    title: "An art corner in Echoes",
    href: MUSEUM_URL,
    premise:
      "What if I could wander a museum from my desk? Art Corner opens the Art Institute of Chicago's public collection, tens of thousands of works, live from its API. Search it in plain words, narrow it down by artist, place or period, or let it pick something for you. Keep the ones you like and they join your library in Echoes, beside the links and quotes.",
  },
  {
    day: 27,
    kind: "Gesture",
    title: "A timeline and a spectrum",
    href: `${MUSEUM_URL}/museum/timeline`,
    premise:
      "What if a museum could be walked by year, or by colour? Two ways into Art Corner. The timeline scrolls sideways, with each movement a strip of one of its own paintings, laid over the years most of its works here were made. The spectrum is the whole collection sorted by main colour: slide along it and the works change, and so does the wall they hang on.",
  },
  {
    day: 28,
    kind: "Gesture",
    title: "A cover letter you can play with",
    premise:
      "What if a cover letter were a card? It starts as a black card with my initials up the side of it. It is foil, so it catches the light as it tips. Drag it round or tap it and it turns over to a hello, by name, and who I am: skills, experience, and a drawer of projects that each lead to the whole story. Put a company's name in the link and the card greets them.",
  },
  {
    day: 29,
    kind: "Controls",
    title: "Handtype",
    premise:
      "What if this site could write in my own hand? I drew every letter with the stroke that leads to the next, so they join up as you type. The grain of the pencil is in the letters too, and each one is written out along the path the pencil took.",
  },
  {
    day: 30,
    kind: "Layout",
    title: "Margins you can write in",
    premise:
      "What if a portfolio had margins you could write in? Pick up the pencil at the bottom of the page, choose a colour, and draw straight on a case study, or click anywhere and type in my handwriting. Select a line and you can underline it, circle it or bracket it, with a note in the margin beside it. Your notes stay in your browser until you choose to send them to me.",
  },
  {
    day: 31,
    kind: "Layout",
    title: "A place for what I learned",
    premise:
      "What if a portfolio kept what it taught you? Every change since September, on one page: a strip with a bar for each day, taller the more that shipped, and a log under it that follows your finger as you drag along. Beside it, the things worth going back to: docs, agent skills, interactions, sites and the people who inspire me.",
  },
  /* One more, after the thirty-one: it has a tile at the end of the wall
     but is not one of the days, so nothing counts it as one. */
  {
    day: 32,
    bonus: true,
    kind: "Controls",
    title: "A New Year postcard",
    premise:
      "The Christmas postcard, at midnight. Pick a picture with fireworks over it, stamp it with a clock, a mirror ball or the year itself, and cross-stitch a firework on the back. Send it, and it goes into a midnight blue envelope sealed in gold.",
  },
];

export const doorFor = (day: number) => doors.find((d) => d.day === day);

/**
 * How many days there are, and the number of the last tile, which may be
 * a bonus after them.
 *
 * Read off the list rather than written down beside it. The wall counts
 * what is left to come with one and steps to the end with the other,
 * and a month that grew from twenty-five days to thirty-one should not
 * need either of them found and changed by hand.
 */
export const dayCount = doors.filter((d) => !d.bonus).length;
export const lastDay = doors[doors.length - 1].day;

/** "7 of 31" for a day, and "Bonus" for one past the end of them. */
export const placeOf = (d: Door) => (d.bonus ? "Bonus" : `${d.day} of ${dayCount}`);

/* A bonus opens with the last day of the month. */
const dateOf = (day: number) => new Date(ADVENT_YEAR, ADVENT_MONTH - 1, Math.min(day, dayCount));

/**
 * Midnight on the day it opens, in whoever is reading's own time.
 *
 * Local and not UTC, deliberately: an advent calendar opens when it is
 * that day where you are, and a reader in Auckland being shown a shut
 * door on the morning of the second would be right to think it broken.
 */
export const opensAt = (day: number) =>
  dateOf(day).getTime();

/** The date on a shut tile, for anything more than a day out. */
export const openDate = (day: number) =>
  dateOf(day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
  });
