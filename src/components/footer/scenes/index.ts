import { PHOTOS, type Photo } from "../photos";
import type { Scene } from "../stage";
import { photoScene } from "./photo";

type Entry = { id: string; label: string; make: () => Scene; alt: string; tall?: boolean };

/** What the footer can be. The first is the one it opens on. */
export const SCENES: readonly Entry[] = PHOTOS.map((p: Photo) => ({
  id: p.id,
  label: p.label,
  alt: p.alt,
  tall: p.tall,
  make: () => photoScene(p),
}));

export type SceneId = (typeof PHOTOS)[number]["id"];
