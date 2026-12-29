"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import ContactLink from "@/components/shell/ContactLink";
import { site } from "@/data/site";
import { jobs, tints, ways, wins, type Way } from "./facts";
import LibraryPass from "./LibraryPass";
import CardPack from "./CardPack";
import HelloCard from "./HelloCard";
import styles from "./hello.module.css";

type Props = {
  /** Set by a link that was sent: that one way, and nothing to choose. */
  sent?: Way;
  to?: string;
  tint?: number;
  embedded?: boolean;
};

const parts = { library: LibraryPass, badge: HelloCard, pack: CardPack };

/** A foot link's words, with the arrow that says it leads out. */
const out = (words: string) => (
  <>
    {words} <span className={styles.out} aria-hidden="true">↗</span>
  </>
);

/**
 * Day 28 — a cover letter you can play with.
 *
 * A card that turns over to her work, and greets the company its link
 * names: /hello?to=Figma&as=badge.
 *
 * Two earlier ways of saying it, the library card and the card pack, are
 * off the page but still open from a link (?as=library, ?as=pack).
 */
export default function CoverLetter({ sent, to = "", tint = 0, embedded = false }: Props) {
  const way = sent ?? "badge";
  const company = to.trim();
  const now = ways.find((w) => w.id === way)!;
  const Part = parts[way];
  const mail = `mailto:${site.email}?subject=${encodeURIComponent(company ? `Hello from ${company}` : "Hello")}`;

  return (
    <main
      className={styles.page}
      data-way={way}
      data-embedded={embedded ? "" : undefined}
      style={{ "--tint": tints[tint].hex } as CSSProperties}
    >
      <div className={styles.bar}>
        {sent ? (
          <Link href="/" className={styles.name}>
            {site.name}
          </Link>
        ) : embedded ? null : (
          <BackLink className={styles.back} />
        )}
      </div>

      <header className={styles.hello}>
        <h1>{company ? `Hello ${company},` : "Hello there,"}</h1>
        <p>{now.line}</p>
      </header>

      <Part key={way} company={company || "Your team"} mail={mail} />

      <footer className={`${styles.foot} bit bit-14`}>
        {site.links.filter((l) => l.href.startsWith("http")).map((l) => (
          <ContactLink key={l.label} label={out(l.label === "Linkedin" ? "LinkedIn" : l.label)} href={l.href} />
        ))}
        <ContactLink label={out("Email")} href={mail} cta="Copy email" copy={site.email} />
        <ContactLink label={out("Resume")} href="/resume.pdf" cta="Download" download />
        <ContactLink label={out("My work")} href="/" newTab={embedded} />
      </footer>

      {/* The same letter for a screen reader, in the order it is worth hearing. */}
      <section className="visually-hidden" aria-label="In plain words">
        <p>{site.name}, {site.role[0].toLowerCase()}, Toronto. English, French and Russian.</p>
        <ul>
          {[...jobs].reverse().map((j) => (
            <li key={j.role}>{j.role}, {j.place}, {j.out} to {j.back || "now"}</li>
          ))}
          {wins.map((w) => (
            <li key={w.id}>{w.name}: {w.figure} {w.label}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
