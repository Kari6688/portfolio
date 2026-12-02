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
  },
  {
    id: "globe",
    name: "Globe",
    room: "/lamps/room-shelf.webp",
    lamp: { src: "/lamps/lamp-globe.webp", w: 505, h: 681, x: 745, floor: 752, height: 330 },
    source: [745, 560],
    color: "#ffe2b5",
    light: [{ cx: 745, cy: 520, rx: 860, ry: 640, core: 0.25 }],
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
  },
];
