"use client";

import { useState } from "react";
import { MUSEUM_URL } from "@/lib/echoes";
import { AppDoor } from "./EchoesDoor";
import own from "./echoes-door.module.css";

const WAYS = [
  { id: "timeline", label: "Timeline", name: "the timeline" },
  { id: "colour", label: "Colour", name: "the spectrum" },
] as const;

/**
 * Day 27 — two ways to explore Art Corner, by year and by colour. The
 * live museum opened on either, with a switch between them.
 */
export default function MuseumWaysDoor() {
  const [way, setWay] = useState<(typeof WAYS)[number]>(WAYS[0]);
  return (
    <AppDoor
      src={`${MUSEUM_URL}/museum/${way.id}`}
      name={way.name}
      bar={
        <div className={own.bar}>
          <div className={own.switch} role="group" aria-label="Explore by">
            {WAYS.map((w) => (
              <button key={w.id} type="button" aria-pressed={w === way} onClick={() => setWay(w)}>
                {w.label}
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
