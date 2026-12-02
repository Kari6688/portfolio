"use client";

import { useDialKit } from "dialkit";
import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import Shelf from "./Shelf";
import styles from "./library.module.css";

/**
 * The library — a shelf that gets added to rather than a project that gets
 * finished, so the page says how many are on it and leaves the rest to the
 * books.
 */
export default function LibrarySurface() {
  /*
    The shelf's numbers, live: the books, the plank they stand on, and the
    page around them. Shown in development or behind ?dials; with it shut
    these are the defaults and the page renders as the stylesheet says.
    Each lands as a --dial-* variable that the stylesheet reads with its
    own value as the fallback.
  */
  const dials = useDialKit(
    "Library",
    {
      books: {
        /* Height of the tallest book, in rem. */
        height: [18, 10, 28, 0.25],
        /* Thickness of a drawn spine, as a multiple of its photo's. */
        thickness: [1, 0.6, 1.8, 0.05],
        /* Between books, in rem. */
        gap: [0.25, 0, 1.5, 0.0625],
        /* How far the books by the cover-out one tip into it. */
        lean: [5.5, 0, 14, 0.5],
        /* Light and shade across spines and covers. */
        shading: [1, 0, 1, 0.05],
        /* The side of the block you see past each book, in rem. */
        depth: [0.3125, 0, 1, 0.03125],
        /* The page edges beside a cover-out book, in rem. */
        pages: [0.5, 0, 1.25, 0.03125],
        /* On a phone: the longest book in the stack, in rem. */
        stack: [19, 12, 26, 0.25],
        /* Strength of the shadow each book casts. */
        shadow: [1, 0, 2.5, 0.05],
      },
      shelf: {
        /* The plank's front edge, in rem. */
        thickness: [1.125, 0, 2.5, 0.0625],
        /* How far it runs past the books each side, in rem. */
        overhang: [2, 0, 6, 0.125],
        color: "#ffffff",
        /* The shadow it throws on the wall. */
        shadow: [1, 0, 2.5, 0.05],
      },
      page: {
        background: "#fcfcfc",
        /* The room above the shelf, in rem. */
        top: [6, 2, 14, 0.25],
      },
    },
    { id: "library", persist: true },
  );

  /*
    A dial only speaks once it has been moved. Left at its default the
    variable is not set at all, and the stylesheet's own value stands —
    which for the book height is fluid with the window, something no
    single number on a slider could be.
  */
  const moved = (v: number, d: number, unit = "") =>
    v === d ? undefined : `${v}${unit}`;
  const entries: [string, string | undefined][] = [
    ["--dial-book-h", moved(dials.books.height, 18, "rem")],
    ["--dial-spine-k", moved(dials.books.thickness, 1)],
    ["--dial-gap", moved(dials.books.gap, 0.25, "rem")],
    ["--dial-lean", moved(dials.books.lean, 5.5, "deg")],
    ["--dial-shade", moved(dials.books.shading, 1)],
    ["--dial-side", moved(dials.books.depth, 0.3125, "rem")],
    ["--dial-pages", moved(dials.books.pages, 0.5, "rem")],
    ["--dial-shadow", moved(dials.books.shadow, 1)],
    ["--dial-stack", moved(dials.books.stack, 19, "rem")],
    ["--dial-plank-h", moved(dials.shelf.thickness, 1.125, "rem")],
    ["--dial-overhang", moved(dials.shelf.overhang, 2, "rem")],
    ["--dial-plank-shadow", moved(dials.shelf.shadow, 1)],
    ["--dial-top", moved(dials.page.top, 6, "rem")],
    [
      "--dial-plank",
      dials.shelf.color.toLowerCase() === "#ffffff"
        ? undefined
        : dials.shelf.color,
    ],
  ];
  const vars: Record<string, string> = Object.fromEntries(
    entries.filter((e): e is [string, string] => e[1] !== undefined),
  );
  /* The paper too: left alone the page keeps the theme's own. */
  if (dials.page.background.toLowerCase() !== "#fcfcfc") {
    vars.background = dials.page.background;
  }

  return (
    <div className={styles.page} style={vars}>
      {/*
        One two-column block rather than a head with the shelf loose
        under it. The shelf, the heading and the sign-off all want to
        start at the same place, and that place is wherever the identity
        happens to end — which moves with the viewport, so it is better
        held by a column than written down as a number.
      */}
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <Identity />
        </div>

        <div className={styles.bodyMain}>
          <header className={styles.head}>
            <h1 className={`${styles.title} display`}>Library.</h1>
            <p className={styles.blurb}>
              Some of my favorites and what I&rsquo;m currently reading.
              {/* The second sentence starts its own line rather than
                  running on from the first. */}
              <br />
              My neverending TBR (to-be-read) coming soon!
            </p>
          </header>

          <Shelf />

          <SiteFooter />
        </div>
      </div>

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active="library" />
        </div>
      </div>
    </div>
  );
}
