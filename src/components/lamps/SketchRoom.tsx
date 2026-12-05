"use client";

import { useDialKit } from "dialkit";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { click, setClicks, setMusic, wake } from "./sound";
import styles from "./lamps.module.css";

/**
 * Day 4: Karima's orange dome lamp, and a light made for it.
 *
 * The lamp is the photo she chose, cut out. The light is built here rather than
 * drawn: a glow on the wall round the shade, a cone down from the open
 * rim, and a pool where it meets the table, with grain through it so it
 * keeps a little texture. The page is black, and the light is the only
 * place anything can be seen. Four ideas for what it shows, side by side
 * so they can be compared:
 *
 *  - glow:   the light charges glow-in-the-dark paint; switch it off and
 *            the dark shows what the light gave it.
 *  - words:  a message written on the wall, only there in the light.
 *  - shadow: something between the lamp and the wall throws a shadow.
 *  - work:   a note on the wall with the work on it, as links.
 */

const VERSIONS = ["glow", "words", "shadow", "work"] as const;
type Version = (typeof VERSIONS)[number];
const LABEL: Record<Version, string> = {
  glow: "Glow",
  words: "Words",
  shadow: "Shadow",
  work: "Work",
};

/* The room, in its own units: sliced to the window, lamp in the middle. */
const W = 1600;
const H = 1000;
/* The lamp, cut out (743 x 1037) and scaled so it stands 400 tall:
   shade from y 250 to its rim at 404, foot on the table at 650. */
const CROP = { w: 743, h: 1037 };
const LAMP = { scale: 0.3857, x: 656.7, y: 250 };
/* Where the light comes from: just under the rim of the shade. */
const SOURCE = { x: 800, y: 400 };
const TABLE = 650;
/* The middle of the foot's footprint: the widest row of the base. */
const FOOT = 638;
/* The lamp's outline, for the hit area. */
const HIT = { x: 650, y: 240, width: 300, height: 415 };

const SOUND_KEY = "lamps:sound";

