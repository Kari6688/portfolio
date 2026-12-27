"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import { site } from "@/data/site";
import { cleanName, holders, jobs, linkFor, NAME_MAX, tints, ways, wins, type Holder, type Way } from "./facts";
import LibraryPass from "./LibraryPass";
import CardPack from "./CardPack";
import StaffBadge from "./StaffBadge";
import styles from "./hello.module.css";

type Props = {
  /** Set by a link that was sent: that one way, and nothing to choose. */
  sent?: Way;
  to?: string;
  tint?: number;
  holder?: Holder;
  embedded?: boolean;
};

const parts = { library: LibraryPass, badge: StaffBadge, pack: CardPack };

/**
 * Day 27 — a cover letter you can play with.
 *
 * A staff badge, already made out to the company, to swing and tap in.
 * Bare, the page is where a letter is made: pick a holder, type who it is
 * for, copy the link. Opened from one of those links it is only the letter.
 *
 * Two earlier ways of saying it, the library card and the card pack, are
 * off the page but still open from a link (?as=library, ?as=pack).
 */
export default function CoverLetter({ sent, to = "", tint = 0, holder = "black", embedded = false }: Props) {
  const way = sent ?? "badge";
  const [held, setHeld] = useState<Holder>(holder);
  const [name, setName] = useState(to);
  const [colour, setColour] = useState(tint);
  const [making, setMaking] = useState(false);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const maker = useRef<HTMLButtonElement>(null);

  const company = name.trim();
  const now = ways.find((w) => w.id === way)!;
  const Part = parts[way];
  const link = linkFor(way, company, colour, held);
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
      data-holder={way === "badge" ? held : undefined}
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
            {embedded ? <span /> : <BackLink className={styles.back} />}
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
                    <div className={styles.tints} role="group" aria-label="Colour">
                      {tints.map((t, i) => (
                        <button key={t.name} type="button" aria-label={t.name} aria-pressed={i === colour} style={{ "--c": t.hex } as CSSProperties} onClick={() => { setColour(i); setCopied(""); }} />
                      ))}
                    </div>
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

      {way === "badge" ? (
        <div className={styles.holders} role="group" aria-label="Holder">
          {holders.map((h) => (
            <button key={h.id} type="button" data-holder={h.id} aria-pressed={h.id === held} aria-label={h.label} title={h.label} onClick={() => { setHeld(h.id); setCopied(""); }}>
              <i />
            </button>
          ))}
        </div>
      ) : null}

      <Part key={way} company={company || "Your team"} mail={mail} holder={held} />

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
