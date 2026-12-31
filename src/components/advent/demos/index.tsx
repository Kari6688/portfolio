import type { ReactNode } from "react";
import { released } from "@/data/released";
import BillDoor from "./BillDoor";
import BillTile from "./BillTile";
import CatDoor from "./CatDoor";
import CatTile from "./CatTile";
import CoffeeMapBoard from "./CoffeeMapBoard";
import CoffeeMapTile from "./CoffeeMapTile";
import FooterDoor from "./FooterDoor";
import FooterTile from "./FooterTile";
import FrostDoor from "./FrostDoor";
import FrostTile from "./FrostTile";
import GiftDoor from "./GiftDoor";
import GiftTile from "./GiftTile";
import GlobeDoor from "./GlobeDoor";
import GlobeTile from "./GlobeTile";
import GravityDoor from "./GravityDoor";
import GravityTile from "./GravityTile";
import HeroDoor from "./HeroDoor";
import HeroTile from "./HeroTile";
import HandDoor from "./HandDoor";
import HandTile from "./HandTile";
import HelloDoor from "./HelloDoor";
import HelloTile from "./HelloTile";
import LetteringDoor from "./LetteringDoor";
import LetteringTile from "./LetteringTile";
import EchoesDoor from "./EchoesDoor";
import EchoesTile from "./EchoesTile";
import EchoesMindDoor from "./EchoesMindDoor";
import EchoesMindTile from "./EchoesMindTile";
import EchoesPhotoTile from "./EchoesPhotoTile";
import EchoesVoiceTile from "./EchoesVoiceTile";
import LearningsDoor from "./LearningsDoor";
import LearningsTile from "./LearningsTile";
import LibraryShelf from "./LibraryShelf";
import LampDoor from "./LampDoor";
import LampTile from "./LampTile";
import LibraryStack from "./LibraryStack";
import MarginsDoor from "./MarginsDoor";
import MarginsTile from "./MarginsTile";
import MuseumDoor from "./MuseumDoor";
import MuseumTile from "./MuseumTile";
import MuseumWaysDoor from "./MuseumWaysDoor";
import MuseumWaysTile from "./MuseumWaysTile";
import RecorderDoor from "./RecorderDoor";
import RecorderTile from "./RecorderTile";
import PostcardDoor from "./PostcardDoor";
import NewYearDoor from "./NewYearDoor";
import NewYearTile from "./NewYearTile";
import PostcardTile from "./PostcardTile";
import RippleDoor from "./RippleDoor";
import RippleTile from "./RippleTile";
import SearchDoor from "./SearchDoor";
import SearchTile from "./SearchTile";
import ShelfDoor from "./ShelfDoor";
import ShelfTile from "./ShelfTile";
import StampDoor from "./StampDoor";
import StampPrints from "./StampPrints";
import StitchDoor from "./StitchDoor";
import StitchTile from "./StitchTile";
import WishlistDoor from "./WishlistDoor";
import WishlistTile from "./WishlistTile";
import XmasStampDoor from "./XmasStampDoor";
import XmasStampTile from "./XmasStampTile";

/**
 * What is behind each door, by day.
 *
 * A day with no entry here is a day that is dated but not built, and the
 * wall reads this rather than a flag on the data — so "it exists" is
 * decided in one place and cannot disagree with itself.
 */
/* Partial, because most days do not have one yet — and an index into a
   plain Record is typed as always present, which would make every
   `demoFor(day) ? …` read to the compiler as a condition that cannot
   fail. */
