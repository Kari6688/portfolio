"use client";

import { FoldingBill } from "@/components/bill/FoldingBill";
import { BILL_DEFAULTS as B } from "@/components/bill/defaults";
import styles from "../advent.module.css";

/**
 * Day 5 — the folding bill.
 *
 * The glass bill itself, live in the panel, at Karima's settings and
 * fitted to the panel (the door is a size container, which the bill
 * reads). /bill still has it full-window, with its dials.
 */
export default function BillDoor() {
  return (
    <div className={styles.billDoor}>
      <FoldingBill
        width={B.width}
        height={B.height}
        color={B.colour}
        lines={B.lines}
        stiffness={B.stiffness}
        settle={B.settle}
        print={B.printed ? "Print" : "Plain"}
      />
    </div>
  );
}
