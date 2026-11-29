import Link from "next/link";
import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import { doors, builtCount, hasStarted, openCount } from "@/data/advent";
import { demoFor } from "./demos";
import styles from "./advent.module.css";

/**
 * The board: twenty-five doors, one a day through December.
 *
 * The page has three jobs, in this order. Say what the thing is, to
 * someone who has arrived from a link and has about four seconds. Show
 * the whole of it at once, because twenty-five is the pitch — one
 * interaction is a tweet, twenty-five is a body of work. And let any one
 * of them be opened on its own, because that is what the link from each
 * day will point at.
 *
 * The doors are not all the same size. A calendar whose boxes are
 * identical is a table; the irregular ones are what make it read as a
 * thing you open rather than a list you scan. The sizes come off the
 * data so the rhythm is designed rather than emergent, and the grid is
 * dense, so a wide door late in the month cannot leave a hole behind it.
 */
export default function AdventSurface() {
  /*
    Read once, on the server, so every door on the page agrees about what
    day it is. Reading it per door would let a render that straddles
    midnight open one and not the next.
  */
  const now = new Date();
  const open = openCount(now);
  const started = hasStarted(now);

  return (
    <div className={styles.page}>
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <Identity />
        </div>

        <div className={styles.bodyMain}>
          <header className={styles.head}>
            <p className={`${styles.eyebrow} bit`}>December 2026</p>
            <h1 className={`${styles.title} display`}>
              Twenty-five interactions.
            </h1>
            <p className={styles.blurb}>
              One a day until Christmas. A switch, a stepper, an undo — the
              small parts of an interface everyone has used a hundred times
              and nobody has had to think about, each one built properly and
              with the thinking shown.
            </p>

            <p className={`${styles.state} bit`}>
              {started ? (
                <>
                  <span className={styles.stateOn}>{open} open</span>
                  <span aria-hidden="true"> · </span>
                  {25 - open} to come
                </>
              ) : (
                <>
                  <span className={styles.stateOn}>Opens 1 December</span>
                  <span aria-hidden="true"> · </span>
                  all twenty-five previewed below
                </>
              )}
              <span aria-hidden="true"> · </span>
              {builtCount} built
            </p>
          </header>

          <ol className={styles.board}>
            {doors.map((door) => {
              const isOpen = door.day <= open;
              const isToday = started && door.day === open;
              const ready = Boolean(demoFor(door.day));
              const Demo = ready ? demoFor(door.day) : null;

              const inner = (
                <>
                  <span className={`${styles.doorNum} bit`}>
                    {String(door.day).padStart(2, "0")}
                  </span>

                  {isOpen ? (
                    <span className={styles.doorBody}>
                      <span className={styles.doorTitle}>{door.title}</span>
                      {/* The two square doors have the room for the line
                          under the title, and look empty without it. */}
                      {door.w === 2 && door.h === 2 ? (
                        <span className={styles.doorPremise}>{door.premise}</span>
                      ) : null}
                      {/* A door that is dated but not built says so. The
                          alternative is a link onto an empty page, which
                          is worse than a date. */}
                      {!ready ? (
                        <span className={`${styles.doorSoon} bit`}>
                          Not built yet
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    <span className={styles.doorShut} aria-hidden="true" />
                  )}

                  {/* The first three carry the thing itself, small, behind
                      the words — the board shows what it is rather than
                      describing it. */}
                  {isOpen && Demo && (door.w === 2 || door.h === 2) ? (
                    <span className={styles.doorPeek} aria-hidden="true">
                      <Demo />
                    </span>
                  ) : null}
                </>
              );

              return (
                <li
                  key={door.day}
                  className={styles.cell}
                  style={{
                    ["--w" as string]: String(door.w ?? 1),
                    ["--h" as string]: String(door.h ?? 1),
                  }}
                >
                  {isOpen ? (
                    <Link
                      href={`/25/${door.day}`}
                      className={styles.door}
                      data-open=""
                      data-today={isToday ? "" : undefined}
                      data-ready={ready ? "" : undefined}
                    >
                      {inner}
                    </Link>
                  ) : (
                    <span
                      className={styles.door}
                      aria-label={`Day ${door.day} — opens ${door.day} December`}
                    >
                      {inner}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          <SiteFooter />
        </div>
      </div>

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active="advent" />
        </div>
      </div>
    </div>
  );
}
