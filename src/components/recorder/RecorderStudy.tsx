"use client";

import { useState } from "react";
import BackLink from "@/components/shell/BackLink";
import Recorder from "./Recorder";
import Scope from "./Scope";
import { faces, type Face } from "./faces";
import { HoldWay } from "./Ways";
import { useRecorder } from "./useRecorder";
import styles from "./recorder.module.css";

const ways = [
  { id: "tap", name: "Tap" },
  { id: "hold", name: "Hold" },
  { id: "lock", name: "Lock" },
] as const;
type Way = (typeof ways)[number]["id"];

/**
 * Day 22 — ways to record.
 *
 * One recorder under three ways of working it, because what tells you a
 * recorder is listening is as much what your hand is doing as what the
 * screen is drawing. Tap is the plain one, with its four faces all live
 * at once; hold and lock are the walkie-talkie and its hands-free
 * escape.
 * Switching way throws away whatever was going, so each starts clean.
 */
export default function RecorderStudy({ embedded, still }: { embedded?: boolean; still?: boolean }) {
  const rec = useRecorder();
  const [face, setFace] = useState<Face>("spark");
  const [way, setWay] = useState<Way>("tap");

  const pick = (w: Way) => {
    if (w === way) return;
    rec.reset();
    setWay(w);
  };

  return (
    <div className={styles.study} data-embedded={embedded ? "" : undefined} data-still={still ? "" : undefined}>
      {!embedded && !still && <BackLink className={styles.back} />}
      <div className={styles.column}>
        <div className={styles.ways} role="tablist" aria-label="Ways to record">
          {ways.map((w) => (
            <button
              key={w.id}
              type="button"
              role="tab"
              aria-selected={way === w.id}
              className={styles.wayTab}
              onClick={() => pick(w.id)}
            >
              {w.name}
            </button>
          ))}
        </div>
        <div role="tabpanel" className={styles.panel}>
          {way === "tap" && <Recorder face={face} rec={rec} still={still} />}
          {way === "hold" && <HoldWay rec={rec} source={rec.denied ? "sample" : "mic"} />}
          {way === "lock" && <HoldWay key="lock" rec={rec} source={rec.denied ? "sample" : "mic"} lock />}
        </div>
        {way === "tap" && (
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
        )}
      </div>
    </div>
  );
}
