"use client";

import { useState } from "react";
import BackLink from "@/components/shell/BackLink";
import Recorder from "./Recorder";
import Scope from "./Scope";
import { faces, type Face } from "./faces";
import { useRecorder } from "./useRecorder";
import styles from "./recorder.module.css";

/**
 * Day 22 — a recorder you can see listening.
 *
 * One recorder, four faces on it, all live at once: the big one is the
 * face you picked, and the four underneath are the same voice drawn the
 * other ways, so the difference between them is seen rather than
 * described. Pick one and it takes over the card, mid-take if you like.
 */
export default function RecorderStudy({ embedded, still }: { embedded?: boolean; still?: boolean }) {
  const rec = useRecorder();
  const [face, setFace] = useState<Face>("tape");
  const note = faces.find((f) => f.id === face)!.note;

  return (
    <div className={styles.study} data-embedded={embedded ? "" : undefined} data-still={still ? "" : undefined}>
      {!embedded && !still && <BackLink className={styles.back} />}
      <div className={styles.column}>
        <Recorder face={face} rec={rec} still={still} />
        <div className={styles.picker} role="group" aria-label="Faces">
          {faces.map((f) => (
            <button
              key={f.id}
              type="button"
              className={styles.pick}
              aria-pressed={face === f.id}
              onClick={() => setFace(f.id)}
            >
              <Scope face={f.id} live={still ? undefined : rec.live} still={still} className={styles.thumb} />
              <span className={styles.pickName}>{f.name}</span>
            </button>
          ))}
        </div>
        <p className={styles.note}>{note}</p>
      </div>
    </div>
  );
}
