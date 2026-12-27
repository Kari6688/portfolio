"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import { site } from "@/data/site";
import { cleanName, jobs, linkFor, NAME_MAX, tints, ways, wins, type Way } from "./facts";
import LibraryPass from "./LibraryPass";
import CardPack from "./CardPack";
import StaffBadge from "./StaffBadge";
import styles from "./hello.module.css";

type Props = {
  /** Set by a link that was sent: that one way, and nothing to choose. */
  sent?: Way;
  to?: string;
  tint?: number;
  embedded?: boolean;
};

const parts = { library: LibraryPass, badge: StaffBadge, pack: CardPack };

/**
 * Day 27 — a cover letter you can play with.
 *
 * The same few facts three ways: a library card to stamp, a staff badge
 * to tap in, a pack of cards to tear open. Bare, the page is where a
 * letter is made: pick a way, type who it is for, copy the link. Opened
 * from one of those links it is only the letter.
 */
export default function CoverLetter({ sent, to = "", tint = 0, embedded = false }: Props) {
  const [way, setWay] = useState<Way>(sent ?? "library");
  const [name, setName] = useState(to);
  const [colour, setColour] = useState(tint);
  const [making, setMaking] = useState(false);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const maker = useRef<HTMLButtonElement>(null);

  const company = name.trim();
  const now = ways.find((w) => w.id === way)!;
  const Part = parts[way];
  const link = linkFor(way, company, colour);
  const mail = `mailto:${site.email}?subject=${encodeURIComponent(company ? `Hello from ${company}` : "Hello")}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + link);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  };

  return (
    <main
      className={styles.page}
      data-way={way}
      data-embedded={embedded ? "" : undefined}
      style={{ "--tint": tints[colour].hex } as CSSProperties}
    >
      <div className={styles.bar}>
        {sent ? (
          <Link href="/" className={styles.name}>
            {site.name}
          </Link>
        ) : (
          <>
            {embedded ? null : <BackLink className={styles.back} />}
            <div className={styles.ways} role="group" aria-label="Kind of letter">
              {ways.map((w) => (
                <button key={w.id} type="button" aria-pressed={w.id === way} onClick={() => { setWay(w.id); setCopied(""); }}>
                  {w.label}
                </button>
              ))}
            </div>
            <div
              className={styles.make}
              onKeyDown={(e) => {
                if (e.key === "Escape" && making) {
                  e.preventDefault();
                  setMaking(false);
                  maker.current?.focus();
                }
              }}
            >
              <button ref={maker} type="button" className={styles.makeOpen} aria-expanded={making} onClick={() => setMaking((v) => !v)}>
                {making ? "Done" : "Address it"}
              </button>
              {making ? (
                <form className={styles.maker} onSubmit={(e) => { e.preventDefault(); void copy(); }}>
                  <label>
                    Who is it for?
                    <input
                      autoFocus
                      value={name}
                      maxLength={NAME_MAX}
                      placeholder="Company name"
                      autoComplete="off"
                      onChange={(e) => { setName(cleanName(e.target.value)); setCopied(""); }}
                    />
                  </label>
                  {/* The library card is green whoever it is for. */}
                  {way === "library" ? null : (
                    <div className={styles.tints} role="group" aria-label="Colour">
                      {tints.map((t, i) => (
                        <button key={t.name} type="button" aria-label={t.name} aria-pressed={i === colour} style={{ "--c": t.hex } as CSSProperties} onClick={() => { setColour(i); setCopied(""); }} />
                      ))}
                    </div>
                  )}
                  <button type="submit" className={styles.copy}>
                    {copied === "yes" ? "Copied" : "Copy link"}
                  </button>
                  <a href={link} target="_blank" rel="noreferrer" className={styles.see}>
                    {copied === "no" ? "Couldn’t copy. Open it instead" : "See what they see"}
                  </a>
                </form>
              ) : null}
            </div>
          </>
        )}
      </div>

      <header className={styles.hello}>
        <h1>{company ? `Hello ${company},` : "Hello there,"}</h1>
        <p>{now.line}</p>
      </header>

      <Part key={way} company={company || "Your team"} mail={mail} />

      <footer className={styles.foot}>
        <a href={mail}>Email me</a>
        <a href="/resume.pdf" target="_blank" rel="noreferrer">Resume</a>
        <Link href="/" target={embedded ? "_blank" : undefined}>All my work</Link>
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
