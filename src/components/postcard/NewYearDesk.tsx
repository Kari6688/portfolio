"use client";

import { NEW_YEAR } from "./edition";
import PostcardDesk from "./PostcardDesk";
import PostcardOpen from "./PostcardOpen";

/**
 * A bonus after the thirty-one: day 19's postcard, set out for the New
 * Year. Fireworks over the same pictures, stamps and charts of its own,
 * and a midnight desk.
 */
export default function NewYearDesk() {
  return <PostcardDesk edition={NEW_YEAR} />;
}

/** One that was sent, on the page its link goes to. */
export function NewYearOpen() {
  return <PostcardOpen edition={NEW_YEAR} />;
}
