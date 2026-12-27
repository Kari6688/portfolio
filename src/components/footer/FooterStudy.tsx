"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useDialKitController, type DialConfig } from "dialkit";
import { DraftingCompass, Moon, Sun } from "lucide-react";
import AsciiFooter from "./AsciiFooter";
import { mix } from "./colour";
import { SCENES, type SceneId } from "./scenes";
import { COLOURING, EFFECTS, FOOTER_DEFAULTS as D, SETS } from "./stage";
import styles from "./footer.module.css";

/** Three sets of colours, each an icon beside the pictures. */
const LOOKS = [
  { id: "day", label: "Day", Icon: Sun, ink: "#000000", accent: "#2600ff", paper: "#fcfcfc" },
  { id: "night", label: "Night", Icon: Moon, ink: "#f3efe4", accent: "#ffb84d", paper: "#0b1026" },
  /* The one it opens on. */
  { id: "blueprint", label: "Blueprint", Icon: DraftingCompass, ink: D.ink, accent: D.accent, paper: D.paper },
];

const DIALS = {
  design: {
    characters: { type: "select", options: SETS, default: D.chars },
    /* Anything typed here is used instead, lightest to darkest. */
    yourOwn: { type: "text", default: D.custom, placeholder: ".:+x#" },
    /* Not "size": that one is remembered in browsers from when it was
       bigger, and would hold the picture back. */
    textSize: [D.size, 4, 24, 0.5],
    contrast: [D.contrast, 0.3, 2.5, 0.05],
    weight: [D.weight, -0.5, 0.5, 0.01],
  },
  colours: {
    colouring: { type: "select", options: COLOURING, default: D.colouring },
    ink: { type: "color", default: D.ink },
    accent: { type: "color", default: D.accent },
    paper: { type: "color", default: D.paper },
    vivid: [D.vivid, 0, 2, 0.05],
  },
  cursor: {
    effect: { type: "select", options: EFFECTS, default: D.effect },
    strength: [D.strength, 0, 100, 1],
    field: [D.field, 0, 100, 1],
    scatter: [D.scatter, 0, 100, 1],
    lag: [D.lag, 0, 100, 1],
    /* The patch of colour it leaves. */
    reach: [D.reach, 0, 100, 1],
    trail: [D.trail, 0.2, 6, 0.05],
    softness: [D.softness, 0, 100, 1],
    opacity: [D.opacity, 0, 1, 0.05],
    thicken: [D.thicken, -2, 2, 0.05],
    rush: [D.rush, 0, 100, 1],
    hold: D.hold,
  },
  click: {
    ringSize: [D.ringSize, 0, 2, 0.05],
    ringSpeed: [D.ringSpeed, 0.3, 3, 0.05],
  },
  stars: {
    amount: [D.stars, 0, 100, 1],
    twinkle: [D.twinkle, 0, 2, 0.05],
    shooting: D.shooting,
  },
  movement: {
    sun: D.sun,
    speed: [D.speed, 0.2, 3, 0.05],
  },
} satisfies DialConfig;

/**
 * The foot of a page, with the pictures it could end on to choose
 * between, and the colours. Given `dials`, it lays them out beside the picture.
 */
export default function FooterStudy({
  embedded = false,
  dials,
}: {
  embedded?: boolean;
  dials?: ReactNode;
}) {
  const [scene, setScene] = useState<SceneId>("papago");

  const panel = useDialKitController("Footer", DIALS, { id: "footer-2", persist: true });
  const { design, colours, cursor, click, stars, movement } = panel.values;

  const settings = useMemo(
    () => ({
      chars: design.characters,
      custom: design.yourOwn,
      size: design.textSize,
      contrast: design.contrast,
      weight: design.weight,
      colouring: colours.colouring,
      ink: colours.ink,
      accent: colours.accent,
      paper: colours.paper,
      vivid: colours.vivid,
      stars: stars.amount,
      twinkle: stars.twinkle,
      shooting: stars.shooting,
      ...cursor,
      ...click,
      ...movement,
    }),
    [design, colours, cursor, click, stars, movement],
  );

  /* The switch is set in the same colours, so it can still be read when
     the paper goes dark. */
  const { ink, accent, paper } = colours;
  const vars = {
    "--foot-paper": paper,
    "--foot-ink": ink,
    "--foot-quiet": mix(paper, ink, 0.55),
  } as CSSProperties;

  return (
    <div
      className={styles.page}
      data-embedded={embedded || undefined}
      data-dials={dials ? "" : undefined}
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
            {LOOKS.map(({ id, label, Icon, ...look }) => (
              <button
                key={id}
                type="button"
                className={styles.option}
                aria-label={label}
                title={label}
                aria-pressed={look.ink === ink && look.accent === accent && look.paper === paper}
                onClick={() => panel.setValues({ colours: look })}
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

      {dials ? <aside className={styles.dials}>{dials}</aside> : null}
    </div>
  );
}
