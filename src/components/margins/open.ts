/**
 * What readers can see, in one place.
 *
 * Both are shut until Karima says so: the notes in `notes.ts` are drafts
 * written for her from what the case studies already say, and nothing is
 * published in her voice before she has read it. Adding ?margins to
 * /margins or to any /work page shows everything, for looking.
 */

/** The margins on the live case studies. */
export const CASE_STUDIES_OPEN = false;

/** Karima's own notes, in blue. */
export const HER_NOTES_OPEN = false;

export const previewing = () =>
  new URLSearchParams(window.location.search).has("margins");
