"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { library } from "@/data/library";
import { arrange } from "@/components/library/shelf-order";
import { curve, eased } from "@/components/library/motion-curve";
import PhysicsStack, { type StackTune } from "@/components/library/PhysicsStack";
import styles from "./about.module.css";

/* The library's own defaults, as the dials on /library leave them. */
const TUNE: StackTune = {
  gravity: 1,
  friction: 0.4,
  bounce: 0.05,
  pullDistance: 145,
  pull: curve(
    { type: "spring", stiffness: 121, damping: 32, mass: 3.7 },
    eased(1.2, [0.3, 1.1, 0.4, 1]),
  ),
};

/**
 * The library, as the stack from its phone layout: every book a body
 * with weight and grip. Drag one, or tap one to pull it out, and the
 * ones lying on it come down. The label under it goes to /library.
 */
export default function BookStack({ slugs }: { slugs: string[] }) {
  /* Only the ones still on the shelf: she can take a book off /library. */
  const books = useMemo(() => library.filter((b) => slugs.includes(b.slug)), [slugs]);
  const shelf = useMemo(() => arrange(books), [books]);
  const [selected, setSelected] = useState(() =>
    Math.max(
      0,
      books.findIndex((b) => b.status === "reading"),
    ),
  );
  const [restack, setRestack] = useState(0);

  return (
    <div className={styles.stackCard}>
      <PhysicsStack
        className={styles.stackBox}
        shelf={shelf}
        selected={selected}
        onSelect={setSelected}
        tune={TUNE}
        restack={restack}
        onTidy={() => setRestack((n) => n + 1)}
      />
      <Link
        href="/library"
        className={`${styles.stackLabel} bit`}
        draggable={false}
      >
        <span>Library</span>
        <span>{slugs.length} books</span>
      </Link>
    </div>
  );
}
