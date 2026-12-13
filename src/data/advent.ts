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
    kind: "Gesture",
    title: "A gift guide you unwrap",
    premise:
      "Favourite things of 2026, worth giving, as eight parcels on a table. Each tag says who it is for before it says what it is. Pick one up and pull the loose end of the string: the bow draws tight, gives, and slides off the way you pulled, and the paper falls open corner by corner, last fold first, onto the thing and a line on why it made the list. Put it back and it stays open, there and the next time you come.",
  },
  {
    day: 15,
    kind: "Gesture",
    title: "A wishlist you mark up by hand",
    premise:
      "A pad with three sheets for 2027: things to keep, things to do, books to read. Mark it the way you would with a pen. Tap a wish and the pen goes round it, for the ones wanted most. Draw a line through one when it comes true and the pen follows your finger as far as it goes; lift off early and the line lifts with it, so crossing off is a decision rather than a slip. Write your own at the bottom of a sheet. The pad keeps it all, in this browser, for next year.",
  },
  {
    day: 16,
    kind: "Controls",
    title: "Type you can sew",
    premise:
      "A pixel face and a cross-stitch alphabet are the same idea in two materials: a letter drawn in squares. Type a line and it is set in one face, seven squares tall, either lit on a screen or sewn into aida, and switching between them goes square by square in the order a hand would sew. New letters are stitched in cross by cross with the needle still in the thread. And the face is yours: tap a square of any letter to redraw it, and every other one of that letter changes with it.",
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
    kind: "Gesture",
    title: "Lace you draw",
    premise:
      "Lace is mostly holes, and every hole is held open by threads twisted round a pin. Here the pins are already set out, a round pricking, and your finger stands in for the bobbins. Draw across it and the ground is worked behind you, pair by pair, pin to pin, repeated round the doily as if it had been folded and cut. The line you drew becomes the gimp, the heavy cord that outlines a motif. Close a loop and it fills with cloth stitch; reach the edge and it finishes itself in scallops.",
  },
  {
    day: 19,
    kind: "Controls",
    title: "A Christmas stamp of your own",
    premise:
      "A stamp press with Christmas in the drawer: a robin on a branch, a fir with its garland, a reindeer, holly, a bauble, a gingerbread man mid-run, a snowflake and a cottage with its windows lit. Pick one, pick an ink, and type your own words along the bottom, which are set into the plate as you type and printed when you are done. Then bring the postmark down across the corner, dated today, and it looks like it has been somewhere.",
  },
  {
    day: 20,
    kind: "Controls",
    title: "A Christmas postcard",
    premise:
      "What if a card were made rather than picked? Choose the picture on the front, or use a photo of your own, and press a stamp on it that you can push into whichever corner you like. Turn it over to write the message and cross-stitch a little patch of aida beside it, square by square under your finger, or sew out a heart, a tree or a star. Then send it: it turns on its side, drops into an envelope, the flap folds over and it turns round to show who it is for.",
  },
  {
    day: 21,
    kind: "Layout",
    title: "A map for what you save",
    premise:
      "What if the links and quotes you save had one place to land? Paste a link or a quote, give it a title if you like, and it becomes a card on a canvas you can drag anywhere and open from. Bring two cards close and what they share surfaces between them: a thread drawn from each side, the idea they have in common written on it, and the words lit in both. Things saved months apart, about pottery and note-taking and attention, turn out to be talking about the same thing.",
  },
  {
    day: 22,
    kind: "Layout",
    title: "A photo on the map",
    premise:
      "What if I could save something I noticed in the real world? Take a photo or pick one, give it a few words, and it lands on the same canvas as the links and quotes. A book cover can say “read this next”; a shop sign can sit beside an article about lettering. Tap the picture and it grows out of its card to full size, then goes back into it.",
  },
  {
    day: 23,
    kind: "Feedback",
    title: "A recorder you can see listening",
    premise:
      "What if I could tell at a glance that the app was picking up my voice? One recorder with four faces, all live at once: tape, the wave itself, a ring round the button, and a single dot for a corner of a toolbar. Each keeps silence flat and grey, so the moment your voice comes through it turns red, and says so in words beside the clock. Pause and everything goes still and the time blinks; stop and the take turns blue, ready to play back and scrub through.",
  },
  {
    day: 24,
    kind: "Feedback",
    title: "Thoughts you say out loud",
    premise:
      "What if a thought I say out loud could become a card I can build on? The map from day 21 gets a microphone. Record a short thought with yesterday's recorder and the words come up as you speak; stop, fix whatever it misheard, and save. The card leads with the first line, and opens to the rest and to your own voice saying it. Its words join the map like any other card's, so an idea said in passing finds the quote it was half-remembering.",
  },
  {
    day: 25,
    kind: "Feedback",
    title: "Feel two ideas connect",
    premise:
      "What if you could feel two ideas connect? A photo of a book, a line from it, a thought said out loud on the way home. Pull a thread from one card's dot to another and a pulse runs down the line, with a soft knock as you let go and a firm one as it lands. Tap a card and it fires down every line it has, and on from each card it reaches, fainter each ring out, like a neuron passing a signal along. Every gesture has its own buzz.",
  },
  {
    day: 26,
    kind: "Layout",
    title: "A table that keeps its bearings",
    premise:
      "Scroll a wide table and the first thing you lose is which column you are in, then which row. The header and the first column stay where they are, and the cell under the pointer says both out loud — so a number in the middle of a big grid is never a number without a name.",
  },
  {
    day: 27,
    kind: "Gesture",
    title: "Swipe to delete, with a way back",
    premise:
      "A row that vanishes under the thumb is a mistake waiting to happen on a bus. The swipe uncovers the action rather than performing it, the second press is the one that counts, and what goes stays recoverable for as long as the row is still warm.",
  },
  {
    day: 28,
    kind: "Controls",
    title: "A filter that shows its work",
    premise:
      "Four dropdowns and a search box can hold a state nobody can read back. What is applied comes out as chips you can take off one at a time, and the line beside them says how much of the list you are actually looking at.",
  },
  {
    day: 29,
    kind: "Feedback",
    title: "A save that already happened",
    premise:
      "Waiting on a round trip to colour a star is making someone watch your network. The change lands at once and reconciles quietly; if the server disagrees it comes back, says so, and leaves the retry where the click was.",
  },
  {
    day: 30,
    kind: "Layout",
    title: "A way back that lands where you left",
    premise:
      "Returning to a long list and arriving at the top loses your place twice: once for the scroll and once for the thing you had just read. The position is kept, the row you came from is marked for a moment, and neither is announced.",
  },
  {
    day: 31,
    kind: "Feedback",
    title: "Thirty-one, played back",
    premise:
      "The last door, on the last day. The wall folds in on itself and runs the whole month at once, small and in order. The argument all December was that none of these is worth a paragraph on its own and that all of them together are; this is that sentence said in one go.",
  },
];

export const doorFor = (day: number) => doors.find((d) => d.day === day);

/**
 * How many doors there are, and the number of the last one.
 *
 * Read off the list rather than written down beside it. The wall counts
 * what is left to come with one and steps to the end with the other,
 * and a month that grew from twenty-five days to thirty-one should not
 * need either of them found and changed by hand.
 */
export const dayCount = doors.length;
export const lastDay = doors[doors.length - 1].day;

/**
 * Midnight on the day it opens, in whoever is reading's own time.
 *
 * Local and not UTC, deliberately: an advent calendar opens when it is
 * that day where you are, and a reader in Auckland being shown a shut
 * door on the morning of the second would be right to think it broken.
 */
export const opensAt = (day: number) =>
  new Date(ADVENT_YEAR, ADVENT_MONTH - 1, day).getTime();

/** The date on a shut tile, for anything more than a day out. */
export const openDate = (day: number) =>
  new Date(ADVENT_YEAR, ADVENT_MONTH - 1, day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
  });
