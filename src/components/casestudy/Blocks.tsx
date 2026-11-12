import type { ReactNode } from "react";
import type { Block } from "@/data/case-studies/types";
import Reveal from "@/components/Reveal";
import BeforeAfter from "./BeforeAfter";
import Screens from "./Screens";
import Compare from "./Compare";
import ProblemAreas from "./ProblemAreas";
import SplitShowcase from "./SplitShowcase";
import styles from "./casestudy.module.css";

/** Every grey box in the Figma is an image slot waiting for artwork. */
function Placeholder({ label, ratio }: { label: string; ratio?: number }) {
  return (
    <div
      className={`${styles.figureBox} ph`}
      style={ratio ? ({ ["--ratio" as string]: String(ratio) } as object) : undefined}
      role="img"
      aria-label={label}
    >
      <span className={`ph-label bit`}>{label}</span>
    </div>
  );
}

/**
 * The slot, filled or not. The label does double duty — it is what the
 * placeholder prints and what the artwork is described as — so a slot that
 * gains a file keeps everything it already said about itself.
 *
 * No aspect-ratio is forced on real art: an SVG carries its own from its
 * viewBox, and a `ratio` in the data is a guess at what is coming, which
 * would letterbox or crop whatever actually arrives.
 */
function Art({ label, src, ratio }: { label: string; src?: string; ratio?: number }) {
  if (!src) return <Placeholder label={label} ratio={ratio} />;
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img className={styles.figureArt} src={src} alt={label} loading="lazy" />
  );
}

/*
  The three marks for a `coverage` row: one 24-unit grid, one 1.7 stroke,
  round joins. Drawn here rather than imported because three outlines at
  this size are smaller than the import that would fetch them, and
  because they have to agree with each other exactly — a parcel at one
  weight beside a truck at another reads as two sets.
*/
const COVER_ICONS: Record<string, ReactNode> = {
  parcel: (
    <>
      <path d="M12 3.2 20.4 7.6v8.8L12 20.8 3.6 16.4V7.6Z" />
      <path d="m3.6 7.6 8.4 4.4 8.4-4.4" />
      <path d="M12 12v8.8" />
    </>
  ),
  home: (
    <>
      <path d="M4 10.2 12 3.6l8 6.6" />
      <path d="M5.8 11.8v8.6h12.4v-8.6" />
      <path d="M10 20.4v-5h4v5" />
    </>
  ),
  truck: (
    <>
      <path d="M2.8 5.8h10.4v10H2.8Z" />
      <path d="M13.2 9.2h3.6l2.4 2.8v3.8h-6Z" />
      <circle cx="7" cy="17.6" r="1.9" />
      <circle cx="16.4" cy="17.6" r="1.9" />
    </>
  ),
};

