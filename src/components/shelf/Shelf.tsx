"use client";

import { AnimatePresence, motion } from "motion/react";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import { links, privateFolders, type ShelfLink } from "@/data/shelf";
import { allFolders, buildTree, filterTree, host, type Folder } from "./tree";
import styles from "./shelf.module.css";

/**
 * A shelf of design resources, as a folder tree.
 *
 * One list of links (src/data/shelf.ts), in folders inside folders, with
 * a search that opens out of the toolbar. Columns, a drawer of tabbed folders and a plain
 * index were tried beside it and are in the history if they are wanted.
 */

const spring = { type: "spring", visualDuration: 0.3, bounce: 0 } as const;

/* "New" is measured from the newest thing on the shelf rather than from
   today, so the server and the reader's browser agree on it. */
const newest = Math.max(...links.map((l) => (l.added ? Date.parse(l.added) : 0)));
const isNew = (l: ShelfLink) => !!l.added && newest - Date.parse(l.added) <= 7 * 86_400_000;

const shortDate = (iso?: string) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";

export default function Shelf({ embedded = false }: { embedded?: boolean }) {
  const [query, setQuery] = useState("");
  /* The search lives in the tree's toolbar as an icon that opens into a
     field; this is the field, so "/" can open it from anywhere. */
  const field = useRef<SearchHandle>(null);

  const tree = useMemo(() => buildTree(links, privateFolders), []);
  const shown = useMemo(() => filterTree(tree, query) ?? tree, [tree, query]);

  /* "/" to search, as on most things with a search box. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || t?.closest("input, textarea, [contenteditable]")) return;
      e.preventDefault();
      field.current?.open();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`${styles.shelf} ${embedded ? styles.embedded : ""}`}>
      {!embedded && <BackLink className={styles.back} />}
      <h1 className="visually-hidden">Shelf</h1>

      <div className={styles.stage}>
        <TreeView root={shown} query={query} setQuery={setQuery} field={field} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ tree */

/**
 * The folder tree, as a side navigation: chevrons, folders that open,
 * counts, locked folders marked Private, and a line down each open
 * folder with a tick to every item. Expand-all, collapse-all and search
 * sit above it, and the list can be dragged wider or narrower. With a
 * pointer, picking a link shows it in the pane beside the list; on a
 * phone there is no beside, so a tap just goes.
 */
function TreeView({
  root,
  query,
  setQuery,
  field,
}: {
  root: Folder;
  query: string;
  setQuery: (q: string) => void;
  field: React.RefObject<SearchHandle | null>;
}) {
  const searching = !!query.trim();
  const empty = root.count === 0 && !root.folders.length;
  const every = useMemo(() => allFolders(root).filter((f) => f.depth >= 0 && !f.locked).map((f) => f.path), [root]);
  /* The first two folders start open, so it reads as a shelf and not a
     list of shut drawers. */
  const [open, setOpen] = useState<Set<string>>(() => new Set(root.folders.slice(0, 2).map((f) => f.path)));
  const [picked, setPicked] = useState<ShelfLink | null>(null);
  const [pointer, setPointer] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 641px)");
    const on = () => setPointer(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const toggle = (path: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(path)) n.delete(path);
      else n.add(path);
      return n;
    });
  const pick = (l: ShelfLink, e: React.MouseEvent) => {
    /* A plain click previews; a modified one still opens a tab. */
    if (!pointer || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setPicked(l);
  };
  const ctx = { open, toggle, searching, picked, pick };
  const recent = useMemo(() => {
    const out: ShelfLink[] = [];
    allFolders(root).forEach((f) => out.push(...f.links));
    return out.sort((a, b) => (b.added ?? "").localeCompare(a.added ?? "")).slice(0, 3);
  }, [root]);

  /* The list's width: dragged at the line between list and pane, nudged
     with arrow keys, fitted to its longest row on a double-click, and
     remembered for next time. */
  const box = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(336);
  const [dragging, setDragging] = useState(false);
  const limits = () => {
    const total = box.current?.clientWidth ?? 900;
    return { min: 192, max: Math.max(192, Math.min(560, total - 280)) };
  };
  const clamp = (w: number) => {
    const { min, max } = limits();
    return Math.round(Math.min(max, Math.max(min, w)));
  };
  useEffect(() => {
    const saved = Number(localStorage.getItem("shelf-sidebar-width"));
    if (saved) setWidth(clamp(saved));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    localStorage.setItem("shelf-sidebar-width", String(width));
  }, [width]);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const move = (ev: PointerEvent) => setWidth(clamp(startW + ev.clientX - startX));
    const up = () => {
      setDragging(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  /* Wide enough for the longest name showing, and no wider. */
  const fit = () => {
    const n = nav.current;
    if (!n) return;
    const left = n.getBoundingClientRect().left;
    let need = 0;
    n.querySelectorAll<HTMLElement>(`.${styles.name}`).forEach((el) => {
      need = Math.max(need, el.getBoundingClientRect().left - left + el.scrollWidth);
    });
    setWidth(clamp(need + 40));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 48 : 16;
    if (e.key === "ArrowLeft") setWidth((w) => clamp(w - step));
    else if (e.key === "ArrowRight") setWidth((w) => clamp(w + step));
    else if (e.key === "Home") setWidth(limits().min);
    else if (e.key === "End") setWidth(limits().max);
    else if (e.key === "Enter") fit();
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={box}
      className={styles.side}
      data-dragging={dragging ? "" : undefined}
      style={{ "--side-w": `${width}px` } as CSSProperties}
    >
      <nav ref={nav} className={styles.sideNav} aria-label="Shelf">
        <div className={styles.sideTools}>
          <button className={styles.sideTool} onClick={() => setOpen(new Set(every))} aria-label="Expand all" title="Expand all">
            <ExpandAllIcon />
          </button>
          <button className={styles.sideTool} onClick={() => setOpen(new Set())} aria-label="Collapse all" title="Collapse all">
            <CollapseAllIcon />
          </button>
          <ToolSearch ref={field} query={query} setQuery={setQuery} />
        </div>
        {empty && <p className={styles.empty}>Nothing on the shelf for “{query}”.</p>}
        <ul className={styles.sideList}>
          {root.folders.map((f) => (
            <SideFolder key={f.path} f={f} {...ctx} />
          ))}
          {root.links.map((l) => (
            <SideLink key={l.url} l={l} picked={picked} pick={pick} />
          ))}
        </ul>
      </nav>
      <div
        className={styles.sideHandle}
        role="separator"
        aria-orientation="vertical"
        aria-label="Sidebar width. Drag, or use the arrow keys; double-click or Enter fits it to the names."
        aria-valuemin={192}
        aria-valuemax={560}
        aria-valuenow={width}
        tabIndex={0}
        title="Drag to resize · double-click to fit"
        onPointerDown={onDown}
        onDoubleClick={fit}
        onKeyDown={onKey}
      />
      <section className={styles.sidePane} aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {picked ? (
            <motion.div
              key={picked.url}
              className={styles.sidePaneInner}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
            >
              <Favicon url={picked.url} title={picked.title} big />
              <h2 className={styles.previewTitle}>{picked.title}</h2>
              <p className={styles.previewHost}>{host(picked.url)}</p>
              {picked.note && <p className={styles.previewNote}>{picked.note}</p>}
              <dl className={styles.previewMeta}>
                <dt>Folder</dt>
                <dd>{picked.folder.split("/").join(" / ")}</dd>
                {picked.added && (
                  <>
                    <dt>Added</dt>
                    <dd>{shortDate(picked.added)}</dd>
                  </>
                )}
              </dl>
              <a className={styles.visit} href={picked.url} target="_blank" rel="noreferrer">
                Visit <ArrowIcon />
              </a>
            </motion.div>
          ) : (
            <motion.div key="none" className={styles.sidePaneInner} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>
              <p className={styles.sidePaneLabel}>Lately</p>
              {recent.map((l) => (
                <button key={l.url} className={styles.sideRecent} onClick={() => setPicked(l)}>
                  <Favicon url={l.url} title={l.title} />
                  <span className={styles.name}>{l.title}</span>
                  <span className={styles.indexDate}>{shortDate(l.added)}</span>
                </button>
              ))}
              <p className={styles.sidePaneHint}>Pick anything on the left to see it here.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

type SideCtx = {
  open: Set<string>;
  toggle: (p: string) => void;
  searching: boolean;
  picked: ShelfLink | null;
  pick: (l: ShelfLink, e: React.MouseEvent) => void;
};

function SideFolder({ f, ...ctx }: { f: Folder } & SideCtx) {
  if (f.locked) {
    return (
      <li className={styles.sideItem}>
        <span className={`${styles.sideRow} ${styles.sideLocked}`} title="Private">
          <span className={styles.chev} />
          <LockedFolderIcon />
          <span className={styles.name}>{f.name}</span>
          <span className={styles.private}>Private</span>
        </span>
      </li>
    );
  }
  const isOpen = ctx.searching || ctx.open.has(f.path);
  return (
    <li className={styles.sideItem}>
      <button className={styles.sideRow} data-open={isOpen ? "" : undefined} aria-expanded={isOpen} onClick={() => ctx.toggle(f.path)}>
        <motion.span className={styles.chev} animate={{ rotate: isOpen ? 0 : -90 }} transition={spring}>
          <ChevronIcon />
        </motion.span>
        {isOpen ? <OpenFolderIcon /> : <FolderIcon />}
        <span className={styles.name}>{f.name}</span>
        <span className={styles.count}>{f.count}</span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.ul
            className={styles.sideBranch}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
          >
            {f.folders.map((c) => (
              <SideFolder key={c.path} f={c} {...ctx} />
            ))}
            {f.links.map((l) => (
              <SideLink key={l.url} l={l} picked={ctx.picked} pick={ctx.pick} />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

function SideLink({ l, picked, pick }: { l: ShelfLink; picked: ShelfLink | null; pick: SideCtx["pick"] }) {
  return (
    <li className={styles.sideItem}>
      <a
        className={`${styles.sideRow} ${styles.sideLink}`}
        href={l.url}
        target="_blank"
        rel="noreferrer"
        aria-current={picked?.url === l.url ? "true" : undefined}
        onClick={(e) => pick(l, e)}
      >
        <span className={styles.chev} />
        <Favicon url={l.url} title={l.title} />
        <span className={styles.linkText}>
          <span className={styles.linkTitle}>
            <span className={styles.name}>{l.title}</span>
            {isNew(l) && <span className={styles.newDot} aria-label="New" />}
          </span>
          {l.note && <span className={styles.linkNote}>{l.note}</span>}
        </span>
      </a>
    </li>
  );
}

/* ----------------------------------------------------------------- bits */

function Favicon({ url, title, big = false }: { url: string; title: string; big?: boolean }) {
  const [failed, setFailed] = useState(false);
  const h = host(url);
  const cls = `${styles.fav} ${big ? styles.favBig : ""}`;
  if (failed) return <span className={`${cls} ${styles.favLetter}`} aria-hidden="true">{title.slice(0, 1)}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={cls}
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=64`}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function FolderIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
      <path {...stroke} d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.6 1.8H16a1.5 1.5 0 0 1 1.5 1.5v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z" />
    </svg>
  );
}

function OpenFolderIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
      <path {...stroke} d="M2.5 14.5v-9A1.5 1.5 0 0 1 4 4h3.6l1.6 1.8H15a1.5 1.5 0 0 1 1.5 1.5v1.2" />
      <path {...stroke} d="M2.6 15 4.7 9.3a1.2 1.2 0 0 1 1.1-.8h11.3a.8.8 0 0 1 .75 1.1L15.9 15a1.2 1.2 0 0 1-1.1.8H3.4a.8.8 0 0 1-.8-.8z" />
    </svg>
  );
}

function LockedFolderIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
      <path {...stroke} d="M10 16H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 4h3.6l1.6 1.8H16a1.5 1.5 0 0 1 1.5 1.5V10" />
      <rect {...stroke} x="12" y="13" width="6" height="4.6" rx="1" />
      <path {...stroke} d="M13.4 13v-1.1a1.6 1.6 0 0 1 3.2 0V13" />
    </svg>
  );
}

function ExpandAllIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path {...stroke} d="M8 1.5v13M5.5 4 8 1.5 10.5 4M5.5 12 8 14.5 10.5 12M4 8h8" />
    </svg>
  );
}

function CollapseAllIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path {...stroke} d="M8 1.5v4.5M8 10v4.5M5.5 3.5 8 6l2.5-2.5M5.5 12.5 8 10l2.5 2.5M4 8h8" />
    </svg>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={className ?? styles.chevIcon} viewBox="0 0 16 16" aria-hidden="true">
      <path {...stroke} strokeWidth={1.5} d="M4.5 6.5 8 10l3.5-3.5" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg className={className ?? styles.arrowInline} viewBox="0 0 12 12" aria-hidden="true">
      <path {...stroke} d="M4 3h5v5M9 3 3 9" />
    </svg>
  );
}

/* ---------------------------------------------------------------- search */

type SearchHandle = { open: () => void };

/**
 * The search icon in the toolbar, which opens out into the search field
 * and fills the rest of the row. It folds back to the icon on Escape, or
 * when it loses focus with nothing typed. Width is a CSS transition, so a
 * second click mid-way just turns it round.
 */
const ToolSearch = forwardRef<SearchHandle, { query: string; setQuery: (q: string) => void }>(function ToolSearch(
  { query, setQuery },
  ref,
) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const show = () => {
    setOpen(true);
    input.current?.focus({ preventScroll: true });
  };
  useImperativeHandle(ref, () => ({ open: show }));
  const close = () => {
    setQuery("");
    setOpen(false);
  };
  const isOpen = open || !!query;

  return (
    <div className={styles.toolSearch} data-open={isOpen ? "" : undefined}>
      <button
        type="button"
        className={styles.toolSearchIcon}
        onClick={() => (isOpen ? input.current?.focus() : show())}
        aria-label="Search"
        title="Search  /"
        tabIndex={isOpen ? -1 : 0}
      >
        <SearchIcon />
      </button>
      <input
        ref={input}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          /* Escape folds the search, and only that: it does not also
             close the challenge panel the shelf may be sitting in. */
          e.stopPropagation();
          close();
          input.current?.blur();
        }}
        onBlur={() => !query && setOpen(false)}
        placeholder="Search the shelf"
        aria-label="Search the shelf"
        tabIndex={isOpen ? 0 : -1}
      />
      {query && (
        <button type="button" className={styles.toolSearchClear} onClick={() => (setQuery(""), input.current?.focus())} aria-label="Clear search">
          <ClearIcon />
        </button>
      )}
    </div>
  );
});

function ClearIcon() {
  return (
    <svg className={styles.searchIcon} viewBox="0 0 16 16" aria-hidden="true">
      <path {...stroke} d="m5 5 6 6M11 5l-6 6" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className={styles.searchIcon} viewBox="0 0 16 16" aria-hidden="true">
      <circle {...stroke} cx="7" cy="7" r="4.5" />
      <path {...stroke} d="m10.5 10.5 3 3" />
    </svg>
  );
}
