import { hash, makeField, scales, type Scene } from "../stage";
import { makeSchool } from "../school";

/** Still water, set in dots, with the koi drawing their wakes across it. */
export function koiScene(): Scene {
  const field = makeField();
  const school = makeSchool();
  return {
    resize: (s) => school.resize(s),
    step: (s, dt) => school.step(s, dt),
    press: (_s, x, y) => school.startle(x, y),
    paint(s, t) {
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          const k = r * s.cols + c;
          const heat = s.heat[k];
          // the light on the water: bands that slide through each other
          const x = c * s.cellW;
          const y = r * s.cellH;
          const light =
            Math.sin(x * 0.011 + y * 0.021 + t * 0.35) + Math.sin(x * 0.017 - y * 0.013 - t * 0.27);
          const rest = (r + c) % 2 === 0 ? 0.05 + (light > 1.1 ? 0.14 : 0) : 0;
          s.tone[k] = Math.max(rest, heat > 0.07 ? heat * (0.68 + hash(c, r) * 0.32) : 0);
        }
      }
      field.begin(s);
      school.draw(field.ctx);
      field.read(s, (i, cover, blue) => {
        if (cover < 0.12) return;
        s.tone[i] = Math.max(scales(cover, i, s.cols), s.heat[i] * 0.5);
        s.blue[i] = blue > 0.5 ? 1 : 0;
        s.glyph[i] = 0;
      });
    },
  };
}
