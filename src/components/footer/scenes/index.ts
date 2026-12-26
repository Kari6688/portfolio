import { PHOTOS } from "../photos";
import type { Scene } from "../stage";
import { koiScene } from "./koi";
import { photoScene } from "./photo";

type Entry = { id: string; label: string; make: () => Scene; alt: string };

/** What the footer can be. The first is the one it opens on. */
export const SCENES: readonly Entry[] = [
  ...PHOTOS.map((p) => ({ id: p.id, label: p.label, alt: p.alt, make: () => photoScene(p) })),
  { id: "koi", label: "Koi", make: koiScene, alt: "ASCII koi swimming across still water" },
];

export type SceneId = (typeof PHOTOS)[number]["id"] | "koi";
