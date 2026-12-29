"use client";

import type { CSSProperties, PointerEvent } from "react";
import styles from "./margins.module.css";

export type Corner = "nw" | "ne" | "sw" | "se";
const CORNERS: Corner[] = ["nw", "ne", "sw", "se"];

/**
 * The box round something picked up: drag it by the box, size it by a
 * corner. Hollow, only its edges take hold, so what is inside can still
 * be typed in.
 */
export default function Frame({
  style,
  hollow,
  corners = true,
  onPress,
  onRemove,
}: {
  style?: CSSProperties;
  hollow?: boolean;
  corners?: boolean;
  onPress: (e: PointerEvent<HTMLElement>, corner: Corner | null) => void;
  onRemove?: () => void;
}) {
  return (
    <div
      className={styles.frame}
      style={style}
      data-hollow={hollow || undefined}
      data-keep=""
      /* Moving a note being typed does not take the keyboard off it. */
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => onPress(e, null)}
    >
      {hollow ? ["top", "right", "bottom", "left"].map((s) => <i key={s} data-side={s} />) : null}
      {corners
        ? CORNERS.map((c) => (
            <b
              key={c}
              data-corner={c}
              onPointerDown={(e) => {
                e.stopPropagation();
                onPress(e, c);
              }}
            />
          ))
        : null}
      {onRemove ? (
        <button
          type="button"
          aria-label="Delete"
          title="Delete"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onRemove}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 6h12M8 6V4h4v2M5.500 6l.7 10h7.600l.7-10M8.500 9v4.500M11.500 9v4.500" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
