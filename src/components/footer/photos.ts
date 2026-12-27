/**
 * Karima's photos, made ready to be set in type. Each file is two
 * pictures stacked: on top, how much ink each spot takes, with the sky
 * already lifted out; below, the photo's colours, held down enough to
 * read on white paper.
 */
export type Photo = {
  id: string;
  label: string;
  alt: string;
  src: string;
  /** What to keep in frame when it is cropped: 0..1 across, 0..1 down. */
  focus: readonly [number, number];
  /** A photo that needs the height of the page to be seen whole. */
  tall?: boolean;
  /** Its colours, few enough that every character can be drawn in each. */
  palette: readonly string[];
};

export const PHOTOS = [
  {
    id: "papago",
    label: "Papago",
    alt: "Red rock at Papago Park in evening light, in ASCII",
    src: "/footer/papago.webp",
    focus: [0.36, 0.0],
    palette: ["#e07b09", "#fe7003", "#df7732", "#f25603", "#bf610a", "#889695", "#a98763", "#a7653a", "#80512a", "#6c565f", "#9c5308", "#753f07", "#5a3f24", "#594855", "#49290c", "#443945", "#342c2f", "#2a1f13", "#171f31", "#02010b"],
  },
  {
    id: "cathedral",
    label: "Cathedral Rock",
    alt: "The spires of Cathedral Rock, in ASCII",
    src: "/footer/cathedral.webp",
    focus: [0.42, 0.0],
    tall: true,
    palette: ["#d27761", "#ed6e57", "#ea6645", "#d95e48", "#cf523c", "#b38775", "#6a8ab8", "#a75b51", "#bc4732", "#7b4d4a", "#ab3722", "#934036", "#862b1e", "#6b352f", "#611611", "#47302c", "#272821", "#112619", "#3f1312", "#050301"],
  },
  {
    id: "sedona",
    label: "Sedona",
    alt: "Sedona under its red rock mountains, in ASCII",
    src: "/footer/sedona.webp",
    focus: [0.3, 0.0],
    palette: ["#7d96a0", "#98937f", "#97952e", "#99984b", "#b38869", "#c68067", "#a68e74", "#999666", "#858173", "#8a7b5e", "#808041", "#d97860", "#716f5e", "#71712c", "#61604b", "#585826", "#4a4a40", "#3c3c22", "#23231b", "#020205"],
  },
  {
    id: "joshua",
    label: "Joshua Tree",
    alt: "Boulders at Joshua Tree under a long cloud, in ASCII",
    src: "/footer/joshua.webp",
    focus: [0.62, 0.3],
    palette: ["#9e9470", "#95957f", "#e0850d", "#c1833b", "#8a978a", "#919a79", "#8a806c", "#77a09c", "#787c75", "#7f6f5a", "#676a66", "#6a5b49", "#585a57", "#3d4349", "#524b40", "#423a30", "#282f36", "#332117", "#172320", "#020303"],
  },
  {
    id: "griffith",
    label: "Griffith",
    alt: "Griffith Observatory at dusk, in ASCII",
    src: "/footer/griffith.webp",
    focus: [0.52, 0.1],
    palette: ["#b88d1d", "#818192", "#a38866", "#67687c", "#766342", "#837312", "#615c12", "#514928", "#36351f", "#46440d", "#33310a", "#262210", "#1f2018", "#291f03", "#1e1c23", "#1f1e34", "#49474e", "#1f2307", "#131243", "#06030c"],
  },
] as const satisfies readonly Photo[];
