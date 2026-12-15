import { wishes } from "@/data/wishlist";
import type { Collection } from "./GiftGuide";

/** Day 15: the wishlist, on day 14's page. */
export const wishlist: Collection = {
  id: "wishlist",
  items: wishes,
  title: "the next things",
  subtitle: "wishlist for 2027",
  example: "candle",
  link: { href: "/objects", label: "Favorites 2026 →" },
  /* opens as a list with a running total; the grid is a tap away */
  view: "list",
};
