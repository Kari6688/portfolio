import type { CaseStudy } from "./types";
import { rebates } from "./rebates";
import { protection } from "./protection";
import { claims } from "./claims";
import { personalizedRewards } from "./personalized-rewards";

/**
 * Order here drives the "next study" run. The homepage's three cards are
 * chosen in work.ts, which now picks the first three: rewards keeps its
 * page and its place in the run, but no longer a card on the homepage.
 */
export const caseStudies: CaseStudy[] = [rebates, protection, claims, personalizedRewards];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.slug === slug);
}

/** The next study in the run, wrapping around. Undefined if it is the only one. */
export function getNextCaseStudy(slug: string): CaseStudy | undefined {
  if (caseStudies.length < 2) return undefined;
  const i = caseStudies.findIndex((c) => c.slug === slug);
  if (i < 0) return undefined;
  return caseStudies[(i + 1) % caseStudies.length];
}

export type { CaseStudy, Section, Block } from "./types";
