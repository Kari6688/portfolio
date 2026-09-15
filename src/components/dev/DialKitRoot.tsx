"use client";

import { DialRoot } from "dialkit";
import "dialkit/styles.css";

/**
 * The single DialKit root for the app. Every useDialKit() call anywhere in
 * the tree registers a panel with the shared store; this is the one thing
 * that draws them.
 *
 * No environment guard here on purpose — DialRoot's own productionEnabled
 * prop defaults from NODE_ENV and the component returns null in a
 * production build, so the panel is a development affordance without
 * needing the layout to know that. Pass productionEnabled to override.
 */
export default function DialKitRoot() {
  /*
    Bottom-LEFT, deliberately. The panel is position:fixed at z-index 9999
    and grows to ~280x900 once its folders are open, so anchored on the
    right it covered x 1216-1496 / y 30-934 — straight over the page-turn
    corner at 1192-1512 / 0-96. The one interaction these controls exist to
    tune was the one thing you could no longer reach. The left edge only
    holds the nav, which closing the panel gets you back.
  */
  return <DialRoot position="bottom-left" theme="light" />;
}
