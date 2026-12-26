"use client";

import { DialRoot } from "dialkit";
import "dialkit/styles.css";

/** The dials, laid out on the page beside the footer rather than over it. */
export default function FooterDials() {
  return <DialRoot mode="inline" theme="light" defaultOpen productionEnabled />;
}
