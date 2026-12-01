/**
 * Joins class names, skipping the empty ones. The asciicn engine imports
 * this from shadcn's usual place; the site has no Tailwind, so there is
 * nothing for tailwind-merge to merge and a plain join is enough.
 */
export function cn(...inputs: Array<string | false | null | undefined>) {
  return inputs.filter(Boolean).join(" ");
}
