"use client";

import { useState } from "react";
import BackLink from "@/components/shell/BackLink";
import Recorder from "./Recorder";
import Scope from "./Scope";
import { faces, type Face } from "./faces";
import { DeckWay, HoldWay, TalkWay } from "./Ways";
import { useRecorder, type Source } from "./useRecorder";
import styles from "./recorder.module.css";

const ways = [
  { id: "tap", name: "Tap" },
  { id: "hold", name: "Hold" },
  { id: "lock", name: "Lock" },
  { id: "talk", name: "Just talk" },
  { id: "deck", name: "Deck" },
] as const;
type Way = (typeof ways)[number]["id"];

/**
 * Day 22 — ways to record.
 *
 * One recorder under five ways of working it, because what tells you a
 * recorder is listening is as much what your hand is doing as what the
 * screen is drawing. Tap is the plain one, with its four faces all live
 * at once; hold and lock are the walkie-talkie and its hands-free
 * escape; just talk has nothing to press; the deck is metal keys.
 * Switching way throws away whatever was going, so each starts clean.
 */
export default function RecorderStudy({ embedded, still }: { embedded?: boolean; still?: boolean }) {
  const rec = useRecorder();
  const [face, setFace] = useState<Face>("tape");
  const [way, setWay] = useState<Way>("tap");
  const [source, setSource] = useState<Source>("mic");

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
          {way === "hold" && <HoldWay rec={rec} source={source} />}
          {way === "lock" && <HoldWay key="lock" rec={rec} source={source} lock />}
          {way === "talk" && <TalkWay rec={rec} source={source} />}
          {way === "deck" && <DeckWay rec={rec} source={source} />}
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
        <p className={styles.note}>
          {way === "tap" ? (
            faces.find((f) => f.id === face)!.note
          ) : (
            <>
              <button
                type="button"
                className={styles.source}
                onClick={() => {
                  rec.reset();
                  setSource(source === "mic" ? "sample" : "mic");
                }}
              >
                {source === "mic" ? "No mic? Use a sample voice" : "Using a sample voice · use the mic"}
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