export default function SketchRoom() {
  const dials = useDialKit("Drawn lamp", {
    light: {
      /* How far the light carries, as a scale on its throw. */
      reach: [1, 0.5, 1.8, 0.01],
      /* How strong the light on the wall is at full. */
      strength: [0.85, 0.2, 1, 0.01],
      /* How much brighter the pool on the table is than the wall. */
      pool: [1, 0, 1.5, 0.01],
      /* Grain in the light, so it is not a flat gradient. */
      grain: [0.2, 0, 1, 0.01],
      color: "#ffc964",
      /* How much light is left on the lamp when it is off. */
      unlit: [0.32, 0, 1, 0.01],
    },
    lamp: {
      /* Size, as a scale about the foot, and where it stands. The light
         and the shadow move with it. */
      size: [1, 0.6, 1.4, 0.01],
      x: [0, -300, 300, 1],
      y: [0, -150, 150, 1],
    },
    shadow: {
      /* The soft shadow round the foot. y is from the middle of the
         footprint: up is further behind the base. */
      opacity: [0.6, 0, 1, 0.01],
      width: [122, 60, 260, 1],
      depth: [22, 4, 80, 1],
      y: [-6, -40, 30, 1],
      blur: [7, 0, 30, 0.5],
      /* The dark line where the rim touches the table. */
      contact: [1, 0, 1.5, 0.01],
      contactWidth: [96, 60, 160, 1],
      contactDepth: [11, 2, 30, 1],
    },
    wall: {
      background: "#0a0806",
      /* The writing on the wall (glow line, words, note): size and height. */
      textSize: [1, 0.5, 2, 0.01],
      textY: [0, -120, 200, 1],
      stars: [1, 0, 2.5, 0.01],
      cat: {
        x: [585, 300, 1100, 1],
        y: [125, 0, 400, 1],
        size: [0.95, 0.4, 2, 0.01],
        opacity: [0.82, 0, 1, 0.01],
      },
    },
    switch: {
      flicker: true,
      warmUp: [620, 80, 2000, 10],
      coolDown: [480, 60, 2000, 10],
    },
    paint: {
      charge: [3500, 300, 10000, 50],
      fade: [9000, 1000, 30000, 100],
      /* How bright the paint is in the dark, and its colour. */
      glow: [1, 0, 2, 0.01],
      color: "#c8ffd8",
    },
    sound: {
      music: [0.6, 0, 1, 0.01],
      clicks: [0.7, 0, 1, 0.01],
    },
  });

  const [version, setVersion] = useState<Version>("glow");
  const [on, setOn] = useState(false);
  const [touched, setTouched] = useState(false);
  const [sound, setSound] = useState(true);
  const page = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const raw = useId();
  const id = `s${raw.replace(/[^a-zA-Z0-9]/g, "")}`;

  /* Read after mount: the server has neither storage nor a query string. */
  useEffect(() => {
    try {
      if (localStorage.getItem(SOUND_KEY) === "off") setSound(false);
    } catch {}
    const v = new URLSearchParams(window.location.search).get("v");
    if (v && (VERSIONS as readonly string[]).includes(v)) setVersion(v as Version);
  }, []);

  const pick = (v: Version) => {
    setVersion(v);
    const url = new URL(window.location.href);
    url.searchParams.set("v", v);
    window.history.replaceState(null, "", url);
  };

  /* Sound: the same room as the photographed lamps. */
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const musicRef = useRef(dials.sound.music);
  musicRef.current = dials.sound.music;
  useEffect(() => {
    const start = () => {
      if (!soundRef.current) return;
      wake();
      setMusic(musicRef.current, 3);
    };
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      setMusic(0, 0.4);
    };
  }, []);
  useEffect(() => {
    setMusic(sound ? dials.sound.music : 0, sound ? 1.2 : 0.6);
  }, [sound, dials.sound.music]);
  useEffect(() => setClicks(dials.sound.clicks), [dials.sound.clicks]);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    if (next) wake();
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {}
  };

  const toggle = useCallback(() => {
    setOn((o) => {
      if (soundRef.current) {
        wake();
        click(!o);
      }
      return !o;
    });
    setTouched(true);
  }, []);

  /* The light. */
  const l = useMotionValue(0);
  const first = useRef(true);
  useEffect(() => {
    const set = (v: number) => page.current?.style.setProperty("--l", v.toFixed(3));
    set(l.get());
    return l.on("change", set);
  }, [l]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const c = reduce
      ? animate(l, on ? 1 : 0, { duration: 0.15 })
      : on && dials.switch.flicker
        ? animate(l, [l.get(), 0.72, 0.18, 0.9, 0.55, 1], {
            duration: dials.switch.warmUp / 1000,
            times: [0, 0.08, 0.17, 0.3, 0.42, 1],
            ease: "easeOut",
          })
        : animate(l, on ? 1 : 0, {
            duration: (on ? dials.switch.warmUp : dials.switch.coolDown) / 1000,
            ease: on ? [0.3, 0.7, 0.3, 1] : [0.15, 0, 0.1, 1],
          });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  /* Glow paint: charged while the lamp is on, given back once it is off. */
  const charge = useMotionValue(0);
  useEffect(() => {
    const c = on
      ? animate(charge, 1, {
          duration: (dials.paint.charge / 1000) * (1 - charge.get()),
          ease: "linear",
        })
      : animate(charge, 0, {
          duration: (dials.paint.fade / 1000) * charge.get(),
          ease: [0.05, 0.7, 0.3, 1],
        });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  const glowing = useTransform(() => charge.get() * (1 - l.get()) ** 3);
  const lightOpacity = useTransform(l, (v) => v * dials.light.strength);
  const sh = dials.shadow;
  const footShadow = useTransform(l, (v) => Math.min(1, (0.45 + 0.5 * v) * sh.contact));
  const glowPaint = useTransform(glowing, (v) => Math.min(1, v * dials.paint.glow));

  const reach = `translate(${SOURCE.x} ${SOURCE.y}) scale(${dials.light.reach}) translate(${-SOURCE.x} ${-SOURCE.y})`;
  const lamp = {
    x: LAMP.x,
    y: LAMP.y,
    width: CROP.w * LAMP.scale,
    height: CROP.h * LAMP.scale,
  };
  const u = dials.light.unlit;
  /* The lamp's place: moved, then sized about its own foot. */
  const move = `translate(${dials.lamp.x} ${dials.lamp.y})`;
  const size = `translate(${SOURCE.x} ${TABLE}) scale(${dials.lamp.size}) translate(${-SOURCE.x} ${-TABLE})`;
  const writing = {
    textT: `translate(0 ${dials.wall.textY}) translate(800 190) scale(${dials.wall.textSize}) translate(-800 -190)`,
    stars: dials.wall.stars,
  };
  const cat = dials.wall.cat;

  return (
    <div className={styles.page} ref={page}>
      <div className={styles.stage}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={styles.svg}>
          <defs>
            <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <g transform={`${move} ${reach}`}>
                <Light id={`${id}-mk`} color="#ffffff" pool={1} />
              </g>
            </mask>
            {/* Grain: the light is broken up a little, so it reads as
                light in a room rather than a smooth gradient. */}
            <filter id={`${id}-grain`} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="9" result="n" />
              <feColorMatrix
                in="n"
                type="matrix"
                values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${-2.4 * dials.light.grain} ${1 + 1.1 * dials.light.grain}`}
                result="g"
              />
              <feComposite in="SourceGraphic" in2="g" operator="in" />
            </filter>
            {/* Lit from inside: the shade goes paler and warmer. */}
            <filter id={`${id}-on`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1.08 0 0 0 0.06  0 1.08 0 0 0.08  0 0 1.05 0 0.05  0 0 0 1 0" />
            </filter>
            {/* Bloom: only the bright of the lamp, blurred and tinted. */}
            <filter id={`${id}-bloom`} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} colorInterpolationFilters="sRGB">
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.4 0.4 0.2 0 -0.45" result="bright" />
              <feFlood floodColor={dials.light.color} result="tint" />
              <feComposite in="tint" in2="bright" operator="in" result="glow" />
              <feGaussianBlur in="glow" stdDeviation="26" />
            </filter>
            {/* Pastel: a little wobble in the edge and grain in the fill,
                so what is drawn in code sits beside what was drawn by hand. */}
            <filter id={`${id}-chalk`} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.8 1.75" result="grain" />
              <feComposite in="d" in2="grain" operator="in" />
            </filter>
            <filter id={`${id}-phos`} x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="halo" />
              <feMerge>
                <feMergeNode in="halo" />
                <feMergeNode in="halo" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={`${id}-off`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={`${u} 0 0 0 0  0 ${u} 0 0 0  0 0 ${u} 0 0  0 0 0 1 0`} />
            </filter>
            <filter id={`${id}-foot`} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <feGaussianBlur stdDeviation={sh.blur} />
            </filter>
            <filter id={`${id}-shadow`} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <feGaussianBlur stdDeviation="3.5" />
            </filter>
          </defs>

          <rect width={W} height={H} fill={dials.wall.background} />

          {/* The light on the wall and the table. */}
          <motion.g style={{ opacity: lightOpacity }}>
            <g filter={`url(#${id}-grain)`}>
              <g transform={`${move} ${reach}`}>
                <Light id={`${id}-lt`} color={dials.light.color} pool={dials.light.pool} />
              </g>
            </g>
          </motion.g>

          {/* Whatever is on the wall, seen only through the light. */}
          <motion.g mask={`url(#${id}-m)`} style={{ opacity: l }}>
            <g filter={`url(#${id}-chalk)`}>
              <Wall version={version} writing={writing} />
            </g>
          </motion.g>

          {/* Glow paint, which needs the dark to be seen. */}
          {version === "glow" && (
            <motion.g style={{ opacity: glowPaint }} filter={`url(#${id}-phos)`} aria-hidden="true">
              <GlowPaint fill={dials.paint.color} {...writing} />
            </motion.g>
          )}

          {version === "shadow" && (
            <motion.g mask={`url(#${id}-m)`} style={{ opacity: l }} aria-hidden="true">
              <Cat
                filter={`url(#${id}-shadow)`}
                reduce={!!reduce}
                transform={`translate(${cat.x} ${cat.y}) scale(${cat.size})`}
                opacity={cat.opacity}
              />
            </motion.g>
          )}

          <g
            transform={`${move} ${size}`}
            className={styles.lamp}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`Lamp, ${on ? "on" : "off"}`}
            onClick={toggle}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggle();
              }
            }}
          >
            {/* Where the foot meets the table. The base is a disc seen
                from a little above, so its footprint is an ellipse whose
                middle sits up behind the front rim (FOOT). The shadow is
                centred there, tucked behind the base, and only spills out
                round the back and sides: a wide soft one, and a dark
                contact line right where the rim touches. With the lamp on,
                the table round it is lit and the shadow reads harder. */}
            <g filter={`url(#${id}-foot)`} aria-hidden="true">
              <ellipse cx={SOURCE.x} cy={FOOT + sh.y} rx={sh.width} ry={sh.depth} fill="#000" opacity={sh.opacity} />
              <motion.ellipse
                cx={SOURCE.x}
                cy={FOOT + 2}
                rx={sh.contactWidth}
                ry={sh.contactDepth}
                fill="#000"
                style={{ opacity: footShadow }}
              />
            </g>
            <image href="/lamps/drawn/lamp.webp" {...lamp} filter={`url(#${id}-off)`} />
            <motion.g style={{ opacity: l }}>
              <image href="/lamps/drawn/lamp.webp" {...lamp} filter={`url(#${id}-on)`} />
            </motion.g>
            <motion.g style={{ opacity: l, mixBlendMode: "screen" }}>
              <image href="/lamps/drawn/lamp.webp" {...lamp} filter={`url(#${id}-bloom)`} />
            </motion.g>
            <rect {...HIT} fill="transparent" />
          </g>

          {/* The work note's links, above everything so they can be
              pressed, and only once the light is on to read them. */}
          {version === "work" && <WorkLinks lit={on} transform={writing.textT} />}
        </svg>
      </div>

      <header className={styles.head}>
        <BackLink href="/31/4" />
      </header>

      <nav className={`${styles.versions} bit`} aria-label="Versions">
        {VERSIONS.map((v) => (
          <button key={v} type="button" aria-pressed={version === v} onClick={() => pick(v)}>
            {LABEL[v]}
          </button>
        ))}
      </nav>

      <button type="button" className={`${styles.sound} bit`} aria-pressed={sound} onClick={toggleSound}>
        <svg viewBox="0 0 20 16" aria-hidden="true">
          <path d="M2 5.5h3.2L9.5 2v12L5.2 10.5H2z" fill="currentColor" />
          {sound ? (
            <>
              <path d="M12.5 5.2a4 4 0 0 1 0 5.6" />
              <path d="M15 3a7 7 0 0 1 0 10" />
            </>
          ) : (
            <path d="M12.5 5.5l5 5m0-5l-5 5" />
          )}
        </svg>
        <span>{sound ? "Sound on" : "Sound off"}</span>
      </button>

      <p className={`${styles.hint} bit`} data-gone={touched ? "" : undefined} aria-hidden="true">
        {version === "glow" ? "Turn it on, wait, turn it off" : "Tap the lamp"}
      </p>
    </div>
  );
}

