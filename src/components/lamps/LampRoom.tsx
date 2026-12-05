"use client";

import { useDialKit } from "dialkit";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { lamps, ROOM_H, ROOM_W, TUNE, type LampDef, type Spot, type Tune } from "./art";
import { click, setClicks, setMusic, wake } from "./sound";
import styles from "./lamps.module.css";

type Dials = {
  flicker: boolean;
  warmUp: number;
  coolDown: number;
};

const SOUND_KEY = "lamps:sound";

/**
 * Day 4 — ambient light.
 *
 * Ten lamps that changed what a lamp looks like, each in a dark room of
 * its own. Turning the lamp on is the only thing to do, and what it
 * shows is the point: the room was there the whole time, and light is
 * what decides how much of it you get. Once it is on, what the lamp is
 * shows underneath. Swipe, or the arrows, for the next lamp.
 */
/* `embedded` puts the room inside something else (the day 4 panel on
   the advent wall), which has its own way back. */
export default function LampRoom({ embedded = false }: { embedded?: boolean } = {}) {
  const dials = useDialKit("Lamps", {
    switch: {
      /* A bulb that catches rather than fading up. */
      flicker: true,
      /* ms from the click to full light. */
      warmUp: [620, 80, 2000, 10],
      /* ms for the glow to die after the click. */
      coolDown: [730, 60, 2000, 10],
    },
    sound: {
      music: [0.44, 0, 1, 0.01],
      clicks: [0.7, 0, 1, 0.01],
    },
  });

  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [touched, setTouched] = useState(false);
  const [sound, setSound] = useState(true);
  const page = useRef<HTMLDivElement>(null);

  const lamp = lamps[index];
  /* Each lamp's own dials, as they stand: read by the room it is in. */
  const [tunes, setTunes] = useState<Record<string, Tune>>({});
  const tune = tunes[lamp.id] ?? { ...TUNE, ...lamp.tune };
  const onTune = useCallback((id: string, t: Tune) => setTunes((all) => ({ ...all, [id]: t })), []);

  /* Read after mount: the server has no storage. */
  useEffect(() => {
    try {
      if (localStorage.getItem(SOUND_KEY) === "off") setSound(false);
    } catch {}
  }, []);

  /* The browser holds sound back until the page is touched, so the room
     starts on the first touch of anything. */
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

  const toggleLamp = useCallback(() => {
    const next = !on[lamp.id];
    setOn((s) => ({ ...s, [lamp.id]: next }));
    setTouched(true);
    if (soundRef.current) {
      wake();
      click(next);
    }
  }, [on, lamp.id]);

  const go = useCallback((step: number) => {
    setDir(step);
    setIndex((i) => (i + step + lamps.length) % lamps.length);
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go]);

  /* A swipe is a drag that went sideways further than it went down; a
     press that barely moved is a tap and falls through to the lamp. */
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const dragged = useRef(false);
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    dragged.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) dragged.current = true;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
  };

  return (
    <div className={`${styles.page}${embedded ? ` ${styles.embedded}` : ""}`} ref={page}>
      <div
        className={styles.stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
      >
        <AnimatePresence initial={false} custom={dir}>
          <Room
            key={lamp.id}
            lamp={lamp}
            on={!!on[lamp.id]}
            dir={dir}
            dials={dials.switch}
            tune={tune}
            page={page}
            onToggle={() => {
              if (!dragged.current) toggleLamp();
            }}
          />
        </AnimatePresence>
      </div>

      {!embedded && (
        <header className={styles.head}>
          <BackLink href="/31/4" />
        </header>
      )}

      <button
        type="button"
        className={`${styles.sound} bit`}
        aria-pressed={sound}
        onClick={toggleSound}
      >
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

      <LampDials key={lamp.id} lamp={lamp} onChange={onTune} />

      <AnimatePresence mode="wait" initial={false}>
        <Info key={lamp.id} lamp={lamp} on={!!on[lamp.id]} />
      </AnimatePresence>

      <nav className={styles.nav} aria-label="Lamps">
        <button type="button" className={styles.arrow} onClick={() => go(-1)} aria-label="Previous lamp">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3L5 8l5 5" />
          </svg>
        </button>
        <div className={`${styles.label} bit`} aria-live="polite">
          <span className={styles.count}>
            {String(index + 1).padStart(2, "0")} / {String(lamps.length).padStart(2, "0")}
          </span>
          <span>{lamp.name}</span>
        </div>
        <button type="button" className={styles.arrow} onClick={() => go(1)} aria-label="Next lamp">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6 3l5 5-5 5" />
          </svg>
        </button>
      </nav>

      <p className={`${styles.hint} bit`} data-gone={touched ? "" : undefined} aria-hidden="true">
        Tap the lamp
      </p>
    </div>
  );
}

