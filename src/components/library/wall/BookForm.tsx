"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Cover as CoverPicture, Found, Shelf, WallBook } from "@/lib/library/types";
import { MONTHS, ask, post } from "./ask";
import Cover from "./Cover";
import { RateStars, Star } from "./Stars";
import styles from "./wall.module.css";

/** What a form opens on: a book to change, or the start of a new one. */
export type Draft = Partial<WallBook> & {
  shelf: Shelf;
  /** The recommendation it came from. */
  rec?: string;
  /** Only now finished, so its date starts at today. */
  finished?: boolean;
};

const SHELVES: [Shelf, string][] = [
  ["read", "Read"],
  ["reading", "Reading now"],
  ["tbr", "To be read"],
];

const two = (n: number) => String(n).padStart(2, "0");

/** A photo from a phone is far bigger than a cover needs, and than can be sent. */
async function shrink(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * k);
  canvas.height = Math.round(picture.height * k);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(new Error())), "image/jpeg", 0.9),
  );
}

export default function BookForm({
  start,
  onSaved,
  onDeleted,
  onCancel,
}: {
  start: Draft;
  onSaved: (book: WallBook) => void;
  onDeleted: () => void;
  onCancel: () => void;
}) {
  const isNew = !start.slug;
  const [title, setTitle] = useState(start.title ?? "");
  const [author, setAuthor] = useState(start.author ?? "");
  const [shelf, setShelf] = useState(start.shelf);
  const [cover, setCover] = useState<CoverPicture | undefined>(start.cover);
  const [rating, setRating] = useState(start.rating ?? 0);
  const [favorite, setFavorite] = useState(start.favorite ?? false);
  const [review, setReview] = useState(start.review ?? "");
  const [from, setFrom] = useState(start.from ?? "");

  const now = new Date();
  /* A book just finished was most likely finished today; an old one being
     changed keeps whatever is known. */
  const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  const fresh = isNew || start.finished || start.shelf !== "read";
  const [y0 = "", m0 = "", d0 = ""] = (start.read ?? (fresh ? today : "")).split("-");
  const [year, setYear] = useState(y0);
  const [month, setMonth] = useState(m0);
  const [day, setDay] = useState(d0);
  const days = year && month ? new Date(Number(year), Number(month), 0).getDate() : 31;

  /* Straight to looking it up when it came in as only a title. */
  const [q, setQ] = useState(isNew ? (start.title ?? "") : "");
  const [found, setFound] = useState<Found[] | null>(null);
  const [looking, setLooking] = useState(false);
  const [busy, setBusy] = useState<"" | "cover" | "save">("");
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  /* Which cover was asked for last, so a slow one cannot land over it. */
  const asked = useRef(0);

  useEffect(() => {
    const words = q.trim();
    if (words.length < 2) {
      setFound(null);
      setLooking(false);
      return;
    }
    const stop = new AbortController();
    setLooking(true);
    const id = window.setTimeout(() => {
      ask<{ books: Found[] }>(`/api/library/search?q=${encodeURIComponent(words)}`, { signal: stop.signal })
        .then((r) => {
          if (stop.signal.aborted) return;
          setFound(r.books);
          setError("");
          setLooking(false);
        })
        .catch((e: Error) => {
          if (stop.signal.aborted) return;
          setFound(null);
          setError(e.message);
          setLooking(false);
        });
    }, 400);
    return () => {
      stop.abort();
      window.clearTimeout(id);
    };
  }, [q]);

  const take = async (get: () => Promise<CoverPicture>) => {
    const mine = ++asked.current;
    setBusy("cover");
    setError("");
    try {
      const c = await get();
      if (mine === asked.current) setCover(c);
    } catch (e) {
      if (mine === asked.current) setError((e as Error).message || "Couldn’t use that picture.");
    }
    if (mine === asked.current) setBusy("");
  };

  const pick = (b: Found) => {
    setTitle(b.title);
    setAuthor(b.author);
    setCover(undefined);
    setQ("");
    if (b.cover) void take(() => post<CoverPicture>("/api/library/cover", { url: b.cover!.full }));
    else asked.current += 1;
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy("save");
    setError("");
    try {
      onSaved(
        await post<WallBook>("/api/library/books", {
          slug: start.slug,
          rec: start.rec,
          title,
          author,
          shelf,
          cover,
          rating,
          favorite,
          review,
          from,
          read: [year, year && month, year && month && day && Number(day) <= days ? day : ""]
            .filter(Boolean)
            .join("-"),
        }),
      );
    } catch (err) {
      setError((err as Error).message);
      setBusy("");
    }
  };

  const remove = async () => {
    if (!sure) {
      setSure(true);
      return;
    }
    setBusy("save");
    try {
      await ask(`/api/library/books?slug=${encodeURIComponent(start.slug!)}`, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError((err as Error).message);
      setBusy("");
    }
  };

  const thisYear = now.getFullYear();
  const years = Array.from({ length: 60 }, (_, i) => String(thisYear - i));

  return (
    <form className={styles.form} onSubmit={save}>
      {isNew ? (
        <div className={styles.find}>
          <input
            className={styles.input}
            type="search"
            value={q}
            aria-label="Find a book"
            placeholder="Find a book by title or author"
            autoComplete="off"
            /* Enter here is for the search, not for saving half a book. */
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            onChange={(e) => setQ(e.target.value)}
          />
          {looking ? <p className={styles.quiet} role="status">Looking…</p> : null}
          {!looking && found && !found.length ? (
            <p className={styles.quiet} role="status">Nothing by that name. Fill it in below.</p>
          ) : null}
          {!looking && found?.length ? (
            <ul className={styles.found}>
              {found.map((b) => (
                <li key={b.key}>
                  <button type="button" onClick={() => pick(b)}>
                    <span className={styles.thumb}>
                      {b.cover ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={b.cover.thumb} alt="" />
                      ) : null}
                    </span>
                    <span>
                      <span className={styles.foundTitle}>{b.title}</span>
                      <span className={styles.quiet}>{[b.author, b.year].filter(Boolean).join(", ")}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className={styles.formTop}>
        <div className={styles.formCover} data-busy={busy === "cover" || undefined}>
          <Cover
            eager
            book={{
              title: title || "Title",
              author,
              cover,
              ground: start.ground ?? "#d9cdb8",
              ink: start.ink ?? "#2b2620",
            }}
          />
          <button type="button" className={styles.textButton} onClick={() => file.current?.click()}>
            {busy === "cover" ? "Loading…" : cover ? "Change cover" : "Add a cover"}
          </button>
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f)
                void take(async () => {
                  const body = await shrink(f).catch(() => {
                    throw new Error("Couldn’t read that picture.");
                  });
                  return ask<CoverPicture>("/api/library/cover", {
                    method: "POST",
                    headers: { "content-type": "image/jpeg" },
                    body,
                  });
                });
            }}
          />
        </div>

        <div className={styles.fields}>
          <label>
            <span>Title</span>
            <input className={styles.input} value={title} required maxLength={200} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            <span>Author</span>
            <input className={styles.input} value={author} maxLength={200} onChange={(e) => setAuthor(e.target.value)} />
          </label>
          <div className={styles.segments} role="group" aria-label="Shelf">
            {SHELVES.map(([id, name]) => (
              <button key={id} type="button" aria-pressed={shelf === id} onClick={() => setShelf(id)}>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {shelf === "read" ? (
        <div className={styles.field} role="group" aria-label="Date read">
          <span>Date read</span>
          <div className={styles.date}>
            <select className={styles.input} aria-label="Month" value={month} disabled={!year} onChange={(e) => setMonth(e.target.value)}>
              <option value="">Month</option>
              {MONTHS.map((m, i) => (
                <option key={m} value={two(i + 1)}>{m}</option>
              ))}
            </select>
            <select className={styles.input} aria-label="Day" value={Number(day) <= days ? day : ""} disabled={!year || !month} onChange={(e) => setDay(e.target.value)}>
              <option value="">Day</option>
              {Array.from({ length: days }, (_, i) => (
                <option key={i} value={two(i + 1)}>{i + 1}</option>
              ))}
            </select>
            <select className={styles.input} aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">Year</option>
              {(year && !years.includes(year) ? [...years, year] : years).map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      {shelf !== "tbr" ? (
        <>
          <div className={styles.field}>
            <span>Rating</span>
            <div className={styles.rating}>
              <RateStars value={rating} onChange={setRating} />
              <button type="button" className={styles.favorite} aria-pressed={favorite} onClick={() => setFavorite(!favorite)}>
                Favorite <Star on={favorite} />
              </button>
            </div>
          </div>
          <label className={styles.field}>
            <span>Review</span>
            <textarea className={styles.input} rows={6} maxLength={8000} value={review} onChange={(e) => setReview(e.target.value)} />
          </label>
        </>
      ) : null}

      <label className={styles.field}>
        <span>Recommended by, only you see this</span>
        <input className={styles.input} value={from} maxLength={80} onChange={(e) => setFrom(e.target.value)} />
      </label>

      {error ? <p className={styles.error} role="alert">{error}</p> : null}

      <div className={styles.actions}>
        {start.slug && !start.builtIn ? (
          <button type="button" className={styles.textButton} onClick={remove} onBlur={() => setSure(false)}>
            {sure ? "Delete for good" : "Delete"}
          </button>
        ) : null}
        <span />
        <button type="button" className={styles.button} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.button} data-main disabled={!title.trim() || busy !== ""}>
          {busy === "save" ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
