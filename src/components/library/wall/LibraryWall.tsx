"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { ChevronDown, Plus, X } from "lucide-react";
import { order, type Recommendation, type WallBook } from "@/lib/library/types";
import { ask, when } from "./ask";
import BookForm, { type Draft } from "./BookForm";
import Cover from "./Cover";
import Recommend from "./Recommend";
import { Star, Stars } from "./Stars";
import styles from "./wall.module.css";

export type WallProps = {
  books: WallBook[];
  recs: Recommendation[];
  /** Karima, signed in. Everyone else is sent only what is public. */
  mine: boolean;
  /** Somewhere to keep things, and a way for her to read them. */
  ready: boolean;
  /** The book in the address, if there is one. */
  open: string | null;
};

type View = "read" | "tbr" | "recs";

const inUrl = () => new URLSearchParams(window.location.search).get("book");

export default function LibraryWall({ books: sent, recs: sentRecs, mine, ready, open }: WallProps) {
  const router = useRouter();
  const [, start] = useTransition();
  /* Kept here as well as sent, so a save shows at once. The refresh behind
     it can be dropped by the router when the address changes with it. */
  const [books, setBooks] = useState(sent);
  const [recs, setRecs] = useState(sentRecs);
  useEffect(() => setBooks(sent), [sent]);
  useEffect(() => setRecs(sentRecs), [sentRecs]);
  const [view, setView] = useState<View>("read");
  const [shelf, setShelf] = useState("all");
  const [favorites, setFavorites] = useState(false);
  const [slug, setSlug] = useState(open);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  /* Each book has an address of its own, so one can be sent to someone and
     Back closes it. */
  useEffect(() => {
    const sync = () => {
      setSlug(inUrl());
      setDraft(null);
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const show = (next: string | null) => {
    if (next === inUrl()) return setSlug(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("book", next);
    else url.searchParams.delete("book");
    window.history[next && !slug ? "pushState" : "replaceState"](null, "", url);
    setSlug(next);
  };

  const read = useMemo(() => books.filter((b) => b.shelf !== "tbr"), [books]);
  const tbr = useMemo(() => books.filter((b) => b.shelf === "tbr"), [books]);
  const years = useMemo(() => {
    const n = new Map<string, number>();
    for (const b of read) {
      const y = b.read?.slice(0, 4);
      if (y) n.set(y, (n.get(y) ?? 0) + 1);
    }
    return [...n].sort(([a], [b]) => b.localeCompare(a));
  }, [read]);
  const anyFavorite = read.some((b) => b.favorite);

  /* A shelf can empty under you when its last book is changed. */
  const on = years.some(([y]) => y === shelf) ? shelf : "all";
  const shown =
    view === "tbr"
      ? tbr
      : read.filter(
          (b) =>
            (on === "all" || b.read?.startsWith(on)) &&
            (!(favorites && anyFavorite) || b.favorite),
        );
  const book = slug ? books.find((b) => b.slug === slug) : undefined;

  const refresh = () => start(() => router.refresh());
  const close = () => {
    setDraft(null);
    show(null);
  };

  const dismiss = async (rec: Recommendation) => {
    setError("");
    try {
      await ask(`/api/library/recommend?id=${rec.id}`, { method: "DELETE" });
      setRecs((all) => all.filter((r) => r.id !== rec.id));
      refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const shelves: [string, string, number][] = [
    ["all", "All", read.length],
    ...years.map(([y, n]): [string, string, number] => [y, y, n]),
  ];
  const [, shelfName, shelfCount] = shelves.find(([id]) => id === on)!;

  return (
    <section className={styles.wall}>
      <header className={styles.head}>
        <div>
          <h1 className={`${styles.title} display`}>Library.</h1>
          <p className={styles.blurb}>Some of my favorites and what I&rsquo;m currently reading.</p>
        </div>
        {mine && ready ? (
          <button
            type="button"
            className={styles.plus}
            aria-label="Add a book"
            onClick={() => setDraft({ shelf: view === "tbr" ? "tbr" : "read" })}
          >
            <Plus aria-hidden="true" />
          </button>
        ) : ready ? (
          <Recommend />
        ) : null}
      </header>

      {mine ? (
        <div className={styles.views} role="group" aria-label="My lists">
          {(
            [
              ["read", "Read", read.length],
              ["tbr", "To be read", tbr.length],
              ["recs", "Recommended", recs.length],
            ] as const
          ).map(([id, name, n]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {name} <span>{n}</span>
            </button>
          ))}
        </div>
      ) : null}
      {mine && !ready ? (
        <p className={styles.quiet}>Nothing can be saved yet: the Vercel project needs an Upstash Redis store.</p>
      ) : null}

      {view === "read" ? (
        <div className={styles.filters}>
          <Menu.Root modal={false}>
            <Menu.Trigger className={styles.pill}>
              {shelfName} <span>{shelfCount}</span>
              <ChevronDown aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner className={styles.float} side="bottom" align="start" sideOffset={6} collisionPadding={16}>
                <Menu.Popup className={styles.menu}>
                  <Menu.RadioGroup value={on} onValueChange={(v) => setShelf(v as string)}>
                    {shelves.map(([id, name, n]) => (
                      <Menu.RadioItem key={id} value={id} className={styles.option} closeOnClick>
                        {name} <span>{n}</span>
                      </Menu.RadioItem>
                    ))}
                  </Menu.RadioGroup>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          {anyFavorite ? (
            <button type="button" className={styles.favorite} aria-pressed={favorites} onClick={() => setFavorites(!favorites)}>
              Favorites <Star />
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? <p className={styles.error} role="alert">{error}</p> : null}

      {view === "recs" ? (
        recs.length ? (
          <ul className={styles.recs}>
            {recs.map((r) => (
              <li key={r.id}>
                <div>
                  <p>{r.title}</p>
                  <p className={styles.quiet}>
                    {r.from || "Someone"},{" "}
                    <time dateTime={r.at} suppressHydrationWarning>
                      {new Date(r.at).toLocaleDateString("en-US", { month: "long", day: "numeric" })}
                    </time>
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.button}
                  onClick={() => setDraft({ shelf: "tbr", title: r.title, from: r.from, rec: r.id })}
                >
                  Add to list
                </button>
                <button type="button" className={styles.icon} aria-label={`Dismiss ${r.title}`} onClick={() => dismiss(r)}>
                  <X aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No one has sent a book yet.</p>
        )
      ) : shown.length ? (
        <ul className={styles.grid}>
          {shown.map((b, i) => (
            <li key={b.slug}>
              <button type="button" className={styles.book} onClick={() => show(b.slug)}>
                <span className={styles.stand}>
                  <Cover book={b} eager={i < 6} />
                </span>
                <span className={styles.caption}>
                  <span className={styles.captionTitle}>{b.title}</span>
                  <span className={styles.captionAuthor}>{b.author}</span>
                  {b.shelf === "reading" ? (
                    <span className={styles.now}>Reading now</span>
                  ) : b.rating ? (
                    <Stars n={b.rating} />
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>
          {view === "tbr" ? "Nothing on the list yet. Add one with the plus." : "Nothing on this shelf."}
        </p>
      )}

      <Dialog.Root
        open={!!draft || !!book}
        onOpenChange={(o, e) => {
          if (o) return;
          /* A stray tap outside should not throw away a half-written review. */
          if (draft && e.reason === "outside-press") return;
          if (draft && book) setDraft(null);
          else close();
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className={styles.backdrop} />
          <Dialog.Viewport className={styles.viewport}>
            <Dialog.Popup className={styles.sheet}>
              <Dialog.Close className={`${styles.icon} ${styles.close}`} aria-label="Close">
                <X aria-hidden="true" />
              </Dialog.Close>
              {draft ? (
                <>
                  <Dialog.Title className={styles.formTitle}>{draft.slug ? "Edit book" : "Add a book"}</Dialog.Title>
                  <BookForm
                    key={draft.slug ?? draft.rec ?? "new"}
                    start={draft}
                    onCancel={() => (book ? setDraft(null) : close())}
                    onDeleted={() => {
                      setBooks((all) => all.filter((b) => b.slug !== draft.slug));
                      close();
                      refresh();
                    }}
                    onSaved={(b) => {
                      const { note, builtIn } = draft;
                      setBooks((all) =>
                        [...all.filter((x) => x.slug !== b.slug), { note, builtIn, ...b }].sort(order),
                      );
                      setRecs((all) => all.filter((r) => r.id !== draft.rec));
                      /* Over to wherever the book now is. */
                      setView(b.shelf === "tbr" ? "tbr" : "read");
                      setShelf("all");
                      setFavorites(false);
                      close();
                      refresh();
                    }}
                  />
                </>
              ) : book ? (
                <Details book={book} mine={mine && ready} onEdit={setDraft} />
              ) : null}
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}

function Details({ book, mine, onEdit }: { book: WallBook; mine: boolean; onEdit: (d: Draft) => void }) {
  const rows: [string, React.ReactNode][] = [];
  if (book.rating) rows.push(["Rating", <Stars key="r" n={book.rating} />]);
  rows.push([
    "Shelf",
    <span key="s" className={styles.tag}>
      {book.shelf === "tbr" ? "To be read" : book.shelf === "reading" ? "Reading now" : (book.read?.slice(0, 4) ?? "Read")}
    </span>,
  ]);
  if (book.shelf === "read" && book.read) rows.push(["Date read", when(book.read)]);
  if (book.from) rows.push(["From", book.from]);

  return (
    <article>
      <div className={styles.detailTop}>
        <div className={styles.detailCover}>
          <Cover book={book} eager />
        </div>
        <div>
          <Dialog.Title className={styles.detailTitle}>{book.title}</Dialog.Title>
          <p className={styles.detailAuthor}>{book.author}</p>
          <dl className={styles.facts}>
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {mine ? (
            <div className={styles.mine}>
              {book.shelf !== "read" ? (
                <button type="button" className={styles.button} data-main onClick={() => onEdit({ ...book, shelf: "read", finished: true })}>
                  I’ve read it
                </button>
              ) : null}
              <button type="button" className={styles.button} onClick={() => onEdit(book)}>Edit</button>
            </div>
          ) : null}
        </div>
      </div>
      {book.note || book.review ? (
        <div className={styles.words}>
          {book.note ? (
            <section>
              <h3>About</h3>
              <p>{book.note}</p>
            </section>
          ) : null}
          {book.review ? (
            <section>
              <h3>Review</h3>
              {book.review.split(/\n\s*\n/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </section>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
