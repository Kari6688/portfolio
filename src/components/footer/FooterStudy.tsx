"use client";

import { useState } from "react";
import { useDialKit } from "dialkit";
import SiteFooter from "@/components/shell/SiteFooter";
import { CHARSET_NAMES } from "@/components/hero/charsets";
import AsciiFooter from "./AsciiFooter";
import { SCENES, type SceneId } from "./scenes";
import { FOOTER_DEFAULTS as D } from "./stage";
import styles from "./footer.module.css";

/**
 * The foot of a page, with the drawings it could end on to choose
 * between. Open with ?dials to tune the wake and the type.
 */
export default function FooterStudy({ embedded = false }: { embedded?: boolean }) {
  const [scene, setScene] = useState<SceneId>("papago");

  const d = useDialKit(
    "Footer",
    {
      chars: { type: "select", options: CHARSET_NAMES, default: D.chars },
      size: [D.size, 8, 20, 0.5],
      reach: [D.reach, 0, 100, 1],
      trail: [D.trail, 0.2, 4, 0.05],
      pull: [D.pull, 0, 100, 1],
      koi: [D.koi, 1, 12, 1],
      speed: [D.speed, 0.2, 3, 0.05],
    },
    { id: "footer", persist: true },
  );

  return (
    <div className={styles.page} data-embedded={embedded || undefined}>
      <div className={styles.switch} role="group" aria-label="Footer">
        {SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={styles.option}
            aria-pressed={s.id === scene}
            onClick={() => setScene(s.id as SceneId)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className={styles.foot}>
        <div className={styles.art}>
          <AsciiFooter scene={scene} settings={d} />
        </div>
        <div className={styles.line}>
          <SiteFooter />
        </div>
      </div>
    </div>
  );
}
