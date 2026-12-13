/**
 * Day 15 — Karima's wishlist for 2027.
 *
 * PLACEHOLDERS. Every line below is a stand-in to be swapped for the
 * real list: change `text` and `note` freely. Keep each `id` unique and
 * do not reuse an old one for a different wish, because a visitor's
 * circles and crossings-off are kept in their browser against the id.
 *
 * `note` is the small grey aside after the wish (who, where, how much);
 * leave it out for none. Six or seven to a sheet fills the page; more
 * than that scrolls.
 */

export type Wish = { id: string; text: string; note?: string };

export type WishSheet = {
  id: "things" | "do" | "read";
  /** The word on the tab. */
  tab: string;
  /** The heading on the sheet. */
  title: string;
  wishes: Wish[];
};

export const wishlistYear = 2027;

export const wishSheets: WishSheet[] = [
  {
    id: "things",
    tab: "Things",
    title: "Things to keep",
    wishes: [
      { id: "t-camera", text: "A small film camera", note: "point and shoot" },
      { id: "t-pen", text: "A fountain pen that is mine", note: "fine nib" },
      { id: "t-riso", text: "A riso print of the koi", note: "two colours" },
      { id: "t-chair", text: "A reading chair by the window" },
      { id: "t-linen", text: "Linen sketchbooks", note: "a stack of them" },
      { id: "t-plant", text: "A fig tree that survives winter" },
    ],
  },
  {
    id: "do",
    tab: "To do",
    title: "Things to do",
    wishes: [
      { id: "d-kyoto", text: "Kyoto in the autumn" },
      { id: "d-letterpress", text: "A letterpress workshop", note: "a weekend" },
      { id: "d-stitch", text: "Learn cross stitch properly" },
      { id: "d-aurora", text: "See the northern lights" },
      { id: "d-cabin", text: "A week in a cabin, no screens" },
      { id: "d-swim", text: "Swim in the sea in March" },
    ],
  },
  {
    id: "read",
    tab: "To read",
    title: "Books to read",
    wishes: [
      { id: "r-pattern", text: "A Pattern Language", note: "Alexander" },
      { id: "r-ways", text: "Ways of Seeing", note: "Berger" },
      { id: "r-shape", text: "The Shape of Design", note: "Chimero" },
      { id: "r-sweetgrass", text: "Braiding Sweetgrass", note: "Kimmerer" },
      { id: "r-tomorrow", text: "Tomorrow, and Tomorrow, and Tomorrow", note: "Zevin" },
      { id: "r-type", text: "Thinking with Type", note: "Lupton" },
    ],
  },
];
