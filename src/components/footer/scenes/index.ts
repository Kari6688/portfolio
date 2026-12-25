import type { Scene } from "../stage";
import { koiScene } from "./koi";
import { nameScene } from "./name";
import { reedScene } from "./reeds";
import { tideScene } from "./tide";

/** What the footer can be. The first is the one it opens on. */
export const SCENES = [
  { id: "koi", label: "Koi", make: koiScene, alt: "ASCII koi swimming across still water" },
  { id: "name", label: "Name", make: nameScene, alt: "Karima in ASCII, with koi swimming behind the letters" },
  { id: "tide", label: "Tide", make: tideScene, alt: "An ASCII sea under a moon, with koi leaping out of it" },
  { id: "reeds", label: "Reeds", make: reedScene, alt: "ASCII reeds moving in the wind" },
] as const satisfies readonly { id: string; label: string; make: () => Scene; alt: string }[];

export type SceneId = (typeof SCENES)[number]["id"];
