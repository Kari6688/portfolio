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
  return <DialRoot position="bottom-right" theme="light" />;
}
