"use client";

import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import CoffeeBoard from "./CoffeeBoard";
import styles from "./coffee.module.css";

/**
 * Coffee, by city.
 *
 * The site's shell around the board: the identity in the margin, the
 * sign-off under it, the bar at the foot. The board itself is its own
 * component, because day one of the calendar shows the same one.
 */
export default function CoffeeSurface() {
  return (
    <div className={styles.page}>
      <div className={styles.body}>
        <div className={styles.rail}>
          <Identity />
        </div>

        <main className={styles.main}>
          <CoffeeBoard />
        </main>
      </div>

      <SiteFooter />

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar />
        </div>
      </div>
    </div>
  );
}