const INK = "#4a2a08";

/*
 * The light a dome lamp throws, in one colour: white for the mask the
 * wall is seen through, the lamp's own colour for what is drawn.
 *
 * Three parts: the wall behind, lit all round the shade and fading out;
 * the cone the open rim throws down; and the pool where that cone meets
 * the table, which is the brightest thing in the room after the shade.
 */
function Light({ id, color, pool }: { id: string; color: string; pool: number }) {
  return (
    <>
      <radialGradient id={`${id}-wall`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={color} stopOpacity="0.95" />
        <stop offset="0.25" stopColor={color} stopOpacity="0.7" />
        <stop offset="0.6" stopColor={color} stopOpacity="0.25" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color} stopOpacity="0.55" />
        <stop offset="1" stopColor={color} stopOpacity="0.15" />
      </linearGradient>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={color} stopOpacity={Math.min(1, pool)} />
        <stop offset="0.5" stopColor={color} stopOpacity={Math.min(1, 0.6 * pool)} />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      <filter id={`${id}-soft`} x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="24" />
      </filter>
      <ellipse cx={SOURCE.x} cy={SOURCE.y - 40} rx="560" ry="470" fill={`url(#${id}-wall)`} />
      <path
        d={`M${SOURCE.x - 140} ${SOURCE.y + 4} L${SOURCE.x + 140} ${SOURCE.y + 4} L${SOURCE.x + 330} ${TABLE} L${SOURCE.x - 330} ${TABLE} Z`}
        fill={`url(#${id}-cone)`}
        filter={`url(#${id}-soft)`}
      />
      <ellipse cx={SOURCE.x} cy={TABLE + 4} rx="360" ry="54" fill={`url(#${id}-pool)`} />
    </>
  );
}

