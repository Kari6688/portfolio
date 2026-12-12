import Image from "next/image";
import { site } from "@/data/site";
import styles from "./hero.module.css";

/*
  The picture across the top. None came with the design, so until one is
  set here the slot holds its shape in the ground colour — the page
  lays out exactly as it will, and nothing jumps when the image lands.
  Drop the file in /public/img/hero/ and fill this in.
*/
const HERO_IMAGE: { src: string; width: number; height: number } | null = null;

/**
 * A wide image, then one sentence of who she is under it.
 */
export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.imageWrap}>
        {HERO_IMAGE ? (
          <Image
            src={HERO_IMAGE.src}
            alt=""
            width={HERO_IMAGE.width}
            height={HERO_IMAGE.height}
            priority
            sizes="100vw"
            className={styles.image}
          />
        ) : (
          <div className={styles.placeholder} aria-hidden="true" />
        )}
      </div>

      <div className={styles.text}>
        <h1 className={styles.headline}>
          {site.name} is a product &amp; interaction designer building products from 0 to 1.
        </h1>
        <p className={styles.sub}>
          With care for how they work and how they make people feel. {site.now}.
        </p>
      </div>
    </section>
  );
}
