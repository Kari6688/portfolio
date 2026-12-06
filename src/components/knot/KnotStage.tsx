"use client";

import { useDialKit } from "dialkit";
import BackLink from "@/components/shell/BackLink";
import { GlassKnot } from "./GlassKnot";

/* The glass knot on a page of its own, sat on the linocut.
   Its knobs are on the dials panel (?dials on a deployed build). */
export default function KnotStage() {
  const d = useDialKit("Glass knot", {
    /* the glass's smoke */
    colour: { type: "color", default: "#24407a" },
    /* 0 is polished, 100 sandblasted */
    frost: [30, 0, 100, 1],
    /* how much of the print shows through */
    clarity: [90, 0, 100, 1],
    /* the band, across and through, in scene units */
    width: [0.6, 0.2, 1, 0.01],
    thickness: [0.2, 0.08, 0.4, 0.01],
    /* the knot's shape: how far its loops stand up out of one
       plane, and how far they reach out past the middle */
    lift: [1.6, 0.5, 2.5, 0.05],
    reach: [1.8, 1, 2.5, 0.05],
    /* which way round it sits on the print */
    turn: [0, -3.14, 3.14, 0.01],
    spin: true,
  });
  return (
    <main className="gknot-stage">
      <BackLink className="gknot-back" />
      <GlassKnot look={{ color: d.colour, frost: d.frost, clarity: d.clarity, width: d.width, thickness: d.thickness, lift: d.lift, reach: d.reach, turn: d.turn, spin: d.spin }} />
      <p className="gknot-hint bit">Drag to walk round it</p>
    </main>
  );
}
