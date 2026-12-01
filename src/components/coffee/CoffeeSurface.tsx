"use client";

import { useState } from "react";
import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import { cities, mapFor, project, type City, type CityKey } from "@/data/coffee";
import WaterRipples from "./WaterRipples";
import styles from "./coffee.module.css";

/**
 * Coffee, by city.
 *
 * One city at a time: pick it at the top, and its map comes up with the
 * shops pinned on it. Pointing at a pin names it; clicking one opens it
 * on the right — a photo, the name, and a line on why — so the map stays
 * a map and the reading happens beside it, not on top of it.
 */
export default function CoffeeSurface() {
  const [cityKey, setCityKey] = useState<CityKey>(cities[0].key);
  const city = cities.find((c) => c.key === cityKey) ?? cities[0];

  return (
    <div className={styles.page}>
      <div className={styles.body}>
        <div className={styles.rail}>
          <Identity />
        </div>

        <main className={styles.main}>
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
        </main>
      </div>

      <SiteFooter />

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar />
        </div>
      </div>
    </div>
  );
}

/* How far in from the edge an off-map pin sits, as a fraction. */
const INSET = 0.035;

function CityView({ city }: { city: City }) {
  const map = mapFor(city.key);
  /* The shop open on the right. One is always open, so the space beside
     the map is never an empty box waiting to be explained. */
  const [picked, setPicked] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const shop = city.shops[picked];

  const pins = city.shops.map((s) => {
    const p = project(city.key, s.lat, s.lng);
    const off = p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1;
    const x = Math.min(1 - INSET, Math.max(INSET, p.x));
    const y = Math.min(1 - INSET, Math.max(INSET, p.y));
    /* Points from where the pin is drawn toward where the shop is. */
    const angle = off
      ? (Math.atan2(p.y - y, (p.x - x) * (map.width / map.height)) * 180) / Math.PI
      : 0;
    return { s, x, y, off, angle };
  });

  return (
    <section className={styles.view} aria-label={`Coffee around ${city.name}`}>
      <figure className={styles.figure}>
        <div
          className={styles.map}
          style={{
            aspectRatio: `${map.width} / ${map.height}`,
            /* Never taller than most of the window. */
            width: `min(100%, calc(72svh * ${(map.width / map.height).toFixed(3)}))`,
          }}
        >
          {/* The water, moving, under the map: the image is opaque over
              land, so only the river, lake or harbour shows it. */}
          <WaterRipples
            city={city.key}
            mapWidth={map.width}
            mapHeight={map.height}
            className={styles.water}
          />

          {/* eslint-disable-next-line @next/next/no-img-element -- a
              pre-sized, pre-compressed map; the optimiser would only
              re-encode it. */}
          <img
            src={`/maps/${city.key}.webp`}
            alt=""
            width={map.width}
            height={map.height}
            className={styles.mapImg}
            decoding="async"
            draggable={false}
          />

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
