"use client";

import { useDialKit } from "dialkit";
import BackLink from "@/components/shell/BackLink";
import { PRESS as P } from "./defaults";
import StampMaker from "./StampMaker";
import styles from "./postage.module.css";

/* The stamp maker on a page of its own, with how a print comes out on
   the dials panel (?dials on a deployed build). */
export default function PostageStage() {
  const d = useDialKit("Stamp press", {
    /* the ink's edge wandering off the line */
    rough: [P.rough, 0, 5, 0.1],
    /* pinholes where the paper refused the ink */
    speckle: [P.speckle, 0, 1, 0.01],
    /* uneven inking across the plate */
    blot: [P.blot, 0, 1, 0.01],
    /* the paper's grain over everything */
    grain: [P.grain, 0, 1, 0.01],
    /* how far off square each press lands */
    slip: [P.slip, 0, 2, 0.01],
    /* how deep a blind press goes */
    depth: [P.depth, 0.5, 8, 0.1],
    /* perforation hole and pitch */
    hole: [P.hole, 3, 12, 0.5],
    pitch: [P.pitch, 12, 36, 1],
    /* browning at the edges */
    age: [P.age, 0, 1, 0.01],
    /* the fine dot screen over the ink */
    halftone: [P.halftone, 0, 1, 0.01],
    /* how much the paper's tooth catches the light */
    tooth: [P.tooth, 0, 1, 0.01],
  });
  return (
    <>
      <BackLink className={styles.back} />
      <StampMaker press={d} />
    </>
  );
}
