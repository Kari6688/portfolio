"use client";

import { useDialKit } from "dialkit";
import BackLink from "@/components/shell/BackLink";
import { FoldingBill } from "./FoldingBill";

/* The folding bill on a page of its own, printed with the linocut.
   Its two knobs are on the dials panel (?dials on a deployed build). */
export default function BillStage() {
  const d = useDialKit("Folding bill", {
    /* bend springs: paper at 100, silk at 0 */
    stiffness: [40, 0, 100, 1],
    /* how hard the sheet is pulled back flat once let go */
    settle: [0, 0, 100, 1],
    printed: true,
  });
  return (
    <main className="fbill-stage">
      <BackLink className="fbill-back" />
      <FoldingBill stiffness={d.stiffness} settle={d.settle} print={d.printed ? "Print" : "Plain"} />
    </main>
  );
}