export const demos: Partial<Record<number, () => ReactNode>> = {
  1: CoffeeMapBoard,
  2: LibraryShelf,
  3: StampDoor,
  4: LampDoor,
  /* 5 is the folding bill, also at /bill with its dials. The type
     playground that was day 5 is at /type, and the digital origami
     before it at /origami, each waiting for a day of its own, and so
     is "A number that arrives", in ./ArrivingNumber.tsx. */
  5: BillDoor,
  /* 6 is the search bar that reads ahead, also at /search with its
     dials. "A segmented control with one moving part", which was day
     6, waits for a day of its own. */
  6: SearchDoor,
  /* 7 is the pixel cat, also at /cat. The stamp you set yourself,
     which was day 7, moved to 15 to be polished before the letter; it
     stays shut until 15 is added to `released`. */
  7: CatDoor,
  /* 8 is the shelf of design resources, also at /shelf. "Point and
     stitch", which was planned for day 8, waits for a day of its own,
     and so does "Drag to reorder, without the jump". */
  8: ShelfDoor,
  /* 9 is the frosted window, also at /frost. "A switch that says
     what it did", which was day 9, waits for a day of its own, in
     ./SaidSwitch.tsx. */
  9: FrostDoor,
  /* 10 is text with its own pull, also at /gravity. It swapped with
     the koi pond, which was day 10, so it could open on the 10th. */
  10: GravityDoor,
  /* 11 is the field that ripples, also at /ripple. The pad you read
     by touch, which was day 11, came off the wall; it is still at
     /haptics. */
  11: RippleDoor,
  /* 12 is the snow globe you shake, also at /globe. The prompt you
     shape by hand, which was day 12, moved to 18; "Progress that
     admits it is stuck", which was day 18, waits for a day of its
     own, and so does "A date picker that reads as a sentence". The
     cracker you pull, in ./CrackerDoor.tsx and at /cracker, is parked
     and not on the wall. */
  12: GlobeDoor,
  /* 13 is the hero with ASCII koi, also at /hero with its dials. The
     koi pond that was day 13, in ./KoiDoor.tsx and at /koi, waits for
     a day of its own. "A tooltip that knows the edge" and "Search
     results that settle" each wait for one too. */
  13: HeroDoor,
  /* 14 is the gift guide, favourite things of 2026, also
     at /objects. The woodcut bench that was day 14, in ./WoodcutDoor.tsx
     and at /woodcut, waits for a day of its own; so does "A slider
     with detents", which was 14 before it. */
  14: GiftDoor,
  /* 15 is the wishlist for 2027, on day 14's page, also at /wishlist;
     its wishes are in src/data/wishlist.ts.
     The stamp you set yourself, which was day 15, waits for a day of
     its own at /postage, in ./PostageDoor.tsx; so does "An empty state
     that fills itself". */
  15: WishlistDoor,
  /* 16 is type you can sew, pixels or cross stitch, also at
     /lettering. The voice note you edit like text, which was day 16,
     is still at /voice and in ./VoiceDoor.tsx, waiting for a day of
     its own; so is "Multi-select that counts", which was 16 before. */
  16: LetteringDoor,
  /* 17 is cross stitch patterns, also at /stitch. The card that
     remembers, which was day 17, waits for a day of its own, in
     ./MemoryDoor.tsx and at /memory, and so does "A file drop that
     catches". */
  17: StitchDoor,
  /* 18 is a Christmas stamp of your own, also at /christmas-stamps.
     It was day 19 until lace you draw came off the wall; the lace is
     still at /lace, in ./LaceDoor.tsx, but it is not being made. "A
     prompt you shape by hand", which was day 18 before the lace, is
     at /shape. "A carousel you can throw", which was
     day 19, waits for a day of its own. */
  18: XmasStampDoor,
  /* 19 is the Christmas postcard, also at /postcard. "A checkbox that
     signs its name", which was day 20, waits for a day of its own. */
  19: PostcardDoor,
  /* 20 is the knowledge map, also at /knowledge. Days 21 to 24 grow
     the same map. "A field that waits to judge", which was day 21,
     waits for a day of its own. */
  20: EchoesDoor,
  21: EchoesDoor,
  /* 22 is ways to record, also at /recorder: tap, hold and lock on
     one recorder. Days 20 to 24 are one knowledge map built a day at a time, and day 23
     saves voice notes to it with this recorder. "A scrubber with a
     preview", which was day 23, waits for a day of its own. */
  22: RecorderDoor,
  /* 23 is voice notes in Echoes, recorded in the button itself, with a
     main point, transcript and categories: the live app, like 20 and
     21. The voice map it was (VoiceMapDoor, also at /knowledge) stays
     built. "A notification you can live with", which was day 24, waits
     for a day of its own. */
  23: EchoesDoor,
  /* 24 is the mind map in Echoes, the live app opened on it. "Feel two
     ideas connect", which was day 24, stays built in ./ConnectDoor.tsx
     and at /connect. "A thank-you that takes a bow", which was day 25, waits for a day
     of its own. */
  24: EchoesMindDoor,
  /* 25 is the ASCII footer, also at /footer with its dials. Built, and
     shut until Karima picks one of its pictures. "A table that
     keeps its bearings", which was day 25, waits for a day of its own. */
  25: FooterDoor,
  /* 26 is Art Corner, the museum in Echoes, on the Art Institute of
     Chicago's API. "Swipe to delete, with a way back", which was day
     26, waits for a day of its own. */
  26: MuseumDoor,
  /* 27 is the two ways to explore Art Corner, its timeline and its
     colour spectrum. "A filter that shows its work", which was day 27,
     waits for a day of its own. */
  27: MuseumWaysDoor,
  /* 28 is a cover letter you can play with, also at /hello, which is
     where the links that get sent go. "A save that already happened",
     which was day 28, waits for a day of its own. */
  28: HelloDoor,
  /* 29 is a typeface from Karima's handwriting, also at /handwriting,
     cut from a sheet of pencil words by scripts/handwriting. "A way back
     that lands where you left", which was day 29, waits for a day of its
     own. */
  29: HandDoor,
  /* 30 is margins you can write in, also at /margins, and in the case
     studies from the 30th (src/components/margins/open.ts). Her own
     notes are drafts, and hidden until she writes them. The widget for two,
     which was day 30, is at /friend and in ./FriendDoor.tsx, waiting for
     a day of its own; so is "A prompt you shape by hand", at /shape and
     in ./ShapeDoor.tsx. */
  30: MarginsDoor,
  /* 31 is the learnings page, also at /learnings. Built, and shut until
     Karima's own takeaways are in it and it is added to `released`.
     "Thirty-one, played back", which was day 31, waits for a day of its
     own; the strip of days here is what is left of it. */
  31: LearningsDoor,
  /* the bonus after the thirty-one: the New Year postcard, also at
     /new-year */
  32: NewYearDoor,
};

