"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import { links, privateFolders, type ShelfLink } from "@/data/shelf";
import { allFolders, buildTree, filterTree, host, type Folder } from "./tree";
import styles from "./shelf.module.css";

/**
 * A shelf of design resources, four ways.
 *
 * One list of links (src/data/shelf.ts) and four ways of standing it
 * up, switched from the bar along the top so they can be compared on
 * the same things: a folder tree, Finder's columns, a drawer of tabbed
 * folders, and a plain index, newest first. The search box works the
 * same in all four.
 */

const VIEWS = ["tree", "sidebar", "columns", "cabinet", "index"] as const;
type View = (typeof VIEWS)[number];
const VIEW_LABEL: Record<View, string> = {
  tree: "Tree",
  sidebar: "Sidebar",
  columns: "Columns",
  cabinet: "Drawer",
  index: "Index",
};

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
  const [view, setView] = useState<View>("tree");
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);

  const tree = useMemo(() => buildTree(links, privateFolders), []);
  const shown = useMemo(() => filterTree(tree, query) ?? tree, [tree, query]);
  const folderCount = allFolders(tree).length - 1;

  /* "/" to search, as on most things with a search box. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || t?.closest("input, textarea, [contenteditable]")) return;
      e.preventDefault();
      field.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`${styles.shelf} ${embedded ? styles.embedded : ""}`}>
      {!embedded && <BackLink className={styles.back} />}
      <header className={styles.head}>
        <p className={styles.eyebrow}>Shelf</p>
        <h1 className={styles.title}>Things worth keeping</h1>
        <p className={styles.lede}>
          {links.length} links in {folderCount} folders: type, motion, colour and the rest of what I go back to.
        </p>
      </header>

      <div className={styles.bar}>
        <label className={styles.search}>
          <SearchIcon />
          <input
            ref={field}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search the shelf"
            aria-label="Search the shelf"
          />
          {!query && <kbd className={styles.kbd}>/</kbd>}
        </label>
        <div className={styles.segment} role="radiogroup" aria-label="View">
          {VIEWS.map((v) => (
            <button key={v} role="radio" aria-checked={view === v} className={styles.segItem} onClick={() => setView(v)}>
              {view === v && <motion.span layoutId={`shelf-view-${embedded}`} className={styles.segThumb} transition={spring} />}
              <span className={styles.segLabel}>{VIEW_LABEL[v]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.stage}>
        {shown.count === 0 && !shown.folders.length ? (
          <p className={styles.empty}>Nothing on the shelf for “{query}”.</p>
        ) : view === "tree" ? (
          <TreeView root={shown} searching={!!query.trim()} />
        ) : view === "sidebar" ? (
          <SidebarView root={shown} searching={!!query.trim()} onSearch={() => field.current?.focus()} />
        ) : view === "columns" ? (
          <ColumnsView root={shown} key={query} />
        ) : view === "cabinet" ? (
          <CabinetView root={shown} />
        ) : (
          <IndexView root={shown} />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ tree */

function TreeView({ root, searching }: { root: Folder; searching: boolean }) {
  /* The first two folders start open, so the shelf looks like a shelf
     and not a list of closed drawers. */
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(root.folders.slice(0, 2).map((f) => f.path)),
  );
  const toggle = (path: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(path)) n.delete(path);
      else n.add(path);
      return n;
    });
  return (
    <ul className={styles.tree} aria-label="Shelf">
      {root.folders.map((f) => (
        <TreeFolder key={f.path} f={f} open={open} toggle={toggle} searching={searching} />
      ))}
      {root.links.map((l) => (
        <TreeLink key={l.url} l={l} />
      ))}
    </ul>
  );
}

