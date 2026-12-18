"use client";

import { useDialKit } from "dialkit";
import { useCallback, useEffect, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { borders } from "./art";
import { christmasInks, christmasMotifs, decodeXmas, encodeXmas, XMAS_DEFAULT, type XmasStamp } from "./christmas";
import { XMAS_TUNE, type PeeledShadowTune, type BorderTune, type InkTune, type MotifTune, type XmasTune } from "./christmasTune";
import ChristmasStampMaker from "./ChristmasStampMaker";
import type { Press } from "./defaults";
import styles from "./postage.module.css";

/**
 * The Christmas maker on a page of its own. The stamp rides in the
 * address (?s=…), so a link to the page is a link to the stamp.
 *
 * And the dials (in development, or ?dials on a deployed build): the
 * press has a panel, and so does whichever
 * picture, ink and border is picked. Pick another and its own panel
 * comes up; what was set on the last one is kept while the page is
 * open. "Copy parameters" gives the numbers for ./christmasTune.ts.
 */
export default function ChristmasStage() {
  const [initial, setInitial] = useState<XmasStamp | null | undefined>(undefined);
  const [stamp, setStamp] = useState<XmasStamp>(XMAS_DEFAULT);
  const [tune, setTune] = useState<XmasTune>(XMAS_TUNE);

  useEffect(() => {
    const s = decodeXmas(new URLSearchParams(window.location.search).get("s"));
    setInitial(s);
    if (s) setStamp(s);
  }, []);

  const keep = useCallback((s: XmasStamp) => {
    setStamp(s);
    const url = new URL(window.location.href);
    url.searchParams.set("s", encodeXmas(s));
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const onPress = useCallback((press: Press) => setTune((t) => ({ ...t, press })), []);
  const onShadow = useCallback((shadow: PeeledShadowTune) => setTune((t) => ({ ...t, shadow })), []);
  const onMotif = useCallback(
    (id: string, v: MotifTune) => setTune((t) => ({ ...t, motifs: { ...t.motifs, [id]: v } })),
    [],
  );
  const onInk = useCallback((id: string, v: InkTune) => setTune((t) => ({ ...t, inks: { ...t.inks, [id]: v } })), []);
  const onBorder = useCallback(
    (id: string, v: BorderTune) => setTune((t) => ({ ...t, borders: { ...t.borders, [id]: v } })),
    [],
  );

  const motif = christmasMotifs[stamp.m] ?? christmasMotifs[0];
  const ink = christmasInks[stamp.k] ?? christmasInks[0];
  const border = borders[stamp.b] ?? borders[0];

  return (
    <>
      <BackLink className={styles.back} />
      <PressDials onChange={onPress} />
      <ShadowDials onChange={onShadow} />
      <MotifDials key={`m${motif.id}`} id={motif.id} name={motif.name} start={tune.motifs[motif.id]} onChange={onMotif} />
      <InkDials key={`k${ink.id}`} id={ink.id} name={ink.name} start={tune.inks[ink.id]} onChange={onInk} />
      <BorderDials key={`b${border.id}`} id={border.id} name={border.name} start={tune.borders[border.id]} onChange={onBorder} />
      {initial !== undefined && <ChristmasStampMaker initial={initial ?? undefined} tune={tune} onChange={keep} />}
    </>
  );
}

/* Each panel reports its values up whenever they change, compared as
   JSON so a render with the same numbers does not set state again. */
function useReport<T>(value: T, report: (v: T) => void) {
  const key = JSON.stringify(value);
  useEffect(() => {
    report(JSON.parse(key));
  }, [key, report]);
}

function PressDials({ onChange }: { onChange: (p: Press) => void }) {
  const P = XMAS_TUNE.press;
  const d = useDialKit("Stamp press", {
    /* the ink's edge wandering off the line */
    rough: [P.rough, 0, 5, 0.1],
    /* pinholes where the paper refused the ink */
    speckle: [P.speckle, 0, 1, 0.01],
    /* uneven inking across the plate */
    blot: [P.blot, 0, 1, 0.01],
    /* the paper's grain over everything */
    grain: [P.grain, 0, 1, 0.01],
    /* how far off square each press lands */
    slip: [P.slip, 0, 2, 0.01],
    /* how deep a blind press goes */
    depth: [P.depth, 0.5, 8, 0.1],
    /* perforation hole and pitch */
    hole: [P.hole, 3, 12, 0.5],
    pitch: [P.pitch, 12, 36, 1],
    /* browning at the edges */
    age: [P.age, 0, 1, 0.01],
    /* the fine dot screen over the ink */
    halftone: [P.halftone, 0, 1, 0.01],
    /* how much the paper's tooth catches the light */
    tooth: [P.tooth, 0, 1, 0.01],
  });
  useReport<Press>({ ...d }, onChange);
  return null;
}

function MotifDials({
  id,
  name,
  start,
  onChange,
}: {
  id: string;
  name: string;
  start: MotifTune;
  onChange: (id: string, t: MotifTune) => void;
}) {
  const d = useDialKit(`Picture · ${name}`, {
    /* nudged inside its 200 × 200 box */
    x: [start.x, -60, 60, 1],
    y: [start.y, -60, 60, 1],
    scale: [start.scale, 0.5, 1.5, 0.01],
  });
  const report = useCallback((t: MotifTune) => onChange(id, t), [id, onChange]);
  useReport<MotifTune>({ x: d.x, y: d.y, scale: d.scale }, report);
  return null;
}

function InkDials({
  id,
  name,
  start,
  onChange,
}: {
  id: string;
  name: string;
  start: InkTune;
  onChange: (id: string, t: InkTune) => void;
}) {
  const d = useDialKit(`Ink · ${name}`, {
    ink: { type: "color", default: start.ink },
    paper: { type: "color", default: start.paper },
    /* pale ink on dark paper: laid on top instead of multiplied in */
    light: start.light,
  });
  const report = useCallback((t: InkTune) => onChange(id, t), [id, onChange]);
  useReport<InkTune>({ ink: d.ink, paper: d.paper, light: d.light }, report);
  return null;
}

function BorderDials({
  id,
  name,
  start,
  onChange,
}: {
  id: string;
  name: string;
  start: BorderTune;
  onChange: (id: string, t: BorderTune) => void;
}) {
  const d = useDialKit(`Border · ${name}`, {
    /* where the picture sits on the 300 × 380 sheet */
    picture: {
      x: [start.artX, 0, 160, 1],
      y: [start.artY, 0, 200, 1],
      scale: [start.artScale, 0.4, 1.4, 0.01],
    },
    /* the words along the bottom */
    words: {
      y: [start.captionY, 280, 376, 1],
      size: [start.captionSize, 8, 24, 0.5],
    },
    /* the face value in the corner */
    value: {
      x: [start.valueX, 10, 290, 1],
      y: [start.valueY, 20, 120, 1],
      size: [start.valueSize, 10, 40, 1],
    },
  });
  const report = useCallback((t: BorderTune) => onChange(id, t), [id, onChange]);
  useReport<BorderTune>(
    {
      artX: d.picture.x,
      artY: d.picture.y,
      artScale: d.picture.scale,
      captionY: d.words.y,
      captionSize: d.words.size,
      valueX: d.value.x,
      valueY: d.value.y,
      valueSize: d.value.size,
    },
    report,
  );
  return null;
}

/* The shadow under a peeled stamp: up off the page in the hand, and
   close to it once stuck down. */
function ShadowDials({ onChange }: { onChange: (t: PeeledShadowTune) => void }) {
  const S = XMAS_TUNE.shadow;
  const d = useDialKit("Peeled shadow", {
    held: {
      y: [S.held.y, 0, 60, 1],
      blur: [S.held.blur, 0, 60, 1],
      opacity: [S.held.opacity, 0, 0.8, 0.01],
      contact: [S.held.contact, 0, 0.6, 0.01],
    },
    stuck: {
      y: [S.stuck.y, 0, 30, 0.5],
      blur: [S.stuck.blur, 0, 40, 0.5],
      opacity: [S.stuck.opacity, 0, 0.8, 0.01],
      contact: [S.stuck.contact, 0, 0.6, 0.01],
    },
  });
  useReport<PeeledShadowTune>(
    {
      held: { y: d.held.y, blur: d.held.blur, opacity: d.held.opacity, contact: d.held.contact },
      stuck: { y: d.stuck.y, blur: d.stuck.blur, opacity: d.stuck.opacity, contact: d.stuck.contact },
    },
    onChange,
  );
  return null;
}
