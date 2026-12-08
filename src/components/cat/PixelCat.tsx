"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import BackLink from "@/components/shell/BackLink";
import { H, W, palette, rest, sprite, type Pose } from "./sprite";
import styles from "./cat.module.css";

/**
 * A small black cat, drawn in pixels, with opinions.
 *
 * Poke him and he answers, in a line at the top. Feed him and he eats.
 * Leave him alone and he falls asleep; poke him too often and he stops
 * finding it funny. The same press gets a different answer depending
 * on what came before it, which is the whole of what makes something
 * feel like someone is there: a mood is feedback with a memory.
 *
 * Everything runs off one clock. State lives in a ref and the clock
 * re-renders a few times a second, which is all pixel art ever moves
 * at: a tail that sways at sixty frames a second is not a pixel tail.
 */

type Mood = "idle" | "poked" | "startled" | "eating" | "purr" | "yawn" | "asleep" | "mad" | "grumpy";

type Bit = { id: number; kind: "heart" | "anger" | "z" | "fish"; x: number; y: number };

/* How long each mood lasts before it gives way, in ms. */
const LAST: Partial<Record<Mood, number>> = {
  poked: 650,
  startled: 1100,
  eating: 2600,
  purr: 1800,
  yawn: 1500,
  mad: 5200,
  grumpy: 3200,
};

/* Left alone this long, he starts to yawn. */
const DOZE = 9000;
/* Pokes he will take before he has had enough; each wears off in a
   couple of seconds. */
const LIMIT = 5;
const WEAR = 0.45; // per second
/* Meals he will eat in a row; one wears off every FULL ms. */
const MEALS = 3;
const FULL = 25000;

const lines = {
  hello: ["hi. you can poke me. gently.", "oh. a visitor.", "mrrp. hello.", "hi whats up", "hey hey"],
  head: [
    "hi whats up",
    "hey hey",
    "boop received.",
    "that was my nose.",
    "mrrp?",
    "ok but why the nose",
    "you have warm fingers",
    "*sniffs your finger*",
  ],
  body: [
    "i was busy doing nothing.",
    "a little to the left.",
    "you may continue. briefly.",
    "*purrs in 8 bits*",
    "this is my loaf era.",
    "pat accepted.",
    "hey hey",
  ],
  tail: ["the tail is not a button.", "HEY. tail.", "that's attached to me."],
  annoyed: ["what do you want", "stop", "ok that's enough.", "i see what you're doing.", "one more and see what happens.", "hm."],
  mad: ["LEAVE ME ALONE", "stooooop", "HSSSS.", "that's it. i'm telling mom.", "you're blocked.", "i will knock your cup off the table.", "NO MORE POKES."],
  madPoke: ["....", "stop", "stooooop", "LEAVE ME ALONE", "what do you want", "still mad.", "STILL. MAD.", "do NOT.", "i'm writing this down.", "HSS."],
  grumpy: ["....", "hmph.", "i forgive you. a bit.", "…fine."],
  wake: ["i was ASLEEP.", "five more minutes.", "was dreaming of tuna. thanks.", "wha— who's there"],
  eat: ["fish!! ok we're friends.", "nom nom nom", "nom nom", "chef's kiss.", "this is my fourth dinner.", "nom."],
  eatAfterMad: ["…apology accepted.", "bribery. works every time.", "ok. you're unblocked."],
  eatAwake: ["was that… fish?", "i smelled that in my sleep."],
  full: ["i couldn't possibly.", "no room. i'm a loaf now.", "too full. carry me.", "maybe later. (yes later)"],
  eating: ["i'm EATING.", "mouth full. go away."],
  yawn: ["*yawn*", "getting sleepy…", "napping is my life"],
  sleep: ["napping is my life", "zzz… tuna…", "zzz", "do not disturb. (a cat)", "zzz… mrrp…"],
};

