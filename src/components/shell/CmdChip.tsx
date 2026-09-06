"use client";

import { useCommandMenu } from "@/components/cmdk/CommandMenu";
import styles from "./shell.module.css";

export default function CmdChip({ className = "" }: { className?: string }) {
  const menu = useCommandMenu();
  return (
    <button
      type="button"
      className={`${styles.cmdChip} bit bit-16 ${className}`}
      onClick={menu.open}
      aria-haspopup="dialog"
    >
      [CMD + K]
    </button>
  );
}
