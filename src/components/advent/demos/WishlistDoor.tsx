"use client";

import Wishlist from "@/components/wishlist/Wishlist";
import styles from "../advent.module.css";

/**
 * Day 15 — a wishlist for 2027 you mark up by hand.
 *
 * The pad live in the panel, in the tiles' 4:5 shape. /wishlist has it
 * full-window; both keep their marks in the one place in this browser.
 */
export default function WishlistDoor() {
  return (
    <div className={styles.wishlistDoor}>
      <Wishlist embedded />
    </div>
  );
}
