import CoverVideo from "@/components/ui/CoverVideo";
import type { InternalBlock } from "@/data/internal-tools";
import styles from "./internal.module.css";

/** One block of a tool's write-up. The shapes are in internal-tools.ts. */
export default function InternalBlocks({ blocks }: { blocks: InternalBlock[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "text":
            return (
              <div className={styles.prose} key={i}>
                {block.body.map((p) => (
                  <p className={styles.para} key={p.slice(0, 32)}>
                    {p}
                  </p>
                ))}
              </div>
            );

          case "list":
            return (
              <div className={styles.prose} key={i}>
                {block.lead ? <p className={styles.para}>{block.lead}</p> : null}
                <ul className={styles.bullets}>
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            );

          /* The questions the tool gets asked, set as questions rather
             than as another bulleted list — they are the thing someone
             types, so they are quoted and indented off the measure. */
          /* A lead-in in ink, then the rest of the line in the body
             grey — a learning, not a bullet. */
          case "notes":
            return (
              <ul className={styles.notes} key={i}>
                {block.items.map((note) => (
                  <li className={styles.note} key={note.title}>
                    <span className={styles.noteTitle}>{note.title}</span>{" "}
                    <span className={styles.noteBody}>{note.body}</span>
                  </li>
                ))}
              </ul>
            );

          case "asks":
            return (
              <div className={styles.prose} key={i}>
                {block.lead ? <p className={styles.para}>{block.lead}</p> : null}
                <ul className={styles.asks}>
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            );

          case "video":
            return (
              <figure className={styles.figure} key={block.src}>
                <div
                  className={styles.frame}
                  style={{
                    ...(block.ground ? { background: block.ground } : null),
                    ...(block.ratio ? { ["--ratio" as string]: block.ratio } : null),
                  }}
                >
                  <CoverVideo
                    className={styles.media}
                    src={block.src}
                    webm={block.webm}
                    still={block.still}
                    alt={block.alt}
                  />
                </div>
                {block.caption ? (
                  <figcaption className={styles.caption}>{block.caption}</figcaption>
                ) : null}
              </figure>
            );

          case "image":
            return (
              <figure
                className={`${styles.figure} ${styles.figureShot} ${
                  block.inset ? styles.figureInset : ""
                }`}
                key={block.src}
              >
                <div
                  className={styles.frame}
                  style={block.ground ? { background: block.ground } : undefined}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.media} src={block.src} alt={block.alt} loading="lazy" />
                </div>
                {block.caption ? (
                  <figcaption className={styles.caption}>{block.caption}</figcaption>
                ) : null}
              </figure>
            );
        }
      })}
    </>
  );
}
