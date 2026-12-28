"use client";

import Pencil, { Rubber } from "./Pencil";
import type { Tool } from "./types";
import styles from "./margins.module.css";

const SIZES = [
  { by: 0.55, label: "Fine" },
  { by: 1, label: "Medium" },
  { by: 2, label: "Thick" },
];

const NAMES: Record<Tool, string> = { pencil: "Draw", type: "Type", eraser: "Eraser" };

/** The pencil, opened: what it does, what colour, how thick. */
export default function Tray({
  tools,
  tool,
  onTool,
  colors,
  color,
  onColor,
  size,
  onSize,
  onUndo,
  onDone,
}: {
  tools: Tool[];
  tool: Tool;
  onTool: (tool: Tool) => void;
  colors: { name: string; value: string }[];
  color: string;
  onColor: (value: string) => void;
  size: number;
  onSize: (size: number) => void;
  onUndo?: () => void;
  onDone: () => void;
}) {
  const off = tool === "eraser";
  return (
    <div className={styles.tray} role="toolbar" aria-label="Pencil">
      <div className={styles.stand}>
        {tools.map((t) => (
          <button
            key={t}
            type="button"
            className={styles.tool}
            aria-label={NAMES[t]}
            title={NAMES[t]}
            aria-pressed={t === tool}
            onClick={() => onTool(t)}
          >
            {t === "pencil" ? (
              <Pencil color={color} />
            ) : t === "eraser" ? (
              <Rubber />
            ) : (
              <span className={styles.letters} style={{ color }}>
                Aa
              </span>
            )}
          </button>
        ))}
      </div>
      <div className={styles.kit}>
        {colors.map(({ name, value }) => (
          <button
            key={name}
            type="button"
            className={styles.swatch}
            aria-label={name}
            title={name}
            aria-pressed={value === color}
            disabled={off}
            style={{ color: value }}
            /* A note being typed keeps the keyboard. */
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onColor(value)}
          >
            <span />
          </button>
        ))}
        <i />
        {SIZES.map(({ by, label }) => (
          <button
            key={label}
            type="button"
            className={styles.size}
            aria-label={label}
            title={label}
            aria-pressed={by === size}
            disabled={off}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onSize(by)}
          >
            <span style={{ width: 4 + by * 5, height: 4 + by * 5 }} />
          </button>
        ))}
      </div>
      <div className={styles.end}>
        <button
          type="button"
          className={styles.undo}
          aria-label="Undo"
          title="Undo"
          disabled={!onUndo}
          onClick={onUndo}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7 4L3.500 7.500 7 11M4 7.500h8a4.500 4.500 0 0 1 0 9H8" />
          </svg>
        </button>
        <button type="button" className={styles.put} onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
