import type { CaseStudy } from "./types";
import { rebates } from "./rebates";

export const caseStudies: CaseStudy[] = [rebates];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.slug === slug);
}

export type { CaseStudy, Section, Block } from "./types";
