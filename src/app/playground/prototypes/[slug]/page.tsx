import { notFound } from "next/navigation";

// Every real prototype is a static folder next to this one, and static routes
// win over this dynamic one. Anything that reaches here does not exist.
export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return [];
}

export default function UnknownPrototype() {
  notFound();
}