function TreeFolder({ f, open, toggle, searching }: { f: Folder; open: Set<string>; toggle: (p: string) => void; searching: boolean }) {
  const [nope, setNope] = useState(0);
  if (f.locked) {
    return (
      <li className={styles.treeItem}>
        <motion.button
          className={`${styles.row} ${styles.rowLocked}`}
          onClick={() => setNope((n) => n + 1)}
          animate={nope ? { x: [0, -3, 3, -2, 0] } : undefined}
          key={nope}
          transition={{ duration: 0.28 }}
          title="Private"
          aria-disabled="true"
        >
          <span className={styles.chev} />
          <LockedFolderIcon />
          <span className={styles.name}>{f.name}</span>
          <span className={styles.private}>Private</span>
        </motion.button>
      </li>
    );
  }
  const isOpen = searching || open.has(f.path);
  return (
    <li className={styles.treeItem}>
      <button className={styles.row} aria-expanded={isOpen} onClick={() => toggle(f.path)}>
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
            className={styles.branch}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
          >
            {f.folders.map((c) => (
              <TreeFolder key={c.path} f={c} open={open} toggle={toggle} searching={searching} />
            ))}
            {f.links.map((l) => (
              <TreeLink key={l.url} l={l} />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

function TreeLink({ l }: { l: ShelfLink }) {
  return (
    <li className={styles.treeItem}>
      <a className={`${styles.row} ${styles.rowLink}`} href={l.url} target="_blank" rel="noreferrer">
        <span className={styles.chev} />
        <Favicon url={l.url} title={l.title} />
        <span className={styles.name}>{l.title}</span>
        {l.note && <span className={styles.note}>{l.note}</span>}
        {isNew(l) && <span className={styles.newDot} aria-label="New" />}
        <ArrowIcon className={styles.arrow} />
      </a>
    </li>
  );
}

/* --------------------------------------------------------------- sidebar */

/**
 * A site's side navigation: square +/− boxes, a line down each open
 * folder with a tick to every item, and expand-all, collapse-all and
 * search above it. With a pointer, picking a link shows it in the pane
 * beside the list; on a phone there is no beside, so a tap just goes.
 */
function SidebarView({ root, searching, onSearch }: { root: Folder; searching: boolean; onSearch: () => void }) {
  const every = useMemo(() => allFolders(root).filter((f) => f.depth >= 0 && !f.locked).map((f) => f.path), [root]);
  const [open, setOpen] = useState<Set<string>>(() => new Set(root.folders[0] ? [root.folders[0].path] : []));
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
  const [width, setWidth] = useState(272);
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
          <button className={styles.sideTool} onClick={onSearch} aria-label="Search" title="Search">
            <SearchIcon />
          </button>
        </div>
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
          <LockBoxIcon />
          <span className={styles.name}>{f.name}</span>
        </span>
      </li>
    );
  }
  const isOpen = ctx.searching || ctx.open.has(f.path);
  return (
    <li className={styles.sideItem}>
      <button className={styles.sideRow} data-open={isOpen ? "" : undefined} aria-expanded={isOpen} onClick={() => ctx.toggle(f.path)}>
        <BoxIcon open={isOpen} />
        <span className={styles.name}>{f.name}</span>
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
        <Favicon url={l.url} title={l.title} />
        <span className={styles.name}>{l.title}</span>
        {isNew(l) && <span className={styles.newDot} aria-label="New" />}
      </a>
    </li>
  );
}

/* --------------------------------------------------------------- columns */

function ColumnsView({ root }: { root: Folder }) {
  /* The open folders left to right, and the link picked in the last. */
  const [trail, setTrail] = useState<Folder[]>(() => (root.folders[0] && !root.folders[0].locked ? [root.folders[0]] : []));
  const [picked, setPicked] = useState<ShelfLink | null>(null);
  const strip = useRef<HTMLDivElement>(null);

  const cols = [root, ...trail];

  useEffect(() => {
    const el = strip.current;
    if (el) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
  }, [trail.length, picked]);

  const openFolder = (depth: number, f: Folder) => {
    if (f.locked) return;
    setTrail((t) => [...t.slice(0, depth), f]);
    setPicked(null);
  };
  const pick = (depth: number, l: ShelfLink) => {
    setTrail((t) => t.slice(0, depth));
    setPicked(l);
  };
  const back = () => {
    if (picked) setPicked(null);
    else setTrail((t) => t.slice(0, -1));
  };

  return (
    <div className={styles.columnsWrap}>
      {(trail.length > 0 || picked) && (
        <button className={styles.colBack} onClick={back}>
          <ChevronIcon /> {picked ? cols[cols.length - 1].name : (cols[cols.length - 2]?.name ?? "Shelf")}
        </button>
      )}
      <div className={styles.columns} ref={strip} data-depth={cols.length + (picked ? 1 : 0)}>
        {cols.map((c, depth) => {
          const next = trail[depth];
          const last = depth === cols.length - 1 && !picked;
          return (
            <motion.div
              key={c.path || "root"}
              className={styles.col}
              data-last={last ? "" : undefined}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={spring}
            >
              {c.folders.map((f) => (
                <button
                  key={f.path}
                  className={styles.colRow}
                  aria-current={next?.path === f.path}
                  aria-disabled={f.locked || undefined}
                  onClick={() => openFolder(depth, f)}
                  title={f.locked ? "Private" : undefined}
                >
                  {f.locked ? <LockedFolderIcon /> : <FolderIcon />}
                  <span className={styles.name}>{f.name}</span>
                  {!f.locked && <ChevronIcon className={styles.colChev} />}
                </button>
              ))}
              {c.links.map((l) => (
                <button
                  key={l.url}
                  className={styles.colRow}
                  aria-current={!next && picked?.url === l.url}
                  onClick={() => pick(depth, l)}
                >
                  <Favicon url={l.url} title={l.title} />
                  <span className={styles.name}>{l.title}</span>
                  {isNew(l) && <span className={styles.newDot} aria-label="New" />}
                </button>
              ))}
            </motion.div>
          );
        })}
        {picked && (
          <motion.div
            key={picked.url}
            className={`${styles.col} ${styles.preview}`}
            data-last=""
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={spring}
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
        )}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- cabinet */

/* Folder stock, a little different each, the way a real drawer is never
   one batch. Greys only, a step apart. */
const STOCK = ["#f2f2f2", "#ebebeb", "#f5f5f5", "#e6e6e6", "#efefef"];

function CabinetView({ root }: { root: Folder }) {
  const [open, setOpen] = useState<string | null>(root.folders.find((f) => !f.locked)?.path ?? null);
  const [nope, setNope] = useState<string | null>(null);
  const n = root.folders.length;
  const drawer = useRef<HTMLDivElement>(null);

  /* On a phone the folder you open can start above the top of the
     screen, with the one before it shut. Once it has settled, bring its
     tab back into view if it is not already. */
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      const el = drawer.current?.querySelector<HTMLElement>("[data-open]");
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      if (top < 120 || top > window.innerHeight * 0.6) {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
      }
    }, 320);
    return () => window.clearTimeout(t);
  }, [open]);
  return (
    <div className={styles.drawer} ref={drawer}>
      {root.folders.map((f, i) => {
        const isOpen = open === f.path;
        /* Tabs walk across the top in thirds, as cut folders do. */
        const tabAt = `${(i % 3) * 33.3}%`;
        return (
          <motion.section
            key={f.path}
            layout
            transition={spring}
            className={styles.folder}
            data-open={isOpen ? "" : undefined}
            data-locked={f.locked ? "" : undefined}
            style={{ "--stock": STOCK[i % STOCK.length], "--tab-at": tabAt, zIndex: isOpen ? n + 1 : i } as CSSProperties}
          >
            <motion.button
              layout="position"
              className={styles.tab}
              onClick={() => {
                if (f.locked) {
                  setNope(f.path);
                  return;
                }
                setOpen(isOpen ? null : f.path);
              }}
              aria-expanded={f.locked ? undefined : isOpen}
              animate={nope === f.path ? { y: [0, -6, 0] } : undefined}
              onAnimationComplete={() => setNope(null)}
            >
              {f.locked && <LockIcon />}
              <span>{f.name}</span>
              {!f.locked && <span className={styles.tabCount}>{f.count}</span>}
            </motion.button>
            <motion.div layout="position" className={styles.folderBody}>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    className={styles.folderInside}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { delay: 0.08 } }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  >
                    <CabinetContents f={f} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.section>
        );
      })}
      {root.links.length > 0 && (
        <div className={styles.loose}>
          {root.links.map((l) => (
            <Card key={l.url} l={l} />
          ))}
        </div>
      )}
    </div>
  );
}

