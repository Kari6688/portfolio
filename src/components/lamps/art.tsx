/**
 * The lamps, and the rooms they light.
 *
 * Every room is a photograph taken with its lamp on — the pool on the
 * desk, the glow in the back of the shelf, the cone up the wall are all
 * in the picture — but with nothing standing where the light comes from.
 * The lamp is a separate cut-out set down in that spot. With the lamp
 * off, the room is only seen through a dark mask; switching it on opens
 * the mask outward from the lamp, so the light that is revealed is the
 * light that lamp would really have thrown.
 *
 * Everything is in the photo's own pixels (1536 x 1024), sliced to the
 * window, so the lamp and its room cannot drift apart at any size. The
 * lamps all stand near x 750, which is what survives the slice on a
 * phone held upright.
 */

export const ROOM_W = 1536;
export const ROOM_H = 1024;

/** A soft ellipse of light: full at the middle, gone at the edge. */
export type Spot = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** How bright the middle is, 0 to 1. */
  peak?: number;
  /** How much of the radius stays at full before it starts to fall. */
  core?: number;
};

export type LampDef = {
  id: string;
  name: string;
  /** The room, photographed lit. */
  room: string;
  /** The lamp, cut out, and where it stands: centre x, the y its foot
      sits on, and how tall it is in the room's pixels. */
  lamp: { src: string; w: number; h: number; x: number; floor: number; height: number };
  /** Where the light comes from, which the reveal opens out from. */
  source: [number, number];
  /** The colour of the light: haze in the air and the shade's glow. */
  color: string;
  /** The shape of the light the room is seen through. */
  light: Spot[];
  /** What can still be seen with the lamp off, like a moonlit window. */
  night?: Spot[];
  /** Glow-in-the-dark paint: charged by the lamp, seen only once it is
      off. Lines of text and a few painted stars, in the room's pixels. */
  glow: Glow;
};

export type Glow = {
  lines: { text: string; x: number; y: number; size: number; rotate?: number }[];
  stars?: [number, number, number][];
};

export const lamps: LampDef[] = [
  {
    id: "dome",
    name: "Opal dome",
    room: "/lamps/room-desk.webp",
    lamp: { src: "/lamps/lamp-dome.webp", w: 407, h: 616, x: 768, floor: 708, height: 390 },
    source: [768, 450],
    color: "#ffd9a0",
    light: [
      { cx: 768, cy: 420, rx: 760, ry: 560, peak: 0.95, core: 0.2 },
      { cx: 768, cy: 760, rx: 620, ry: 240, core: 0.35 },
    ],
    glow: {
      lines: [{ text: "the dark keeps", x: 768, y: 96, size: 62, rotate: -2 }],
      stars: [
        [600, 330, 5], [940, 360, 4], [560, 210, 3], [990, 230, 5], [700, 40, 3], [860, 300, 3],
      ],
    },
  },
  {
    id: "globe",
    name: "Globe",
    room: "/lamps/room-shelf.webp",
    lamp: { src: "/lamps/lamp-globe.webp", w: 505, h: 681, x: 745, floor: 752, height: 330 },
    source: [745, 560],
    color: "#ffe2b5",
    light: [{ cx: 745, cy: 520, rx: 860, ry: 640, core: 0.25 }],
    glow: {
      lines: [{ text: "what the light", x: 745, y: 300, size: 60, rotate: 1.5 }],
      stars: [[600, 220, 4], [890, 380, 5], [580, 400, 3], [905, 225, 3]],
    },
  },
  {
    id: "pleated",
    name: "Pleated",
    room: "/lamps/room-living.webp",
    lamp: { src: "/lamps/lamp-pleated.webp", w: 596, h: 913, x: 757, floor: 516, height: 420 },
    source: [757, 250],
    color: "#ffbf73",
    light: [
      { cx: 740, cy: 180, rx: 420, ry: 420, core: 0.3 },
      { cx: 757, cy: 760, rx: 700, ry: 360, peak: 0.95, core: 0.25 },
      { cx: 900, cy: 420, rx: 900, ry: 700, peak: 0.6, core: 0.1 },
    ],
    night: [{ cx: 180, cy: 250, rx: 220, ry: 300, peak: 0.55, core: 0.3 }],
    glow: {
      lines: [{ text: "gave it.", x: 915, y: 470, size: 50, rotate: -3 }],
      /* The stick-on stars every bedroom ceiling had. */
      stars: [
        [520, 60, 9], [610, 140, 6], [700, 40, 7], [840, 70, 10], [950, 150, 6], [560, 300, 5],
        [990, 300, 8], [480, 200, 6], [1040, 60, 7], [905, 250, 4], [630, 420, 5],
      ],
    },
  },
];
