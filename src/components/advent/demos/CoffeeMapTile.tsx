"use client";

import { useState } from "react";
import MapAscii from "@/components/coffee/MapAscii";
import WaterRipples from "@/components/coffee/WaterRipples";
import { useMapLayers } from "@/components/coffee/mapLayers";
import { cities, mapFor, project } from "@/data/coffee";
import styles from "../advent.module.css";

/* How far in from the edge a shop past the border sits, as a fraction. */
const INSET = 0.045;

/**
 * Day one, on the wall: the map and nothing else.
 *
 * The panel shows the whole board — the three cities across the top, the
 * map, the shop open beside it. A tile is a quarter of a column and
 * cannot hold that, and the board's own layout is set by the width of
 * the window rather than the width of its box, so dropping it in here
 * would lay the wide version out in a 260px hole.
 *
 * So the tile is the thing recognised rather than the thing used: one
 * city, drawn in glyphs on the page's own paper, with the pins on it.
 * Nothing in a tile can be pointed at in any case.
 */
export default function CoffeeMapTile() {
  const city = cities[0];
  const map = mapFor(city.key);
  const layers = useMapLayers(city.key);
  const [picked] = useState(0);

  const pins = city.shops.map((s) => {
    const p = project(city.key, s.lat, s.lng);
    const off = p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1;
    const x = Math.min(1 - INSET, Math.max(INSET, p.x));
    const y = Math.min(1 - INSET, Math.max(INSET, p.y));
    const angle = off
      ? (Math.atan2(p.y - y, (p.x - x) * (map.width / map.height)) * 180) /
        Math.PI
      : 0;
    return { s, x, y, off, angle };
  });

  return (
    <div className={styles.mapDemo}>
      <div
        className={styles.mapFrame}
        style={{ ["--ar" as string]: `${map.width} / ${map.height}` }}
      >
        <WaterRipples layers={layers} className={styles.mapLayer} />
        <MapAscii layers={layers} cell={7} className={styles.mapLayer} />

        {pins.map(({ s, x, y, off, angle }, i) => (
          <button
            key={s.name}
            type="button"
            className={styles.mapPin}
            style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            data-on={picked === i ? "" : undefined}
            aria-label={`${s.name}, ${s.area}${off ? " (off the map)" : ""}`}
            aria-pressed={picked === i}
          >
            {off ? (
              <svg
                className={styles.mapArrow}
                viewBox="0 0 24 24"
                style={{ transform: `rotate(${angle}deg)` }}
                aria-hidden="true"
              >
                <path
                  d="M10 12h12M17 7l5 5-5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
            ) : null}
            <span className={styles.mapDot} aria-hidden="true" />
          </button>
        ))}
      </div>

    </div>
  );
}
