"use client";

import { useMemo, type CSSProperties } from "react";
import { awake, callFile, clock, say, toneOf } from "./time";
import styles from "./friend.module.css";

const CELLS = 48;

type Props = {
  /** The minute of the reader's day the line stands on. */
  minute: number;
  /** That minute as a moment. */
  at: number;
  /** True while it follows the real clock. */
  live: boolean;
  zone: string;
  name: string;
  onPick: (minute: number | null) => void;
};

/**
 * Both days on one ruler, to find an hour that suits two people.
 *
 * Each row is a day in the widgets' own colours: white by day, blue in
 * the evening, black at night. Dragging the line moves both widgets with
 * it, and the mark between the rows is where neither of them is black.
 */
export default function CallRuler({ minute, at, live, zone, name, onPick }: Props) {
  const theirs = clock(at, zone);
  const shift = theirs.minute - minute;
  const cells = useMemo(
    () =>
      Array.from({ length: CELLS }, (_, i) => {
        const mine = (i * 1440) / CELLS;
        const other = (((mine + shift) % 1440) + 1440) % 1440;
        return { mine: toneOf(mine), other: toneOf(other), both: awake(mine) && awake(other) };
      }),
    [shift],
  );

  const mineDay = new Date(at);
  const gap = theirs.day - Date.UTC(mineDay.getFullYear(), mineDay.getMonth(), mineDay.getDate()) / 86_400_000;
  const line = `${say(minute)} for you, ${say(theirs.minute)}${gap > 0 ? " the next day" : gap < 0 ? " the day before" : ""} for ${name}`;
  const [me, them] = [awake(minute), awake(theirs.minute)];
  const verdict = me && them ? "A good time to call" : me ? `${name} is asleep` : them ? "You’d be asleep" : "You’re both asleep";

  const save = () => {
    const url = URL.createObjectURL(new Blob([callFile(at, name, line)], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "call.ics";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <section className={styles.call} aria-label="Find a time to call">
      <div className={styles.callHead}>
        <div>
          <p className={styles.callLine}>{line}</p>
          <p className={styles.verdict} data-good={me && them ? "" : undefined}>
            {verdict}
          </p>
        </div>
        <div className={styles.callDo}>
          <button type="button" className={styles.quiet} disabled={live} onClick={() => onPick(null)}>
            Now
          </button>
          <button type="button" className={styles.quiet} onClick={save}>
            Add to calendar
          </button>
        </div>
      </div>
      <div className={styles.ruler} style={{ "--p": minute / 1440 } as CSSProperties}>
        <span className={styles.whose} data-row="me">You</span>
        <span className={styles.whose} data-row="them">{name === "your friend" ? "Them" : name}</span>
        <div className={styles.track}>
          {cells.map((c, i) => <i key={i} data-tone={c.mine} />)}
        </div>
        <div className={styles.both}>
          {cells.map((c, i) => <i key={i} data-on={c.both ? "" : undefined} />)}
        </div>
        <div className={styles.track}>
          {cells.map((c, i) => <i key={i} data-tone={c.other} />)}
        </div>
        <span className={styles.needle} aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={1425}
          step={15}
          value={Math.min(1425, Math.round(minute / 15) * 15)}
          aria-label="Time of the call"
          aria-valuetext={`${line}. ${verdict}`}
          onChange={(e) => onPick(Number(e.target.value))}
        />
      </div>
    </section>
  );
}