const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 70 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -70 }),
};

/* What the lamp is, under it once it is on. It comes up with the light
   and goes with it, and its link only works while it can be read. */
function Info({ lamp, on }: { lamp: LampDef; on: boolean }) {
  const { year, designer, text, source } = lamp.info;
  return (
    <motion.section
      className={styles.info}
      data-on={on ? "" : undefined}
      aria-hidden={!on}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <p className={`${styles.meta} bit`}>
        {year} · {designer}
      </p>
      <p className={styles.text}>{text}</p>
      <a className={`${styles.source} bit`} href={source.href} target="_blank" rel="noreferrer" tabIndex={on ? 0 : -1}>
        {source.label} ↗
      </a>
    </motion.section>
  );
}

/*
 * One panel of dials for the lamp on screen, named after it, starting
 * from its own settings. A new lamp brings its own panel; what was set
 * on the last one is kept while the page is open, and "Copy parameters"
 * gives the numbers to make it stick.
 */
function LampDials({ lamp, onChange }: { lamp: LampDef; onChange: (id: string, t: Tune) => void }) {
  const t = { ...TUNE, ...lamp.tune };
  const d = useDialKit(lamp.name, {
    lamp: {
      size: [t.size, 0.4, 1.8, 0.01],
      x: [t.x, -400, 400, 1],
      y: [t.y, -300, 300, 1],
    },
    shadow: {
      opacity: [t.shadowOpacity, 0, 1, 0.01],
      width: [t.shadowWidth, 0.2, 3, 0.01],
      depth: [t.shadowDepth, 0.05, 1, 0.01],
      blur: [t.shadowBlur, 0, 30, 0.5],
      y: [t.shadowY, -60, 60, 1],
    },
    light: {
      /* How far the light carries, as a scale on the lamp's throw. */
      reach: [t.reach, 0.4, 1.8, 0.01],
      /* How much of the room shows with the lamp off. */
      ambient: [t.ambient, 0, 0.4, 0.005],
      /* Light caught in the air, in the lamp's colour. */
      haze: [t.haze, 0, 0.8, 0.01],
      /* How much light is left on the lamp itself when it is off. */
      unlit: [t.unlit, 0, 1, 0.01],
      /* How far the glow off the shade spreads, in room pixels. */
      bloom: [t.bloom, 0, 80, 1],
      color: t.color ?? lamp.color,
    },
    film: {
      grain: [t.grain, 0, 0.6, 0.01],
    },
  });
  const tune: Tune = {
    size: d.lamp.size,
    x: d.lamp.x,
    y: d.lamp.y,
    shadowOpacity: d.shadow.opacity,
    shadowWidth: d.shadow.width,
    shadowDepth: d.shadow.depth,
    shadowBlur: d.shadow.blur,
    shadowY: d.shadow.y,
    reach: d.light.reach,
    ambient: d.light.ambient,
    haze: d.light.haze,
    unlit: d.light.unlit,
    bloom: d.light.bloom,
    color: d.light.color,
    grain: d.film.grain,
  };
  const key = JSON.stringify(tune);
  useEffect(() => {
    onChange(lamp.id, JSON.parse(key));
  }, [key, lamp.id, onChange]);
  return null;
}

