"use client";

import { useDialKit } from "dialkit";
import { useEffect, useMemo, useRef, useState } from "react";
import { cities, mapFor, project, type City, type CityKey } from "@/data/coffee";
import MapAscii from "./MapAscii";
import { useMapLayers } from "./mapLayers";
import WaterRipples from "./WaterRipples";
import styles from "./coffee.module.css";

/**
 * Coffee, by city — the board itself, without the page around it.
 *
 * One city at a time: pick it at the top, and its map comes up with the
 * shops pinned on it. Pointing at a pin names it; clicking one opens it
 * on the right — a photo, the name, and a line on why — so the map stays
 * a map and the reading happens beside it, not on top of it.
 *
 * It is its own component because it is in two places: the coffee page,
 * which puts the site's shell around it, and day one of the calendar,
 * which puts it in a panel. Both want the same thing at the same size,
 * and a second copy of it would be a second thing to keep in step.
 */
export default function CoffeeBoard() {
  const [cityKey, setCityKey] = useState<CityKey>(cities[0].key);
  const city = cities.find((c) => c.key === cityKey) ?? cities[0];

  /*
    The board's own numbers, live.

    Everything here is a measurement the layout turns on and nothing
    here is a decision the code makes: how wide the map is against the
    card beside it, what is between them, how big the three city names
    are. The defaults are the design — the panel only shows in
    development or behind ?dials — so with it shut the board renders
    exactly as it would without any of this.

    On the board rather than on the page, because the board is in two
    places and the numbers belong to it in both.
  */
  const dials = useDialKit(
    "Coffee board",
    {
      /* Tuned on the board and read back off the panel. */
      cities: {
        /* The three city names, in rem. */
        size: [0.8125, 0.625, 1.375, 0.0625],
        gap: [0.125, 0, 1.5, 0.0625],
      },
      map: {
        /* The widest the map may be, in rem. */
        width: [29, 16, 60, 0.5],
        /* Between the map and the card beside it, in rem. */
        gap: [4.75, 0.5, 10, 0.25],
        /* Over the map, under the cities, in rem. */
        top: [0.5, 0, 6, 0.125],
      },
      card: {
        width: [14, 7, 24, 0.5],
        /* How far down the map the card starts, in rem. */
        drop: [7.5, 0, 10, 0.25],
        name: [0.9375, 0.75, 1.75, 0.0625],
      },
    },
    { id: "coffee-board", persist: true },
  );

  return (
    <div
      className={styles.board}
      style={{
        ["--city-size" as string]: `${dials.cities.size}rem`,
        ["--city-gap" as string]: `${dials.cities.gap}rem`,
        ["--map-w" as string]: `${dials.map.width}rem`,
        ["--view-gap" as string]: `${dials.map.gap}rem`,
        ["--view-top" as string]: `${dials.map.top}rem`,
        ["--card-w" as string]: `${dials.card.width}rem`,
        ["--card-top" as string]: `${dials.card.drop}rem`,
        ["--name-size" as string]: `${dials.card.name}rem`,
      }}
    >
      <div className={styles.cities} role="group" aria-label="City">
        {cities.map((c) => (
          <button
            key={c.key}
            type="button"
            className={styles.cityBtn}
            aria-pressed={c.key === cityKey}
            onClick={() => setCityKey(c.key)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Keyed, so changing city starts its selection afresh and the
          new map fades in rather than swapping under the old pins. */}
      <CityView key={city.key} city={city} />
    </div>
  );
}

/* How far in from the edge an off-map pin sits, as a fraction. */
const INSET = 0.035;

/* The closest two pins may be drawn, in pixels, centre to centre.
   Matches the dot's hit circle, so no pin is ever under another's. */
const APART = 19;

/**
 * Nudge pins apart until none is under another.
 *
 * A map of a whole city is a hard scale to pin at: Wu Wei on Kensington
 * Avenue and Matcha Haus on Bathurst are 340 metres apart, which at the
 * board's width is nine pixels — the two dots draw on top of each other
 * and only the upper one can be clicked. So any pair closer than a dot's
 * width is pushed apart along the line between them, half each, a few
 * rounds until everything has its own room.
 *
 * It is done in pixels against the rendered map rather than in fractions,
 * because the map's width is a dial: the same two shops are nine pixels
 * apart at one setting and fourteen at another, and only one of those
 * needs moving.
 *
 * Nobody is reading a street number off this map. Five pixels of nudge
 * is a fifty-metre lie about where a shop is, on a picture whose whole
 * point is which part of town to walk to.
 */
function declutter(
  pts: { x: number; y: number }[],
  w: number,
  h: number,
) {
  const px = pts.map((p) => ({ x: p.x * w, y: p.y * h }));
  for (let pass = 0; pass < 12; pass++) {
    let moved = false;
    for (let i = 0; i < px.length; i++) {
      for (let j = i + 1; j < px.length; j++) {
        let dx = px[j].x - px[i].x;
        let dy = px[j].y - px[i].y;
        let d = Math.hypot(dx, dy);
        if (d >= APART) continue;
        /* Two shops at the same address: part them sideways. */
        if (d < 0.01) {
          dx = 1;
          dy = 0;
          d = 1;
        }
        const push = (APART - d) / 2;
        const ux = (dx / d) * push;
        const uy = (dy / d) * push;
        px[i].x -= ux;
        px[i].y -= uy;
        px[j].x += ux;
        px[j].y += uy;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return px.map((p) => ({ x: p.x / w, y: p.y / h }));
}

function CityView({ city }: { city: City }) {
  const sheet = mapFor(city.key);
  /* The shape the map is drawn at: the sheet's own, less whatever the
     city takes off its height. */
  const map = useMemo(
    () => ({ width: sheet.width, height: sheet.height * (city.squash ?? 1) }),
    [sheet, city.squash],
  );
  const layers = useMapLayers(city.key);
  /* The shop open on the right. One is always open, so the space beside
     the map is never an empty box waiting to be explained. */
  const [picked, setPicked] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const shop = city.shops[picked];

  /* How wide the map is drawn, so pins can be parted in pixels. The
     width is a dial and the page is responsive, so it is measured
     rather than assumed. */
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapW, setMapW] = useState(0);
  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setMapW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pins = useMemo(() => {
    const base = city.shops.map((s) => {
      const p = project(city.key, s.lat, s.lng);
      const off = p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1;
      const x = Math.min(1 - INSET, Math.max(INSET, p.x));
      const y = Math.min(1 - INSET, Math.max(INSET, p.y));
      /* Points from where the pin is drawn toward where the shop is. */
      const angle = off
        ? (Math.atan2(p.y - y, (p.x - x) * (map.width / map.height)) * 180) /
          Math.PI
        : 0;
      return { s, x, y, off, angle };
    });
    if (!mapW) return base;
    const spread = declutter(
      base,
      mapW,
      mapW * (map.height / map.width),
    );
    return base.map((b, i) => ({ ...b, x: spread[i].x, y: spread[i].y }));
  }, [city, map, mapW]);

  return (
    <section className={styles.view} aria-label={`Coffee around ${city.name}`}>
      <figure className={styles.figure}>
        <div
          ref={mapRef}
          className={styles.map}
          style={{
            aspectRatio: `${map.width} / ${map.height}`,
            /* Never taller than most of the window. */
            width: `min(100%, calc(72svh * ${(map.width / map.height).toFixed(3)}))`,
          }}
        >
          {/* The map, drawn in glyphs: the water moving underneath, the
              streets and shore over it. Both only draw where they belong,
              so neither hides the other. */}
          <WaterRipples layers={layers} className={styles.layer} />
          <MapAscii layers={layers} className={styles.layer} />

          <span className={styles.north} aria-hidden="true">
            <span>N</span>
            <svg viewBox="0 0 10 24" width="10" height="24">
              <path d="M5 23V2M1 6l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
          </span>

          {pins.map(({ s, x, y, off, angle }, i) => (
            <button
              key={s.name}
              type="button"
              className={styles.pin}
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
              data-picked={picked === i ? "" : undefined}
              data-hover={hover === i ? "" : undefined}
              aria-label={`${s.name}, ${s.area}${off ? " (off the map)" : ""}`}
              aria-pressed={picked === i}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => setPicked(i)}
            >
              {off ? (
                <svg
                  className={styles.pinArrow}
                  viewBox="0 0 24 24"
                  style={{ transform: `rotate(${angle}deg)` }}
                  aria-hidden="true"
                >
                  <path d="M10 12h12M17 7l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              ) : null}
              <span className={styles.pinDot} aria-hidden="true" />
              <span className={styles.pinTip} aria-hidden="true">
                {s.name}
              </span>
            </button>
          ))}
        </div>

        <figcaption className={styles.credit}>
          ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>
        </figcaption>
      </figure>

      {/* Keyed, so each shop's card fades in on its own. */}
      <aside key={shop.name} className={styles.card} aria-live="polite">
        <div className={styles.photo}>
          {shop.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- see the map above
            <img src={shop.photo} alt={shop.name} className={styles.photoImg} />
          ) : (
            <span className={`${styles.photoSoon} bit`}>Photo soon</span>
          )}
        </div>
        <p className={styles.cardName}>
          {shop.url ? (
            <a href={shop.url} target="_blank" rel="noreferrer">
              {shop.name} <span aria-hidden="true">↗</span>
            </a>
          ) : (
            shop.name
          )}
        </p>
        <p className={`${styles.cardArea} bit`}>{shop.area}</p>
        {shop.note ? <p className={styles.cardNote}>{shop.note}</p> : null}
      </aside>
    </section>
  );
}
