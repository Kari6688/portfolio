import type { WallBook } from "@/lib/library/types";
import styles from "./wall.module.css";

/** The book's cover, or one drawn from its title when there is no picture. */
export default function Cover({ book, eager }: { book: Pick<WallBook, "title" | "author" | "cover" | "ground" | "ink">; eager?: boolean }) {
  return (
    <span className={styles.cover} style={{ background: book.ground, color: book.ink }}>
      {book.cover ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={book.cover.src}
          width={book.cover.w}
          height={book.cover.h}
          alt=""
          draggable={false}
          loading={eager ? undefined : "lazy"}
        />
      ) : (
        <span className={styles.drawn}>
          <span>{book.title}</span>
          <span>{book.author}</span>
        </span>
      )}
    </span>
  );
}