/* What is on the wall in the light, for each version. */
type Writing = { textT: string; stars: number };

function Wall({ version, writing }: { version: Version; writing: Writing }) {
  if (version === "glow") {
    /* In the light the paint is only a pale mark: a hint, if you look. */
    return (
      <g opacity="0.3">
        <GlowPaint fill="#fff7dc" {...writing} />
      </g>
    );
  }
  if (version === "words") {
    return (
      <g fill={INK} fontFamily="var(--font-display)" textAnchor="middle" transform={writing.textT}>
        <text x="800" y="168" fontSize="40" transform="rotate(-2 800 168)">
          leave a light
        </text>
        <text x="800" y="214" fontSize="40" transform="rotate(-2 800 214)">
          on for me
        </text>
        <path d="M905 205 c6 -10 18 -6 14 4 c-3 8 -14 14 -14 14 c0 0 -11 -6 -14 -14 c-4 -10 8 -14 14 -4z" />
        <text x="1005" y="520" fontSize="20" transform="rotate(6 1005 520)" opacity="0.8">
          — k.
        </text>
      </g>
    );
  }
  if (version === "work") {
    return (
      <g transform={`${writing.textT} rotate(-2 800 170)`}>
        <rect x="660" y="92" width="280" height="150" fill="#fbf1d6" opacity="0.9" />
        <rect x="770" y="84" width="60" height="16" fill="#e3c77a" opacity="0.8" />
        <text x="680" y="128" fontSize="22" fontFamily="var(--font-display)" fill={INK}>
          things I made:
        </text>
      </g>
    );
  }
  return null;
}

