"use client";

import { useDialKit } from "dialkit";
import BackLink from "@/components/shell/BackLink";
import { FoldingBill } from "./FoldingBill";
import { BILL_DEFAULTS as B } from "./defaults";

/* The folding bill on a page of its own, printed with the linocut.
   Its two knobs are on the dials panel (?dials on a deployed build). */
export default function BillStage() {
  const d = useDialKit("Folding bill", {
    /* the bill's box in px; a phone caps the width at the screen and
       keeps the proportion. Off the note's 560:395 the sheet stretches */
    width: [B.width, 300, 1600, 1],
    height: [B.height, 200, 1100, 1],
    /* the glass's tint */
    colour: { type: "color", default: B.colour },
    /* the cut lines, when printed */
    lines: { type: "color", default: B.lines },
    /* bend springs: paper at 100, silk at 0 */
    stiffness: [B.stiffness, 0, 100, 1],
    /* how hard the sheet is pulled back flat once let go */
    settle: [B.settle, 0, 100, 1],
    printed: B.printed,
  });
  return (
    <main className="fbill-stage">
      <BackLink className="fbill-back" />
      <FoldingBill width={d.width} height={d.height} color={d.colour} lines={d.lines} stiffness={d.stiffness} settle={d.settle} print={d.printed ? "Print" : "Plain"} />
    </main>
  );
}