function CabinetContents({ f }: { f: Folder }) {
  return (
    <>
      {f.links.length > 0 && (
        <div className={styles.cards}>
          {f.links.map((l) => (
            <Card key={l.url} l={l} />
          ))}
        </div>
      )}
      {f.folders.map((c) => (
        <div key={c.path} className={styles.sub}>
          <p className={styles.subName}>
            {c.locked ? <LockIcon /> : null}
            {c.name}
            {c.locked ? <span className={styles.private}>Private</span> : <span className={styles.count}>{c.count}</span>}
          </p>
          {!c.locked && <CabinetContents f={c} />}
        </div>
      ))}
    </>
  );
}

function Card({ l }: { l: ShelfLink }) {
  return (
    <a className={styles.card} href={l.url} target="_blank" rel="noreferrer">
      <span className={styles.cardTop}>
        <Favicon url={l.url} title={l.title} />
        {isNew(l) && <span className={styles.newDot} aria-label="New" />}
        <ArrowIcon className={styles.arrow} />
      </span>
      <span className={styles.cardTitle}>{l.title}</span>
      <span className={styles.cardNote}>{l.note ?? host(l.url)}</span>
    </a>
  );
}

/* ----------------------------------------------------------------- index */

function IndexView({ root }: { root: Folder }) {
  const all = useMemo(() => {
    const out: ShelfLink[] = [];
    const walk = (f: Folder) => {
      out.push(...f.links);
      f.folders.forEach(walk);
    };
    walk(root);
    return out.sort((a, b) => (b.added ?? "").localeCompare(a.added ?? ""));
  }, [root]);
  return (
    <ol className={styles.index}>
      {all.map((l) => (
        <motion.li key={l.url} layout="position" transition={spring}>
          <a className={styles.indexRow} href={l.url} target="_blank" rel="noreferrer">
            <Favicon url={l.url} title={l.title} />
            <span className={styles.indexMain}>
              <span className={styles.name}>
                {l.title}
                {isNew(l) && <span className={styles.newDot} aria-label="New" />}
              </span>
              {l.note && <span className={styles.indexNote}>{l.note}</span>}
            </span>
            <span className={styles.indexPath}>{l.folder.split("/").join(" / ")}</span>
            <span className={styles.indexDate}>{shortDate(l.added)}</span>
            <ArrowIcon className={styles.arrow} />
          </a>
        </motion.li>
      ))}
    </ol>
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

function LockIcon() {
  return (
    <svg className={styles.lock} viewBox="0 0 12 12" aria-hidden="true">
      <rect {...stroke} x="2.5" y="5.5" width="7" height="5" rx="1" />
      <path {...stroke} d="M4 5.5V4a2 2 0 0 1 4 0v1.5" />
    </svg>
  );
}

function BoxIcon({ open }: { open: boolean }) {
  return (
    <svg className={styles.box} viewBox="0 0 16 16" aria-hidden="true">
      <rect {...stroke} strokeWidth={1.1} x="2.5" y="2.5" width="11" height="11" rx="1.5" />
      <path {...stroke} strokeWidth={1.1} d="M5.5 8h5" />
      <path {...stroke} strokeWidth={1.1} d="M8 5.5v5" className={styles.boxBar} data-open={open ? "" : undefined} />
    </svg>
  );
}

function LockBoxIcon() {
  return (
    <svg className={styles.box} viewBox="0 0 16 16" aria-hidden="true">
      <rect {...stroke} strokeWidth={1.1} x="3.5" y="7" width="9" height="6.5" rx="1.2" />
      <path {...stroke} strokeWidth={1.1} d="M5.5 7V5.5a2.5 2.5 0 0 1 5 0V7" />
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

function SearchIcon() {
  return (
    <svg className={styles.searchIcon} viewBox="0 0 16 16" aria-hidden="true">
      <circle {...stroke} cx="7" cy="7" r="4.5" />
      <path {...stroke} d="m10.5 10.5 3 3" />
    </svg>
  );
}
