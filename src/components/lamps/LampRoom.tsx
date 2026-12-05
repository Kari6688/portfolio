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
import { lamps, ROOM_H, ROOM_W, type Glow, type LampDef, type Spot } from "./art";
import { click, setClicks, setMusic, wake } from "./sound";
import styles from "./lamps.module.css";

type Dials = {
  reach: number;
  ambient: number;
  haze: number;
  unlit: number;
  bloom: number;
  charge: number;
  fade: number;
  glow: number;
  flicker: boolean;
  warmUp: number;
  coolDown: number;
};

const SOUND_KEY = "lamps:sound";

/**
 * Day 4 — ambient light.
 *
 * A dark room with one lamp in the middle of it. Turning the lamp on is
 * the only thing to do, and what it shows is the point: the room was
 * there the whole time, and light is what decides how much of it you
 * get. Swipe, or the arrows, for the next lamp and the next room.
 */
export default function LampRoom() {
  const dials = useDialKit("Lamps", {
    light: {
      /* How far the light carries, as a scale on each lamp's throw. */
      reach: [1, 0.5, 1.6, 0.01],
      /* How much of the room shows with every lamp off. */
      ambient: [0.06, 0, 0.3, 0.005],
      /* Light caught in the air, in the lamp's colour. */
      haze: [0.12, 0, 0.8, 0.01],
      /* How much light is left on the lamp itself when it is off. */
      unlit: [0.14, 0, 1, 0.01],
      /* How far the glow off the shade spreads, in room pixels. */
      bloom: [28, 0, 80, 1],
    },
    paint: {
      /* ms of light to charge the glow paint fully. */
      charge: [3500, 300, 10000, 50],
      /* ms for the glow to die away once the lamp is off. */
      fade: [9000, 1000, 30000, 100],
      /* How bright it glows at full charge. */
      glow: [1, 0, 1, 0.01],
    },
    switch: {
      /* A bulb that catches rather than fading up. */
      flicker: true,
      /* ms from the click to full light. */
      warmUp: [620, 80, 2000, 10],
      /* ms for the glow to die after the click. */
      coolDown: [480, 60, 2000, 10],
    },
    sound: {
      music: [0.6, 0, 1, 0.01],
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
    <div className={styles.page} ref={page}>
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
            dials={{ ...dials.light, ...dials.switch, ...dials.paint }}
            page={page}
            onToggle={() => {
              if (!dragged.current) toggleLamp();
            }}
          />
        </AnimatePresence>
      </div>

      <header className={styles.head}>
        <BackLink href="/31/4" />
      </header>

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

function Room({
  lamp,
  on,
  dir,
  dials,
  page,
  onToggle,
}: {
  lamp: LampDef;
  on: boolean;
  dir: number;
  dials: Dials;
  page: React.RefObject<HTMLDivElement | null>;
  onToggle: () => void;
}) {
  const id = `l${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const l = useMotionValue(on ? 1 : 0);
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
      const k = dials.reach * (0.55 + 0.45 * Math.sqrt(Math.max(0, v)));
      const t = `translate(${sx} ${sy}) scale(${k}) translate(${-sx} ${-sy})`;
      maskSpread.current?.setAttribute("transform", t);
      hazeSpread.current?.setAttribute("transform", t);
    };
    set(l.get());
    return l.on("change", set);
  }, [l, sx, sy, dials.reach]);
  const dark = useTransform(l, (v) => 1 - v);

  /* Glow paint. The lamp charges it while it is on, and it gives the
     charge back once it is off: fast at first, then a long tail, the
     way the real thing fades. Under the lamp it cannot be seen at all —
     it is only the dark that shows it. */
  const charge = useMotionValue(0);
  useEffect(() => {
    const c = on
      ? animate(charge, 1, {
          duration: (dials.charge / 1000) * (1 - charge.get()),
          ease: "linear",
        })
      : animate(charge, 0, {
          duration: (dials.fade / 1000) * charge.get(),
          ease: [0.05, 0.7, 0.3, 1],
        });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  const glowing = useTransform(() => charge.get() * (1 - l.get()) ** 3 * dials.glow);
  /* Lit, the paint is just a pale mark on the wall: a hint, if you look. */
  const painted = useTransform(l, (v) => v * 0.07);
  const a = Math.round(dials.ambient * 255);

  const { src, w, h, x, floor, height } = lamp.lamp;
  const lw = (w / h) * height;
  const box = { x: x - lw / 2, y: floor - height, width: lw, height };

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
        viewBox={`0 0 ${ROOM_W} ${ROOM_H}`}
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
              values={`${dials.unlit} 0 0 0 0  0 ${dials.unlit} 0 0 0  0 0 ${dials.unlit * 1.05} 0 0  0 0 0 1 0`}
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
            <feFlood floodColor={lamp.color} result="tint" />
            <feComposite in="tint" in2="bright" operator="in" result="glow" />
            <feGaussianBlur in="glow" stdDeviation={dials.bloom} />
          </filter>
          {/* Phosphor: the paint, and a soft green halo off it. */}
          <filter id={`${id}-phos`} x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="halo" />
            <feMerge>
              <feMergeNode in="halo" />
              <feMergeNode in="halo" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g mask={`url(#${id}-m)`}>
          <image href={lamp.room} width={ROOM_W} height={ROOM_H} preserveAspectRatio="none" />
        </g>
        <motion.g style={{ opacity: painted }} aria-hidden="true">
          <GlowPaint glow={lamp.glow} fill="#efe6d2" />
        </motion.g>
        <motion.g style={{ opacity: glowing }} filter={`url(#${id}-phos)`} aria-hidden="true">
          <GlowPaint glow={lamp.glow} fill="#c8ffd8" />
        </motion.g>
        <g opacity={dials.haze} style={{ mixBlendMode: "screen" }}>
          <motion.g style={{ opacity: l }} ref={hazeSpread}>
            {spots(lamp.light, lamp.color, "h")}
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
          {/* Its foot on the surface, so it stands rather than floats. */}
          <ellipse
            cx={x}
            cy={floor - 2}
            rx={lw * 0.42}
            ry={Math.max(6, lw * 0.05)}
            fill="#000"
            opacity="0.55"
          />
          <image href={src} {...box} filter={`url(#${id}-off)`} />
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
      </svg>
    </motion.div>
  );
}

/* A five-pointed star, the stick-on kind. */
function starPath(x: number, y: number, r: number) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    return `${(x + Math.cos(a) * k).toFixed(1)},${(y + Math.sin(a) * k).toFixed(1)}`;
  });
  return `M${pts.join("L")}Z`;
}

function GlowPaint({ glow, fill }: { glow: Glow; fill: string }) {
  return (
    <g fill={fill}>
      {glow.lines.map((t, i) => (
        <text
          key={i}
          x={t.x}
          y={t.y}
          fontSize={t.size}
          textAnchor="middle"
          fontFamily="var(--font-display)"
          transform={t.rotate ? `rotate(${t.rotate} ${t.x} ${t.y})` : undefined}
        >
          {t.text}
        </text>
      ))}
      {glow.stars?.map(([x, y, r], i) => (
        <path key={i} d={starPath(x, y, r * 1.6)} />
      ))}
    </g>
  );
}
