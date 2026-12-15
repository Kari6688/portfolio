import Link from "next/link";

const lists = [
  { id: "objects", label: "My objects", href: "/objects" },
  { id: "wishlist", label: "Wishlist", href: "/wishlist" },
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
  return (
    <nav
      aria-label="Lists"
      className={`inline-flex shrink-0 items-center rounded-full bg-muted p-0.5 text-[13px] ${className}`}
    >
      {lists.map((l) => {
        const on = l.id === current;
        return (
          <Link
            key={l.id}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 leading-none transition-colors ${on ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
