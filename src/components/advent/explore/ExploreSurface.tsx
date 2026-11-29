"use client";

import { useState } from "react";
import Identity from "@/components/shell/Identity";
import Wall from "./Wall";
import Stage from "./Stage";
import Reel from "./Reel";
import Grid from "./Grid";
import styles from "../advent.module.css";

const VIEWS = [
  {
    key: "wall",
    name: "A — The wall",
    line: "All twenty-five running at once. One scroll and you have seen the lot.",
    node: <Wall />,
  },
  {
    key: "stage",
    name: "B — The stage",
    line: "One at full size, with the whole set as a row of numbers under it.",
    node: <Stage />,
  },
  {
    key: "reel",
    name: "C — The reel",
    line: "One scroll, each interaction next to the problem it is about.",
    node: <Reel />,
  },
  {
    key: "grid",
    name: "D — The filtered wall",
    line: "A masonry of their own shapes, with four chips to ask it a question.",
    node: <Grid />,
  },
] as const;

/**
 * Four layouts for one link, side by side to choose between.
 *
 * Not a page of the site — it is noindex and off every menu. It exists
 * to be looked at once and then for three quarters of it to be deleted.
 */
export default function ExploreSurface() {
  const [view, setView] = useState<(typeof VIEWS)[number]["key"]>("wall");
  const current = VIEWS.find((v) => v.key === view)!;

  return (
    <div className={styles.page}>
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <Identity />
        </div>

        <div className={styles.bodyMain}>
          <header className={styles.head}>
            <p className={`${styles.eyebrow} bit`}>Pick one</p>
            <h1 className={`${styles.title} display`}>One link, four shapes.</h1>
            <p className={styles.blurb}>
              The same twenty-five behind the same single URL. Three of them
              are built, so twenty-two of the slots say so — what is being
              chosen here is the arrangement, not the contents.
            </p>
          </header>

          <div className={styles.switcher} role="tablist" aria-label="Layouts">
            {VIEWS.map((v) => (
              <button
                key={v.key}
                type="button"
                role="tab"
                aria-selected={v.key === view}
                className={`${styles.switchBtn} bit`}
                data-on={v.key === view ? "" : undefined}
                onClick={() => setView(v.key)}
              >
                {v.name}
              </button>
            ))}
          </div>

          <p className={styles.switchLine}>{current.line}</p>

          <div className={styles.viewport}>{current.node}</div>
        </div>
      </div>
    </div>
  );
}
