"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { library } from "@/data/library";
import { arrange } from "@/components/library/shelf-order";
import { curve, eased } from "@/components/library/motion-curve";
import PhysicsStack, { type StackTune } from "@/components/library/PhysicsStack";
import styles from "../advent.module.css";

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
 * Day two — the stack that is on the library page on a phone, in
 * whatever box it is standing in. The same books, the same physics and
 * the same two gestures: drag one, or tap one to pull it out.
 */
export default function LibraryStack() {
  const shelf = useMemo(() => arrange(library), []);
  const first = Math.max(
    0,
    library.findIndex((b) => b.status === "reading"),
  );
  const [selected, setSelected] = useState(first);
  const [restack, setRestack] = useState(0);
  const book = library[selected];

  return (
    <div className={styles.stackDemo}>
      <p className={styles.stackSay}>
        <span className={styles.stackTitle}>{book.title}</span>
        <span className={styles.stackAuthor}>{book.author}</span>
      </p>
      <PhysicsStack
        className={styles.stackBox}
        shelf={shelf}
        selected={selected}
        onSelect={setSelected}
        tune={TUNE}
        restack={restack}
        onTidy={() => setRestack((n) => n + 1)}
      />
      <p className={`${styles.demoNote} bit`}>
        Drag a book · tap one to pull it out ·{" "}
        <Link href="/library" className={styles.demoLink}>
          on the library page
        </Link>
      </p>
    </div>
  );
}
