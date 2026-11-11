import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudySurface from "@/components/casestudy/CaseStudySurface";
import { caseStudies, getCaseStudy, getNextCaseStudy } from "@/data/case-studies";
import { share } from "@/lib/meta";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  if (!study) return {};
  /*
    What the study says about itself, in the order it is worth saying:
    the standfirst if it has one, then the intro's opening paragraph,
    which is a sentence about the work rather than a label for it. The
    overview heading is the last resort — "What is Rebates?" describes
    nothing to someone reading a search result.
  */
  return share(
    study.title,
    study.standfirst ??
      study.intro?.body[0] ??
      study.sections[0]?.heading ??
      study.title,
  );
}

export default async function CaseStudyPage({ params }: Params) {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  if (!study) notFound();
  const next = getNextCaseStudy(slug);
  return (
    <CaseStudySurface
      study={study}
      next={next ? { slug: next.slug, title: next.title } : undefined}
    />
  );
}
