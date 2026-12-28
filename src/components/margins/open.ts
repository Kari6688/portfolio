import { opensAt } from "@/data/advent";

/**
 * What readers can see, in one place.
 *
 * Karima's call (28 December): the margins open to visitors on the 30th,
 * on the case studies as well as the wall, and the notes in `notes.ts`
 * stay hidden until they are in her own words. Adding ?margins to
 * /margins or to any /work page shows everything, for looking.
 */

/** The margins on the live case studies, from the day the tile opens. */
export const caseStudiesOpen = () => Date.now() >= opensAt(30);

/** Karima's own notes, in blue. */
export const HER_NOTES_OPEN = false;

export const previewing = () =>
  new URLSearchParams(window.location.search).has("margins");
