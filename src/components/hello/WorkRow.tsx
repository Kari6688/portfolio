"use client";

import { useState } from "react";
import type { works } from "./facts";
import { calm } from "./sound";
import styles from "./card.module.css";

type Props = { work: (typeof works)[number]; open: boolean; onToggle: () => void };

/** One row of the work panel, and what it opens to. */
export default function WorkRow({ work, open, onToggle }: Props) {
  const [at, setAt] = useState(0);
  const item = work.items[at];
  return (
    <section className={styles.work} data-open={open ? "" : undefined} data-panel="">
      <h2>
        <button
          type="button"
          id={`work-${work.id}`}
          aria-expanded={open}
          aria-controls={`panel-${work.id}`}
          onClick={(e) => {
            onToggle();
            const row = e.currentTarget.closest("section");
            /* Once it has grown, all of it in view. */
            if (!open) setTimeout(() => row?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }), 400);
          }}
        >
          <span className={styles.shot} data-ground={work.ground ? "" : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={work.art} alt="" draggable={false} style={{ objectPosition: work.at }} />
          </span>
          <span className={styles.words}>
            <span>{work.name}</span>
            <span>{work.line}</span>
          </span>
          <i aria-hidden="true" />
        </button>
      </h2>
      <div id={`panel-${work.id}`} className={styles.panel} role="region" aria-labelledby={`work-${work.id}`} inert={!open}>
        <div>
          <div className={styles.inside}>
            {work.items.length > 1 ? (
              <div className={styles.pills} role="group" aria-label="Project">
                {work.items.map((it, i) => (
                  <button key={it.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
                    {it.name}
                  </button>
                ))}
              </div>
            ) : null}
            <div key={item.name} className={styles.item}>
              <div className={styles.shot} data-ground={item.ground ? "" : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.art} alt="" draggable={false} style={{ objectPosition: item.at }} />
              </div>
              <dl>
                <div>
                  <dt>The important part</dt>
                  <dd>{item.point}</dd>
                </div>
                <div>
                  <dt>My role</dt>
                  <dd>{item.role}</dd>
                </div>
                <div>
                  <dt>Impact</dt>
                  <dd>
                    <strong>{item.figure}</strong> {item.impact}
                  </dd>
                </div>
              </dl>
              <a href={item.href} target="_blank" rel="noreferrer" draggable={false}>
                {item.cta} <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
