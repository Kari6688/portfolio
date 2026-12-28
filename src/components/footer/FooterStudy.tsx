"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { DraftingCompass, Moon, Sun } from "lucide-react";
import AsciiFooter from "./AsciiFooter";
import { mix } from "./colour";
import { SCENES, type SceneId } from "./scenes";
import { FOOTER_DEFAULTS as D } from "./stage";
import styles from "./footer.module.css";

/** Three sets of colours, each an icon beside the pictures. */
const LOOKS = [
  { id: "day", label: "Day", Icon: Sun, ink: "#000000", accent: "#2600ff", paper: "#fcfcfc" },
  { id: "night", label: "Night", Icon: Moon, ink: D.ink, accent: D.accent, paper: D.paper },
  { id: "blueprint", label: "Blueprint", Icon: DraftingCompass, ink: "#2600ff", accent: "#ff5a36", paper: "#eef0ff" },
] as const;

/**
 * The foot of a page, with the pictures it could end on to choose
 * between, and the colours.
 */
export default function FooterStudy({ embedded = false }: { embedded?: boolean }) {
  const [scene, setScene] = useState<SceneId>("papago");
  const [look, setLook] = useState<(typeof LOOKS)[number]["id"]>("night");

  const { ink, accent, paper } = LOOKS.find((l) => l.id === look)!;
  const settings = useMemo(() => ({ ...D, ink, accent, paper }), [ink, accent, paper]);

  /* The switch is set in the same colours, so it can still be read when
     the paper goes dark. */
  const vars = {
    "--foot-paper": paper,
    "--foot-ink": ink,
    "--foot-quiet": mix(paper, ink, 0.55),
  } as CSSProperties;

  return (
    <div
      className={styles.page}
      data-embedded={embedded || undefined}
      style={vars}
    >
      <div className={styles.main}>
        <div className={styles.switch}>
          <div className={styles.group} role="group" aria-label="Picture">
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

          <div className={styles.group} role="group" aria-label="Colours">
            {LOOKS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={styles.option}
                aria-label={label}
                title={label}
                aria-pressed={id === look}
                onClick={() => setLook(id)}
              >
                <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <div
          className={styles.art}
          data-tall={SCENES.find((s) => s.id === scene)?.tall || undefined}
        >
          <AsciiFooter scene={scene} settings={settings} />
        </div>
      </div>
    </div>
  );
}
