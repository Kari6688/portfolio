/**
 * Ten lamps that changed what a lamp looks like, and a room for each.
 *
 * Every room is a photograph taken with its lamp on — the pool on the
 * table, the glow on the wall are all in the picture — but with nothing
 * standing (or hanging) where the light comes from. The lamp is a
 * separate cut-out set down in that spot, at the size it would really be
 * in that room. With the lamp off, the room is only seen through a dark
 * mask; switching it on opens the mask outward from the lamp, so the
 * light that is revealed is the light that lamp would really have
 * thrown. Once it is on, what the lamp is shows underneath.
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
  /** The lamp, cut out, and where it is: centre x of the image, the y its
      bottom edge sits on, and how tall it is in the room's pixels. */
  lamp: { src: string; w: number; h: number; x: number; floor: number; height: number };
  /** Where its foot meets the surface, for the shadow under it: the
      middle and half the width. Left out for a lamp that hangs. */
  foot?: { x: number; rx: number };
  /** A lamp that hangs: the cord runs from the ceiling at this y down to
      the top of the lamp. */
  hang?: number;
  /** The x to keep in the middle when the window is too narrow to show
      the whole room. The middle of the photo, unless said here. */
  focus?: number;
  /** How far the room is lifted on a phone held upright, so the writing
      under it sits on the dark floor and not over the lamp's foot. */
  lift?: number;
  /** Where the light comes from, which the reveal opens out from. */
  source: [number, number];
  /** The colour of the light: haze in the air and the shade's glow. */
  color: string;
  /** The shape of the light the room is seen through. */
  light: Spot[];
  /** What can still be seen with the lamp off, like a moonlit window. */
  night?: Spot[];
  /** What it is, shown once it is on. */
  info: { year: string; designer: string; text: string; source: { label: string; href: string } };
};

