import "server-only";

import type { ComponentType } from "react";
import { loaders, registry } from "./prototypes.generated";
import type { Prototype } from "./prototype-types";

export type { Prototype };

/** Every prototype, most recently updated first. */
export function getPrototypes(): Prototype[] {
  return [...registry].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function getPrototype(slug: string): Prototype | undefined {
  return registry.find((p) => p.slug === slug);
}

/** Only prototypes flagged `"public": true`. Anything else is a 404 on /p. */
export function getPublicPrototype(slug: string): Prototype | undefined {
  const p = getPrototype(slug);
  return p?.public ? p : undefined;
}

export function getPublicSlugs(): string[] {
  return registry.filter((p) => p.public).map((p) => p.slug);
}

export async function loadPrototype(slug: string): Promise<ComponentType | undefined> {
  const load = loaders[slug];
  return load ? (await load()).default : undefined;
}
