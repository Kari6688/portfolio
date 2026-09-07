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
  return { title: study.title, description: study.standfirst };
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
