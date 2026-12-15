"use client";

import GiftGuide from "@/components/gifts/GiftGuide";
import { wishlist } from "@/components/gifts/wishlist";
import styles from "../advent.module.css";

/**
 * Day 15: wishlist for 2027, set on day 14's page.
 *
 * The same page as /wishlist, live in the panel.
 */
export default function WishlistDoor() {
  return (
    <div className={styles.giftDoor}>
      <GiftGuide embedded collection={wishlist} />
    </div>
  );
}
