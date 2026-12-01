"use client";

import Link from "next/link";
import { useState } from "react";
import MapAscii from "@/components/coffee/MapAscii";
import WaterRipples from "@/components/coffee/WaterRipples";
import { useMapLayers } from "@/components/coffee/mapLayers";
import { cities, mapFor, project } from "@/data/coffee";
import styles from "../advent.module.css";

/* How far in from the edge a shop past the border sits, as a fraction. */
const INSET = 0.045;

/**
 * Day one — the coffee map, at the size of whatever box it stands in.
 *
 * Drawn in glyphs rather than printed: the water moving underneath, the
 * streets and the shore over it, both only drawing where they belong so
 * neither hides the other. It stands on the page's own paper, because
 * the ink it is drawn in is the page's ink.
 *
 * One city of the three, because a tile has no room for a row of them
 * and the argument does not need three to make it: a pin names itself
 * where it is, and the reading happens under the map rather than over
 * it. A shop past the edge is not dropped — it sits on the nearest
 * border with an arrow pointing the way, the way a paper map says the
 * good place is further up the road.
 */
export default function CoffeeMap() {
  const city = cities[0];
  const map = mapFor(city.key);
  const layers = useMapLayers(city.key);
  const [picked, setPicked] = useState(0);
  const shop = city.shops[picked];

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
            onPointerEnter={() => setPicked(i)}
            onFocus={() => setPicked(i)}
            onClick={() => setPicked(i)}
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

      {/* Keyed, so each shop's line arrives on its own rather than the
          text changing under the eye. */}
      <p className={styles.mapSay} key={shop.name} aria-live="polite">
        <span className={styles.mapName}>{shop.name}</span>
        <span className={`${styles.mapArea} bit`}>{shop.area}</span>
      </p>

      <p className={`${styles.demoNote} bit`}>
        Point at a pin ·{" "}
        <Link href="/coffee" className={styles.demoLink}>
          all three cities
        </Link>
      </p>
    </div>
  );
}
