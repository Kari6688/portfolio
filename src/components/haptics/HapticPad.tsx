"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { Player, type Feel } from "./engine";
import { groups, length, starts, wordById, type Word } from "./patterns";
import Wave from "./Wave";
import styles from "./haptics.module.css";

/**
 * An interface you read with your fingertip.
 *
 * Twelve buzzes in three groups: things you did (actions), what the
 * thing is doing (states), and how it feels about it (feelings). Press
 * the pad and the selected one plays through the phone's motor, and on
 * screen as a shake and a glow, and as a low hum if the sound is on.
 *
 * Then shut your eyes. Guess plays one of the four at random and asks
 * which it was, and answers with the vocabulary itself: Confirm if you
 * were right, Refuse if you were not.
 */

const feelLine: Record<Feel, string> = {
  buzz: "Your phone will buzz.",
  tick: "iPhone can only tick, so a long buzz comes as a run of ticks.",
  none: "Nothing here can vibrate, so watch and listen instead.",
};

type Guess = { target: string | null; picked: string | null; right: number; asked: number };

export default function HapticPad({ embedded = false }: { embedded?: boolean }) {
  const player = useRef<Player | null>(null);
  const padRef = useRef<HTMLButtonElement>(null);
  const ringsRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  const [feel, setFeel] = useState<Feel>("none");
  const [sound, setSound] = useState(false);
  const [groupId, setGroupId] = useState(groups[0].id);
  const [wordId, setWordId] = useState(groups[0].words[1].id);
  const [mode, setMode] = useState<"learn" | "guess">("learn");
  const [guess, setGuess] = useState<Guess>({ target: null, picked: null, right: 0, asked: 0 });
  const [playing, setPlaying] = useState<string | null>(null);

  const group = groups.find((g) => g.id === groupId)!;

  useEffect(() => {
    const p = new Player();
    player.current = p;
    setFeel(p.feel);
    // Where nothing can be felt, sound is how you hear the rhythm, so it
    // starts on; on a phone that buzzes, the buzz is enough.
    p.sound = p.feel === "none";
    setSound(p.sound);
    return () => {
      cancelAnimationFrame(raf.current);
      p.dispose();
    };
  }, []);

  /* The picture of a run: the pad shakes and glows with each pulse, a
     ring leaves it as each one starts, and the playhead crosses the
     waveform. Written straight to the DOM, sixty times a second. */
  const animate = useCallback((w: Word) => {
    cancelAnimationFrame(raf.current);
    const stage = stageRef.current;
    const pad = padRef.current;
    const rings = ringsRef.current;
    if (!stage || !pad || !rings) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const at = starts(w.pulses);
    const total = length(w.pulses);
    const t0 = performance.now();
    let next = 0;
    let level = 0;
    let last = t0;
    setPlaying(w.id);

    const frame = (now: number) => {
      const t = now - t0;
      const dt = Math.min(50, now - last);
      last = now;
      let amp = 0;
      w.pulses.forEach((q, i) => {
        if (t >= at[i] && t < at[i] + Math.max(q.on, 30)) amp = q.amp;
      });
      // Rise at once, let go over about 60ms, as a motor does.
      level = amp > level ? amp : level * Math.exp(-dt / 60);
      while (next < at.length && t >= at[next]) {
        if (!calm) {
          const ring = document.createElement("span");
          ring.className = styles.ring;
          ring.style.setProperty("--a", String(w.pulses[next].amp));
          ring.style.setProperty("--d", `${Math.max(500, 450 + w.pulses[next].on * 1.5)}ms`);
          ring.addEventListener("animationend", () => ring.remove());
          rings.appendChild(ring);
        }
        next++;
      }
      const j = calm ? 0 : level * 3.2;
      pad.style.transform = `translate(${(Math.random() - 0.5) * j}px, ${(Math.random() - 0.5) * j}px)`;
      stage.style.setProperty("--buzz", level.toFixed(3));
      stage.style.setProperty("--head", String(Math.min(1, t / total)));
      if (t < total + 300) raf.current = requestAnimationFrame(frame);
      else {
        pad.style.transform = "";
        stage.style.setProperty("--buzz", "0");
        setPlaying(null);
      }
    };
    raf.current = requestAnimationFrame(frame);
  }, []);

  const play = useCallback(
    (w: Word) => {
      player.current?.play(w.pulses);
      animate(w);
    },
    [animate],
  );

  const newRound = useCallback(
    (from = group) => {
      const pool = from.words.filter((w) => w.id !== guess.target);
      const w = pool[Math.floor(Math.random() * pool.length)];
      setGuess((g) => ({ ...g, target: w.id, picked: null }));
      play(w);
    },
    [group, guess.target, play],
  );

  const pressPad = () => {
    if (mode === "learn") return play(wordById(wordId));
    if (!guess.target || guess.picked) return newRound();
    play(wordById(guess.target));
  };

  const pressWord = (w: Word) => {
    if (mode === "learn") {
      setWordId(w.id);
      return play(w);
    }
    if (!guess.target || guess.picked) return newRound();
    const right = w.id === guess.target;
    setGuess((g) => ({ ...g, picked: w.id, right: g.right + (right ? 1 : 0), asked: g.asked + 1 }));
    play(wordById(right ? "confirm" : "refuse"));
  };

  const pickGroup = (id: string) => {
    setGroupId(id);
    const g = groups.find((x) => x.id === id)!;
    setWordId(g.words[0].id);
    setGuess((s) => ({ ...s, target: null, picked: null }));
  };

  const pickMode = (m: "learn" | "guess") => {
    setMode(m);
    setGuess({ target: null, picked: null, right: 0, asked: 0 });
  };

  const toggleSound = () => {
    const p = player.current;
    if (!p) return;
    p.sound = !p.sound;
    setSound(p.sound);
  };

  /* What the line under the pad says, and which waveform it shows. */
  let title: string;
  let line: string;
  let shown: Word | null = null;
  if (mode === "learn") {
    shown = wordById(wordId);
    title = shown.name;
    line = shown.says;
  } else if (!guess.target) {
    title = "Shut your eyes";
    line = "Press the pad, feel it, then say which it was.";
  } else if (!guess.picked) {
    title = "Which was that?";
    line = "Press the pad to feel it again.";
  } else {
    const t = wordById(guess.target);
    shown = t;
    title = guess.picked === guess.target ? `Yes, ${t.name}` : `No, that was ${t.name}`;
    line = `${t.says} Press the pad for another.`;
  }

  return (
    <div ref={stageRef} className={styles.stage} data-embedded={embedded || undefined} data-mode={mode}>
      {!embedded && <BackLink className={styles.back} />}

      <div className={styles.top}>
        <p className={styles.feel}>{feelLine[feel]}</p>
        <div className={styles.tools}>
          <div className={styles.seg} role="radiogroup" aria-label="Mode">
            {(["learn", "guess"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                className={styles.segItem}
                onClick={() => pickMode(m)}
              >
                {m === "learn" ? "Learn" : "Guess"}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={styles.sound}
            aria-pressed={sound}
            aria-label="Sound"
            title={sound ? "Sound on" : "Sound off"}
            onClick={toggleSound}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
              {sound ? (
                <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <div className={styles.padWrap}>
        <div ref={ringsRef} className={styles.rings} aria-hidden="true" />
        <button
          ref={padRef}
          type="button"
          className={styles.pad}
          data-playing={playing ? "" : undefined}
          aria-label={mode === "learn" ? `Play ${title}` : "Play the mystery buzz"}
          onClick={pressPad}
        >
          <span className={styles.padMark} aria-hidden="true">
            {mode === "guess" && guess.target && !guess.picked ? "?" : null}
          </span>
        </button>
      </div>

      <div className={styles.read} aria-live="polite">
        <p className={styles.title}>{title}</p>
        <p className={styles.line}>{line}</p>
        <div className={styles.waveBox}>
          {shown ? <Wave pulses={shown.pulses} live={playing === shown.id} /> : <span className={styles.waveHidden} />}
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.tabs} role="tablist" aria-label="Group">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === groupId}
              className={styles.tab}
              onClick={() => pickGroup(g.id)}
            >
              {g.name}
            </button>
          ))}
        </div>
        <div className={styles.words}>
          {group.words.map((w) => {
            const state =
              mode === "learn"
                ? w.id === wordId
                  ? "on"
                  : undefined
                : guess.picked
                  ? w.id === guess.target
                    ? "right"
                    : w.id === guess.picked
                      ? "wrong"
                      : undefined
                  : undefined;
            return (
              <button
                key={w.id}
                type="button"
                className={styles.word}
                data-state={state}
                onClick={() => pressWord(w)}
              >
                <span className={styles.wordName}>{w.name}</span>
                {mode === "learn" && <Wave pulses={w.pulses} small />}
              </button>
            );
          })}
        </div>
        {mode === "guess" && guess.asked > 0 && (
          <p className={styles.score}>
            {guess.right} of {guess.asked} by feel
          </p>
        )}
      </div>
    </div>
  );
}