const pick = (list: string[], last?: string) => {
  const options = list.length > 1 ? list.filter((l) => l !== last) : list;
  return options[Math.floor(Math.random() * options.length)];
};

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function PixelCat({ embedded = false }: { embedded?: boolean }) {
  const [, setTick] = useState(0);
  const s = useRef({
    mood: "idle" as Mood,
    since: 0,
    lastTouch: 0,
    annoy: 0,
    meals: 0,
    mealAt: 0,
    bowlUntil: 0,
    look: 0 as -1 | 0 | 1,
    lookY: 0 as -1 | 0,
    blinkAt: 0,
    message: "",
    msgKey: 0,
    bits: [] as Bit[],
    zAt: 0,
    sleepTalkAt: 0,
    shake: 0,
    squish: 0,
  });
  const idRef = useRef(0);
  const [mounted, setMounted] = useState(false);
  const catRef = useRef<SVGSVGElement>(null);

  const say = useCallback((text: string) => {
    const st = s.current;
    st.message = text;
    st.msgKey++;
  }, []);

  const set = useCallback((mood: Mood, now = performance.now()) => {
    s.current.mood = mood;
    s.current.since = now;
  }, []);

  const spawn = useCallback((kind: Bit["kind"], x: number, y: number) => {
    const id = ++idRef.current;
    s.current.bits = [...s.current.bits, { id, kind, x, y }];
    window.setTimeout(() => {
      s.current.bits = s.current.bits.filter((b) => b.id !== id);
    }, kind === "fish" ? 700 : 1400);
  }, []);

  useEffect(() => {
    const now = performance.now();
    s.current.since = now;
    s.current.lastTouch = now;
    s.current.blinkAt = now + 2500;
    say(pick(lines.hello));
    setMounted(true);
    let prev = now;
    const id = window.setInterval(() => {
      const t = performance.now();
      const st = s.current;
      const dt = (t - prev) / 1000;
      prev = t;
      st.annoy = Math.max(0, st.annoy - WEAR * dt);
      if (st.meals > 0 && t - st.mealAt > FULL) {
        st.meals--;
        st.mealAt = t;
      }

      const age = t - st.since;
      const last = LAST[st.mood];
      if (last !== undefined && age > last) {
        if (st.mood === "eating") {
          set("purr", t);
          for (let i = 0; i < 3; i++) window.setTimeout(() => spawn("heart", 30 + Math.random() * 20, 30), i * 180);
        } else if (st.mood === "yawn") {
          set("asleep", t);
          st.zAt = t;
          st.sleepTalkAt = t + 6000;
          say("zzz");
        } else if (st.mood === "mad") {
          set("grumpy", t);
          say(pick(lines.grumpy, st.message));
        } else {
          set("idle", t);
        }
      }

      if ((st.mood === "idle" || st.mood === "grumpy") && t - st.lastTouch > DOZE) {
        set("yawn", t);
        say(pick(lines.yawn, st.message));
      }

      if (st.mood === "asleep") {
        if (t - st.zAt > 1300) {
          st.zAt = t;
          spawn("z", 36, 28);
        }
        if (t > st.sleepTalkAt) {
          st.sleepTalkAt = t + 9000 + Math.random() * 5000;
          say(pick(lines.sleep, st.message));
        }
      }

      if (t > st.blinkAt) st.blinkAt = t + 2600 + Math.random() * 3200;
      setTick((n) => n + 1);
    }, 110);
    return () => window.clearInterval(id);
  }, [say, set, spawn]);

  const touch = () => {
    s.current.lastTouch = performance.now();
  };

  const poke = (where: "head" | "body" | "tail") => {
    const st = s.current;
    const now = performance.now();
    touch();
    if (!reduced()) st.squish++;

    if (st.mood === "asleep" || st.mood === "yawn") {
      st.annoy += 1.5;
      set("startled", now);
      say(pick(lines.wake, st.message));
      return;
    }
    if (st.mood === "mad") {
      st.annoy = Math.min(st.annoy + 1, LIMIT + 3);
      st.since = now; // longer
      if (!reduced()) st.shake++;
      spawn("anger", 22 + Math.random() * 10, 22);
      say(pick(lines.madPoke, st.message));
      return;
    }
    if (st.mood === "eating") {
      st.annoy += 1.2;
      say(pick(lines.eating, st.message));
      return;
    }

    st.annoy += 1;
    if (st.annoy >= LIMIT) {
      set("mad", now);
      if (!reduced()) st.shake++;
      spawn("anger", 20, 20);
      spawn("anger", 32, 26);
      say(pick(lines.mad, st.message));
      return;
    }
    set("poked", now);
    if (st.annoy >= LIMIT - 2) {
      say(pick(lines.annoyed, st.message));
      return;
    }
    spawn("heart", where === "head" ? 26 : where === "tail" ? 88 : 55, where === "head" ? 18 : 36);
    say(pick(lines[where], st.message));
  };

  const onCatDown = (e: RPointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const gx = ((e.clientX - box.left) / box.width) * W;
    const gy = ((e.clientY - box.top) / box.height) * H;
    poke(gx < 21 ? "head" : gx > 28 && gy < 20 ? "tail" : "body");
  };

  const feed = () => {
    const st = s.current;
    const now = performance.now();
    touch();
    if (st.meals >= MEALS) {
      if (st.mood === "asleep") set("startled", now);
      say(pick(lines.full, st.message));
      return;
    }
    if (st.mood === "eating") {
      say(pick(lines.eating, st.message));
      return;
    }
    const wasMad = st.mood === "mad" || st.mood === "grumpy";
    const wasAsleep = st.mood === "asleep" || st.mood === "yawn";
    st.annoy = 0;
    st.meals++;
    st.mealAt = now;
    st.bowlUntil = now + LAST.eating! + 2400;
    spawn("fish", 27, 40);
    set("eating", now);
    say(pick(wasMad ? lines.eatAfterMad : wasAsleep ? lines.eatAwake : lines.eat, st.message));
  };

  /* He watches the pointer while he is awake. */
  const onStageMove = (e: RPointerEvent<HTMLDivElement>) => {
    const svg = catRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const hx = box.left + (11.5 / W) * box.width;
    const hy = box.top + (12 / H) * box.height;
    const dx = e.clientX - hx;
    const unit = box.width / W;
    s.current.look = dx < -6 * unit ? -1 : dx > 6 * unit ? 1 : 0;
    s.current.lookY = e.clientY - hy > 10 * unit ? -1 : 0;
  };

  /* The pose, from the mood and the clock. */
  const st = s.current;
  const now = mounted ? performance.now() : 0;
  const age = now - st.since;
  const beat = Math.floor(now / 600) % 2 === 0;
  const blinking = now > st.blinkAt - 160 && now < st.blinkAt;
  const bowl: Pose["bowl"] =
    st.mood === "eating"
      ? age < 900
        ? "full"
        : age < 1900
          ? "half"
          : "empty"
      : now < st.bowlUntil
        ? "empty"
        : "none";

  const pose: Pose = { ...rest, look: st.look, lookY: st.lookY, bowl, tail: beat ? "a" : "b" };
  switch (st.mood) {
    case "idle":
      if (blinking) pose.face = "blink";
      break;
    case "poked":
      pose.face = "squeeze";
      pose.ears = "twitch";
      pose.mouth = "open";
      break;
    case "startled":
      pose.face = "wide";
      pose.mouth = "open";
      pose.tail = "puff";
      break;
    case "eating": {
      const chomp = Math.floor(age / 220) % 2 === 0;
      pose.face = "happy";
      pose.head = chomp ? 3 : 2;
      pose.mouth = chomp ? "chomp" : "cat";
      pose.look = 0;
      break;
    }
    case "purr":
      pose.face = "happy";
      pose.cheeks = true;
      pose.mouth = "open";
      break;
    case "yawn":
      pose.face = age < 900 ? "blink" : "sleep";
      pose.mouth = age < 900 ? "open" : "cat";
      pose.head = age < 900 ? 0 : 1;
      pose.tail = "down";
      pose.stand = false;
      break;
    case "asleep":
      pose.face = "sleep";
      pose.stand = false;
      pose.head = 2;
      pose.tail = "down";
      pose.mouth = "none";
      pose.breath = Math.floor(now / 1100) % 2 === 0;
      break;
    case "mad":
      pose.face = "mad";
      pose.ears = "flat";
      pose.tail = "puff";
      pose.hackles = true;
      pose.mouth = Math.floor(age / 700) % 3 === 0 ? "hiss" : "none";
      break;
    case "grumpy":
      pose.face = blinking ? "blink" : "mad";
      pose.ears = beat ? "flat" : "up";
      pose.mouth = "none";
      break;
  }
  if (st.mood === "mad" || st.mood === "grumpy") pose.look = st.look;

  return (
    <div className={styles.stage} data-embedded={embedded ? "" : undefined} data-mood={st.mood} onPointerMove={onStageMove}>
      {!embedded && <BackLink className={styles.back} />}

      <p className={styles.say} aria-live="polite">
        <span key={st.msgKey} className={styles.sayText} style={{ ["--n" as string]: st.message.length }}>
          {st.message}
        </span>
      </p>

      <div className={styles.room}>
        <div key={`shake-${st.shake}`} className={styles.shaker} data-shake={st.shake ? "" : undefined}>
          <div key={`squish-${st.squish}`} className={styles.squisher} data-squish={st.squish ? "" : undefined}>
            <svg
              ref={catRef}
              className={styles.cat}
              viewBox={`0 0 ${W} ${H}`}
              shapeRendering="crispEdges"
              role="button"
              tabIndex={0}
              aria-label="Poke the cat"
              onPointerDown={onCatDown}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  poke("body");
                }
              }}
            >
              {sprite(pose).map((p) => (
                <path key={p.ink} fill={palette[p.ink]} d={p.d} />
              ))}
            </svg>
          </div>
        </div>
        <div className={styles.floor} aria-hidden="true" />
        {st.bits.map((b) => (
          <Bit key={b.id} bit={b} />
        ))}
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.feed} onClick={feed}>
          <FishIcon />
          Feed
        </button>
        <span className={styles.hint}>or poke him</span>
      </div>
    </div>
  );
}

