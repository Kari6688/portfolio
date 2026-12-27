/**
 * Echoes, the quote, link, photo and voice library, lives in its own app
 * now (the Kari6688/echoes repo). It grew out of advent days 21 to 25,
 * which stay here as they were.
 *
 * Change the address here and everything that points at it follows:
 * the /knowledge redirect, the Echoes tab beside Notes and Writing, and
 * the Keep button on a note.
 */
export const ECHOES_URL = "https://echoes-xyz.vercel.app";

/** Echoes opened on its mind map. */
export const MIND_MAP_URL = `${ECHOES_URL}/?view=mind`;

/** The museum in Echoes. On an address of its own because the Art Institute refuses its pictures to vercel.app. */
export const MUSEUM_URL = "https://museum.karidesign.studio";

/** The Echoes save link: a link on its own is saved straight away; words open its composer, filled in. */
export function echoesSaveLink(p: { text: string; url?: string; source?: string; title?: string }): string {
  const q = new URLSearchParams();
  q.set("text", p.text);
  if (p.url) q.set("url", p.url);
  if (p.source) q.set("source", p.source);
  if (p.title) q.set("title", p.title);
  return `${ECHOES_URL}/?${q}`;
}
