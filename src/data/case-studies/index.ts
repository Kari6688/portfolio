import type { CaseStudy } from "./types";
import { rebates } from "./rebates";
import { protection } from "./protection";
import { personalizedRewards } from "./personalized-rewards";

/** Order here drives both the homepage cards and the "next study" run. */
export const caseStudies: CaseStudy[] = [rebates, protection, personalizedRewards];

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