const WORK = [
  { label: "Rebates", href: "/work/rebates" },
  { label: "Claims", href: "/work/claims" },
  { label: "Protection", href: "/work/protection" },
];

function WorkLinks({ lit, transform }: { lit: boolean; transform: string }) {
  return (
    <g
      transform={`${transform} rotate(-2 800 170)`}
      style={{
        opacity: lit ? 1 : 0,
        transition: "opacity 0.6s ease",
        pointerEvents: lit ? "auto" : "none",
      }}
    >
      {WORK.map((w, i) => (
        <a key={w.href} href={w.href} tabIndex={lit ? 0 : -1}>
          <text
            x="690"
            y={162 + i * 28}
            fontSize="22"
            fontFamily="var(--font-display)"
            fill={INK}
            textDecoration="underline"
          >
            {w.label} ↗
          </text>
        </a>
      ))}
    </g>
  );
}

/* The glow-in-the-dark paint: a line over the lamp and a few stars. */
const STARS: [number, number, number][] = [
  [560, 330, 9], [620, 520, 6], [540, 620, 7], [1040, 300, 8], [1000, 470, 6], [1060, 640, 9],
  [660, 160, 5], [950, 120, 6],
];

function starPath(x: number, y: number, r: number) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    return `${(x + Math.cos(a) * k).toFixed(1)},${(y + Math.sin(a) * k).toFixed(1)}`;
  });
  return `M${pts.join("L")}Z`;
}

function GlowPaint({ fill, textT, stars }: { fill: string } & Writing) {
  return (
    <g fill={fill} fontFamily="var(--font-display)" textAnchor="middle">
      <g transform={textT}>
        <text x="800" y="168" fontSize="36" transform="rotate(-2 800 168)">
          the dark keeps
        </text>
        <text x="800" y="212" fontSize="36" transform="rotate(-2 800 212)">
          what the light gave it
        </text>
      </g>
      {stars > 0 && STARS.map(([x, y, r], i) => <path key={i} d={starPath(x, y, r * 1.6 * stars)} />)}
    </g>
  );
}

/* A cat sat between the lamp and the wall, so it is only ever a shadow.
   Its tail goes now and then. */
function Cat({
  filter,
  reduce,
  transform,
  opacity,
}: {
  filter: string;
  reduce: boolean;
  transform: string;
  opacity: number;
}) {
  return (
    <g transform={transform} fill="#2a1a06" opacity={opacity} filter={filter}>
      <path d="M40 210 C20 210 10 190 14 160 C18 125 30 100 38 80 C30 70 26 55 28 42 L22 10 L42 27 C50 23 60 23 68 27 L86 9 L82 42 C86 56 82 72 72 82 C88 110 100 150 98 185 C97 200 90 210 80 210 Z" />
      <motion.path
        d="M88 206 C118 208 136 188 128 160"
        fill="none"
        stroke="#2a1a06"
        strokeWidth="11"
        strokeLinecap="round"
        style={{ originX: "88px", originY: "206px" }}
        animate={reduce ? undefined : { rotate: [0, -14, 0, -6, 0] }}
        transition={{
          duration: 3.2,
          repeat: Infinity,
          repeatDelay: 1.6,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}
