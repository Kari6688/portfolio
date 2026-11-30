"use client";

import { useEffect, useState } from "react";
import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import { cities, mapFor, project, type City } from "@/data/coffee";
import styles from "./coffee.module.css";

/**
 * Coffee, by city.
 *
 * One section per city, each a map with the shops pinned on it and the
 * same shops listed underneath. The list is the map's other half rather
 * than a fallback: pointing at a name lights its pin, and pointing at a
 * pin lights its name, so the eye can go from "where" to "what" in
 * either direction without hunting.
 *
 * The index on the right follows the reading, the way a contents page
 * keeps its finger on the chapter you are in.
 */
export default function CoffeeSurface() {
  const [current, setCurrent] = useState<string>(cities[0].key);

  useEffect(() => {
    const els = cities
      .map((c) => document.getElementById(c.key))
      .filter((el): el is HTMLElement => !!el);
    /* A section counts as being read once its top has passed the upper
       third of the window, which is where a reader's eye sits. */
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting);
        if (seen.length) setCurrent(seen[0].target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.body}>
        <div className={styles.rail}>
          <Identity />
        </div>

        <main className={styles.main}>
          <header className={styles.head}>
            <h1 className={`${styles.title} display`}>Coffee.</h1>
            <p className={styles.intro}>
              Three cities, a few years in each, and a short list from every
              one of them that I would send a friend to without a second
              thought.
            </p>
          </header>

          {cities.map((city) => (
            <CitySection key={city.key} city={city} />
          ))}
        </main>

        <nav className={styles.index} aria-label="Cities">
          <p className={styles.indexLabel}>collections of favorites</p>
          <ul className={styles.indexList}>
            {cities.map((c) => (
              <li key={c.key}>
                <a
                  href={`#${c.key}`}
                  className={styles.indexLink}
                  aria-current={current === c.key ? "true" : undefined}
                >
                  around {c.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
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

function CitySection({ city }: { city: City }) {
  const map = mapFor(city.key);
  /* The one shop being pointed at, from the map or from the list. */
  const [hot, setHot] = useState<number | null>(null);
  /* The one tapped open, which stays until something else is. */
  const [open, setOpen] = useState<number | null>(null);
  const lit = hot ?? open;

  const pins = city.shops.map((shop) => {
    const p = project(city.key, shop.lat, shop.lng);
    const off = p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1;
    const x = Math.min(1 - INSET, Math.max(INSET, p.x));
    const y = Math.min(1 - INSET, Math.max(INSET, p.y));
    /* Points from where the pin is drawn toward where the shop is. */
    const angle = off ? (Math.atan2(p.y - y, (p.x - x) * (map.width / map.height)) * 180) / Math.PI : 0;
    return { shop, x, y, off, angle };
  });

  return (
    <section id={city.key} className={styles.city} aria-labelledby={`${city.key}-h`}>
      <h2 id={`${city.key}-h`} className={styles.cityName}>
        around {city.name}
      </h2>
      <p className={styles.cityBlurb}>{city.blurb}</p>

      <figure className={styles.figure}>
        <div
          className={styles.map}
          style={{
            aspectRatio: `${map.width} / ${map.height}`,
            /* Never taller than most of the window, so the whole city
               is on screen at once. */
            width: `min(100%, calc(80svh * ${(map.width / map.height).toFixed(3)}))`,
          }}
          onPointerLeave={() => setHot(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a
              pre-sized, pre-compressed map; the optimiser would only
              re-encode it. */}
          <img
            src={`/maps/${city.key}.webp`}
            alt=""
            width={map.width}
            height={map.height}
            className={styles.mapImg}
            loading="lazy"
            decoding="async"
            draggable={false}
          />

          <span className={styles.north} aria-hidden="true">
            <span className="bit">N</span>
            <svg viewBox="0 0 10 24" width="10" height="24">
              <path d="M5 23V2M1 6l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
          </span>

          {pins.map(({ shop, x, y, off, angle }, i) => (
            <button
              key={shop.name}
              type="button"
              className={styles.pin}
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
              data-lit={lit === i ? "" : undefined}
              data-flip={x > 0.62 ? "" : undefined}
              aria-label={`${shop.name}, ${shop.area}${off ? " (off the map)" : ""}`}
              aria-expanded={open === i}
              onPointerEnter={() => setHot(i)}
              onFocus={() => setHot(i)}
              onBlur={() => setHot(null)}
              onClick={() => setOpen(open === i ? null : i)}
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
              <span className={styles.pinCard} aria-hidden="true">
                <span className={styles.pinName}>{shop.name}</span>
                <span className={`${styles.pinArea} bit`}>{shop.area}</span>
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

      <ol className={styles.list}>
        {city.shops.map((shop, i) => (
          <li
            key={shop.name}
            className={styles.item}
            data-lit={lit === i ? "" : undefined}
            onPointerEnter={() => setHot(i)}
            onPointerLeave={() => setHot(null)}
          >
            <span className={`${styles.itemNum} bit`}>{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.itemName}>{shop.name}</span>
            <span className={`${styles.itemArea} bit`}>{shop.area}</span>
            {shop.note ? <span className={styles.itemNote}>{shop.note}</span> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
