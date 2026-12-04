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
  /** The outline of the wooden handle. The rubber face is round on all. */
  shape: Shape;
};

export type Shape = "round" | "square" | "octagon" | "scallop";

const face = (id: string, name: string, shape: Shape): StampDesign => ({
  id,
  name,
  shape,
  art: (uid) =>
    `<defs><mask id="f${uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200" style="mask-type:luminance"><image href="/stamps/${id}.png" x="0" y="0" width="200" height="200"/></mask></defs><rect x="0" y="0" width="200" height="200" fill="currentColor" mask="url(#f${uid})"/>`,
});

export const designs: StampDesign[] = [
  face("shibuya", "Shibuya", "round"),
  face("osaka", "Osaka", "square"),
  face("okayama", "Okayama", "octagon"),
  face("kamakura", "Kamakura", "scallop"),
];

const f = (n: number) => n.toFixed(2);

/** A handle outline of half-width r around (50, 50), as an SVG path. */
export function outline(shape: Shape, r: number): string {
  const c = 50;
  if (shape === "square") {
    const k = r * 0.3;
    const a = c - r;
    const b = c + r;
    return `M${f(a + k)},${f(a)}H${f(b - k)}Q${f(b)},${f(a)} ${f(b)},${f(a + k)}V${f(b - k)}Q${f(b)},${f(b)} ${f(b - k)},${f(b)}H${f(a + k)}Q${f(a)},${f(b)} ${f(a)},${f(b - k)}V${f(a + k)}Q${f(a)},${f(a)} ${f(a + k)},${f(a)}Z`;
  }
  const pts: string[] = [];
  if (shape === "octagon") {
    /* Corners a touch past r, so it reads about as big as the round one. */
    const R = r * 1.04;
    for (let i = 0; i < 8; i++) {
      const t = Math.PI / 8 + (i * Math.PI) / 4;
      pts.push(`${f(c + R * Math.cos(t))},${f(c + R * Math.sin(t))}`);
    }
  } else if (shape === "scallop") {
    for (let i = 0; i < 144; i++) {
      const t = (i / 144) * Math.PI * 2;
      const q = r * (0.94 + 0.06 * Math.abs(Math.cos(6 * t)));
      pts.push(`${f(c + q * Math.cos(t))},${f(c + q * Math.sin(t))}`);
    }
  } else {
    return `M${c - r},${c}a${r},${r} 0 1,1 ${2 * r},0a${r},${r} 0 1,1 ${-2 * r},0Z`;
  }
  return `M${pts.join("L")}Z`;
}

/* -------------------------------------------------------------- Inks */

export type Ink = { id: string; name: string; hex: string };

export const inks: Ink[] = [
  { id: "vermilion", name: "Vermilion 朱", hex: "#d8361c" },
  { id: "indigo", name: "Indigo 藍", hex: "#1f3f7a" },
  { id: "pine", name: "Pine 松葉", hex: "#2e7a58" },
  { id: "plum", name: "Plum 紫", hex: "#5d3880" },
  { id: "black", name: "Sumi 墨", hex: "#211e1c" },
];
