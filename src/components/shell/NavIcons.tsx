/*
  The nav's line icons. One size, one weight, one viewBox — drawn to sit
  beside NeueBit at 14px without either fighting the other. Stroke rather
  than fill so they carry the page's ink the way the type does.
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

export function IconWork({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <rect x="3" y="7.5" width="18" height="12.5" rx="2.5" />
      <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5" />
      <path d="M3 12.5h18" />
    </svg>
  );
}

/** Brand: two sheets, one behind the other. */
export function IconBrand({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3.5 21 8l-9 4.5L3 8l9-4.5Z" />
      <path d="m4.5 12.5 7.5 3.8 7.5-3.8" />
      <path d="m4.5 16.5 7.5 3.8 7.5-3.8" />
    </svg>
  );
}

/** Playground: the cluster of dots. */
export function IconPlayground({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="6.2" r="2.2" />
      <circle cx="12" cy="17.8" r="2.2" />
      <circle cx="6.2" cy="12" r="2.2" />
      <circle cx="17.8" cy="12" r="2.2" />
    </svg>
  );
}

export function IconLibrary({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M4 5.5h5a2.5 2.5 0 0 1 2.5 2.5v11a2 2 0 0 0-2-2H4v-11Z" />
      <path d="M20 5.5h-5A2.5 2.5 0 0 0 12.5 8v11a2 2 0 0 1 2-2H20v-11Z" />
    </svg>
  );
}

export function IconAbout({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M4.8 19.5a7.4 7.4 0 0 1 14.4 0" />
    </svg>
  );
}

/** The expander: one chevron up, one down. */
export function IconExpand({ className }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="m8.5 10 3.5-3.5L15.5 10" />
      <path d="m8.5 14 3.5 3.5L15.5 14" />
    </svg>
  );
}
