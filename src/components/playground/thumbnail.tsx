import type { Prototype } from "@/lib/playground/prototype-types";

/**
 * Static light and dark screenshots, swapped by CSS (`dark:`), never by JS,
 * so there is no flash on load. Never an iframe.
 */
export function Thumbnail({ prototype }: { prototype: Prototype }) {
  const { light, dark } = prototype.thumbnails;
  if (!light && !dark) {
    return (
      <div className="flex aspect-[8/5] items-center justify-center bg-muted text-sm text-muted-foreground">
        No preview yet
      </div>
    );
  }
  return (
    <div className="aspect-[8/5] overflow-hidden bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light ?? dark!} alt="" loading="lazy" decoding="async" className="size-full object-cover dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dark ?? light!} alt="" loading="lazy" decoding="async" className="hidden size-full object-cover dark:block" />
    </div>
  );
}