export default function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        const key = `${block.type}-${i}`;

        switch (block.type) {
          case "text":
            return (
              <Reveal key={key} className={styles.text}>
                {block.body.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </Reveal>
            );

          case "lede":
            return (
              <Reveal key={key}>
                <p className={styles.lede}>{block.body}</p>
              </Reveal>
            );

          case "quote":
            return (
              <Reveal key={key}>
                <blockquote className={styles.quote}>{block.body}</blockquote>
              </Reveal>
            );

          case "callout":
            return (
              <Reveal key={key}>
                <aside className={styles.callout}>
                  {block.icon ? (
                    <span className={styles.calloutIcon} aria-hidden="true">
                      {block.icon}
                    </span>
                  ) : null}
                  <div>
                    {block.title ? (
                      <p className={styles.calloutTitle}>{block.title}</p>
                    ) : null}
                    <p className={styles.calloutBody}>{block.body}</p>
                  </div>
                </aside>
              </Reveal>
            );

          case "facts":
            return (
              <Reveal key={key}>
                <dl className={styles.facts}>
                  {block.items.map((item) => (
                    <div className={styles.factRow} key={item.term}>
                      <dt className={styles.factTerm}>{item.term}</dt>
                      <dd className={styles.factDetail}>{item.detail}</dd>
                    </div>
                  ))}
                </dl>
              </Reveal>
            );

          case "list":
            return (
              <Reveal key={key}>
                <ul
                  className={styles.list}
                  style={
                    {
                      ["--list-n" as string]: String(Math.min(block.items.length, 4)),
                    } as object
                  }
                >
                  {block.items.map((item, j) => (
                    <li className={styles.listItem} key={item.title}>
                      <span className={styles.listIndex} aria-hidden="true">
                        {String(j + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <p className={styles.listTitle}>{item.title}</p>
                        {item.body ? <p className={styles.listBody}>{item.body}</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
            );

          case "journey":
            return (
              <Reveal key={key}>
                <figure className={styles.journey}>
                  <div className={styles.journeyRow}>
                    {block.steps.map((step, j) => (
                      <div className={styles.journeyStep} key={step.title}>
                        <div className={styles.journeyScreen}>
                          {step.src ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              className={styles.journeyArt}
                              data-fit={step.fit ?? "cover"}
                              src={step.src}
                              alt={step.label}
                              loading="lazy"
                            />
                          ) : (
                            <span className={`${styles.journeyArt} ph`} role="img"
                                  aria-label={step.label}>
                              <span className="ph-label bit">{step.label}</span>
                            </span>
                          )}
                          {step.focus ? (
                            /*
                              The spotlight is one box: a ring on the region,
                              and a shadow spread wide enough to wash
                              everything outside it, clipped by the screen.
                            */
                            <span
                              className={styles.journeyFocus}
                              aria-hidden="true"
                              style={{
                                left: `${step.focus.x}%`,
                                top: `${step.focus.y}%`,
                                width: `${step.focus.w}%`,
                                height: `${step.focus.h}%`,
                              }}
                            />
                          ) : null}
                        </div>

                        <p className={`${styles.journeyIndex} bit`} aria-hidden="true">
                          {String(j + 1).padStart(2, "0")}
                        </p>
                        <p className={styles.journeyTitle}>{step.title}</p>
                        {step.body ? (
                          <p className={styles.journeyBody}>{step.body}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {block.caption ? (
                    <figcaption className={styles.figureCaption}>
                      {block.caption}
                    </figcaption>
                  ) : null}
                </figure>
              </Reveal>
            );

          case "steps":
            return (
              <Reveal key={key}>
                <ol className={styles.steps}>
                  {block.items.map((step, j) => (
                    <li key={step} style={{ display: "contents" }}>
                      <span className={`${styles.step} bit bit-14`}>{step}</span>
                      {j < block.items.length - 1 ? (
                        <span className={styles.stepArrow} aria-hidden="true">
                          →
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </Reveal>
            );

          case "stats":
            return (
              <Reveal key={key}>
                <dl className={styles.stats}>
                  {block.items.map((stat) => (
                    <div className={styles.stat} key={stat.label}>
                      <dt className="visually-hidden">{stat.label}</dt>
                      <dd className={styles.statValue}>{stat.value}</dd>
                      <p className={styles.statLabel} aria-hidden="true">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </dl>
              </Reveal>
            );

          case "findings":
            return (
              <Reveal key={key}>
                <div className={styles.findings}>
                  {block.items.map((item) => (
                    <article className={styles.finding} key={item.finding}>
                      <h3 className={styles.findingTitle}>{item.finding}</h3>
                      <p className={styles.findingBody}>{item.body}</p>
                      <p className={styles.findingDecision}>
                        <span className={styles.findingArrow} aria-hidden="true">
                          →
                        </span>
                        {item.decision}
                      </p>
                    </article>
                  ))}
                </div>
              </Reveal>
            );

          case "split":
            /* Columns with artwork are a different thing: the headings
               become the control and the picture follows the pointer. */
            if (block.items.some((item) => item.media)) {
              return (
                <Reveal key={key}>
                  <SplitShowcase items={block.items} />
                </Reveal>
              );
            }
            return (
              <Reveal key={key}>
                <ul
                  className={styles.list}
                  style={
                    {
                      ["--list-n" as string]: String(Math.min(block.items.length, 4)),
                    } as object
                  }
                >
                  {block.items.map((item) => (
                    <li className={styles.listItem} key={item.title}>
                      <p className={styles.splitTitle}>{item.title}</p>
                      <ul className={styles.points}>
                        {item.points.map((point) => (
                          <li className={styles.point} key={point}>
                            {point}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </Reveal>
            );

          case "pair":
            return (
              <div className={styles.pair} key={key}>
                <div className={styles.pairBody}>
                  <Blocks blocks={block.blocks} />
                </div>
                <Reveal className={styles.pairMedia} delay={60}>
                  <Art
                    label={block.media.label}
                    src={block.media.src}
                    ratio={block.media.ratio}
                  />
                </Reveal>
              </div>
            );

          case "rules":
            return (
              <Reveal key={key}>
                <div className={styles.rulesWrap}>
                  <table className={styles.rules}>
                    <thead>
                      <tr>
                        {block.head.map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((row, j) => (
                        <tr key={j}>
                          {row.map((cell, k) => (
                            <td key={k}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Reveal>
            );

          case "image":
            return (
              <Reveal key={key} as="figure" className={styles.figure}>
                <Art label={block.label} src={block.src} ratio={block.ratio} />
                {block.caption ? (
                  <figcaption className={styles.figureCaption}>{block.caption}</figcaption>
                ) : null}
              </Reveal>
            );

          case "images":
            return (
              <Reveal key={key} as="figure" className={styles.figure}>
                <div
                  className={`${styles.figureRow} ${
                    block.items.length === 3 ? styles.figureRow3 : ""
                  }`}
                >
                  {block.items.map((item) => (
                    <Art
                      key={item.label}
                      label={item.label}
                      src={item.src}
                      ratio={item.ratio}
                    />
                  ))}
                </div>
                {block.caption ? (
                  <figcaption className={styles.figureCaption}>{block.caption}</figcaption>
                ) : null}
              </Reveal>
            );

          case "problems":
            return (
              <Reveal key={key}>
                <ProblemAreas items={block.items} />
              </Reveal>
            );

          case "compare":
            return (
              <Reveal key={key}>
                <Compare
                  label={block.label}
                  sides={block.sides}
                  start={block.start}
                  caption={block.caption}
                />
              </Reveal>
            );

          case "beforeAfter":
            return (
              <BeforeAfter
                key={i}
                label={block.label}
                before={block.before}
                after={block.after}
                caption={block.caption}
              />
            );

          case "gallery":
            /* Framed, it is the before/after block's exhibit with no
               clip in it: one ground, handsets, names underneath. */
            if (block.framed)
              return (
                <Reveal key={key}>
                  <Screens
                    items={block.items}
                    label={block.label}
                    flow={block.flow}
                    caption={block.caption}
                  />
                </Reveal>
              );
            return (
              <Reveal key={key} as="figure" className={styles.figure}>
                <div className={styles.gallery}>
                  {block.items.map((item) => (
                    <div className={styles.galleryItem} key={item.label}>
                      <div className={styles.galleryScreen}>
                        <Art label={item.label} src={item.src} ratio={item.ratio} />
                      </div>
                      {item.title ? (
                        <p className={`${styles.galleryTitle} bit`}>{item.title}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
                {block.caption ? (
                  <figcaption className={styles.figureCaption}>{block.caption}</figcaption>
                ) : null}
              </Reveal>
            );

          case "postits":
            return (
              <Reveal key={key}>
                <div className={styles.notesWall}>
                  {block.lead ? (
                    <p className={styles.notesLead}>{block.lead}</p>
                  ) : null}
                  <ul className={styles.postits}>
                    {block.items.map((item) => (
                      <li className={styles.postit} key={item}>
                        <blockquote className={styles.postitBody}>
                          {item}
                        </blockquote>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            );

          case "coverage":
            return (
              <Reveal key={key}>
                <div className={styles.cover}>
                  {block.label ? (
                    <p className={`${styles.coverLabel} bit`}>{block.label}</p>
                  ) : null}
                  <div className={styles.coverRow}>
                    {block.items.map((item) => (
                      <div className={styles.coverItem} key={item.title}>
                        <svg
                          className={styles.coverIcon}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          {COVER_ICONS[item.icon]}
                        </svg>
                        <h3 className={styles.coverTitle}>{item.title}</h3>
                        <p className={styles.coverBody}>{item.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            );

          case "notes":
            return (
              <Reveal key={key}>
                <div className={styles.notes}>
                  {block.items.map((item, j) => (
                    <article className={styles.note} key={item.title}>
                      <p className={`${styles.noteIndex} bit`} aria-hidden="true">
                        {String(j + 1).padStart(2, "0")}
                      </p>
                      <h3 className={styles.noteTitle}>{item.title}</h3>
                      <p className={styles.noteBody}>{item.body}</p>
                    </article>
                  ))}
                </div>
              </Reveal>
            );

          default:
            return null;
        }
      })}
    </>
  );
}
