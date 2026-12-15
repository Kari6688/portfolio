import Link from "next/link";

/**
 * `opens`: while set, that list is shut from the switch. It reads as
 * its label, and on hover or focus says when it opens instead. Clear it
 * to make the link live.
 */
const lists = [
  { id: "objects", label: "My objects", href: "/objects", opens: null },
  { id: "wishlist", label: "Wishlist", href: "/wishlist", opens: "Dec 15" },
] as const;

/**
 * The two lists side by side: what I loved this year, and what I want
 * next. A pill of two links that sits right of the category tabs on both
 * /objects and /wishlist, so the pages mirror each other. Must render
 * inside a `.gx` wrapper (see gifts-ui.css).
 */
export default function ListSwitch({
  current,
  className = "",
}: {
  current: (typeof lists)[number]["id"];
  className?: string;
}) {
  const base = "rounded-full px-3.5 py-1.5 leading-none transition-colors";
  return (
    <nav
      aria-label="Lists"
      className={`inline-flex shrink-0 items-center rounded-full bg-muted p-0.5 text-[13px] ${className}`}
    >
      {lists.map((l) => {
        const on = l.id === current;
        if (l.opens && !on)
          return (
            <span
              key={l.id}
              tabIndex={0}
              aria-disabled="true"
              aria-label={`${l.label}, opens ${l.opens}`}
              className={`group grid cursor-default text-muted-foreground/70 outline-none ${base}`}
            >
              {/* both labels share one cell, so the pill keeps its width */}
              <span className="col-start-1 row-start-1 transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0">
                {l.label}
              </span>
              <span
                aria-hidden="true"
                className="col-start-1 row-start-1 whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                View {l.opens}
              </span>
            </span>
          );
        return (
          <Link
            key={l.id}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={`${base} ${on ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
