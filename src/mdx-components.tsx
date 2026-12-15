import type { MDXComponents } from "mdx/types";

/* Notes and writing style their own elements (see components/reading). */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...components };
}
