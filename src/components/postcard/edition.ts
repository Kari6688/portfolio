import { createContext, useContext } from "react";
import { type Deco, DECO_DEFAULT, DOODLES, PAPERS, PENS, SEAL_MOTIFS, SEALS } from "./envelope";
import {
  type Chart,
  CHARTS,
  CHARTS_NEW_YEAR,
  PICKED,
  PICKED_NEW_YEAR,
  STAMPS,
  STAMPS_NEW_YEAR,
  type Thread,
  threadIds,
} from "./kit";
import type { XmasStamp } from "@/components/postage/christmas";
import { PALETTE_DEFAULT, type Palette } from "./palette";

/**
 * The same desk, set out for a different day: Christmas (day 19, at
 * /postcard) and the New Year (at /new-year). An edition is only what is
 * on the desk and what colour it is; how a card is made, sent and opened
 * is the same for both.
 *
 * A card's link names its pictures, stamps, papers and doodles by their
 * place in lists the editions share, and opens on its own edition's page.
 */
export type Edition = {
  id: "christmas" | "new-year";
  /** Where the desk is. A card made there opens at `${path}/open`. */
  path: string;
  /** The message's placeholder. */
  prompt: string;
  /** What the link says it carries instead of a photo of your own. */
  ownNote: string;
  /** Places in PICTURES; the first is the one a card starts on. */
  pictures: number[];
  /** The picture that travels in place of a photo of your own. */
  standIn: number;
  stamps: { name: string; stamp: XmasStamp }[];
  /** Where the first stamp is stuck, in percent of the card. */
  stampAt: { x: number; y: number };
  charts: Chart[];
  /** The skeins laid out for the patch and for the border. */
  threads: Thread[];
  borderThreads: Thread[];
  /** Places in the envelope's lists, in the order they are offered. */
  papers: number[];
  doodles: number[];
  pens: number[];
  seals: number[];
  motifs: number[];
  deco: Deco;
  postmark: { town: string; line: string };
  colours: {
    desk: { background: string; glow: string; ink: string; dim: string };
    card: { front: string; back: string; writing: string; labels: string; rules: string; aida: string; tacking: string };
    envelope: { lining: string; liningDots: string; airmailA: string; airmailB: string };
  };
  /** The desk behind the card saved as a picture, middle and edge. */
  pictureDesk: [string, string];
};

const at = (list: readonly { id: string }[], ...ids: string[]) => ids.map((id) => list.findIndex((o) => o.id === id));

export const CHRISTMAS: Edition = {
  id: "christmas",
  path: "/postcard",
  prompt: "Write something warm…",
  ownNote: "Your own photo stays with you, so the link carries the snowy street instead.",
  pictures: PICKED,
  standIn: 0,
  stamps: STAMPS,
  stampAt: { x: 70, y: 4 },
  charts: CHARTS,
  threads: threadIds,
  borderThreads: threadIds,
  papers: at(PAPERS, "cream", "pine", "sky", "mustard", "plum"),
  doodles: at(DOODLES, "airmail", "wavy", "loops", "holly", "vines", "bow", "none"),
  pens: PENS.map((_, i) => i),
  seals: SEALS.map((_, i) => i),
  motifs: [0, 1, 2],
  deco: DECO_DEFAULT,
  postmark: { town: "North Pole", line: "Christmas post" },
  colours: {
    desk: { background: "#ebe6dc", glow: "#f6f2ea", ink: "#23211e", dim: "#7a746b" },
    card: {
      front: "#fbf8f1",
      back: "#f8f3e8",
      writing: "#2b2520",
      labels: "#8a8276",
      rules: "#503c23",
      aida: PALETTE_DEFAULT.aida,
      tacking: PALETTE_DEFAULT.tack,
    },
    envelope: { lining: "#8f1d27", liningDots: "#e8be6e", airmailA: "#a3222c", airmailB: "#2f6b45" },
  },
  pictureDesk: ["#f6f2ea", "#e4ded2"],
};

const wax = (id: string) => SEALS.findIndex((s) => s.wax === id);
const motif = (id: string) => SEAL_MOTIFS.findIndex((m) => m === id);

export const NEW_YEAR: Edition = {
  id: "new-year",
  path: "/new-year",
  prompt: "Wish them a good year…",
  ownNote: "Your own photo stays with you, so the link carries the fireworks instead.",
  pictures: PICKED_NEW_YEAR,
  standIn: PICKED_NEW_YEAR[0],
  stamps: STAMPS_NEW_YEAR,
  /* low, so it is not stuck over the fireworks */
  stampAt: { x: 70, y: 73 },
  charts: CHARTS_NEW_YEAR,
  /* the patch is on a midnight cloth, the border on the pale card */
  threads: ["gold", "white", "rose", "sky"],
  borderThreads: ["gold", "blue", "garnet", "black"],
  papers: at(PAPERS, "midnight", "champagne", "silver", "plum", "cream"),
  doodles: at(DOODLES, "bursts", "airmail", "wavy", "loops", "vines", "bow", "none"),
  pens: at(PENS, "gold", "white", "rainbow"),
  seals: [wax("gold"), wax("midnight"), wax("cranberry")],
  motifs: [motif("initial"), motif("star"), motif("snowflake")],
  deco: {
    paper: at(PAPERS, "midnight")[0],
    doodle: at(DOODLES, "bursts")[0],
    pen: at(PENS, "gold")[0],
    seal: wax("gold"),
    motif: motif("initial"),
  },
  postmark: { town: "Midnight", line: "New Year post" },
  colours: {
    desk: { background: "#10162f", glow: "#27336a", ink: "#f4ecdc", dim: "#a9b1d0" },
    card: {
      front: "#fbf8f1",
      back: "#f6f3ec",
      writing: "#1d2547",
      labels: "#7c8197",
      rules: "#2b3768",
      aida: "#1f2a55",
      tacking: "#d9b562",
    },
    envelope: { lining: "#d9b562", liningDots: "#fff6dc", airmailA: "#d9b562", airmailB: "#8fa9dc" },
  },
  pictureDesk: ["#27336a", "#10162f"],
};

export const EditionContext = createContext<Edition>(CHRISTMAS);
export const useEdition = () => useContext(EditionContext);

/** An edition's cloth and thread, for a card with no dials to ask. */
export const paletteOf = (e: Edition): Palette => ({
  threads: PALETTE_DEFAULT.threads,
  aida: e.colours.card.aida,
  tack: e.colours.card.tacking,
});

/** An edition's colours as the variables the stylesheet draws with. */
export const editionVars = (c: Edition["colours"]) =>
  ({
    "--pcDesk": c.desk.background,
    "--pcGlow": c.desk.glow,
    "--ink": c.desk.ink,
    "--dim": c.desk.dim,
    "--paper": c.card.front,
    "--pcCardBack": c.card.back,
    "--pcCardText": c.card.writing,
    "--pcCardLabel": c.card.labels,
    "--pcCardRule": c.card.rules,
    "--pcAida": c.card.aida,
    "--pcLining": c.envelope.lining,
    "--pcLiningDot": `color-mix(in srgb, ${c.envelope.liningDots} 55%, transparent)`,
    "--pcAirA": c.envelope.airmailA,
    "--pcAirB": c.envelope.airmailB,
  }) as React.CSSProperties;

