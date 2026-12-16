"use client";

import ConnectBoard from "@/components/connect/ConnectBoard";

/**
 * Day 24 on the wall: the four cards and their lines, firing on their
 * own every few seconds. Nothing to hold.
 *
 * Drawn at 1.7 times the tile and shrunk to fit, so the
 * cards keep their desktop proportions instead of crowding a 300px box.
 */
export default function ConnectTile() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "var(--paper)" }}>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "170%",
          height: "170%",
          transform: "scale(0.5882)",
          transformOrigin: "0 0",
        }}
      >
        <ConnectBoard still />
      </div>
    </div>
  );
}
