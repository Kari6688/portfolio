/*
  The nav's line icons.

  A second set, drawn from the shapes the site already uses rather than
  from the usual inventory: the work is a pair of frames because that is
  what the homepage is, brand is two inks overlapping, the playground is
  a flask, the library is a row of spines, and about is a card with a
  name on it. One size, one weight, stroked so they take the page's ink
  the way the type does.
*/
type Props = { className?: string };

const base = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: "false" as const,
};

/** Work: two frames, one behind the other — the card grid. */
export function IconWork({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <rect x="3" y="6.5" width="12" height="11" rx="2" />
      <path d="M8 4.5h11a2 2 0 0 1 2 2v9" />
    </svg>
  );
}

/** Brand: two inks, overlapping. */
export function IconBrand({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <circle cx="9" cy="12" r="5.6" />
      <circle cx="15" cy="12" r="5.6" />
    </svg>
  );
}

/** Playground: the flask. */
export function IconPlayground({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M10 3.5v5.2L4.9 17.4A2 2 0 0 0 6.6 20.5h10.8a2 2 0 0 0 1.7-3.1L14 8.7V3.5" />
      <path d="M9 3.5h6" />
      <path d="M7.4 14.5h9.2" />
    </svg>
  );
}

/** Library: spines on a shelf, one of them leaning. */
export function IconLibrary({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="5" width="4" height="13" rx="1" />
      <rect x="9" y="5" width="4" height="13" rx="1" />
      <path d="m15.4 6.2 3.4.9a1 1 0 0 1 .7 1.2l-2.6 9.4a1 1 0 0 1-1.2.7l-1.6-.4" />
      <path d="M3.5 20.5h17" />
    </svg>
  );
}

/** About: a card with a name on it. */
export function IconAbout({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <circle cx="9" cy="11.2" r="2" />
      <path d="M5.8 15.6a3.4 3.4 0 0 1 6.4 0" />
      <path d="M15 10.5h3.2M15 13.8h3.2" />
    </svg>
  );
}

/** The expander: it points the way the bar opens. */
export function IconExpand({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="m9.5 6 6 6-6 6" />
    </svg>
  );
}

/** The command key's looped square, for the ⌘K button. */
export function IconCommand({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M8.5 8.5h7v7h-7v-7Z" />
      <path d="M8.5 8.5H6.2a2.2 2.2 0 1 1 2.2-2.2v2.2Z" />
      <path d="M15.5 8.5h2.3a2.2 2.2 0 1 0-2.3-2.2v2.2Z" />
      <path d="M8.5 15.5H6.2a2.2 2.2 0 1 0 2.2 2.3v-2.3Z" />
      <path d="M15.5 15.5h2.3a2.2 2.2 0 1 1-2.3 2.3v-2.3Z" />
    </svg>
  );
}
