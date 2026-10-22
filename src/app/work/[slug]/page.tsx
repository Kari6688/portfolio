import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudySurface from "@/components/casestudy/CaseStudySurface";
import { caseStudies, getCaseStudy, getNextCaseStudy } from "@/data/case-studies";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  if (!study) return {};
  /* A study that opens on its title alone has no standfirst to describe
     itself with; its overview heading says the same thing in one line. */
  return {
    title: study.title,
    description: study.standfirst ?? study.sections[0]?.heading ?? study.title,
  };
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