/* Hearts, anger marks, z's and the fish that drops into the bowl.
   Placed in percent of the room, which is the cat's own box. */
function Bit({ bit }: { bit: Bit }) {
  const style = { left: `${bit.x}%`, top: `${bit.y}%` };
  if (bit.kind === "z") {
    return (
      <span className={`${styles.bit} ${styles.z}`} style={style} aria-hidden="true">
        z
      </span>
    );
  }
  const art =
    bit.kind === "heart"
      ? { w: 7, h: 6, fill: palette.p, d: "M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" }
      : bit.kind === "anger"
        ? { w: 7, h: 7, fill: palette.r, d: "M1 0h2v2H1zM4 0h2v2H4zM0 1h1v2H0zM6 1h1v2H6zM0 4h1v2H0zM6 4h1v2H6zM1 5h2v2H1zM4 5h2v2H4z" }
        : { w: 9, h: 5, fill: palette.f, d: "M2 0h4v1h1v1h1V1h1v3H8V3H7v1H6v1H2V4H1V3H0V2h1V1h1z" };
  return (
    <svg
      className={`${styles.bit} ${styles[bit.kind]}`}
      style={{ ...style, ["--w" as string]: art.w }}
      viewBox={`0 0 ${art.w} ${art.h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d={art.d} fill={art.fill} />
    </svg>
  );
}

function FishIcon() {
  return (
    <svg className={styles.feedIcon} viewBox="0 0 9 5" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M2 0h4v1h1v1h1V1h1v3H8V3H7v1H6v1H2V4H1V3H0V2h1V1h1z" fill="currentColor" />
    </svg>
  );
}
