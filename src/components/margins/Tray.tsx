"use client";

import type { ReactNode } from "react";
import Pencil, { Rubber } from "./Pencil";
import type { Tool } from "./types";
import styles from "./margins.module.css";

const SIZES = [
  { by: 0.55, label: "Fine" },
  { by: 1, label: "Medium" },
  { by: 2, label: "Thick" },
];

const NAMES: Record<Tool, string> = {
  move: "Move",
  pencil: "Draw",
  type: "Type",
  eraser: "Eraser",
};

function Icon({ d }: { d: string }) {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/**
 * The pencil in the corner. Pressed, it grows upward into everything it
 * can do; pressed again, all of that goes back down into it.
 */
export default function Tray({
  label,
  tools,
  tool,
  onTool,
  colors,
  color,
  onColor,
  size,
  onSize,
  onUndo,
  onNotes,
  sendLabel,
  onSend,
  onToggle,
}: {
  label: string;
  tools: Tool[];
  /** Nothing while it is closed. */
  tool: Tool | null;
  onTool: (tool: Tool) => void;
  colors: { name: string; value: string }[];
  color: string;
  onColor: (value: string) => void;
  size: number;
  onSize: (size: number) => void;
  onUndo?: () => void;
  /** Goes through the notes one by one, where they are not all in view. */
  onNotes?: () => void;
  sendLabel: string;
  onSend?: () => void;
  onToggle: () => void;
}) {
  const open = tool !== null;
  const off = tool === "eraser";
  const faces: Record<Tool, ReactNode> = {
    move: <Icon d="M5 3.500l10.500 6.200-4.700 1.200-2.500 4.300Z" />,
    pencil: <Pencil color={color} />,
    type: (
      <span className={styles.letters} style={{ color }}>
        Aa
      </span>
    ),
    eraser: <Rubber />,
  };
  return (
    <div className={styles.pill} data-open={open || undefined} data-keep="">
      <div className={styles.fold} inert={!open}>
        <div className={styles.menu} role="toolbar" aria-label="Pencil" aria-orientation="vertical">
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
              {faces[t]}
            </button>
          ))}
          <hr />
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
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onColor(value)}
            >
              <span />
            </button>
          ))}
          <hr />
          {SIZES.map(({ by, label: name }) => (
            <button
              key={name}
              type="button"
              className={styles.size}
              aria-label={name}
              title={name}
              aria-pressed={by === size}
              disabled={off}
              onPointerDown={(e) => e.preventDefault()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onSize(by)}
            >
              <span style={{ width: 4 + by * 5, height: 4 + by * 5 }} />
            </button>
          ))}
          <hr />
          <button
            type="button"
            className={styles.act}
            aria-label="Undo"
            title="Undo"
            disabled={!onUndo}
            onClick={onUndo}
          >
            <Icon d="M7 4L3.500 7.500 7 11M4 7.500h8a4.500 4.500 0 0 1 0 9H8" />
          </button>
          {onNotes ? (
            <button
              type="button"
              className={styles.act}
              aria-label="Go through the notes"
              title="Go through the notes"
              onClick={onNotes}
            >
              <Icon d="M4 4h12v9l-3.500 3.500H4ZM16 13h-3.500v3.500M7 7.500h6M7 10.500h4" />
            </button>
          ) : null}
          <button
            type="button"
            className={styles.act}
            aria-label={sendLabel}
            title={sendLabel}
            disabled={!onSend}
            onClick={onSend}
          >
            <Icon d="M16.500 3.500L3 8.500l5.500 2.800L11.500 17ZM8.500 11.300l8-7.800" />
          </button>
        </div>
      </div>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-label={open ? "Put the pencil away" : label}
        title={open ? "Close" : label}
        onClick={onToggle}
      >
        <Pencil color={color} short />
        <Icon d="M5 8l5 5 5-5" />
      </button>
    </div>
  );
}
