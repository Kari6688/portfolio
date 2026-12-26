"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { DialRoot } from "dialkit";
import "dialkit/styles.css";

/* Inlined by the bundler, so this is a constant in the client bundle. */
const isDev = process.env.NODE_ENV !== "production";

/**
 * The single DialKit root for the app. Every useDialKit() call anywhere in
 * the tree registers a panel with the shared store; this is the one thing
 * that draws them.
 *
 * It runs in development, and on a deployed build only when the URL asks
 * for it with ?dials — so the panel is reachable from a real deployment
 * without every visitor to the site meeting a controls panel.
 *
 * The mount is gated here rather than through DialRoot's own
 * productionEnabled prop, and that distinction matters: DialRoot does
 * `if (!productionEnabled) return null` BEFORE calling its hooks, so
 * flipping that prop from false to true after the query string is read
 * would change its hook count between renders and throw. Controlling
 * whether it mounts at all means it only ever sees the prop as true, and
 * a flag arriving late mounts a fresh component instead of reshaping a
 * live one.
 */
export default function DialKitRoot() {
  /* Read after mount: the server has no query string, and branching on one
     during render would disagree with the prerendered HTML. */
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    setAsked(new URLSearchParams(window.location.search).has("dials"));
  }, []);

  /* The footer study keeps its dials open beside it, for everyone. */
  const pathname = usePathname();
  if (pathname === "/footer") return null;

  if (!isDev && !asked) return null;

  /*
    Bottom-LEFT, deliberately. The panel is position:fixed at z-index 9999
    and grows to ~280x900 once its folders are open, so anchored on the
    right it covered x 1216-1496 / y 30-934 — straight over the page-turn
    corner at 1192-1512 / 0-96. The one interaction these controls exist to
    tune was the one thing you could no longer reach. The left edge only
    holds the nav, which closing the panel gets you back.
  */
  return <DialRoot position="bottom-left" theme="light" productionEnabled />;
}
