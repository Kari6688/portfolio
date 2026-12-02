/**
 * The four faces, traced from photographs of the real stamps.
 *
 *   Shibuya   the Tokyu Shibuya stamp: Hachikō over two trains nose to
 *             nose, 東急電鉄渋谷駅, TOKYU RAILWAYS, SHIBUYA STATION
 *   Osaka     the JR Osaka stamp: the Central Public Hall, the river and
 *             its boat, ginkgo either side, a ring of lettering and stars
 *   Okayama   the JR Okayama stamp: the castle on a cloud over Kōrakuen,
 *             the crane, the bridge, DISCOVER WEST
 *   Kamakura  the Kamakura stamp: Wakamiya-ōji in April, the torii under
 *             the cherry trees
 *
 * Each face is a greyscale picture in /public/stamps — white where the
 * rubber is, black where it is not — lifted off the photo by keying out
 * the paper and keeping the ink, so the drawing is the stamp's own and
 * not a redrawing of it. The picture is a luminance mask over a square
 * of `currentColor`, so the same face is the label on a handle, every
 * print of it, and any ink.
 *
 * Each drawing still takes a uid, because a mask is found by id and forty
 * prints of one stamp on a page must not share one.
 */

export type StampDesign = {
  id: string;
  name: string;
  /** The drawing, 200 × 200. */
  art: (uid: string) => string;
};

const face = (id: string, name: string): StampDesign => ({
  id,
  name,
  art: (uid) =>
    `<defs><mask id="f${uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200" style="mask-type:luminance"><image href="/stamps/${id}.png" x="0" y="0" width="200" height="200"/></mask></defs><rect x="0" y="0" width="200" height="200" fill="currentColor" mask="url(#f${uid})"/>`,
});

export const designs: StampDesign[] = [
  face("shibuya", "Shibuya"),
  face("osaka", "Osaka"),
  face("okayama", "Okayama"),
  face("kamakura", "Kamakura"),
];

/* -------------------------------------------------------------- Inks */

export type Ink = { id: string; name: string; hex: string };

export const inks: Ink[] = [
  { id: "vermilion", name: "Vermilion 朱", hex: "#d8361c" },
  { id: "indigo", name: "Indigo 藍", hex: "#1f3f7a" },
  { id: "pine", name: "Pine 松葉", hex: "#2e7a58" },
  { id: "plum", name: "Plum 紫", hex: "#5d3880" },
  { id: "black", name: "Sumi 墨", hex: "#211e1c" },
];
