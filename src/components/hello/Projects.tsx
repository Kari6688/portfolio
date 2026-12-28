"use client";

import { useRef, useState } from "react";
import { liveDays, projects } from "./facts";
import { calm } from "./sound";
import styles from "./card.module.css";

/** The projects, folded into one line until they are asked for. */
export default function Projects() {
  const [open, setOpen] = useState(false);
  /* Counted when it is opened, by the visitor's clock, as the wall does. */
  const [live, setLive] = useState(0);
  const all = useRef<HTMLElement>(null);
  return (
    <section ref={all} className={styles.projects} data-open={open ? "" : undefined} data-panel="">
      <h2>
        <button
          type="button"
          id="hello-projects"
          aria-expanded={open}
          aria-controls="hello-projects-list"
          onClick={() => {
            setOpen(!open);
            setLive(liveDays());
            /* Once it has grown, all of it in view, or its top if it can't be. */
            if (!open)
              setTimeout(() => {
                const el = all.current;
                if (el) el.scrollIntoView({ block: el.offsetHeight > window.innerHeight ? "start" : "nearest", behavior: calm() ? "auto" : "smooth" });
              }, 400);
          }}
        >
          Projects <span>{projects.length}</span>
          <i aria-hidden="true" />
        </button>
      </h2>
      <div id="hello-projects-list" className={styles.panel} role="region" aria-labelledby="hello-projects" inert={!open}>
        <ul>
          {projects.map((p) => (
            <li key={p.name}>
              <a href={p.href} target="_blank" rel="noreferrer" draggable={false}>
                <span className={styles.shot} data-ground={p.ground ? "" : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.art} alt="" draggable={false} style={{ objectPosition: p.at }} />
                </span>
                <span className={styles.words}>
                  <span className={styles.title}>
                    {p.name} <small>{p.role}</small>
                  </span>
                  <span className={styles.point}>{p.point}</span>
                  <span>
                    <b>{p.href === "/31" ? live : p.figure}</b> {p.impact}
                  </span>
                </span>
                <span className={styles.out} aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