/**
 * What a tile shows, where that is not the whole thing.
 *
 * Most of these are small enough to run in a tile. One is not: the
 * coffee board lays itself out against the width of the window, so in a
 * 260px box it would draw the wide version into a quarter of the room.
 * A day with no entry here shows its demo, which is the usual case.
 */
export const previews: Partial<Record<number, () => ReactNode>> = {
  1: CoffeeMapTile,
  2: LibraryStack,
  3: StampPrints,
  4: LampTile,
  5: BillTile,
  6: SearchTile,
  7: CatTile,
  8: ShelfTile,
  9: FrostTile,
  10: GravityTile,
  11: RippleTile,
  12: GlobeTile,
  13: HeroTile,
  14: GiftTile,
  15: WishlistTile,
  16: LetteringTile,
  17: StitchTile,
  18: XmasStampTile,
  19: PostcardTile,
  20: EchoesTile,
  21: EchoesPhotoTile,
  22: RecorderTile,
  23: EchoesVoiceTile,
  24: EchoesMindTile,
  25: FooterTile,
  26: MuseumTile,
  27: MuseumWaysTile,
  28: HelloTile,
  29: HandTile,
  30: MarginsTile,
  31: LearningsTile,
  32: NewYearTile,
};

/* The days that are open are listed in src/data/released.ts, on their own
   so the learnings log can read them without loading every demo. */
export { released };

export const isReleased = (day: number) => released.has(day) && !!demos[day];

export const demoFor = (day: number) =>
  isReleased(day) ? (demos[day] ?? null) : null;
export const previewFor = (day: number) =>
  isReleased(day) ? (previews[day] ?? demos[day] ?? null) : null;

/** How many are out, which the wall is honest about. */
export const builtCount = Object.keys(demos).filter((d) =>
  isReleased(Number(d)),
).length;
