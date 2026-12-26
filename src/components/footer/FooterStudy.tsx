"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useDialKitController, type DialConfig } from "dialkit";
import SiteFooter from "@/components/shell/SiteFooter";
import AsciiFooter from "./AsciiFooter";
import { mix } from "./colour";
import { SCENES, type SceneId } from "./scenes";
import { COLOURING, FOOTER_DEFAULTS as D, SETS } from "./stage";
import styles from "./footer.module.css";

/** Three sets of colours to start from, each a button in the panel. */
const LOOKS: Record<string, { ink: string; accent: string; paper: string }> = {
  day: { ink: D.ink, accent: D.accent, paper: D.paper },
  night: { ink: "#f3efe4", accent: "#ffb84d", paper: "#0b1026" },
  blueprint: { ink: "#2600ff", accent: "#ff5a36", paper: "#eef0ff" },
};

const DIALS = {
  design: {
    characters: { type: "select", options: SETS, default: D.chars },
    /* Anything typed here is used instead, lightest to darkest. */
    yourOwn: { type: "text", default: D.custom, placeholder: ".:koi#" },
    size: [D.size, 7, 24, 0.5],
    contrast: [D.contrast, 0.3, 2.5, 0.05],
    weight: [D.weight, -0.5, 0.5, 0.01],
  },
  colours: {
    colouring: { type: "select", options: COLOURING, default: D.colouring },
    ink: { type: "color", default: D.ink },
    accent: { type: "color", default: D.accent },
    paper: { type: "color", default: D.paper },
    vivid: [D.vivid, 0, 2, 0.05],
    day: { type: "action", label: "Day" },
    night: { type: "action", label: "Night" },
    blueprint: { type: "action", label: "Blueprint" },
  },
  stars: {
    amount: [D.stars, 0, 100, 1],
    twinkle: [D.twinkle, 0, 2, 0.05],
    shooting: D.shooting,
  },
  movement: {
    sun: D.sun,
    reach: [D.reach, 0, 100, 1],
    trail: [D.trail, 0.2, 4, 0.05],
    pull: [D.pull, 0, 100, 1],
    speed: [D.speed, 0.2, 3, 0.05],
    koi: [D.koi, 1, 12, 1],
  },
} satisfies DialConfig;

/**
 * The foot of a page, with the pictures it could end on to choose
 * between. Given `dials`, it lays them out beside the picture.
 */
export default function FooterStudy({
  embedded = false,
  dials,
}: {
  embedded?: boolean;
  dials?: ReactNode;
}) {
  const [scene, setScene] = useState<SceneId>("papago");

  const panel = useDialKitController("Footer", DIALS, {
    id: "footer-2",
    persist: true,
    onAction: (path: string) => {
      const look = LOOKS[path.split(".").pop() ?? ""];
      if (look) panel.setValues({ colours: look });
    },
  });
  const { design, colours, stars, movement } = panel.values;

  const settings = useMemo(
    () => ({
      chars: design.characters,
      custom: design.yourOwn,
      size: design.size,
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
      ...movement,
    }),
    [design, colours, stars, movement],
  );

  /* The line under the picture is set in the same colours, so it can
     still be read when the paper goes dark. */
  const { ink, accent, paper } = colours;
  const vars = {
    "--foot-paper": paper,
    "--ink": ink,
    "--muted": mix(paper, ink, 0.55),
    "--muted-3": mix(paper, ink, 0.4),
    "--blue": accent,
  } as CSSProperties;
  const own = ink !== D.ink || accent !== D.accent || paper !== D.paper;

  return (
    <div
      className={styles.page}
      data-embedded={embedded || undefined}
      data-dials={dials ? "" : undefined}
      style={own ? ({ "--foot-paper": paper } as CSSProperties) : undefined}
    >
      <div className={styles.main}>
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

        <div className={styles.foot} style={own ? vars : undefined}>
          <div className={styles.art}>
            <AsciiFooter scene={scene} settings={settings} />
          </div>
          <div className={styles.line}>
            <SiteFooter />
          </div>
        </div>
      </div>

      {dials ? <aside className={styles.dials}>{dials}</aside> : null}
    </div>
  );
}