function Room({
  lamp,
  on,
  dir,
  dials,
  tune,
  page,
  onToggle,
}: {
  lamp: LampDef;
  on: boolean;
  dir: number;
  dials: Dials;
  tune: Tune;
  page: React.RefObject<HTMLDivElement | null>;
  onToggle: () => void;
}) {
  const id = `l${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const l = useMotionValue(on ? 1 : 0);
  const view = useView(lamp);
  const reduce = useReducedMotion();
  const first = useRef(true);

  /* The light, and the page's own type, which reads the same number. */
  useEffect(() => {
    const set = (v: number) => page.current?.style.setProperty("--l", v.toFixed(3));
    set(l.get());
    return l.on("change", set);
  }, [l, page]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) {
      const c = animate(l, on ? 1 : 0, { duration: 0.15 });
      return () => c.stop();
    }
    if (on && dials.flicker) {
      /* It catches, drops, catches again, and settles. */
      const c = animate(l, [l.get(), 0.72, 0.18, 0.9, 0.55, 1], {
        duration: dials.warmUp / 1000,
        times: [0, 0.08, 0.17, 0.3, 0.42, 1],
        ease: "easeOut",
      });
      return () => c.stop();
    }
    const c = animate(l, on ? 1 : 0, {
      duration: (on ? dials.warmUp : dials.coolDown) / 1000,
      ease: on ? [0.3, 0.7, 0.3, 1] : [0.15, 0, 0.1, 1],
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  const [sx, sy] = lamp.source;
  /* The light opens outward as it comes up, rather than only fading in. */
  const maskSpread = useRef<SVGGElement>(null);
  const hazeSpread = useRef<SVGGElement>(null);
  useEffect(() => {
    const set = (v: number) => {
      const k = tune.reach * (0.55 + 0.45 * Math.sqrt(Math.max(0, v)));
      const t = `translate(${tune.x} ${tune.y}) translate(${sx} ${sy}) scale(${k}) translate(${-sx} ${-sy})`;
      maskSpread.current?.setAttribute("transform", t);
      hazeSpread.current?.setAttribute("transform", t);
    };
    set(l.get());
    return l.on("change", set);
  }, [l, sx, sy, tune.reach, tune.x, tune.y]);
  const dark = useTransform(l, (v) => 1 - v);
  const unlitLamp = useTransform(l, (v) => 1 - Math.max(0, v) ** 3);

  const a = Math.round(tune.ambient * 255);
  const color = tune.color ?? lamp.color;

  const { src, w, h, x, floor, height } = lamp.lamp;
  const lw = (w / h) * height;
  const box = { x: x - lw / 2, y: floor - height, width: lw, height };
  /* The dials move the lamp and size it about its own foot, so it stays
     standing on whatever it stands on. */
  const fx = lamp.foot?.x ?? x;
  const place = `translate(${tune.x} ${tune.y}) translate(${fx} ${floor}) scale(${tune.size}) translate(${-fx} ${-floor})`;
  const top = floor - height * tune.size + tune.y;

  const spots = (list: Spot[], color: string, key: string) =>
    list.map((s, i) => {
      const peak = s.peak ?? 1;
      const core = s.core ?? 0.15;
      return (
        <g key={`${key}${i}`}>
          <radialGradient id={`${id}-${key}${i}`}>
            <stop offset="0" stopColor={color} stopOpacity={peak} />
            <stop offset={core} stopColor={color} stopOpacity={peak * 0.92} />
            <stop offset="0.6" stopColor={color} stopOpacity={peak * 0.35} />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
          <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={`url(#${id}-${key}${i})`} />
        </g>
      );
    });

  return (
    <motion.div
      className={styles.room}
      custom={dir}
      variants={slide}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: reduce ? 0 : 0.5, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <svg
        viewBox={view}
        preserveAspectRatio="xMidYMid slice"
        className={styles.svg}
      >
        <defs>
          <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width={ROOM_W} height={ROOM_H}>
            <rect width={ROOM_W} height={ROOM_H} fill={`rgb(${a},${a},${a})`} />
            {lamp.night && <motion.g style={{ opacity: dark }}>{spots(lamp.night, "#fff", "n")}</motion.g>}
            <motion.g style={{ opacity: l }} ref={maskSpread}>
              {spots(lamp.light, "#fff", "m")}
            </motion.g>
          </mask>
          {/* The lamp in a dark room: the same photo, most of the light
              taken out of it. */}
          <filter id={`${id}-off`} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values={`${tune.unlit} 0 0 0 0  0 ${tune.unlit} 0 0 0  0 0 ${tune.unlit * 1.05} 0 0  0 0 0 1 0`}
            />
          </filter>
          {/* Lit: warmed, the way a white shade goes in its own light. */}
          <filter id={`${id}-on`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="1.06 0 0 0 0.02  0 0.98 0 0 0.01  0 0 0.84 0 0  0 0 0 1 0" />
          </filter>
          {/* The bloom: only what is bright in the lamp, blurred out and
              coloured by the light. */}
          <filter id={`${id}-bloom`} x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.33 0.33 0.33 0 -0.62"
              result="bright"
            />
            <feFlood floodColor={color} result="tint" />
            <feComposite in="tint" in2="bright" operator="in" result="glow" />
            <feGaussianBlur in="glow" stdDeviation={tune.bloom} />
          </filter>
          {/* The shadow under the foot, soft at the edge. */}
          <filter id={`${id}-foot`} filterUnits="userSpaceOnUse" x="0" y="0" width={ROOM_W} height={ROOM_H}>
            <feGaussianBlur stdDeviation={tune.shadowBlur} />
          </filter>
          {/* Film grain, laid over the room so it reads as a photograph
              and the dark is not a flat black. */}
          <filter id={`${id}-grain`} filterUnits="userSpaceOnUse" x="0" y="0" width={ROOM_W} height={ROOM_H}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>

        <g mask={`url(#${id}-m)`}>
          <image href={lamp.room} width={ROOM_W} height={ROOM_H} preserveAspectRatio="none" />
        </g>
        {/* The floor of the photo goes into the dark, so what is written
            under the lamp sits on black and the photo has no hard edge
            where a phone lifts it. */}
        <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060505" stopOpacity="0" />
          <stop offset="0.6" stopColor="#060505" stopOpacity="0.85" />
          <stop offset="1" stopColor="#060505" stopOpacity="1" />
        </linearGradient>
        <rect x={-ROOM_W} y={ROOM_H - 200} width={ROOM_W * 3} height="200" fill={`url(#${id}-floor)`} />
        <rect x={-ROOM_W} y={ROOM_H} width={ROOM_W * 3} height="400" fill="#060505" />
        <g opacity={tune.haze} style={{ mixBlendMode: "screen" }}>
          <motion.g style={{ opacity: l }} ref={hazeSpread}>
            {spots(lamp.light, color, "h")}
          </motion.g>
        </g>

        <g
          className={styles.lamp}
          role="button"
          tabIndex={0}
          aria-pressed={on}
          aria-label={`${lamp.name} lamp, ${on ? "on" : "off"}`}
          onClick={onToggle}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggle();
            }
          }}
        >
          {/* A lamp that hangs: the cord it hangs from, from the ceiling
              to wherever the lamp has been moved. */}
          {lamp.hang !== undefined && (
            <line
              x1={x + tune.x}
              x2={x + tune.x}
              y1={lamp.hang}
              y2={top + 4}
              stroke="#8a8378"
              strokeWidth="2"
              filter={`url(#${id}-off)`}
            />
          )}
          <g transform={place}>
            {/* Its foot on the surface, so it stands rather than floats. */}
            {lamp.foot && (
              <ellipse
                cx={lamp.foot.x}
                cy={floor - 3 + tune.shadowY}
                rx={lamp.foot.rx * 1.25 * tune.shadowWidth}
                ry={Math.max(2, lamp.foot.rx * tune.shadowDepth * tune.shadowWidth)}
                fill="#000"
                opacity={tune.shadowOpacity}
                filter={`url(#${id}-foot)`}
              />
            )}
            {/* Unlit, it goes as the lit one comes, or its dark edge
                would show round the lit one as a rim. */}
            <motion.g style={{ opacity: unlitLamp }}>
              <image href={src} {...box} filter={`url(#${id}-off)`} />
            </motion.g>
            <motion.g style={{ opacity: l }}>
              <image href={src} {...box} filter={`url(#${id}-on)`} />
            </motion.g>
            <motion.g style={{ opacity: l, mixBlendMode: "screen" }}>
              <image href={src} {...box} filter={`url(#${id}-bloom)`} />
              <image href={src} {...box} filter={`url(#${id}-bloom)`} opacity="0.6" />
            </motion.g>
            {/* A plain box over the lamp, so the hit area is its whole
                outline and not just its painted pixels. */}
            <rect {...box} fill="transparent" />
          </g>
        </g>
        {tune.grain > 0 && (
          <rect
            width={ROOM_W}
            height={ROOM_H}
            filter={`url(#${id}-grain)`}
            opacity={tune.grain}
            style={{ mixBlendMode: "overlay", pointerEvents: "none" }}
            aria-hidden="true"
          />
        )}
      </svg>
    </motion.div>
  );
}

/* Which part of the room to show. A wide window shows all of it across;
   a narrower one only shows the middle, so it moves sideways towards the
   lamp's own middle (an Arco's shade is a long way from its foot) as far
   as the photo allows, and on a phone held upright it also lifts the
   room a little, so the writing under it sits on the dark floor. */
function useView(lamp: LampDef) {
  const [aspect, setAspect] = useState(ROOM_W / ROOM_H);
  useEffect(() => {
    const read = () => setAspect(window.innerWidth / Math.max(1, window.innerHeight));
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  const seen = Math.min(ROOM_W, ROOM_H * aspect);
  const slack = (ROOM_W - seen) / 2;
  const focus = lamp.focus ?? ROOM_W / 2;
  const dx = Math.max(-slack, Math.min(slack, focus - ROOM_W / 2));
  const dy = aspect < 1 ? (lamp.lift ?? 70) : 0;
  return `${dx.toFixed(1)} ${dy} ${ROOM_W} ${ROOM_H}`;
}
