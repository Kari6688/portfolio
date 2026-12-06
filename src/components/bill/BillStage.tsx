"use client";

import { useDialKit } from "dialkit";
import BackLink from "@/components/shell/BackLink";
import { FoldingBill } from "./FoldingBill";

/* The folding bill on a page of its own, printed with the linocut.
   Its two knobs are on the dials panel (?dials on a deployed build). */
export default function BillStage() {
  const d = useDialKit("Folding bill", {
    /* the bill's box in px; a phone caps the width at the screen and
       keeps the proportion. Off the note's 560:395 the sheet stretches */
    width: [944, 300, 1600, 1],
    height: [915, 200, 1100, 1],
    /* the glass's tint */
    colour: { type: "color", default: "oklch(0.9566 0.0109 239.12)" },
    /* bend springs: paper at 100, silk at 0 */
    stiffness: [40, 0, 100, 1],
    /* how hard the sheet is pulled back flat once let go */
    settle: [0, 0, 100, 1],
    printed: true,
  });
  return (
    <main className="fbill-stage">
      <BackLink className="fbill-back" />
      <FoldingBill width={d.width} height={d.height} color={d.colour} stiffness={d.stiffness} settle={d.settle} print={d.printed ? "Print" : "Plain"} />
    </main>
  );
}
