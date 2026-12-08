import styles from "../advent.module.css";

/**
 * Day 8 on the wall: a few rows of the folder tree, drawn still. One
 * folder open, one shut, one locked, which is the whole idea in a tile.
 */
const ROWS: { depth: number; kind: "open" | "shut" | "locked" | "link"; label: string }[] = [
  { depth: 0, kind: "open", label: "Type" },
  { depth: 1, kind: "shut", label: "Foundries" },
  { depth: 1, kind: "link", label: "Fonts In Use" },
  { depth: 1, kind: "locked", label: "Licences" },
  { depth: 0, kind: "open", label: "Motion" },
  { depth: 1, kind: "link", label: "cubic-bezier" },
  { depth: 1, kind: "link", label: "Easings" },
  { depth: 0, kind: "shut", label: "Colour" },
  { depth: 0, kind: "locked", label: "Sketchbook" },
];

const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Glyph({ kind }: { kind: (typeof ROWS)[number]["kind"] }) {
  if (kind === "link") return <span className={styles.shelfTileFav} />;
  return (
    <svg viewBox="0 0 20 20" className={styles.shelfTileIcon} aria-hidden="true">
      {kind === "open" ? (
        <>
          <path {...s} d="M2.5 14.5v-9A1.5 1.5 0 0 1 4 4h3.6l1.6 1.8H15a1.5 1.5 0 0 1 1.5 1.5v1.2" />
          <path {...s} d="M2.6 15 4.7 9.3a1.2 1.2 0 0 1 1.1-.8h11.3a.8.8 0 0 1 .75 1.1L15.9 15a1.2 1.2 0 0 1-1.1.8H3.4a.8.8 0 0 1-.8-.8z" />
        </>
      ) : kind === "locked" ? (
        <>
          <path {...s} d="M10 16H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 4h3.6l1.6 1.8H16a1.5 1.5 0 0 1 1.5 1.5V10" />
          <rect {...s} x="12" y="13" width="6" height="4.6" rx="1" />
          <path {...s} d="M13.4 13v-1.1a1.6 1.6 0 0 1 3.2 0V13" />
        </>
      ) : (
        <path {...s} d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.6 1.8H16a1.5 1.5 0 0 1 1.5 1.5v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z" />
      )}
    </svg>
  );
}

export default function ShelfTile() {
  return (
    <div className={styles.shelfTile} role="img" aria-label="A folder tree of design resources, some folders open and some locked">
      <ul>
        {ROWS.map((r, i) => (
          <li key={i} data-kind={r.kind} style={{ paddingLeft: `${r.depth * 1.4}em` }}>
            <Glyph kind={r.kind} />
            <span>{r.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