export const lamps: LampDef[] = [
  {
    id: "bauhaus",
    name: "Bauhaus Table Lamp",
    room: "/lamps/room-shelf.webp",
    lamp: { src: "/lamps/icon-bauhaus.webp", w: 429, h: 886, x: 745, floor: 752, height: 330 },
    foot: { x: 745, rx: 80 },
    lift: 110,
    source: [743, 483],
    color: "#ffe2b5",
    light: [{ cx: 745, cy: 500, rx: 860, ry: 640, core: 0.25 }],
    info: {
      year: "1923–24",
      designer: "Wilhelm Wagenfeld and Carl Jakob Jucker",
      text: "They reduced the table lamp to a circular base, a straight stem and an opal glass dome. It’s a defining example of Bauhaus lighting.",
      source: { label: "MoMA", href: "https://www.moma.org/collection/works/4056" },
    },
  },
  {
    id: "anglepoise",
    name: "Anglepoise",
    room: "/lamps/room-desk.webp",
    lamp: { src: "/lamps/icon-anglepoise.webp", w: 765, h: 900, x: 887, floor: 708, height: 560 },
    foot: { x: 800, rx: 67 },
    source: [718, 252],
    color: "#ffe6bf",
    light: [
      { cx: 700, cy: 320, rx: 560, ry: 460, peak: 0.85, core: 0.15 },
      { cx: 640, cy: 740, rx: 640, ry: 260, core: 0.35 },
    ],
    info: {
      year: "1932",
      designer: "George Carwardine",
      text: "A spring-balanced desk lamp that moves with a light touch and stays where you leave it.",
      source: { label: "Anglepoise", href: "https://www.anglepoise.com/usa/about-us/product-timeline/" },
    },
  },
  {
    id: "akari",
    name: "Akari Light Sculpture",
    room: "/lamps/room-tatami.webp",
    lamp: { src: "/lamps/icon-akari.webp", w: 539, h: 898, x: 768, floor: 770, height: 320 },
    foot: { x: 768, rx: 75 },
    lift: 130,
    source: [768, 605],
    color: "#ffc27a",
    light: [
      { cx: 768, cy: 480, rx: 900, ry: 700, core: 0.25 },
      { cx: 768, cy: 780, rx: 620, ry: 220, core: 0.3 },
    ],
    info: {
      year: "1951",
      designer: "Isamu Noguchi",
      text: "Traditional Japanese lantern-making, washi paper and bamboo, turned into softly glowing sculptures.",
      source: { label: "The Noguchi Museum", href: "https://shop.noguchi.org/collections/akari-light-sculptures" },
    },
  },
  {
    id: "artichoke",
    name: "PH Artichoke",
    room: "/lamps/room-dining.webp",
    lamp: { src: "/lamps/icon-artichoke.webp", w: 945, h: 900, x: 769, floor: 479, height: 419 },
    hang: 0,
    source: [768, 298],
    color: "#ffd29a",
    light: [
      { cx: 768, cy: 330, rx: 760, ry: 520, core: 0.2 },
      { cx: 768, cy: 680, rx: 720, ry: 230, core: 0.3 },
    ],
    info: {
      year: "1958",
      designer: "Poul Henningsen",
      text: "72 overlapping metal leaves around the bulb: a sculptural pendant that hides the light source and cuts glare.",
      source: { label: "Laura U", href: "https://laurau.com/iconic-light-fixtures-throughout-history-from-arco-to-panthella/" },
    },
  },
  {
    id: "arco",
    name: "Arco",
    room: "/lamps/room-lounge.webp",
    lamp: { src: "/lamps/icon-arco.webp", w: 822, h: 900, x: 918, floor: 690, height: 576 },
    foot: { x: 690, rx: 34 },
    focus: 914,
    source: [1138, 321],
    color: "#ffe0b0",
    light: [
      { cx: 1140, cy: 660, rx: 560, ry: 280, core: 0.35 },
      { cx: 1100, cy: 420, rx: 820, ry: 620, peak: 0.6, core: 0.1 },
    ],
    info: {
      year: "1962",
      designer: "Achille and Pier Giacomo Castiglioni",
      text: "A sweeping steel arch and a marble base, so a floor lamp can hang its light over a table.",
      source: { label: "Laura U", href: "https://laurau.com/iconic-light-fixtures-throughout-history-from-arco-to-panthella/" },
    },
  },
  {
    id: "eclisse",
    name: "Eclisse",
    room: "/lamps/room-bedside.webp",
    lamp: { src: "/lamps/icon-eclisse.webp", w: 552, h: 900, x: 768, floor: 495, height: 230 },
    foot: { x: 768, rx: 59 },
    source: [762, 339],
    color: "#ffc790",
    light: [
      { cx: 768, cy: 280, rx: 720, ry: 560, core: 0.25 },
      { cx: 768, cy: 500, rx: 520, ry: 170, core: 0.3 },
    ],
    info: {
      year: "1965",
      designer: "Vico Magistretti",
      text: "A rotating inner shade lets you reveal or cover the bulb by hand, like a miniature eclipse.",
      source: { label: "Artemide", href: "https://onlinestore.artemide.com/products/eclisse" },
    },
  },
  {
    id: "panthella",
    name: "Panthella",
    room: "/lamps/room-living.webp",
    lamp: { src: "/lamps/icon-panthella.webp", w: 650, h: 900, x: 757, floor: 516, height: 380 },
    foot: { x: 757, rx: 89 },
    source: [757, 303],
    color: "#ffbf73",
    light: [
      { cx: 740, cy: 180, rx: 420, ry: 420, core: 0.3 },
      { cx: 757, cy: 760, rx: 700, ry: 360, peak: 0.95, core: 0.25 },
      { cx: 900, cy: 420, rx: 900, ry: 700, peak: 0.6, core: 0.1 },
    ],
    night: [{ cx: 180, cy: 250, rx: 220, ry: 300, peak: 0.55, core: 0.3 }],
    info: {
      year: "1971",
      designer: "Verner Panton",
      text: "A mushroom-shaped shade and a flared base give it a soft, rounded silhouette and an even glow.",
      source: { label: "Laura U", href: "https://laurau.com/iconic-light-fixtures-throughout-history-from-arco-to-panthella/" },
    },
  },
  {
    id: "tizio",
    name: "Tizio",
    room: "/lamps/room-drafting.webp",
    lamp: { src: "/lamps/icon-tizio.webp", w: 747, h: 900, x: 803, floor: 590, height: 560 },
    foot: { x: 640, rx: 40 },
    focus: 818,
    lift: 0,
    source: [996, 73],
    color: "#fff0cc",
    light: [
      { cx: 1000, cy: 540, rx: 660, ry: 300, core: 0.3 },
      { cx: 960, cy: 300, rx: 760, ry: 560, peak: 0.5, core: 0.1 },
    ],
    info: {
      year: "1972",
      designer: "Richard Sapper",
      text: "A slim desk lamp balanced by counterweights, whose arms also carry the power to the bulb.",
      source: { label: "Artemide", href: "https://www.artemide.com/it/publications/downloadFile?id=72#page=6" },
    },
  },
  {
    id: "atollo",
    name: "Atollo",
    room: "/lamps/room-hall.webp",
    lamp: { src: "/lamps/icon-atollo.webp", w: 634, h: 900, x: 768, floor: 700, height: 500 },
    foot: { x: 768, rx: 69 },
    source: [768, 411],
    color: "#ffc27f",
    light: [
      { cx: 768, cy: 330, rx: 720, ry: 520, core: 0.2 },
      { cx: 768, cy: 700, rx: 780, ry: 210, core: 0.3 },
    ],
    info: {
      year: "1977",
      designer: "Vico Magistretti",
      text: "A cylinder, a cone and a dome, stacked into a table lamp you can recognise in silhouette.",
      source: { label: "Laura U", href: "https://laurau.com/iconic-light-fixtures-throughout-history-from-arco-to-panthella/" },
    },
  },
  {
    id: "zettelz",
    name: "Zettel’z 5",
    room: "/lamps/room-studio.webp",
    lamp: { src: "/lamps/icon-zettelz.webp", w: 674, h: 900, x: 768, floor: 720, height: 760 },
    source: [768, 421],
    color: "#fff1d6",
    light: [{ cx: 768, cy: 320, rx: 980, ry: 760, core: 0.25 }],
    info: {
      year: "1997",
      designer: "Ingo Maurer",
      text: "A chandelier you make your own by clipping your notes and drawings around the light.",
      source: { label: "Laura U", href: "https://laurau.com/iconic-light-fixtures-throughout-history-from-arco-to-panthella/" },
    },
  },
];
